from fastapi import APIRouter

from app.search.schemas import (
    SearchRequest,
    SearchResponse,
    SearchResult,
)
from app.search.search_service import search_service


router = APIRouter(
    prefix="/api/v1/search",
    tags=["Semantic Search"],
)


@router.post(
    "",
    response_model=SearchResponse,
)
async def semantic_search(
    request: SearchRequest,
):

    results = search_service.search(
        query=request.query,
        top_k=request.top_k,
    )

    return SearchResponse(
        results=[
            SearchResult(**item)
            for item in results
        ]
    )