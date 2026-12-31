
import os
import json

from dotenv import load_dotenv
from groq import Groq

from resume_parser.pdf_extractor import extract_text
from resume_parser.schema import ResumeData


def analyze_resume(file_path):

    load_dotenv()

    api_key = os.getenv("GROQ_API_KEY")

    if not api_key:
        raise ValueError("GROQ_API_KEY not found")

    client = Groq(api_key=api_key)

    resume_text = extract_text(file_path)

    prompt = f"""
You are an AI resume analyzer.

Extract the following information from the resume:

1. Full name
2. Email address
3. Phone number
4. Professional summary
5. Technical skills
6. Educational qualifications
7. Work experience
8. Projects
9. Certifications

Return the response in valid JSON format only.

The JSON must contain these exact keys:

- full_name
- email
- phone
- professional_summary
- technical_skills
- education
- work_experience
- projects
- certifications

Rules:

1. The first four fields must contain strings.
2. The remaining five fields must contain lists of strings.
3. If information is unavailable, return an empty string for
   string fields and an empty list for list fields.
4. Do not invent information.
5. Extract the actual candidate's information from the resume.
6. Do not include Markdown formatting or explanations outside JSON.

Resume text:
{resume_text}
"""

    response = client.chat.completions.create(
        model="openai/gpt-oss-120b",
        messages=[
            {
                "role": "user",
                "content": prompt
            }
        ],
        temperature=0
    )

    data = json.loads(response.choices[0].message.content)

    validated_data = ResumeData.model_validate(data)

    return validated_data
