
import os
import jwt
import secrets
import hashlib
import hmac
import httpx

from datetime import datetime, timedelta, timezone

from dotenv import load_dotenv
from pwdlib import PasswordHash
from pymongo.errors import DuplicateKeyError

from resume_parser.database import (
    user_collection,
    password_reset_collection
)

from resume_parser.auth_schema import (
    UserRegister,
    UserLogin,
    ForgotPasswordRequest,
    VerifyOTPRequest,
    ResetPasswordRequest
)


# --------------------------------------------------
# ENVIRONMENT CONFIGURATION
# --------------------------------------------------

load_dotenv()

password_hash = PasswordHash.recommended()

JWT_SECRET_KEY = os.getenv("AUTH_SECRET_KEY")
JWT_ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30

OTP_SECRET = os.getenv("OTP_SECRET")

BREVO_API_KEY = os.getenv("BREVO_API_KEY")
BREVO_SENDER_EMAIL = os.getenv("BREVO_SENDER_EMAIL")
BREVO_SENDER_NAME = os.getenv(
    "BREVO_SENDER_NAME",
    "AI Resume Parser"
)

BREVO_API_URL = "https://api.brevo.com/v3/smtp/email"

OTP_EXPIRY_MINUTES = 5
MAX_OTP_ATTEMPTS = 5


# --------------------------------------------------
# PASSWORD FUNCTIONS
# --------------------------------------------------

def hash_password(password: str) -> str:
    return password_hash.hash(password)


def verify_password(password: str, hashed_password: str) -> bool:
    return password_hash.verify(password, hashed_password)


# --------------------------------------------------
# JWT TOKEN FUNCTION
# --------------------------------------------------

def create_access_token(user_id: str, email: str) -> str:

    if not JWT_SECRET_KEY:
        raise ValueError("AUTH_SECRET_KEY is missing in .env")

    expire = datetime.now(timezone.utc) + timedelta(
        minutes=ACCESS_TOKEN_EXPIRE_MINUTES
    )

    payload = {
        "sub": user_id,
        "email": email,
        "exp": expire
    }

    return jwt.encode(
        payload,
        JWT_SECRET_KEY,
        algorithm=JWT_ALGORITHM
    )


# --------------------------------------------------
# USER REGISTRATION
# --------------------------------------------------

def register_user(user_data: UserRegister):

    email = str(user_data.email).lower().strip()

    existing_user = user_collection.find_one({
        "email": email
    })

    if existing_user:
        raise ValueError("Email is already registered")

    user_document = {
        "full_name": user_data.full_name.strip(),
        "email": email,
        "password_hash": hash_password(user_data.password),
        "created_at": datetime.now(timezone.utc)
    }

    try:
        result = user_collection.insert_one(user_document)

    except DuplicateKeyError:
        raise ValueError("Email is already registered")

    return {
        "id": str(result.inserted_id),
        "full_name": user_document["full_name"],
        "email": email
    }


# --------------------------------------------------
# USER LOGIN
# --------------------------------------------------

def login_user(credentials: UserLogin):

    email = str(credentials.email).lower().strip()

    user = user_collection.find_one({
        "email": email
    })

    if not user:
        raise ValueError("Invalid email or password")

    if not verify_password(
        credentials.password,
        user["password_hash"]
    ):
        raise ValueError("Invalid email or password")

    access_token = create_access_token(
        str(user["_id"]),
        user["email"]
    )

    return {
        "message": "Login successful",
        "access_token": access_token,
        "token_type": "bearer",
        "user": {
            "id": str(user["_id"]),
            "full_name": user["full_name"],
            "email": user["email"]
        }
    }


# --------------------------------------------------
# OTP GENERATION AND HASHING
# --------------------------------------------------

def generate_otp() -> str:

    return f"{secrets.randbelow(1000000):06d}"


def hash_otp(otp: str) -> str:

    if not OTP_SECRET:
        raise ValueError("OTP_SECRET is missing in .env")

    return hmac.new(
        OTP_SECRET.encode(),
        otp.encode(),
        hashlib.sha256
    ).hexdigest()


# --------------------------------------------------
# SEND OTP THROUGH BREVO
# --------------------------------------------------


def send_otp_email(email: str, otp: str):

    if not BREVO_API_KEY:
        raise ValueError("BREVO_API_KEY is missing in .env")

    if not BREVO_SENDER_EMAIL:
        raise ValueError("BREVO_SENDER_EMAIL is missing in .env")

    payload = {
        "sender": {
            "name": BREVO_SENDER_NAME,
            "email": BREVO_SENDER_EMAIL
        },
        "to": [
            {"email": email}
        ],
        "subject": "Resume Parser - Password Reset OTP",
        "textContent": f"""
Hello,

We received a request to reset your Resume Parser account password.

Your OTP is: {otp}

This OTP is valid for 5 minutes.

If you did not request this password reset, please ignore this email.

Regards,
Resume Parser Team
""",
        "htmlContent": f"""
        <html>
            <body>
                <h2>Password Reset</h2>
                <p>We received a request to reset your password.</p>
                <h1>{otp}</h1>
                <p>This OTP is valid for 5 minutes.</p>
                <p>If you did not request this, ignore this email.</p>
                <p>Regards,<br>Resume Parser Team</p>
            </body>
        </html>
        """
    }

    headers = {
        "accept": "application/json",
        "api-key": BREVO_API_KEY,
        "content-type": "application/json"
    }

    try:
        response = httpx.post(
            BREVO_API_URL,
            json=payload,
            headers=headers,
            timeout=15.0
        )

        response.raise_for_status()

    except httpx.HTTPStatusError as error:
        print("BREVO STATUS:", error.response.status_code)
        print("BREVO RESPONSE:", error.response.text)

        raise RuntimeError(
            f"Brevo email request failed with status "
            f"{error.response.status_code}"
        ) from error

    except httpx.RequestError as error:
        print("BREVO CONNECTION ERROR:", str(error))

        raise RuntimeError(
            "Unable to connect to Brevo email service"
        ) from error

    print("OTP email accepted by Brevo.")

