// Small helpers shared by the views
import { h } from '@kb/dom';

export { h };

/** Inline stroke icon (fixed markup written here, never from files or plugins) */
export function icon(paths: string, size = 22): HTMLSpanElement {
  return h('span', {
    class: 'ic',
    'aria-hidden': 'true',
    svg: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`,
  });
}

export const ICON = {
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  pen: '<path d="M4 20l4-1 11-11-3-3L5 16z"/>',
  target: '<circle cx="12" cy="12" r="8"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>',
  lines: '<path d="M4 6h16M4 12h16M4 18h10"/>',
  up: '<path d="M6 15l6-6 6 6"/>',
  down: '<path d="M6 9l6 6 6-6"/>',
  left: '<path d="M15 6l-6 6 6 6"/>',
  right: '<path d="M9 6l6 6-6 6"/>',
  home: '<path d="M4 11l8-7 8 7"/><path d="M6 10v9h12v-9"/>',
  wifi: '<path d="M5 12.5a10 10 0 0 1 14 0"/><path d="M8.5 16a5 5 0 0 1 7 0"/><circle cx="12" cy="19.5" r="1"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  open: '<path d="M12 4v11M7 10l5 5 5-5"/><path d="M4 19h16"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 16l5-5 4 4 3-3 6 6"/>',
  select: '<path d="M5 3l14 8-6 2-2 6z"/>',
  text: '<path d="M5 6V4h14v2M12 4v16M9 20h6"/>',
  shape: '<rect x="3" y="3" width="10" height="10" rx="1.5"/><circle cx="15" cy="15" r="6"/>',
  ellipse: '<ellipse cx="12" cy="12" rx="8" ry="6"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  fit: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  save: '<path d="M5 4h11l3 3v13H5z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/>',
};

let toastTimer = 0;
/** Short message at the bottom of the screen */
export function toast(msg: string, error = false) {
  let el = document.getElementById('toast');
  if (!el) {
    el = h('div', { id: 'toast', role: 'status', 'aria-live': 'polite' });
    document.body.append(el);
  }
  el.textContent = msg;
  el.classList.toggle('error', error);
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => el!.classList.remove('show'), error ? 6000 : 3000);
}

/** Bottom sheet over the current view; returns a function that closes it */
export function sheet(title: string, ...content: (Node | { onClose: () => void })[]): () => void {
  const opts = content.find((c): c is { onClose: () => void } => !(c instanceof Node));
  const nodes = content.filter((c): c is Node => c instanceof Node);
  const close = () => {
    if (!backdrop.isConnected) return;
    backdrop.remove();
    opts?.onClose();
  };
  const backdrop = h(
    'div',
    { class: 'backdrop', onclick: (e: Event) => e.target === backdrop && close() },
    h('section', { class: 'sheet', role: 'dialog', 'aria-label': title },
      h('div', { class: 'grip' }),
      h('div', { class: 'sheet-head' }, h('h2', {}, title), h('button', { class: 'btn small', onclick: close }, 'Fertig')),
      ...nodes,
    ),
  );
  document.body.append(backdrop);
  return close;
}

/** Pick a file with the system picker (works in the Android WebView, where native paths are content URIs) */
export function pickFile(accept: string): Promise<File | null> {
  return new Promise((resolve) => {
    const input = h('input', { type: 'file', accept, hidden: true }) as HTMLInputElement;
    input.onchange = () => {
      resolve(input.files?.[0] ?? null);
      input.remove();
    };
    input.oncancel = () => (resolve(null), input.remove());
    document.body.append(input);
    input.click();
  });
}
