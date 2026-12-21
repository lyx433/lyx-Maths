-- 数学通关 · Supabase 云同步初始化脚本
-- 用法：在 Supabase 控制台左侧进入 SQL Editor，新建查询，粘贴本文件全部内容并 Run。
-- 然后在 Authentication → Providers → Email 中关闭 “Confirm email”（关闭邮箱验证）。

-- 1. 错题表（每道错题一行，题干/讲解等放在 record JSONB 中，图片存 Storage）
create table if not exists public.wrong_questions (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  record jsonb not null default '{}'::jsonb,
  image_paths jsonb not null default '[]'::jsonb,
  updated_at bigint not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists wrong_questions_user_idx on public.wrong_questions(user_id);

alter table public.wrong_questions enable row level security;

drop policy if exists "wrong_questions_select_own" on public.wrong_questions;
create policy "wrong_questions_select_own" on public.wrong_questions
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "wrong_questions_insert_own" on public.wrong_questions;
create policy "wrong_questions_insert_own" on public.wrong_questions
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "wrong_questions_update_own" on public.wrong_questions;
create policy "wrong_questions_update_own" on public.wrong_questions
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "wrong_questions_delete_own" on public.wrong_questions;
create policy "wrong_questions_delete_own" on public.wrong_questions
  for delete to authenticated using (auth.uid() = user_id);

-- 2. 用户状态表（学习进度 + 删除记录）
create table if not exists public.user_state (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at bigint not null default 0
);

alter table public.user_state enable row level security;

drop policy if exists "user_state_select_own" on public.user_state;
create policy "user_state_select_own" on public.user_state
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "user_state_insert_own" on public.user_state;
create policy "user_state_insert_own" on public.user_state
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "user_state_update_own" on public.user_state;
create policy "user_state_update_own" on public.user_state
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "user_state_delete_own" on public.user_state;
create policy "user_state_delete_own" on public.user_state
  for delete to authenticated using (auth.uid() = user_id);

-- 3. 错题图片存储桶（私有，仅本人可读写自己文件夹下的图片）
insert into storage.buckets (id, name, public)
values ('wrong-images', 'wrong-images', false)
on conflict (id) do nothing;

drop policy if exists "wrong_images_select_own" on storage.objects;
create policy "wrong_images_select_own" on storage.objects
  for select to authenticated
  using (bucket_id = 'wrong-images' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "wrong_images_insert_own" on storage.objects;
create policy "wrong_images_insert_own" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'wrong-images' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "wrong_images_update_own" on storage.objects;
create policy "wrong_images_update_own" on storage.objects
  for update to authenticated
  using (bucket_id = 'wrong-images' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'wrong-images' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "wrong_images_delete_own" on storage.objects;
create policy "wrong_images_delete_own" on storage.objects
  for delete to authenticated
  using (bucket_id = 'wrong-images' and (storage.foldername(name))[1] = auth.uid()::text);
