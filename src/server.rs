use crate::serial::{self as serial_mod, SerialCfg};
use crate::ssh::{self as ssh_mod, ConnectCfg};
use crate::util::*;
use crate::win::WindowCtl;
use axum::extract::ws::{Message, WebSocket, WebSocketUpgrade};
use axum::extract::{Path as AxPath, Query, State};
use axum::http::{header, StatusCode};
use axum::response::{IntoResponse, Response};
use axum::routing::{any, get, post};
use axum::{Json, Router};
use base64::engine::general_purpose::STANDARD as B64;
use base64::Engine;
use futures_util::{SinkExt, StreamExt};
use rust_embed::RustEmbed;
use serde_json::{json, Value};
use std::collections::HashMap;
use std::net::{TcpStream, ToSocketAddrs};
use std::sync::atomic::Ordering;
use std::sync::{Arc, Mutex, OnceLock};
use std::time::Duration;

#[derive(RustEmbed)]
#[folder = "ui/"]
struct Assets;

#[derive(Clone)]
pub struct AppState {
    pub window: Arc<WindowCtl>,
    pub api: Arc<OnceLock<crate::api::Api>>,
    pub port: u16,
}

impl AppState {
    fn api(&self) -> crate::api::Api {
        self.api
            .get_or_init(|| Arc::new(Mutex::new(crate::api::ApiState::new(self.port))))
            .clone()
    }
}

pub async fn serve(port: u16, window: Arc<WindowCtl>, ready: tokio::sync::oneshot::Sender<u16>) {
    let listener = match tokio::net::TcpListener::bind(("127.0.0.1", port)).await {
        Ok(l) => l,
        Err(_) => tokio::net::TcpListener::bind(("127.0.0.1", 0)).await.unwrap(),
    };
    let actual = listener.local_addr().map(|a| a.port()).unwrap_or(port);
    let app = Router::new()
        .route("/ws", any(ws_handler))
        .route("/localinfo", get(localinfo))
        .route("/serial/ports", get(serial_ports))
        .route("/serial/log/clear", get(serial_log_clear))
        .route("/protect", get(protect))
        .route("/unprotect", get(unprotect))
        .route("/readclipboard", get(readclipboard))
        .route("/pickfolder", get(pickfolder))
        .route("/pickfile", get(pickfile))
        .route("/pickfiles", get(pickfiles))
        .route("/pickapkfolder", get(pickapkfolder))
        .route("/listapks", get(listapks))
        .route("/openfolder", get(openfolder))
        .route("/openurl", get(openurl))
        .route("/update/check", post(update_check))
        .route("/update/install", post(update_install))
        .route("/update/progress", get(update_progress))
        .route("/update/restart", post(update_restart))
        .route("/testconn", get(testconn))
        .route("/testproxy", get(testproxy))
        .route("/probe", get(probe))
        .route("/probe/batch", post(probe_batch))
        .route("/uiapi/config", get(uiapi_get).post(uiapi_post))
        .route("/adb/devices", get(adb_devices))
        .route("/adb/api", post(adb_api))
        .route("/adb/screenshot", get(adb_screenshot))
        .route("/adb/scrcpy_snap", get(adb_scrcpy_snap))
        .route("/adb/upload", post(adb_upload))
        .route("/adb/icon", get(adb_icon))
        .route("/adb/shell/ws", any(adb_shell_ws))
        .route("/local/shell/ws", any(local_shell_ws))
        .route("/adb/open", get(adb_open))
        .route("/adb/open-shell", get(adb_open_shell))
        .route("/adb/ui/poll", get(adb_ui_poll))
        .route("/auxwin/{id}/{*rest}", any(aux_win_route))
        .route("/api/{*rest}", any(api_route))
        .route("/mcp", any(mcp_route))
        .route("/win/{*rest}", any(win_route))
        .fallback(asset)
        .with_state(AppState {
            window,
            api: Arc::new(OnceLock::new()),
            port: actual,
        });
    let _ = ready.send(actual);
    let _ = axum::serve(listener, app).await;
}

async fn ws_handler(ws: WebSocketUpgrade, State(st): State<AppState>) -> impl IntoResponse {
    ws.on_upgrade(move |socket| ws_conn(socket, st))
}

enum Active {
    None,
    Ssh(std::sync::mpsc::Sender<ssh_mod::Cmd>),
    Serial(std::sync::mpsc::Sender<serial_mod::Cmd>),
}

