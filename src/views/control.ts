// Control (start view): connect, jog, frame, start, pause and stop. Jobs are computed and sent by the desktop's
// own code (laser.ts), so G-code is the same as on the computer.
import type { Editor } from '@kb/editor';
import { machine } from '@kb/machine';
import { device, frameJob, patchDevice, startJob } from '@kb/laser';
import { FIRMWARES, jogLines, type Device, type Firmware } from '@kb/gcode';
import { buildSvg } from '@kb/files';
import { forgetHost, openHostDiscovery, openPairDialog, pairedHost } from '@kb/remote';
import { confirmAsync } from '@kb/confirmDialog';
import { h, icon, ICON, sheet, toast } from '../ui';
import type { View } from '../shell';

const STEPS = [0.1, 1, 10, 50];
const JOG_FEED = 3000;

export function buildControl(ed: Editor): View {
  let step = 1;
  const name = h('div', { class: 'dev-name' });
  const state = h('div', { class: 'dev-state' }, h('span', { class: 'dot' }), h('span', {}));
  const preview = h('div', { class: 'preview', 'aria-hidden': 'true' });
  const pos = h('div', { class: 'pos' });
  const progress = h('progress', { class: 'job', max: 1, value: 0, hidden: true }) as HTMLProgressElement;
  const connectBtn = h('button', { class: 'btn wide' }) as HTMLButtonElement;
  const pauseBtn = h('button', { class: 'btn big' }, 'Pause') as HTMLButtonElement;

  const jog = (dx: number, dy: number) => {
    if (!machine.connected) return toast('Nicht verbunden.', true);
    for (const l of jogLines(device, dx * step, dy * step, JOG_FEED)) void machine.send(l, false, { fireMotion: true });
  };
  const jogBtn = (label: string, ic: string, f: () => void) => h('button', { class: 'jog', 'aria-label': label, onclick: f }, icon(ic));
  const stepBtns = STEPS.map((s) =>
    h('button', { class: 'btn step', onclick: () => ((step = s), refresh()) }, String(s).replace('.', ',')),
  );

  connectBtn.onclick = async () => {
    try {
      if (machine.connected) await machine.disconnect();
      else await machine.connect(device);
    } catch (e) {
      toast(String(e), true);
    }
  };
  pauseBtn.onclick = () => void (/hold/i.test(machine.status.state) ? machine.resume() : machine.pause());

  const refresh = () => {
    name.textContent = device.name;
    const st = state.lastElementChild as HTMLElement;
    const net = device.conn === 'tcp' || device.conn === 'ws' || device.conn === 'remote';
    const conn = device.conn === 'ws' ? `WebSocket · ${device.host}`
      : device.conn === 'tcp' ? `WLAN · ${device.host}`
      : device.conn === 'remote' ? `Über ${machine.remote?.host || device.host}`
      : 'USB: auf dem Handy noch nicht, bitte WLAN einrichten';
    st.textContent = machine.connecting ? 'Verbinde …' : machine.connected ? `${conn} · ${machine.status.state || 'Verbunden'}` : net ? `${conn} · Getrennt` : conn;
    state.classList.toggle('on', machine.connected);
    connectBtn.textContent = machine.connected ? 'Trennen' : 'Verbinden';
    connectBtn.disabled = machine.connecting;
    const p = machine.status.wpos ?? machine.status.mpos;
    pos.textContent = p ? `X ${p[0].toFixed(1)}  Y ${p[1].toFixed(1)} mm` : 'Position unbekannt';
    stepBtns.forEach((b, i) => b.classList.toggle('cur', STEPS[i] === step));
    const pr = machine.progress;
    progress.hidden = !pr;
    if (pr) progress.value = pr.total ? pr.acked / pr.total : 0;
    pauseBtn.textContent = /hold/i.test(machine.status.state) ? 'Weiter' : 'Pause';
  };
  const drawPreview = () => {
    // buildSvg builds the markup itself (texts escaped), so it may go in as trusted SVG
    preview.replaceChildren(h('div', { class: 'svg', svg: buildSvg(ed, { preview: true }) }));
  };
  machine.on((e) => {
    if (e.type === 'line' && e.dir === 'error') toast(e.line, true);
    if (e.type === 'done') toast(e.ok ? 'Auftrag fertig.' : e.message, !e.ok);
    if (e.type !== 'line') refresh();
  });

  const el = h('section', { class: 'view control' },
    h('header', { class: 'top' },
      h('div', { class: 'dev' }, name, state),
      h('button', { class: 'icbtn', 'aria-label': 'Gerät einrichten', onclick: () => openDevice(ed, refresh) }, icon(ICON.wifi, 20)),
    ),
    h('div', { class: 'pad' },
      h('div', { class: 'preview-box' }, preview, pos),
      progress,
      connectBtn,
      h('div', { class: 'jogrow' },
        h('div', { class: 'jogpad' },
          h('span', {}), jogBtn('Y plus', ICON.up, () => jog(0, 1)), h('span', {}),
          jogBtn('X minus', ICON.left, () => jog(-1, 0)),
          jogBtn('Referenzfahrt', ICON.home, () => void machine.send('$H')),
          jogBtn('X plus', ICON.right, () => jog(1, 0)),
          h('span', {}), jogBtn('Y minus', ICON.down, () => jog(0, -1)), h('span', {}),
        ),
        h('div', { class: 'steps' }, h('div', { class: 'lbl' }, 'Schritt (mm)'), h('div', { class: 'stepgrid' }, ...stepBtns)),
      ),
      h('div', { class: 'actions' },
        h('button', { class: 'btn big', onclick: () => void frameJob(ed, false) }, 'Rahmen'),
        h('button', { class: 'btn big primary', onclick: () => void startJob(ed) }, 'Start'),
        pauseBtn,
        h('button', { class: 'btn big danger', onclick: () => void machine.stop() }, 'Stopp'),
      ),
    ),
  );
  refresh();
  return { el, show: () => (drawPreview(), refresh()) };
}

