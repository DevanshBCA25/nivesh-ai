from fastapi import APIRouter, HTTPException

from app.schemas import QuizAnswers
from app.services import risk_quiz

router = APIRouter(prefix="/quiz", tags=["risk quiz"])


@router.get("/questions")
def questions():
    return {"questions": risk_quiz.QUESTIONS}


@router.post("/score")
def score(body: QuizAnswers):
    try:
        return risk_quiz.score_answers(body.answers)
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))
