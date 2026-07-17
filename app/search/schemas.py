from pydantic import BaseModel


class SearchRequest(BaseModel):
    query: str
    top_k: int = 5


class SearchResult(BaseModel):
    resume_id: str

    candidate_name: str
    email: str
    phone: str
    github: str
    linkedin: str

    score: float
    chunk_text: str


class SearchResponse(BaseModel):
    results: list[SearchResult]