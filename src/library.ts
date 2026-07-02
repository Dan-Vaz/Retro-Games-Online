import type { ConsoleKey } from './consoles';
import { supabase } from './supabase';
import { getConnectedFolder, readFolderFile } from './localFiles';

export type GameSource = 'upload' | 'local';

export interface Game {
  id: string;
  name: string;
  consoleKey: ConsoleKey;
  source: GameSource;
  romPath: string | null;
  biosPath: string | null;
  localRomName: string | null;
  localBiosName: string | null;
}

export type NewGame =
  | { source: 'upload'; name: string; consoleKey: ConsoleKey; romFile: File; biosFile: File | null }
  | { source: 'local'; name: string; consoleKey: ConsoleKey; localRomName: string; localBiosName: string | null };

export interface GameMedia {
  romUrl: string;
  biosUrl: string | null;
}

interface GameRow {
  id: string;
  name: string;
  console_key: ConsoleKey;
  source: GameSource;
  rom_path: string | null;
  bios_path: string | null;
  local_rom_name: string | null;
  local_bios_name: string | null;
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

function rowToGame(row: GameRow): Game {
  return {
    id: row.id,
    name: row.name,
    consoleKey: row.console_key,
    source: row.source,
    romPath: row.rom_path,
    biosPath: row.bios_path,
    localRomName: row.local_rom_name,
    localBiosName: row.local_bios_name,
  };
}

export async function getLibrary(): Promise<Game[]> {
  if (cache) return cache;

  const { data, error } = await supabase
    .from('games')
    .select('id, name, console_key, source, rom_path, bios_path, local_rom_name, local_bios_name')
    .order('created_at', { ascending: true });
  if (error) throw error;

  cache = (data as GameRow[]).map(rowToGame);
  return cache;
}

export async function resolveGameMedia(game: Game): Promise<GameMedia> {
  if (game.source === 'upload') {
    return {
      romUrl: await signedUrl(game.romPath!),
      biosUrl: game.biosPath ? await signedUrl(game.biosPath) : null,
    };
  }

  const folder = await getConnectedFolder();
  if (!folder) throw new Error('Conecte a pasta local de ROMs antes de jogar (aba Biblioteca → Conectar pasta).');

  const romFile = await readFolderFile(folder, game.localRomName!);
  const biosFile = game.localBiosName ? await readFolderFile(folder, game.localBiosName) : null;
  return {
    romUrl: URL.createObjectURL(romFile),
    biosUrl: biosFile ? URL.createObjectURL(biosFile) : null,
  };
}

export async function addGame(game: NewGame): Promise<Game> {
  const userId = await requireUserId();
  const gameId = crypto.randomUUID();

  let row: GameRow;

  if (game.source === 'upload') {
    const romPath = `${userId}/${gameId}/${game.romFile.name}`;
    const { error: romError } = await supabase.storage.from(BUCKET).upload(romPath, game.romFile);
    if (romError) throw romError;

    let biosPath: string | null = null;
    if (game.biosFile) {
      biosPath = `${userId}/${gameId}/${game.biosFile.name}`;
      const { error: biosError } = await supabase.storage.from(BUCKET).upload(biosPath, game.biosFile);
      if (biosError) throw biosError;
    }

    row = {
      id: gameId,
      name: game.name,
      console_key: game.consoleKey,
      source: 'upload',
      rom_path: romPath,
      bios_path: biosPath,
      local_rom_name: null,
      local_bios_name: null,
    };
  } else {
    row = {
      id: gameId,
      name: game.name,
      console_key: game.consoleKey,
      source: 'local',
      rom_path: null,
      bios_path: null,
      local_rom_name: game.localRomName,
      local_bios_name: game.localBiosName,
    };
  }

  const { error: insertError } = await supabase.from('games').insert({ ...row, user_id: userId });
  if (insertError) throw insertError;

  const entry = rowToGame(row);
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
