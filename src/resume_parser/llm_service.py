import os
from dotenv import load_dotenv
from groq import Groq
from resume_parser.pdf_extractor import extract_text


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
1. Technical skills
2. Educational qualifications
3. Work experience
4. Projects
5. Certifications

Return the response in valid JSON format only.

The JSON must contain these exact keys:
- technical_skills
- education
- work_experience
- projects
- certifications

Rules:
1. The value of every key must be a list.
2. If information is unavailable, return an empty list.
3. Do not include Markdown formatting or explanations outside JSON.
4. Do not invent information that is not present in the resume.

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
        ]
    )

    return response.choices[0].message.content