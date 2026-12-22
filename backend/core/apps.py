from django.apps import AppConfig


class CoreConfig(AppConfig):
    name = "core"
    default_auto_field = "django.db.models.BigAutoField"

    def ready(self) -> None:
        from auditlog.registry import auditlog

        from core.models import ComplianceAssessment, FilteringLabel, Perimeter, RequirementAssessment

        auditlog.register(Perimeter, m2m_fields={"filtering_labels"})
        auditlog.register(FilteringLabel)
        auditlog.register(ComplianceAssessment, m2m_fields={"authors", "reviewers", "filtering_labels"})
        auditlog.register(RequirementAssessment)
