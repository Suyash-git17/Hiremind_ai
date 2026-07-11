from pydantic import BaseModel


class UploadResponse(BaseModel):

    success: bool

    resume_id: str

    filename: str

    message: str