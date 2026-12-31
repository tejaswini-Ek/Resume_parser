
from pydantic import BaseModel, Field


class ATSCategoryScore(BaseModel):
    category: str
    score: int = Field(ge=0, le=100)
    max_score: int = Field(gt=0, le=100)
    feedback: str


class ATSScoreReport(BaseModel):
    overall_score: int = Field(ge=0, le=100)

    category_scores: list[ATSCategoryScore]

    summary: str

    strengths: list[str]

    areas_for_improvement: list[str]

    recommendations: list[str]
