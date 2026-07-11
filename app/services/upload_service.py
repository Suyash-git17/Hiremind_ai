import shutil
from pathlib import Path

from fastapi import UploadFile

from app.ingestion.service import ingestion_service
from app.utils.file_utils import (
    ALLOWED_EXTENSIONS,
    generate_resume_id,
    get_file_extension,
)

UPLOAD_DIR = Path("data/uploads")
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)


class UploadService:

    async def upload_resume(
        self,
        file: UploadFile,
    ):

        extension = get_file_extension(file.filename)

        if extension not in ALLOWED_EXTENSIONS:
            raise ValueError("Only PDF files are allowed.")

        resume_id = generate_resume_id()

        destination = UPLOAD_DIR / f"{resume_id}.pdf"

        with destination.open("wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        ingestion_service.process(
            resume_id=resume_id,
            pdf_path=destination,
        )

        return resume_id, destination.name


upload_service = UploadService()