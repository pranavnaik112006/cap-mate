import numpy as np
import pandas as pd
from typing import List, Dict, Any, Optional
from datetime import datetime, timezone
from app.db.firestore_client import db
from app.models.schemas import StudentDetails, CollegeRecord, GenerateListResponse

class RecommendationEngine:
    def __init__(self):
        pass

    def get_settings(self) -> Dict[str, Any]:
        settings_doc = db.get_doc("settings", "global")
        if not settings_doc:
            return {
                "cutoff_weight": 0.50,
                "nirf_weight": 0.20,
                "placement_weight": 0.30,
                "near_cutoff_range": 2.0
            }
        return settings_doc

    def calculate_cutoff_score(self, student_percentile: float, cutoff: float) -> float:
        """
        Calculate compatibility score (0-100) based on student percentile vs historical cutoff.
        """
        diff = student_percentile - cutoff
        if diff >= 0:
            # Student has met or exceeded cutoff
            score = 100.0 - min(diff * 2.5, 20.0) # 80 to 100
        else:
            # Below cutoff: steep decline proportional to gap
            score = max(0.0, 100.0 - (abs(diff) * 12.0))
        return round(float(score), 2)

    def calculate_nirf_score(self, rank: Optional[int]) -> float:
        """
        Normalize NIRF ranking into 0-100 score.
        Missing or unranked gets a neutral score of 25.0.
        """
        if rank is None or not isinstance(rank, (int, float)) or rank <= 0:
            return 25.0
        
        rank = int(rank)
        if rank <= 50:
            return round(100.0 - (rank - 1) * (15.0 / 49.0), 2)
        elif rank <= 100:
            return round(85.0 - (rank - 50) * (15.0 / 50.0), 2)
        elif rank <= 200:
            return round(70.0 - (rank - 100) * (20.0 / 100.0), 2)
        elif rank <= 300:
            return round(50.0 - (rank - 200) * (20.0 / 100.0), 2)
        else:
            return 25.0

    def calculate_placement_score(self, avg_package: Optional[float], placement_pct: Optional[float]) -> float:
        """
        Calculate placement score based on average package (LPA) and placement percentage.
        """
        if avg_package is None and placement_pct is None:
            return 30.0 # Neutral default if unavailable
        
        pkg = avg_package if avg_package is not None else 5.0
        pct = placement_pct if placement_pct is not None else 65.0
        
        # Package score: 20 LPA maps to 100
        pkg_score = min(100.0, (pkg / 20.0) * 100.0)
        pct_score = min(100.0, pct)
        
        return round(0.55 * pkg_score + 0.45 * pct_score, 2)

    def classify_compatibility(self, student_percentile: float, cutoff: Optional[float], near_range: float) -> str:
        if cutoff is None:
            return "Near historical cutoff"
        if student_percentile >= cutoff + near_range:
            return "Above historical cutoff"
        elif student_percentile >= cutoff - near_range:
            return "Near historical cutoff"
        else:
            return "Below historical cutoff"

    def generate_recommendations(self, student: StudentDetails) -> GenerateListResponse:
        global_settings = self.get_settings()
        near_range = float(global_settings.get("near_cutoff_range", 2.0))

        # Determine weights based on optional student preference
        w_cutoff = float(global_settings.get("cutoff_weight", 0.50))
        w_nirf = float(global_settings.get("nirf_weight", 0.20))
        w_placement = float(global_settings.get("placement_weight", 0.30))

        if student.focus_preference == "Cutoff-focused":
            w_cutoff, w_nirf, w_placement = 0.70, 0.10, 0.20
        elif student.focus_preference == "Placement-focused":
            w_cutoff, w_nirf, w_placement = 0.35, 0.15, 0.50

        # Load collections
        colleges = db.list_collection("colleges")
        cutoffs = db.list_collection("cutoffs")
        rankings = db.list_collection("rankings")
        placements = db.list_collection("placements")
        fees = db.list_collection("fees")

        # Map auxiliary data by college_code
        rank_map = {}
        for r in rankings:
            code = r.get("college_code")
            if code:
                rank_map[code] = r

        placement_map = {}
        for p in placements:
            code = p.get("college_code")
            if code:
                placement_map[code] = p

        fee_map = {}
        for f in fees:
            code = f.get("college_code")
            if code:
                fee_map[code] = f

        # Filter colleges by region if specified
        matched_records: List[CollegeRecord] = []

        is_all_regions = (student.region == "All regions" or not student.region)
        is_all_branches = ("All branches" in student.preferred_branches or not student.preferred_branches)
        is_all_rounds = (student.cap_round == "All rounds")

        for col in colleges:
            code = col.get("college_code")
            col_region = col.get("cap_region")
            col_name = col.get("college_name")
            university = col.get("university", "")
            location = col.get("location", "")
            website = col.get("official_website", "")
            branches = col.get("branches", [])

            # Region check
            if not is_all_regions and col_region != student.region:
                continue

            # Auxiliary stats
            r_info = rank_map.get(code, {})
            nirf_rank_raw = r_info.get("nirf_rank")
            nirf_year = r_info.get("ranking_year", 2024)
            nirf_rank_display = nirf_rank_raw if nirf_rank_raw is not None else "Unavailable"
            nirf_score = self.calculate_nirf_score(nirf_rank_raw)

            p_info = placement_map.get(code, {})
            avg_pkg = p_info.get("average_package")
            plc_pct = p_info.get("placement_percentage")
            plc_year = p_info.get("placement_year", 2024)
            placement_score = self.calculate_placement_score(avg_pkg, plc_pct)

            f_info = fee_map.get(code, {})
            col_fee = f_info.get("annual_fee")

            # Check max annual fees filter
            if student.max_annual_fees and col_fee:
                if col_fee > student.max_annual_fees:
                    continue

            # Branch iteration
            for branch in branches:
                if not is_all_branches and branch not in student.preferred_branches:
                    continue

                # Search cutoffs for best match
                # Matching rules: college_code, branch, category, gender/seat_type, admission_year, cap_round
                matched_cutoff_val = None
                matched_seat_type = None

                # Find relevant cutoffs
                candidate_cutoffs = [
                    c for c in cutoffs
                    if c.get("college_code") == code
                    and c.get("branch") == branch
                    and c.get("category") == student.category
                    and c.get("admission_year") == student.admission_year
                ]

                if not candidate_cutoffs:
                    # Fallback to any admission year if selected year not uploaded yet
                    candidate_cutoffs = [
                        c for c in cutoffs
                        if c.get("college_code") == code
                        and c.get("branch") == branch
                        and c.get("category") == student.category
                    ]

                if candidate_cutoffs:
                    # Filter by CAP round if specific round chosen
                    if not is_all_rounds:
                        round_filtered = [c for c in candidate_cutoffs if c.get("cap_round") == student.cap_round]
                        if round_filtered:
                            candidate_cutoffs = round_filtered

                    # Gender specific filter
                    gender_filtered = [c for c in candidate_cutoffs if c.get("gender") == student.gender]
                    if gender_filtered:
                        selected_c = gender_filtered[0]
                    else:
                        selected_c = candidate_cutoffs[0]

                    matched_cutoff_val = selected_c.get("cutoff_percentile")
                    matched_seat_type = selected_c.get("seat_type", f"G{student.category}S")

                # If cutoff found, compute cutoff score
                if matched_cutoff_val is not None:
                    cutoff_score = self.calculate_cutoff_score(student.percentile, matched_cutoff_val)
                else:
                    cutoff_score = 50.0 # Neutral fallback

                compatibility = self.classify_compatibility(student.percentile, matched_cutoff_val, near_range)

                # Overall Score = (Cutoff Score × W_cutoff) + (NIRF Score × W_nirf) + (Placement Score × W_placement)
                overall_score = round(
                    (cutoff_score * w_cutoff) + (nirf_score * w_nirf) + (placement_score * w_placement),
                    2
                )

                rec = CollegeRecord(
                    id=f"{code}_{branch[:3]}_{student.category}".replace(" ", "_"),
                    college_code=code,
                    college_name=col_name,
                    university=university,
                    branch=branch,
                    region=col_region,
                    location=location,
                    historical_cutoff=matched_cutoff_val,
                    seat_type_matched=matched_seat_type,
                    nirf_rank=nirf_rank_display,
                    ranking_year=nirf_year,
                    nirf_score=nirf_score,
                    average_package=avg_pkg,
                    placement_percentage=plc_pct,
                    placement_year=plc_year,
                    placement_score=placement_score,
                    annual_fees=col_fee,
                    cutoff_score=cutoff_score,
                    overall_score=overall_score,
                    compatibility=compatibility,
                    official_website=website,
                    order_index=0
                )
                matched_records.append(rec)

        # Sort recommendations:
        # Priority order: Compatibility category (Near > Above > Below) or Overall Score descending
        # Operators usually prefer seeing Near Cutoff & Above Cutoff with high overall score at the top
        def sort_key(item: CollegeRecord):
            # Compatibility tier: Near (3), Above (2), Below (1)
            tier_map = {
                "Near historical cutoff": 3,
                "Above historical cutoff": 2,
                "Below historical cutoff": 1
            }
            tier = tier_map.get(item.compatibility, 0)
            return (tier, item.overall_score)

        matched_records.sort(key=sort_key, reverse=True)

        # Set 1-indexed order
        for idx, rec in enumerate(matched_records):
            rec.order_index = idx + 1

        return GenerateListResponse(
            student_details=student,
            colleges=matched_records,
            total_matched=len(matched_records),
            weights_used={
                "cutoff_weight": w_cutoff,
                "nirf_weight": w_nirf,
                "placement_weight": w_placement,
                "near_cutoff_range": near_range
            },
            generated_at=datetime.now(timezone.utc).isoformat()
        )

recommendation_engine = RecommendationEngine()
