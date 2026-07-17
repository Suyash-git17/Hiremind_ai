import hashlib
import json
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

HASH_INDEX = Path("data/hash_index.json")


class UploadService:

    def _load_hash_index(self) -> dict:
        if HASH_INDEX.exists():
            return json.loads(HASH_INDEX.read_text(encoding="utf-8"))
        return {}

    def _save_hash_index(self, index: dict) -> None:
        HASH_INDEX.write_text(
            json.dumps(index, indent=2),
            encoding="utf-8",
        )

    async def upload_resume(
        self,
        file: UploadFile,
    ):

        extension = get_file_extension(file.filename)

        if extension not in ALLOWED_EXTENSIONS:
            raise ValueError("Only PDF files are allowed.")

        # Read file content once
        content = await file.read()

        # Compute SHA-256 hash for duplicate detection
        file_hash = hashlib.sha256(content).hexdigest()

        # Check hash index for duplicates
        hash_index = self._load_hash_index()
        if file_hash in hash_index:
            existing_id = hash_index[file_hash]
            metadata_path = Path("data/metadata") / f"{existing_id}.json"
            if metadata_path.exists():
                # Genuine duplicate — fully indexed resume exists
                raise ValueError(
                    f"This resume was already uploaded (existing ID: {existing_id}). "
                    "Please upload a different file."
                )
            else:
                # Stale hash: previous upload failed/was deleted — allow re-upload
                del hash_index[file_hash]
                self._save_hash_index(hash_index)

        # Generate unique ID and save
        resume_id = generate_resume_id()
        destination = UPLOAD_DIR / f"{resume_id}.pdf"
        destination.write_bytes(content)

        # Record the hash so future uploads of the same file are rejected
        hash_index[file_hash] = resume_id
        self._save_hash_index(hash_index)

        ingestion_service.process(
            resume_id=resume_id,
            pdf_path=destination,
        )

        return resume_id, destination.name


upload_service = UploadService()