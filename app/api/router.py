from fastapi import APIRouter

from app.api.health import router as health_router
from app.api.upload import router as upload_router
from app.api.search import router as search_router
from app.api.resumes import router as resumes_router

api_router = APIRouter()

api_router.include_router(health_router)

api_router.include_router(upload_router)

api_router.include_router(search_router)

api_router.include_router(resumes_router)