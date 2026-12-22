"""Core platform models for Phase 1 (Spec §6.1 Perimeter, §6.8 FilteringLabel)."""

from __future__ import annotations

import os
import uuid
from typing import Any, ClassVar

from django.conf import settings
from django.core.files.storage import FileSystemStorage, Storage
from django.core.validators import RegexValidator
from django.db import models
from django.db.models.functions import Lower

from core.base_models import AbstractBaseModel, FolderMixin, NameDescriptionMixin
from library.models import ReferenceControl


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
    # FR-CTL-06: one control may serve many requirements (and risk scenarios).
    applied_controls = models.ManyToManyField(
        "core.AppliedControl", blank=True, related_name="requirement_assessments"
    )
    evidences = models.ManyToManyField("core.Evidence", blank=True, related_name="requirement_assessments")

    class Meta:
        ordering: ClassVar = ["requirement__order_id"]
        constraints: ClassVar = [
            models.UniqueConstraint(
                "compliance_assessment", "requirement", name="core_requirementassessment_unique"
            )
        ]

    def __str__(self) -> str:
        return str(self.requirement)


class AppliedControl(AbstractBaseModel, FolderMixin, NameDescriptionMixin):
    """A control the organisation runs or plans (Spec §6.6). Linked from requirements and risks."""

    REF_ID_PREFIX: ClassVar[str] = "AC"

    class Status(models.TextChoices):
        UNDEFINED = "--", "Undefined"
        TO_DO = "to_do", "To do"
        IN_PROGRESS = "in_progress", "In progress"
        ON_HOLD = "on_hold", "On hold"
        ACTIVE = "active", "Active"
        DEGRADED = "degraded", "Degraded"
        DEPRECATED = "deprecated", "Deprecated"

    class Priority(models.IntegerChoices):
        P1 = 1, "P1"
        P2 = 2, "P2"
        P3 = 3, "P3"
        P4 = 4, "P4"

    class Effort(models.TextChoices):
        XS = "XS", "Extra small"
        S = "S", "Small"
        M = "M", "Medium"
        L = "L", "Large"
        XL = "XL", "Extra large"

    class Impact(models.IntegerChoices):
        VERY_LOW = 1, "Very low"
        LOW = 2, "Low"
        MEDIUM = 3, "Medium"
        HIGH = 4, "High"
        VERY_HIGH = 5, "Very high"

    # "Done" statuses (§6.6): never overdue, never upcoming.
    DONE_STATUSES: ClassVar[tuple[str, ...]] = (Status.ACTIVE, Status.DEPRECATED)

    ref_id = models.CharField(max_length=100, blank=True, default="")
    reference_control = models.ForeignKey(
        "library.ReferenceControl", null=True, blank=True, on_delete=models.SET_NULL, related_name="+"
    )
    category = models.CharField(
        max_length=20, choices=ReferenceControl.Category.choices, blank=True, default=""
    )
    csf_function = models.CharField(
        max_length=20, choices=ReferenceControl.CsfFunction.choices, blank=True, default=""
    )
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.UNDEFINED)
    priority = models.PositiveSmallIntegerField(choices=Priority.choices, null=True, blank=True)
    effort = models.CharField(max_length=2, choices=Effort.choices, blank=True, default="")
    control_impact = models.PositiveSmallIntegerField(choices=Impact.choices, null=True, blank=True)
    eta = models.DateField(null=True, blank=True)
    start_date = models.DateField(null=True, blank=True)
    expiry_date = models.DateField(null=True, blank=True)
    link = models.URLField(max_length=2048, blank=True, default="")
    cost = models.JSONField(null=True, blank=True)
    progress_field = models.PositiveSmallIntegerField(default=0)
    owner = models.ManyToManyField("iam.User", blank=True, related_name="+")
    filtering_labels = models.ManyToManyField("core.FilteringLabel", blank=True, related_name="+")
    observation = models.TextField(blank=True, default="")
    evidences = models.ManyToManyField("core.Evidence", blank=True, related_name="applied_controls")

    class Meta:
        ordering: ClassVar = ["ref_id"]
        constraints: ClassVar = [
            models.UniqueConstraint("folder", Lower("name"), name="core_appliedcontrol_unique_name_ci")
        ]


class PrivateStorage(FileSystemStorage):
    """Private files (Spec §6.6): ATTACHMENT_ROOT, which no URL serves; downloads go through the API.

    The location is read on each use, so it follows the setting (tests point it at a temp dir).
    """

    @property  # type: ignore[override]
    def base_location(self) -> str:
        return str(settings.ATTACHMENT_ROOT)

    @property  # type: ignore[override]
    def location(self) -> str:
        return os.path.abspath(self.base_location)

    def url(self, name: str | None) -> str:
        raise ValueError("Evidence files have no public URL; use the attachment endpoint.")


