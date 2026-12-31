from pydantic import BaseModel, Field, EmailStr
from typing import List

class ResumeData(BaseModel):
    full_name: str = ""
    email: str = ""
    phone: str = ""
    professional_summary: str = ""

    technical_skills: List[str] = Field(default_factory=list)
    education: List[str] = Field(default_factory=list)
    work_experience: List[str] = Field(default_factory=list)
    projects: List[str] = Field(default_factory=list)
    certifications: List[str] = Field(default_factory=list)



