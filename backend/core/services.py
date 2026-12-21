"""Domain services shared across models."""

from __future__ import annotations

import re
from typing import Any

from django.db import models, transaction

from iam.models import Folder


def next_ref_id(model: type[models.Model], folder: Folder | Any, prefix: str) -> str:
    """LG-24 / ADR-0005: PREFIX-(max(n)+1) per (model, folder), under a lock on the folder row.

    Must be called inside the transaction that saves the object.
    """
    if not transaction.get_connection().in_atomic_block:
        raise RuntimeError("next_ref_id() must run inside transaction.atomic()")
    folder_id = folder.pk if isinstance(folder, Folder) else folder
    Folder.objects.select_for_update().filter(pk=folder_id).values_list("pk", flat=True).get()
    pattern = re.compile(rf"^{re.escape(prefix)}-(\d+)$")
    existing = model.objects.filter(  # type: ignore[attr-defined]
        folder_id=folder_id, ref_id__startswith=f"{prefix}-"
    ).values_list("ref_id", flat=True)
    highest = max((int(m.group(1)) for r in existing if (m := pattern.match(r))), default=0)
    return f"{prefix}-{highest + 1}"