def attachment_storage() -> Storage:
    return PrivateStorage()


def attachment_name(instance: Any, filename: str) -> str:
    """A random name, no extension: the original name is kept apart, sanitised, for downloads."""
    return uuid.uuid4().hex


class Evidence(AbstractBaseModel, FolderMixin, NameDescriptionMixin):
    """Proof that a control or requirement is met (Spec §6.6). Files live in its revisions."""

    REF_ID_PREFIX: ClassVar[str] = "EVD"

    class Status(models.TextChoices):
        DRAFT = "draft", "Draft"
        MISSING = "missing", "Missing"
        IN_REVIEW = "in_review", "In review"
        APPROVED = "approved", "Approved"
        REJECTED = "rejected", "Rejected"
        EXPIRED = "expired", "Expired"

    ref_id = models.CharField(max_length=100, blank=True, default="")
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.DRAFT)
    expiry_date = models.DateField(null=True, blank=True)
    owner = models.ManyToManyField("iam.User", blank=True, related_name="+")
    filtering_labels = models.ManyToManyField("core.FilteringLabel", blank=True, related_name="+")

    class Meta:
        verbose_name_plural = "evidences"
        ordering: ClassVar = ["ref_id"]
        constraints: ClassVar = [
            models.UniqueConstraint("folder", Lower("name"), name="core_evidence_unique_name_ci")
        ]


class EvidenceRevision(AbstractBaseModel, FolderMixin):
    """One immutable version of an evidence: a file, a link, or both (FR-EVD-02)."""

    IAM_SCOPE_FIELD: ClassVar[str] = "evidence"

    evidence = models.ForeignKey(Evidence, on_delete=models.CASCADE, related_name="revisions")
    version = models.PositiveIntegerField()
    attachment = models.FileField(
        storage=attachment_storage, upload_to=attachment_name, max_length=100, blank=True, default=""
    )
    filename = models.CharField(max_length=150, blank=True, default="")
    link = models.URLField(max_length=2048, blank=True, default="")
    observation = models.TextField(blank=True, default="")
    hash = models.CharField(max_length=64, blank=True, default="")
    size = models.PositiveBigIntegerField(null=True, blank=True)
    content_type = models.CharField(max_length=150, blank=True, default="")

    class Meta:
        ordering: ClassVar = ["evidence", "-version"]
        constraints: ClassVar = [
            models.UniqueConstraint("evidence", "version", name="core_evidencerevision_unique_version")
        ]

    def __str__(self) -> str:
        return f"{self.evidence} v{self.version}"


class RequirementAssignment(AbstractBaseModel, FolderMixin):
    """Delegation of part of an audit to assignees, with a review workflow (Spec §6.5, §7.6)."""

    IAM_SCOPE_FIELD: ClassVar[str] = "compliance_assessment"

    class Status(models.TextChoices):
        DRAFT = "draft", "Draft"
        IN_PROGRESS = "in_progress", "In progress"
        SUBMITTED = "submitted", "Submitted"
        CHANGES_REQUESTED = "changes_requested", "Changes requested"
        CLOSED = "closed", "Closed"

    # LG-04: an assignee may edit its requirements only in these states.
    EDITABLE_STATUSES: ClassVar[tuple[str, ...]] = (Status.IN_PROGRESS, Status.CHANGES_REQUESTED)

    compliance_assessment = models.ForeignKey(
        ComplianceAssessment, on_delete=models.CASCADE, related_name="requirement_assignments"
    )
    assignees = models.ManyToManyField("iam.User", related_name="requirement_assignments")
    requirement_assessments = models.ManyToManyField(RequirementAssessment, related_name="assignments")
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.DRAFT)

    class Meta:
        ordering: ClassVar = ["-created_at"]
        permissions: ClassVar = [
            ("transition_requirementassignment", "Can start, review, close and reopen assignments")
        ]

    def __str__(self) -> str:
        when = f" · {self.created_at:%Y-%m-%d}" if self.created_at else ""
        return f"{self.compliance_assessment}{when}"


class RequirementAssignmentEvent(models.Model):
    """One transition of an assignment: who moved it to which status, with optional notes (FR-ASG-06)."""

    IAM_SCOPE_FIELD: ClassVar[str] = "assignment"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    assignment = models.ForeignKey(RequirementAssignment, on_delete=models.CASCADE, related_name="events")
    event_type = models.CharField(max_length=20, choices=RequirementAssignment.Status.choices)
    event_actor = models.ForeignKey("iam.User", null=True, on_delete=models.SET_NULL, related_name="+")
    event_notes = models.TextField(max_length=2000, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering: ClassVar = ["created_at"]

    def __str__(self) -> str:
        return f"{self.assignment_id} → {self.event_type}"
