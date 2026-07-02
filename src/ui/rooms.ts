import { CONSOLES } from '../consoles';
import { getLibrary, findGame } from '../library';
import { escapeHtml } from '../utils';
import { generateRoomCode } from '../rooms';
import { openPlayer } from './player';

export function initRoomsView(): void {
  void refreshRoomGameSelect();

  document.getElementById('create-room')!.addEventListener('click', async () => {
    const select = document.getElementById('room-game') as HTMLSelectElement;
    const game = await findGame(select.value);
    if (!game) {
      alert('Adicione um jogo à biblioteca primeiro.');
      return;
    }
    openPlayer(game, { room: true, roomCode: generateRoomCode(), netplayServer: readNetplayServer() });
  });

  document.getElementById('join-room')!.addEventListener('click', async () => {
    const codeInput = document.getElementById('join-code') as HTMLInputElement;
    const code = codeInput.value.trim().toUpperCase();
    if (!code) {
      alert('Cole o código da sala.');
      return;
    }
    const game = (await getLibrary())[0];
    if (!game) {
      alert('Sem jogos na biblioteca. Peça a ROM ao host ou adicione a sua.');
      return;
    }
    openPlayer(game, { room: true, roomCode: code, netplayServer: readNetplayServer() });
  });
}

function readNetplayServer(): string | undefined {
  const input = document.getElementById('netplay-server') as HTMLInputElement | null;
  const value = input?.value.trim();
  return value || undefined;
}

export async function refreshRoomGameSelect(): Promise<void> {
  const select = document.getElementById('room-game') as HTMLSelectElement | null;
  if (!select) return;
  const library = await getLibrary();
  if (library.length === 0) {
    select.innerHTML = '<option value="">Adicione um jogo primeiro</option>';
    return;
  }
  select.innerHTML = library
    .map((g) => `<option value="${g.id}">${escapeHtml(g.name)} — ${CONSOLES[g.consoleKey].label}</option>`)
    .join('');
}
