from fastapi import FastAPI

from app.api.router import api_router
from app.core.config import settings
from app.core.logger import logger
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="Production-Ready Multi-Agent Resume Intelligence Platform",
)

# Parse origins if they are list/separated or single string
origins = [origin.strip() for origin in settings.ALLOWED_ORIGINS.split(",") if origin.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router)


@app.on_event("startup")
async def startup_event():
    logger.info("HireMind AI Server Started")


@app.on_event("shutdown")
async def shutdown_event():
    logger.info("HireMind AI Server Stopped")