// Four areas with a tab bar at the bottom: Projects, Design, Control (start), Console
import { installBackButton } from './back';
import type { Editor } from '@kb/editor';
import { h, icon, ICON } from './ui';
import { buildControl } from './views/control';
import { buildDesign } from './views/design';
import { buildProjects } from './views/projects';
import { buildConsole } from './views/console';
import { buildToolbox } from './views/toolbox';

export interface View {
  el: HTMLElement;
  /** Called each time the view becomes visible */
  show?: () => void;
}

export type ViewId = 'projects' | 'design' | 'control' | 'console' | 'toolbox';

export function buildShell(ed: Editor, root: HTMLElement) {
  let current: ViewId = 'control';
  const go = (id: ViewId) => {
    current = id;
    for (const [k, v] of Object.entries(views)) v.el.hidden = k !== id;
    // The toolbox belongs to Design: its tab stays lit
    const tab = id === 'toolbox' ? 'design' : id;
    for (const [k, b] of Object.entries(tabs)) b.setAttribute('aria-current', String(k === tab));
    views[id].show?.();
  };
  const views: Record<ViewId, View> = {
    projects: buildProjects(ed, go),
    design: buildDesign(ed, go),
    control: buildControl(ed),
    console: buildConsole(),
    toolbox: buildToolbox(ed, go),
  };
  const tab = (id: ViewId, label: string, ic: string) => h('button', { class: 'tab', onclick: () => go(id) }, icon(ic), label);
  const tabs: Partial<Record<ViewId, HTMLButtonElement>> = {
    projects: tab('projects', 'Projekte', ICON.folder),
    design: tab('design', 'Gestalten', ICON.pen),
    control: tab('control', 'Steuern', ICON.target),
    console: tab('console', 'Konsole', ICON.lines),
  };
  root.append(
    h('main', { class: 'views' }, ...Object.values(views).map((v) => v.el)),
    h('nav', { class: 'tabbar', 'aria-label': 'Hauptbereiche' }, ...Object.values(tabs)),
  );
  go('control');
  void installBackButton(() => current, go);
}
