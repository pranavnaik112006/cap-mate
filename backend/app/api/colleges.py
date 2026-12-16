from fastapi import APIRouter, Depends, HTTPException, Query, status
from typing import Dict, Any, List, Optional
from datetime import datetime, timezone
from app.models.schemas import CollegeCreate, CollegeUpdate, CutoffEntry, PlacementEntry, RankingEntry, FeeEntry
from app.core.dependencies import require_operator_or_admin, require_admin
from app.db.firestore_client import db

router = APIRouter(prefix="/colleges", tags=["College Database"])

@router.get("")
def list_colleges(
    search: Optional[str] = None,
    region: Optional[str] = None,
    branch: Optional[str] = None,
    current_user: Dict[str, Any] = Depends(require_operator_or_admin)
):
    colleges = db.list_collection("colleges")
    rankings = {r.get("college_code"): r for r in db.list_collection("rankings")}
    placements = {p.get("college_code"): p for p in db.list_collection("placements")}
    fees = {f.get("college_code"): f for f in db.list_collection("fees")}

    results = []
    for col in colleges:
        code = col.get("college_code")
        if search:
            s = search.lower().strip()
            name_match = s in col.get("college_name", "").lower()
            code_match = s in code.lower()
            loc_match = s in col.get("location", "").lower()
            if not (name_match or code_match or loc_match):
                continue

        if region and region != "All" and col.get("cap_region") != region:
            continue

        if branch and branch != "All" and branch not in col.get("branches", []):
            continue

        r_info = rankings.get(code, {})
        p_info = placements.get(code, {})
        f_info = fees.get(code, {})

        results.append({
            **col,
            "nirf_rank": r_info.get("nirf_rank", "Unavailable"),
            "ranking_year": r_info.get("ranking_year", 2024),
            "average_package": p_info.get("average_package"),
            "placement_percentage": p_info.get("placement_percentage"),
            "annual_fees": f_info.get("annual_fee")
        })

    return results

@router.get("/{code}")
def get_college_detail(
    code: str,
    current_user: Dict[str, Any] = Depends(require_operator_or_admin)
):
    col = db.get_doc("colleges", code)
    if not col:
        raise HTTPException(status_code=404, detail="College not found.")

    all_cutoffs = [c for c in db.list_collection("cutoffs") if c.get("college_code") == code]
    all_rankings = [r for r in db.list_collection("rankings") if r.get("college_code") == code]
    all_placements = [p for p in db.list_collection("placements") if p.get("college_code") == code]
    all_fees = [f for f in db.list_collection("fees") if f.get("college_code") == code]

    return {
        "college": col,
        "cutoffs": all_cutoffs,
        "rankings": all_rankings,
        "placements": all_placements,
        "fees": all_fees
    }

@router.post("", status_code=201)
def add_college(
    data: CollegeCreate,
    current_user: Dict[str, Any] = Depends(require_admin)
):
    code = data.college_code.strip()
    if db.get_doc("colleges", code):
        raise HTTPException(status_code=400, detail=f"College with code {code} already exists.")

    now_iso = datetime.now(timezone.utc).isoformat()
    doc = {
        "college_id": f"COL_{code}",
        "college_code": code,
        "college_name": data.college_name.strip(),
        "university": data.university.strip(),
        "location": data.location.strip(),
        "cap_region": data.cap_region.strip(),
        "branches": data.branches,
        "official_website": data.official_website or "",
        "autonomous": data.autonomous,
        "status": data.status,
        "created_at": now_iso
    }
    db.set_doc("colleges", code, doc)

    db.log_activity(current_user["user_id"], current_user.get("display_name", "Admin"), "ADD_COLLEGE", related_id=code)
    return doc

@router.put("/{code}")
def update_college(
    code: str,
    data: CollegeUpdate,
    current_user: Dict[str, Any] = Depends(require_admin)
):
    col = db.get_doc("colleges", code)
    if not col:
        raise HTTPException(status_code=404, detail="College not found.")

    updates = {k: v for k, v in data.model_dump().items() if v is not None}
    updates["updated_at"] = datetime.now(timezone.utc).isoformat()
    updated = db.update_doc("colleges", code, updates)

    db.log_activity(current_user["user_id"], current_user.get("display_name", "Admin"), "UPDATE_COLLEGE", related_id=code)
    return updated

@router.delete("/{code}")
def delete_college(
    code: str,
    current_user: Dict[str, Any] = Depends(require_admin)
):
    col = db.get_doc("colleges", code)
    if not col:
        raise HTTPException(status_code=404, detail="College not found.")

    db.delete_doc("colleges", code)
    db.log_activity(current_user["user_id"], current_user.get("display_name", "Admin"), "DELETE_COLLEGE", related_id=code)
    return {"status": "success", "message": f"College {code} removed from database."}
