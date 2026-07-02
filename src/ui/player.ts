import { launchGame, teardownEmulator, type LaunchOptions } from '../player';
import type { Game } from '../library';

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

export function openPlayer(game: Game, opts: LaunchOptions = {}): void {
  launchGame(game, opts);
  playerView.classList.add('open');
}

function closePlayer(): void {
  playerView.classList.remove('open');
  teardownEmulator();
}
