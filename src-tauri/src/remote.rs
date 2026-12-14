//! The phone is never a remote-control host: machine events are not forwarded anywhere.

pub fn machine_event(_kind: &str, _value: serde_json::Value) {}
