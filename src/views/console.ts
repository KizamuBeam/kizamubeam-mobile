// Console: every line from and to the machine, plus a field for own commands
import { machine } from '@kb/machine';
import { h } from '../ui';
import type { View } from '../shell';

const MAX_LINES = 400;

export function buildConsole(): View {
  const list = h('div', { class: 'console-lines', role: 'log', 'aria-live': 'off' });
  const input = h('input', { class: 'field', placeholder: 'Befehl, z. B. $$ oder ?', autocapitalize: 'off', autocomplete: 'off', spellcheck: false }) as HTMLInputElement;
  const send = () => {
    const line = input.value.trim();
    if (!line) return;
    input.value = '';
    void machine.send(line);
  };
  input.addEventListener('keydown', (e) => e.key === 'Enter' && send());
  machine.on((e) => {
    if (e.type !== 'line') return;
    list.append(h('div', { class: `cl ${e.dir}` }, e.line));
    while (list.childElementCount > MAX_LINES) list.firstElementChild!.remove();
    list.scrollTop = list.scrollHeight;
  });
  const el = h('section', { class: 'view console' },
    h('header', { class: 'top' }, h('h1', {}, 'Konsole')),
    list,
    h('div', { class: 'console-input' }, input, h('button', { class: 'btn primary', onclick: send }, 'Senden')),
  );
  return { el };
}
