import json
import shutil
from pathlib import Path

from fastapi import HTTPException

from app.vectorstore.qdrant_service import qdrant_service


UPLOAD_DIR = Path("data/uploads")
PARSED_DIR = Path("data/parsed")
METADATA_DIR = Path("data/metadata")
TEXT_DIR = Path("data/extracted_text")
CHUNKS_DIR = Path("data/chunks")
HASH_INDEX = Path("data/hash_index.json")


class DeleteService:

    def delete_resume(self, resume_id: str) -> dict:
        """
        Delete a resume and all its associated data from every store.
        Raises 404 if the resume does not exist.
        """
        # Verify it exists
        parsed_file = PARSED_DIR / f"{resume_id}.json"
        if not parsed_file.exists():
            raise HTTPException(
                status_code=404,
                detail=f"Resume '{resume_id}' not found.",
            )

        removed = []
        errors = []

        # 1. Delete from Qdrant (vector store)
        try:
            count = qdrant_service.delete_resume(resume_id)
            removed.append(f"qdrant:{count} vectors")
        except Exception as e:
            errors.append(f"qdrant: {e}")

        # 2. Delete uploaded PDF
        pdf_file = UPLOAD_DIR / f"{resume_id}.pdf"
        if pdf_file.exists():
            pdf_file.unlink()
            removed.append("upload pdf")

        # 3. Delete parsed JSON
        if parsed_file.exists():
            parsed_file.unlink()
            removed.append("parsed json")

        # 4. Delete metadata JSON
        metadata_file = METADATA_DIR / f"{resume_id}.json"
        if metadata_file.exists():
            metadata_file.unlink()
            removed.append("metadata json")

        # 5. Delete extracted text
        text_file = TEXT_DIR / f"{resume_id}.txt"
        if text_file.exists():
            text_file.unlink()
            removed.append("extracted text")

        # 6. Delete chunk files (pattern: {id}_0.txt, {id}_1.txt, ...)
        chunk_files = list(CHUNKS_DIR.glob(f"{resume_id}_*.txt"))
        for f in chunk_files:
            f.unlink()
        if chunk_files:
            removed.append(f"chunks:{len(chunk_files)} files")

        # 7. Remove from hash index if present
        if HASH_INDEX.exists():
            try:
                index = json.loads(HASH_INDEX.read_text(encoding="utf-8"))
                updated = {
                    h: rid
                    for h, rid in index.items()
                    if rid != resume_id
                }
                HASH_INDEX.write_text(
                    json.dumps(updated, indent=2),
                    encoding="utf-8",
                )
                if len(updated) < len(index):
                    removed.append("hash index entry")
            except Exception as e:
                errors.append(f"hash_index: {e}")

        print(f"Deleted resume '{resume_id}': {removed}")
        if errors:
            print(f"Errors during delete: {errors}")

        return {
            "resume_id": resume_id,
            "removed": removed,
            "errors": errors,
        }


delete_service = DeleteService()
