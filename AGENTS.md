# Notes for contributors and agents

- The desktop app is the submodule `kizamubeam/`. Never copy code from it: import it (`@kb/…` in TypeScript, `#[path]` or the `kizamubeam-core`/`kizamubeam-link` crates in Rust). Fix shared code in the desktop repo, then move the submodule.
- Read `kizamubeam/AGENTS.md` for the shared conventions (English code comments, `snapshot()` before changes, `confirmAsync` instead of `window.confirm`).
- Phone UI rules: touch targets at least 44 px, Stop always red and one tap away, dark theme (colors in `src/style.css`).
- Commit messages, pull requests and comments in English.
- Checks before a pull request: `npx tsc` and `npx vite build`; `cargo check --manifest-path src-tauri/Cargo.toml`.
