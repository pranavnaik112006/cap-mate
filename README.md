# CAP Mate — Your Smart Companion for CAP Admissions

> **College Admission Prediction and List Management Portal for Maharashtra MHT CET CAP Admissions**

---

## 1. Project Overview

**CAP Mate** is an ed-tech recommendation engine and college-list management system purpose-built for Maharashtra State Common Entrance Test Cell (MHT CET) Centralized Admission Process (CAP).

The portal is designed exclusively for administrators and authorized counseling desk operators. **There is no student registration, student login, or student-facing predictor.**

### Core Capabilities:
- **Administrator & Operator Secure Login**: Role-based access control (RBAC) with forced first-login password updates.
- **Weighted Recommendation Engine**: Transparent, multi-criteria scoring algorithm combining:
  - **Cutoff Compatibility (50%)**: Matching category, gender-specific seat types (GOPENS, LOPENS, GOBCS, LOBCS, etc.), branch, and CAP rounds.
  - **NIRF Rankings (20%)**: Normalized 0–100 scale based on institutional rank.
  - **Placement Statistics (30%)**: Average salary package (in LPA) and placement percentages.
- **Dynamic List Customization**: Reorder college preferences, add colleges manually, compare multiple colleges side-by-side, and remove colleges.
- **Permanent Database Storage**: Full persistence in Firebase Firestore (with high-fidelity zero-config local fallback).
- **Admin-Controlled Publication**: Multi-stage lifecycle (`Draft` → `Published` → `Unpublished` → `Archived`) with complete audit trails.
- **Reporting & Export**: Branded PDF reports with official advisory disclaimers, formatted Excel spreadsheets (.xlsx), and CSV exports.
- **Dataset Import**: Ingest historical cutoffs, placements, rankings, and fees via CSV or Excel with column mapping and validation.
- **Operator Account Management**: Provision operators, assign unique IDs, reset credentials, and monitor operator activity logs.

---

## 2. Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 18 / Vite, TypeScript, Tailwind CSS |
| **Icons & Visuals** | Lucide React, Recharts |
| **Backend API** | Python 3.14 / FastAPI, Pydantic v2 |
| **Data Engine** | Pandas, NumPy |
| **Database** | Firebase Firestore (with automatic local document persistence fallback) |
| **Authentication** | Secure JWT with salted Bcrypt password hashing / Firebase Auth mapping |
| **Document Generation** | ReportLab (Branded PDF), OpenPyXL (Excel), CSV |
| **Testing** | Pytest, FastAPI TestClient, HTTPX |

---

## 3. Initial Administrator Account

In compliance with the project specifications, the initial administrator account is provisioned:

- **User ID / Login ID:** `9322092791`
- **Initial Password:** `11042006`
- **Role:** `admin` (Super Administrator)
- **Account Policy:** **Mandatory password update on first login**.

*(A demo operator account is also pre-seeded for immediate testing: Login ID: `operator01` / Password: `Operator@123`)*

---

## 4. System Architecture & Database Structure

CAP Mate implements the Firestore collections defined in Section 15:

1. **`users`**: User ID, Login ID, Display Name, Role (`admin` | `operator`), Account Status (`active` | `disabled`), Bcrypt Password Hash, `must_change_password`, Created Date, Last Login Timestamp.
2. **`colleges`**: College Code (e.g. `6006`, `3012`), College Name, University, Location, CAP Region, Approved Branches, Official Website, Autonomy Status.
3. **`cutoffs`**: College Code, Branch, Category (`OPEN`, `OBC`, `SC`, `ST`, `VJ/DT`, `NT-B`, `NT-C`, `NT-D`, `EWS`), Seat Type (`GOPENS`, `LOPENS`, etc.), Gender (`Male`, `Female`), CAP Round (`Round 1`, `Round 2`, `Round 3`), Admission Year (`2024`, `2023`), Cutoff Percentile.
4. **`rankings`**: College Code, NIRF Rank, Ranking Year, Normalized NIRF Score.
5. **`placements`**: College Code, Branch, Average Package (LPA), Highest Package, Placement Percentage, Placement Year.
6. **`fees`**: College Code, Branch, Annual Tuition/Fees (INR), Academic Year.
7. **`college_lists`**: List ID (e.g. `CAP-2024-XXXX`), Student Details, Preserved College Records with historical snapshots, Recommendation Weights, Version Number, Publication Status, Created By, Created Date, Updated Date, Publication History Audit.
8. **`activity_logs`**: User ID, Operator Name, Action Type, Related List ID, Audit Details, Timestamp.
9. **`settings`**: Configurable Cutoff Weight (0.50), NIRF Weight (0.20), Placement Weight (0.30), Near-Cutoff Tolerance (±2.0%), Default Year.

