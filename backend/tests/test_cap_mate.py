import pytest
import io
import json
from fastapi.testclient import TestClient
from app.main import app
from app.core.config import settings
from app.db.firestore_client import db
from app.core.security import get_password_hash

client = TestClient(app)

@pytest.fixture(scope="session", autouse=True)
def setup_test_db():
    from app.db.seed_data import seed_database
    seed_database()
    # Make sure admin user exists with standard test password
    admin_id = settings.INITIAL_ADMIN_USER_ID
    db.set_doc("users", admin_id, {
        "id": admin_id,
        "user_id": admin_id,
        "login_id": admin_id,
        "display_name": "Super Administrator",
        "role": "admin",
        "account_status": "active",
        "password_hash": get_password_hash(settings.INITIAL_ADMIN_PASSWORD),
        "must_change_password": True,
        "created_at": "2026-09-29T00:00:00Z"
    })

def test_health():
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json()["app"] == "CAP Mate"

def test_login_invalid_credentials():
    res = client.post("/api/auth/login", json={"user_id": "9322092791", "password": "wrongpassword"})
    assert res.status_code == 401
    assert "Invalid credentials" in res.json()["detail"]

def test_login_success_and_first_login_flag():
    res = client.post("/api/auth/login", json={
        "user_id": settings.INITIAL_ADMIN_USER_ID,
        "password": settings.INITIAL_ADMIN_PASSWORD
    })
    assert res.status_code == 200
    data = res.json()
    assert "access_token" in data
    assert data["user"]["user_id"] == settings.INITIAL_ADMIN_USER_ID
    assert data["user"]["role"] == "admin"
    assert data["must_change_password"] is True

def test_password_change():
    # Login to get token
    login_res = client.post("/api/auth/login", json={
        "user_id": settings.INITIAL_ADMIN_USER_ID,
        "password": settings.INITIAL_ADMIN_PASSWORD
    })
    token = login_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Change password
    change_res = client.post("/api/auth/change-password", headers=headers, json={
        "current_password": settings.INITIAL_ADMIN_PASSWORD,
        "new_password": "NewSecurePassword#2026"
    })
    assert change_res.status_code == 200

    # Reset back to initial password for subsequent tests
    client.post("/api/auth/change-password", headers=headers, json={
        "current_password": "NewSecurePassword#2026",
        "new_password": settings.INITIAL_ADMIN_PASSWORD
    })

def test_dashboard_stats():
    login_res = client.post("/api/auth/login", json={
        "user_id": settings.INITIAL_ADMIN_USER_ID,
        "password": settings.INITIAL_ADMIN_PASSWORD
    })
    token = login_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    res = client.get("/api/dashboard/stats", headers=headers)
    assert res.status_code == 200
    stats = res.json()
    assert "total_colleges" in stats
    assert stats["total_colleges"] >= 10
    assert "total_saved_lists" in stats

def test_recommendation_filtering_and_scoring():
    login_res = client.post("/api/auth/login", json={
        "user_id": settings.INITIAL_ADMIN_USER_ID,
        "password": settings.INITIAL_ADMIN_PASSWORD
    })
    token = login_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # High percentile Pune Computer Engineering test
    payload = {
        "student_name": "Rohan Deshmukh",
        "percentile": 99.65,
        "category": "OPEN",
        "gender": "Male",
        "region": "Pune",
        "preferred_branches": ["Computer Engineering"],
        "cap_round": "Round 1",
        "admission_year": 2024,
        "focus_preference": "Balanced"
    }

    res = client.post("/api/recommendation/generate", headers=headers, json=payload)
    assert res.status_code == 200
    data = res.json()
    assert data["student_details"]["student_name"] == "Rohan Deshmukh"
    assert len(data["colleges"]) > 0

    # Top recommendation should have high cutoff compatibility
    first_col = data["colleges"][0]
    assert first_col["region"] == "Pune"
    assert first_col["branch"] == "Computer Engineering"
    assert first_col["overall_score"] > 70.0
    assert first_col["compatibility"] in ["Above historical cutoff", "Near historical cutoff", "Below historical cutoff"]

