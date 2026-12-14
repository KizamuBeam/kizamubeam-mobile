//! Just the part of the serialport crate's API that the desktop's machine.rs uses, without any ports.

#[derive(Debug, Clone)]
pub struct UsbPortInfo {
    pub manufacturer: Option<String>,
    pub product: Option<String>,
}

#[derive(Debug, Clone)]
pub enum SerialPortType {
    UsbPort(UsbPortInfo),
    BluetoothPort,
    Unknown,
}

#[derive(Debug, Clone)]
pub struct SerialPortInfo {
    pub port_name: String,
    pub port_type: SerialPortType,
}

pub fn available_ports() -> Result<Vec<SerialPortInfo>, String> {
    Ok(Vec::new())
}
