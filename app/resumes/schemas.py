from pydantic import BaseModel


class ResumeSummary(BaseModel):
    resume_id: str
    candidate_name: str
    email: str


class ResumeDetail(BaseModel):
    resume_id: str
    candidate_name: str
    email: str
    phone: str
    github: str
    linkedin: str


class ResumeListResponse(BaseModel):
    resumes: list[ResumeSummary]