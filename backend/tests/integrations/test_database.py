"""Tests for database configuration, session lifecycle, and connectivity."""

from sqlalchemy import text
from sqlalchemy.orm import sessionmaker

from config import get_settings
from database import _normalize_database_url, build_engine, check_database_connection


def test_env_database_url_targets_linkpulse_db_on_5433() -> None:
    """Ensure DATABASE_URL targets linkpulse_db on localhost:5433."""
    settings = get_settings()
    test_engine = build_engine(settings.DATABASE_URL)

    assert test_engine.dialect.name == "postgresql"
    assert test_engine.url.database == "linkpulse_db"
    assert test_engine.url.host == "localhost"
    assert test_engine.url.port == 5433
    assert test_engine.url.username == "postgres"
    test_engine.dispose()


def test_check_database_connection_with_test_engine() -> None:
    """check_database_connection() should execute SELECT 1 and return True."""
    sqlite_engine = build_engine("sqlite:///:memory:")
    assert check_database_connection(sqlite_engine) is True
    sqlite_engine.dispose()


def test_session_executes_query_and_closes() -> None:
    """A SQLAlchemy session created from build_engine should run queries cleanly."""
    sqlite_engine = build_engine("sqlite:///:memory:")
    TestSessionLocal = sessionmaker(
        autocommit=False, autoflush=False, bind=sqlite_engine
    )

    with TestSessionLocal() as session:
        value = session.execute(text("SELECT 1")).scalar_one()
        assert value == 1

    sqlite_engine.dispose()


def test_normalize_database_url_preserves_sqlite() -> None:
    """SQLite URLs used in isolated tests should remain unchanged."""
    assert _normalize_database_url("sqlite:///:memory:") == "sqlite:///:memory:"
