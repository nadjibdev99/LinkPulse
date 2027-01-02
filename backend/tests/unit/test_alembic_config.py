"""Unit tests for Phase 3C Alembic configuration and metadata registration."""

from configparser import ConfigParser
from pathlib import Path

import pytest

import models  # noqa: F401
from database import Base


@pytest.mark.unit
def test_base_metadata_includes_all_linkpulse_tables() -> None:
    """Base.metadata must register users, links, and clicks for Alembic autogenerate."""
    assert {"users", "links", "clicks"}.issubset(set(Base.metadata.tables.keys()))


@pytest.mark.unit
def test_alembic_ini_contains_no_database_credentials() -> None:
    """alembic.ini must not hardcode a PostgreSQL URL or password."""
    ini_path = Path(__file__).resolve().parents[2] / "alembic.ini"
    parser = ConfigParser()
    parser.read(ini_path, encoding="utf-8")
    configured_url = parser.get("alembic", "sqlalchemy.url", fallback="").strip()
    assert configured_url == ""
