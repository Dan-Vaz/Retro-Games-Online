import { CONSOLES, type ConsoleKey } from './consoles';

export interface PlayableGame {
  name: string;
  consoleKey: ConsoleKey;
  romUrl: string;
  biosUrl: string | null;
}

declare global {
  interface Window {
    EJS_player?: string;
    EJS_core?: string;
    EJS_pathtodata?: string; // atenção: o EmulatorJS usa esse nome todo minúsculo
    EJS_gameUrl?: string;
    EJS_gameName?: string;
    EJS_startOnLoaded?: boolean;
    EJS_color?: string;
    EJS_backgroundColor?: string;
    EJS_biosUrl?: string;
    EJS_netplay?: boolean;
    EJS_netplayServer?: string;
    EJS_emulator?: { callEvent: (name: string) => void };
  }
}

export interface LaunchOptions {
  room?: boolean;
  roomCode?: string;
  netplayServer?: string;
}

const STABLE_CDN = 'https://cdn.emulatorjs.org/stable/data/';
const NIGHTLY_CDN = 'https://cdn.emulatorjs.org/nightly/data/'; // netplay só existe na nightly

export function teardownEmulator(): void {
  try {
    window.EJS_emulator?.callEvent('exit');
  } catch {
    // emulador pode já não existir; seguir com a limpeza
  }
  document.getElementById('ejs-loader')?.remove();
  const gameEl = document.getElementById('game');
  if (gameEl) gameEl.innerHTML = '';

  const win = window as unknown as Record<string, unknown>;
  Object.keys(win)
    .filter((k) => k.startsWith('EJS_'))
    .forEach((k) => {
      // algumas globais criadas pelo emulador (ex: EJS_Runtime) são
      // não-configuráveis e não podem ser deletadas — cai pro undefined.
      try {
        delete win[k];
      } catch {
        win[k] = undefined;
      }
    });
}

export function launchGame(game: PlayableGame, opts: LaunchOptions = {}): void {
  const consoleInfo = CONSOLES[game.consoleKey];
  teardownEmulator();

  const netplay = !!opts.room;

  document.getElementById('player-title')!.textContent = game.name;
  document.getElementById('player-meta')!.textContent =
    consoleInfo.label + (netplay ? ` • sala ${opts.roomCode}` : '');

  const tag = document.getElementById('room-tag')!;
  tag.classList.toggle('show', netplay);
  if (netplay) document.getElementById('room-tag-code')!.textContent = opts.roomCode ?? '';

  window.EJS_player = '#game';
  window.EJS_core = consoleInfo.core;
  window.EJS_pathtodata = netplay ? NIGHTLY_CDN : STABLE_CDN;
  window.EJS_gameUrl = game.romUrl;
  window.EJS_gameName = game.name;
  window.EJS_startOnLoaded = true;
  window.EJS_color = '#FF3E7F';
  window.EJS_backgroundColor = '#000000';
  if (game.biosUrl) window.EJS_biosUrl = game.biosUrl;
  if (netplay) {
    window.EJS_netplay = true;
    if (opts.netplayServer) window.EJS_netplayServer = opts.netplayServer;
  }

  document.getElementById('player-note')!.innerHTML = netplay
    ? `Sala aberta. Compartilhe o código <code>${opts.roomCode}</code>. O co-op online exige um servidor de netplay configurado na aba Salas.`
    : `No celular, o controle na tela aparece automaticamente. Toque em <code>⚙</code> dentro do emulador para saves, cheats e mapear o teclado/gamepad.`;

  const script = document.createElement('script');
  script.src = window.EJS_pathtodata + 'loader.js';
  script.id = 'ejs-loader';
  script.onerror = () => {
    document.getElementById('game')!.innerHTML = `
      <div style="color:#8B86B8;text-align:center;padding:40px;max-width:420px;font-size:14px;line-height:1.6">
      Não foi possível carregar o emulador da CDN aqui.<br><br>
      Isso costuma acontecer em previews com sandbox. <b style="color:#EDE9FF">Baixe este arquivo HTML e abra hospedado por você</b> (no seu PC ou servidor) que o emulador roda normalmente.</div>`;
  };
  document.body.appendChild(script);
}
