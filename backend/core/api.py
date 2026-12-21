"""Generic API building blocks wired to the resolver (Spec §6.3, §9.1, LG-05, LG-06)."""

from __future__ import annotations

from collections import Counter
from typing import Any, ClassVar, cast

from django.db import models, transaction
from django.db.models.deletion import Collector
from rest_framework import serializers, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.permissions import BasePermission
from rest_framework.request import Request
from rest_framework.response import Response

from iam import rbac
from iam.models import Folder, User

UUID_REGEX = r"[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}"
CREATE_DENIED = "You do not have permission to create this object in this folder."
NOT_ACCESSIBLE = "Object not found or not accessible."
BUILTIN_DELETE_DENIED = "Builtin objects cannot be deleted."

VERB_BY_METHOD = {
    "GET": "view",
    "HEAD": "view",
    "OPTIONS": "view",
    "POST": "add",
    "PUT": "change",
    "PATCH": "change",
    "DELETE": "delete",
}


# --- serializers -------------------------------------------------------------------


class ScopedRelatedField(serializers.PrimaryKeyRelatedField):
    """Reads as {id, str}; writes accept a UUID that must be viewable (LG-06 link gate)."""

    default_error_messages = {
        "does_not_exist": NOT_ACCESSIBLE,
        "incorrect_type": NOT_ACCESSIBLE,
    }

    def __init__(self, model: type[models.Model] | None = None, **kwargs: Any) -> None:
        self._model = model
        if not kwargs.get("read_only"):
            kwargs.setdefault("queryset", model.objects.all() if model else None)  # type: ignore[attr-defined]
        super().__init__(**kwargs)

    def use_pk_only_optimization(self) -> bool:
        return False

    def get_queryset(self) -> Any:
        qs = super().get_queryset()
        if qs is None:
            raise RuntimeError("ScopedRelatedField needs a queryset on write")
        request = self.context.get("request")
        if request is None:
            return qs.none()
        return qs.filter(pk__in=rbac.viewable_ids(request.user, qs.model))

    def to_representation(self, value: Any) -> dict[str, str]:
        return {"id": str(value.pk), "str": str(value)}

    def to_internal_value(self, data: Any) -> Any:
        if isinstance(data, dict):
            data = data.get("id")
        return super().to_internal_value(data)


class BaseModelSerializer(serializers.ModelSerializer):
    serializer_related_field = ScopedRelatedField

    def build_relational_field(self, field_name: str, relation_info: Any) -> Any:
        field_class, kwargs = super().build_relational_field(field_name, relation_info)
        if field_class is ScopedRelatedField:
            kwargs["model"] = relation_info.related_model
            kwargs.pop("queryset", None)
            if kwargs.get("read_only"):
                kwargs.pop("model", None)
        return field_class, kwargs


# --- permissions ---------------------------------------------------------------------


class RBACPermissions(BasePermission):
    """Verb → permission on the object's IAM folder (LG-05). Create is checked in perform_create."""

    def has_permission(self, request: Request, view: Any) -> bool:
        return bool(request.user and request.user.is_authenticated and request.user.is_active)

    def has_object_permission(self, request: Request, view: Any, obj: models.Model) -> bool:
        override = getattr(view, "permission_overrides", {}).get(getattr(view, "action", ""), None)
        if override:
            return rbac.is_access_allowed(request.user, override, rbac.get_iam_folder(obj))
        verb = VERB_BY_METHOD.get(request.method or "GET", "view")
        if verb == "delete" and getattr(obj, "builtin", False):
            self.message = BUILTIN_DELETE_DENIED
            return False
        return rbac.can_on_object(request.user, verb, obj)


# --- viewsets ---------------------------------------------------------------------