/**
 * Connection settings of the current device: the laser over WLAN, or a computer with KizamuBeam in host mode
 * that drives the laser (the desktop's remote control, remote.ts). USB on Android needs its own plugin.
 */
function openDevice(ed: Editor, done: () => void) {
  const field = (label: string, input: HTMLElement) => h('label', { class: 'frow' }, h('span', {}, label), input);
  const name = h('input', { class: 'field', value: device.name }) as HTMLInputElement;
  const conn = h('select', { class: 'field' },
    h('option', { value: 'tcp' }, 'WLAN (Telnet)'),
    h('option', { value: 'ws' }, 'WLAN (WebSocket)'),
    h('option', { value: 'remote' }, 'KizamuBeam am Rechner'),
  ) as HTMLSelectElement;
  conn.value = device.conn === 'ws' || device.conn === 'remote' ? device.conn : 'tcp';
  const host = h('input', { class: 'field', value: device.host, placeholder: '192.168.…', autocapitalize: 'off' }) as HTMLInputElement;
  const port = h('input', { class: 'field', type: 'number', inputmode: 'numeric' }) as HTMLInputElement;
  const fw = h('select', { class: 'field' },
    ...(Object.keys(FIRMWARES) as Firmware[]).filter((f) => f !== 'ruida').map((f) => h('option', { value: f }, FIRMWARES[f].label)),
  ) as HTMLSelectElement;
  fw.value = device.fw;
  const bedW = h('input', { class: 'field', type: 'number', inputmode: 'decimal', value: String(device.bedW) }) as HTMLInputElement;
  const bedH = h('input', { class: 'field', type: 'number', inputmode: 'decimal', value: String(device.bedH) }) as HTMLInputElement;

  // Pairing with a host: the key stays on the phone, the device keeps the host's certificate fingerprint
  let fp = device.remoteFp;
  const pairState = h('span', {});
  const forgetBtn = h('button', { class: 'btn small' }, 'Aufheben') as HTMLButtonElement;
  const showPair = async () => {
    const paired = await pairedHost(fp);
    pairState.textContent = paired ? `Gekoppelt mit ${paired}` : 'Noch nicht gekoppelt';
    forgetBtn.hidden = !paired;
  };
  const pair = async () => {
    if (!host.value.trim()) return toast('Erst die Adresse des Rechners eintragen oder „Suchen“ tippen.', true);
    const r = await openPairDialog(host.value.trim(), Number(port.value) || 47900);
    if (!r) return;
    fp = r.fingerprint;
    if (!name.value.trim() || name.value === device.name) name.value = r.host;
    void showPair();
  };
  forgetBtn.onclick = async () => {
    if (!(await confirmAsync('Kopplung mit diesem Rechner auf dem Handy aufheben?'))) return;
    await forgetHost(fp).catch(() => {});
    fp = '';
    void showPair();
  };
  const search = async () => {
    const f = await openHostDiscovery(Number(port.value) || 47900);
    if (!f) return;
    host.value = f.host;
    port.value = String(f.port);
    if (f.paired) {
      fp = f.fingerprint;
      if (f.name) name.value = f.name;
      void showPair();
    } else await pair();
  };
  const remoteBox = h('div', { class: 'form' },
    h('div', { class: 'pair-row' }, pairState,
      h('button', { class: 'btn small', onclick: search }, 'Suchen …'),
      h('button', { class: 'btn small', onclick: pair }, 'Koppeln …'),
      forgetBtn),
    h('p', { class: 'note' }, 'Am Rechner mit dem Laser unter Laser → Fernsteuerung den Host-Modus einschalten. Er berechnet und startet die Aufträge mit seinen eigenen Geräteeinstellungen, das Handy ist die Fernbedienung.'),
  );
  const fwRow = field('Firmware', fw);
  const usbNote = h('p', { class: 'note' }, 'USB-Anschluss folgt in einer späteren Version.');

  const syncConn = () => {
    const remote = conn.value === 'remote';
    port.value = String(remote ? device.remotePort || 47900 : conn.value === 'ws' ? device.wsPort : device.tcpPort);
    host.placeholder = remote ? 'Adresse des Rechners, z. B. 192.168.…' : 'Adresse des Lasers, z. B. 192.168.…';
    remoteBox.hidden = !remote;
    fwRow.hidden = usbNote.hidden = remote;
  };
  conn.onchange = syncConn;
  syncConn();
  void showPair();

  const save = () => {
    const p = Number(port.value);
    const c = conn.value as Device['conn'];
    const patch: Partial<Device> = {
      name: name.value.trim() || device.name,
      conn: c,
      host: host.value.trim(),
      fw: fw.value as Firmware,
      bedW: Number(bedW.value) || device.bedW,
      bedH: Number(bedH.value) || device.bedH,
      remoteFp: fp,
    };
    if (p > 0) Object.assign(patch, c === 'remote' ? { remotePort: p } : c === 'ws' ? { wsPort: p } : { tcpPort: p });
    patchDevice(ed, patch);
    close();
    done();
  };
  const close = sheet('Gerät',
    h('div', { class: 'form' },
      field('Name', name), field('Verbindung', conn), field('Adresse', host), field('Port', port),
      remoteBox, fwRow,
      h('div', { class: 'two' }, field('Breite (mm)', bedW), field('Höhe (mm)', bedH)),
      usbNote,
      h('button', { class: 'btn big primary', onclick: save }, 'Speichern'),
    ),
  );
}
