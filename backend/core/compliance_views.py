"""Audits (ComplianceAssessment) API — Spec §6.5, FR-CMP-01…04, 07."""

from __future__ import annotations

from typing import Any, ClassVar

from django.db.models import Count, Q
from django.utils import timezone
from rest_framework import serializers
from rest_framework.exceptions import ValidationError
from rest_framework.request import Request
from rest_framework.response import Response

from core import compliance
from core.api import BaseModelSerializer, BaseModelViewSet, ScopedRelatedField
from core.models import ComplianceAssessment, FilteringLabel, Perimeter
from iam.models import Folder, User
from library.models import Framework

DUE_DATE_PAST = "The due date cannot be in the past."
DUE_DATE_PAST_WARNING = "The due date is in the past."
FRAMEWORK_IMMUTABLE = "The framework of an audit cannot be changed."
BASELINE_FRAMEWORK = "The baseline must be an audit of the same framework."
NAME_VERSION_TAKEN = "An audit with this name and version already exists on this perimeter."


class ComplianceAssessmentSerializer(BaseModelSerializer):
    folder = ScopedRelatedField(read_only=True)
    perimeter = ScopedRelatedField(model=Perimeter)
    framework = ScopedRelatedField(model=Framework)
    authors = ScopedRelatedField(model=User, many=True, required=False)
    reviewers = ScopedRelatedField(model=User, many=True, required=False)
    filtering_labels = ScopedRelatedField(model=FilteringLabel, many=True, required=False)
    baseline = ScopedRelatedField(
        model=ComplianceAssessment, write_only=True, required=False, allow_null=True
    )
    requirements_count = serializers.IntegerField(read_only=True)
    selected_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = ComplianceAssessment
        fields = (
            "id",
            "ref_id",
            "name",
            "description",
            "folder",
            "perimeter",
            "framework",
            "version",
            "status",
            "eta",
            "due_date",
            "authors",
            "reviewers",
            "observation",
            "is_locked",
            "selected_implementation_groups",
            "min_score",
            "max_score",
            "scores_definition",
            "score_calculation_method",
            "filtering_labels",
            "baseline",
            "requirements_count",
            "selected_count",
            "created_at",
            "updated_at",
        )
        # Lock and done rules land with WBS 2.4; the sum method and documentation score are R2.
        read_only_fields = (
            "is_locked",
            "min_score",
            "max_score",
            "scores_definition",
            "score_calculation_method",
            "created_at",
            "updated_at",
        )

    def validate_due_date(self, value: Any) -> Any:
        # FR-CMP-07: refused on create; on update the view only warns.
        if self.instance is None and value is not None and value < timezone.localdate():
            raise ValidationError(DUE_DATE_PAST)
        return value

    def validate(self, attrs: dict[str, Any]) -> dict[str, Any]:
        instance: ComplianceAssessment | None = self.instance
        if instance is not None:
            if "framework" in attrs and attrs["framework"].pk != instance.framework_id:
                raise ValidationError({"framework": [FRAMEWORK_IMMUTABLE]})
            attrs.pop("framework", None)
            if attrs.pop("baseline", None) is not None:
                raise ValidationError(
                    {"baseline": ["A baseline can only be given when the audit is created."]}
                )
        framework: Framework = attrs.get("framework") or instance.framework  # type: ignore[union-attr]
        perimeter: Perimeter = attrs.get("perimeter") or instance.perimeter  # type: ignore[union-attr]
        if "perimeter" in attrs:
            # The audit lives in its perimeter's domain (Spec §6.5: folder MUST equal it).
            attrs["folder"] = perimeter.folder

        baseline = attrs.get("baseline")
        if baseline is not None and baseline.framework_id != framework.pk:
            raise ValidationError({"baseline": [BASELINE_FRAMEWORK]})

        groups = attrs.get("selected_implementation_groups")
        if groups is not None:
            known = compliance.framework_groups(framework)
            if not isinstance(groups, list) or not all(isinstance(g, str) for g in groups):
                raise ValidationError({"selected_implementation_groups": ["Give a list of group ids."]})
            unknown = sorted(set(groups) - set(known))
            if unknown:
                raise ValidationError(
                    {
                        "selected_implementation_groups": [
                            f"Unknown implementation group: {', '.join(unknown)}."
                        ]
                    }
                )
            attrs["selected_implementation_groups"] = list(dict.fromkeys(groups))

        name = attrs.get("name", getattr(instance, "name", ""))
        version = attrs.get("version", getattr(instance, "version", "1.0"))
        clash = ComplianceAssessment.objects.filter(perimeter=perimeter, name=name, version=version)
        if instance is not None:
            clash = clash.exclude(pk=instance.pk)
        if clash.exists():
            raise ValidationError({"name": [NAME_VERSION_TAKEN]})
        return attrs


class ComplianceAssessmentViewSet(BaseModelViewSet):
    model = ComplianceAssessment
    serializer_class = ComplianceAssessmentSerializer
    filterset_fields: ClassVar = ["folder", "perimeter", "framework", "status", "filtering_labels"]
    search_fields: ClassVar = ["name", "ref_id", "description"]
    ordering_fields: ClassVar = ["name", "ref_id", "status", "eta", "due_date", "created_at"]
    ordering: ClassVar = ["-created_at"]

    def get_queryset(self) -> Any:
        return (
            super()
            .get_queryset()
            .select_related("folder", "perimeter", "framework")
            .prefetch_related("authors", "reviewers", "filtering_labels")
            .annotate(
                requirements_count=Count(
                    "requirement_assessments", filter=Q(requirement_assessments__requirement__assessable=True)
                ),
                selected_count=Count(
                    "requirement_assessments",
                    filter=Q(
                        requirement_assessments__requirement__assessable=True,
                        requirement_assessments__selected=True,
                    ),
                ),
            )
        )

    def get_target_folder(self, validated_data: dict[str, Any]) -> Folder:
        folder: Folder = validated_data["perimeter"].folder
        return folder

    def save_new(self, serializer: Any) -> None:
        data = dict(serializer.validated_data)
        baseline = data.pop("baseline", None)
        audit = compliance.create_audit(data, baseline=baseline)
        # Re-read through the annotated queryset so the counts are in the 201 body.
        serializer.instance = self.get_queryset().get(pk=audit.pk)

    def perform_update(self, serializer: Any) -> None:
        before = serializer.instance.selected_implementation_groups
        super().perform_update(serializer)
        if serializer.instance.selected_implementation_groups != before:
            compliance.apply_groups(serializer.instance)
        if serializer.instance.folder_id:
            serializer.instance.requirement_assessments.exclude(
                folder_id=serializer.instance.folder_id
            ).update(folder_id=serializer.instance.folder_id)

    def update(self, request: Request, *args: Any, **kwargs: Any) -> Response:
        super().update(request, *args, **kwargs)
        audit = self.get_queryset().get(pk=kwargs["pk"])
        data = dict(self.get_serializer(audit).data)
        # FR-CMP-07: a past due date is accepted on update, with a warning.
        if audit.due_date is not None and audit.due_date < timezone.localdate():
            data["warnings"] = [DUE_DATE_PAST_WARNING]
        return Response(data)
