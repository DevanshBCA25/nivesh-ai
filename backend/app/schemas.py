from pydantic import BaseModel, Field

DISCLAIMER = (
    "Ye sirf educational analysis hai, investment advice nahi. Pichhla return future ki guarantee nahi hai. "
    "Mutual fund investments are subject to market risks, read all scheme related documents carefully. "
    "Nivesh se pehle SEBI registered investment adviser se salah lein."
)

STOCK_DISCLAIMER = (
    "Ye sirf educational analysis hai, investment advice ya stock recommendation nahi. "
    "Hum SEBI registered research analyst nahi hain. Pichhla performance future ki guarantee nahi hai. "
    "Investments in securities market are subject to market risks. Nivesh se pehle SEBI registered adviser se salah lein."
)


class QuizAnswers(BaseModel):
    answers: dict[str, int]


class SipRequest(BaseModel):
    monthly: float = Field(gt=0, le=10_000_000)
    years: int = Field(ge=1, le=40)
    step_up: float = Field(0.0, ge=0, le=0.5, description="Yearly SIP increase, 0.10 = 10%")
    scheme_code: int | None = None
    target: float | None = Field(None, gt=0)
    # Used when no scheme is given: generic yearly return assumptions (worst, average, best)
    assumed_rates: tuple[float, float, float] = (0.06, 0.11, 0.15)
