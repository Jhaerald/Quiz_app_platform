from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ..database import get_db
from .. import models, schemas

router = APIRouter(tags=["Questions"])


@router.post(
    "/api/quizzes/{quiz_id}/questions",
    response_model=schemas.QuestionOut,
    status_code=status.HTTP_201_CREATED
)
def add_question(quiz_id: int, data: schemas.QuestionCreate, db: Session = Depends(get_db)):
    quiz = db.query(models.Quiz).filter(models.Quiz.id == quiz_id).first()
    if not quiz:
        raise HTTPException(status_code=404, detail="Quiz not found")

    if data.correct_option_index >= len(data.options):
        raise HTTPException(status_code=400, detail="Correct option index is out of range")

    question = models.Question(
        quiz_id=quiz_id,
        question_text=data.question_text
    )

    for index, option_text in enumerate(data.options):
        question.options.append(models.AnswerOption(
            option_text=option_text,
            is_correct=(index == data.correct_option_index)
        ))

    db.add(question)
    db.commit()
    db.refresh(question)
    return question


@router.get(
    "/api/quizzes/{quiz_id}/questions",
    response_model=list[schemas.QuestionOut]
)
def get_quiz_questions(quiz_id: int, db: Session = Depends(get_db)):
    quiz = db.query(models.Quiz).filter(models.Quiz.id == quiz_id).first()
    if not quiz:
        raise HTTPException(status_code=404, detail="Quiz not found")

    # Do not expose is_correct to quiz takers.
    return db.query(models.Question).filter(
        models.Question.quiz_id == quiz_id
    ).all()


@router.delete("/api/questions/{question_id}")
def delete_question(question_id: int, db: Session = Depends(get_db)):
    question = db.query(models.Question).filter(
        models.Question.id == question_id
    ).first()
    if not question:
        raise HTTPException(status_code=404, detail="Question not found")

    db.query(models.StudentAnswer).filter(
        models.StudentAnswer.question_id == question_id
    ).delete(synchronize_session=False)
    db.delete(question)  # SQLAlchemy relationship removes its options
    db.commit()
    return {"message": "Question deleted successfully"}
