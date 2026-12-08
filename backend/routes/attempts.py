from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ..database import get_db
from .. import models, schemas

router = APIRouter(prefix="/api", tags=["Quiz Attempts and Results"])


@router.post(
    "/quizzes/{quiz_id}/submit",
    response_model=schemas.AttemptOut,
    status_code=status.HTTP_201_CREATED
)
def submit_quiz(quiz_id: int, submission: schemas.QuizSubmission, db: Session = Depends(get_db)):
    quiz = db.query(models.Quiz).filter(models.Quiz.id == quiz_id).first()
    user = db.query(models.User).filter(models.User.id == submission.user_id).first()

    if not quiz:
        raise HTTPException(status_code=404, detail="Quiz not found")
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    questions = db.query(models.Question).filter(
        models.Question.quiz_id == quiz_id
    ).all()
    if not questions:
        raise HTTPException(status_code=400, detail="This quiz has no questions")

    question_ids = {question.id for question in questions}
    submitted_ids = [answer.question_id for answer in submission.answers]

    if len(submitted_ids) != len(set(submitted_ids)):
        raise HTTPException(status_code=400, detail="A question was answered more than once")

    if any(question_id not in question_ids for question_id in submitted_ids):
        raise HTTPException(status_code=400, detail="An answer contains an invalid question")

    attempt = models.QuizAttempt(
        user_id=user.id,
        quiz_id=quiz.id,
        score=0,
        total_questions=len(questions)
    )
    db.add(attempt)
    db.flush()  # Get the attempt ID before saving its answers.

    score = 0
    for answer in submission.answers:
        correct_option = db.query(models.AnswerOption).filter(
            models.AnswerOption.question_id == answer.question_id,
            models.AnswerOption.is_correct.is_(True)
        ).first()

        selected_option = None
        is_correct = False

        if answer.selected_option_id is not None:
            selected_option = db.query(models.AnswerOption).filter(
                models.AnswerOption.id == answer.selected_option_id,
                models.AnswerOption.question_id == answer.question_id
            ).first()
            if not selected_option:
                raise HTTPException(
                    status_code=400,
                    detail="Selected option does not belong to this question"
                )
            is_correct = bool(correct_option and selected_option.id == correct_option.id)

        if is_correct:
            score += 1

        db.add(models.StudentAnswer(
            attempt_id=attempt.id,
            question_id=answer.question_id,
            selected_option_id=answer.selected_option_id,
            is_correct=is_correct
        ))

    attempt.score = score
    db.commit()
    db.refresh(attempt)
    return attempt


@router.get("/users/{user_id}/attempts", response_model=list[schemas.AttemptOut])
def get_user_attempts(user_id: int, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    return db.query(models.QuizAttempt).filter(
        models.QuizAttempt.user_id == user_id
    ).order_by(models.QuizAttempt.id.desc()).all()


@router.get("/attempts/{attempt_id}", response_model=schemas.AttemptOut)
def get_attempt(attempt_id: int, db: Session = Depends(get_db)):
    attempt = db.query(models.QuizAttempt).filter(
        models.QuizAttempt.id == attempt_id
    ).first()
    if not attempt:
        raise HTTPException(status_code=404, detail="Attempt not found")
    return attempt