async fn ws_conn(socket: WebSocket, _st: AppState) {
    let (mut sink, mut stream) = socket.split();
    let (out_tx, mut out_rx) = tokio::sync::mpsc::unbounded_channel::<String>();
    let writer = tokio::spawn(async move {
        while let Some(s) = out_rx.recv().await {
            if sink.send(Message::Text(s.into())).await.is_err() {
                break;
            }
        }
    });

    let mut active = Active::None;
    while let Some(Ok(msg)) = stream.next().await {
        let text = match msg {
            Message::Text(t) => t.to_string(),
            Message::Binary(b) => String::from_utf8_lossy(&b).to_string(),
            Message::Close(_) => break,
            _ => continue,
        };
        let v: Value = match serde_json::from_str(&text) {
            Ok(v) => v,
            Err(_) => continue,
        };
        let t = v["t"].as_str().unwrap_or("");
        match t {
            "connect" => {
                let cfg = ConnectCfg {
                    host: s(&v, "host"),
                    port: n(&v, "port", 22) as u16,
                    user: s(&v, "user"),
                    pass: s(&v, "pass"),
                    key: s(&v, "key"),
                    proxytype: s(&v, "proxytype"),
                    proxyhost: s(&v, "proxyhost"),
                    proxyport: n(&v, "proxyport", 0) as u16,
                    proxyuser: s(&v, "proxyuser"),
                    proxypass: s(&v, "proxypass"),
                    jumphost: s(&v, "jumphost"),
                    jumpport: n(&v, "jumpport", 22) as u16,
                    jumpuser: s(&v, "jumpuser"),
                    jumppass: s(&v, "jumppass"),
                    jumpkey: s(&v, "jumpkey"),
                };
                let tx = ssh_mod::spawn(cfg, out_tx.clone());
                active = Active::Ssh(tx);
            }
            "disconnect" => match &active {
                Active::Ssh(tx) => {
                    let _ = tx.send(ssh_mod::Cmd::Disconnect);
                }
                Active::Serial(tx) => {
                    let _ = tx.send(serial_mod::Cmd::Close);
                }
                _ => {}
            },
            "serial_open" => {
                let cfg = SerialCfg {
                    port: s(&v, "port"),
                    baud: n(&v, "baud", 1_500_000) as u32,
                    data_bits: n(&v, "dataBits", 8) as u8,
                    parity: {
                        let p = s(&v, "parity");
                        if p.is_empty() { "none".into() } else { p }
                    },
                    stop: {
                        let p = s(&v, "stop");
                        if p.is_empty() { "1".into() } else { p }
                    },
                    flow: {
                        let p = s(&v, "flow");
                        if p.is_empty() { "none".into() } else { p }
                    },
                    log_dir: s(&v, "logDir"),
                    log_enabled: b(&v, "logEnabled", true),
                    log_rx: b(&v, "logRx", true),
                    log_tx: b(&v, "logTx", true),
                    log_hex: b(&v, "logHex", false),
                };
                let tx = serial_mod::spawn(cfg, out_tx.clone());
                active = Active::Serial(tx);
            }
            "serial_input" => {
                if let Active::Serial(tx) = &active {
                    if let Ok(data) = B64.decode(s(&v, "b")) {
                        let _ = tx.send(serial_mod::Cmd::Input(data));
                    }
                }
            }
            "serial_log_text" => {
                if let Active::Serial(tx) = &active {
                    let dir = s(&v, "dir");
                    if let Ok(data) = B64.decode(s(&v, "b")) {
                        let _ = tx.send(serial_mod::Cmd::LogText(dir, data));
                    }
                }
            }
            "serial_log_cfg" => {
                if let Active::Serial(tx) = &active {
                    let cfg = SerialCfg {
                        log_dir: s(&v, "logDir"),
                        log_enabled: b(&v, "logEnabled", true),
                        log_rx: b(&v, "logRx", true),
                        log_tx: b(&v, "logTx", true),
                        log_hex: b(&v, "logHex", false),
                        ..Default::default()
                    };
                    let _ = tx.send(serial_mod::Cmd::LogCfg(cfg));
                }
            }
            "serial_log_clear" => {
                if let Active::Serial(tx) = &active {
                    let _ = tx.send(serial_mod::Cmd::LogClear);
                }
            }
            "serial_line" => {
                if let Active::Serial(tx) = &active {
                    let _ = tx.send(serial_mod::Cmd::Line {
                        dtr: v.get("dtr").and_then(|x| x.as_bool()),
                        rts: v.get("rts").and_then(|x| x.as_bool()),
                        pulse_break: b(&v, "break", false),
                    });
                }
            }
            "serial_proto" => {
                if let Active::Serial(tx) = &active {
                    let mode = s(&v, "mode");
                    let mut params = v.clone();
                    if let Some(obj) = params.as_object_mut() {
                        obj.remove("t");
                    }
                    if mode.trim().is_empty() {
                        let _ = out_tx.send(json!({"t":"serial_proto","mode":"","state":"error","msg":"未指定串口协议"}).to_string());
                    } else {
                        let _ = tx.send(serial_mod::Cmd::Proto { mode, params });
                    }
                } else {
                    let _ = out_tx.send(json!({"t":"serial_proto","mode":s(&v,"mode"),"state":"error","msg":"当前不是串口会话"}).to_string());
                }
            }
            "serial_proto_cancel" => {
                if let Active::Serial(tx) = &active {
                    let _ = tx.send(serial_mod::Cmd::ProtoCancel);
                }
            }
            "input" => {
                if let Active::Ssh(tx) = &active {
                    let b = s(&v, "b");
                    if b.len() < 900 {
                        if let Ok(data) = B64.decode(b) {
                            let _ = tx.send(ssh_mod::Cmd::Input(data));
                        }
                    }
                }
            }
            "cmd" => {
                if let Active::Ssh(tx) = &active {
                    let mut line = s(&v, "line");
                    line.push('\r');
                    let _ = tx.send(ssh_mod::Cmd::Input(line.into_bytes()));
                }
            }
            "resize" => {
                if let Active::Ssh(tx) = &active {
                    let _ = tx.send(ssh_mod::Cmd::Resize(
                        n(&v, "cols", 120) as u32,
                        n(&v, "rows", 32) as u32,
                    ));
                }
            }
            "fwd_start" => {
                let id = s(&v, "id");
                let mode = {
                    let m = s(&v, "mode");
                    if m.is_empty() { "local".to_string() } else { m }
                };
                let bind_host = s(&v, "bind_host");
                let lport = n(&v, "listen_port", n(&v, "lport", 0)) as u16;
                let mut target_host = s(&v, "target_host");
                if target_host.is_empty() { target_host = s(&v, "rhost"); }
                let rport = n(&v, "target_port", n(&v, "rport", 0)) as u16;
                if id.trim().is_empty() || lport == 0 || (mode != "dynamic" && rport == 0) {
                    let _ = out_tx.send(json!({"t":"fwd","id":id,"state":"error","msg":"端口或参数无效"}).to_string());
                } else if let Active::Ssh(tx) = &active {
                    let _ = tx.send(ssh_mod::Cmd::ForwardStart { id, mode, bind_host, listen_port: lport, target_host, target_port: rport });
                } else {
                    let _ = out_tx.send(json!({"t":"fwd","id":id,"state":"error","msg":"当前不是 SSH 会话"}).to_string());
                }
            }
            "fwd_stop" => {
                if let Active::Ssh(tx) = &active {
                    let _ = tx.send(ssh_mod::Cmd::ForwardStop { id: s(&v, "id") });
                }
            }
            "ls" | "tree" => {
                if let Active::Ssh(tx) = &active {
                    let p = s(&v, "path");
                    let _ = tx.send(ssh_mod::Cmd::Ls(
                        if p.is_empty() { "/".into() } else { p },
                        t == "tree",
                    ));
                }
            }
            "read" => {
                if let Active::Ssh(tx) = &active {
                    let _ = tx.send(ssh_mod::Cmd::Read(s(&v, "path")));
                }
            }
            "write" => {
                if let Active::Ssh(tx) = &active {
                    let _ = tx.send(ssh_mod::Cmd::Write(s(&v, "path"), s(&v, "text")));
                }
            }
            "mkdir" => {
                if let Active::Ssh(tx) = &active {
                    let _ = tx.send(ssh_mod::Cmd::Mkdir(s(&v, "path")));
                }
            }
            "rename" => {
                if let Active::Ssh(tx) = &active {
                    let _ = tx.send(ssh_mod::Cmd::Rename(s(&v, "from"), s(&v, "to")));
                }
            }
            "chmod" => {
                if let Active::Ssh(tx) = &active {
                    let _ = tx.send(ssh_mod::Cmd::Chmod(s(&v, "path"), n(&v, "mode", 0o644) as u32));
                }
            }
            "remove" => {
                if let Active::Ssh(tx) = &active {
                    let _ = tx.send(ssh_mod::Cmd::Remove(s(&v, "path")));
                }
            }
            "copy" => {
                if let Active::Ssh(tx) = &active {
                    let _ = tx.send(ssh_mod::Cmd::Copy(
                        s(&v, "from"),
                        s(&v, "to"),
                        n(&v, "mode", 0) != 0,
                    ));
                }
            }
            "put" => {
                if let Active::Ssh(tx) = &active {
                    if let Ok(data) = B64.decode(s(&v, "b")) {
                        let _ = tx.send(ssh_mod::Cmd::Put(
                            s(&v, "path"),
                            data,
                            b(&v, "first", false),
                            b(&v, "last", false),
                        ));
                    }
                }
            }
            "get" => {
                if let Active::Ssh(tx) = &active {
                    let _ = tx.send(ssh_mod::Cmd::Get(s(&v, "path")));
                }
            }
            "savefile" => {
                if let Active::Ssh(tx) = &active {
                    let rate = v.get("rate").and_then(|x| x.as_u64()).unwrap_or(0);
                    ssh_mod::set_xfer_rate(rate);
                    let _ = tx.send(ssh_mod::Cmd::SaveFile {
                        id: s(&v, "id"),
                        path: s(&v, "path"),
                        dest: s(&v, "dest"),
                    });
                }
            }
            "savedir" => {
                if let Active::Ssh(tx) = &active {
                    let rate = v.get("rate").and_then(|x| x.as_u64()).unwrap_or(0);
                    ssh_mod::set_xfer_rate(rate);
                    let _ = tx.send(ssh_mod::Cmd::SaveDir {
                        id: s(&v, "id"),
                        path: s(&v, "path"),
                        dest: s(&v, "dest"),
                    });
                }
            }
            "setxferrate" => {
                let rate = v.get("rate").and_then(|x| x.as_u64()).unwrap_or(0);
                ssh_mod::set_xfer_rate(rate);
            }
            "exists" => {
                if let Active::Ssh(tx) = &active {
                    let _ = tx.send(ssh_mod::Cmd::Exists(s(&v, "path")));
                }
            }
            "stat" => {
                if let Active::Ssh(tx) = &active {
                    let _ = tx.send(ssh_mod::Cmd::Stat(s(&v, "path")));
                }
            }
            "promote" => {
                if let Active::Ssh(tx) = &active {
                    let _ = tx.send(ssh_mod::Cmd::Promote(s(&v, "from"), s(&v, "to")));
                }
            }
            "refreshstats" => {
                if let Active::Ssh(tx) = &active {
                    let _ = tx.send(ssh_mod::Cmd::RefreshStats);
                }
            }
            "kill" => {
                if let Active::Ssh(tx) = &active {
                    let _ = tx.send(ssh_mod::Cmd::Kill(n(&v, "pid", 0) as i32));
                }
            }
            "cancelxfer" => {
                if let Active::Ssh(tx) = &active {
                    let _ = tx.send(ssh_mod::Cmd::CancelXfer { id: s(&v, "id") });
                }
            }
            _ => {}
        }
    }
    match &active {
        Active::Ssh(tx) => {
            let _ = tx.send(ssh_mod::Cmd::Disconnect);
        }
        Active::Serial(tx) => {
            let _ = tx.send(serial_mod::Cmd::Close);
        }
        _ => {}
    }
    writer.abort();
}

