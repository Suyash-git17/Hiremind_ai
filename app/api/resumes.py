from fastapi import APIRouter

from app.resumes.resume_service import resume_service
from app.resumes.schemas import (
    ResumeDetail,
    ResumeListResponse,
    ResumeSummary,
)
from app.services.delete_service import delete_service

router = APIRouter(
    prefix="/api/v1/resumes",
    tags=["Resumes"],
)


@router.get(
    "",
    response_model=ResumeListResponse,
)
async def get_all_resumes():

    resumes = resume_service.get_all_resumes()

    return ResumeListResponse(
        resumes=[
            ResumeSummary(**resume)
            for resume in resumes
        ]
    )


@router.get(
    "/{resume_id}",
    response_model=ResumeDetail,
)
async def get_resume(
    resume_id: str,
):

    data = resume_service.get_resume(resume_id)

    return ResumeDetail(**data)


@router.delete(
    "/{resume_id}",
    summary="Delete a resume and all its data",
)
async def delete_resume(
    resume_id: str,
):
    result = delete_service.delete_resume(resume_id)
    return {
        "success": True,
        "message": f"Resume '{resume_id}' deleted successfully.",
        "removed": result["removed"],
        "errors": result["errors"],
    }