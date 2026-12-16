from fastapi import APIRouter, Depends, HTTPException, status
from datetime import datetime, timezone
from typing import Dict, Any
from app.models.schemas import LoginRequest, TokenResponse, ChangePasswordRequest, UserOut
from app.core.security import verify_password, get_password_hash, create_access_token
from app.core.dependencies import get_current_user
from app.db.firestore_client import db

router = APIRouter(prefix="/auth", tags=["Authentication"])

@router.post("/login", response_model=TokenResponse)
def login(creds: LoginRequest):
    user_id = creds.user_id.strip()
    user = db.get_doc("users", user_id)

    # Allow lookup by login_id as well
    if not user:
        all_users = db.list_collection("users")
        for u in all_users:
            if u.get("login_id") == user_id:
                user = u
                break

    if not user or not verify_password(creds.password, user.get("password_hash", "")):
        # Generic error message as required: do not reveal which credential was incorrect
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials. Please verify your User ID and password."
        )

    if user.get("account_status") != "active":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is currently disabled. Please contact the administrator."
        )

    # Record last login
    now_iso = datetime.now(timezone.utc).isoformat()
    db.update_doc("users", user["user_id"], {"last_login_at": now_iso})
    db.log_activity(user["user_id"], user.get("display_name", "User"), "LOGIN", details="Successful portal login")

    access_token = create_access_token(data={"sub": user["user_id"], "role": user.get("role", "operator")})

    user_info = {
        "user_id": user["user_id"],
        "login_id": user.get("login_id", user["user_id"]),
        "display_name": user.get("display_name", "User"),
        "role": user.get("role", "operator"),
        "account_status": user.get("account_status", "active"),
        "must_change_password": user.get("must_change_password", False),
        "created_at": user.get("created_at", now_iso),
        "last_login_at": now_iso
    }

    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": user_info,
        "must_change_password": user.get("must_change_password", False)
    }

@router.post("/change-password")
def change_password(req: ChangePasswordRequest, current_user: Dict[str, Any] = Depends(get_current_user)):
    user_id = current_user["user_id"]
    user = db.get_doc("users", user_id)

    if not user or not verify_password(req.current_password, user.get("password_hash", "")):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password verification failed."
        )

    if len(req.new_password) < 6:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New password must be at least 6 characters in length."
        )

    new_hash = get_password_hash(req.new_password)
    db.update_doc("users", user_id, {
        "password_hash": new_hash,
        "must_change_password": False,
        "password_updated_at": datetime.now(timezone.utc).isoformat()
    })

    db.log_activity(user_id, user.get("display_name", "User"), "PASSWORD_CHANGE", details="Password changed successfully")
    return {"status": "success", "message": "Password updated successfully."}

@router.get("/me", response_model=UserOut)
def get_current_user_profile(current_user: Dict[str, Any] = Depends(get_current_user)):
    return {
        "user_id": current_user["user_id"],
        "login_id": current_user.get("login_id", current_user["user_id"]),
        "display_name": current_user.get("display_name", "User"),
        "role": current_user.get("role", "operator"),
        "account_status": current_user.get("account_status", "active"),
        "must_change_password": current_user.get("must_change_password", False),
        "created_at": current_user.get("created_at", ""),
        "last_login_at": current_user.get("last_login_at")
    }