fn s(v: &Value, k: &str) -> String {
    v.get(k).and_then(|x| x.as_str()).unwrap_or("").to_string()
}
fn n(v: &Value, k: &str, d: i64) -> i64 {
    v.get(k).and_then(|x| x.as_i64()).unwrap_or_else(|| {
        v.get(k)
            .and_then(|x| x.as_str())
            .and_then(|s| s.parse().ok())
            .unwrap_or(d)
    })
}
fn b(v: &Value, k: &str, d: bool) -> bool {
    match v.get(k) {
        Some(Value::Bool(x)) => *x,
        Some(Value::Number(x)) => x.as_i64().unwrap_or(0) != 0,
        Some(Value::String(x)) => x == "1" || x == "true",
        _ => d,
    }
}

async fn asset(uri: axum::http::Uri) -> Response {
    let path = uri.path().trim_start_matches('/');
    let path = if path.is_empty() { "index.html" } else { path };
    match Assets::get(path) {
        Some(f) => {
            let mime = mime_for(path);
            ([(header::CONTENT_TYPE, mime)], f.data.into_owned()).into_response()
        }
        None => (StatusCode::NOT_FOUND, "Not Found").into_response(),
    }
}

fn mime_for(path: &str) -> &'static str {
    if path.ends_with(".js") {
        "application/javascript; charset=utf-8"
    } else if path.ends_with(".css") {
        "text/css; charset=utf-8"
    } else if path.ends_with(".html") {
        "text/html; charset=utf-8"
    } else if path.ends_with(".svg") {
        "image/svg+xml"
    } else if path.ends_with(".png") {
        "image/png"
    } else if path.ends_with(".ico") {
        "image/x-icon"
    } else if path.ends_with(".json") {
        "application/json; charset=utf-8"
    } else if path.ends_with(".woff2") {
        "font/woff2"
    } else {
        "application/octet-stream"
    }
}

