import { openDB, type IDBPDatabase } from 'idb';

const DB_NAME = 'fliperama-local';
const STORE = 'handles';
const DIR_KEY = 'romsDir';

let dbPromise: Promise<IDBPDatabase> | null = null;

function getDb(): Promise<IDBPDatabase> {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, 1, {
      upgrade(db) {
        db.createObjectStore(STORE);
      },
    });
  }
  return dbPromise;
}

export function isSupported(): boolean {
  return 'showDirectoryPicker' in window;
}

export async function connectFolder(): Promise<FileSystemDirectoryHandle> {
  const handle = await window.showDirectoryPicker({ mode: 'read' });
  try {
    const db = await getDb();
    await db.put(STORE, handle, DIR_KEY);
  } catch {
    // segue valendo só para esta sessão mesmo se não conseguir persistir
    // (ex: navegador não suporta clonar o handle para o IndexedDB)
  }
  return handle;
}

export async function getConnectedFolder(): Promise<FileSystemDirectoryHandle | null> {
  const db = await getDb();
  const handle: FileSystemDirectoryHandle | undefined = await db.get(STORE, DIR_KEY);
  if (!handle) return null;
  return (await ensurePermission(handle)) ? handle : null;
}

async function ensurePermission(handle: FileSystemDirectoryHandle): Promise<boolean> {
  const opts = { mode: 'read' as const };
  if ((await handle.queryPermission(opts)) === 'granted') return true;
  if ((await handle.requestPermission(opts)) === 'granted') return true;
  return false;
}

export async function listFolderFiles(handle: FileSystemDirectoryHandle): Promise<string[]> {
  const names: string[] = [];
  for await (const [name, entry] of handle.entries()) {
    if (entry.kind === 'file') names.push(name);
  }
  return names.sort((a, b) => a.localeCompare(b));
}

export async function readFolderFile(handle: FileSystemDirectoryHandle, name: string): Promise<File> {
  const fileHandle = await handle.getFileHandle(name);
  return fileHandle.getFile();
}

const EXTENSION_CONSOLE_GUESS: Record<string, string> = {
  a26: 'atari2600',
  a78: 'atari7800',
  lnx: 'lynx',
  nes: 'nes',
  sfc: 'snes',
  smc: 'snes',
  n64: 'n64',
  z64: 'n64',
  gb: 'gb',
  gbc: 'gb',
  gba: 'gba',
  sms: 'segaMS',
  md: 'segaMD',
  gen: 'segaMD',
  gg: 'segaGG',
  pce: 'pce',
  cue: 'psx',
  chd: 'psx',
};

export function guessConsoleFromFileName(name: string): string | null {
  const ext = name.split('.').pop()?.toLowerCase();
  return (ext && EXTENSION_CONSOLE_GUESS[ext]) ?? null;
}
