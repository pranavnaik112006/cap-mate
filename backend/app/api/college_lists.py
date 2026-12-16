from fastapi import APIRouter, Depends, HTTPException, Query, status
from typing import Dict, Any, List, Optional
from datetime import datetime, timezone
import uuid
from app.models.schemas import (
    SaveCollegeListRequest, CollegeListOut, UpdateCollegeListRequest, PublicationActionRequest
)
from app.core.dependencies import require_operator_or_admin, require_admin
from app.db.firestore_client import db

router = APIRouter(prefix="/college-lists", tags=["College Lists Management"])

@router.post("/save", response_model=CollegeListOut)
def save_college_list(
    payload: SaveCollegeListRequest,
    current_user: Dict[str, Any] = Depends(require_operator_or_admin)
):
    student = payload.student_details
    if not student.student_name.strip():
        raise HTTPException(status_code=400, detail="Student name cannot be empty.")

    now_iso = datetime.now(timezone.utc).isoformat()
    list_id = payload.list_id or f"CAP-{student.admission_year}-{uuid.uuid4().hex[:6].upper()}"

    # Check for duplicate save prevention (within 5 seconds by same user for same student)
    existing_lists = db.list_collection("college_lists")
    for item in existing_lists:
        if (item.get("created_by") == current_user["user_id"] and
            item.get("student_details", {}).get("student_name") == student.student_name and
            item.get("student_details", {}).get("percentile") == student.percentile and
            item.get("list_id") != list_id):
            # If created within last 3 seconds, return the existing list
            created_dt = item.get("created_date", "")
            try:
                diff_sec = (datetime.now(timezone.utc) - datetime.fromisoformat(created_dt)).total_seconds()
                if diff_sec < 3.0:
                    return item
            except Exception:
                pass

    doc_data = {
        "id": list_id,
        "list_id": list_id,
        "student_details": student.model_dump(),
        "colleges": [c.model_dump() for c in payload.colleges],
        "recommendation_weights": payload.recommendation_weights,
        "version_number": 1,
        "publication_status": payload.publication_status or "Draft",
        "created_by": current_user["user_id"],
        "created_by_name": current_user.get("display_name", "Operator"),
        "created_date": now_iso,
        "updated_date": now_iso,
        "publication_history": [
            {
                "action": "CREATED",
                "by_user_id": current_user["user_id"],
                "by_user_name": current_user.get("display_name", "Operator"),
                "timestamp": now_iso,
                "notes": payload.notes or "Initial list generated and saved."
            }
        ]
    }

    db.set_doc("college_lists", list_id, doc_data)

    db.log_activity(
        user_id=current_user["user_id"],
        user_name=current_user.get("display_name", "Operator"),
        action="SAVE_LIST",
        related_id=list_id,
        details={
            "student_name": student.student_name,
            "colleges_count": len(payload.colleges),
            "status": doc_data["publication_status"]
        }
    )

    return doc_data

@router.get("", response_model=Dict[str, Any])
def list_saved_college_lists(
    search: Optional[str] = None,
    category: Optional[str] = None,
    publication_status: Optional[str] = None,
    admission_year: Optional[int] = None,
    min_percentile: Optional[float] = None,
    max_percentile: Optional[float] = None,
    sort_by: str = "date",
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1, le=100),
    current_user: Dict[str, Any] = Depends(require_operator_or_admin)
):
    all_lists = db.list_collection("college_lists")

    # Filter logic
    filtered = []
    for l in all_lists:
        st = l.get("student_details", {})
        
        if search:
            s = search.lower().strip()
            name_match = s in st.get("student_name", "").lower()
            id_match = s in l.get("list_id", "").lower()
            if not (name_match or id_match):
                continue

        if category and category != "All" and st.get("category") != category:
            continue

        if publication_status and publication_status != "All" and l.get("publication_status") != publication_status:
            continue

        if admission_year and st.get("admission_year") != admission_year:
            continue

        pct = float(st.get("percentile", 0.0))
        if min_percentile is not None and pct < min_percentile:
            continue
        if max_percentile is not None and pct > max_percentile:
            continue

        filtered.append(l)

    # Sorting
    if sort_by == "percentile":
        filtered.sort(key=lambda x: float(x.get("student_details", {}).get("percentile", 0)), reverse=True)
    elif sort_by == "name":
        filtered.sort(key=lambda x: str(x.get("student_details", {}).get("student_name", "")).lower())
    else: # date
        filtered.sort(key=lambda x: x.get("updated_date", x.get("created_date", "")), reverse=True)

    total = len(filtered)
    start = (page - 1) * limit
    paginated = filtered[start:start+limit]

    return {
        "total": total,
        "page": page,
        "limit": limit,
        "items": paginated
    }

@router.get("/{list_id}", response_model=CollegeListOut)
def get_college_list_details(
    list_id: str,
    current_user: Dict[str, Any] = Depends(require_operator_or_admin)
):
    doc = db.get_doc("college_lists", list_id)
    if not doc:
        raise HTTPException(status_code=404, detail="Saved college list not found.")
    return doc