async fn localinfo() -> Json<Value> {
    let up = std::env::var("USERPROFILE").unwrap_or_default();
    let dl = if up.is_empty() {
        String::new()
    } else {
        format!("{}\\Downloads", up)
    };
    Json(json!({"userprofile":up,"downloads":dl}))
}

async fn serial_ports() -> Json<Value> {
    Json(serial_mod::ports_json())
}

async fn serial_log_clear(Query(q): Query<HashMap<String, String>>) -> Json<Value> {
    let port = q.get("port").cloned().unwrap_or_default();
    let dir = q.get("dir").cloned().unwrap_or_default();
    let ok = serial_mod::clear_log(&port, &dir);
    Json(json!({"ok":ok}))
}

async fn protect(Query(q): Query<HashMap<String, String>>) -> Json<Value> {
    let text = q.get("text").cloned().unwrap_or_default();
    match dpapi_protect(&text) {
        Some(d) => Json(json!({"ok":1,"data":d})),
        None => Json(json!({"ok":0,"msg":"加密失败"})),
    }
}

async fn unprotect(Query(q): Query<HashMap<String, String>>) -> Json<Value> {
    let data = q.get("data").cloned().unwrap_or_default();
    match dpapi_unprotect(&data) {
        Some(t) => Json(json!({"ok":1,"text":t})),
        None => Json(json!({"ok":0,"msg":"解密失败"})),
    }
}

async fn readclipboard() -> Json<Value> {
    match clipboard_read() {
        Some(text) => Json(json!({"ok":1,"text":text})),
        None => Json(json!({"ok":0,"msg":"剪贴板为空、正被占用或不是文本"})),
    }
}

async fn pickfolder(Query(q): Query<HashMap<String, String>>) -> Json<Value> {
    let init = q.get("init").cloned().unwrap_or_default();
    let mut d = rfd::FileDialog::new();
    if !init.is_empty() && std::path::Path::new(&init).is_dir() {
        d = d.set_directory(init);
    }
    match d.pick_folder() {
        Some(p) => Json(json!({"ok":1,"path":p.to_string_lossy()})),
        None => Json(json!({"ok":0,"path":""})),
    }
}

async fn pickfile(Query(q): Query<HashMap<String, String>>) -> Json<Value> {
    let init = q.get("init").cloned().unwrap_or_default();
    let mut d = rfd::FileDialog::new();
    if !init.is_empty() && std::path::Path::new(&init).is_dir() {
        d = d.set_directory(init);
    }
    let exts: Vec<&str> = q
        .get("ext")
        .map(|s| s.split(',').map(|x| x.trim()).filter(|x| !x.is_empty()).collect())
        .unwrap_or_default();
    if !exts.is_empty() {
        let label = exts.iter().map(|e| e.to_uppercase()).collect::<Vec<_>>().join(" / ");
        d = d.add_filter(&label, &exts);
    }
    match d.pick_file() {
        Some(p) => Json(json!({"ok":1,"path":p.to_string_lossy()})),
        None => Json(json!({"ok":0,"path":""})),
    }
}

