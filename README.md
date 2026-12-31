# AI Resume Parser

An AI-powered Resume Parser built using **FastAPI, React, MongoDB, and Groq LLM**. The application allows users to upload resumes in PDF format, extract structured information, evaluate ATS compatibility, and compare resumes against job descriptions.

## Features

- **User Authentication:** Register, log in, and securely manage your account.
- **Forgot Password:** Reset your password using email OTP verification.
- **Resume Upload:** Upload resumes in PDF format.
- **AI Resume Parsing:** Extract structured information using Groq LLM.
- **Resume History:** View previously uploaded resumes.
- **View and Delete Resumes:** Manage uploaded resumes.
- **ATS Score Checker:** Analyze resumes and generate an ATS compatibility score with category-wise feedback.
- **Job Description Matcher:** Compare a resume with a job description and identify matching skills and improvement areas.
- **Profile Management:** Import information from an uploaded resume or enter details manually.
- **Settings:** Manage account information and application preferences.
- **Dark and Light Theme:** Switch between application themes.

## Tech Stack

### Frontend
- React.js
- Vite
- JavaScript
- CSS

### Backend
- Python
- FastAPI
- Pydantic
- Uvicorn
- PyPDF

### Database
- MongoDB Atlas
- PyMongo

### AI Integration
- Groq API
- Large Language Model: `openai/gpt-oss-120b`

### Authentication and Email
- JWT Authentication
- Password hashing
- Brevo API for OTP email delivery

## Project Structure

```text
Resume_parser/
│
├── resume_parser/
│   ├── api.py
│   ├── auth_service.py
│   ├── models.py
│   └── ...
│
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   └── ...
│   ├── package.json
│   └── ...
│
├── .env
├── .gitignore
├── pyproject.toml
├── uv.lock
└── README.md
```

*Note: This structure shows the main project areas. Your actual project may contain additional modules and files.*

## Prerequisites

Install the following before running the project:

- Python 3.11+
- Node.js and npm
- MongoDB Atlas account
- Groq API key
- Brevo API key (for password-reset OTP emails)
- `uv` Python package manager

## Installation and Setup

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd Resume_parser
```

Replace `YOUR_GITHUB_REPOSITORY_URL` with your GitHub repository URL.

### 2. Backend Setup

Install dependencies:

```powershell
uv sync
```

Create a `.env` file in the project root:

```env
GROQ_API_KEY=your_groq_api_key
MONGODB_URI=your_mongodb_connection_string
BREVO_API_KEY=your_brevo_api_key
```

Add any other environment variables required by your backend configuration.

**Important:** Never upload your `.env` file or API keys to GitHub.

### 3. Start the Backend

From the project root, run:

```powershell
uv run python -m uvicorn resume_parser.api:app --reload
```

Backend URL:

```text
http://127.0.0.1:8000
```

API documentation:

```text
http://127.0.0.1:8000/docs
```

### 4. Frontend Setup

Open a new terminal:

```powershell
cd frontend
npm install
```

Start the React development server:

```powershell
npm run dev
```

Frontend URL:

```text
http://localhost:5173
```

## How to Use the Application

1. Open the frontend in your browser.
2. Register a new account.
3. Log in using your credentials.
4. Upload a resume in PDF format.
5. View the extracted resume information.
6. Open **My Resumes** to view or delete uploaded resumes.
7. Open **ATS Score Checker** to analyze your resume.
8. Open **Job Description Matcher** and enter a job description to compare it with your resume.
9. Open **Profile** to import resume details or enter information manually.
10. Use **Settings** to manage your account and preferences.

## Testing the Application

### 1. Test Resume Upload

Upload a PDF resume containing information such as:

- Full name
- Email address
- Phone number
- Professional summary
- Technical skills
- Education
- Work experience
- Projects
- Certifications

### 2. Sample Resume Content

You can create a sample resume PDF using the following test information:

```text
Name: XYZ
Email: xyz@example.com
Phone: +91 9876543210

Professional Summary:
Computer Science graduate with knowledge of Python, Java,
React, FastAPI, and MongoDB. Interested in backend development
and AI applications.

Technical Skills:
Python, Java, JavaScript, React, FastAPI, MongoDB, MySQL,
Git, REST APIs.

Education:
B.Tech in Computer Science
ABC Engineering College
2022 - 2026

Work Experience:
Python Developer Intern
XYZ Technologies
June 2025 - August 2025

Projects:

1. AI Resume Parser
   Developed an AI-powered application using FastAPI, React,
   MongoDB, and Groq API.

2. E-Commerce Application
   Developed a web application using React, Node.js,
   Express, and MongoDB.

Certifications:
Python Programming
Web Development
```

Use this information to create a PDF and upload it through the application.

### 3. Sample Job Description for Matcher

Copy and paste the following job description into the Job Description Matcher:

```text
Job Title: Python Backend Developer

We are looking for a Python Backend Developer
with knowledge of Python, FastAPI, REST APIs,
MongoDB, SQL, and database management.

The candidate should understand backend development,
API integration, authentication, and error handling.

Knowledge of React, JavaScript, Git, and cloud
deployment will be an added advantage.

Candidates should have good problem-solving skills
and knowledge of data structures and algorithms.
```

Select an uploaded resume and click **Analyze Match**.

The application will generate a job compatibility analysis based on the resume and job description.

### 4. Test ATS Score Checker

1. Open ATS Score Checker.
2. Select an uploaded resume.
3. Start the analysis.
4. Review the overall ATS score.
5. Check category-wise scores, strengths, areas for improvement, and recommendations.

### 5. Test Authentication

Test the following scenarios:

- Register a new account.
- Log in with valid credentials.
- Try logging in with invalid credentials.
- Log out.
- Use Forgot Password.
- Verify the email OTP.
- Reset the password and log in again.

## API Testing

FastAPI provides interactive API documentation.

Open:

```text
http://127.0.0.1:8000/docs
```

Use Swagger UI to test the available API endpoints, including:

- `GET /health`
- `POST /upload-resume`
- `GET /resumes`
- `GET /resumes/{id}`
- `DELETE /resumes/{id}`
- `POST /forgot-password`
- `POST /verify-reset-otp`
- `POST /reset-password`
- `GET /profile`
- `PUT /profile`
- ATS score and job matching endpoints.

Some endpoints require a JWT access token. Use the Authorize option in Swagger UI where required.

*Check your FastAPI routes for the exact ATS and job-matching endpoint paths.*

## Environment Variables and Security

- Keep API keys and database credentials in `.env`.
- Never commit `.env` to GitHub.
- Use environment variables for sensitive configuration.
- Protect user-specific resources with authentication and authorization.
- Validate incoming request data using Pydantic.

## Future Enhancements

Possible future improvements include:

- Automated backend and frontend testing.
- Production deployment.
- Improved error monitoring and logging.
- Performance optimization.
- More comprehensive ATS evaluation.

## Author

**Tejaswini Ekandwar**

Computer Science and Engineering

## License

This project is developed for learning and educational purposes.
