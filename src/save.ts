// Saving the project as a .kzb file. The desktop's saveProject (files.ts) does the work; on Android its
// "save as" dialog is the system picker (src-tauri/src/files.rs), which returns a content URI instead of a path.
// The name is asked here first, because a content URI often does not contain the file name.
import type { Editor } from '@kb/editor';
import { saveProject } from '@kb/files';
import { h, sheet, toast } from './ui';

/** File name from a content URI, when the provider puts it there (…/document/primary%3ADownload%2FBox.kzb) */
function nameFromUri(uri: string): string | null {
  let last = uri.split('/').pop() ?? '';
  try {
    last = decodeURIComponent(last);
  } catch {
    return null;
  }
  const m = /([^/:]+)\.kzb$/i.exec(last);
  return m ? m[1] : null;
}

function askName(current: string): Promise<string | null> {
  return new Promise((resolve) => {
    let result: string | null = null;
    const input = h('input', { class: 'field', value: current, autocapitalize: 'sentences', enterkeyhint: 'done' }) as HTMLInputElement;
    const ok = () => {
      const v = input.value.trim().replace(/\.kzb$/i, '').replace(/[\\/:*?"<>|]/g, '-');
      if (!v) return toast('Bitte einen Namen eingeben.', true);
      result = v;
      close();
    };
    input.addEventListener('keydown', (e) => e.key === 'Enter' && ok());
    const close = sheet('Projekt speichern',
      h('div', { class: 'form' },
        h('label', { class: 'frow' }, h('span', {}, 'Name'), input),
        h('p', { class: 'note' }, 'Danach fragt Android, in welchem Ordner die Datei liegen soll (z. B. Downloads oder Google Drive).'),
        h('button', { class: 'btn big primary', onclick: ok }, 'Weiter …'),
      ),
      { onClose: () => resolve(result) },
    );
    setTimeout(() => (input.focus(), input.select()), 50);
  });
}

/**
 * Save the open project. Without a file yet (or with saveAs) it asks for a name and a place; afterwards
 * "Speichern" writes to the same file again without asking. true when saved.
 */
export async function saveMobile(ed: Editor, saveAs = false): Promise<boolean> {
  const tab = ed.tab;
  if (saveAs || !tab.path) {
    const name = await askName(tab.name ?? 'Projekt');
    if (!name) return false;
    tab.name = name;
  }
  const chosen = tab.name;
  let ok: boolean;
  try {
    ok = await saveProject(ed, saveAs);
  } catch (e) {
    toast(`Speichern fehlgeschlagen: ${(e as Error).message ?? e}`, true);
    return false;
  }
  if (!ok) return false;
  if (tab.path?.startsWith('content:')) tab.name = nameFromUri(tab.path) ?? chosen;
  ed.onTabsChange?.();
  toast(`Gespeichert: ${tab.name}`);
  return true;
}
