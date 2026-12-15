// Android back button/gesture. Without a handler, back leaves the app even while a dialog is open, and the
// desktop's dialogs (extensions, layers, generators …) have no other close control than their own buttons.
// Here back closes what is on top: an open dialog (honouring its "cancel" veto, e.g. while installing),
// then a bottom sheet, then returns from the toolbox to Design and from other views to Control; only on Control
// it leaves the app.
import type { ViewId } from './shell';

export function closeTopmost(): boolean {
  const dialogs = [...document.querySelectorAll<HTMLDialogElement>('dialog[open]')];
  const dlg = dialogs[dialogs.length - 1];
  if (dlg) {
    // Same as Escape: the dialog may refuse (busy) by preventing "cancel"
    if (dlg.dispatchEvent(new Event('cancel', { cancelable: true }))) dlg.close();
    return true;
  }
  const sheets = [...document.querySelectorAll<HTMLElement>('.backdrop .sheet-head button')];
  const done = sheets[sheets.length - 1];
  if (done) {
    done.click();
    return true;
  }
  return false;
}

export async function installBackButton(current: () => ViewId, go: (id: ViewId) => void) {
  if (!('__TAURI_INTERNALS__' in window)) return;
  try {
    const { onBackButtonPress, exit } = await import('@tauri-apps/api/app');
    await onBackButtonPress(() => {
      if (closeTopmost()) return;
      const view = current();
      if (view === 'toolbox') return go('design');
      if (view !== 'control') return go('control');
      void exit(0);
    });
  } catch {
    // Older Android shell without the back-button event: the system default stays
  }
}
