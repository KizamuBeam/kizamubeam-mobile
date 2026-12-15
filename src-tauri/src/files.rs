//! Saving files on the phone. The desktop's TypeScript (files.ts: saveProject, saveText, saveBinary) calls the
//! same commands as on the computer; here they use Android's "save as" picker, which hands back a content URI
//! instead of a path. The URI is written through the fs plugin and kept as the project's path, so "Speichern"
//! writes to the same file again without asking (until Android withdraws the permission, then the picker
//! returns: files.ts falls back to it when the silent write fails).

use base64::Engine;
use std::io::Write;
use tauri::AppHandle;
use tauri_plugin_dialog::{DialogExt, FilePath};
use tauri_plugin_fs::{FsExt, OpenOptions};

fn write_to(app: &AppHandle, path: FilePath, data: &[u8]) -> Result<(), String> {
    let mut opts = OpenOptions::new();
    opts.read(false).write(true).create(true).truncate(true);
    let mut f = app.fs().open(path, opts).map_err(|e| e.to_string())?;
    f.write_all(data).map_err(|e| e.to_string())?;
    f.flush().map_err(|e| e.to_string())
}

/// Ask where to save (Android: system "save as" picker), write the file, return its path or content URI
fn save_with_dialog(app: &AppHandle, default_name: &str, filter_name: &str, extensions: &[String], data: &[u8]) -> Result<Option<String>, String> {
    let exts: Vec<&str> = extensions.iter().map(|s| s.as_str()).collect();
    let picked = app.dialog().file().set_file_name(default_name).add_filter(filter_name, &exts).blocking_save_file();
    let Some(path) = picked else { return Ok(None) };
    let shown = path.to_string();
    write_to(app, path, data)?;
    Ok(Some(shown))
}

#[tauri::command]
pub async fn save_text_file(
    app: AppHandle,
    default_name: String,
    filter_name: String,
    extensions: Vec<String>,
    contents: String,
    directory: Option<String>,
) -> Result<Option<String>, String> {
    // Android's picker starts where the person saved last; a desktop folder means nothing here
    let _ = directory;
    save_with_dialog(&app, &default_name, &filter_name, &extensions, contents.as_bytes())
}

/// Write again to a file saved before (path or content URI), without asking
#[tauri::command]
pub async fn write_text_file(app: AppHandle, path: String, contents: String) -> Result<(), String> {
    let target: FilePath = path.parse().map_err(|_| "Ungültiger Pfad".to_string())?;
    write_to(&app, target, contents.as_bytes())
}

#[tauri::command]
pub async fn save_binary_file(
    app: AppHandle,
    default_name: String,
    filter_name: String,
    extensions: Vec<String>,
    base64: String,
) -> Result<Option<String>, String> {
    let data = base64::engine::general_purpose::STANDARD.decode(base64.trim()).map_err(|_| "Ungültige Daten".to_string())?;
    save_with_dialog(&app, &default_name, &filter_name, &extensions, &data)
}
