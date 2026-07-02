-- Rode isso no SQL Editor do Supabase (seu projeto já tem a tabela `games`
-- do schema.sql original — este script só adiciona o suporte a jogos
-- vindos de pasta local, sem apagar nada existente).

alter table public.games
  add column if not exists source text not null default 'upload',
  add column if not exists local_rom_name text,
  add column if not exists local_bios_name text;

alter table public.games alter column rom_path drop not null;