async fn pickfiles(Query(q): Query<HashMap<String, String>>) -> Json<Value> {
    let init = q.get("init").cloned().unwrap_or_default();
    let mut d = rfd::FileDialog::new();
    if !init.is_empty() && std::path::Path::new(&init).is_dir() {
        d = d.set_directory(init);
    }
    let exts: Vec<&str> = q
        .get("ext")
        .map(|s| s.split(',').map(|x| x.trim()).filter(|x| !x.is_empty()).collect())
        .unwrap_or_default();
    if !exts.is_empty() {
        let label = exts.iter().map(|e| e.to_uppercase()).collect::<Vec<_>>().join(" / ");
        d = d.add_filter(&label, &exts);
    }
    let files = d.pick_files().unwrap_or_default();
    let paths: Vec<String> = files.into_iter().map(|p| p.to_string_lossy().to_string()).collect();
    Json(json!({"ok": if paths.is_empty() { 0 } else { 1 }, "paths": paths}))
}

fn collect_apk_files(dir: &std::path::Path, depth: usize, out: &mut Vec<String>) {
    if depth > 12 {
        return;
    }
    let rd = match std::fs::read_dir(dir) {
        Ok(r) => r,
        Err(_) => return,
    };
    let mut entries: Vec<std::path::PathBuf> = rd
        .filter_map(|e| e.ok().map(|x| x.path()))
        .collect();
    entries.sort_by_key(|p| p.to_string_lossy().to_lowercase());
    for p in entries {
        if p.is_dir() {
            collect_apk_files(&p, depth + 1, out);
        } else {
            let is_apk = p
                .extension()
                .and_then(|e| e.to_str())
                .map(|e| e.eq_ignore_ascii_case("apk"))
                .unwrap_or(false);
            if is_apk {
                out.push(p.to_string_lossy().to_string());
            }
        }
    }
}

async fn pickapkfolder(Query(q): Query<HashMap<String, String>>) -> Json<Value> {
    let init = q.get("init").cloned().unwrap_or_default();
    let mut d = rfd::FileDialog::new();
    if !init.is_empty() && std::path::Path::new(&init).is_dir() {
        d = d.set_directory(init);
    }
    match d.pick_folder() {
        Some(dir) => {
            let mut files = Vec::new();
            collect_apk_files(&dir, 0, &mut files);
            Json(json!({
                "ok": 1,
                "path": dir.to_string_lossy(),
                "files": files
            }))
        }
        None => Json(json!({"ok": 0, "path": "", "files": []})),
    }
}

async fn listapks(Query(q): Query<HashMap<String, String>>) -> Json<Value> {
    let dir = q.get("dir").cloned().unwrap_or_default();
    let p = std::path::Path::new(&dir);
    if dir.is_empty() || !p.is_dir() {
        return Json(json!({"ok": 0, "files": [], "error": "目录不存在或无法读取"}));
    }
    let mut files = Vec::new();
    collect_apk_files(p, 0, &mut files);
    Json(json!({"ok": 1, "files": files}))
}

async fn openfolder(Query(q): Query<HashMap<String, String>>) -> Json<Value> {
    let path = q.get("path").cloned().unwrap_or_default();
    if path.is_empty() {
        return Json(json!({"ok":0,"msg":"路径为空"}));
    }
    match std::process::Command::new("explorer").arg(&path).spawn() {
        Ok(_) => Json(json!({"ok":1})),
        Err(e) => Json(json!({"ok":0,"msg":e.to_string()})),
    }
}

async fn openurl(Query(q): Query<HashMap<String, String>>) -> Json<Value> {
    let url = q.get("url").cloned().unwrap_or_default();
    if !(url.starts_with("https://") || url.starts_with("http://")) {
        return Json(json!({"ok":0,"msg":"地址无效"}));
    }
    match std::process::Command::new("explorer").arg(&url).spawn() {
        Ok(_) => Json(json!({"ok":1})),
        Err(e) => Json(json!({"ok":0,"msg":e.to_string()})),
    }
}

fn update_proxy(v: &Value) -> crate::update::ProxyCfg {
    v.get("proxy")
        .cloned()
        .and_then(|x| serde_json::from_value(x).ok())
        .unwrap_or_default()
}

async fn update_check(Json(v): Json<Value>) -> Json<Value> {
    let proxy = update_proxy(&v);
    let r = tokio::task::spawn_blocking(move || crate::update::check(&proxy))
        .await
        .unwrap_or_else(|e| Err(e.to_string()));
    match r {
        Ok(x) => Json(json!({
            "ok": true,
            "skipped": x.skipped,
            "reason": x.reason,
            "info": x.info
        })),
        Err(e) => Json(json!({"ok":false,"error":e})),
    }
}

async fn update_install(Json(v): Json<Value>) -> Json<Value> {
    let proxy = update_proxy(&v);
    let r = tokio::task::spawn_blocking(move || {
        let c = crate::update::check(&proxy)?;
        if c.skipped {
            return Err("无法访问 GitHub".to_string());
        }
        let info = c.info.ok_or_else(|| "当前没有可用更新".to_string())?;
        if !info.available {
            return Err("当前已是最新版本".to_string());
        }
        let path = crate::update::download(&info, &proxy)?;
        Ok(json!({"version": info.latest_label, "size": std::fs::metadata(&path).map(|m| m.len()).unwrap_or(0)}))
    })
    .await
    .unwrap_or_else(|e| Err(e.to_string()));
    match r {
        Ok(x) => Json(json!({"ok":true,"result":x})),
        Err(e) => Json(json!({"ok":false,"error":e})),
    }
}

async fn update_progress() -> Json<Value> {
    let p = crate::update::progress();
    Json(json!({
        "ok": true,
        "state": p.state,
        "total": p.total,
        "downloaded": p.downloaded,
        "speed": p.speed,
        "error": p.error
    }))
}

