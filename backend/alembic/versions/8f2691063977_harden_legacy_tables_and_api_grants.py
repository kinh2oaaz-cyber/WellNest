"""harden legacy tables and api grants

The Supabase default privileges granted anon/authenticated full access to all
public tables. RLS protects the personal tables, but the legacy `user` and
`session` tables had no RLS, which would expose password hashes and session
tokens through the Data API.

This migration (additive, no data changes):
- enables RLS on `user`, `session` and `alembic_version` (no policies => the
  API roles are denied; the `postgres` owner used by FastAPI bypasses RLS),
- revokes API-role privileges that are not needed by the Supabase-native app.

Revision ID: 8f2691063977
Revises: 8044d2854d3c
"""
from typing import Sequence, Union

from alembic import op

revision: str = '8f2691063977'
down_revision: Union[str, Sequence[str], None] = '8044d2854d3c'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Legacy tables must never be reachable through the Data API.
    op.execute("""
        alter table public."user" enable row level security;
        alter table public."session" enable row level security;
        alter table public.alembic_version enable row level security;
        revoke all on public."user", public."session", public.alembic_version
            from anon, authenticated;
    """)

    # Least privilege for the Supabase-native application.
    op.execute("""
        revoke all on public.mood_entry, public.habit, public.habit_log,
            public.ai_conversation, public.ai_message, public.profiles
            from anon;

        revoke truncate, references, trigger on
            public.mood_entry, public.habit, public.habit_log,
            public.ai_conversation, public.ai_message, public.profiles
            from authenticated;

        revoke insert, update, delete, truncate, references, trigger
            on public.article from anon, authenticated;
        grant select on public.article to anon, authenticated;
    """)


def downgrade() -> None:
    op.execute("""
        alter table public.alembic_version disable row level security;
        alter table public."session" disable row level security;
        alter table public."user" disable row level security;
        grant all on public."user", public."session", public.alembic_version
            to anon, authenticated;
    """)
