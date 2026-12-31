
from pydantic import BaseModel, Field, EmailStr, field_validator


# -------------------------------
# 1. Registration request
# -------------------------------
class UserRegister(BaseModel):
    full_name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    confirm_password: str

    @field_validator("confirm_password")
    @classmethod
    def passwords_match(cls, value, info):
        if "password" in info.data and value != info.data["password"]:
            raise ValueError("Passwords do not match")

        return value


# -------------------------------
# 2. Login request
# -------------------------------
class UserLogin(BaseModel):
    email: EmailStr
    password: str


# -------------------------------
# 3. User information
# -------------------------------
class UserResponse(BaseModel):
    id: str
    full_name: str
    email: EmailStr


# -------------------------------
# 4. Authentication response
# -------------------------------
class AuthResponse(BaseModel):
    message: str
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


# -------------------------------
# 5. Forgot password request
# -------------------------------
class ForgotPasswordRequest(BaseModel):
    email: EmailStr


# -------------------------------
# 6. OTP verification request
# -------------------------------
class VerifyOTPRequest(BaseModel):
    email: EmailStr
    otp: str = Field(min_length=6, max_length=6)

    @field_validator("otp")
    @classmethod
    def validate_otp(cls, value):
        if not value.isdigit():
            raise ValueError("OTP must contain only numbers")

        return value


# -------------------------------
# 7. Reset password request
# -------------------------------
class ResetPasswordRequest(BaseModel):
    email: EmailStr
    otp: str = Field(min_length=6, max_length=6)
    new_password: str = Field(min_length=8, max_length=128)
    confirm_password: str

    @field_validator("otp")
    @classmethod
    def validate_otp(cls, value):
        if not value.isdigit():
            raise ValueError("OTP must contain only numbers")

        return value

    @field_validator("confirm_password")
    @classmethod
    def passwords_match(cls, value, info):
        if "new_password" in info.data and value != info.data["new_password"]:
            raise ValueError("Passwords do not match")

        return value
