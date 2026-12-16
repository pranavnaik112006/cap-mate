from fastapi import APIRouter, Depends, HTTPException, status
from typing import Dict, Any, List
from datetime import datetime, timezone
import uuid
from app.models.schemas import CreateOperatorRequest, UpdateOperatorRequest, UserOut
from app.core.security import get_password_hash
from app.core.dependencies import require_admin
from app.db.firestore_client import db

router = APIRouter(prefix="/operators", tags=["Operator Management"])

@router.get("", response_model=List[UserOut])
def list_operators(current_user: Dict[str, Any] = Depends(require_admin)):
    all_users = db.list_collection("users")
    operators = [u for u in all_users if u.get("role") == "operator"]
    operators.sort(key=lambda x: x.get("created_at", ""), reverse=True)
    return operators

@router.post("", response_model=UserOut, status_code=201)
def create_operator(
    req: CreateOperatorRequest,
    current_user: Dict[str, Any] = Depends(require_admin)
):
    login_id = req.login_id.strip()
    if not login_id:
        raise HTTPException(status_code=400, detail="Login ID cannot be empty.")

    # Check uniqueness
    all_users = db.list_collection("users")
    if any(u.get("login_id") == login_id or u.get("user_id") == login_id for u in all_users):
        raise HTTPException(status_code=400, detail=f"User with login ID '{login_id}' already exists.")

    if len(req.initial_password) < 6:
        raise HTTPException(status_code=400, detail="Initial password must be at least 6 characters.")

    user_id = f"OP_{uuid.uuid4().hex[:6]}"
    now_iso = datetime.now(timezone.utc).isoformat()
    new_user = {
        "id": user_id,
        "user_id": user_id,
        "login_id": login_id,
        "display_name": req.display_name.strip(),
        "role": "operator",
        "account_status": "active",
        "password_hash": get_password_hash(req.initial_password),
        "must_change_password": True, # Require password update on initial login
        "created_at": now_iso,
        "last_login_at": None
    }

    db.set_doc("users", user_id, new_user)
    db.log_activity(
        user_id=current_user["user_id"],
        user_name=current_user.get("display_name", "Admin"),
        action="CREATE_OPERATOR",
        related_id=user_id,
        details={"login_id": login_id, "name": req.display_name}
    )

    return new_user

@router.put("/{user_id}", response_model=UserOut)
def update_operator(
    user_id: str,
    req: UpdateOperatorRequest,
    current_user: Dict[str, Any] = Depends(require_admin)
):
    op = db.get_doc("users", user_id)
    if not op or op.get("role") != "operator":
        raise HTTPException(status_code=404, detail="Operator account not found.")

    updates: Dict[str, Any] = {}
    if req.display_name:
        updates["display_name"] = req.display_name.strip()
    if req.account_status:
        if req.account_status not in ["active", "disabled"]:
            raise HTTPException(status_code=400, detail="Account status must be 'active' or 'disabled'.")
        updates["account_status"] = req.account_status
    if req.new_password:
        if len(req.new_password) < 6:
            raise HTTPException(status_code=400, detail="Password must be at least 6 characters.")
        updates["password_hash"] = get_password_hash(req.new_password)
        updates["must_change_password"] = True

    updated_user = db.update_doc("users", user_id, updates)
    db.log_activity(
        user_id=current_user["user_id"],
        user_name=current_user.get("display_name", "Admin"),
        action="UPDATE_OPERATOR",
        related_id=user_id,
        details={"status": req.account_status, "password_reset": bool(req.new_password)}
    )

    return updated_user

@router.get("/{user_id}/activity")
def get_operator_activity(
    user_id: str,
    current_user: Dict[str, Any] = Depends(require_admin)
):
    op = db.get_doc("users", user_id)
    if not op:
        raise HTTPException(status_code=404, detail="Operator not found.")

    logs = [log for log in db.list_collection("activity_logs") if log.get("user_id") == user_id]
    logs.sort(key=lambda x: x.get("timestamp", ""), reverse=True)
    return logs
