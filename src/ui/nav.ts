type ViewName = 'library' | 'rooms';

export function initNav(onShowRooms: () => void): void {
  const views: Record<ViewName, HTMLElement> = {
    library: document.getElementById('library-view')!,
    rooms: document.getElementById('rooms-view')!,
  };

  function showView(name: ViewName): void {
    (Object.entries(views) as [ViewName, HTMLElement][]).forEach(([k, el]) =>
      el.classList.toggle('hidden', k !== name),
    );
    document
      .querySelectorAll<HTMLButtonElement>('.nav button[data-view]')
      .forEach((b) => b.classList.toggle('active', b.dataset.view === name));
    if (name === 'rooms') onShowRooms();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  document.querySelectorAll<HTMLButtonElement>('[data-view]').forEach((b) =>
    b.addEventListener('click', () => showView(b.dataset.view as ViewName)),
  );
}
