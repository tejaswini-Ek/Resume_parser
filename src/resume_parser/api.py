
import os
import tempfile

from datetime import datetime, timezone

import jwt

from fastapi import (
    FastAPI,
    UploadFile,
    File,
    HTTPException,
    Depends
)

from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

from pydantic import BaseModel, Field
from bson import ObjectId

from resume_parser.llm_service import analyze_resume
from resume_parser.database import (
    resume_collection,
    profile_collection,
    user_collection
)

from resume_parser.ats_service import evaluate_ats_score
from resume_parser.jd_match_service import match_resume_with_job

from resume_parser.auth_service import (
    register_user,
    login_user,
    request_password_reset,
    verify_reset_otp,
    reset_user_password,
    JWT_SECRET_KEY,
    JWT_ALGORITHM
)

from resume_parser.auth_schema import (
    UserRegister,
    UserLogin,
    ForgotPasswordRequest,
    VerifyOTPRequest,
    ResetPasswordRequest
)

from resume_parser.profile_schema import ProfileData


# --------------------------------
# Job description request schema
# --------------------------------

class JobDescriptionRequest(BaseModel):
    job_description: str = Field(
        min_length=50,
        max_length=15000
    )


# --------------------------------
# FastAPI application
# --------------------------------

app = FastAPI(title="AI Resume Parser API")


# ==========================================
# AUTHENTICATION CONFIGURATION
# ==========================================

security = HTTPBearer()


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security)
):

    token = credentials.credentials

    try:
        payload = jwt.decode(
            token,
            JWT_SECRET_KEY,
            algorithms=[JWT_ALGORITHM]
        )

        user_id = payload.get("sub")

        if not user_id or not ObjectId.is_valid(user_id):
            raise HTTPException(
                status_code=401,
                detail="Invalid authentication token"
            )

        user = user_collection.find_one({
            "_id": ObjectId(user_id)
        })

        if not user:
            raise HTTPException(
                status_code=401,
                detail="User not found"
            )

        return user

    except jwt.InvalidTokenError:
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired authentication token"
        )


# --------------------------------
# CORS configuration
# --------------------------------

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)


# ==========================================
# HEALTH CHECK
# ==========================================

@app.get("/health")
def health_check():

    return {
        "status": "healthy",
        "message": "Resume Parser API is running"
    }


# ==========================================
# AUTHENTICATION ROUTES
# ==========================================

# --------------------------------
# Register new user
# --------------------------------

@app.post("/register")
def register(data: UserRegister):

    try:
        user = register_user(data)

        return {
            "status": "success",
            "message": "Account created successfully",
            "user": user
        }

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Registration failed. Please try again."
        )


# --------------------------------
# Login existing user
# --------------------------------

@app.post("/login")
def login(data: UserLogin):

    try:
        return login_user(data)

    except ValueError as error:
        raise HTTPException(
            status_code=401,
            detail=str(error)
        )

    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Login failed. Please try again."
        )


# --------------------------------
# Forgot password - Send OTP
# --------------------------------

@app.post("/forgot-password")
def forgot_password(data: ForgotPasswordRequest):

    try:
        return request_password_reset(data)

    except (RuntimeError, ValueError):
        # Avoid exposing email provider or configuration details.
        raise HTTPException(
            status_code=503,
            detail="Unable to send the reset email. Please try again later."
        )


# --------------------------------
# Verify reset OTP
# --------------------------------

@app.post("/verify-reset-otp")
def verify_otp(data: VerifyOTPRequest):

    try:
        return verify_reset_otp(data)

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )


# --------------------------------
# Reset password
# --------------------------------

@app.post("/reset-password")
def reset_password(data: ResetPasswordRequest):

    try:
        return reset_user_password(data)

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )


# ==========================================
# PROFILE ROUTES
# ==========================================

@app.get("/profile")
def get_profile(
    current_user: dict = Depends(get_current_user)
):

    profile = profile_collection.find_one({
        "user_id": str(current_user["_id"])
    })

    if not profile:
        return {
            "exists": False,
            "profile": None
        }

    profile["_id"] = str(profile["_id"])

    return {
        "exists": True,
        "profile": profile
    }


@app.put("/profile")
def save_profile(
    data: ProfileData,
    current_user: dict = Depends(get_current_user)
):

    user_id = str(current_user["_id"])

    profile_data = data.model_dump()

    profile_data["user_id"] = user_id
    profile_data["updated_at"] = datetime.now(timezone.utc)

    profile_collection.update_one(
        {"user_id": user_id},
        {
            "$set": profile_data,
            "$setOnInsert": {
                "created_at": datetime.now(timezone.utc)
            }
        },
        upsert=True
    )

    return {
        "status": "success",
        "message": "Profile saved successfully",
        "profile": profile_data
    }


