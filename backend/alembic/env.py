import sys
import os

from alembic import context
from sqlalchemy import create_engine, pool

sys.path.insert(0, os.path.dirname(os.path.realpath(__file__)) + "/../../../..")

from app.core.config import settings  # noqa: E402
from app.core.database import Base, _normalized_database_url  # noqa: E402

target_metadata = Base.metadata

config = context.config


def run_migrations_offline() -> None:
    """Run migrations in 'offline' mode.

    This configures the context with just a URL
    and not an Engine, though an Engine is created
    even in offline mode.  By eating the DB-API from under
    the SQLAlchemy engine, we can emit the here-running
    alternating DDL for the migrations.

    """
    # Use the application's configured database (backend/.env), not alembic.ini.
    url = _normalized_database_url()
    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_bind=True,
        dialect_opts={"paramstyle": "named"},
    )

    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    """Run migrations in 'online' mode.

    In this scenario we need to create an Engine
    and associate a connection with the context.

    """
    # Use the application's configured database (backend/.env), not alembic.ini.
    connectable = create_engine(_normalized_database_url(), poolclass=pool.NullPool)

    with connectable.connect() as connection:
        context.configure(
            connection=connection, target_metadata=target_metadata
        )

        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()