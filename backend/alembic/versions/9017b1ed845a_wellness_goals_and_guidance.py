"""wellness goals and guidance

Additive migration for the preventive-wellness features:
- wellness_goal: user-owned saved/dismissed/completed wellness suggestions
- RLS policies and grants (owner-only access)

Revision ID: 9017b1ed845a
Revises: 8f2691063977
"""
from typing import Sequence, Union

from alembic import op

revision: str = '9017b1ed845a'
down_revision: Union[str, Sequence[str], None] = '8f2691063977'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute("""
        create table if not exists public.wellness_goal (
            id bigserial primary key,
            owner_id uuid not null,
            code text not null,
            title text not null,
            detail text,
            status text not null default 'active',
            created_at timestamptz not null default now(),
            updated_at timestamptz not null default now(),
            constraint wellness_goal_status_check
                check (status in ('active', 'completed', 'dismissed'))
        );
        create index if not exists ix_wellness_goal_owner_id
            on public.wellness_goal (owner_id);
        create unique index if not exists uq_wellness_goal_owner_code
            on public.wellness_goal (owner_id, code);

        alter table public.wellness_goal enable row level security;

        drop policy if exists "wellness_goal_select_own" on public.wellness_goal;
        create policy "wellness_goal_select_own" on public.wellness_goal
            for select to authenticated using (owner_id = (select auth.uid()));
        drop policy if exists "wellness_goal_insert_own" on public.wellness_goal;
        create policy "wellness_goal_insert_own" on public.wellness_goal
            for insert to authenticated with check (owner_id = (select auth.uid()));
        drop policy if exists "wellness_goal_update_own" on public.wellness_goal;
        create policy "wellness_goal_update_own" on public.wellness_goal
            for update to authenticated
            using (owner_id = (select auth.uid()))
            with check (owner_id = (select auth.uid()));
        drop policy if exists "wellness_goal_delete_own" on public.wellness_goal;
        create policy "wellness_goal_delete_own" on public.wellness_goal
            for delete to authenticated using (owner_id = (select auth.uid()));

        grant select, insert, update, delete on public.wellness_goal to authenticated;
        grant usage, select on sequence public.wellness_goal_id_seq to authenticated;
    """)


def downgrade() -> None:
    op.execute("drop table if exists public.wellness_goal;")
