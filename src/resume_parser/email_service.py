
import os

import httpx
from dotenv import load_dotenv

load_dotenv()

BREVO_API_URL = "https://api.brevo.com/v3/smtp/email"

BREVO_API_KEY = os.getenv("BREVO_API_KEY")
BREVO_SENDER_EMAIL = os.getenv("BREVO_SENDER_EMAIL")
BREVO_SENDER_NAME = os.getenv(
    "BREVO_SENDER_NAME",
    "AI Resume Parser"
)


def send_otp_email(recipient_email: str, otp: str) -> None:
    """
    Send a password-reset OTP using Brevo.
    """

    if not BREVO_API_KEY:
        raise RuntimeError("BREVO_API_KEY is missing")

    if not BREVO_SENDER_EMAIL:
        raise RuntimeError("BREVO_SENDER_EMAIL is missing")

    payload = {
        "sender": {
            "name": BREVO_SENDER_NAME,
            "email": BREVO_SENDER_EMAIL
        },
        "to": [
            {
                "email": recipient_email
            }
        ],
        "subject": "Your AI Resume Parser password reset OTP",
        "textContent": (
            f"Your password reset OTP is {otp}. "
            "It expires in 5 minutes. "
            "If you did not request this, ignore this email."
        ),
        "htmlContent": f"""
            <html>
                <body>
                    <h2>Password Reset</h2>
                    <p>Use the following OTP to reset your password:</p>
                    <h1>{otp}</h1>
                    <p>This OTP expires in 5 minutes.</p>
                    <p>If you did not request this, ignore this email.</p>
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
        # Don't log the API key or OTP.
        raise RuntimeError(
            f"Brevo rejected the email request: "
            f"{error.response.status_code}"
        ) from error

    except httpx.RequestError as error:
        raise RuntimeError(
            "Could not connect to Brevo."
        ) from error