async fn update_restart() -> Json<Value> {
    let path = match crate::update::take_pending() {
        Some(p) => p,
        None => return Json(json!({"ok":false,"error":"尚未下载更新"})),
    };
    match crate::update::launch_installer(&path) {
        Ok(_) => {
            std::thread::spawn(|| {
                std::thread::sleep(Duration::from_millis(900));
                std::process::exit(0);
            });
            Json(json!({"ok":true}))
        }
        Err(e) => {
            crate::update::set_pending(path);
            Json(json!({"ok":false,"error":e}))
        }
    }
}

async fn testconn(Query(q): Query<HashMap<String, String>>) -> Json<Value> {
    let cfg = ConnectCfg {
        host: q.get("host").cloned().unwrap_or_default(),
        port: q.get("port").and_then(|x| x.parse().ok()).unwrap_or(22),
        user: q.get("user").cloned().unwrap_or_else(|| "root".into()),
        pass: q.get("pass").cloned().unwrap_or_default(),
        key: q.get("key").cloned().unwrap_or_default(),
        proxytype: q.get("proxytype").cloned().unwrap_or_default(),
        proxyhost: q.get("proxyhost").cloned().unwrap_or_default(),
        proxyport: q.get("proxyport").and_then(|x| x.parse().ok()).unwrap_or(0),
        proxyuser: q.get("proxyuser").cloned().unwrap_or_default(),
        proxypass: q.get("proxypass").cloned().unwrap_or_default(),
        jumphost: q.get("jumphost").cloned().unwrap_or_default(),
        jumpport: q.get("jumpport").and_then(|x| x.parse().ok()).unwrap_or(22),
        jumpuser: q.get("jumpuser").cloned().unwrap_or_default(),
        jumppass: q.get("jumppass").cloned().unwrap_or_default(),
        jumpkey: q.get("jumpkey").cloned().unwrap_or_default(),
    };
    let r = tokio::task::spawn_blocking(move || test_ssh(cfg))
        .await
        .unwrap_or_else(|e| Err(e.to_string()));
    match r {
        Ok(m) => Json(json!({"ok":1,"msg":m})),
        Err(e) => Json(json!({"ok":0,"msg":e})),
    }
}

fn test_ssh(cfg: ConnectCfg) -> Result<String, String> {
    let tcp = crate::ssh::connect_transport_for_test(&cfg)?;
    let mut sess = ssh2::Session::new().map_err(|e| e.to_string())?;
    sess.set_tcp_stream(tcp);
    crate::ssh::set_hostkey_pref(&sess);
    sess.handshake().map_err(|e| format!("SSH 握手失败：{}", e))?;
    crate::ssh::authenticate(&mut sess, &cfg.user, &cfg.pass, &cfg.key)?;
    if !sess.authenticated() {
        return Err("身份验证失败".into());
    }
    Ok("连接成功，SSH 握手与身份验证均已通过".into())
}

async fn testproxy(Query(q): Query<HashMap<String, String>>) -> Json<Value> {
    let host = q.get("host").cloned().unwrap_or_default();
    let port = q.get("port").and_then(|x| x.parse::<u16>().ok()).unwrap_or(0);
    let addr = format!("{}:{}", host, port);
    let r = addr
        .to_socket_addrs()
        .ok()
        .and_then(|mut a| a.next())
        .map(|a| TcpStream::connect_timeout(&a, Duration::from_secs(8)));
    match r {
        Some(Ok(_)) => Json(json!({"ok":1,"msg":"代理端口已连通"})),
        Some(Err(e)) => Json(json!({"ok":0,"msg":format!("连接失败：{}", e)})),
        None => Json(json!({"ok":0,"msg":"无法解析代理地址"})),
    }
}

async fn probe(Query(q): Query<HashMap<String, String>>) -> Json<Value> {
    let cfg = ConnectCfg {
        host: q.get("host").cloned().unwrap_or_default(),
        port: q.get("port").and_then(|x| x.parse().ok()).unwrap_or(0),
        proxytype: q.get("proxytype").cloned().unwrap_or_default(),
        proxyhost: q.get("proxyhost").cloned().unwrap_or_default(),
        proxyport: q.get("proxyport").and_then(|x| x.parse().ok()).unwrap_or(0),
        proxyuser: q.get("proxyuser").cloned().unwrap_or_default(),
        proxypass: q.get("proxypass").cloned().unwrap_or_default(),
        ..Default::default()
    };
    let r = tokio::task::spawn_blocking(move || crate::ssh::probe_for_test(&cfg))
        .await
        .unwrap_or_else(|e| Err(e.to_string()));
    match r {
        Ok(_) => Json(json!({"ok":1,"msg":"端口可达"})),
        Err(e) => Json(json!({"ok":0,"msg":e})),
    }
}

