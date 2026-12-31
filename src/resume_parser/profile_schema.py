from pydantic import BaseModel, Field, EmailStr
from typing import List


class ProfileData(BaseModel):
    full_name: str = Field(default="", max_length=100)
    email: EmailStr | None = None
    phone: str = Field(default="", max_length=20)

    professional_summary: str = Field(default="", max_length=2000)

    technical_skills: List[str] = Field(default_factory=list)
    education: List[str] = Field(default_factory=list)
    work_experience: List[str] = Field(default_factory=list)
    projects: List[str] = Field(default_factory=list)
    certifications: List[str] = Field(default_factory=list)