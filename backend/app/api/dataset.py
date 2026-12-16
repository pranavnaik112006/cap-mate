import json
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, status
from typing import Dict, Any, Optional
from app.core.dependencies import require_admin
from app.services.dataset_importer import dataset_importer
from app.db.firestore_client import db

router = APIRouter(prefix="/dataset", tags=["Dataset Upload"])

@router.post("/preview")
async def preview_dataset(
    file: UploadFile = File(...),
    current_user: Dict[str, Any] = Depends(require_admin)
):
    contents = await file.read()
    if len(contents) > 20 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File size exceeds limit of 20MB.")

    try:
        preview = dataset_importer.parse_preview(contents, file.filename)
        return preview
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to parse uploaded dataset: {str(e)}")

@router.post("/confirm")
async def confirm_dataset_import(
    file: UploadFile = File(...),
    dataset_type: str = Form(...),
    column_mapping: str = Form(...), # JSON string of mapping
    current_user: Dict[str, Any] = Depends(require_admin)
):
    contents = await file.read()
    try:
        mapping_dict = json.loads(column_mapping)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid column mapping format.")

    try:
        result = dataset_importer.validate_and_import(
            file_bytes=contents,
            filename=file.filename,
            dataset_type=dataset_type,
            column_mapping=mapping_dict,
            user_id=current_user["user_id"],
            user_name=current_user.get("display_name", "Admin")
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Dataset import error: {str(e)}")

@router.get("/history")
def get_upload_history(current_user: Dict[str, Any] = Depends(require_admin)):
    activity_logs = db.list_collection("activity_logs")
    uploads = [log for log in activity_logs if log.get("action") == "UPLOAD_DATASET"]
    uploads.sort(key=lambda x: x.get("timestamp", ""), reverse=True)
    return uploads
