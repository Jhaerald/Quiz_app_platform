from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ..database import get_db
from .. import models, schemas

router = APIRouter(prefix="/api/quizzes", tags=["Quizzes"])


@router.post("/", response_model=schemas.QuizOut, status_code=status.HTTP_201_CREATED)
def create_quiz(data: schemas.QuizCreate, db: Session = Depends(get_db)):
    creator = db.query(models.User).filter(models.User.id == data.creator_id).first()
    if not creator:
        raise HTTPException(status_code=404, detail="Creator user not found")

    quiz = models.Quiz(**data.model_dump())
    db.add(quiz)
    db.commit()
    db.refresh(quiz)
    return quiz


@router.get("/", response_model=list[schemas.QuizOut])
def get_quizzes(db: Session = Depends(get_db)):
    return db.query(models.Quiz).order_by(models.Quiz.id.desc()).all()


@router.get("/{quiz_id}", response_model=schemas.QuizOut)
def get_quiz(quiz_id: int, db: Session = Depends(get_db)):
    quiz = db.query(models.Quiz).filter(models.Quiz.id == quiz_id).first()
    if not quiz:
        raise HTTPException(status_code=404, detail="Quiz not found")
    return quiz


@router.put("/{quiz_id}", response_model=schemas.QuizOut)
def update_quiz(quiz_id: int, data: schemas.QuizUpdate, db: Session = Depends(get_db)):
    quiz = db.query(models.Quiz).filter(models.Quiz.id == quiz_id).first()
    if not quiz:
        raise HTTPException(status_code=404, detail="Quiz not found")

    setattr(quiz, "title", data.title)
    setattr(quiz, "description", data.description)
    db.commit()
    db.refresh(quiz)
    return quiz


@router.delete("/{quiz_id}")
def delete_quiz(quiz_id: int, db: Session = Depends(get_db)):
    quiz = db.query(models.Quiz).filter(models.Quiz.id == quiz_id).first()
    if not quiz:
        raise HTTPException(status_code=404, detail="Quiz not found")

    # Delete child records first to keep foreign-key relationships valid.
    question_ids = [q.id for q in quiz.questions]
    if question_ids:
        db.query(models.AnswerOption).filter(
            models.AnswerOption.question_id.in_(question_ids)
        ).delete(synchronize_session=False)
        db.query(models.StudentAnswer).filter(
            models.StudentAnswer.question_id.in_(question_ids)
        ).delete(synchronize_session=False)
        db.query(models.Question).filter(
            models.Question.id.in_(question_ids)
        ).delete(synchronize_session=False)

    db.query(models.StudentAnswer).filter(
        models.StudentAnswer.attempt_id.in_(
            db.query(models.QuizAttempt.id).filter(models.QuizAttempt.quiz_id == quiz_id)
        )
    ).delete(synchronize_session=False)
    db.query(models.QuizAttempt).filter(models.QuizAttempt.quiz_id == quiz_id).delete(
        synchronize_session=False
    )

    db.delete(quiz)
    db.commit()
    return {"message": "Quiz deleted successfully"}
