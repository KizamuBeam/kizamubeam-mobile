//! The desktop's sync.rs keeps settings in a shared folder; the phone only needs the name it shows to a
//! remote-control host when pairing (remote.rs calls crate::sync::sync_machine_name).

/// Name of this phone as the host lists it: the model ("SM-F966B"), or "Android"
#[tauri::command]
pub fn sync_machine_name() -> String {
    #[cfg(target_os = "android")]
    for prop in ["ro.product.marketname", "ro.product.model"] {
        if let Ok(o) = std::process::Command::new("getprop").arg(prop).output() {
            let n = String::from_utf8_lossy(&o.stdout).trim().to_string();
            if o.status.success() && !n.is_empty() {
                return n;
            }
        }
    }
    "Android".into()
}
