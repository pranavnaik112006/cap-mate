import io
import pandas as pd
from typing import Dict, Any, List, Tuple
from datetime import datetime, timezone
import uuid
from app.db.firestore_client import db

class DatasetImporter:
    @staticmethod
    def parse_preview(file_bytes: bytes, filename: str) -> Dict[str, Any]:
        """
        Parses uploaded file (CSV or Excel) and returns sheet info, column names,
        sample rows, and detected dataset type.
        """
        if filename.endswith(".csv"):
            df = pd.read_csv(io.BytesIO(file_bytes))
        elif filename.endswith((".xlsx", ".xls")):
            df = pd.read_excel(io.BytesIO(file_bytes))
        else:
            raise ValueError("Unsupported file format. Please upload .csv, .xlsx, or .xls file.")

        columns = [str(col).strip() for col in df.columns]
        total_rows = len(df)
        preview_rows = df.head(10).fillna("").to_dict(orient="records")

        # Auto-detect probable dataset type
        col_lower = [c.lower() for c in columns]
        detected_type = "colleges"
        if any("cutoff" in c or "percentile" in c for c in col_lower):
            detected_type = "cutoffs"
        elif any("package" in c or "placement" in c for c in col_lower):
            detected_type = "placements"
        elif any("nirf" in c or "rank" in c for c in col_lower):
            detected_type = "rankings"
        elif any("fee" in c or "tuition" in c for c in col_lower):
            detected_type = "fees"

        return {
            "filename": filename,
            "detected_type": detected_type,
            "total_rows": total_rows,
            "columns": columns,
            "preview_rows": preview_rows
        }

    @staticmethod
    def validate_and_import(
        file_bytes: bytes,
        filename: str,
        dataset_type: str,
        column_mapping: Dict[str, str],
        user_id: str,
        user_name: str
    ) -> Dict[str, Any]:
        """
        Processes dataset import according to column mapping, validates fields,
        detects duplicates, creates error log, and commits to Firestore/storage.
        """
        if filename.endswith(".csv"):
            df = pd.read_csv(io.BytesIO(file_bytes))
        else:
            df = pd.read_excel(io.BytesIO(file_bytes))

        # Invert column mapping: {mapped_standard_field: file_column_name}
        inverted_mapping = {v: k for k, v in column_mapping.items() if v}

        valid_records = []
        invalid_rows = []
        duplicate_count = 0
        warnings = []

        now_iso = datetime.now(timezone.utc).isoformat()

        if dataset_type == "colleges":
            code_col = inverted_mapping.get("college_code")
            name_col = inverted_mapping.get("college_name")
            univ_col = inverted_mapping.get("university")
            loc_col = inverted_mapping.get("location")
            reg_col = inverted_mapping.get("cap_region")
            branch_col = inverted_mapping.get("branches")
            web_col = inverted_mapping.get("official_website")

            if not code_col or not name_col:
                raise ValueError("College Code and College Name are required mapped fields.")

            seen_codes = set()
            for idx, row in df.iterrows():
                code = str(row.get(code_col, "")).strip()
                name = str(row.get(name_col, "")).strip()

                if not code or code == "nan" or not name or name == "nan":
                    invalid_rows.append({"row": idx + 2, "reason": "Missing College Code or Name"})
                    continue

                if code in seen_codes:
                    duplicate_count += 1
                    continue
                seen_codes.add(code)

                raw_branches = str(row.get(branch_col, "")) if branch_col else ""
                branches_list = [b.strip() for b in raw_branches.split(",") if b.strip()] if raw_branches and raw_branches != "nan" else [
                    "Computer Engineering", "Information Technology", "Electronics and Telecommunication"
                ]

                doc = {
                    "college_id": f"COL_{code}",
                    "college_code": code,
                    "college_name": name,
                    "university": str(row.get(univ_col, "State University")) if univ_col and str(row.get(univ_col)) != "nan" else "State University",
                    "location": str(row.get(loc_col, "")) if loc_col and str(row.get(loc_col)) != "nan" else "",
                    "cap_region": str(row.get(reg_col, "Pune")) if reg_col and str(row.get(reg_col)) != "nan" else "Pune",
                    "branches": branches_list,
                    "official_website": str(row.get(web_col, "")) if web_col and str(row.get(web_col)) != "nan" else "",
                    "autonomous": True,
                    "status": "Autonomous",
                    "updated_at": now_iso
                }
                valid_records.append(doc)
                db.set_doc("colleges", code, doc)

        elif dataset_type == "cutoffs":
            code_col = inverted_mapping.get("college_code")
            branch_col = inverted_mapping.get("branch")
            cat_col = inverted_mapping.get("category")
            cutoff_col = inverted_mapping.get("cutoff_percentile")
            year_col = inverted_mapping.get("admission_year")
            round_col = inverted_mapping.get("cap_round")
            gender_col = inverted_mapping.get("gender")
            seat_col = inverted_mapping.get("seat_type")

            if not code_col or not branch_col or not cat_col or not cutoff_col:
                raise ValueError("College Code, Branch, Category, and Cutoff Percentile must be mapped.")

            for idx, row in df.iterrows():
                code = str(row.get(code_col, "")).strip()
                branch = str(row.get(branch_col, "")).strip()
                cat = str(row.get(cat_col, "")).strip()
                cutoff_raw = row.get(cutoff_col)

                try:
                    cutoff_val = float(cutoff_raw)
                    if cutoff_val < 0 or cutoff_val > 100:
                        invalid_rows.append({"row": idx + 2, "reason": "Cutoff percentile must be 0-100"})
                        continue
                except (ValueError, TypeError):
                    invalid_rows.append({"row": idx + 2, "reason": f"Invalid cutoff number: {cutoff_raw}"})
                    continue

                adm_year = 2024
                if year_col and str(row.get(year_col, "")).isdigit():
                    adm_year = int(row.get(year_col))

                cap_rnd = "Round 1"
                if round_col and str(row.get(round_col, "")).strip():
                    cap_rnd = str(row.get(round_col)).strip()

                gender_val = "All"
                if gender_col and str(row.get(gender_col, "")).strip():
                    gender_val = str(row.get(gender_col)).strip()

                seat_type_val = str(row.get(seat_col, f"G{cat}S")) if seat_col else f"G{cat}S"

                doc_id = f"CUT_{code}_{branch[:4]}_{cat}_{gender_val[:3]}_{cap_rnd[:2]}_{adm_year}".replace(" ", "_")
                doc = {
                    "id": doc_id,
                    "college_code": code,
                    "branch": branch,
                    "category": cat,
                    "seat_type": seat_type_val,
                    "gender": gender_val,
                    "cap_round": cap_rnd,
                    "admission_year": adm_year,
                    "cutoff_percentile": round(cutoff_val, 2),
                    "updated_at": now_iso
                }
                valid_records.append(doc)
                db.set_doc("cutoffs", doc_id, doc)

        elif dataset_type == "placements":
            code_col = inverted_mapping.get("college_code")
            pkg_col = inverted_mapping.get("average_package")
            pct_col = inverted_mapping.get("placement_percentage")
            year_col = inverted_mapping.get("placement_year")
            branch_col = inverted_mapping.get("branch")

            for idx, row in df.iterrows():
                code = str(row.get(code_col, "")).strip()
                try:
                    pkg_val = float(row.get(pkg_col, 5.0)) if pkg_col else 5.0
                    pct_val = float(row.get(pct_col, 70.0)) if pct_col else 70.0
                    plc_year = int(row.get(year_col, 2024)) if year_col and str(row.get(year_col, "")).isdigit() else 2024
                except Exception:
                    invalid_rows.append({"row": idx + 2, "reason": "Invalid placement figures"})
                    continue

                branch_val = str(row.get(branch_col, "All")) if branch_col else "All"
                doc_id = f"PLC_{code}_{plc_year}_{branch_val[:4]}".replace(" ", "_")
                doc = {
                    "id": doc_id,
                    "college_code": code,
                    "branch": branch_val,
                    "average_package": round(pkg_val, 2),
                    "placement_percentage": round(pct_val, 1),
                    "placement_year": plc_year,
                    "updated_at": now_iso
                }
                valid_records.append(doc)
                db.set_doc("placements", doc_id, doc)

        elif dataset_type == "rankings":
            code_col = inverted_mapping.get("college_code")
            rank_col = inverted_mapping.get("nirf_rank")
            year_col = inverted_mapping.get("ranking_year")

            for idx, row in df.iterrows():
                code = str(row.get(code_col, "")).strip()
                rank_raw = row.get(rank_col)
                nirf_rank = None
                try:
                    if rank_raw and str(rank_raw).strip() not in ["", "nan", "Unavailable", "Not Ranked"]:
                        nirf_rank = int(float(rank_raw))
                except Exception:
                    warnings.append(f"Row {idx+2}: NIRF rank treated as unranked ({rank_raw})")

                r_year = 2024
                if year_col and str(row.get(year_col, "")).isdigit():
                    r_year = int(row.get(year_col))

                doc_id = f"RANK_{code}_{r_year}"
                doc = {
                    "id": doc_id,
                    "college_code": code,
                    "nirf_rank": nirf_rank,
                    "ranking_year": r_year,
                    "updated_at": now_iso
                }
                valid_records.append(doc)
                db.set_doc("rankings", doc_id, doc)

        # Log Activity
        db.log_activity(
            user_id=user_id,
            user_name=user_name,
            action="UPLOAD_DATASET",
            details={
                "filename": filename,
                "dataset_type": dataset_type,
                "imported_records": len(valid_records),
                "invalid_rows_count": len(invalid_rows),
                "duplicates_skipped": duplicate_count
            }
        )

        return {
            "status": "success",
            "imported_count": len(valid_records),
            "invalid_count": len(invalid_rows),
            "duplicate_count": duplicate_count,
            "invalid_rows": invalid_rows[:50], # Sample of invalid rows
            "warnings": warnings[:20],
            "dataset_type": dataset_type,
            "imported_at": now_iso
        }

dataset_importer = DatasetImporter()
