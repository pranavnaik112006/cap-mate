import io
import csv
from typing import Dict, Any, List
from reportlab.lib.pagesizes import letter, landscape
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable
from reportlab.lib.units import inch
import pandas as pd

class ExportService:
    @staticmethod
    def generate_pdf(college_list: Dict[str, Any]) -> io.BytesIO:
        buffer = io.BytesIO()
        doc = SimpleDocTemplate(
            buffer,
            pagesize=landscape(letter),
            rightMargin=24,
            leftMargin=24,
            topMargin=24,
            bottomMargin=24
        )

        elements = []
        styles = getSampleStyleSheet()

        title_style = ParagraphStyle(
            'TitleStyle',
            parent=styles['Heading1'],
            fontSize=18,
            leading=22,
            textColor=colors.HexColor('#1E40AF'),
            fontName='Helvetica-Bold'
        )

        subtitle_style = ParagraphStyle(
            'SubtitleStyle',
            parent=styles['Normal'],
            fontSize=10,
            leading=13,
            textColor=colors.HexColor('#475569'),
            fontName='Helvetica'
        )

        meta_label = ParagraphStyle(
            'MetaLabel',
            parent=styles['Normal'],
            fontSize=8,
            leading=10,
            textColor=colors.HexColor('#1E293B'),
            fontName='Helvetica-Bold'
        )

        meta_val = ParagraphStyle(
            'MetaVal',
            parent=styles['Normal'],
            fontSize=8,
            leading=10,
            textColor=colors.HexColor('#334155'),
            fontName='Helvetica'
        )

        cell_style = ParagraphStyle(
            'TableCell',
            parent=styles['Normal'],
            fontSize=7,
            leading=9,
            textColor=colors.HexColor('#1E293B')
        )

        header_cell_style = ParagraphStyle(
            'HeaderCell',
            parent=styles['Normal'],
            fontSize=7,
            leading=9,
            textColor=colors.white,
            fontName='Helvetica-Bold'
        )

        # Header Section
        elements.append(Paragraph("CAP MATE — College Admission Recommendation List", title_style))
        elements.append(Paragraph("Your Smart Companion for CAP Admissions | Maharashtra MHT CET Counseling", subtitle_style))
        elements.append(Spacer(1, 8))
        elements.append(HRFlowable(width="100%", thickness=1.5, color=colors.HexColor('#1E40AF'), spaceBefore=2, spaceAfter=8))

        # Student Information Grid
        student = college_list.get("student_details", {})
        branches = student.get("preferred_branches", [])
        branch_str = ", ".join(branches[:3]) + (f" (+{len(branches)-3} more)" if len(branches) > 3 else "")

        meta_data = [
            [
                Paragraph("<b>Student Name:</b>", meta_label), Paragraph(str(student.get("student_name", "N/A")), meta_val),
                Paragraph("<b>MHT CET Percentile:</b>", meta_label), Paragraph(f"<b>{student.get('percentile', 'N/A')}%</b>", meta_val),
                Paragraph("<b>Category:</b>", meta_label), Paragraph(str(student.get("category", "OPEN")), meta_val),
                Paragraph("<b>Gender:</b>", meta_label), Paragraph(str(student.get("gender", "Male")), meta_val),
            ],
            [
                Paragraph("<b>Target Region:</b>", meta_label), Paragraph(str(student.get("region", "All regions")), meta_val),
                Paragraph("<b>CAP Round:</b>", meta_label), Paragraph(str(student.get("cap_round", "Round 1")), meta_val),
                Paragraph("<b>Admission Year:</b>", meta_label), Paragraph(str(student.get("admission_year", 2024)), meta_val),
                Paragraph("<b>List ID:</b>", meta_label), Paragraph(str(college_list.get("list_id", "N/A")), meta_val),
            ],
            [
                Paragraph("<b>Branches:</b>", meta_label), Paragraph(branch_str, meta_val),
                Paragraph("<b>Status:</b>", meta_label), Paragraph(str(college_list.get("publication_status", "Draft")), meta_val),
                Paragraph("<b>Created Date:</b>", meta_label), Paragraph(str(college_list.get("created_date", ""))[:10], meta_val),
                Paragraph("<b>Total Colleges:</b>", meta_label), Paragraph(str(len(college_list.get("colleges", []))), meta_val),
            ]
        ]

        meta_table = Table(meta_data, colWidths=[80, 110, 90, 90, 70, 80, 80, 140])
        meta_table.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#F8FAFC')),
            ('BOX', (0,0), (-1,-1), 0.5, colors.HexColor('#CBD5E1')),
            ('INNERGRID', (0,0), (-1,-1), 0.5, colors.HexColor('#E2E8F0')),
            ('TOPPADDING', (0,0), (-1,-1), 3),
            ('BOTTOMPADDING', (0,0), (-1,-1), 3),
            ('LEFTPADDING', (0,0), (-1,-1), 5),
            ('RIGHTPADDING', (0,0), (-1,-1), 5),
        ]))
        elements.append(meta_table)
        elements.append(Spacer(1, 10))

        # College List Table
        headers = [
            Paragraph("#", header_cell_style),
            Paragraph("Code", header_cell_style),
            Paragraph("College Name", header_cell_style),
            Paragraph("Branch", header_cell_style),
            Paragraph("Region", header_cell_style),
            Paragraph("Cutoff %", header_cell_style),
            Paragraph("NIRF", header_cell_style),
            Paragraph("Avg Pkg", header_cell_style),
            Paragraph("Fees (INR)", header_cell_style),
            Paragraph("Score", header_cell_style),
            Paragraph("Compatibility", header_cell_style)
        ]
        table_rows = [headers]

        colleges = college_list.get("colleges", [])
        for idx, col in enumerate(colleges):
            cutoff_val = f"{col.get('historical_cutoff')}%" if col.get('historical_cutoff') is not None else "N/A"
            nirf_val = f"#{col.get('nirf_rank')}" if col.get('nirf_rank') not in [None, "Unavailable", "Not Ranked"] else "Unranked"
            pkg_val = f"₹{col.get('average_package')} L" if col.get('average_package') else "N/A"
            fee_val = f"₹{int(col.get('annual_fees')):,}" if col.get('annual_fees') else "N/A"
            score_val = f"<b>{col.get('overall_score', 0):.1f}</b>"
            compat = str(col.get('compatibility', 'Near historical cutoff'))

            # Color badge formatting for compatibility
            badge_color = "#2563EB"
            if "Above" in compat:
                badge_color = "#059669"
            elif "Below" in compat:
                badge_color = "#D97706"

            row = [
                Paragraph(str(col.get("order_index", idx + 1)), cell_style),
                Paragraph(str(col.get("college_code", "")), cell_style),
                Paragraph(str(col.get("college_name", ""))[:42], cell_style),
                Paragraph(str(col.get("branch", ""))[:28], cell_style),
                Paragraph(str(col.get("region", "")), cell_style),
                Paragraph(cutoff_val, cell_style),
                Paragraph(nirf_val, cell_style),
                Paragraph(pkg_val, cell_style),
                Paragraph(fee_val, cell_style),
                Paragraph(score_val, cell_style),
                Paragraph(f"<font color='{badge_color}'><b>{compat}</b></font>", cell_style),
            ]
            table_rows.append(row)

        col_widths = [20, 34, 185, 125, 55, 45, 42, 45, 55, 40, 94]
        res_table = Table(table_rows, colWidths=col_widths, repeatRows=1)
        res_table.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#1E40AF')),
            ('ALIGN', (0,0), (-1,-1), 'LEFT'),
            ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#E2E8F0')),
            ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, colors.HexColor('#F8FAFC')]),
            ('TOPPADDING', (0,0), (-1,-1), 3),
            ('BOTTOMPADDING', (0,0), (-1,-1), 3),
            ('LEFTPADDING', (0,0), (-1,-1), 3),
            ('RIGHTPADDING', (0,0), (-1,-1), 3),
        ]))
        elements.append(res_table)
        elements.append(Spacer(1, 10))

        # Disclaimer
        disclaimer_text = (
            "<b>Official CAP Counseling Advisory:</b> Recommendation scores and compatibility tiers are calculated algorithmically "
            "based on historical Maharashtra State CET Cell CAP cutoff percentiles, NIRF rankings, and verified institutional placement records. "
            "This report is an advisory list created for counseling review and does NOT constitute an allotment guarantee. "
            "Actual admission depends on State General Merit Rank (SML), seat matrix availability, category reservation verification, and candidate option form submission."
        )
        elements.append(Paragraph(disclaimer_text, cell_style))

        doc.build(elements)
        buffer.seek(0)
        return buffer

    @staticmethod
    def generate_excel(college_list: Dict[str, Any]) -> io.BytesIO:
        student = college_list.get("student_details", {})
        colleges = college_list.get("colleges", [])

        rows = []
        for idx, col in enumerate(colleges):
            rows.append({
                "Preference Order": col.get("order_index", idx + 1),
                "College Code": col.get("college_code", ""),
                "College Name": col.get("college_name", ""),
                "Branch": col.get("branch", ""),
                "Region": col.get("region", ""),
                "Historical Cutoff %": col.get("historical_cutoff", ""),
                "Seat Type": col.get("seat_type_matched", ""),
                "NIRF Rank": col.get("nirf_rank", "Unavailable"),
                "Average Package (LPA)": col.get("average_package", ""),
                "Placement %": col.get("placement_percentage", ""),
                "Annual Fees (INR)": col.get("annual_fees", ""),
                "Overall Score": col.get("overall_score", 0),
                "Compatibility Tier": col.get("compatibility", ""),
                "Official Website": col.get("official_website", "")
            })

        df = pd.DataFrame(rows)
        buffer = io.BytesIO()

        with pd.ExcelWriter(buffer, engine='openpyxl') as writer:
            # Metadata sheet
            meta_rows = [
                {"Attribute": "List ID", "Value": college_list.get("list_id")},
                {"Attribute": "Student Name", "Value": student.get("student_name")},
                {"Attribute": "MHT CET Percentile", "Value": student.get("percentile")},
                {"Attribute": "Category", "Value": student.get("category")},
                {"Attribute": "Gender", "Value": student.get("gender")},
                {"Attribute": "Preferred Region", "Value": student.get("region")},
                {"Attribute": "Preferred Branches", "Value": ", ".join(student.get("preferred_branches", []))},
                {"Attribute": "CAP Round", "Value": student.get("cap_round")},
                {"Attribute": "Admission Year", "Value": student.get("admission_year")},
                {"Attribute": "Status", "Value": college_list.get("publication_status")},
                {"Attribute": "Generated At", "Value": college_list.get("created_date")}
            ]
            pd.DataFrame(meta_rows).to_excel(writer, sheet_name="Student Summary", index=False)
            df.to_excel(writer, sheet_name="Recommended Colleges", index=False)

        buffer.seek(0)
        return buffer

    @staticmethod
    def generate_csv(college_list: Dict[str, Any]) -> str:
        colleges = college_list.get("colleges", [])
        output = io.StringIO()
        fieldnames = [
            "Order", "College Code", "College Name", "Branch", "Region",
            "Historical Cutoff", "Seat Type", "NIRF Rank", "Average Package (LPA)",
            "Placement %", "Annual Fees", "Overall Score", "Compatibility"
        ]
        writer = csv.DictWriter(output, fieldnames=fieldnames)
        writer.writeheader()

        for idx, col in enumerate(colleges):
            writer.writerow({
                "Order": col.get("order_index", idx + 1),
                "College Code": col.get("college_code", ""),
                "College Name": col.get("college_name", ""),
                "Branch": col.get("branch", ""),
                "Region": col.get("region", ""),
                "Historical Cutoff": col.get("historical_cutoff", ""),
                "Seat Type": col.get("seat_type_matched", ""),
                "NIRF Rank": col.get("nirf_rank", "Unavailable"),
                "Average Package (LPA)": col.get("average_package", ""),
                "Placement %": col.get("placement_percentage", ""),
                "Annual Fees": col.get("annual_fees", ""),
                "Overall Score": col.get("overall_score", 0),
                "Compatibility": col.get("compatibility", "")
            })

        return output.getvalue()

export_service = ExportService()
