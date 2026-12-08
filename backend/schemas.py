from datetime import datetime
from pydantic import BaseModel, EmailStr, Field, ConfigDict


# ---------- Registration and login ----------
class UserCreate(BaseModel):
    full_name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8, max_length=72)


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    id: int
    full_name: str
    email: EmailStr
    created_at: datetime | None = None

    model_config = ConfigDict(from_attributes=True)


# ---------- Quiz management ----------
class QuizCreate(BaseModel):
    title: str = Field(min_length=2, max_length=150)
    description: str | None = None
    creator_id: int


class QuizUpdate(BaseModel):
    title: str = Field(min_length=2, max_length=150)
    description: str | None = None


class QuizOut(BaseModel):
    id: int
    title: str
    description: str | None
    creator_id: int
    created_at: datetime | None = None

    model_config = ConfigDict(from_attributes=True)


# ---------- Questions and options ----------
class QuestionCreate(BaseModel):
    question_text: str = Field(min_length=1)
    options: list[str] = Field(min_length=2)
    correct_option_index: int = Field(ge=0)


class OptionOut(BaseModel):
    id: int
    option_text: str

    model_config = ConfigDict(from_attributes=True)


class QuestionOut(BaseModel):
    id: int
    quiz_id: int
    question_text: str
    options: list[OptionOut]

    model_config = ConfigDict(from_attributes=True)


# ---------- Quiz submission and results ----------
class SubmittedAnswer(BaseModel):
    question_id: int
    selected_option_id: int | None = None


class QuizSubmission(BaseModel):
    user_id: int
    answers: list[SubmittedAnswer]


class AttemptOut(BaseModel):
    id: int
    user_id: int
    quiz_id: int
    score: int
    total_questions: int
    attempted_at: datetime | None = None

    model_config = ConfigDict(from_attributes=True)
