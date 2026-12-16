from fastapi import APIRouter, Depends, Query
from typing import Dict, Any, Optional
from app.core.dependencies import require_operator_or_admin
from app.db.firestore_client import db
from app.models.schemas import DashboardStats

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])

@router.get("/stats", response_model=DashboardStats)
def get_dashboard_stats(current_user: Dict[str, Any] = Depends(require_operator_or_admin)):
    all_lists = db.list_collection("college_lists")
    colleges = db.list_collection("colleges")
    users = db.list_collection("users")

    total_saved = len(all_lists)
    # Total generated lists counts both saved lists and generation activities logged
    activity_logs = db.list_collection("activity_logs")
    gen_activities = sum(1 for a in activity_logs if a.get("action") == "GENERATE_LIST")
    total_generated = max(total_saved, gen_activities + total_saved)

    published = sum(1 for l in all_lists if l.get("publication_status") == "Published")
    unpublished = sum(1 for l in all_lists if l.get("publication_status") in ["Unpublished", "Draft"])

    total_operators = sum(1 for u in users if u.get("role") == "operator")

    return {
        "total_generated_lists": total_generated,
        "total_saved_lists": total_saved,
        "published_lists": published,
        "unpublished_lists": unpublished,
        "total_colleges": len(colleges),
        "total_operators": total_operators
    }

@router.get("/recent-activity")
def get_recent_activity(
    search: Optional[str] = None,
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1, le=100),
    current_user: Dict[str, Any] = Depends(require_operator_or_admin)
):
    all_lists = db.list_collection("college_lists")

    # Sort descending by updated_date or created_date
    all_lists.sort(key=lambda x: x.get("updated_date", x.get("created_date", "")), reverse=True)

    if search:
        s = search.lower().strip()
        all_lists = [
            l for l in all_lists
            if s in l.get("student_details", {}).get("student_name", "").lower()
            or s in l.get("list_id", "").lower()
            or s in l.get("student_details", {}).get("category", "").lower()
            or s in l.get("created_by_name", "").lower()
        ]

    total_records = len(all_lists)
    start = (page - 1) * limit
    end = start + limit
    paginated = all_lists[start:end]

    results = []
    for l in paginated:
        st = l.get("student_details", {})
        results.append({
            "list_id": l.get("list_id"),
            "student_name": st.get("student_name", "N/A"),
            "percentile": st.get("percentile", 0.0),
            "category": st.get("category", "OPEN"),
            "gender": st.get("gender", "Male"),
            "region": st.get("region", "All regions"),
            "college_count": len(l.get("colleges", [])),
            "created_date": l.get("created_date"),
            "updated_date": l.get("updated_date"),
            "created_by": l.get("created_by_name") or l.get("created_by", "System"),
            "publication_status": l.get("publication_status", "Draft"),
            "version_number": l.get("version_number", 1)
        })

    return {
        "total": total_records,
        "page": page,
        "limit": limit,
        "items": results
    }

@router.get("/logs")
def get_activity_logs(
    limit: int = Query(25, ge=1, le=200),
    current_user: Dict[str, Any] = Depends(require_operator_or_admin)
):
    logs = db.list_collection("activity_logs")
    logs.sort(key=lambda x: x.get("timestamp", ""), reverse=True)
    return logs[:limit]
