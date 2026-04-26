from __future__ import annotations

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from config import settings
from controllers.auth_controller import router as auth_router
from controllers.backup_controller import router as backup_router
from controllers.category_controller import router as category_router
from controllers.entry_controller import router as entry_router
from controllers.reminder_controller import router as reminder_router
from controllers.template_controller import router as template_router
from database import Base, engine
from seed import seed_database


app = FastAPI(title=settings.app_name, version=settings.api_version)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(HTTPException)
async def http_exception_handler(_request: Request, exc: HTTPException):
    return JSONResponse(status_code=exc.status_code, content={"detail": exc.detail})


@app.on_event("startup")
async def on_startup():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    await seed_database()


app.include_router(auth_router)
app.include_router(entry_router)
app.include_router(category_router)
app.include_router(reminder_router)
app.include_router(template_router)
app.include_router(backup_router)

