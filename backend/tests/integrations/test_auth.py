"""Auth API tests against an isolated in-memory SQLite database.

These tests override ``get_db`` so they never open the configured PostgreSQL database.
"""

from collections.abc import Generator
from datetime import timedelta

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event, select
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from database import Base, get_db
from main import app
from models.user import User
from utils.security import create_access_token


@pytest.fixture
def db_session() -> Generator[Session]:
    """Create an isolated in-memory SQLite database for TestClient.

    ``sqlite:///:memory:`` gives each connection its own database.
    StaticPool keeps one connection so the request thread can see
    the tables created in the test thread."""

    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    @event.listens_for(engine, "connect")
    def _enable_sqlite_fks(dbapi_connection, _connection_record) -> None:
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

    Base.metadata.create_all(bind=engine)
    testing_session = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    session = testing_session()
    try:
        yield session
    finally:
        session.close()
        Base.metadata.drop_all(bind=engine)
        engine.dispose()


@pytest.fixture
def client(db_session: Session) -> Generator[TestClient]:
    """Serve the FastAPI app with get_db pointed at the SQLite test session."""

    def override_get_db() -> Generator[Session]:
        yield db_session

    app.dependency_overrides[get_db] = override_get_db
    try:
        with TestClient(app) as test_client:
            yield test_client
    finally:
        app.dependency_overrides.clear()


def _register(
    client: TestClient,
    *,
    email: str = "alice@example.com",
    username: str = "alice",
    password: str = "Password123",
):
    """Post a registration payload to the auth API."""
    return client.post(
        "/api/v1/auth/register",
        json={"email": email, "username": username, "password": password},
    )


@pytest.mark.integration
def test_register_returns_public_profile(client: TestClient) -> None:
    """Successful registration returns 201 and omits any password material."""
    response = _register(client, email="  Alice@Example.COM ", username=" alice_01 ")

    assert response.status_code == 201
    body = response.json()
    assert body["email"] == "alice@example.com"
    assert body["username"] == "alice_01"
    assert body["is_active"] is True
    assert "id" in body
    assert "created_at" in body
    assert "password" not in body
    assert "hashed_password" not in body


@pytest.mark.integration
def test_register_rejects_duplicate_email(client: TestClient) -> None:
    """A second account with the same email returns 409."""
    assert _register(client, email="bob@example.com", username="bob").status_code == 201

    response = _register(client, email="bob@example.com", username="bob_two")

    assert response.status_code == 409
    assert response.json()["detail"] == "Email already registered."


@pytest.mark.integration
def test_register_rejects_duplicate_username(client: TestClient) -> None:
    """A second account with the same username returns 409."""
    assert (
        _register(client, email="carol@example.com", username="carol").status_code
        == 201
    )

    response = _register(client, email="carol2@example.com", username="carol")

    assert response.status_code == 409
    assert response.json()["detail"] == "Username already taken."


@pytest.mark.integration
def test_login_returns_bearer_token(client: TestClient) -> None:
    """Valid credentials return a bearer token that identifies the same user."""
    _register(client, email="dave@example.com", username="dave")

    response = client.post(
        "/api/v1/auth/login",
        json={"email": " Dave@Example.com ", "password": "Password123"},
    )

    assert response.status_code == 200
    body = response.json()
    assert body["token_type"] == "bearer"
    assert isinstance(body["access_token"], str) and body["access_token"]

    me = client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {body['access_token']}"},
    )
    assert me.status_code == 200
    assert me.json()["email"] == "dave@example.com"
    assert "hashed_password" not in me.json()


@pytest.mark.integration
def test_login_rejects_incorrect_password(client: TestClient) -> None:
    """A wrong password returns 401."""
    _register(client, email="erin@example.com", username="erin")

    response = client.post(
        "/api/v1/auth/login",
        json={"email": "erin@example.com", "password": "WrongPass1"},
    )

    assert response.status_code == 401
    assert response.json()["detail"] == "Invalid email or password."


@pytest.mark.integration
def test_login_rejects_inactive_user(client: TestClient, db_session: Session) -> None:
    """A correct password on a disabled account returns 401."""
    registered = _register(client, email="frank@example.com", username="frank")
    assert registered.status_code == 201

    user = db_session.scalar(select(User).where(User.email == "frank@example.com"))
    assert user is not None
    user.is_active = False
    db_session.commit()

    response = client.post(
        "/api/v1/auth/login",
        json={"email": "frank@example.com", "password": "Password123"},
    )

    assert response.status_code == 401
    assert response.json()["detail"] == "Inactive user."


@pytest.mark.integration
def test_me_requires_a_bearer_token(client: TestClient) -> None:
    """GET /me without credentials, or with a bad token, returns 401."""
    _register(client, email="gina@example.com", username="gina")

    missing = client.get("/api/v1/auth/me")
    assert missing.status_code == 401

    invalid = client.get(
        "/api/v1/auth/me",
        headers={"Authorization": "Bearer not-a-valid-token"},
    )
    assert invalid.status_code == 401
    assert invalid.json()["detail"] == "Invalid token."


@pytest.mark.integration
def test_me_rejects_expired_token(client: TestClient) -> None:
    """An expired access token cannot be used on GET /me."""
    registered = _register(client, email="hank@example.com", username="hank")
    user_id = registered.json()["id"]
    expired = create_access_token(str(user_id), expires_delta=timedelta(seconds=-30))

    response = client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {expired}"},
    )

    assert response.status_code == 401
    assert response.json()["detail"] == "Token has expired."
