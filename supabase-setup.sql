-- โครงฐานข้อมูลทั้งหมดของแอป (ใช้ตอนตั้งโปรเจกต์ใหม่เท่านั้น โปรเจกต์ปัจจุบันตั้งไว้แล้ว)
create table if not exists public.tarot_settings (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  username text, euler_key text, tiers jsonb,
  count_others boolean not null default false, pre_window integer not null default 0,
  updated_at timestamptz default now()
);
create table if not exists public.overlay_feed (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  token text not null unique default (replace(gen_random_uuid()::text,'-','') || replace(gen_random_uuid()::text,'-','')),
  config jsonb not null default '{}'::jsonb, state jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
do $$ declare t text; begin
  foreach t in array array['tarot_settings','overlay_feed'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update on public.%I to authenticated', t);
    execute format('create policy "own row select" on public.%I for select to authenticated using ((select auth.uid()) = user_id)', t);
    execute format('create policy "own row insert" on public.%I for insert to authenticated with check ((select auth.uid()) = user_id)', t);
    execute format('create policy "own row update" on public.%I for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
  end loop;
end $$;
-- overlay ใน OBS / LIVE Studio ล็อกอินไม่ได้ อ่านได้เฉพาะแถวที่รหัสลับตรงกัน
create or replace function public.overlay_get(p_token text) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('config', f.config, 'state', f.state, 'updated_at', f.updated_at) from public.overlay_feed f where f.token = p_token and length(p_token) >= 32
$$;
revoke all on function public.overlay_get(text) from public;
grant execute on function public.overlay_get(text) to anon, authenticated;
-- ห้องซิงก์ 2 จอ
create policy "room owner can receive" on realtime.messages for select to authenticated using (realtime.topic() = 'room:' || (select auth.uid())::text);
create policy "room owner can send" on realtime.messages for insert to authenticated with check (realtime.topic() = 'room:' || (select auth.uid())::text);
