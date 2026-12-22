from django.apps import AppConfig


class CoreConfig(AppConfig):
    name = "core"
    default_auto_field = "django.db.models.BigAutoField"

    def ready(self) -> None:
        from auditlog.registry import auditlog

        from core.models import (
            AppliedControl,
            ComplianceAssessment,
            Evidence,
            EvidenceRevision,
            FilteringLabel,
            Perimeter,
            RequirementAssessment,
            RequirementAssignment,
        )

        auditlog.register(Perimeter, m2m_fields={"filtering_labels"})
        auditlog.register(FilteringLabel)
        auditlog.register(ComplianceAssessment, m2m_fields={"authors", "reviewers", "filtering_labels"})
        auditlog.register(RequirementAssessment, m2m_fields={"applied_controls", "evidences"})
        auditlog.register(AppliedControl, m2m_fields={"owner", "filtering_labels", "evidences"})
        auditlog.register(Evidence, m2m_fields={"owner", "filtering_labels"})
        auditlog.register(EvidenceRevision, exclude_fields=["hash"])
        auditlog.register(RequirementAssignment, m2m_fields={"assignees", "requirement_assessments"})

        from django.db.models.signals import post_delete

        from core.evidence import remove_file_after_delete

        post_delete.connect(remove_file_after_delete, sender=EvidenceRevision, dispatch_uid="evd-file")
