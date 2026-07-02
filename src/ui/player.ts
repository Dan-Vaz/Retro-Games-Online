import { launchGame, teardownEmulator, type LaunchOptions } from '../player';
import { resolveGameMedia, type Game } from '../library';

let playerView: HTMLElement;

export function initPlayerView(): void {
  playerView = document.getElementById('player-view')!;

  document.getElementById('exit-player')!.addEventListener('click', closePlayer);
  document.getElementById('fs-btn')!.addEventListener('click', () => {
    const el = document.getElementById('game-wrap')!;
    if (!document.fullscreenElement) el.requestFullscreen?.();
    else document.exitFullscreen?.();
  });
}

export async function openPlayer(game: Game, opts: LaunchOptions = {}): Promise<void> {
  let media;
  try {
    media = await resolveGameMedia(game);
  } catch (err) {
    alert(err instanceof Error ? err.message : 'Não foi possível abrir o jogo.');
    return;
  }
  launchGame({ name: game.name, consoleKey: game.consoleKey, romUrl: media.romUrl, biosUrl: media.biosUrl }, opts);
  playerView.classList.add('open');
}

function closePlayer(): void {
  playerView.classList.remove('open');
  teardownEmulator();
}
