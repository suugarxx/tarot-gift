-- รันใน Supabase > SQL Editor ครั้งเดียว
create table if not exists public.tarot_settings (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  username text,
  euler_key text,
  tiers jsonb,
  updated_at timestamptz default now()
);
alter table public.tarot_settings enable row level security;
drop policy if exists "own row select" on public.tarot_settings;
drop policy if exists "own row insert" on public.tarot_settings;
drop policy if exists "own row update" on public.tarot_settings;
create policy "own row select" on public.tarot_settings for select using (auth.uid() = user_id);
create policy "own row insert" on public.tarot_settings for insert with check (auth.uid() = user_id);
create policy "own row update" on public.tarot_settings for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
