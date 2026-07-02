import { CONSOLES, type ConsoleKey } from '../consoles';
import { getLibrary, addGame, removeGame } from '../library';
import { escapeHtml, shade } from '../utils';
import { openPlayer } from './player';

let activeFilter: ConsoleKey | 'all' = 'all';
let notifyLibraryChanged: () => void = () => {};

export function initLibraryView(onLibraryChange: () => void): void {
  notifyLibraryChanged = onLibraryChange;
  renderShelf();
  renderGrid();
  wireAddModal();
}

function renderShelf(): void {
  const shelf = document.getElementById('console-shelf')!;
  shelf.innerHTML = '';

  const all = document.createElement('button');
  all.className = 'chip' + (activeFilter === 'all' ? ' active' : '');
  all.innerHTML = `<span class="dot" style="color:var(--text)"></span> Todos`;
  if (activeFilter === 'all') all.style.background = 'var(--text)';
  all.onclick = () => {
    activeFilter = 'all';
    renderShelf();
    renderGrid();
  };
  shelf.appendChild(all);

  (Object.entries(CONSOLES) as [ConsoleKey, (typeof CONSOLES)[ConsoleKey]][]).forEach(([key, c]) => {
    const chip = document.createElement('button');
    const on = activeFilter === key;
    chip.className = 'chip' + (on ? ' active' : '');
    chip.innerHTML = `<span class="dot" style="color:${c.color}"></span> ${c.label}`;
    if (on) chip.style.background = c.color;
    chip.onclick = () => {
      activeFilter = key;
      renderShelf();
      renderGrid();
    };
    shelf.appendChild(chip);
  });
}

function renderGrid(): void {
  const grid = document.getElementById('game-grid')!;
  const empty = document.getElementById('empty-state')!;
  const title = document.getElementById('lib-title')!;
  const library = getLibrary();
  const items = library.filter((g) => activeFilter === 'all' || g.consoleKey === activeFilter);

  title.textContent = activeFilter === 'all' ? 'Sua biblioteca' : CONSOLES[activeFilter].label;

  grid.innerHTML = '';
  if (library.length === 0) {
    empty.classList.remove('hidden');
    grid.classList.add('hidden');
    return;
  }
  empty.classList.add('hidden');
  grid.classList.remove('hidden');

  if (items.length === 0) {
    grid.innerHTML = `<div class="empty" style="grid-column:1/-1">
      <h3>Nada em ${CONSOLES[activeFilter as ConsoleKey].label}</h3>
      <p>Você ainda não adicionou jogos deste console.</p></div>`;
    return;
  }

  items.forEach((g) => {
    const c = CONSOLES[g.consoleKey];
    const card = document.createElement('div');
    card.className = 'card';
    card.innerHTML = `
      <div class="cover" style="background:linear-gradient(150deg, ${c.color}, ${shade(c.color, -40)})">
        <span class="console-badge">${c.label}</span>
        <h3>${escapeHtml(g.name)}</h3>
      </div>
      <div class="card-foot">
        <button class="play-btn">▶ Jogar</button>
        <button class="icon-btn del" title="Remover">🗑</button>
      </div>`;
    card.querySelector<HTMLButtonElement>('.play-btn')!.onclick = () => openPlayer(g);
    card.querySelector<HTMLButtonElement>('.del')!.onclick = () => {
      removeGame(g.id);
      renderGrid();
      notifyLibraryChanged();
    };
    grid.appendChild(card);
  });
}

function wireAddModal(): void {
  const addModal = document.getElementById('add-modal')!;
  const consoleSelect = document.getElementById('f-console') as HTMLSelectElement;
  const modal = document.querySelector<HTMLElement>('.modal')!;

  function openAdd(): void {
    consoleSelect.innerHTML = Object.entries(CONSOLES)
      .map(([k, c]) => `<option value="${k}">${c.label}</option>`)
      .join('');
    toggleBiosField();
    addModal.classList.add('open');
  }

  function closeAdd(): void {
    addModal.classList.remove('open');
    modal.scrollTop = 0;
  }

  function toggleBiosField(): void {
    const key = consoleSelect.value as ConsoleKey;
    (document.getElementById('bios-field') as HTMLElement).style.display = CONSOLES[key]?.bios ? 'block' : 'none';
  }

  ['add-btn', 'hero-add', 'empty-add'].forEach((id) => {
    document.getElementById(id)?.addEventListener('click', openAdd);
  });
  document.getElementById('close-modal')!.addEventListener('click', closeAdd);
  document.getElementById('cancel-add')!.addEventListener('click', closeAdd);
  addModal.addEventListener('click', (e) => {
    if (e.target === addModal) closeAdd();
  });
  consoleSelect.addEventListener('change', toggleBiosField);

  document.getElementById('save-game')!.addEventListener('click', () => {
    const nameInput = document.getElementById('f-name') as HTMLInputElement;
    const romInput = document.getElementById('f-rom') as HTMLInputElement;
    const biosInput = document.getElementById('f-bios') as HTMLInputElement;

    const name = nameInput.value.trim();
    const key = consoleSelect.value as ConsoleKey;
    const romFile = romInput.files?.[0];
    const biosFile = biosInput.files?.[0];

    if (!name) {
      alert('Dê um nome ao jogo.');
      return;
    }
    if (!romFile) {
      alert('Selecione o arquivo da ROM.');
      return;
    }
    if (CONSOLES[key].bios && !biosFile) {
      alert('Este console precisa do arquivo de BIOS.');
      return;
    }

    addGame({
      name,
      consoleKey: key,
      romUrl: URL.createObjectURL(romFile),
      biosUrl: biosFile ? URL.createObjectURL(biosFile) : null,
    });

    nameInput.value = '';
    romInput.value = '';
    biosInput.value = '';
    closeAdd();
    renderGrid();
    notifyLibraryChanged();
  });
}
