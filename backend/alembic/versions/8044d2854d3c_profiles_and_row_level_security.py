"""profiles and row level security

Additive migration for the Supabase-native architecture:
- profiles table linked to auth.users (with signup trigger)
- owner_id (uuid) ownership columns on personal tables
- RLS policies for user-owned data and public published articles
- authenticated/anon grants

Legacy integer user_id columns are kept (nullable) so the FastAPI backend
keeps working during the migration.

Revision ID: 8044d2854d3c
Revises: 8105cf3ba6f6
Create Date: 2026-12-20
"""
from typing import Sequence, Union

from alembic import op

revision: str = '8044d2854d3c'
down_revision: Union[str, Sequence[str], None] = '8105cf3ba6f6'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

OWNED_TABLES = ['mood_entry', 'habit', 'habit_log', 'ai_conversation', 'ai_message']


def upgrade() -> None:
    # --- profiles -----------------------------------------------------------
    op.execute("""
        create table if not exists public.profiles (
            id uuid primary key references auth.users(id) on delete cascade,
            full_name text,
            created_at timestamptz not null default now(),
            updated_at timestamptz not null default now()
        );
    """)
    op.execute("alter table public.profiles enable row level security;")
    op.execute("""
        drop policy if exists "profiles_select_own" on public.profiles;
        create policy "profiles_select_own" on public.profiles
            for select to authenticated using (id = (select auth.uid()));
        drop policy if exists "profiles_insert_own" on public.profiles;
        create policy "profiles_insert_own" on public.profiles
            for insert to authenticated with check (id = (select auth.uid()));
        drop policy if exists "profiles_update_own" on public.profiles;
        create policy "profiles_update_own" on public.profiles
            for update to authenticated using (id = (select auth.uid()))
            with check (id = (select auth.uid()));
    """)

    # Auto-create a profile for every new auth user.
    op.execute("""
        create or replace function public.handle_new_user()
        returns trigger
        language plpgsql
        security definer
        set search_path = public
        as $$
        begin
            insert into public.profiles (id, full_name)
            values (
                new.id,
                coalesce(new.raw_user_meta_data->>'full_name', new.email)
            )
            on conflict (id) do nothing;
            return new;
        end;
        $$;
        drop trigger if exists on_auth_user_created on auth.users;
        create trigger on_auth_user_created
            after insert on auth.users
            for each row execute function public.handle_new_user();
    """)

    # --- ownership columns ---------------------------------------------------
    for table in OWNED_TABLES:
        op.execute(f"alter table public.{table} add column if not exists owner_id uuid;")
        op.execute(f"create index if not exists ix_{table}_owner_id on public.{table} (owner_id);")
        # New Supabase-authenticated rows do not have a legacy integer owner.
        op.execute(f"alter table public.{table} alter column user_id drop not null;")

    # Uniqueness for the new ownership model (legacy constraints stay).
    op.execute("""
        create unique index if not exists uq_mood_entry_owner_date
            on public.mood_entry (owner_id, entry_date) where owner_id is not null;
        create unique index if not exists uq_habit_log_owner_habit_date
            on public.habit_log (owner_id, habit_id, logged_date) where owner_id is not null;
    """)

    # --- RLS: personal tables ------------------------------------------------
    for table in OWNED_TABLES:
        op.execute(f"alter table public.{table} enable row level security;")
        for action, clause in [
            ("select", "using (owner_id = (select auth.uid()))"),
            (
                "insert",
                "with check (owner_id = (select auth.uid()))",
            ),
            (
                "update",
                "using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()))",
            ),
            ("delete", "using (owner_id = (select auth.uid()))"),
        ]:
            op.execute(f'drop policy if exists "{table}_{action}_own" on public.{table};')
            op.execute(
                f'create policy "{table}_{action}_own" on public.{table} '
                f'for {action} to authenticated {clause};'
            )

    # Habit logs must reference a habit owned by the same user.
    op.execute("""
        drop policy if exists "habit_log_insert_own" on public.habit_log;
        create policy "habit_log_insert_own" on public.habit_log
            for insert to authenticated
            with check (
                owner_id = (select auth.uid())
                and exists (
                    select 1 from public.habit h
                    where h.id = habit_id and h.owner_id = (select auth.uid())
                )
            );
    """)

    # Messages must belong to a conversation owned by the same user.
    op.execute("""
        drop policy if exists "ai_message_insert_own" on public.ai_message;
        create policy "ai_message_insert_own" on public.ai_message
            for insert to authenticated
            with check (
                owner_id = (select auth.uid())
                and exists (
                    select 1 from public.ai_conversation c
                    where c.id = conversation_id and c.owner_id = (select auth.uid())
                )
            );
    """)

    # --- RLS: public Health Library -----------------------------------------
    op.execute("alter table public.article enable row level security;")
    op.execute("""
        drop policy if exists "article_select_published" on public.article;
        create policy "article_select_published" on public.article
            for select to anon, authenticated using (is_published = true);
    """)

    # --- grants --------------------------------------------------------------
    op.execute("grant usage on schema public to anon, authenticated;")
    op.execute("grant select on public.article to anon, authenticated;")
    op.execute("""
        grant select, insert, update, delete on
            public.mood_entry, public.habit, public.habit_log,
            public.ai_conversation, public.ai_message
        to authenticated;
        grant select, insert, update on public.profiles to authenticated;
        grant usage, select on all sequences in schema public to authenticated;
    """)


def downgrade() -> None:
    op.execute("""
        drop policy if exists "article_select_published" on public.article;
        alter table public.article disable row level security;
    """)
    for table in OWNED_TABLES:
        for action in ("select", "insert", "update", "delete"):
            op.execute(f'drop policy if exists "{table}_{action}_own" on public.{table};')
        op.execute(f"alter table public.{table} disable row level security;")
        op.execute(f"drop index if exists ix_{table}_owner_id;")
        op.execute(f"alter table public.{table} drop column if exists owner_id;")
        op.execute(f"alter table public.{table} alter column user_id set not null;")
    op.execute("drop index if exists uq_mood_entry_owner_date;")
    op.execute("drop index if exists uq_habit_log_owner_habit_date;")
    op.execute("drop trigger if exists on_auth_user_created on auth.users;")
    op.execute("drop function if exists public.handle_new_user();")
    op.execute("drop table if exists public.profiles;")
