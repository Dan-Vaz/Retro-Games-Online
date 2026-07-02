-- FLIPERAMA — schema da biblioteca de jogos por usuário.
-- Rode este script inteiro no Supabase Dashboard → SQL Editor.

create table if not exists public.games (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  console_key text not null,
  rom_path text not null,
  bios_path text,
  created_at timestamptz not null default now()
);

alter table public.games enable row level security;

create policy "Users can view their own games"
  on public.games for select
  using (auth.uid() = user_id);

create policy "Users can insert their own games"
  on public.games for insert
  with check (auth.uid() = user_id);

create policy "Users can delete their own games"
  on public.games for delete
  using (auth.uid() = user_id);

-- Bucket privado para os arquivos de ROM/BIOS. Cada usuário só enxerga a
-- própria pasta (primeiro segmento do caminho = seu user id).
insert into storage.buckets (id, name, public)
values ('library', 'library', false)
on conflict (id) do nothing;

create policy "Users can upload to their own folder"
  on storage.objects for insert
  with check (
    bucket_id = 'library'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Users can read their own files"
  on storage.objects for select
  using (
    bucket_id = 'library'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Users can delete their own files"
  on storage.objects for delete
  using (
    bucket_id = 'library'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
