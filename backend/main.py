from pathlib import Path
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from database import Base, engine

from routes import auth, quizzes, questions, attempts

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Online Quiz and Assessment Platform",
    description="Backend API for the group full-stack project",
    version="1.0.0"
)

# Keep these origins for optional frontend development using Live Server.
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://127.0.0.1:5500", "http://localhost:5500",
        "http://127.0.0.1:3000", "http://localhost:3000",
        "http://127.0.0.1:8000", "http://localhost:8000"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)

app.include_router(auth.router)
app.include_router(quizzes.router)
app.include_router(questions.router)
app.include_router(attempts.router)

# Serve the HTML/CSS/JavaScript from the same FastAPI server.
# API routes are registered above, so they remain available under /api.
frontend_path = Path(__file__).resolve().parent.parent / "frontend"
app.mount("/", StaticFiles(directory=frontend_path, html=True), name="frontend")
