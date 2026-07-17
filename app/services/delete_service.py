from fastapi import HTTPException

from app.supabase_client import supabase_client
from app.core.logger import logger


class DeleteService:

    def delete_resume(self, resume_id: str) -> dict:
        """
        Delete a resume and all its associated data from Supabase.
        - DB rows deleted via CASCADE (resume_chunks auto-deleted)
        - PDF removed from Supabase Storage
        Raises 404 if the resume does not exist.
        """
        removed = []
        errors = []

        # 1. Verify resume exists in Supabase DB
        try:
            response = supabase_client.table("resumes").select("id, storage_path").eq("id", resume_id).execute()
            if not response.data:
                raise HTTPException(
                    status_code=404,
                    detail=f"Resume '{resume_id}' not found.",
                )
            storage_path = response.data[0].get("storage_path", "")
        except HTTPException:
            raise
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Error checking resume: {e}")

        # 2. Delete PDF from Supabase Storage
        if storage_path:
            try:
                supabase_client.storage.from_("resumes").remove([storage_path])
                removed.append(f"storage: {storage_path}")
                logger.info(f"Deleted PDF from storage: {storage_path}")
            except Exception as e:
                errors.append(f"storage: {e}")
                logger.error(f"Failed to delete PDF from storage: {e}")

        # 3. Delete from resumes table (CASCADE deletes resume_chunks automatically)
        try:
            supabase_client.table("resumes").delete().eq("id", resume_id).execute()
            removed.append("db: resumes row + chunks (cascade)")
            logger.info(f"Deleted resume {resume_id} from database.")
        except Exception as e:
            errors.append(f"db: {e}")
            logger.error(f"Failed to delete resume from database: {e}")

        logger.info(f"Deleted resume '{resume_id}': {removed}")
        if errors:
            logger.error(f"Errors during delete of '{resume_id}': {errors}")

        return {
            "resume_id": resume_id,
            "removed": removed,
            "errors": errors,
        }


delete_service = DeleteService()