@router.put("/{list_id}", response_model=CollegeListOut)
def update_college_list(
    list_id: str,
    payload: UpdateCollegeListRequest,
    current_user: Dict[str, Any] = Depends(require_operator_or_admin)
):
    existing = db.get_doc("college_lists", list_id)
    if not existing:
        raise HTTPException(status_code=404, detail="College list not found.")

    now_iso = datetime.now(timezone.utc).isoformat()
    updates: Dict[str, Any] = {
        "updated_date": now_iso
    }

    if payload.increment_version:
        updates["version_number"] = int(existing.get("version_number", 1)) + 1

    if payload.colleges is not None:
        updates["colleges"] = [c.model_dump() for c in payload.colleges]

    if payload.student_details is not None:
        updates["student_details"] = payload.student_details.model_dump()

    history = existing.get("publication_history", [])
    history.append({
        "action": "EDITED",
        "by_user_id": current_user["user_id"],
        "by_user_name": current_user.get("display_name", "Operator"),
        "timestamp": now_iso,
        "notes": payload.notes or f"Version {updates.get('version_number', existing.get('version_number', 1))} saved."
    })
    updates["publication_history"] = history

    updated_doc = db.update_doc("college_lists", list_id, updates)

    db.log_activity(
        user_id=current_user["user_id"],
        user_name=current_user.get("display_name", "Operator"),
        action="UPDATE_LIST",
        related_id=list_id,
        details={"version": updates.get("version_number")}
    )

    return updated_doc

@router.post("/{list_id}/duplicate", response_model=CollegeListOut)
def duplicate_college_list(
    list_id: str,
    current_user: Dict[str, Any] = Depends(require_operator_or_admin)
):
    existing = db.get_doc("college_lists", list_id)
    if not existing:
        raise HTTPException(status_code=404, detail="Original college list not found.")

    now_iso = datetime.now(timezone.utc).isoformat()
    adm_year = existing.get("student_details", {}).get("admission_year", 2024)
    new_list_id = f"CAP-{adm_year}-{uuid.uuid4().hex[:6].upper()}"

    new_doc = existing.copy()
    new_doc["id"] = new_list_id
    new_doc["list_id"] = new_list_id
    new_doc["version_number"] = 1
    new_doc["publication_status"] = "Draft"
    new_doc["created_by"] = current_user["user_id"]
    new_doc["created_by_name"] = current_user.get("display_name", "Operator")
    new_doc["created_date"] = now_iso
    new_doc["updated_date"] = now_iso
    new_doc["publication_history"] = [
        {
            "action": "DUPLICATED",
            "by_user_id": current_user["user_id"],
            "by_user_name": current_user.get("display_name", "Operator"),
            "timestamp": now_iso,
            "notes": f"Duplicated from list {list_id}"
        }
    ]

    db.set_doc("college_lists", new_list_id, new_doc)

    db.log_activity(
        user_id=current_user["user_id"],
        user_name=current_user.get("display_name", "Operator"),
        action="DUPLICATE_LIST",
        related_id=new_list_id,
        details={"original_list_id": list_id}
    )

    return new_doc

@router.post("/{list_id}/publication", response_model=CollegeListOut)
def change_publication_status(
    list_id: str,
    req: PublicationActionRequest,
    current_user: Dict[str, Any] = Depends(require_operator_or_admin)
):
    existing = db.get_doc("college_lists", list_id)
    if not existing:
        raise HTTPException(status_code=404, detail="College list not found.")

    action = req.action.lower()
    valid_statuses = {
        "publish": "Published",
        "unpublish": "Unpublished",
        "archive": "Archived",
        "draft": "Draft"
    }
    if action not in valid_statuses:
        raise HTTPException(status_code=400, detail="Invalid action. Use 'publish', 'unpublish', 'archive', or 'draft'.")

    new_status = valid_statuses[action]
    now_iso = datetime.now(timezone.utc).isoformat()

    history = existing.get("publication_history", [])
    history.append({
        "action": action.upper(),
        "by_user_id": current_user["user_id"],
        "by_user_name": current_user.get("display_name", "User"),
        "timestamp": now_iso,
        "notes": req.notes or f"Status changed to {new_status}."
    })

    updates = {
        "publication_status": new_status,
        "updated_date": now_iso,
        "publication_history": history
    }

    updated_doc = db.update_doc("college_lists", list_id, updates)

    db.log_activity(
        user_id=current_user["user_id"],
        user_name=current_user.get("display_name", "User"),
        action=f"{action.upper()}_LIST",
        related_id=list_id,
        details={"status": new_status}
    )

    return updated_doc

@router.delete("/{list_id}")
def delete_college_list(
    list_id: str,
    current_user: Dict[str, Any] = Depends(require_operator_or_admin)
):
    existing = db.get_doc("college_lists", list_id)
    if not existing:
        raise HTTPException(status_code=404, detail="College list not found.")

    # Permissions check
    settings_doc = db.get_doc("settings", "global") or {}
    allow_operator = settings_doc.get("allow_operator_list_delete", False)
    if current_user["role"] != "admin" and not allow_operator:
        raise HTTPException(status_code=403, detail="Only administrators are authorized to permanently delete lists.")

    db.delete_doc("college_lists", list_id)

    db.log_activity(
        user_id=current_user["user_id"],
        user_name=current_user.get("display_name", "User"),
        action="DELETE_LIST",
        related_id=list_id,
        details={"student_name": existing.get("student_details", {}).get("student_name")}
    )

    return {"status": "success", "message": f"College list {list_id} permanently deleted."}