async fn probe_batch(Json(payload): Json<Value>) -> Json<Value> {
    let items = payload
        .get("items")
        .and_then(|v| v.as_array())
        .cloned()
        .unwrap_or_default();
    let sem = Arc::new(tokio::sync::Semaphore::new(32));
    let mut tasks = Vec::with_capacity(items.len());
    for item in items {
        let host = item
            .get("host")
            .and_then(|v| v.as_str())
            .unwrap_or("")
            .trim()
            .to_string();
        let port = match item.get("port") {
            Some(Value::Number(n)) => n.as_u64().unwrap_or(0).min(65535) as u16,
            Some(Value::String(s)) => s.trim().parse::<u16>().unwrap_or(0),
            _ => 0,
        };
        if host.is_empty() || port == 0 {
            tasks.push(tokio::spawn(async { false }));
            continue;
        }
        let str_val = |k: &str| {
            item.get(k)
                .and_then(|v| v.as_str())
                .unwrap_or("")
                .to_string()
        };
        let proxy_port = match item.get("proxyport") {
            Some(Value::Number(n)) => n.as_u64().unwrap_or(0).min(65535) as u16,
            Some(Value::String(s)) => s.trim().parse::<u16>().unwrap_or(0),
            _ => 0,
        };
        let cfg = ConnectCfg {
            host,
            port,
            proxytype: str_val("proxytype"),
            proxyhost: str_val("proxyhost"),
            proxyport: proxy_port,
            proxyuser: str_val("proxyuser"),
            proxypass: str_val("proxypass"),
            ..Default::default()
        };
        let sem2 = sem.clone();
        tasks.push(tokio::spawn(async move {
            let _permit = sem2.acquire_owned().await;
            tokio::task::spawn_blocking(move || crate::ssh::probe_for_test(&cfg).is_ok())
                .await
                .unwrap_or(false)
        }));
    }
    let mut results = Vec::with_capacity(tasks.len());
    for (i, task) in tasks.into_iter().enumerate() {
        let ok = task.await.unwrap_or(false);
        results.push(json!({"i": i, "ok": if ok {1} else {0}}));
    }
    Json(json!({"results": results}))
}

async fn uiapi_get(State(st): State<AppState>) -> Json<Value> {
    let api_ref = st.api();
    let api = api_ref.lock().unwrap();
    let age = if api.snap.is_some() {
        now_ms().saturating_sub(api.snap_ms)
    } else {
        0
    };
    Json(json!({"ok":true,"config":api.cfg_json(true),"snapshotAge":age}))
}

async fn uiapi_post(State(st): State<AppState>, Json(payload): Json<Value>) -> Json<Value> {
    let api_ref = st.api();
    let mut api = api_ref.lock().unwrap();
    api.apply(&payload);
    Json(json!({"ok":true,"config":api.cfg_json(true)}))
}

async fn api_route(
    State(st): State<AppState>,
    method: axum::http::Method,
    uri: axum::http::Uri,
    headers: axum::http::HeaderMap,
    body: axum::body::Bytes,
) -> Response {
    let parsed: Option<Value> = if body.is_empty() {
        None
    } else {
        serde_json::from_slice(&body).ok()
    };
    let token = headers
        .get("x-api-token")
        .and_then(|v| v.to_str().ok())
        .unwrap_or("")
        .to_string();
    let m = method.as_str().to_string();
    let api = st.api();
    let (status, text) = crate::api::handle(
        &api,
        &m,
        uri.path(),
        uri.query().unwrap_or(""),
        &token,
        parsed.as_ref(),
    )
    .await;
    (
        StatusCode::from_u16(status).unwrap_or(StatusCode::OK),
        [(header::CONTENT_TYPE, "application/json; charset=utf-8")],
        text,
    )
        .into_response()
}

async fn mcp_route(
    State(st): State<AppState>,
    method: axum::http::Method,
    headers: axum::http::HeaderMap,
    body: axum::body::Bytes,
) -> Response {
    let parsed: Option<Value> = serde_json::from_slice(&body).ok();
    let token = headers
        .get("x-api-token")
        .and_then(|v| v.to_str().ok())
        .unwrap_or("")
        .to_string();
    let api = st.api();
    let (status, text) = crate::api::handle_mcp(&api, method.as_str(), &token, parsed.as_ref()).await;
    let code = StatusCode::from_u16(status).unwrap_or(StatusCode::OK);
    if text.is_empty() {
        return code.into_response();
    }
    (
        code,
        [(header::CONTENT_TYPE, "application/json; charset=utf-8")],
        text,
    )
        .into_response()
}

async fn win_route(
    State(st): State<AppState>,
    AxPath(rest): AxPath<String>,
) -> Json<Value> {
    let hwnd = st.window.hwnd.load(Ordering::SeqCst);
    let rest = rest.trim_start_matches('/');
    let ok = st.window.action(hwnd, rest);
    Json(json!({"ok":if ok {1} else {0}}))
}

async fn adb_devices() -> Json<Value> {
    let r = tokio::task::spawn_blocking(|| crate::adb::dispatch(&json!({"action":"devices"})))
        .await
        .unwrap_or_else(|e| json!({"ok":false, "error": e.to_string()}));
    Json(r)
}

async fn adb_api(Json(v): Json<Value>) -> Json<Value> {
    let r = tokio::task::spawn_blocking(move || crate::adb::dispatch(&v))
        .await
        .unwrap_or_else(|e| json!({"ok":false, "error": e.to_string()}));
    Json(r)
}

async fn adb_screenshot(Query(q): Query<HashMap<String, String>>) -> Response {
    let serial = q.get("serial").cloned().unwrap_or_default();
    let r = tokio::task::spawn_blocking(move || crate::adb::screenshot(&serial)).await;
    match r {
        Ok(Ok(bytes)) => (
            [(header::CONTENT_TYPE, "image/png"), (header::CACHE_CONTROL, "no-store")],
            bytes,
        )
            .into_response(),
        Ok(Err(e)) => {
            let body = serde_json::to_string(&json!({"ok":false, "error":e})).unwrap_or_default();
            (StatusCode::BAD_GATEWAY, [(header::CONTENT_TYPE, "application/json; charset=utf-8")], body).into_response()
        }
        Err(e) => {
            let body = serde_json::to_string(&json!({"ok":false, "error":e.to_string()})).unwrap_or_default();
            (StatusCode::INTERNAL_SERVER_ERROR, [(header::CONTENT_TYPE, "application/json; charset=utf-8")], body).into_response()
        }
    }
}

