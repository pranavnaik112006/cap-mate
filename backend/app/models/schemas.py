from typing import List, Optional, Dict, Any, Union
from pydantic import BaseModel, Field
from datetime import datetime

# --- Auth Schemas ---
class LoginRequest(BaseModel):
    user_id: str
    password: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: Dict[str, Any]
    must_change_password: bool = False

class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str

class CreateOperatorRequest(BaseModel):
    login_id: str
    display_name: str
    initial_password: str
    role: str = "operator"

class UpdateOperatorRequest(BaseModel):
    display_name: Optional[str] = None
    account_status: Optional[str] = None  # active, disabled
    new_password: Optional[str] = None

class UserOut(BaseModel):
    user_id: str
    login_id: str
    display_name: str
    role: str
    account_status: str
    must_change_password: bool
    created_at: str
    last_login_at: Optional[str] = None

# --- Recommendation & College Record Schemas ---
class StudentDetails(BaseModel):
    student_name: str
    percentile: float = Field(..., ge=0.0, le=100.0)
    category: str  # OPEN, OBC, SC, ST, VJ/DT, NT-B, NT-C, NT-D, EWS, Other
    gender: str    # Male, Female
    region: str    # Mumbai, Pune, Nagpur, Nashik, Amravati, Chhatrapati Sambhajinagar, Kolhapur, Other Maharashtra, All regions
    preferred_branches: List[str]  # e.g. ["Computer Engineering", "Information Technology", ...]
    cap_round: str = "Round 1"     # Round 1, Round 2, Round 3, All rounds
    admission_year: int = 2024
    max_annual_fees: Optional[float] = None
    focus_preference: Optional[str] = "Balanced" # Placement-focused, Balanced, Cutoff-focused

class CollegeRecord(BaseModel):
    id: Optional[str] = None
    college_code: str
    college_name: str
    university: str
    branch: str
    region: str
    location: str
    historical_cutoff: Optional[float] = None
    seat_type_matched: Optional[str] = None
    nirf_rank: Optional[Union[int, str]] = "Unavailable"
    ranking_year: Optional[int] = None
    nirf_score: float = 0.0
    average_package: Optional[float] = None # in LPA
    placement_percentage: Optional[float] = None
    placement_year: Optional[int] = None
    placement_score: float = 0.0
    annual_fees: Optional[float] = None
    cutoff_score: float = 0.0
    overall_score: float = 0.0
    compatibility: str = "Near historical cutoff" # "Above historical cutoff", "Near historical cutoff", "Below historical cutoff"
    official_website: Optional[str] = None
    order_index: Optional[int] = 0

class GenerateListResponse(BaseModel):
    student_details: StudentDetails
    colleges: List[CollegeRecord]
    total_matched: int
    weights_used: Dict[str, float]
    generated_at: str

# --- Saved College List Schemas ---
class SaveCollegeListRequest(BaseModel):
    list_id: Optional[str] = None
    student_details: StudentDetails
    colleges: List[CollegeRecord]
    recommendation_weights: Dict[str, float]
    publication_status: str = "Draft" # Draft, Published, Unpublished, Archived
    notes: Optional[str] = None

class CollegeListOut(BaseModel):
    list_id: str
    student_details: StudentDetails
    colleges: List[CollegeRecord]
    recommendation_weights: Dict[str, float]
    version_number: int = 1
    publication_status: str = "Draft"
    created_by: str
    created_by_name: Optional[str] = None
    created_date: str
    updated_date: str
    publication_history: List[Dict[str, Any]] = []

class UpdateCollegeListRequest(BaseModel):
    colleges: Optional[List[CollegeRecord]] = None
    student_details: Optional[StudentDetails] = None
    notes: Optional[str] = None
    increment_version: bool = True

class PublicationActionRequest(BaseModel):
    action: str # publish, unpublish, archive
    notes: Optional[str] = ""

# --- College Database Management Schemas ---
class CollegeCreate(BaseModel):
    college_code: str
    college_name: str
    university: str
    location: str
    cap_region: str
    branches: List[str]
    official_website: Optional[str] = ""
    autonomous: bool = False
    status: str = "Autonomous"

class CollegeUpdate(BaseModel):
    college_name: Optional[str] = None
    university: Optional[str] = None
    location: Optional[str] = None
    cap_region: Optional[str] = None
    branches: Optional[List[str]] = None
    official_website: Optional[str] = None
    autonomous: Optional[bool] = None
    status: Optional[str] = None

class CutoffEntry(BaseModel):
    college_code: str
    branch: str
    category: str
    seat_type: str
    gender: str = "All"
    cap_round: str
    admission_year: int
    cutoff_percentile: float

class PlacementEntry(BaseModel):
    college_code: str
    branch: str
    average_package: float
    highest_package: Optional[float] = None
    placement_percentage: float
    placement_year: int

class RankingEntry(BaseModel):
    college_code: str
    nirf_rank: Optional[int] = None
    ranking_year: int
    nirf_score: Optional[float] = None

class FeeEntry(BaseModel):
    college_code: str
    branch: str
    annual_fee: float
    academic_year: str

# --- Settings Schemas ---
class SettingsModel(BaseModel):
    cutoff_weight: float = 0.50
    nirf_weight: float = 0.20
    placement_weight: float = 0.30
    near_cutoff_range: float = 2.0
    default_admission_year: int = 2024
    allow_operator_list_delete: bool = False

# --- Activity Log & Dashboard Stats ---
class ActivityLogOut(BaseModel):
    id: str
    user_id: str
    user_name: str
    action: str
    related_id: Optional[str] = None
    details: Optional[Any] = None
    timestamp: str

class DashboardStats(BaseModel):
    total_generated_lists: int
    total_saved_lists: int
    published_lists: int
    unpublished_lists: int
    total_colleges: int
    total_operators: int
