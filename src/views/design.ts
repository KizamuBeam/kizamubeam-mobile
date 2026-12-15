// Design: the shared editor canvas with a few tools, layer chips and speed/power of the current layer
import type { Editor } from '@kb/editor';
import type { Tool } from '@kb/editor/shared';
import type { Obj } from '@kb/model';
import { PALETTE } from '@kb/model';
import { openLayerDialog } from '@kb/layerdialog';
import { buildTextPanel } from './textPanel';
import { saveMobile } from '../save';
import { h, icon, ICON, sheet } from '../ui';
import type { View, ViewId } from '../shell';

export function buildDesign(ed: Editor, go: (id: ViewId) => void): View {
  const stage = h('div', { class: 'stage' }, ed.canvas);
  const toolBtn = (tool: Tool, label: string, ic: string) =>
    h('button', { class: 'tool', 'data-tool': tool, onclick: () => ed.setTool(tool) }, icon(ic), label);
  const tools = [
    toolBtn('select', 'Auswahl', ICON.select),
    toolBtn('text', 'Text', ICON.text),
    toolBtn('rect', 'Rechteck', ICON.shape),
    toolBtn('ellipse', 'Ellipse', ICON.ellipse),
  ];
  const chips = h('div', { class: 'chips' });
  const speed = slider('Geschwindigkeit', 'mm/min', 100, 12000, 100);
  const power = slider('Leistung', '%', 0, 100, 1);
  const passes = h('span', { class: 'muted' });
  const text = buildTextPanel(ed);
  const allSettings = h('button', { class: 'btn small', onclick: () => openLayerDialog(ed, ed.currentLayer) }, 'Alle Einstellungen …');

  const layer = () => ed.layer(ed.currentLayer);
  const setLayer = (patch: { speed?: number; power?: number }) => {
    ed.snapshot('Layer ändern');
    Object.assign(layer(), patch);
    ed.emit('doc');
  };
  speed.input.oninput = () => (speed.out.textContent = `${speed.input.value} mm/min`);
  speed.input.onchange = () => setLayer({ speed: Number(speed.input.value) });
  power.input.oninput = () => (power.out.textContent = `${power.input.value} %`);
  power.input.onchange = () => setLayer({ power: Number(power.input.value) });

  const refresh = () => {
    tools.forEach((b) => b.classList.toggle('cur', b.dataset.tool === ed.tool));
    // Layers in use plus the current one; tap assigns the selection to that layer
    const ids = [...new Set([...ed.usedLayers(), ed.currentLayer])].filter((i) => i < 30).sort((a, b) => a - b);
    chips.replaceChildren(
      ...ids.map((i) =>
        h('button', {
          class: `chip${i === ed.currentLayer ? ' cur' : ''}`,
          onclick: () => (ed.sel.length ? ed.assignLayer(i) : ((ed.currentLayer = i), ed.emit('sel'))),
        }, h('span', { class: 'sw', style: `background:${PALETTE[i]}` }), ed.layer(i).name || `C${String(i).padStart(2, '0')}`),
      ),
      h('button', { class: 'chip add', onclick: () => pickLayer(ed) }, '+ Layer'),
    );
    const l = layer();
    speed.input.value = String(l.speed);
    speed.out.textContent = `${l.speed} mm/min`;
    power.input.value = String(l.power);
    power.out.textContent = `${l.power} %`;
    passes.textContent = `Modus: ${l.mode} · Durchgänge ${l.passes}`;
    // Text settings while texts are selected or the text tool is active
    const showText = ed.tool === 'text' || ed.selTexts().length > 0;
    text.el.hidden = !showText;
    if (showText) text.refresh();
  };
  ed.on((w) => (w === 'sel' || w === 'tool' || w === 'doc') && refresh());

  // Text input as a sheet: the phone keyboard pushes everything up, a floating box would be hidden
  ed.textEditor = (o: Obj, isNew: boolean) => {
    const ta = h('textarea', { class: 'field text-input', rows: 3 }) as HTMLTextAreaElement;
    ta.value = o.shape.kind === 'text' ? o.shape.text : '';
    let snapped = isNew;
    ta.oninput = () => {
      if (!snapped) ed.snapshot('Text bearbeiten'), (snapped = true);
      ed.setText(o, ta.value);
    };
    const close = sheet('Text', ta);
    const done = new MutationObserver(() => {
      if (ta.isConnected) return;
      done.disconnect();
      ed.removeIfEmptyText(o);
      ed.setTool('select');
    });
    done.observe(document.body, { childList: true });
    setTimeout(() => ta.focus(), 50);
    void close;
  };

  const el = h('section', { class: 'view design' },
    h('header', { class: 'top' },
      h('h1', {}, 'Gestalten'),
      h('div', { class: 'row' },
        h('button', { class: 'icbtn', 'aria-label': 'Speichern', onclick: () => void saveMobile(ed) }, icon(ICON.save, 20)),
        h('button', { class: 'icbtn', 'aria-label': 'Rückgängig', onclick: () => ed.doUndo() }, icon(ICON.undo, 20)),
        h('button', { class: 'icbtn', 'aria-label': 'Auswahl löschen', onclick: () => ed.deleteSel() }, icon(ICON.trash, 20)),
        h('button', { class: 'icbtn', 'aria-label': 'Ganze Arbeitsfläche zeigen', onclick: () => ed.zoomPage() }, icon(ICON.fit, 20)),
      ),
    ),
    stage,
    h('div', { class: 'toolbar', role: 'toolbar', 'aria-label': 'Werkzeuge' },
      ...tools,
      h('button', { class: 'tool', onclick: () => go('toolbox') }, icon(ICON.grid), 'Werkzeuge'),
    ),
    h('section', { class: 'layer-sheet', 'aria-label': 'Layer und Text' }, text.el, chips, speed.el, power.el, h('div', { class: 'srow' }, passes, allSettings)),
  );
  let first = true;
  return {
    el,
    show: () => {
      refresh();
      // The canvas had no size while hidden: fit the work area once it is visible
      requestAnimationFrame(() => first && ((first = false), ed.zoomPage()));
    },
  };
}

function slider(label: string, unit: string, min: number, max: number, step: number) {
  const input = h('input', { type: 'range', min, max, step, 'aria-label': `${label} (${unit})` }) as HTMLInputElement;
  const out = h('span', { class: 'val' });
  return { input, out, el: h('div', { class: 'm-slider' }, h('div', { class: 'srow' }, h('span', {}, label), out), input) };
}

function pickLayer(ed: Editor) {
  const close = sheet('Layer wählen',
    h('div', { class: 'palette' },
      ...PALETTE.slice(0, 30).map((c, i) =>
        h('button', {
          class: 'pal', style: `background:${c}`, 'aria-label': `Layer ${i}`,
          onclick: () => {
            if (ed.sel.length) ed.assignLayer(i);
            else (ed.currentLayer = i), ed.emit('sel');
            close();
          },
        }, String(i).padStart(2, '0')),
      ),
    ),
  );
}
