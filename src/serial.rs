use crate::util::*;
use serde_json::{json, Value};
use serialport::{DataBits, FlowControl, Parity, StopBits};
use std::fs::{File, OpenOptions};
use std::io::{Read, Write};
use std::path::{Path, PathBuf};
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
    Line {
        dtr: Option<bool>,
        rts: Option<bool>,
        pulse_break: bool,
    },
    Proto {
        mode: String,
        params: Value,
    },
    ProtoCancel,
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

const LOG_BOM: &[u8; 3] = b"\xEF\xBB\xBF";

fn is_log_control(b: u8) -> bool {
    (b < 0x20 && b != b'\n' && b != b'\r' && b != b'\t') || b == 0x7F
}

fn clean_log_data(data: &[u8]) -> Vec<u8> {
    let mut out = Vec::with_capacity(data.len());
    for &b in data {
        if !is_log_control(b) {
            out.push(b);
        }
    }
    out
}

fn normalize_existing_log(path: &Path) -> std::io::Result<()> {
    let mut src = File::open(path)?;
    let mut buf = [0u8; 65536];
    let mut first = true;
    let mut has_bom = false;
    let mut dirty = false;
    loop {
        let n = src.read(&mut buf)?;
        if n == 0 {
            break;
        }
        if first {
            has_bom = n >= 3 && buf[..3] == *LOG_BOM;
            first = false;
        }
        if buf[..n].iter().any(|&b| is_log_control(b)) {
            dirty = true;
            break;
        }
    }
    if has_bom && !dirty {
        return Ok(());
    }
    drop(src);
    let tmp = path.with_file_name(format!(
        "{}.clean.tmp",
        path.file_name().and_then(|x| x.to_str()).unwrap_or("serial-log")
    ));
    let mut src = File::open(path)?;
    if has_bom {
        let mut bom = [0u8; 3];
        let _ = src.read_exact(&mut bom);
    }
    let mut dst = File::create(&tmp)?;
    dst.write_all(LOG_BOM)?;
    let mut tail = 0u8;
    let mut any = false;
    loop {
        let n = src.read(&mut buf)?;
        if n == 0 {
            break;
        }
        let mut chunk = Vec::with_capacity(n);
        for &b in &buf[..n] {
            if !is_log_control(b) {
                chunk.push(b);
            }
        }
        if !chunk.is_empty() {
            dst.write_all(&chunk)?;
            tail = *chunk.last().unwrap_or(&0);
            any = true;
        }
    }
    if any && tail != b'\n' {
        dst.write_all(b"\r\n")?;
    }
    dst.flush()?;
    drop(dst);
    drop(src);
    std::fs::rename(&tmp, path)?;
    Ok(())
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
    let path = PathBuf::from(&dir).join(format!("{}.txt", safe_port));
    let existed_nonempty = std::fs::metadata(&path).map(|m| m.len() > 0).unwrap_or(false);
    if existed_nonempty {
        let _ = normalize_existing_log(&path);
    }
    match OpenOptions::new().create(true).append(true).read(true).open(&path) {
        Ok(mut f) => {
            if let Ok(meta) = f.metadata() {
                if meta.len() == 0 {
                    let _ = f.write_all(LOG_BOM);
                    let _ = f.flush();
                } else if meta.len() > 3 {
                    let mut last = [0u8; 1];
                    use std::io::Seek;
                    if f.seek(std::io::SeekFrom::End(-1)).is_ok() && f.read_exact(&mut last).is_ok() {
                        if last[0] != b'\n' {
                            let _ = f.write_all(b"\r\n");
                            let _ = f.flush();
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

fn line_snapshot(port: &mut dyn serialport::SerialPort, dtr: bool, rts: bool) -> serde_json::Value {
    let cts = port.read_clear_to_send().unwrap_or(false);
    let dsr = port.read_data_set_ready().unwrap_or(false);
    let cd = port.read_carrier_detect().unwrap_or(false);
    let ri = port.read_ring_indicator().unwrap_or(false);
    json!({"t":"serial_lines","dtr":dtr,"rts":rts,"cts":cts,"dsr":dsr,"cd":cd,"ri":ri})
}

fn emit_lines(
    out: &UnboundedSender<String>,
    port: &mut dyn serialport::SerialPort,
    dtr: bool,
    rts: bool,
    last: &mut String,
) {
    let v = line_snapshot(port, dtr, rts);
    let sig = format!(
        "{}:{}:{}:{}:{}:{}",
        v["dtr"], v["rts"], v["cts"], v["dsr"], v["cd"], v["ri"]
    );
    if sig == *last {
        return;
    }
    *last = sig;
    send(out, v);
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
    let mut dtr = true;
    let mut rts = true;
    let _ = port.write_data_terminal_ready(dtr);
    let _ = port.write_request_to_send(rts);
    let (mut logf, logfile) = open_log(&cfg);
    send(
        &out,
        json!({"t":"status","state":"live","msg":"串口已打开","port":cfg.port}),
    );
    log_status(&out, &cfg, &logfile);
    let mut last_lines = String::new();
    let mut last_poll = std::time::Instant::now();
    emit_lines(&out, port.as_mut(), dtr, rts, &mut last_lines);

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
                Ok(Cmd::Line { dtr: nd, rts: nr, pulse_break }) => {
                    if let Some(val) = nd {
                        let _ = port.write_data_terminal_ready(val);
                        dtr = val;
                    }
                    if let Some(val) = nr {
                        let _ = port.write_request_to_send(val);
                        rts = val;
                    }
                    if pulse_break {
                        let _ = port.set_break();
                        thread::sleep(Duration::from_millis(200));
                        let _ = port.clear_break();
                    }
                    emit_lines(&out, port.as_mut(), dtr, rts, &mut last_lines);
                }
                Ok(Cmd::LogText(dir, data)) => {
                    if let Some(f) = logf.as_mut() {
                        if (dir == "RX" && cfg.log_rx) || (dir == "TX" && cfg.log_tx) {
                            let clean = clean_log_data(&data);
                            if !clean.is_empty() {
                                let _ = f.write_all(&clean);
                                let _ = f.flush();
                            }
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
                    let path = PathBuf::from(&dir).join(format!("{}.txt", safe_port));
                    drop(logf.take());
                    let _ = std::fs::remove_file(&path);
                    let (nf, file) = open_log(&cfg);
                    logf = nf;
                    log_status(&out, &cfg, &file);
                }
                Ok(Cmd::Proto { mode, params }) => {
                    let closed_by_proto = run_proto(&mode, &params, port.as_mut(), &rx, &out);
                    emit_lines(&out, port.as_mut(), dtr, rts, &mut last_lines);
                    if closed_by_proto {
                        closed = true;
                        break;
                    }
                }
                Ok(Cmd::ProtoCancel) => {}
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
        if last_poll.elapsed() >= Duration::from_millis(500) {
            last_poll = std::time::Instant::now();
            emit_lines(&out, port.as_mut(), dtr, rts, &mut last_lines);
        }
        thread::sleep(Duration::from_millis(3));
    }
}

pub fn ports_json() -> serde_json::Value {
    let mut items = Vec::new();
    if let Ok(ports) = serialport::available_ports() {
        for p in ports {
            let mut item = json!({"port":p.port_name,"name":p.port_name});
            if let serialport::SerialPortType::UsbPort(info) = p.port_type {
                if let Some(product) = info.product {
                    item["product"] = json!(product);
                }
                item["vid"] = json!(format!("{:04x}", info.vid));
                item["pid"] = json!(format!("{:04x}", info.pid));
                if let Some(sn) = info.serial_number {
                    item["serialNumber"] = json!(sn);
                }
            }
            items.push(item);
        }
    }
    items.sort_by(|a, b| a["port"].as_str().cmp(&b["port"].as_str()));
    json!({"ports":items.iter().map(|x| x["port"].clone()).collect::<Vec<_>>(),
        "items":items,"logDir":default_log_dir()})
}

pub fn clear_log(port: &str, dir: &str) -> bool {
    let d = if dir.trim().is_empty() { default_log_dir() } else { dir.to_string() };
    let safe = port.replace(['\\', '/', ':', '*', '?', '"', '<', '>', '|'], "_");
    let path = PathBuf::from(d).join(format!("{}.txt", safe));
    std::fs::remove_file(path).is_ok()
}

const PROTO_CANCEL: &str = "__PROTO_CANCEL__";
const PROTO_CLOSED: &str = "__PROTO_CLOSED__";

fn epoch_secs() -> u64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0)
}

fn proto_dir(params: &Value) -> PathBuf {
    let d = params.get("dir").and_then(|x| x.as_str()).unwrap_or("").trim();
    if !d.is_empty() {
        return PathBuf::from(d);
    }
    let home = std::env::var("USERPROFILE").unwrap_or_default();
    if home.is_empty() {
        PathBuf::from(".")
    } else {
        PathBuf::from(home).join("Downloads")
    }
}

fn proto_safe_name(name: &str) -> String {
    let s: String = name
        .chars()
        .map(|c| match c {
            '\\' | '/' | ':' | '*' | '?' | '"' | '<' | '>' | '|' => '_',
            c if (c as u32) < 32 => '_',
            c => c,
        })
        .collect();
    let s = s.trim_matches(|c| c == ' ' || c == '.').to_string();
    if s.is_empty() { "xmodem.bin".into() } else { s }
}

fn proto_cmd_check(rx: &Receiver<Cmd>) -> Result<(), String> {
    loop {
        match rx.try_recv() {
            Ok(Cmd::ProtoCancel) => return Err(PROTO_CANCEL.into()),
            Ok(Cmd::Close) => return Err(PROTO_CLOSED.into()),
            Ok(_) => {}
            Err(std::sync::mpsc::TryRecvError::Empty) => return Ok(()),
            Err(std::sync::mpsc::TryRecvError::Disconnected) => return Err(PROTO_CLOSED.into()),
        }
    }
}

fn proto_read_byte(
    port: &mut dyn serialport::SerialPort,
    deadline: std::time::Instant,
    rx: &Receiver<Cmd>,
) -> Result<Option<u8>, String> {
    loop {
        proto_cmd_check(rx)?;
        let mut b = [0u8; 1];
        match port.read(&mut b) {
            Ok(1) => return Ok(Some(b[0])),
            Ok(_) => {}
            Err(e)
                if e.kind() == std::io::ErrorKind::TimedOut
                    || e.kind() == std::io::ErrorKind::WouldBlock
                    || e.kind() == std::io::ErrorKind::Interrupted => {}
            Err(e) => return Err(format!("读取串口失败：{}", e)),
        }
        if std::time::Instant::now() >= deadline {
            return Ok(None);
        }
    }
}

fn proto_write(port: &mut dyn serialport::SerialPort, data: &[u8]) -> Result<(), String> {
    port.write_all(data).map_err(|e| format!("写入串口失败：{}", e))?;
    port.flush().map_err(|e| format!("刷新串口失败：{}", e))
}

fn proto_emit(out: &UnboundedSender<String>, mode: &str, state: &str, extra: Value) {
    let mut obj = serde_json::Map::new();
    obj.insert("t".into(), json!("serial_proto"));
    obj.insert("mode".into(), json!(mode));
    obj.insert("state".into(), json!(state));
    if let Some(map) = extra.as_object() {
        for (k, v) in map {
            obj.insert(k.clone(), v.clone());
        }
    }
    send(out, Value::Object(obj));
}

fn crc16_xmodem(data: &[u8]) -> u16 {
    let mut crc = 0u16;
    for &b in data {
        crc ^= (b as u16) << 8;
        for _ in 0..8 {
            if crc & 0x8000 != 0 {
                crc = (crc << 1) ^ 0x1021;
            } else {
                crc <<= 1;
            }
        }
    }
    crc
}

fn crc16_modbus(data: &[u8]) -> u16 {
    let mut crc = 0xFFFFu16;
    for &b in data {
        crc ^= b as u16;
        for _ in 0..8 {
            if crc & 1 != 0 {
                crc = (crc >> 1) ^ 0xA001;
            } else {
                crc >>= 1;
            }
        }
    }
    crc
}

fn proto_hex(data: &[u8]) -> String {
    data.iter().map(|b| format!("{:02X}", b)).collect::<Vec<_>>().join(" ")
}

fn xmodem_packet(seq: u8, data: &[u8], block_size: usize, use_crc: bool) -> Vec<u8> {
    let mut payload = vec![0x1Au8; block_size];
    let n = data.len().min(block_size);
    payload[..n].copy_from_slice(&data[..n]);
    let mut p = Vec::with_capacity(block_size + 5);
    p.push(if block_size == 1024 { 0x02 } else { 0x01 });
    p.push(seq);
    p.push(255u8.wrapping_sub(seq));
    p.extend_from_slice(&payload);
    if use_crc {
        let crc = crc16_xmodem(&payload);
        p.push((crc >> 8) as u8);
        p.push((crc & 0xFF) as u8);
    } else {
        let sum = payload.iter().fold(0u8, |a, &b| a.wrapping_add(b));
        p.push(sum);
    }
    p
}


fn xmodem_send_packet(
    port: &mut dyn serialport::SerialPort,
    rx: &Receiver<Cmd>,
    pkt: &[u8],
) -> Result<(), String> {
    for _ in 0..6 {
        proto_write(port, pkt)?;
        let deadline = std::time::Instant::now() + Duration::from_secs(5);
        loop {
            match proto_read_byte(port, deadline, rx)? {
                Some(0x06) => return Ok(()),
                Some(0x15) => break,
                Some(0x18) => return Err("接收方取消了传输".into()),
                Some(_) => {}
                None => break,
            }
        }
    }
    Err("等待接收方 ACK 超时".into())
}

fn xmodem_send_eot(
    port: &mut dyn serialport::SerialPort,
    rx: &Receiver<Cmd>,
) -> Result<(), String> {
    for _ in 0..10 {
        proto_write(port, &[0x04])?;
        let deadline = std::time::Instant::now() + Duration::from_secs(8);
        loop {
            match proto_read_byte(port, deadline, rx)? {
                Some(0x06) => return Ok(()),
                Some(0x15) => break,
                Some(0x18) => return Err("接收方取消了传输".into()),
                Some(_) => {}
                None => break,
            }
        }
    }
    Err("发送 EOT 后未收到 ACK".into())
}

enum XFrame {
    Data { seq: u8, data: Vec<u8>, ok: bool },
    Eot,
    Cancel,
}

fn xmodem_read_frame(
    port: &mut dyn serialport::SerialPort,
    rx: &Receiver<Cmd>,
    timeout_ms: u64,
    use_crc: bool,
) -> Result<Option<XFrame>, String> {
    let deadline = std::time::Instant::now() + Duration::from_millis(timeout_ms);
    loop {
        let b = match proto_read_byte(port, deadline, rx)? {
            Some(b) => b,
            None => return Ok(None),
        };
        if b == 0x04 {
            return Ok(Some(XFrame::Eot));
        }
        if b == 0x18 {
            return Ok(Some(XFrame::Cancel));
        }
        if b != 0x01 && b != 0x02 {
            continue;
        }
        let block_size = if b == 0x02 { 1024 } else { 128 };
        let tail = 2 + block_size + if use_crc { 2 } else { 1 };
        let mut rest = vec![0u8; tail];
        let read_deadline = std::time::Instant::now() + Duration::from_secs(2);
        for slot in rest.iter_mut() {
            match proto_read_byte(port, read_deadline, rx)? {
                Some(x) => *slot = x,
                None => return Ok(Some(XFrame::Data { seq: 0, data: Vec::new(), ok: false })),
            }
        }
        let seq = rest[0];
        let comp = rest[1];
        let data = rest[2..2 + block_size].to_vec();
        let ok = comp == 255u8.wrapping_sub(seq)
            && if use_crc {
                let got = u16::from_be_bytes([rest[2 + block_size], rest[3 + block_size]]);
                crc16_xmodem(&data) == got
            } else {
                let sum = data.iter().fold(0u8, |a, &x| a.wrapping_add(x));
                sum == rest[2 + block_size]
            };
        return Ok(Some(XFrame::Data { seq, data, ok }));
    }
}

fn xmodem_send(
    port: &mut dyn serialport::SerialPort,
    params: &Value,
    rx: &Receiver<Cmd>,
    out: &UnboundedSender<String>,
) -> Result<Value, String> {
    let file = params.get("file").and_then(|x| x.as_str()).unwrap_or("").trim().to_string();
    if file.is_empty() {
        return Err("请选择要发送的文件".into());
    }
    let data = std::fs::read(&file).map_err(|e| format!("读取本地文件失败：{}", e))?;
    if data.is_empty() {
        return Err("不能发送空文件".into());
    }
    let block_size = if params.get("block").and_then(|x| x.as_u64()).unwrap_or(128) == 1024 { 1024 } else { 128 };
    let mode = "xmodem_send";
    let wait_deadline = std::time::Instant::now() + Duration::from_secs(35);
    let mut use_crc = true;
    let mut handshook = false;
    loop {
        match proto_read_byte(port, wait_deadline, rx)? {
            Some(b'C') => { use_crc = true; handshook = true; break; }
            Some(0x15) => { use_crc = false; handshook = true; break; }
            Some(0x18) => return Err("接收方取消了传输".into()),
            Some(_) => {}
            None => break,
        }
    }
    if !handshook {
        return Err("等待接收方握手超时（未收到 C 或 NAK）".into());
    }
    let blocks = (data.len() + block_size - 1) / block_size;
    for i in 0..blocks {
        proto_cmd_check(rx)?;
        let seq = ((i + 1) & 0xFF) as u8;
        let chunk = &data[i * block_size..((i + 1) * block_size).min(data.len())];
        let pkt = xmodem_packet(seq, chunk, block_size, use_crc);
        xmodem_send_packet(port, rx, &pkt)?;
        let done = ((i + 1) * block_size).min(data.len()) as u64;
        if i % 4 == 0 || i + 1 == blocks {
            proto_emit(out, mode, "progress", json!({"done":done,"total":data.len() as u64,"blocks":i + 1,"blockCount":blocks,"name":PathBuf::from(&file).file_name().map(|x| x.to_string_lossy().to_string()).unwrap_or_default(),"crc":use_crc}));
        }
    }
    xmodem_send_eot(port, rx)?;
    Ok(json!({"file":file,"size":data.len(),"blocks":blocks,"crc":use_crc}))
}

fn xmodem_recv(
    port: &mut dyn serialport::SerialPort,
    params: &Value,
    rx: &Receiver<Cmd>,
    out: &UnboundedSender<String>,
) -> Result<Value, String> {
    let dir = proto_dir(params);
    std::fs::create_dir_all(&dir).map_err(|e| format!("创建保存目录失败：{}", e))?;
    let path = dir.join(format!("xmodem-{}.bin", epoch_secs()));
    let mode = "xmodem_recv";
    let mut file: Option<File> = None;
    let mut expected: u8 = 2;
    let mut bytes = 0u64;
    let mut blocks = 0u64;
    let mut last_c = std::time::Instant::now() - Duration::from_secs(2);
    let handshake_deadline = std::time::Instant::now() + Duration::from_secs(35);
    loop {
        proto_cmd_check(rx)?;
        if file.is_none() {
            if std::time::Instant::now() >= handshake_deadline {
                return Err("等待发送方超时（未收到数据包）".into());
            }
            if last_c.elapsed() >= Duration::from_secs(1) {
                proto_write(port, &[b'C'])?;
                last_c = std::time::Instant::now();
            }
        }
        let frame = xmodem_read_frame(port, rx, if file.is_none() { 250 } else { 15000 }, true)?;
        match frame {
            None => {
                if file.is_some() {
                    proto_write(port, &[0x15])?;
                }
                continue;
            }
            Some(XFrame::Cancel) => return Err("发送方取消了传输".into()),
            Some(XFrame::Eot) => {
                if file.is_some() {
                    proto_write(port, &[0x06])?;
                    break;
                }
                return Err("发送方提前结束传输".into());
            }
            Some(XFrame::Data { seq, data, ok }) => {
                if !ok || (seq != 1 && file.is_none()) {
                    proto_write(port, &[0x15])?;
                    continue;
                }
                if file.is_none() {
                    if seq == 1 {
                        let mut f = File::create(&path).map_err(|e| format!("创建输出文件失败：{}", e))?;
                        f.write_all(&data).map_err(|e| e.to_string())?;
                        bytes += data.len() as u64;
                        blocks = 1;
                        expected = 2;
                        file = Some(f);
                        proto_write(port, &[0x06])?;
                        proto_emit(out, mode, "progress", json!({"done":bytes,"blocks":blocks,"name":path.file_name().map(|x| x.to_string_lossy().to_string()).unwrap_or_default()}));
                    } else {
                        proto_write(port, &[0x15])?;
                    }
                } else if seq == expected {
                    if let Some(f) = file.as_mut() {
                        f.write_all(&data).map_err(|e| e.to_string())?;
                    }
                    bytes += data.len() as u64;
                    blocks += 1;
                    expected = expected.wrapping_add(1);
                    proto_write(port, &[0x06])?;
                    if blocks % 4 == 0 {
                        proto_emit(out, mode, "progress", json!({"done":bytes,"blocks":blocks,"name":path.file_name().map(|x| x.to_string_lossy().to_string()).unwrap_or_default()}));
                    }
                } else if seq == expected.wrapping_sub(1) {
                    proto_write(port, &[0x06])?;
                } else {
                    proto_write(port, &[0x15])?;
                }
            }
        }
    }
    if let Some(f) = file.as_mut() {
        let _ = f.flush();
    }
    Ok(json!({"path":path.to_string_lossy(),"size":bytes,"blocks":blocks}))
}

fn ymodem_send_block0(
    port: &mut dyn serialport::SerialPort,
    rx: &Receiver<Cmd>,
    payload: &[u8],
) -> Result<(), String> {
    let mut buf = vec![0u8; 128];
    let n = payload.len().min(128);
    buf[..n].copy_from_slice(&payload[..n]);
    let pkt = xmodem_packet(0, &buf, 128, true);
    xmodem_send_packet(port, rx, &pkt)
}

fn ymodem_wait_c(
    port: &mut dyn serialport::SerialPort,
    rx: &Receiver<Cmd>,
    timeout_ms: u64,
) -> Result<bool, String> {
    let deadline = std::time::Instant::now() + Duration::from_millis(timeout_ms);
    loop {
        match proto_read_byte(port, deadline, rx)? {
            Some(b'C') => return Ok(true),
            Some(0x15) => continue,
            Some(0x18) => return Err("接收方取消了传输".into()),
            Some(_) => {}
            None => return Ok(false),
        }
    }
}

fn ymodem_send(
    port: &mut dyn serialport::SerialPort,
    params: &Value,
    rx: &Receiver<Cmd>,
    out: &UnboundedSender<String>,
) -> Result<Value, String> {
    let file = params.get("file").and_then(|x| x.as_str()).unwrap_or("").trim().to_string();
    if file.is_empty() {
        return Err("请选择要发送的文件".into());
    }
    let data = std::fs::read(&file).map_err(|e| format!("读取本地文件失败：{}", e))?;
    if data.is_empty() {
        return Err("不能发送空文件".into());
    }
    let mode = "ymodem_send";
    if !ymodem_wait_c(port, rx, 35000)? {
        return Err("等待接收方握手超时（未收到 C）".into());
    }
    let fname = proto_safe_name(PathBuf::from(&file).file_name().map(|x| x.to_string_lossy().to_string()).unwrap_or_else(|| "file.bin".into()).as_str());
    let mut info = Vec::new();
    info.extend_from_slice(fname.as_bytes());
    info.push(0);
    let meta = format!("{} 0 100644", data.len());
    info.extend_from_slice(meta.as_bytes());
    info.push(0);
    ymodem_send_block0(port, rx, &info)?;
    if !ymodem_wait_c(port, rx, 10000)? {
        return Err("接收方未继续请求数据".into());
    }
    let block_size = 1024usize;
    let blocks = (data.len() + block_size - 1) / block_size;
    for i in 0..blocks {
        proto_cmd_check(rx)?;
        let seq = ((i + 1) & 0xFF) as u8;
        let chunk = &data[i * block_size..((i + 1) * block_size).min(data.len())];
        let pkt = xmodem_packet(seq, chunk, block_size, true);
        xmodem_send_packet(port, rx, &pkt)?;
        let done = ((i + 1) * block_size).min(data.len()) as u64;
        if i % 4 == 0 || i + 1 == blocks {
            proto_emit(out, mode, "progress", json!({"done":done,"total":data.len() as u64,"blocks":i + 1,"blockCount":blocks,"name":fname}));
        }
    }
    xmodem_send_eot(port, rx)?;
    if ymodem_wait_c(port, rx, 6000)? {
        let empty = [0u8; 128];
        let pkt = xmodem_packet(0, &empty, 128, true);
        for _ in 0..3 {
            proto_write(port, &pkt)?;
            let deadline = std::time::Instant::now() + Duration::from_millis(2500);
            let mut acked = false;
            loop {
                match proto_read_byte(port, deadline, rx)? {
                    Some(0x06) => { acked = true; break; }
                    Some(0x18) => return Err("接收方取消了传输".into()),
                    Some(_) => {}
                    None => break,
                }
            }
            if acked { break; }
        }
    }
    Ok(json!({"file":file,"name":fname,"size":data.len(),"blocks":blocks}))
}

fn parse_ymodem_header(data: &[u8]) -> Option<(String, u64)> {
    let end = data.iter().position(|b| *b == 0).unwrap_or(data.len());
    let name = String::from_utf8_lossy(&data[..end]).trim().to_string();
    if name.is_empty() {
        return None;
    }
    let rest = if end + 1 < data.len() { &data[end + 1..] } else { &[][..] };
    let rest_end = rest.iter().position(|b| *b == 0).unwrap_or(rest.len());
    let meta = String::from_utf8_lossy(&rest[..rest_end]);
    let size = meta.split_whitespace().next().and_then(|x| x.parse::<u64>().ok()).unwrap_or(0);
    Some((proto_safe_name(&name), size))
}

fn ymodem_recv(
    port: &mut dyn serialport::SerialPort,
    params: &Value,
    rx: &Receiver<Cmd>,
    out: &UnboundedSender<String>,
) -> Result<Value, String> {
    let dir = proto_dir(params);
    std::fs::create_dir_all(&dir).map_err(|e| format!("创建保存目录失败：{}", e))?;
    let mode = "ymodem_recv";
    let mut files_out: Vec<String> = Vec::new();
    let mut total_bytes = 0u64;
    let mut seq_sent = std::time::Instant::now() - Duration::from_secs(2);
    let start_deadline = std::time::Instant::now() + Duration::from_secs(40);
    loop {
        proto_cmd_check(rx)?;
        if files_out.is_empty() && std::time::Instant::now() >= start_deadline {
            return Err("等待发送方超时（未收到文件）".into());
        }
        if seq_sent.elapsed() >= Duration::from_secs(1) {
            proto_write(port, &[b'C'])?;
            seq_sent = std::time::Instant::now();
        }
        let frame = xmodem_read_frame(port, rx, 1000, true)?;
        let header = match frame {
            None => continue,
            Some(XFrame::Cancel) => return Err("发送方取消了传输".into()),
            Some(XFrame::Eot) => {
                proto_write(port, &[0x06])?;
                if !files_out.is_empty() {
                    break;
                }
                continue;
            }
            Some(XFrame::Data { seq, data, ok }) => {
                if !ok || seq != 0 {
                    proto_write(port, &[0x15])?;
                    continue;
                }
                if data.first().copied().unwrap_or(0) == 0 {
                    proto_write(port, &[0x06])?;
                    break;
                }
                match parse_ymodem_header(&data) {
                    Some(h) => h,
                    None => {
                        proto_write(port, &[0x15])?;
                        continue;
                    }
                }
            }
        };
        let (name, expect_size) = header;
        let path = dir.join(&name);
        proto_write(port, &[0x06])?;
        proto_write(port, &[b'C'])?;
        let mut f = File::create(&path).map_err(|e| format!("创建文件 {} 失败：{}", name, e))?;
        let mut expected: u8 = 1;
        let mut got = 0u64;
        loop {
            proto_cmd_check(rx)?;
            match xmodem_read_frame(port, rx, 15000, true)? {
                None => { proto_write(port, &[0x15])?; }
                Some(XFrame::Cancel) => return Err("发送方取消了传输".into()),
                Some(XFrame::Eot) => {
                    proto_write(port, &[0x06])?;
                    break;
                }
                Some(XFrame::Data { seq, data, ok }) => {
                    if !ok {
                        proto_write(port, &[0x15])?;
                        continue;
                    }
                    if seq == expected {
                        let want = if expect_size > 0 {
                            (expect_size - got).min(data.len() as u64) as usize
                        } else {
                            data.len()
                        };
                        if want > 0 {
                            f.write_all(&data[..want]).map_err(|e| e.to_string())?;
                            got += want as u64;
                        }
                        expected = expected.wrapping_add(1);
                        proto_write(port, &[0x06])?;
                        proto_emit(out, mode, "progress", json!({"done":got,"total":expect_size,"name":name,"files":files_out.len() + 1}));
                    } else if seq == expected.wrapping_sub(1) {
                        proto_write(port, &[0x06])?;
                    } else {
                        proto_write(port, &[0x15])?;
                    }
                }
            }
        }
        let _ = f.flush();
        total_bytes += got;
        files_out.push(path.to_string_lossy().to_string());
        seq_sent = std::time::Instant::now() - Duration::from_secs(2);
    }
    Ok(json!({"dir":dir.to_string_lossy(),"files":files_out,"count":files_out.len(),"size":total_bytes}))
}

fn parse_modbus_values(params: &Value) -> Vec<u16> {
    match params.get("values") {
        Some(Value::Array(arr)) => arr
            .iter()
            .filter_map(|v| {
                v.as_u64()
                    .map(|x| x as u16)
                    .or_else(|| v.as_str().and_then(|s| parse_u16(s)))
            })
            .collect(),
        Some(Value::String(s)) => s
            .split(|c: char| c == ',' || c == ' ' || c == ';' || c == '\n' || c == '\t')
            .filter(|x| !x.trim().is_empty())
            .filter_map(|x| parse_u16(x.trim()))
            .collect(),
        Some(Value::Number(n)) => n.as_u64().map(|x| vec![x as u16]).unwrap_or_default(),
        _ => Vec::new(),
    }
}

fn parse_u16(s: &str) -> Option<u16> {
    let t = s.trim();
    if let Some(h) = t.strip_prefix("0x").or_else(|| t.strip_prefix("0X")) {
        u16::from_str_radix(h, 16).ok()
    } else {
        t.parse::<u16>().ok()
    }
}

fn drain_port(port: &mut dyn serialport::SerialPort, rx: &Receiver<Cmd>) -> Result<(), String> {
    let end = std::time::Instant::now() + Duration::from_millis(45);
    loop {
        match proto_read_byte(port, end, rx)? {
            Some(_) => {}
            None => return Ok(()),
        }
    }
}

fn modbus_rtu(
    port: &mut dyn serialport::SerialPort,
    params: &Value,
    rx: &Receiver<Cmd>,
    out: &UnboundedSender<String>,
) -> Result<Value, String> {
    let unit = params.get("unit").and_then(|x| x.as_u64()).unwrap_or(1) as u8;
    if unit == 0 || unit > 247 {
        return Err("从站地址应为 1–247".into());
    }
    let func_raw = params.get("function").and_then(|x| x.as_str()).unwrap_or("read_holding").to_lowercase();
    let address = params.get("address").and_then(|x| x.as_u64()).unwrap_or(0) as u16;
    let count_param = params.get("count").and_then(|x| x.as_u64()).unwrap_or(1) as u16;
    let timeout_ms = params.get("timeout").and_then(|x| x.as_u64()).unwrap_or(800).clamp(150, 10000);
    let values = parse_modbus_values(params);
    let func: u8 = match func_raw.as_str() {
        "read_coils" | "coils" | "01" | "1" => 1,
        "read_discrete" | "discrete" | "02" | "2" => 2,
        "read_holding" | "holding" | "03" | "3" => 3,
        "read_input" | "input" | "04" | "4" => 4,
        "write_single" | "single" | "06" | "6" => 6,
        "write_multiple" | "multiple" | "16" | "0x10" => 16,
        _ => return Err(format!("不支持的 Modbus 功能码：{}", func_raw)),
    };
    let mut pdu: Vec<u8> = vec![unit, func, (address >> 8) as u8, (address & 0xFF) as u8];
    match func {
        1 | 2 => {
            let count = count_param.clamp(1, 2000);
            pdu.push((count >> 8) as u8);
            pdu.push((count & 0xFF) as u8);
        }
        3 | 4 => {
            let count = count_param.clamp(1, 125);
            pdu.push((count >> 8) as u8);
            pdu.push((count & 0xFF) as u8);
        }
        6 => {
            if values.is_empty() {
                return Err("写单个寄存器需要提供 value".into());
            }
            let v = *values.last().unwrap();
            pdu.push((v >> 8) as u8);
            pdu.push((v & 0xFF) as u8);
        }
        16 => {
            if values.is_empty() {
                return Err("写多个寄存器需要提供 values".into());
            }
            if values.len() > 123 {
                return Err("一次最多写 123 个寄存器".into());
            }
            let cnt = values.len() as u16;
            pdu.push((cnt >> 8) as u8);
            pdu.push((cnt & 0xFF) as u8);
            pdu.push((values.len() * 2) as u8);
            for v in &values {
                pdu.push((v >> 8) as u8);
                pdu.push((v & 0xFF) as u8);
            }
        }
        _ => {}
    }
    let crc = crc16_modbus(&pdu);
    pdu.push((crc & 0xFF) as u8);
    pdu.push((crc >> 8) as u8);
    drain_port(port, rx)?;
    proto_emit(out, "modbus", "progress", json!({"msg":"已发送请求，等待从站响应","request":proto_hex(&pdu)}));
    proto_write(port, &pdu)?;
    let deadline = std::time::Instant::now() + Duration::from_millis(timeout_ms);
    let mut resp: Vec<u8> = Vec::new();
    let mut need: Option<usize> = None;
    loop {
        if let Some(n) = need {
            if resp.len() >= n {
                break;
            }
        }
        match proto_read_byte(port, deadline, rx)? {
            Some(b) => resp.push(b),
            None => {
                if resp.is_empty() {
                    return Err(format!("Modbus 响应超时（{} ms）", timeout_ms));
                }
                break;
            }
        }
        if resp.len() >= 2 && need.is_none() {
            let fc = resp[1];
            if fc & 0x80 != 0 {
                need = Some(5);
            } else if matches!(fc, 1 | 2 | 3 | 4) {
                if resp.len() >= 3 {
                    need = Some(3 + resp[2] as usize + 2);
                }
            } else if matches!(fc, 6 | 16) {
                need = Some(8);
            } else {
                need = Some(resp.len());
            }
        }
    }
    if resp.len() < 5 {
        return Err(format!("Modbus 响应不完整：{}", proto_hex(&resp)));
    }
    let n = resp.len();
    let got_crc = u16::from_le_bytes([resp[n - 2], resp[n - 1]]);
    if crc16_modbus(&resp[..n - 2]) != got_crc {
        return Err(format!("Modbus CRC 校验失败：{}", proto_hex(&resp)));
    }
    if resp[0] != unit {
        return Err(format!("Modbus 从站地址不匹配：期望 {}，收到 {}", unit, resp[0]));
    }
    let rfc = resp[1];
    if rfc & 0x80 != 0 {
        let code = resp[2];
        let desc = match code {
            1 => "非法功能码",
            2 => "非法数据地址",
            3 => "非法数据值",
            4 => "从站设备故障",
            5 => "确认",
            6 => "从站设备忙",
            8 => "存储奇偶校验错误",
            10 => "网关路径不可用",
            11 => "网关目标设备响应失败",
            _ => "未知异常",
        };
        return Err(format!("Modbus 异常响应 0x{:02X}：{}", code, desc));
    }
    let mut result = json!({
        "unit":unit,"function":func,"address":address,
        "request":proto_hex(&pdu),"response":proto_hex(&resp),
        "bytes":resp.len()
    });
    match rfc {
        1 | 2 => {
            let bc = *resp.get(2).unwrap_or(&0) as usize;
            let mut bits = Vec::new();
            for i in 0..count_param.min(2000) as usize {
                let byte = resp.get(3 + i / 8).copied().unwrap_or(0);
                bits.push(((byte >> (i % 8)) & 1) != 0);
            }
            result["bits"] = json!(bits);
            result["byteCount"] = json!(bc);
        }
        3 | 4 => {
            let bc = *resp.get(2).unwrap_or(&0) as usize;
            let mut regs = Vec::new();
            let mut i = 0;
            while i + 1 < bc && 3 + i + 1 < resp.len() - 2 {
                let idx = 3 + i;
                regs.push(((resp[idx] as u16) << 8) | resp[idx + 1] as u16);
                i += 2;
            }
            result["registers"] = json!(regs);
            result["values"] = json!(regs);
            result["byteCount"] = json!(bc);
        }
        6 => {
            let v = ((resp[4] as u16) << 8) | resp[5] as u16;
            result["value"] = json!(v);
            result["values"] = json!([v]);
        }
        16 => {
            let v = ((resp[4] as u16) << 8) | resp[5] as u16;
            result["written"] = json!(v);
        }
        _ => {}
    }
    Ok(result)
}

fn run_proto(
    mode: &str,
    params: &Value,
    port: &mut dyn serialport::SerialPort,
    rx: &Receiver<Cmd>,
    out: &UnboundedSender<String>,
) -> bool {
    let r = match mode {
        "xmodem_send" => xmodem_send(port, params, rx, out),
        "xmodem_recv" => xmodem_recv(port, params, rx, out),
        "ymodem_send" => ymodem_send(port, params, rx, out),
        "ymodem_recv" => ymodem_recv(port, params, rx, out),
        "modbus" | "modbus_rtu" => modbus_rtu(port, params, rx, out),
        _ => Err(format!("不支持的串口协议：{}", mode)),
    };
    match r {
        Ok(v) => {
            let mut extra = v;
            if let Some(obj) = extra.as_object_mut() {
                obj.insert("msg".into(), json!("协议传输完成"));
            }
            proto_emit(out, mode, "done", extra);
            false
        }
        Err(e) if e == PROTO_CANCEL => {
            if mode.starts_with("xmodem") || mode.starts_with("ymodem") {
                let _ = proto_write(port, &[0x18, 0x18]);
            }
            proto_emit(out, mode, "canceled", json!({"msg":"已取消协议操作"}));
            false
        }
        Err(e) if e == PROTO_CLOSED => true,
        Err(e) => {
            proto_emit(out, mode, "error", json!({"msg":e}));
            false
        }
    }
}
