use crate::util::*;
use serde_json::json;
use serialport::{DataBits, FlowControl, Parity, StopBits};
use std::fs::{File, OpenOptions};
use std::io::{Read, Write};
use std::path::PathBuf;
use std::sync::mpsc::{channel, Receiver, Sender};
use std::thread;
use std::time::Duration;
use tokio::sync::mpsc::UnboundedSender;

#[derive(Clone, Debug)]
pub struct SerialCfg {
    pub port: String,
    pub baud: u32,
    pub data_bits: u8,
    pub parity: String,
    pub stop: String,
    pub flow: String,
    pub log_dir: String,
    pub log_enabled: bool,
    pub log_rx: bool,
    pub log_tx: bool,
    pub log_hex: bool,
}

impl Default for SerialCfg {
    fn default() -> Self {
        Self {
            port: String::new(),
            baud: 1_500_000,
            data_bits: 8,
            parity: "none".into(),
            stop: "1".into(),
            flow: "none".into(),
            log_dir: default_log_dir(),
            log_enabled: true,
            log_rx: true,
            log_tx: true,
            log_hex: false,
        }
    }
}

#[derive(Debug)]
pub enum Cmd {
    Input(Vec<u8>),
    LogCfg(SerialCfg),
    LogText(String, Vec<u8>),
    LogClear,
    Close,
}

pub fn spawn(cfg: SerialCfg, out: UnboundedSender<String>) -> Sender<Cmd> {
    let (tx, rx) = channel();
    thread::spawn(move || run(cfg, rx, out));
    tx
}

fn send(out: &UnboundedSender<String>, v: serde_json::Value) {
    let _ = out.send(v.to_string());
}

fn open_log(cfg: &SerialCfg) -> (Option<File>, String) {
    if !cfg.log_enabled {
        return (None, String::new());
    }
    let dir = if cfg.log_dir.trim().is_empty() {
        default_log_dir()
    } else {
        cfg.log_dir.clone()
    };
    let _ = std::fs::create_dir_all(&dir);
    let safe_port = cfg.port.replace(['\\', '/', ':', '*', '?', '"', '<', '>', '|'], "_");
    let path = PathBuf::from(&dir).join(format!("{}.log", safe_port));
    match OpenOptions::new().create(true).append(true).open(&path) {
        Ok(mut f) => {
            
            if let Ok(meta) = f.metadata() {
                if meta.len() > 0 {
                    let mut last = [0u8; 1];
                    use std::io::Seek;
                    if f.seek(std::io::SeekFrom::End(-1)).is_ok() && f.read_exact(&mut last).is_ok() {
                        if last[0] != b'\n' {
                            let _ = f.write_all(b"\r\n");
                        }
                    }
                }
            }
            (Some(f), path.to_string_lossy().to_string())
        }
        Err(_) => (None, path.to_string_lossy().to_string()),
    }
}

fn log_status(out: &UnboundedSender<String>, cfg: &SerialCfg, file: &str) {
    let dir = if cfg.log_dir.trim().is_empty() {
        default_log_dir()
    } else {
        cfg.log_dir.clone()
    };
    send(
        out,
        json!({"t":"serial_log","enabled":cfg.log_enabled,"logRx":cfg.log_rx,
        "logTx":cfg.log_tx,"logHex":cfg.log_hex,"logDir":dir,"logFile":file}),
    );
}

fn parity_of(s: &str) -> Parity {
    match s.to_ascii_lowercase().as_str() {
        "even" => Parity::Even,
        "odd" => Parity::Odd,
        _ => Parity::None,
    }
}

fn stop_of(s: &str) -> StopBits {
    match s {
        "2" => StopBits::Two,
        _ => StopBits::One,
    }
}

fn flow_of(s: &str) -> FlowControl {
    match s.to_ascii_lowercase().as_str() {
        "rts" => FlowControl::Hardware,
        "xon" => FlowControl::Software,
        _ => FlowControl::None,
    }
}

fn port_builder(cfg: &SerialCfg) -> serialport::SerialPortBuilder {
    serialport::new(&cfg.port, cfg.baud)
        .data_bits(match cfg.data_bits {
            5 => DataBits::Five,
            6 => DataBits::Six,
            7 => DataBits::Seven,
            _ => DataBits::Eight,
        })
        .parity(parity_of(&cfg.parity))
        .stop_bits(stop_of(&cfg.stop))
        .flow_control(flow_of(&cfg.flow))
        .timeout(Duration::from_millis(8))
}

fn transient_open_error(e: &serialport::Error) -> bool {
    let msg = e.to_string().to_ascii_lowercase();
    msg.contains("拒绝访问")
        || msg.contains("access is denied")
        || msg.contains("access denied")
        || msg.contains("permission denied")
        || msg.contains("being used by another process")
        || msg.contains("另一个程序正在使用")
}

