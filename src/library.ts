import type { ConsoleKey } from './consoles';

export interface Game {
  id: string;
  name: string;
  consoleKey: ConsoleKey;
  romUrl: string;
  biosUrl: string | null;
}

// Fase 0: coleção em memória (object URLs). Fase 1 troca isso por IndexedDB,
// mantendo os saves e a biblioteca entre recarregamentos.
let library: Game[] = [];

export function getLibrary(): Game[] {
  return library;
}

export function addGame(game: Omit<Game, 'id'>): Game {
  const entry: Game = { id: 'g' + Date.now(), ...game };
  library.push(entry);
  return entry;
}

export function removeGame(id: string): void {
  library = library.filter((g) => g.id !== id);
}

export function findGame(id: string): Game | undefined {
  return library.find((g) => g.id === id);
}
