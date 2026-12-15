//! KizamuBeam Mobile backend. The Tauri commands for the machine, the native G-code/raster core and FluidNC
//! uploads are the desktop's own source files (submodule ../kizamubeam), compiled here unchanged with #[path], so
//! the phone and the desktop always send the same thing to the laser. Only what the phone lacks is stubbed:
//! USB serial (serial_transport.rs); agent.rs only names the settings folder, sync.rs only names the phone.
//! remote.rs is the desktop's remote control: the phone uses its client side to drive a laser through a computer
//! in host mode; it never switches host mode on itself.

mod agent;
mod files;
#[path = "../../kizamubeam/src-tauri/src/fluid.rs"]
mod fluid;
#[path = "../../kizamubeam/src-tauri/src/fonts.rs"]
mod fonts;
#[path = "../../kizamubeam/src-tauri/src/machine.rs"]
mod machine;
#[path = "../../kizamubeam/src-tauri/src/native.rs"]
mod native;
#[path = "../../kizamubeam/src-tauri/src/packs.rs"]
mod packs;
#[path = "../../kizamubeam/src-tauri/src/plugin_net.rs"]
mod plugin_net;
// Host commands stay unregistered: the phone is only a client
#[allow(dead_code)]
#[path = "../../kizamubeam/src-tauri/src/remote.rs"]
mod remote;
mod serial_transport;
mod sync;
#[path = "../../kizamubeam/src-tauri/src/templates.rs"]
mod templates;

use kizamubeam_link::{ruida_link, stream, ws};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .manage(machine::Machine::default())
        .manage(std::sync::Arc::new(native::Native::default()))
        .manage(remote::Remote::default())
        .setup(|app| {
            use tauri::Manager;
            point_config_dir(app.handle());
            // Host mode is off on the phone, so this only gives the client its window for events
            remote::start(app.handle(), &app.state::<remote::Remote>());
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            machine::machine_ports,
            machine::machine_connect,
            machine::machine_disconnect,
            machine::machine_send,
            machine::machine_realtime,
            machine::machine_job,
            machine::machine_ruida_job,
            machine::machine_job_prepared,
            machine::machine_pause,
            machine::machine_resume,
            machine::machine_stop,
            native::gcode_prepare,
            native::gcode_save,
            native::image_process,
            native::image_register,
            native::image_scan,
            native::ruida_prepare,
            native::ruida_save,
            fluid::fluid_discover,
            fluid::fluid_upload,
            fonts::list_fonts,
            fonts::font_data,
            fonts::font_installed,
            fonts::font_catalog,
            fonts::font_install_google,
            fonts::font_import,
            fonts::font_remove,
            fonts::font_open_folder,
            packs::pack_list,
            packs::pack_write,
            packs::pack_delete,
            packs::pack_open_folder,
            templates::template_list,
            templates::template_read,
            templates::template_write,
            templates::template_delete,
            templates::template_open_folder,
            plugin_net::plugin_fetch,
            files::save_text_file,
            files::write_text_file,
            files::save_binary_file,
            remote::remote_connect,
            remote::remote_disconnect,
            remote::remote_request,
            remote::remote_pair_begin,
            remote::remote_pair_finish,
            remote::remote_pair_cancel,
            remote::remote_paired,
            remote::remote_discover,
            remote::remote_forget,
            sync::sync_machine_name,
        ])
        .run(tauri::generate_context!())
        .expect("error while running KizamuBeam Mobile");
}

/// The desktop code keeps fonts, extensions and templates under dirs::config_dir(). Android sets no HOME, so that
/// would be None: point it at the app's private data folder before any command runs.
fn point_config_dir(app: &tauri::AppHandle) {
    #[cfg(target_os = "android")]
    {
        use tauri::Manager;
        if let Ok(data) = app.path().app_data_dir() {
            let config = data.join("config");
            let _ = std::fs::create_dir_all(&config);
            std::env::set_var("HOME", &data);
            std::env::set_var("XDG_CONFIG_HOME", &config);
        }
    }
    #[cfg(not(target_os = "android"))]
    let _ = app;
}
