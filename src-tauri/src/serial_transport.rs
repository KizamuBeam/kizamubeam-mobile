//! No USB serial on the phone yet (the desktop's src-tauri/link/src/serial_transport.rs needs the serialport crate).

use std::io::{self, Read, Write};

/// Never constructed: open() always fails
pub struct NoPort;

impl Read for NoPort {
    fn read(&mut self, _: &mut [u8]) -> io::Result<usize> {
        Err(io::ErrorKind::Unsupported.into())
    }
}

impl Write for NoPort {
    fn write(&mut self, _: &[u8]) -> io::Result<usize> {
        Err(io::ErrorKind::Unsupported.into())
    }
    fn flush(&mut self) -> io::Result<()> {
        Ok(())
    }
}

pub fn open(_name: &str, _baud: u32, _dtr: Option<bool>) -> Result<NoPort, String> {
    Err("USB is not supported on the phone yet. Use Wi-Fi (Telnet or WebSocket).".into())
}

/// The virtual machine's pseudo terminal exists only on the desktop
pub fn vm_port() -> Option<String> {
    None
}
