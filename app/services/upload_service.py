import hashlib
from pathlib import Path

from fastapi import UploadFile

from app.ingestion.service import ingestion_service
from app.utils.file_utils import (
    ALLOWED_EXTENSIONS,
    generate_resume_id,
    get_file_extension,
)
from app.vectorstore.supabase_service import supabase_service

TEMP_DIR = Path("temp_uploads")
TEMP_DIR.mkdir(parents=True, exist_ok=True)


class UploadService:

    async def upload_resume(
        self,
        file: UploadFile,
    ):
        extension = get_file_extension(file.filename)

        if extension not in ALLOWED_EXTENSIONS:
            raise ValueError("Only PDF files are allowed.")

        # Read file content
        content = await file.read()

        # Compute SHA-256 hash for duplicate detection
        file_hash = hashlib.sha256(content).hexdigest()

        # Check Supabase database for duplicate (replaces hash_index.json)
        existing_id = supabase_service.check_file_hash_exists(file_hash)
        if existing_id:
            raise ValueError(
                f"This resume has already been uploaded (existing ID: {existing_id}). "
                "Please upload a different file."
            )

        # Generate unique ID
        resume_id = generate_resume_id()

        # Write to temporary local file for PDF extraction
        temp_pdf_path = TEMP_DIR / f"{resume_id}.pdf"
        temp_pdf_path.write_bytes(content)

        try:
            # Run full ingestion pipeline: extract → parse → chunk → embed → store in Supabase
            ingestion_service.process(
                resume_id=resume_id,
                pdf_path=temp_pdf_path,
                file_hash=file_hash,
            )

        finally:
            # Always clean up temp file after ingestion (pass or fail)
            if temp_pdf_path.exists():
                temp_pdf_path.unlink()

        return resume_id, file.filename


upload_service = UploadService()