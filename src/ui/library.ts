import { CONSOLES, type ConsoleKey } from '../consoles';
import { getLibrary, addGame, removeGame, type GameSource } from '../library';
import { escapeHtml, shade } from '../utils';
import { openPlayer } from './player';
import { connectFolder, getConnectedFolder, guessConsoleFromFileName, isSupported, listFolderFiles } from '../localFiles';

let activeFilter: ConsoleKey | 'all' = 'all';
let notifyLibraryChanged: () => void = () => {};

export function initLibraryView(onLibraryChange: () => void): void {
  notifyLibraryChanged = onLibraryChange;
  renderShelf();
  void renderGrid();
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
    void renderGrid();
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
      void renderGrid();
    };
    shelf.appendChild(chip);
  });
}

async function renderGrid(): Promise<void> {
  const grid = document.getElementById('game-grid')!;
  const empty = document.getElementById('empty-state')!;
  const title = document.getElementById('lib-title')!;
  const library = await getLibrary();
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
        <span class="console-badge">${c.label}${g.source === 'local' ? ' • local' : ''}</span>
        <h3>${escapeHtml(g.name)}</h3>
      </div>
      <div class="card-foot">
        <button class="play-btn">▶ Jogar</button>
        <button class="icon-btn del" title="Remover">🗑</button>
      </div>`;
    card.querySelector<HTMLButtonElement>('.play-btn')!.onclick = () => void openPlayer(g);
    card.querySelector<HTMLButtonElement>('.del')!.onclick = async () => {
      try {
        await removeGame(g.id);
        await renderGrid();
        notifyLibraryChanged();
      } catch (err) {
        alert(err instanceof Error ? err.message : 'Não foi possível remover o jogo.');
      }
    };
    grid.appendChild(card);
  });
}

function wireAddModal(): void {
  const addModal = document.getElementById('add-modal')!;
  const consoleSelect = document.getElementById('f-console') as HTMLSelectElement;
  const modal = document.querySelector<HTMLElement>('.modal')!;
  const saveBtn = document.getElementById('save-game') as HTMLButtonElement;
  const nameInput = document.getElementById('f-name') as HTMLInputElement;

  const sourceUploadFields = document.getElementById('source-upload-fields')!;
  const sourceLocalFields = document.getElementById('source-local-fields')!;
  const unsupportedNotice = document.getElementById('local-unsupported')!;
  const connectField = document.getElementById('local-connect-field')!;
  const pickerFields = document.getElementById('local-picker-fields')!;
  const connectBtn = document.getElementById('connect-folder-btn') as HTMLButtonElement;
  const changeBtn = document.getElementById('change-folder-btn') as HTMLButtonElement;
  const folderNameEl = document.getElementById('connected-folder-name')!;
  const romLocalSelect = document.getElementById('f-rom-local') as HTMLSelectElement;
  const biosLocalSelect = document.getElementById('f-bios-local') as HTMLSelectElement;
  const biosLocalField = document.getElementById('bios-field-local') as HTMLElement;
  const romInput = document.getElementById('f-rom') as HTMLInputElement;
  const biosInput = document.getElementById('f-bios') as HTMLInputElement;

  let activeSource: GameSource = 'upload';
  let folderHandle: FileSystemDirectoryHandle | null = null;

  function openAdd(): void {
    consoleSelect.innerHTML = Object.entries(CONSOLES)
      .map(([k, c]) => `<option value="${k}">${c.label}</option>`)
      .join('');
    setSource('upload');
    toggleBiosField();
    addModal.classList.add('open');
  }

  function closeAdd(): void {
    addModal.classList.remove('open');
    modal.scrollTop = 0;
  }

  function toggleBiosField(): void {
    const key = consoleSelect.value as ConsoleKey;
    const needsBios = !!CONSOLES[key]?.bios;
    (document.getElementById('bios-field') as HTMLElement).style.display = needsBios ? 'block' : 'none';
    biosLocalField.style.display = needsBios ? 'block' : 'none';
  }

  function setSource(source: GameSource): void {
    activeSource = source;
    document.querySelectorAll<HTMLButtonElement>('#source-tabs .auth-tab').forEach((tab) => {
      tab.classList.toggle('active', tab.dataset.source === source);
    });
    sourceUploadFields.classList.toggle('hidden', source !== 'upload');
    sourceLocalFields.classList.toggle('hidden', source !== 'local');
    if (source === 'local') void refreshFolderState();
  }

  async function refreshFolderState(): Promise<void> {
    if (!isSupported()) {
      unsupportedNotice.classList.remove('hidden');
      connectField.classList.add('hidden');
      pickerFields.classList.add('hidden');
      return;
    }
    unsupportedNotice.classList.add('hidden');

    const handle = await getConnectedFolder();
    if (!handle) {
      connectField.classList.remove('hidden');
      pickerFields.classList.add('hidden');
      return;
    }
    await applyFolder(handle);
  }

  async function applyFolder(handle: FileSystemDirectoryHandle): Promise<void> {
    folderHandle = handle;
    connectField.classList.add('hidden');
    pickerFields.classList.remove('hidden');
    folderNameEl.textContent = handle.name;

    const files = await listFolderFiles(handle);
    const options = files.map((f) => `<option value="${escapeHtml(f)}">${escapeHtml(f)}</option>`).join('');
    romLocalSelect.innerHTML = options;
    biosLocalSelect.innerHTML = `<option value="">Nenhum</option>${options}`;

    if (files.length) {
      const guess = guessConsoleFromFileName(files[0]);
      if (guess && CONSOLES[guess as ConsoleKey]) {
        consoleSelect.value = guess;
        toggleBiosField();
      }
    }
  }

  document.querySelectorAll<HTMLButtonElement>('#source-tabs .auth-tab').forEach((tab) => {
    tab.addEventListener('click', () => setSource(tab.dataset.source as GameSource));
  });

  async function pickFolder(): Promise<void> {
    try {
      const handle = await connectFolder();
      await applyFolder(handle);
    } catch (err) {
      if (err instanceof Error && err.name !== 'AbortError') alert(err.message);
    }
  }
  connectBtn.addEventListener('click', pickFolder);
  changeBtn.addEventListener('click', pickFolder);

  romLocalSelect.addEventListener('change', () => {
    const guess = guessConsoleFromFileName(romLocalSelect.value);
    if (guess && CONSOLES[guess as ConsoleKey]) {
      consoleSelect.value = guess;
      toggleBiosField();
    }
  });

  ['add-btn', 'hero-add', 'empty-add'].forEach((id) => {
    document.getElementById(id)?.addEventListener('click', openAdd);
  });
  document.getElementById('close-modal')!.addEventListener('click', closeAdd);
  document.getElementById('cancel-add')!.addEventListener('click', closeAdd);
  addModal.addEventListener('click', (e) => {
    if (e.target === addModal) closeAdd();
  });
  consoleSelect.addEventListener('change', toggleBiosField);

  saveBtn.addEventListener('click', async () => {
    const name = nameInput.value.trim();
    const key = consoleSelect.value as ConsoleKey;

    if (!name) {
      alert('Dê um nome ao jogo.');
      return;
    }

    try {
      if (activeSource === 'upload') {
        const romFile = romInput.files?.[0];
        const biosFile = biosInput.files?.[0];
        if (!romFile) {
          alert('Selecione o arquivo da ROM.');
          return;
        }
        if (CONSOLES[key].bios && !biosFile) {
          alert('Este console precisa do arquivo de BIOS.');
          return;
        }

        saveBtn.disabled = true;
        saveBtn.textContent = 'Enviando...';
        await addGame({ source: 'upload', name, consoleKey: key, romFile, biosFile: biosFile ?? null });
        romInput.value = '';
        biosInput.value = '';
      } else {
        if (!folderHandle) {
          alert('Conecte uma pasta local primeiro.');
          return;
        }
        const localRomName = romLocalSelect.value;
        const localBiosName = biosLocalSelect.value || null;
        if (!localRomName) {
          alert('Selecione o arquivo da ROM na pasta.');
          return;
        }
        if (CONSOLES[key].bios && !localBiosName) {
          alert('Este console precisa do arquivo de BIOS.');
          return;
        }

        saveBtn.disabled = true;
        saveBtn.textContent = 'Adicionando...';
        await addGame({ source: 'local', name, consoleKey: key, localRomName, localBiosName });
      }

      nameInput.value = '';
      closeAdd();
      await renderGrid();
      notifyLibraryChanged();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Não foi possível adicionar o jogo.');
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = 'Adicionar à biblioteca';
    }
  });
}
