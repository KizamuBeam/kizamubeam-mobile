// KizamuBeam Mobile: the desktop app's editor, plugins and machine link (submodule kizamubeam/, imported as @kb/…)
// with a phone UI of its own (src/views). Start-up follows the desktop's src/app.ts without its windows and docks.
import './style.css';
import { Editor } from '@kb/editor';
import { initPlugins, PENDING } from '@kb/plugins/registry';
import { initTypographyDom } from '@kb/uiTypographyDom';
import { workerProcess } from '@kb/plugins/client';
import { setContextSource, setPluginSpawn, setResourceSource } from '@kb/plugins/generator';
import { editorContext } from '@kb/plugins/context';
import type { PluginManifest } from '@kb/plugins/manifest';
import { useCoreGenerators } from '@kb/plugins/core';
import { CORE_PACK_TEXT } from '@kb/plugins/corePack';
import { meshData } from '@kb/model3d/store';
import { imageResource } from '@kb/plugins/imageResource';
import { ensurePacks } from '@kb/packs';
import { buildShell } from './shell';

const canvas = document.createElement('canvas');
canvas.tabIndex = 0;
const spawn = (m: PluginManifest) => workerProcess(m.runtime, m.code, m.host ?? []);
setPluginSpawn(spawn);
useCoreGenerators(CORE_PACK_TEXT);
initTypographyDom();
const editor = new Editor(canvas);
setContextSource((what) => editorContext(editor, what));
initPlugins(spawn, () => {
  if (editor.paramProblems.some((x) => x.issues.some((i) => i.code === PENDING))) editor.applyParams();
});
setResourceSource((kind, id) => (kind === 'model3d' ? meshData(id) : kind === 'image' ? imageResource(id) : null));
void ensurePacks();
buildShell(editor, document.getElementById('app')!);
editor.setTool('select');
(window as unknown as { editor: Editor }).editor = editor;