fn open_port(cfg: &SerialCfg, rx: &Receiver<Cmd>) -> Result<Box<dyn serialport::SerialPort>, serialport::Error> {
    let deadline = std::time::Instant::now() + Duration::from_millis(900);
    loop {
        match port_builder(cfg).open() {
            Ok(port) => return Ok(port),
            Err(e) => {
                let cancelled = matches!(
                    rx.try_recv(),
                    Ok(Cmd::Close) | Err(std::sync::mpsc::TryRecvError::Disconnected)
                );
                if cancelled || !transient_open_error(&e) || std::time::Instant::now() >= deadline {
                    return Err(e);
                }
                thread::sleep(Duration::from_millis(25));
            }
        }
    }
}

fn run(mut cfg: SerialCfg, rx: Receiver<Cmd>, out: UnboundedSender<String>) {
    let mut port = match open_port(&cfg, &rx) {
        Ok(p) => p,
        Err(e) => {
            send(
                &out,
                json!({"t":"status","state":"error","msg":format!("打开串口失败：{}", e)}),
            );
            send(
                &out,
                json!({"t":"toast","kind":"err","msg":format!("打开串口失败：{}", e)}),
            );
            return;
        }
    };
    let (mut logf, logfile) = open_log(&cfg);
    send(
        &out,
        json!({"t":"status","state":"live","msg":"串口已打开","port":cfg.port}),
    );
    log_status(&out, &cfg, &logfile);

    let mut buf = vec![0u8; 16384];
    loop {
        match port.read(&mut buf) {
            Ok(n) if n > 0 => {
                send(&out, json!({"t":"serial","b":b64e(&buf[..n])}));
            }
            Ok(_) => {}
            Err(ref e) if e.kind() == std::io::ErrorKind::TimedOut => {}
            Err(_) => {
                send(
                    &out,
                    json!({"t":"status","state":"error","msg":"串口读取失败，连接已断开"}),
                );
                break;
            }
        }
        let mut closed = false;
        loop {
            match rx.try_recv() {
                Ok(Cmd::Input(data)) => {
                    let _ = port.write_all(&data);
                    let _ = port.flush();
                }
                Ok(Cmd::LogText(dir, data)) => {
                    if let Some(f) = logf.as_mut() {
                        if (dir == "RX" && cfg.log_rx) || (dir == "TX" && cfg.log_tx) {
                            let _ = f.write_all(&data);
                            let _ = f.flush();
                        }
                    }
                }
                Ok(Cmd::LogCfg(newcfg)) => {
                    cfg.log_enabled = newcfg.log_enabled;
                    cfg.log_rx = newcfg.log_rx;
                    cfg.log_tx = newcfg.log_tx;
                    cfg.log_hex = newcfg.log_hex;
                    if !newcfg.log_dir.trim().is_empty() {
                        cfg.log_dir = newcfg.log_dir;
                    }
                    let (nf, file) = open_log(&cfg);
                    logf = nf;
                    log_status(&out, &cfg, &file);
                }
                Ok(Cmd::LogClear) => {
                    let dir = if cfg.log_dir.trim().is_empty() {
                        default_log_dir()
                    } else {
                        cfg.log_dir.clone()
                    };
                    let safe_port = cfg.port.replace(['\\', '/', ':', '*', '?', '"', '<', '>', '|'], "_");
                    let path = PathBuf::from(&dir).join(format!("{}.log", safe_port));
                    drop(logf.take());
                    let _ = std::fs::remove_file(&path);
                    let (nf, file) = open_log(&cfg);
                    logf = nf;
                    log_status(&out, &cfg, &file);
                }
                Ok(Cmd::Close) => {
                    closed = true;
                    break;
                }
                Err(std::sync::mpsc::TryRecvError::Empty) => break,
                Err(std::sync::mpsc::TryRecvError::Disconnected) => {
                    closed = true;
                    break;
                }
            }
        }
        if closed {
            break;
        }
        thread::sleep(Duration::from_millis(3));
    }
}

pub fn ports_json() -> serde_json::Value {
    let mut items = Vec::new();
    if let Ok(ports) = serialport::available_ports() {
        for p in ports {
            items.push(json!({"port":p.port_name,"name":p.port_name}));
        }
    }
    items.sort_by(|a, b| a["port"].as_str().cmp(&b["port"].as_str()));
    json!({"ports":items.iter().map(|x| x["port"].clone()).collect::<Vec<_>>(),
        "items":items,"logDir":default_log_dir()})
}

pub fn clear_log(port: &str, dir: &str) -> bool {
    let d = if dir.trim().is_empty() { default_log_dir() } else { dir.to_string() };
    let safe = port.replace(['\\', '/', ':', '*', '?', '"', '<', '>', '|'], "_");
    let path = PathBuf::from(d).join(format!("{}.log", safe));
    std::fs::remove_file(path).is_ok()
}
