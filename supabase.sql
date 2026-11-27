-- Widit 방명록 테이블 (Supabase SQL Editor에 붙여넣고 Run)
create table if not exists public.guestbook (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  message text not null check (char_length(message) between 1 and 80),
  name text check (char_length(name) <= 12),
  type text check (char_length(type) <= 40),
  device text check (char_length(device) <= 20),
  hidden boolean not null default false
);
alter table public.guestbook enable row level security;
-- 누구나 쓰기만 가능 (수정·삭제 불가)
create policy "guestbook insert" on public.guestbook for insert to anon with check (hidden = false);
-- 숨김 처리하지 않은 글만 읽기 가능 (부적절한 글은 대시보드에서 hidden=true로)
create policy "guestbook read" on public.guestbook for select to anon using (hidden = false);
