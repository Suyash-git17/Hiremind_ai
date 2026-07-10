from fastapi import FastAPI

from app.api.router import api_router
from app.core.config import settings
from app.core.logger import logger

app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="Production-Ready Multi-Agent Resume Intelligence Platform",
)

app.include_router(api_router)


@app.on_event("startup")
async def startup_event():
    logger.info("HireMind AI Server Started")


@app.on_event("shutdown")
async def shutdown_event():
    logger.info("HireMind AI Server Stopped")