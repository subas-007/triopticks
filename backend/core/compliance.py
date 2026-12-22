"""Audit services (Spec §6.5, §7.5): creation with requirement assessments, IGs, baseline."""

from __future__ import annotations

from collections.abc import Iterable
from typing import Any

from django.db import transaction

from core.models import ComplianceAssessment, RequirementAssessment
from core.services import next_ref_id
from library.models import Framework

# FR-CMP-04: what a baseline copies per requirement (applied controls and evidences join in 2.6/2.8).
BASELINE_FIELDS = ("result", "status", "score", "is_scored", "observation")


def framework_groups(framework: Framework) -> list[str]:
    return [str(g["ref_id"]) for g in framework.implementation_groups_definition or [] if "ref_id" in g]


def default_groups(framework: Framework) -> list[str] | None:
    """FR-CMP-03: the groups marked default_selected; null (= all) when the framework has none."""
    chosen = [
        str(g["ref_id"])
        for g in framework.implementation_groups_definition or []
        if g.get("default_selected")
    ]
    return chosen or None


def is_selected(node_groups: Iterable[str] | None, selection: Iterable[str] | None) -> bool:
    """§7.5: no groups on the node, no selection, or the two sets intersect."""
    groups = set(node_groups or ())
    return not groups or selection is None or bool(groups & set(selection))


@transaction.atomic
def create_audit(data: dict[str, Any], baseline: ComplianceAssessment | None = None) -> ComplianceAssessment:
    """FR-CMP-01/02/04: the audit and one requirement assessment per node, in one transaction."""
    many = {k: data.pop(k) for k in ("authors", "reviewers", "filtering_labels") if k in data}
    framework: Framework = data["framework"]
    data.pop("folder", None)
    folder = data["perimeter"].folder
    if "selected_implementation_groups" not in data:
        data["selected_implementation_groups"] = default_groups(framework)
    audit = ComplianceAssessment(
        **data,
        folder=folder,
        min_score=framework.min_score,
        max_score=framework.max_score,
        scores_definition=framework.scores_definition,
    )
    if not audit.ref_id:
        audit.ref_id = next_ref_id(ComplianceAssessment, folder, ComplianceAssessment.REF_ID_PREFIX)
    audit.save()
    for name, values in many.items():
        getattr(audit, name).set(values)

    selection = audit.selected_implementation_groups
    copied = (
        {ra.requirement_id: ra for ra in RequirementAssessment.objects.filter(compliance_assessment=baseline)}
        if baseline is not None
        else {}
    )
    rows = []
    for node in framework.requirement_nodes.order_by("order_id"):
        ra = RequirementAssessment(
            compliance_assessment=audit,
            requirement=node,
            folder=folder,
            selected=is_selected(node.implementation_groups, selection),
        )
        source = copied.get(node.pk)
        if source is not None:
            for field in BASELINE_FIELDS:
                setattr(ra, field, getattr(source, field))
        rows.append(ra)
    RequirementAssessment.objects.bulk_create(rows)
    return audit


def apply_groups(audit: ComplianceAssessment) -> None:
    """FR-CMP-03: recompute `selected` for every requirement; nothing is ever deleted."""
    selection = audit.selected_implementation_groups
    changed = []
    for ra in audit.requirement_assessments.select_related("requirement"):
        wanted = is_selected(ra.requirement.implementation_groups, selection)
        if ra.selected != wanted:
            ra.selected = wanted
            changed.append(ra)
    RequirementAssessment.objects.bulk_update(changed, ["selected"])
