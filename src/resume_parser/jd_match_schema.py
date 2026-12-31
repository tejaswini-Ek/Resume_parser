from pydantic import BaseModel, Field


class JDMatchReport(BaseModel):

    match_score: int = Field(
        ge=0,
        le=100
    )

    matched_skills: list[str]

    missing_skills: list[str]

    experience_analysis: str

    education_analysis: str

    summary: str

    recommendations: list[str]