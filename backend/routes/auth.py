"""Authentication HTTP endpoints and RBAC dependencies."""

from typing import Annotated

from fastapi import APIRouter, Depends, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from database import get_db
from models.user import User
from schemas.user import (
    SpecRegisterRequest,
    SpecUserResponse,
    Token,
    UserCreate,
    UserLogin,
    UserResponse,
)
from services.auth import (
    DuplicateEmailError,
    DuplicateUserError,
    InactiveUserError,
    InvalidCredentialsError,
    authenticate_user,
    get_user_by_id,
    register_spec_user,
    register_user,
)
from utils.errors import AppError
from utils.security import (
    InvalidTokenError,
    TokenExpiredError,
    create_access_token,
    decode_access_token,
)

spec_router = APIRouter(prefix="/api/auth", tags=["Auth"])
router = APIRouter(
    prefix="/api/v1/auth",
    tags=["Authentication"],
    include_in_schema=False,
)
bearer_scheme = HTTPBearer(auto_error=False)


def get_current_user(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer_scheme)],
    db: Annotated[Session, Depends(get_db)],
) -> User:
    """Resolve a Bearer token to an active database user."""
    auth_header = {"WWW-Authenticate": "Bearer"}
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise AppError(
            status.HTTP_401_UNAUTHORIZED,
            "Not authenticated.",
            "not_authenticated",
            headers=auth_header,
        )
    try:
        token_data = decode_access_token(credentials.credentials)
    except TokenExpiredError as exc:
        raise AppError(
            status.HTTP_401_UNAUTHORIZED,
            str(exc),
            "token_expired",
            headers=auth_header,
        ) from exc
    except InvalidTokenError as exc:
        raise AppError(
            status.HTTP_401_UNAUTHORIZED,
            str(exc),
            "not_authenticated",
            headers=auth_header,
        ) from exc

    subject = token_data.sub
    if subject is None or not subject.isdigit():
        raise AppError(
            status.HTTP_401_UNAUTHORIZED,
            "Invalid token.",
            "not_authenticated",
            headers=auth_header,
        )
    user = get_user_by_id(db, int(subject))
    if user is None:
        raise AppError(
            status.HTTP_401_UNAUTHORIZED,
            "Not authenticated.",
            "not_authenticated",
            headers=auth_header,
        )
    if not user.is_active:
        raise AppError(
            status.HTTP_401_UNAUTHORIZED,
            "Inactive user.",
            "not_authenticated",
            headers=auth_header,
        )
    return user


def require_admin(
    current_user: Annotated[User, Depends(get_current_user)],
) -> User:
    """Ensure the authenticated user has the ``admin`` role."""
    if current_user.role != "admin":
        raise AppError(
            status.HTTP_403_FORBIDDEN,
            "Admin privileges required.",
            "admin_only",
        )
    return current_user


def _to_spec_user(user: User) -> SpecUserResponse:
    """Map an ORM User into the Section 9 `{id, name, email, role}` shape."""
    return SpecUserResponse(
        id=user.id,
        name=user.name or user.username,
        email=user.email,
        role=user.role,
    )


@spec_router.post(
    "/register",
    response_model=Token,
    status_code=status.HTTP_201_CREATED,
    summary="Register a new user account",
)
def spec_register(
    payload: SpecRegisterRequest,
    db: Annotated[Session, Depends(get_db)],
) -> Token:
    """Create a user account (role always 'user') and return a JWT + user object."""
    try:
        user = register_spec_user(db, payload)
    except DuplicateEmailError as exc:
        raise AppError(status.HTTP_409_CONFLICT, str(exc), "email_taken") from exc
    token = create_access_token(str(user.id), role=user.role)
    return Token(access_token=token, user=_to_spec_user(user))


@spec_router.post(
    "/login",
    response_model=Token,
    summary="Authenticate and issue a JWT access token",
)
def spec_login(
    payload: UserLogin,
    db: Annotated[Session, Depends(get_db)],
) -> Token:
    """Verify email and password and return `{access_token, token_type, user}`."""
    try:
        user = authenticate_user(db, payload)
    except (InvalidCredentialsError, InactiveUserError) as exc:
        raise AppError(
            status.HTTP_401_UNAUTHORIZED,
            str(exc),
            "invalid_credentials",
            headers={"WWW-Authenticate": "Bearer"},
        ) from exc
    token = create_access_token(str(user.id), role=user.role)
    return Token(access_token=token, user=_to_spec_user(user))


@spec_router.get(
    "/me",
    response_model=SpecUserResponse,
    summary="Get the authenticated user's profile",
)
def spec_read_current_user(
    current_user: Annotated[User, Depends(get_current_user)],
) -> SpecUserResponse:
    """Return `{id, name, email, role}` for the authenticated Bearer user."""
    return _to_spec_user(current_user)


@router.post(
    "/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED
)
def register(
    payload: UserCreate,
    db: Annotated[Session, Depends(get_db)],
) -> User:
    """Legacy `/api/v1/auth/register` returning UserResponse directly."""
    try:
        return register_user(db, payload)
    except DuplicateEmailError as exc:
        raise AppError(status.HTTP_409_CONFLICT, str(exc), "email_taken") from exc
    except DuplicateUserError as exc:
        raise AppError(status.HTTP_409_CONFLICT, str(exc), "username_taken") from exc


@router.post("/login", response_model=Token)
def login(
    payload: UserLogin,
    db: Annotated[Session, Depends(get_db)],
) -> Token:
    """Legacy `/api/v1/auth/login` returning `{access_token, token_type, user}`."""
    try:
        user = authenticate_user(db, payload)
    except (InvalidCredentialsError, InactiveUserError) as exc:
        raise AppError(
            status.HTTP_401_UNAUTHORIZED,
            str(exc),
            "invalid_credentials",
            headers={"WWW-Authenticate": "Bearer"},
        ) from exc
    token = create_access_token(str(user.id), role=user.role)
    return Token(access_token=token, user=_to_spec_user(user))


@router.get("/me", response_model=UserResponse)
def read_current_user(
    current_user: Annotated[User, Depends(get_current_user)],
) -> User:
    """Legacy `/api/v1/auth/me` returning UserResponse."""
    return current_user
