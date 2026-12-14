// Text settings for the selected texts (or for new ones): font, size, bold, italic, alignment.
// "More fonts" opens the desktop's font manager (Google Fonts, own fonts), which the phone shares.
import type { Editor } from '@kb/editor';
import type { TextShape } from '@kb/model';
import { systemFonts, onFontListChanged } from '@kb/fonts';
import { openFontManager } from '@kb/fontManager';
import { h } from '../ui';

const MORE = '\u0000more';

export function buildTextPanel(ed: Editor) {
  const font = h('select', { class: 'field', 'aria-label': 'Schrift' }) as HTMLSelectElement;
  const size = h('input', { class: 'field num', type: 'number', inputmode: 'decimal', min: 0.5, step: 0.5, 'aria-label': 'Schriftgröße (mm)' }) as HTMLInputElement;
  const toggle = (label: string, key: 'bold' | 'italic', text: string) =>
    h('button', { class: 'btn seg', 'aria-label': label, 'aria-pressed': 'false', onclick: () => apply({ [key]: !cur()[key] }) }, text);
  const bold = toggle('Fett', 'bold', 'F');
  const italic = toggle('Kursiv', 'italic', 'K');
  const aligns = (['left', 'center', 'right'] as const).map((a, i) =>
    h('button', { class: 'btn seg', 'aria-label': ['Links', 'Mitte', 'Rechts'][i], onclick: () => apply({ align: a }) }, ['⇤', '↔', '⇥'][i]),
  );
  let fonts: string[] = [];

  /** First selected text, else the defaults for new texts */
  const cur = (): Omit<TextShape, 'kind' | 'text'> => {
    const o = ed.selTexts()[0];
    return o && o.shape.kind === 'text' ? o.shape : ed.textDefaults;
  };
  const apply = (patch: Partial<TextShape>) => ed.updateTexts(patch);

  const fillFonts = () => {
    const f = cur().font;
    const list = fonts.includes(f) ? fonts : [f, ...fonts];
    font.replaceChildren(
      ...list.map((name) => h('option', { value: name }, name)),
      h('option', { value: MORE }, 'Weitere Schriften …'),
    );
    font.value = f;
  };
  const loadFonts = async () => {
    fonts = ((await systemFonts()) ?? []).slice().sort((a, b) => a.localeCompare(b));
    fillFonts();
  };
  font.onchange = () => {
    if (font.value === MORE) {
      font.value = cur().font;
      void openFontManager(ed);
    } else apply({ font: font.value });
  };
  size.onchange = () => {
    const v = Number(size.value.replace(',', '.'));
    if (v > 0) apply({ size: v });
  };
  onFontListChanged(() => void loadFonts());

  const el = h('div', { class: 'text-panel' },
    font,
    h('div', { class: 'trow' }, size, h('span', { class: 'muted' }, 'mm'), bold, italic, ...aligns),
  );
  const refresh = () => {
    const c = cur();
    if (document.activeElement !== size) size.value = String(c.size);
    bold.setAttribute('aria-pressed', String(c.bold));
    italic.setAttribute('aria-pressed', String(c.italic));
    aligns.forEach((b, i) => b.setAttribute('aria-pressed', String(['left', 'center', 'right'][i] === c.align)));
    fillFonts();
  };
  void loadFonts();
  return { el, refresh };
}
