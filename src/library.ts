import type { ConsoleKey } from './consoles';
import { supabase } from './supabase';

export interface Game {
  id: string;
  name: string;
  consoleKey: ConsoleKey;
  romUrl: string;
  biosUrl: string | null;
}

export interface NewGame {
  name: string;
  consoleKey: ConsoleKey;
  romFile: File;
  biosFile: File | null;
}

interface GameRow {
  id: string;
  name: string;
  console_key: ConsoleKey;
  rom_path: string;
  bios_path: string | null;
}

const BUCKET = 'library';
const SIGNED_URL_TTL = 60 * 60; // 1 hora

let cache: Game[] | null = null;

async function requireUserId(): Promise<string> {
  const { data } = await supabase.auth.getUser();
  const userId = data.user?.id;
  if (!userId) throw new Error('Você precisa estar logado.');
  return userId;
}

async function signedUrl(path: string): Promise<string> {
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, SIGNED_URL_TTL);
  if (error) throw error;
  return data.signedUrl;
}

async function rowToGame(row: GameRow): Promise<Game> {
  return {
    id: row.id,
    name: row.name,
    consoleKey: row.console_key,
    romUrl: await signedUrl(row.rom_path),
    biosUrl: row.bios_path ? await signedUrl(row.bios_path) : null,
  };
}

export async function getLibrary(): Promise<Game[]> {
  if (cache) return cache;

  const { data, error } = await supabase
    .from('games')
    .select('id, name, console_key, rom_path, bios_path')
    .order('created_at', { ascending: true });
  if (error) throw error;

  cache = await Promise.all((data as GameRow[]).map(rowToGame));
  return cache;
}

export async function addGame(game: NewGame): Promise<Game> {
  const userId = await requireUserId();
  const gameId = crypto.randomUUID();

  const romPath = `${userId}/${gameId}/${game.romFile.name}`;
  const { error: romError } = await supabase.storage.from(BUCKET).upload(romPath, game.romFile);
  if (romError) throw romError;

  let biosPath: string | null = null;
  if (game.biosFile) {
    biosPath = `${userId}/${gameId}/${game.biosFile.name}`;
    const { error: biosError } = await supabase.storage.from(BUCKET).upload(biosPath, game.biosFile);
    if (biosError) throw biosError;
  }

  const row: GameRow = {
    id: gameId,
    name: game.name,
    console_key: game.consoleKey,
    rom_path: romPath,
    bios_path: biosPath,
  };
  const { error: insertError } = await supabase.from('games').insert({ ...row, user_id: userId });
  if (insertError) throw insertError;

  const entry = await rowToGame(row);
  cache = cache ? [...cache, entry] : [entry];
  return entry;
}

export async function removeGame(id: string): Promise<void> {
  const { data, error } = await supabase.from('games').select('rom_path, bios_path').eq('id', id).single();
  if (error) throw error;

  const paths = [data.rom_path, data.bios_path].filter((p): p is string => !!p);
  if (paths.length) {
    const { error: removeError } = await supabase.storage.from(BUCKET).remove(paths);
    if (removeError) throw removeError;
  }

  const { error: deleteError } = await supabase.from('games').delete().eq('id', id);
  if (deleteError) throw deleteError;

  cache = cache ? cache.filter((g) => g.id !== id) : null;
}

export async function findGame(id: string): Promise<Game | undefined> {
  const library = await getLibrary();
  return library.find((g) => g.id === id);
}
