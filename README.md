# KizamuBeam Mobile

KizamuBeam for Android phones: control your laser at the machine, make light edits, use generators, plugins and templates, and open project files.

This app shares its editor, plugins, G-code and machine link with the [KizamuBeam desktop app](https://github.com/KizamuBeam/kizamubeam), which is included as the Git submodule `kizamubeam/`. Only the phone UI lives here.

Work in progress. License: GPL-3.0-or-later.

## What works so far

- **Control** (start screen): connect over Wi-Fi (Telnet or WebSocket, e.g. FluidNC), jog with 0.1/1/10/50 mm steps, homing, frame, start, pause/resume and stop. Jobs are computed by the desktop's own code. Or drive the laser through a computer running KizamuBeam in host mode (Laser › Remote control): search the network or enter its IP, pair with the 6-digit code, and the computer computes and runs the jobs.
- **Design**: the desktop editor's canvas with select, text, rectangle and ellipse; text settings (font incl. Google Fonts through the desktop's font manager, size, bold, italic, alignment); layer chips, speed and power, all layer settings through the desktop's layer dialog; undo.
- **Toolbox**: all generators of the core pack and installed extensions, with the desktop's generator dialog; installing extensions from the catalog.
- **Projects**: new, open (`.kzb`, `.lbrn2` …), import images and vectors, templates, save and save as (`.kzb` through Android's "save as" picker; later saves write to the same file). The current project is also kept by the editor's autosave.
- **Console**: machine lines and own commands.

Not yet: USB (needs an Android USB plugin), saving as a file, recent projects, receiving jobs from the desktop, translations of the phone's own texts (German only for now).

## How it is built

| Part | Where |
| --- | --- |
| Phone UI | `src/` (views in `src/views/`), imports the desktop source as `@kb/…` (alias in `vite.config.ts`) |
| Editor, model, G-code, plugins, generators | `kizamubeam/src/` (submodule) |
| Machine link (streaming, WebSocket, Ruida) | crate `kizamubeam/src-tauri/link`, without the `serial` feature |
| Tauri commands | `src-tauri/src/lib.rs` compiles the desktop's `machine.rs`, `native.rs`, `fluid.rs`, `fonts.rs`, `packs.rs`, `templates.rs`, `plugin_net.rs` and `remote.rs` with `#[path]` (the phone uses only the client side of the remote control); `serial_transport.rs`, `sync.rs` and `agent.rs` here stand in for what the phone lacks; `files.rs` implements the desktop's save commands for Android content URIs. Android has no `HOME`, so `lib.rs` points the settings folder at the app's data folder |

Nothing from the desktop app is copied. A change there reaches the phone when the submodule moves: the workflow **Update desktop core** opens a pull request every Monday (or when run by hand). Pull requests opened by that workflow do not start other workflows by themselves, so run **Android** on its branch by hand.

## Building

```sh
npm run setup          # submodule, its npm packages and the core plugins
npm install
npm run dev            # phone UI in the browser (no machine link): http://localhost:1430, use the browser's phone view
npm run tauri dev      # desktop window with the machine link
```

Android needs the Android SDK, NDK and the Rust target `aarch64-linux-android` (see the [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/)):

```sh
npx tauri android init
npx tauri android build --debug --apk --target aarch64
```

GitHub Actions builds a debug APK on every pull request and push to `main` (workflow **Android**, artifact `kizamubeam-mobile-debug-apk`).

## Testing on a phone

1. Download the APK from the workflow run and install it (allow installs from this source).
2. Control › Wi-Fi button: enter the laser's IP address. Android does not resolve `.local` names, so use the IP.
3. Connect, jog, frame. Watch the first jobs: this app is not yet tested on hardware.
