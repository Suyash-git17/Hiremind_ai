import tempfile
from pathlib import Path
from fastapi import APIRouter, File, UploadFile, Form, HTTPException

from app.ingestion.extractor import PDFTextExtractor
from app.ingestion.cleaner import TextCleaner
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


@router.post(
    "/jd",
    response_model=SearchResponse,
)
async def search_jd(
    file: UploadFile = File(...),
    top_k: int = Form(5),
):
    filename = file.filename or "jd.txt"
    ext = filename.split(".")[-1].lower() if "." in filename else ""

    try:
        content = await file.read()
    except Exception as e:
        raise HTTPException(
            status_code=400,
            detail=f"Failed to read file content: {str(e)}"
        )

    extracted_text = ""

    if ext == "pdf":
        # Save to temporary file
        with tempfile.NamedTemporaryFile(suffix=".pdf", delete=False) as tmp:
            tmp.write(content)
            tmp_path = Path(tmp.name)
        try:
            extractor = PDFTextExtractor()
            extracted_text = extractor.extract(tmp_path)
        except Exception as e:
            raise HTTPException(
                status_code=400,
                detail=f"Failed to extract text from PDF: {str(e)}"
            )
        finally:
            if tmp_path.exists():
                tmp_path.unlink()
    elif ext in ["txt", "md"]:
        try:
            extracted_text = content.decode("utf-8", errors="ignore")
        except Exception as e:
            raise HTTPException(
                status_code=400,
                detail=f"Failed to decode text file contents: {str(e)}"
            )
    else:
        raise HTTPException(
            status_code=400,
            detail="Only PDF and Text files (.txt, .md) are supported."
        )

    if not extracted_text.strip():
        raise HTTPException(
            status_code=400,
            detail="No readable text could be extracted from the uploaded document."
        )

    # Clean text
    cleaner = TextCleaner()
    cleaned_text = cleaner.clean(extracted_text)

    # Search candidates using BGE embedding
    results = search_service.search(
        query=cleaned_text[:5000],
        top_k=top_k,
    )

    return SearchResponse(
        results=[
            SearchResult(**item)
            for item in results
        ]
    )