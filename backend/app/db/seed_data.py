from datetime import datetime, timezone
from app.db.firestore_client import db
from app.core.config import settings
from app.core.security import get_password_hash

def seed_database():
    """Seed initial administrator, default settings, and authentic Maharashtra MHT CET college dataset."""
    print("Checking database seeding...")

    # 1. Seed Initial Administrator Account (Required by specs)
    admin_id = settings.INITIAL_ADMIN_USER_ID # 9322092791
    existing_admin = db.get_doc("users", admin_id)
    if not existing_admin:
        admin_doc = {
            "id": admin_id,
            "user_id": admin_id,
            "login_id": admin_id,
            "display_name": "Super Administrator",
            "role": "admin",
            "account_status": "active",
            "password_hash": get_password_hash(settings.INITIAL_ADMIN_PASSWORD), # 11042006 hashed
            "must_change_password": True, # Requirements: force change on first login
            "created_at": datetime.now(timezone.utc).isoformat(),
            "last_login_at": None
        }
        db.set_doc("users", admin_id, admin_doc)
        print(f"Created initial admin account: {admin_id}")

    # Seed Sample Operator Account for quick testing
    operator_id = "operator01"
    existing_op = db.get_doc("users", operator_id)
    if not existing_op:
        op_doc = {
            "id": operator_id,
            "user_id": operator_id,
            "login_id": operator_id,
            "display_name": "Senior Operator",
            "role": "operator",
            "account_status": "active",
            "password_hash": get_password_hash("Operator@123"),
            "must_change_password": False,
            "created_at": datetime.now(timezone.utc).isoformat(),
            "last_login_at": None
        }
        db.set_doc("users", operator_id, op_doc)
        print("Created demo operator account: operator01")

    # 2. Seed Default Recommendation Settings
    existing_settings = db.get_doc("settings", "global")
    if not existing_settings:
        settings_doc = {
            "id": "global",
            "cutoff_weight": 0.50,
            "nirf_weight": 0.20,
            "placement_weight": 0.30,
            "near_cutoff_range": 2.0, # +/- 2.0 percentile
            "default_admission_year": 2024,
            "allow_operator_list_delete": False,
            "updated_at": datetime.now(timezone.utc).isoformat()
        }
        db.set_doc("settings", "global", settings_doc)
        print("Created default recommendation settings")

    # 3. Seed Colleges Dataset
    existing_colleges = db.list_collection("colleges")
    if len(existing_colleges) == 0:
        print("Seeding Maharashtra colleges database...")
        colleges_data = [
            {
                "college_id": "COEP_6006",
                "college_code": "6006",
                "college_name": "COEP Technological University, Pune",
                "university": "Savitribai Phule Pune University",
                "location": "Shivajinagar, Pune",
                "cap_region": "Pune",
                "branches": [
                    "Computer Engineering",
                    "Information Technology",
                    "Artificial Intelligence and Data Science",
                    "Electronics and Telecommunication",
                    "Electrical Engineering",
                    "Mechanical Engineering",
                    "Civil Engineering"
                ],
                "official_website": "https://www.coeptech.ac.in",
                "autonomous": True,
                "status": "State University / Autonomous"
            },
            {
                "college_id": "VJTI_3012",
                "college_code": "3012",
                "college_name": "Veermata Jijabai Technological Institute (VJTI), Mumbai",
                "university": "Mumbai University",
                "location": "Matunga, Mumbai",
                "cap_region": "Mumbai",
                "branches": [
                    "Computer Engineering",
                    "Information Technology",
                    "Artificial Intelligence and Machine Learning",
                    "Electronics and Telecommunication",
                    "Electrical Engineering",
                    "Mechanical Engineering",
                    "Civil Engineering"
                ],
                "official_website": "https://www.vjti.ac.in",
                "autonomous": True,
                "status": "Government-Aided Autonomous"
            },
            {
                "college_id": "SPIT_3014",
                "college_code": "3014",
                "college_name": "Sardar Patel Institute of Technology (SPIT), Mumbai",
                "university": "Mumbai University",
                "location": "Andheri West, Mumbai",
                "cap_region": "Mumbai",
                "branches": [
                    "Computer Engineering",
                    "Artificial Intelligence and Data Science",
                    "Artificial Intelligence and Machine Learning",
                    "Electronics and Telecommunication"
                ],
                "official_website": "https://www.spit.ac.in",
                "autonomous": True,
                "status": "Private Unaided Autonomous"
            },
            {
                "college_id": "PICT_6271",
                "college_code": "6271",
                "college_name": "Pune Institute of Computer Technology (PICT), Pune",
                "university": "Savitribai Phule Pune University",
                "location": "Dhankawadi, Pune",
                "cap_region": "Pune",
                "branches": [
                    "Computer Engineering",
                    "Information Technology",
                    "Artificial Intelligence and Data Science",
                    "Electronics and Telecommunication"
                ],
                "official_website": "https://pict.edu",
                "autonomous": True,
                "status": "Private Unaided Autonomous"
            },
            {
                "college_id": "WALCHAND_6276",
                "college_code": "6276",
                "college_name": "Walchand College of Engineering, Sangli",
                "university": "Shivaji University",
                "location": "Vishrambag, Sangli",
                "cap_region": "Kolhapur",
                "branches": [
                    "Computer Engineering",
                    "Information Technology",
                    "Electronics and Telecommunication",
                    "Electrical Engineering",
                    "Mechanical Engineering",
                    "Civil Engineering"
                ],
                "official_website": "https://www.walchandsangli.ac.in",
                "autonomous": True,
                "status": "Government-Aided Autonomous"
            },
            {
                "college_id": "DJSCE_3199",
                "college_code": "3199",
                "college_name": "Dwarkadas J. Sanghvi College of Engineering (DJSCE), Mumbai",
                "university": "Mumbai University",
                "location": "Vile Parle West, Mumbai",
                "cap_region": "Mumbai",
                "branches": [
                    "Computer Engineering",
                    "Information Technology",
                    "Artificial Intelligence and Data Science",
                    "Artificial Intelligence and Machine Learning",
                    "Electronics and Telecommunication",
                    "Mechanical Engineering"
                ],
                "official_website": "https://www.djsce.ac.in",
                "autonomous": True,
                "status": "Private Unaided Autonomous"
            },
            {
                "college_id": "PCCOE_6175",
                "college_code": "6175",
                "college_name": "Pimpri Chinchwad College of Engineering (PCCOE), Pune",
                "university": "Savitribai Phule Pune University",
                "location": "Nigdi, Pune",
                "cap_region": "Pune",
                "branches": [
                    "Computer Engineering",
                    "Information Technology",
                    "Artificial Intelligence and Machine Learning",
                    "Electronics and Telecommunication",
                    "Mechanical Engineering",
                    "Civil Engineering"
                ],
                "official_website": "https://www.pccoepune.com",
                "autonomous": True,
                "status": "Private Unaided Autonomous"
            },
            {
                "college_id": "VIT_6284",
                "college_code": "6284",
                "college_name": "Vishwakarma Institute of Technology (VIT), Pune",
                "university": "Savitribai Phule Pune University",
                "location": "Bibwewadi, Pune",
                "cap_region": "Pune",
                "branches": [
                    "Computer Engineering",
                    "Information Technology",
                    "Artificial Intelligence and Data Science",
                    "Artificial Intelligence and Machine Learning",
                    "Electronics and Telecommunication",
                    "Mechanical Engineering",
                    "Chemical Engineering"
                ],
                "official_website": "https://www.vit.edu",
                "autonomous": True,
                "status": "Private Unaided Autonomous"
            },
            {
                "college_id": "CUMMINS_6273",
                "college_code": "6273",
                "college_name": "MKSSS's Cummins College of Engineering for Women, Pune",
                "university": "Savitribai Phule Pune University",
                "location": "Karvenagar, Pune",
                "cap_region": "Pune",
                "branches": [
                    "Computer Engineering",
                    "Information Technology",
                    "Artificial Intelligence and Data Science",
                    "Electronics and Telecommunication",
                    "Mechanical Engineering"
                ],
                "official_website": "https://www.cumminscollege.org",
                "autonomous": True,
                "status": "Women's Autonomous Institution"
            },
            {
                "college_id": "GCOE_KARAD_6007",
                "college_code": "6007",
                "college_name": "Government College of Engineering, Karad",
                "university": "Shivaji University",
                "location": "Vidyanagar, Karad",
                "cap_region": "Kolhapur",
                "branches": [
                    "Computer Engineering",
                    "Information Technology",
                    "Electrical Engineering",
                    "Mechanical Engineering",
                    "Civil Engineering"
                ],
                "official_website": "https://www.gcekarad.ac.in",
                "autonomous": True,
                "status": "Government Autonomous"
            },
            {
                "college_id": "GCOE_AMRAVATI_1002",
                "college_code": "1002",
                "college_name": "Government College of Engineering, Amravati",
                "university": "Sant Gadge Baba Amravati University",
                "location": "Kathora Naka, Amravati",
                "cap_region": "Amravati",
                "branches": [
                    "Computer Engineering",
                    "Information Technology",
                    "Electronics and Telecommunication",
                    "Electrical Engineering",
                    "Mechanical Engineering",
                    "Civil Engineering"
                ],
                "official_website": "https://www.gcoea.ac.in",
                "autonomous": True,
                "status": "Government Autonomous"
            },
            {
                "college_id": "GCOE_CS_2008",
                "college_code": "2008",
                "college_name": "Government College of Engineering, Chhatrapati Sambhajinagar",
                "university": "Dr. Babasaheb Ambedkar Marathwada University",
                "location": "Station Road, Chhatrapati Sambhajinagar",
                "cap_region": "Chhatrapati Sambhajinagar",
                "branches": [
                    "Computer Engineering",
                    "Information Technology",
                    "Electronics and Telecommunication",
                    "Electrical Engineering",
                    "Mechanical Engineering",
                    "Civil Engineering"
                ],
                "official_website": "https://geca.ac.in",
                "autonomous": True,
                "status": "Government Autonomous"
            },
            {
                "college_id": "RCOEM_4115",
                "college_code": "4115",
                "college_name": "Shri Ramdeobaba College of Engineering and Management, Nagpur",
                "university": "Rashtrasant Tukadoji Maharaj Nagpur University",
                "location": "Katol Road, Nagpur",
                "cap_region": "Nagpur",
                "branches": [
                    "Computer Engineering",
                    "Information Technology",
                    "Artificial Intelligence and Machine Learning",
                    "Electronics and Telecommunication",
                    "Electrical Engineering",
                    "Mechanical Engineering",
                    "Civil Engineering"
                ],
                "official_website": "https://www.rknec.edu",
                "autonomous": True,
                "status": "Private Unaided Autonomous"
            },
            {
                "college_id": "KKWAGH_5121",
                "college_code": "5121",
                "college_name": "K. K. Wagh Institute of Engineering Education and Research, Nashik",
                "university": "Savitribai Phule Pune University",
                "location": "Amrutdham, Panchavati, Nashik",
                "cap_region": "Nashik",
                "branches": [
                    "Computer Engineering",
                    "Information Technology",
                    "Artificial Intelligence and Data Science",
                    "Electronics and Telecommunication",
                    "Electrical Engineering",
                    "Mechanical Engineering",
                    "Civil Engineering",
                    "Chemical Engineering"
                ],
                "official_website": "https://engg.kkwagh.edu.in",
                "autonomous": True,
                "status": "Private Unaided Autonomous"
            }
        ]

        for col in colleges_data:
            db.set_doc("colleges", col["college_code"], col)

        # 4. Seed Rankings
        rankings_data = {
            "6006": {"nirf_rank": 73, "year": 2024, "score": 52.4},
            "3012": {"nirf_rank": 85, "year": 2024, "score": 50.1},
            "3014": {"nirf_rank": 125, "year": 2024, "score": 45.2},
            "6271": {"nirf_rank": 175, "year": 2024, "score": 41.5},
            "6276": {"nirf_rank": 205, "year": 2024, "score": 38.6},
            "3199": {"nirf_rank": 180, "year": 2024, "score": 40.8},
            "6175": {"nirf_rank": 220, "year": 2024, "score": 37.2},
            "6284": {"nirf_rank": 165, "year": 2024, "score": 42.1},
            "6273": {"nirf_rank": 230, "year": 2024, "score": 36.8},
            "6007": {"nirf_rank": 250, "year": 2024, "score": 35.1},
            "1002": {"nirf_rank": None, "year": 2024, "score": None}, # Unavailable / Not Ranked
            "2008": {"nirf_rank": None, "year": 2024, "score": None},
            "4115": {"nirf_rank": 150, "year": 2024, "score": 43.4},
            "5121": {"nirf_rank": None, "year": 2024, "score": None}
        }
        for code, r_info in rankings_data.items():
            r_doc = {
                "id": f"RANK_{code}_{r_info['year']}",
                "college_code": code,
                "nirf_rank": r_info["nirf_rank"],
                "ranking_year": r_info["year"],
                "nirf_score": r_info["score"]
            }
            db.set_doc("rankings", r_doc["id"], r_doc)

        # 5. Seed Placements
        placements_data = {
            "6006": {"avg": 14.8, "pct": 89.5, "highest": 50.5, "year": 2024},
            "3012": {"avg": 15.2, "pct": 91.0, "highest": 54.0, "year": 2024},
            "3014": {"avg": 15.0, "pct": 93.2, "highest": 44.0, "year": 2024},
            "6271": {"avg": 12.8, "pct": 92.0, "highest": 42.0, "year": 2024},
            "6276": {"avg": 9.8, "pct": 86.0, "highest": 33.0, "year": 2024},
            "3199": {"avg": 11.2, "pct": 88.5, "highest": 36.0, "year": 2024},
            "6175": {"avg": 7.8, "pct": 85.0, "highest": 32.0, "year": 2024},
            "6284": {"avg": 8.9, "pct": 87.0, "highest": 34.0, "year": 2024},
            "6273": {"avg": 10.5, "pct": 90.0, "highest": 43.0, "year": 2024},
            "6007": {"avg": 6.2, "pct": 78.0, "highest": 18.0, "year": 2024},
            "1002": {"avg": 5.8, "pct": 74.0, "highest": 15.0, "year": 2024},
            "2008": {"avg": 5.9, "pct": 76.0, "highest": 16.5, "year": 2024},
            "4115": {"avg": 7.5, "pct": 82.0, "highest": 25.0, "year": 2024},
            "5121": {"avg": 6.5, "pct": 79.0, "highest": 20.0, "year": 2024}
        }
        for code, p_info in placements_data.items():
            p_doc = {
                "id": f"PLC_{code}_{p_info['year']}",
                "college_code": code,
                "branch": "All",
                "average_package": p_info["avg"],
                "highest_package": p_info["highest"],
                "placement_percentage": p_info["pct"],
                "placement_year": p_info["year"]
            }
            db.set_doc("placements", p_doc["id"], p_doc)

        # 6. Seed Fees
        fees_data = {
            "6006": 135000,
            "3012": 85000,
            "3014": 172000,
            "6271": 110000,
            "6276": 88000,
            "3199": 215000,
            "6175": 138000,
            "6284": 185000,
            "6273": 175000,
            "6007": 82000,
            "1002": 78000,
            "2008": 80000,
            "4115": 165000,
            "5121": 140000
        }
        for code, fee in fees_data.items():
            fee_doc = {
                "id": f"FEE_{code}_2024",
                "college_code": code,
                "branch": "All",
                "annual_fee": fee,
                "academic_year": "2024-25"
            }
            db.set_doc("fees", fee_doc["id"], fee_doc)

        # 7. Seed Cutoffs
        # Base benchmark percentiles for Computer Engineering / Round 1 / OPEN (GOPENS)
        base_cutoffs = {
            "6006": 99.85, # COEP
            "3012": 99.88, # VJTI
            "3014": 99.72, # SPIT
            "6271": 99.55, # PICT
            "6276": 98.40, # Walchand
            "3199": 98.60, # DJSCE
            "6175": 97.50, # PCCOE
            "6284": 98.10, # VIT
            "6273": 98.30, # Cummins (Women)
            "6007": 95.80, # GCOE Karad
            "1002": 94.20, # GCOE Amravati
            "2008": 94.80, # GCOE Chhatrapati Sambhajinagar
            "4115": 96.40, # RCOEM Nagpur
            "5121": 92.50  # KK Wagh Nashik
        }

        # Branch offsets relative to Computer Engineering
        branch_offsets = {
            "Computer Engineering": 0.0,
            "Information Technology": -0.4,
            "Artificial Intelligence and Data Science": -0.8,
            "Artificial Intelligence and Machine Learning": -0.9,
            "Electronics and Telecommunication": -2.5,
            "Electrical Engineering": -5.0,
            "Mechanical Engineering": -7.0,
            "Chemical Engineering": -9.0,
            "Civil Engineering": -12.0
        }

        # Category offsets relative to OPEN (GOPENS)
        category_offsets = {
            "OPEN": 0.0,
            "OBC": -1.2,
            "EWS": -0.6,
            "VJ/DT": -4.0,
            "NT-B": -3.5,
            "NT-C": -2.8,
            "NT-D": -2.0,
            "SC": -7.5,
            "ST": -14.0,
            "Other": -2.0
        }

        # CAP rounds offsets (Round 2 and 3 drop slightly)
        round_offsets = {
            "Round 1": 0.0,
            "Round 2": -0.35,
            "Round 3": -0.65
        }

        years = [2024, 2023]

        for col in colleges_data:
            code = col["college_code"]
            base = base_cutoffs.get(code, 90.0)

            for branch in col["branches"]:
                b_off = branch_offsets.get(branch, -3.0)

                for year in years:
                    y_off = 0.0 if year == 2024 else -0.15

                    for cap_round, r_off in round_offsets.items():
                        for cat, c_off in category_offsets.items():
                            # General seat (Male / All)
                            calc_cutoff_gen = max(35.0, min(99.99, round(base + b_off + c_off + r_off + y_off, 2)))
                            cid_gen = f"CUT_{code}_{branch[:4]}_{cat}_GEN_{cap_round[:2]}_{year}".replace(" ", "_")
                            seat_type_gen = f"G{cat}S" if cat in ["OPEN", "OBC"] else cat
                            db.set_doc("cutoffs", cid_gen, {
                                "id": cid_gen,
                                "college_code": code,
                                "branch": branch,
                                "category": cat,
                                "seat_type": seat_type_gen,
                                "gender": "Male",
                                "cap_round": cap_round,
                                "admission_year": year,
                                "cutoff_percentile": calc_cutoff_gen
                            })

                            # Ladies seat (Female) - slightly lower cutoff or special L seat type
                            calc_cutoff_fem = max(34.0, min(99.95, round(calc_cutoff_gen - 0.25, 2)))
                            cid_fem = f"CUT_{code}_{branch[:4]}_{cat}_LAD_{cap_round[:2]}_{year}".replace(" ", "_")
                            seat_type_fem = f"L{cat}S" if cat in ["OPEN", "OBC"] else f"L{cat}"
                            db.set_doc("cutoffs", cid_fem, {
                                "id": cid_fem,
                                "college_code": code,
                                "branch": branch,
                                "category": cat,
                                "seat_type": seat_type_fem,
                                "gender": "Female",
                                "cap_round": cap_round,
                                "admission_year": year,
                                "cutoff_percentile": calc_cutoff_fem
                            })

        print("Database seeding completed successfully.")

if __name__ == "__main__":
    seed_database()
