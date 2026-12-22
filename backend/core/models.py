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


class ComplianceAssessment(AbstractBaseModel, FolderMixin, NameDescriptionMixin):
    """An audit of one perimeter against one framework (Spec §6.5). UI label: "Audit"."""

    REF_ID_PREFIX: ClassVar[str] = "CA"

    class Status(models.TextChoices):
        PLANNED = "planned", "Planned"
        IN_PROGRESS = "in_progress", "In progress"
        IN_REVIEW = "in_review", "In review"
        DONE = "done", "Done"
        DEPRECATED = "deprecated", "Deprecated"

    class ScoreMethod(models.TextChoices):
        AVERAGE = "average", "Average"
        SUM = "sum", "Sum"

    ref_id = models.CharField(max_length=100, blank=True, default="")
    perimeter = models.ForeignKey(Perimeter, on_delete=models.PROTECT, related_name="compliance_assessments")
    # Immutable after create (invariant 5); PROTECT blocks unloading a library an audit uses (FR-LIB-07).
    framework = models.ForeignKey(
        "library.Framework", on_delete=models.PROTECT, related_name="compliance_assessments"
    )
    version = models.CharField(max_length=100, default="1.0")
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.PLANNED)
    eta = models.DateField(null=True, blank=True)
    due_date = models.DateField(null=True, blank=True)
    authors = models.ManyToManyField("iam.User", blank=True, related_name="+")
    reviewers = models.ManyToManyField("iam.User", blank=True, related_name="+")
    observation = models.TextField(blank=True, default="")
    is_locked = models.BooleanField(default=False)
    # null = every group; otherwise the selected implementation-group ref_ids (§7.5).
    selected_implementation_groups = models.JSONField(null=True, blank=True)
    min_score = models.IntegerField(default=0)
    max_score = models.IntegerField(default=100)
    scores_definition = models.JSONField(null=True, blank=True)
    score_calculation_method = models.CharField(
        max_length=10, choices=ScoreMethod.choices, default=ScoreMethod.AVERAGE
    )
    show_documentation_score = models.BooleanField(default=False)
    filtering_labels = models.ManyToManyField("core.FilteringLabel", blank=True, related_name="+")

    class Meta:
        verbose_name = "audit"
        ordering: ClassVar = ["-created_at"]
        constraints: ClassVar = [
            models.UniqueConstraint("perimeter", "name", "version", name="core_audit_unique_name_version")
        ]


class RequirementAssessment(AbstractBaseModel, FolderMixin):
    """One requirement of an audit. Scoped through its audit; `folder` mirrors the audit's."""

    IAM_SCOPE_FIELD: ClassVar[str] = "compliance_assessment"

    class Status(models.TextChoices):
        TO_DO = "to_do", "To do"
        IN_PROGRESS = "in_progress", "In progress"
        IN_REVIEW = "in_review", "In review"
        DONE = "done", "Done"

    class Result(models.TextChoices):
        NOT_ASSESSED = "not_assessed", "Not assessed"
        COMPLIANT = "compliant", "Compliant"
        PARTIALLY_COMPLIANT = "partially_compliant", "Partially compliant"
        NON_COMPLIANT = "non_compliant", "Non compliant"
        NOT_APPLICABLE = "not_applicable", "Not applicable"

    class ReviewState(models.TextChoices):
        NONE = "", "None"
        CHANGES_REQUESTED = "changes_requested", "Changes requested"
        RESUBMITTED = "resubmitted", "Resubmitted"
        ACCEPTED = "accepted", "Accepted"

    compliance_assessment = models.ForeignKey(
        ComplianceAssessment, on_delete=models.CASCADE, related_name="requirement_assessments"
    )
    requirement = models.ForeignKey(
        "library.RequirementNode", on_delete=models.PROTECT, related_name="requirement_assessments"
    )
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.TO_DO)
    result = models.CharField(max_length=20, choices=Result.choices, default=Result.NOT_ASSESSED)
    score = models.IntegerField(null=True, blank=True)
    is_scored = models.BooleanField(default=False)
    observation = models.TextField(blank=True, default="")
    eta = models.DateField(null=True, blank=True)
    due_date = models.DateField(null=True, blank=True)
    selected = models.BooleanField(default=True)
    review_observation = models.TextField(blank=True, default="")
    review_state = models.CharField(max_length=20, choices=ReviewState.choices, blank=True, default="")
    answers = models.JSONField(null=True, blank=True)

    class Meta:
        ordering: ClassVar = ["requirement__order_id"]
        constraints: ClassVar = [
            models.UniqueConstraint(
                "compliance_assessment", "requirement", name="core_requirementassessment_unique"
            )
        ]

    def __str__(self) -> str:
        return str(self.requirement)
