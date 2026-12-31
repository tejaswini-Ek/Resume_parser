
import os
import json

from dotenv import load_dotenv
from groq import Groq

from resume_parser.jd_match_schema import JDMatchReport


def match_resume_with_job(resume_data: dict, job_description: str):

    # 1. Load environment variables
    load_dotenv()

    # 2. Get API key
    api_key = os.getenv("GROQ_API_KEY")

    if not api_key:
        raise ValueError("GROQ_API_KEY not found")

    # 3. Initialize Groq client
    client = Groq(api_key=api_key)

    # 4. Create matching prompt
    prompt = f"""
You are an experienced technical recruiter and resume evaluator.

Your task is to compare the candidate's resume with the
provided job description.

Evaluate how closely the candidate matches the job requirements.

Evaluation rules:

1. Evaluate only information explicitly supported by the resume.
2. Never invent skills, experience, qualifications, or achievements.
3. A skill is matched only when it is explicitly present
   or clearly demonstrated in the resume.
4. Do not treat related technologies as identical.
   For example, MySQL is not MongoDB.
5. Identify required skills that are not demonstrated
   in the resume as missing skills.
6. Evaluate experience and education based on the
   requirements in the job description.
7. Give a realistic match score between 0 and 100.
8. Explain the reasons behind your evaluation.
9. Provide practical recommendations to improve
   the candidate's alignment with the job.
10. Do not claim the candidate has experience that
    is not supported by the resume.

Return valid JSON only.

Use exactly this structure:

{{
    "match_score": 0,
    "matched_skills": [
        "Skill 1"
    ],
    "missing_skills": [
        "Skill 2"
    ],
    "experience_analysis": "Experience comparison",
    "education_analysis": "Education comparison",
    "summary": "Overall matching summary",
    "recommendations": [
        "Recommendation 1"
    ]
}}

Resume data:

{json.dumps(resume_data, indent=2)}

Job description:

{job_description}
"""

    # 5. Send prompt to Groq
    response = client.chat.completions.create(
        model="openai/gpt-oss-120b",
        messages=[
            {
                "role": "user",
                "content": prompt
            }
        ]
    )

    # 6. Extract LLM response
    content = response.choices[0].message.content

    # 7. Convert JSON string into dictionary
    data = json.loads(content)

    # 8. Validate response using Pydantic
    validated_report = JDMatchReport.model_validate(data)

    return validated_report
