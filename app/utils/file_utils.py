import uuid
from pathlib import Path


def generate_resume_id() -> str:
    """
    Generate a unique resume ID.
    """
    return str(uuid.uuid4())


def get_file_extension(filename: str) -> str:
    """
    Return file extension in lowercase.
    """
    return Path(filename).suffix.lower()


ALLOWED_EXTENSIONS = {
    ".pdf"
}