from fastapi import APIRouter, File, HTTPException, UploadFile

from app.core.logger import logger
from app.schemas.upload import UploadResponse
from app.services.upload_service import upload_service

router = APIRouter(
    prefix="/api/v1/resumes",
    tags=["Resume"],
)


@router.post(
    "/upload",
    response_model=UploadResponse,
)
async def upload_resume(
    file: UploadFile = File(...),
):

    try:

        resume_id, filename = await upload_service.upload_resume(file)

        return UploadResponse(
            success=True,
            resume_id=resume_id,
            filename=filename,
            message="Resume uploaded successfully."
)

    except ValueError as e:

        raise HTTPException(
            status_code=400,
            detail=str(e),
        )

    except Exception as e:
        logger.exception("Unexpected error during resume upload")
        raise HTTPException(
            status_code=500,
            detail=str(e),
        )