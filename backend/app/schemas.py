from pydantic import BaseModel, Field

DISCLAIMER = (
    "For education only, not investment advice. Past returns do not guarantee future returns. "
    "Mutual fund investments are subject to market risks, read all scheme related documents carefully. "
    "Please consult a SEBI-registered investment adviser before investing."
)

STOCK_DISCLAIMER = (
    "For education only, not investment advice or a stock recommendation. "
    "We are not a SEBI-registered research analyst. Past performance does not guarantee future results. "
    "Investments in securities market are subject to market risks. Please consult a SEBI-registered adviser before investing."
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
