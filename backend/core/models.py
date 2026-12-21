"""Core platform models for Phase 1 (Spec §6.1 Perimeter, §6.8 FilteringLabel)."""

from __future__ import annotations

from typing import ClassVar

from django.core.validators import RegexValidator
from django.db import models
from django.db.models.functions import Lower

from core.base_models import AbstractBaseModel, FolderMixin, NameDescriptionMixin


class Perimeter(AbstractBaseModel, FolderMixin, NameDescriptionMixin):
    """Scope grouping inside a domain. No access-control effect."""

    REF_ID_PREFIX: ClassVar[str] = "PER"

    class LcStatus(models.TextChoices):
        UNDEFINED = "undefined", "Undefined"
        IN_DESIGN = "in_design", "In design"
        IN_DEV = "in_dev", "In development"
        IN_PROD = "in_prod", "In production"
        EOL = "eol", "End of life"
        DROPPED = "dropped", "Dropped"

    ref_id = models.CharField(max_length=100, blank=True, default="")
    lc_status = models.CharField(max_length=20, choices=LcStatus.choices, default=LcStatus.UNDEFINED)
    filtering_labels = models.ManyToManyField("core.FilteringLabel", blank=True, related_name="+")

    class Meta:
        ordering: ClassVar = ["name"]
        constraints: ClassVar = [
            models.UniqueConstraint("folder", Lower("name"), name="core_perimeter_unique_name_ci")
        ]


class FilteringLabel(AbstractBaseModel, FolderMixin):
    label = models.CharField(
        max_length=36,
        unique=True,
        validators=[RegexValidator(r"^\w{1,36}$", "Use 1-36 letters, digits or underscores.")],
    )

    class Meta:
        ordering: ClassVar = ["label"]

    def __str__(self) -> str:
        return self.label
