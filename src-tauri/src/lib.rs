//! KizamuBeam Mobile backend. The Tauri commands for the machine, the native G-code/raster core and FluidNC
//! uploads are the desktop's own source files (submodule ../kizamubeam), compiled here unchanged with #[path], so
//! the phone and the desktop always send the same thing to the laser. Only what the phone lacks is stubbed:
//! remote-control hosting (remote.rs) and USB serial (serial_transport.rs).

#[path = "../../kizamubeam/src-tauri/src/fluid.rs"]
mod fluid;
#[path = "../../kizamubeam/src-tauri/src/machine.rs"]
mod machine;
#[path = "../../kizamubeam/src-tauri/src/native.rs"]
mod native;
mod remote;
mod serial_transport;

use kizamubeam_link::{ruida_link, stream, ws};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .manage(machine::Machine::default())
        .manage(std::sync::Arc::new(native::Native::default()))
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
        ])
        .run(tauri::generate_context!())
        .expect("error while running KizamuBeam Mobile");
}