async fn adb_scrcpy_snap(Query(q): Query<HashMap<String, String>>) -> Response {
    let serial = q.get("serial").cloned().unwrap_or_default();
    let r = tokio::task::spawn_blocking(move || crate::adb::scrcpy_snapshot_bmp(&serial)).await;
    match r {
        Ok(Some(bytes)) => (
            [(header::CONTENT_TYPE, "image/bmp"), (header::CACHE_CONTROL, "no-store")],
            bytes,
        )
            .into_response(),
        _ => StatusCode::NOT_FOUND.into_response(),
    }
}

async fn adb_upload(Query(q): Query<HashMap<String, String>>, body: axum::body::Body) -> Json<Value> {
    use tokio::io::AsyncWriteExt;
    let serial = q.get("serial").cloned().unwrap_or_default();
    let remote = q.get("remote").cloned().unwrap_or_default();
    if serial.trim().is_empty() || remote.trim().is_empty() {
        return Json(json!({"ok":false, "error":"缺少设备或目标路径"}));
    }
    let tmp_dir = crate::adb::tools_dir().join("upload");
    let _ = std::fs::create_dir_all(&tmp_dir);
    let stamp = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_millis())
        .unwrap_or(0);
    let rnd: u32 = rand::random();
    let local = tmp_dir.join(format!("u{}_{}.tmp", stamp, rnd));
    let mut file = match tokio::fs::File::create(&local).await {
        Ok(f) => f,
        Err(e) => return Json(json!({"ok":false, "error": format!("无法创建临时文件：{}", e)})),
    };
    let mut stream = body.into_data_stream();
    let mut total: u64 = 0;
    while let Some(chunk) = stream.next().await {
        match chunk {
            Ok(bytes) => {
                if let Err(e) = file.write_all(&bytes).await {
                    let _ = tokio::fs::remove_file(&local).await;
                    return Json(json!({"ok":false, "error": format!("写入失败：{}", e)}));
                }
                total += bytes.len() as u64;
            }
            Err(e) => {
                let _ = tokio::fs::remove_file(&local).await;
                return Json(json!({"ok":false, "error": format!("接收失败：{}", e)}));
            }
        }
    }
    let _ = file.flush().await;
    drop(file);
    if total == 0 {
        let _ = tokio::fs::remove_file(&local).await;
    }
    let local_s = local.to_string_lossy().to_string();
    let res = tokio::task::spawn_blocking(move || {
        let r = crate::adb::dispatch(&json!({"action":"file", "op":"push", "serial": serial, "local": local_s, "remote": remote}));
        let _ = std::fs::remove_file(&local);
        r
    })
    .await
    .unwrap_or_else(|e| json!({"ok":false, "error": e.to_string()}));
    Json(res)
}

async fn adb_icon(Query(q): Query<HashMap<String, String>>) -> Response {
    let serial = q.get("serial").cloned().unwrap_or_default();
    let pkg = q.get("pkg").cloned().unwrap_or_default();
    let path_hint = q.get("path").cloned().unwrap_or_default();
    let r = tokio::task::spawn_blocking(move || crate::adb::icon(&serial, &pkg, &path_hint)).await;
    match r {
        Ok(Ok((bytes, mime))) => (
            [(header::CONTENT_TYPE, mime), (header::CACHE_CONTROL, "public, max-age=3600")],
            bytes,
        )
            .into_response(),
        _ => (StatusCode::NOT_FOUND, [(header::CACHE_CONTROL, "no-store")], Vec::<u8>::new()).into_response(),
    }
}

async fn adb_shell_ws(ws: WebSocketUpgrade, Query(q): Query<HashMap<String, String>>) -> impl IntoResponse {
    let serial = q.get("serial").cloned().unwrap_or_default();
    ws.on_upgrade(move |socket| crate::adb::shell_ws(socket, serial))
}

async fn local_shell_ws(ws: WebSocketUpgrade, Query(q): Query<HashMap<String, String>>) -> impl IntoResponse {
    let cols = q.get("cols").and_then(|s| s.parse::<i16>().ok()).unwrap_or(120);
    let rows = q.get("rows").and_then(|s| s.parse::<i16>().ok()).unwrap_or(30);
    ws.on_upgrade(move |socket| crate::localterm::local_shell_ws(socket, cols, rows))
}

async fn adb_open(State(st): State<AppState>, Query(q): Query<HashMap<String, String>>) -> Json<Value> {
    let serial = q.get("serial").cloned().unwrap_or_default();
    let theme = q.get("theme").cloned().unwrap_or_else(|| "dark".into());
    Json(crate::adb::open_main_window(st.port, &serial, &theme))
}

async fn adb_open_shell(Query(q): Query<HashMap<String, String>>) -> Json<Value> {
    let serial = q.get("serial").cloned().unwrap_or_default();
    let model = q.get("model").cloned().unwrap_or_default();
    if serial.trim().is_empty() {
        return Json(json!({"ok":false, "error":"缺少设备序列号"}));
    }
    Json(crate::adb::queue_shell_open(serial.trim(), model.trim()))
}

async fn adb_ui_poll() -> Json<Value> {
    Json(crate::adb::poll_ui_requests())
}

async fn aux_win_route(AxPath((id, rest)): AxPath<(String, String)>) -> Json<Value> {
    let rest = rest.trim_start_matches('/');
    let ok = crate::win::aux_action(&id, rest);
    Json(json!({"ok": if ok {1} else {0}}))
}
