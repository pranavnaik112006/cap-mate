from fastapi import APIRouter, Depends, HTTPException, Response
from fastapi.responses import StreamingResponse
from typing import Dict, Any
from app.core.dependencies import require_operator_or_admin
from app.services.export_service import export_service
from app.db.firestore_client import db

router = APIRouter(prefix="/export", tags=["Export Reports"])

@router.get("/pdf/{list_id}")
def export_list_pdf(
    list_id: str,
    current_user: Dict[str, Any] = Depends(require_operator_or_admin)
):
    college_list = db.get_doc("college_lists", list_id)
    if not college_list:
        raise HTTPException(status_code=404, detail="College list not found.")

    pdf_buffer = export_service.generate_pdf(college_list)
    filename = f"CAP_Mate_{list_id}.pdf"

    return StreamingResponse(
        pdf_buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )

@router.get("/excel/{list_id}")
def export_list_excel(
    list_id: str,
    current_user: Dict[str, Any] = Depends(require_operator_or_admin)
):
    college_list = db.get_doc("college_lists", list_id)
    if not college_list:
        raise HTTPException(status_code=404, detail="College list not found.")

    excel_buffer = export_service.generate_excel(college_list)
    filename = f"CAP_Mate_{list_id}.xlsx"

    return StreamingResponse(
        excel_buffer,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )

@router.get("/csv/{list_id}")
def export_list_csv(
    list_id: str,
    current_user: Dict[str, Any] = Depends(require_operator_or_admin)
):
    college_list = db.get_doc("college_lists", list_id)
    if not college_list:
        raise HTTPException(status_code=404, detail="College list not found.")

    csv_data = export_service.generate_csv(college_list)
    filename = f"CAP_Mate_{list_id}.csv"

    return Response(
        content=csv_data,
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )
