from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field


class LoginRequest(BaseModel):
    identifier: str = Field(..., min_length=3, max_length=160, description="Username or email")
    password: str = Field(..., min_length=4, max_length=128)


class RefreshRequest(BaseModel):
    refresh_token: str = Field(..., min_length=16)


class UserSummary(BaseModel):
    id: str
    username: str
    email: str
    full_name: str
    role: str
    is_active: bool
    is_test_bot: bool
    avatar_initials: str
    student_number: Optional[str] = None
    last_login_at: Optional[datetime] = None


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    user: UserSummary
