// Projects: new, open (.kzb and LightBurn files), import images and vectors. The open document is kept by the
// editor's autosave, as on the desktop.
import type { Editor } from '@kb/editor';
import { applyProjectText, importBytes } from '@kb/files';
import { confirmAsync } from '@kb/confirmDialog';
import { openTemplateLibrary } from '@kb/templateDialogs';
import { saveMobile } from '../save';
import { h, icon, ICON, pickFile, toast } from '../ui';
import type { View, ViewId } from '../shell';

const PROJECTS = '.kzb,.kzt,.lwk,.lbrn2,.lbrn,.json';
const IMPORTS = 'image/*,.svg,.dxf,.pdf,.ai';

export function buildProjects(ed: Editor, go: (id: ViewId) => void): View {
  const action = (label: string, ic: string, f: () => void, primary = false) =>
    h('button', { class: `action${primary ? ' primary' : ''}`, onclick: f }, icon(ic), label);
  const open = async () => {
    const f = await pickFile(PROJECTS);
    if (!f) return;
    try {
      await applyProjectText(ed, await f.text(), f.name);
      go('design');
    } catch (e) {
      toast(`Datei konnte nicht geöffnet werden: ${(e as Error).message}`, true);
    }
  };
  const importFile = async () => {
    const f = await pickFile(IMPORTS);
    if (!f) return;
    try {
      await importBytes(ed, f.name, new Uint8Array(await f.arrayBuffer()));
      go('design');
    } catch (e) {
      toast(String(e), true);
    }
  };
  const fresh = async () => {
    if (ed.doc.objs.length && !(await confirmAsync('Neues Projekt anlegen? Nicht gespeicherte Änderungen gehen verloren.'))) return;
    ed.newDocument();
    go('design');
  };
  const el = h('section', { class: 'view projects' },
    h('header', { class: 'top' }, h('h1', {}, 'Projekte')),
    h('div', { class: 'pad' },
      h('div', { class: 'actions3' },
        action('Neu', ICON.plus, () => void fresh(), true),
        action('Öffnen', ICON.open, () => void open()),
        action('Importieren', ICON.image, () => void importFile()),
      ),
      h('div', { class: 'two' },
        h('button', { class: 'btn wide', onclick: () => void saveMobile(ed) }, 'Speichern'),
        h('button', { class: 'btn wide', onclick: () => void saveMobile(ed, true) }, 'Speichern unter …'),
      ),
      h('button', { class: 'btn wide', onclick: () => (go('design'), void openTemplateLibrary(ed)) }, 'Vorlagen …'),
      h('p', { class: 'muted' }, 'Das aktuelle Projekt wird zusätzlich automatisch gesichert. „Speichern“ legt eine .kzb-Datei an, die auch KizamuBeam am Rechner öffnet; danach schreibt es ohne Rückfrage in dieselbe Datei. Zuletzt benutzte Projekte und „Vom Desktop empfangen“ folgen.'),
    ),
  );
  return { el };
}
