from fastapi import APIRouter, Depends, HTTPException
from typing import Dict, Any
from app.models.schemas import SettingsModel
from app.core.dependencies import require_admin, require_operator_or_admin
from app.db.firestore_client import db

router = APIRouter(prefix="/settings", tags=["Settings"])

@router.get("", response_model=SettingsModel)
def get_settings(current_user: Dict[str, Any] = Depends(require_operator_or_admin)):
    settings_doc = db.get_doc("settings", "global")
    if not settings_doc:
        return SettingsModel()
    return SettingsModel(**settings_doc)

@router.put("", response_model=SettingsModel)
def update_settings(
    req: SettingsModel,
    current_user: Dict[str, Any] = Depends(require_admin)
):
    total_weights = req.cutoff_weight + req.nirf_weight + req.placement_weight
    if abs(total_weights - 1.0) > 0.01:
        raise HTTPException(
            status_code=400,
            detail=f"Total weights must sum to 1.0 (100%). Current sum: {round(total_weights * 100, 1)}%"
        )

    doc_data = req.model_dump()
    doc_data["id"] = "global"
    db.set_doc("settings", "global", doc_data)

    db.log_activity(
        user_id=current_user["user_id"],
        user_name=current_user.get("display_name", "Admin"),
        action="UPDATE_SETTINGS",
        details=doc_data
    )

    return req