# --------------------------------------------------
# REQUEST PASSWORD RESET
# --------------------------------------------------

def request_password_reset(data: ForgotPasswordRequest):

    email = str(data.email).lower().strip()

    user = user_collection.find_one({
        "email": email
    })

    # Do not reveal whether the email is registered.
    if not user:

        return {
            "message": "If an account exists, a reset OTP will be sent."
        }

    # Check configuration before sending the email.
    if not OTP_SECRET:
        raise ValueError("OTP_SECRET is missing in .env")

    if not BREVO_API_KEY or not BREVO_SENDER_EMAIL:
        raise ValueError("Brevo email configuration is incomplete")

    otp = generate_otp()

    # Store only the HMAC hash, never the original OTP.
    otp_hashed = hash_otp(otp)

    now = datetime.now(timezone.utc)

    # Send the OTP email.
    send_otp_email(email, otp)

    # Replace any previously generated OTP for this email.
    password_reset_collection.delete_many({
        "email": email
    })

    password_reset_collection.insert_one({
        "email": email,
        "otp_hash": otp_hashed,
        "expires_at": now + timedelta(
            minutes=OTP_EXPIRY_MINUTES
        ),
        "attempts": 0,
        "verified": False,
        "created_at": now
    })

    return {
        "message": "If an account exists, a reset OTP will be sent."
    }


# --------------------------------------------------
# VERIFY RESET OTP
# --------------------------------------------------

def verify_reset_otp(data: VerifyOTPRequest):

    email = str(data.email).lower().strip()

    record = password_reset_collection.find_one({
        "email": email
    })

    if not record:
        raise ValueError("Invalid or expired OTP")

    now = datetime.now(timezone.utc)

    expires_at = record["expires_at"]

    # MongoDB may return a naive datetime.
    if expires_at.tzinfo is None:

        expires_at = expires_at.replace(
            tzinfo=timezone.utc
        )

    # Check OTP expiry.
    if now >= expires_at:

        password_reset_collection.delete_many({
            "email": email
        })

        raise ValueError(
            "OTP has expired. Request a new OTP."
        )

    # Check maximum attempts.
    if record["attempts"] >= MAX_OTP_ATTEMPTS:

        password_reset_collection.delete_many({
            "email": email
        })

        raise ValueError(
            "Too many attempts. Request a new OTP."
        )

    # Compare the submitted OTP with the stored hash.
    submitted_hash = hash_otp(data.otp)

    if not hmac.compare_digest(
        submitted_hash,
        record["otp_hash"]
    ):

        password_reset_collection.update_one(
            {
                "_id": record["_id"],
                "attempts": {"$lt": MAX_OTP_ATTEMPTS}
            },
            {
                "$inc": {"attempts": 1}
            }
        )

        # Remove the OTP after reaching the attempt limit.
        updated_record = password_reset_collection.find_one({
            "_id": record["_id"]
        })

        if (
            updated_record
            and updated_record["attempts"] >= MAX_OTP_ATTEMPTS
        ):

            password_reset_collection.delete_one({
                "_id": record["_id"]
            })

        raise ValueError("Incorrect OTP")

    # Mark OTP as verified.
    password_reset_collection.update_one(
        {
            "_id": record["_id"],
            "verified": False
        },
        {
            "$set": {"verified": True}
        }
    )

    return {
        "message": "OTP verified successfully"
    }


# --------------------------------------------------
# RESET USER PASSWORD
# --------------------------------------------------

def reset_user_password(data: ResetPasswordRequest):

    email = str(data.email).lower().strip()

    record = password_reset_collection.find_one({
        "email": email,
        "verified": True
    })

    if not record:

        raise ValueError(
            "Please verify your OTP first"
        )

    now = datetime.now(timezone.utc)

    expires_at = record["expires_at"]

    if expires_at.tzinfo is None:

        expires_at = expires_at.replace(
            tzinfo=timezone.utc
        )

    if now >= expires_at:

        password_reset_collection.delete_many({
            "email": email
        })

        raise ValueError(
            "OTP has expired. Request a new OTP."
        )

    # Verify the OTP again before changing the password.
    submitted_hash = hash_otp(data.otp)

    if not hmac.compare_digest(
        submitted_hash,
        record["otp_hash"]
    ):

        raise ValueError("Invalid OTP")

    # Hash the new password before updating the database.
    new_password_hash = hash_password(data.new_password)

    # Atomically consume the verified OTP.
    # This prevents the same OTP from being used twice.
    consumed_otp = password_reset_collection.delete_one({
        "_id": record["_id"],
        "email": email,
        "verified": True,
        "otp_hash": submitted_hash,
        "expires_at": {"$gt": now}
    })

    if consumed_otp.deleted_count == 0:

        raise ValueError(
            "OTP is invalid, expired, or already used. Request a new OTP."
        )

    # Update the user's password.
    result = user_collection.update_one(
        {
            "email": email
        },
        {
            "$set": {
                "password_hash": new_password_hash,
                "password_updated_at": now
            }
        }
    )

    if result.matched_count == 0:

        raise ValueError("User account not found")

    return {
        "message": "Password reset successfully. Please login."
    }