---

## 5. Recommendation Scoring Methodology

$$\text{Overall Score} = (\text{Cutoff Score} \times W_{\text{cutoff}}) + (\text{NIRF Score} \times W_{\text{nirf}}) + (\text{Placement Score} \times W_{\text{placement}})$$

### Compatibility Classification
- **Above Historical Cutoff**: Student Percentile $\ge$ Historical Cutoff + Tolerance (Default $\pm 2.0\%$)
- **Near Historical Cutoff**: Cutoff $-$ Tolerance $\le$ Student Percentile $<$ Cutoff + Tolerance
- **Below Historical Cutoff**: Student Percentile $<$ Cutoff $-$ Tolerance

> **Important Advisory:** Recommendation scores and compatibility tiers are calculated algorithmically for counseling guidance and **never** presented as admission guarantees. Actual allotment depends on State Merit Rank and CET Cell seat matrices.

---

## 6. Local Setup and Installation

### Prerequisites
- Python 3.10+ (Tested on Python 3.14)
- Node.js 18+ & npm 9+

### A. Backend Setup
1. Open PowerShell in `cap-mate/backend`:
   ```powershell
   cd backend
   .\venv\Scripts\Activate.ps1
   pip install -r requirements.txt
   ```
2. Start the FastAPI development server:
   ```powershell
   uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
   ```
   The backend API will be available at: `http://127.0.0.1:8000`  
   API Interactive Docs: `http://127.0.0.1:8000/docs`

### B. Frontend Setup
1. Open a new terminal in `cap-mate/frontend`:
   ```powershell
   cd frontend
   npm install
   npm run dev
   ```
2. Open your browser and navigate to: `http://localhost:3000`

---

## 7. Firebase Cloud Firestore Configuration

CAP Mate includes a **dual-mode database engine**:
- **Out of the box**: Operates instantly with zero configuration using the thread-safe persistent document store in `backend/data/firestore_collections/`.
- **Connecting to Google Cloud Firestore**:
  1. Go to Firebase Console → Project Settings → Service Accounts.
  2. Generate a new private key and save the JSON file (e.g. `serviceAccountKey.json`).
  3. Create or update `backend/.env`:
     ```env
     FIREBASE_PROJECT_ID="your-firebase-project-id"
     FIREBASE_CREDENTIALS_PATH="C:/path/to/serviceAccountKey.json"
     ```
  4. Restart the backend server. CAP Mate will automatically connect to Cloud Firestore.

---

## 8. Automated Test Results

The automated test suite verifies all critical requirements:

```powershell
cd backend
.\venv\Scripts\pytest
```

**Results:**
- `test_health`: API health check passed.
- `test_login_invalid_credentials`: Unauthenticated rejection verified.
- `test_login_success_and_first_login_flag`: Administrator JWT issued and `must_change_password` enforced.
- `test_password_change`: Password change lifecycle and hash verification passed.
- `test_dashboard_stats`: Real-time calculation from Firestore collections passed.
- `test_recommendation_filtering_and_scoring`: Cutoff compatibility and multi-criteria weighting verified.
- `test_gender_specific_seat_filtering`: Women's seat types and quota rules validated.
- `test_save_and_retrieve_college_list`: List saving, versioning, and publication lifecycle verified.
- `test_export_pdf_and_excel`: PDF generation with ReportLab, Excel with OpenPyXL, and CSV downloads passed.

**100% Tests Passed (9 passed, 0 failed).**

---

## 9. Operator Workflow Summary

1. Log in with User ID `9322092791` and initial password `11042006`.
2. Follow prompt to set your new private administrator password.
3. On the Dashboard, click **Generate College List**.
4. Enter candidate details (e.g. Name, Percentile: 98.75, Category: OBC, Gender: Male, Region: Pune).
5. Review the recommendations, reorder colleges or compare top institutes.
6. Click **Save List** (permanently saved with a unique List ID).
7. Click **Publish** to approve the counseling list.
8. Export the personalized report as **PDF** or **Excel**.
#   c a p - m a t e  
 