# ==========================================
# RESUME ROUTES
# ==========================================

# --------------------------------
# Get all resumes
# --------------------------------

@app.get("/resumes")
def get_all_resumes(
    current_user: dict = Depends(get_current_user)
):

    resumes = []

    for resume in resume_collection.find({
        "user_id": str(current_user["_id"])
    }).sort("created_at", -1):

        resume["_id"] = str(resume["_id"])
        resumes.append(resume)

    return {
        "total": len(resumes),
        "resumes": resumes
    }


# --------------------------------
# Get individual resume
# --------------------------------

@app.get("/resumes/{resume_id}")
def get_resume(
    resume_id: str,
    current_user: dict = Depends(get_current_user)
):

    if not ObjectId.is_valid(resume_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid resume ID"
        )

    resume = resume_collection.find_one({
        "_id": ObjectId(resume_id),
        "user_id": str(current_user["_id"])
    })

    if not resume:
        raise HTTPException(
            status_code=404,
            detail="Resume not found"
        )

    resume["_id"] = str(resume["_id"])

    return resume


# ==========================================
# ATS SCORE ROUTE
# ==========================================

@app.post("/ats-score/{resume_id}")
def get_ats_score(
    resume_id: str,
    current_user: dict = Depends(get_current_user)
):

    if not ObjectId.is_valid(resume_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid resume ID"
        )

    try:
        resume = resume_collection.find_one({
            "_id": ObjectId(resume_id),
            "user_id": str(current_user["_id"])
        })

        if not resume:
            raise HTTPException(
                status_code=404,
                detail="Resume not found"
            )

        resume_data = resume["resume_data"]

        report = evaluate_ats_score(resume_data)

        return {
            "resume_id": resume_id,
            "filename": resume["filename"],
            "ats_report": report.model_dump()
        }

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"ATS evaluation failed: {str(error)}"
        )


# ==========================================
# JOB DESCRIPTION MATCHER ROUTE
# ==========================================

@app.post("/match-job/{resume_id}")
def match_job_description(
    resume_id: str,
    request: JobDescriptionRequest,
    current_user: dict = Depends(get_current_user)
):

    if not ObjectId.is_valid(resume_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid resume ID"
        )

    try:
        resume = resume_collection.find_one({
            "_id": ObjectId(resume_id),
            "user_id": str(current_user["_id"])
        })

        if not resume:
            raise HTTPException(
                status_code=404,
                detail="Resume not found"
            )

        resume_data = resume["resume_data"]

        report = match_resume_with_job(
            resume_data,
            request.job_description
        )

        return {
            "resume_id": resume_id,
            "filename": resume["filename"],
            "match_report": report.model_dump()
        }

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Job matching failed: {str(error)}"
        )


# ==========================================
# UPLOAD RESUME ROUTE
# ==========================================

@app.post("/upload-resume")
async def upload_resume(
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_user)
):

    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=400,
            detail="Only PDF files are allowed"
        )

    temp_path = None

    try:
        contents = await file.read()

        if not contents:
            raise HTTPException(
                status_code=400,
                detail="Uploaded file is empty"
            )

        with tempfile.NamedTemporaryFile(
            delete=False,
            suffix=".pdf"
        ) as temp_file:

            temp_file.write(contents)
            temp_path = temp_file.name

        result = analyze_resume(temp_path)

        resume_data = result.model_dump()

        document = {
            "user_id": str(current_user["_id"]),
            "filename": file.filename,
            "resume_data": resume_data,
            "created_at": datetime.now(timezone.utc)
        }

        insert_result = resume_collection.insert_one(document)

        return {
            "id": str(insert_result.inserted_id),
            "filename": file.filename,
            "status": "success",
            "resume_data": resume_data
        }

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Resume processing failed: {str(error)}"
        )

    finally:
        if temp_path and os.path.exists(temp_path):
            os.remove(temp_path)

        await file.close()


# ==========================================
# DELETE RESUME ROUTE
# ==========================================

@app.delete("/resumes/{resume_id}")
async def delete_resume(
    resume_id: str,
    current_user: dict = Depends(get_current_user)
):

    if not ObjectId.is_valid(resume_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid resume ID"
        )

    result = resume_collection.delete_one({
        "_id": ObjectId(resume_id),
        "user_id": str(current_user["_id"])
    })

    if result.deleted_count == 0:
        raise HTTPException(
            status_code=404,
            detail="Resume not found"
        )

    return {
        "status": "success",
        "message": "Resume deleted successfully"
    }
