"""SQLAlchemy database engine, session factory, Base class, and connection check."""

from collections.abc import Generator
from importlib.util import find_spec

from sqlalchemy import Engine, create_engine, text
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from config import get_settings


def _preferred_pg_driver() -> str:
    """Use psycopg when available (64-bit/Linux), falling back to pure-Python pg8000."""
    return "psycopg" if find_spec("psycopg") is not None else "pg8000"


def _normalize_database_url(url: str) -> str:
    """Normalize PostgreSQL URLs to use an installed SQLAlchemy PostgreSQL driver."""
    driver = _preferred_pg_driver()
    if url.startswith("postgres://"):
        return url.replace("postgres://", f"postgresql+{driver}://", 1)
    if url.startswith("postgresql://"):
        return url.replace("postgresql://", f"postgresql+{driver}://", 1)
    return url


def build_engine(url: str) -> Engine:
    """Create a SQLAlchemy Engine configured for either SQLite (tests) or PostgreSQL."""
    normalized_url = _normalize_database_url(url)
    if normalized_url.startswith("sqlite"):
        return create_engine(
            normalized_url,
            connect_args={"check_same_thread": False},
        )
    return create_engine(
        normalized_url,
        pool_pre_ping=True,
    )


settings = get_settings()
engine = build_engine(settings.DATABASE_URL)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


class Base(DeclarativeBase):
    """Base class inherited by all SQLAlchemy ORM models."""


def get_db() -> Generator[Session]:
    """Provide a transactional database session per HTTP request and close it safely."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def check_database_connection(db_engine: Engine = engine) -> bool:
    """Execute a lightweight SELECT 1 query to verify database connectivity."""
    with db_engine.connect() as connection:
        result = connection.execute(text("SELECT 1")).scalar_one()
        return result == 1


if __name__ == "__main__":
    if check_database_connection():
        print(
            f"Successfully connected to '{engine.url.database}' "
            f"on {engine.url.host}:{engine.url.port} using {engine.dialect.driver}."
        )