def test_gender_specific_seat_filtering():
    login_res = client.post("/api/auth/login", json={
        "user_id": settings.INITIAL_ADMIN_USER_ID,
        "password": settings.INITIAL_ADMIN_PASSWORD
    })
    token = login_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Female candidate
    payload = {
        "student_name": "Ananya Kulkarni",
        "percentile": 98.40,
        "category": "OPEN",
        "gender": "Female",
        "region": "Pune",
        "preferred_branches": ["Computer Engineering", "Information Technology"],
        "cap_round": "Round 1",
        "admission_year": 2024
    }

    res = client.post("/api/recommendation/generate", headers=headers, json=payload)
    assert res.status_code == 200
    data = res.json()
    assert len(data["colleges"]) > 0
    # Cummins College (all women) should be present and scored
    cummins_present = any("Cummins" in c["college_name"] for c in data["colleges"])
    assert cummins_present is True

def test_save_and_retrieve_college_list():
    login_res = client.post("/api/auth/login", json={
        "user_id": settings.INITIAL_ADMIN_USER_ID,
        "password": settings.INITIAL_ADMIN_PASSWORD
    })
    token = login_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    gen_payload = {
        "student_name": "Pooja Patil",
        "percentile": 97.20,
        "category": "OBC",
        "gender": "Female",
        "region": "Mumbai",
        "preferred_branches": ["Computer Engineering"],
        "cap_round": "Round 1",
        "admission_year": 2024
    }
    gen_res = client.post("/api/recommendation/generate", headers=headers, json=gen_payload)
    gen_data = gen_res.json()

    save_payload = {
        "student_details": gen_data["student_details"],
        "colleges": gen_data["colleges"],
        "recommendation_weights": gen_data["weights_used"],
        "publication_status": "Draft",
        "notes": "Verified candidate details"
    }

    save_res = client.post("/api/college-lists/save", headers=headers, json=save_payload)
    assert save_res.status_code == 200
    saved_doc = save_res.json()
    list_id = saved_doc["list_id"]
    assert list_id.startswith("CAP-2024-")
    assert saved_doc["student_details"]["student_name"] == "Pooja Patil"

    # Retrieve by ID
    get_res = client.get(f"/api/college-lists/{list_id}", headers=headers)
    assert get_res.status_code == 200
    assert get_res.json()["list_id"] == list_id

    # Test Publication Flow
    pub_res = client.post(f"/api/college-lists/{list_id}/publication", headers=headers, json={"action": "publish", "notes": "Approved for student"})
    assert pub_res.status_code == 200
    assert pub_res.json()["publication_status"] == "Published"

    # Test Unpublish Flow
    unpub_res = client.post(f"/api/college-lists/{list_id}/publication", headers=headers, json={"action": "unpublish", "notes": "Correction requested"})
    assert unpub_res.status_code == 200
    assert unpub_res.json()["publication_status"] == "Unpublished"

def test_export_pdf_and_excel():
    login_res = client.post("/api/auth/login", json={
        "user_id": settings.INITIAL_ADMIN_USER_ID,
        "password": settings.INITIAL_ADMIN_PASSWORD
    })
    token = login_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Fetch any saved list
    lists_res = client.get("/api/college-lists", headers=headers)
    items = lists_res.json()["items"]
    assert len(items) > 0
    test_id = items[0]["list_id"]

    # PDF Export test
    pdf_res = client.get(f"/api/export/pdf/{test_id}", headers=headers)
    assert pdf_res.status_code == 200
    assert pdf_res.headers["content-type"] == "application/pdf"
    assert len(pdf_res.content) > 1000

    # Excel Export test
    xlsx_res = client.get(f"/api/export/excel/{test_id}", headers=headers)
    assert xlsx_res.status_code == 200
    assert "openxmlformats" in xlsx_res.headers["content-type"]
    assert len(xlsx_res.content) > 1000

    # CSV Export test
    csv_res = client.get(f"/api/export/csv/{test_id}", headers=headers)
    assert csv_res.status_code == 200
    assert "text/csv" in csv_res.headers["content-type"]
    assert "College Code" in csv_res.text
