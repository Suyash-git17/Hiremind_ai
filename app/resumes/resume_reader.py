from app.supabase_client import supabase_client
from app.core.logger import logger


class ResumeReader:

    def get_all_resumes(self) -> list[dict]:
        """
        Fetch all resumes from the Supabase resumes table.
        Returns a list of parsed resume dicts.
        """
        try:
            response = supabase_client.table("resumes").select(
                "id, candidate_name, email, phone, github, linkedin, original_name, status, created_at, raw_parsed_json, pdf_url"
            ).execute()
            resumes = []
            for row in (response.data or []):
                parsed = row.get("raw_parsed_json") or {}
                resumes.append({
                    "resume_id": row["id"],
                    "name": row.get("candidate_name") or parsed.get("name", ""),
                    "email": row.get("email") or parsed.get("email", ""),
                    "phone": row.get("phone") or parsed.get("phone", ""),
                    "github": row.get("github") or parsed.get("github", ""),
                    "linkedin": row.get("linkedin") or parsed.get("linkedin", ""),
                    "original_name": row.get("original_name", ""),
                    "status": row.get("status", ""),
                    "pdf_url": row.get("pdf_url") or "",
                    "created_at": row.get("created_at", ""),
                    **parsed,
                })
            return resumes
        except Exception as e:
            logger.error(f"Failed to fetch resumes from Supabase: {e}")
            return []

    def get_resume(self, resume_id: str) -> dict | None:
        """
        Fetch a single resume by ID from Supabase.
        Returns the resume dict or None if not found.
        """
        try:
            response = supabase_client.table("resumes").select(
                "id, candidate_name, email, phone, github, linkedin, original_name, status, created_at, raw_parsed_json, pdf_url"
            ).eq("id", resume_id).execute()

            if not response.data:
                return None

            row = response.data[0]
            parsed = row.get("raw_parsed_json") or {}
            return {
                "resume_id": row["id"],
                "name": row.get("candidate_name") or parsed.get("name", ""),
                "email": row.get("email") or parsed.get("email", ""),
                "phone": row.get("phone") or parsed.get("phone", ""),
                "github": row.get("github") or parsed.get("github", ""),
                "linkedin": row.get("linkedin") or parsed.get("linkedin", ""),
                "original_name": row.get("original_name", ""),
                "status": row.get("status", ""),
                "pdf_url": row.get("pdf_url") or "",
                "created_at": row.get("created_at", ""),
                **parsed,
            }
        except Exception as e:
            logger.error(f"Failed to fetch resume {resume_id} from Supabase: {e}")
            return None


resume_reader = ResumeReader()