from fastapi import APIRouter, Depends, HTTPException, status
from typing import Dict, Any
from app.models.schemas import StudentDetails, GenerateListResponse
from app.core.dependencies import require_operator_or_admin
from app.services.recommendation_engine import recommendation_engine
from app.db.firestore_client import db

router = APIRouter(prefix="/recommendation", tags=["Recommendation Engine"])

@router.post("/generate", response_model=GenerateListResponse)
def generate_college_list(
    student: StudentDetails,
    current_user: Dict[str, Any] = Depends(require_operator_or_admin)
):
    # Validation
    if not student.student_name or len(student.student_name.strip()) == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Student name is required."
        )

    if student.percentile < 0.0 or student.percentile > 100.0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="MHT CET percentile must be between 0.0 and 100.0."
        )

    if not student.preferred_branches:
        student.preferred_branches = ["All branches"]

    # Execute recommendation engine
    results = recommendation_engine.generate_recommendations(student)

    # Log activity
    db.log_activity(
        user_id=current_user["user_id"],
        user_name=current_user.get("display_name", "Operator"),
        action="GENERATE_LIST",
        details={
            "student_name": student.student_name,
            "percentile": student.percentile,
            "category": student.category,
            "matched_colleges_count": results.total_matched
        }
    )

    return results