class BaseModelViewSet(viewsets.ModelViewSet):
    """Querysets are always resolver-scoped: lists never leak, out-of-scope detail is 404."""

    model: ClassVar[type[models.Model]]
    permission_classes = [RBACPermissions]
    lookup_value_regex = UUID_REGEX
    permission_overrides: ClassVar[dict[str, str]] = {}
    ordering: ClassVar[list[str]] = []

    def get_queryset(self) -> Any:
        qs = self.model.objects.filter(pk__in=rbac.viewable_ids(self.request.user, self.model))  # type: ignore[attr-defined]
        return qs.order_by(*self.ordering) if self.ordering else qs

    # Detail responses carry the caller's rights so the UI can hide actions (§9.1).
    def retrieve(self, request: Request, *args: Any, **kwargs: Any) -> Response:
        instance = self.get_object()
        data = dict(self.get_serializer(instance).data)
        data["permissions"] = self.object_permissions(instance)
        return Response(data)

    def object_permissions(self, obj: models.Model) -> dict[str, bool]:
        user = self.request.user
        return {
            "change": rbac.can_on_object(user, "change", obj),
            "delete": rbac.can_on_object(user, "delete", obj) and not getattr(obj, "builtin", False),
        }

    # --- write gates (LG-06) ---
    def get_target_folder(self, validated_data: dict[str, Any]) -> Folder:
        folder = validated_data.get("folder")
        if folder is None:
            raise PermissionDenied(CREATE_DENIED)
        return folder  # type: ignore[no-any-return]

    def check_create(self, validated_data: dict[str, Any]) -> Folder:
        folder = self.get_target_folder(validated_data)
        if not rbac.is_access_allowed(self.request.user, f"add_{self.model._meta.model_name}", folder):
            raise PermissionDenied(CREATE_DENIED)
        return folder

    def create(self, request: Request, *args: Any, **kwargs: Any) -> Response:
        # LG-05: a caller who may not create this kind of object anywhere gets 403 before validation,
        # so link-gate 400s never reveal anything to them.
        if not rbac.holds_permission_anywhere(request.user, f"add_{self.model._meta.model_name}"):
            raise PermissionDenied(CREATE_DENIED)
        return super().create(request, *args, **kwargs)

    def perform_create(self, serializer: Any) -> None:
        with transaction.atomic():
            self.check_create(serializer.validated_data)
            self.save_new(serializer)

    def save_new(self, serializer: Any) -> None:
        serializer.save()

    def perform_update(self, serializer: Any) -> None:
        instance = serializer.instance
        new_folder = serializer.validated_data.get("folder")
        if new_folder is not None and new_folder.pk != getattr(instance, "folder_id", None):
            name = self.model._meta.model_name
            if not (
                rbac.is_access_allowed(self.request.user, f"change_{name}", instance.folder)
                and rbac.is_access_allowed(self.request.user, f"add_{name}", new_folder)
            ):
                raise PermissionDenied("You do not have permission to move this object to that folder.")
        serializer.save()

    @action(detail=True, methods=["get"], url_path="cascade-info")
    def cascade_info(self, request: Request, pk: str | None = None) -> Response:
        """FR-IAM-03: what a delete would remove, by model."""
        obj = self.get_object()
        if not rbac.can_on_object(request.user, "delete", obj):
            raise PermissionDenied()
        collector = Collector(using="default")
        collector.collect([obj])
        counts: Counter[str] = Counter()
        for model, instances in collector.data.items():
            if model._meta.app_label in {"iam", "core", "global_settings", "library"}:
                counts[str(model._meta.verbose_name_plural)] += len(instances)
        return Response({"str": str(obj), "objects": dict(sorted(counts.items()))}, status=status.HTTP_200_OK)


def request_user(request: Request) -> User:
    """The authenticated user. Views using this sit behind IsAuthenticated/RBACPermissions."""
    return cast(User, request.user)


def request_payload(request: Request) -> dict[str, Any]:
    data = request.data
    if not isinstance(data, dict):
        raise ValidationError({"non_field_errors": ["Expected a JSON object."]})
    return data


def choices_payload(model: type[models.Model], field_name: str) -> list[dict[str, Any]]:
    field = model._meta.get_field(field_name)
    return [{"value": value, "label": str(label)} for value, label in field.choices or []]  # type: ignore[union-attr]
