from fastapi import HTTPException

from app.resumes.resume_reader import resume_reader


class ResumeService:

    def get_all_resumes(self):

        data = resume_reader.get_all_resumes()

        resumes = []

        for item in data:

            resumes.append(
                {
                    "resume_id": item.get("resume_id", ""),
                    "candidate_name": item.get("name", ""),
                    "email": item.get("email", ""),
                }
            )

        return resumes

    def get_resume(
        self,
        resume_id: str,
    ):

        data = resume_reader.get_resume(resume_id)

        if data is None:

            raise HTTPException(
                status_code=404,
                detail="Resume not found.",
            )

        return {
            "resume_id": data.get("resume_id", ""),
            "candidate_name": data.get("name", ""),
            "email": data.get("email", ""),
            "phone": data.get("phone", ""),
            "github": data.get("github", ""),
            "linkedin": data.get("linkedin", ""),
            "pdf_url": data.get("pdf_url", ""),
        }


resume_service = ResumeService()