// Toolbox: generators and plugins of the core pack and installed extensions. A tap opens the desktop's generator
// dialog (shared code, parameters and checks are the same); its result lands on the Design canvas.
import type { Editor } from '@kb/editor';
import { onToolsChanged, pluginGenerators } from '@kb/plugins/registry';
import { coreGenerators } from '@kb/plugins/core';
import { openGenerator } from '@kb/generators/run';
import { openPacksDialog } from '@kb/packsDialog';
import { ensurePacks, onPacksChanged } from '@kb/packs';
import { h, icon, ICON } from '../ui';
import type { View, ViewId } from '../shell';

export function buildToolbox(ed: Editor, go: (id: ViewId) => void): View {
  const search = h('input', { class: 'field', type: 'search', placeholder: 'Suchen' }) as HTMLInputElement;
  const grid = h('div', { class: 'tiles' });
  const render = () => {
    const q = search.value.trim().toLowerCase();
    // Generators that come with the app, then those of installed extensions
    const gens = [...coreGenerators(), ...pluginGenerators()]
      .filter((g) => !q || `${g.name} ${g.keys ?? ''} ${g.desc ?? ''}`.toLowerCase().includes(q))
      .sort((a, b) => a.name.localeCompare(b.name));
    grid.replaceChildren(
      ...gens.map((g) =>
        h('button', {
          class: 'tile',
          title: g.desc,
          onclick: () => {
            go('design');
            openGenerator(ed, g);
          },
        }, h('span', { class: 'tile-ic', icon: g.icon }), h('span', {}, g.name)),
      ),
    );
    if (!gens.length) grid.append(h('p', { class: 'muted' }, q ? 'Nichts gefunden.' : 'Plugins werden geladen …'));
  };
  search.oninput = render;
  onToolsChanged(render);
  onPacksChanged(render);
  void ensurePacks().then(render);
  const el = h('section', { class: 'view toolbox' },
    h('header', { class: 'top' },
      h('div', { class: 'row' },
        h('button', { class: 'icbtn', 'aria-label': 'Zurück zu Gestalten', onclick: () => go('design') }, icon(ICON.left, 20)),
        h('h1', {}, 'Werkzeugkasten'),
      ),
    ),
    h('div', { class: 'pad' },
      search,
      grid,
      h('button', { class: 'btn wide', onclick: () => void openPacksDialog(ed.doc) }, 'Erweiterungen installieren …'),
    ),
  );
  return { el, show: render };
}
