
import os
import json

from dotenv import load_dotenv
from groq import Groq

from resume_parser.ats_schema import ATSScoreReport


def evaluate_ats_score(resume_data: dict):

    # 1. Load environment variables
    load_dotenv()

    api_key = os.getenv("GROQ_API_KEY")

    if not api_key:
        raise ValueError("GROQ_API_KEY not found")

    # 2. Create Groq client
    client = Groq(api_key=api_key)

    # 3. Create ATS evaluation prompt
    prompt = f"""
You are an experienced Applicant Tracking System (ATS)
resume evaluator.

Evaluate the following extracted resume data.

Your task is to calculate a general ATS-readiness score
out of 100.

Use these exact categories and maximum scores:

1. Resume completeness and organization: 15
2. Technical skills: 20
3. Work experience: 20
4. Education: 10
5. Projects: 20
6. Achievements and measurable impact: 15

The maximum scores must add up to exactly 100.

Evaluation rules:

1. Evaluate only the information present in the resume.
2. Never invent skills, experience, qualifications, or achievements.
3. Give realistic scores. Do not automatically give high scores.
4. Explain the reason for each category score.
5. Identify genuine strengths and missing information.
6. Give practical recommendations to improve the resume.
7. This is a general ATS-readiness evaluation, not a
   comparison against a specific job description.
8. You only have extracted resume information, so do not
   claim to have inspected PDF formatting, fonts, spacing,
   columns, or visual layout.

Return valid JSON only.

Use exactly this structure:

{{
    "overall_score": 0,
    "category_scores": [
        {{
            "category": "Resume completeness and organization",
            "score": 0,
            "max_score": 15,
            "feedback": "Explanation"
        }},
        {{
            "category": "Technical skills",
            "score": 0,
            "max_score": 20,
            "feedback": "Explanation"
        }},
        {{
            "category": "Work experience",
            "score": 0,
            "max_score": 20,
            "feedback": "Explanation"
        }},
        {{
            "category": "Education",
            "score": 0,
            "max_score": 10,
            "feedback": "Explanation"
        }},
        {{
            "category": "Projects",
            "score": 0,
            "max_score": 20,
            "feedback": "Explanation"
        }},
        {{
            "category": "Achievements and measurable impact",
            "score": 0,
            "max_score": 15,
            "feedback": "Explanation"
        }}
    ],
    "summary": "Overall evaluation",
    "strengths": [
        "Strength 1"
    ],
    "areas_for_improvement": [
        "Area 1"
    ],
    "recommendations": [
        "Recommendation 1"
    ]
}}

Important:
- Each category score must not exceed its maximum score.
- The overall score must equal the sum of all category scores.
- Do not include Markdown or explanations outside JSON.

Resume data:

{json.dumps(resume_data, indent=2)}
"""

    # 4. Send prompt to Groq
    response = client.chat.completions.create(
        model="openai/gpt-oss-120b",
        messages=[
            {
                "role": "user",
                "content": prompt
            }
        ]
    )

    # 5. Extract the LLM response
    content = response.choices[0].message.content

    # 6. Convert JSON string into Python dictionary
    data = json.loads(content)

    # 7. Validate category scores
    category_scores = data["category_scores"]

    total_max_score = sum(
        category["max_score"]
        for category in category_scores
    )

    if total_max_score != 100:
        raise ValueError(
            "ATS category maximum scores must add up to 100"
        )

    for category in category_scores:
        if category["score"] > category["max_score"]:
            raise ValueError(
                f"Invalid score for {category['category']}"
            )

    # 8. Calculate the overall score ourselves
    # This avoids blindly trusting the LLM's total.
    data["overall_score"] = sum(
        category["score"]
        for category in category_scores
    )

    # 9. Validate the complete report using Pydantic
    validated_report = ATSScoreReport.model_validate(data)

    return validated_report
