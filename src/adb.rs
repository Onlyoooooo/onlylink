use axum::extract::ws::{Message, WebSocket};
use base64::engine::general_purpose::STANDARD as B64;
use base64::Engine;
use futures_util::{SinkExt, StreamExt};
use serde_json::{json, Value};
use std::collections::{HashMap, HashSet};
use std::io::{Read, Write};
use std::net::{TcpStream, ToSocketAddrs, UdpSocket};
use std::os::windows::io::AsRawHandle;
use std::os::windows::process::CommandExt;
use std::path::{Path, PathBuf};
use std::process::{Child, Command, Stdio};
use std::sync::atomic::{AtomicBool, AtomicU64, AtomicUsize, Ordering};
use std::sync::{Arc, Mutex, OnceLock};
use std::time::{Duration, Instant, SystemTime, UNIX_EPOCH};
use windows_sys::Win32::Foundation::{CloseHandle, HWND, INVALID_HANDLE_VALUE, POINT, RECT};
use windows_sys::Win32::System::Diagnostics::ToolHelp::{
    CreateToolhelp32Snapshot, Process32FirstW, Process32NextW, PROCESSENTRY32W, TH32CS_SNAPPROCESS,
};
use windows_sys::Win32::System::JobObjects::{
    AssignProcessToJobObject, CreateJobObjectW, JobObjectExtendedLimitInformation,
    SetInformationJobObject, TerminateJobObject, JOBOBJECT_EXTENDED_LIMIT_INFORMATION,
    JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE,
};
use windows_sys::Win32::System::Threading::{
    GetExitCodeProcess, OpenProcess, QueryFullProcessImageNameW, TerminateProcess,
    PROCESS_QUERY_LIMITED_INFORMATION, PROCESS_TERMINATE,
};
use windows_sys::Win32::Graphics::Gdi::{
    BitBlt, CreateCompatibleDC, CreateDIBSection, DeleteDC, DeleteObject, GetDC, ReleaseDC, ScreenToClient, SelectObject,
    BITMAPINFO, BITMAPINFOHEADER, DIB_RGB_COLORS, SRCCOPY,
};
use windows_sys::Win32::UI::WindowsAndMessaging::{
    AdjustWindowRectEx, FindWindowW, GetClientRect, GetCursorPos, GetParent, GetSystemMetrics, GetWindowLongPtrW, GetWindowRect, GetWindowThreadProcessId,
    IsIconic, IsWindow, IsWindowVisible, IsZoomed, SetForegroundWindow, SetParent, SetWindowLongPtrW, SetWindowPos, ShowWindow,
    GWL_EXSTYLE, GWL_STYLE, SWP_FRAMECHANGED, SWP_NOACTIVATE, SWP_NOZORDER, SWP_SHOWWINDOW, SW_HIDE, SW_SHOW,
    WS_CAPTION, WS_CHILD, WS_EX_TOPMOST, WS_MAXIMIZEBOX, WS_MINIMIZEBOX, WS_OVERLAPPEDWINDOW, WS_POPUP, WS_SYSMENU,
    WS_THICKFRAME, WS_VISIBLE,
};

const CREATE_NO_WINDOW: u32 = 0x08000000;

static CHILD_JOB: OnceLock<isize> = OnceLock::new();

fn child_job() -> windows_sys::Win32::Foundation::HANDLE {
    let j = *CHILD_JOB.get_or_init(|| unsafe {
        let h = CreateJobObjectW(std::ptr::null(), std::ptr::null());
        if h.is_null() {
            return 0;
        }
        let mut info: JOBOBJECT_EXTENDED_LIMIT_INFORMATION = std::mem::zeroed();
        info.BasicLimitInformation.LimitFlags = JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE;
        let ok = SetInformationJobObject(
            h,
            JobObjectExtendedLimitInformation,
            &info as *const _ as *const std::ffi::c_void,
            std::mem::size_of::<JOBOBJECT_EXTENDED_LIMIT_INFORMATION>() as u32,
        );
        if ok == 0 {
            CloseHandle(h);
            return 0;
        }
        h as isize
    });
    j as windows_sys::Win32::Foundation::HANDLE
}

fn job_assign_child(child: &Child) {
    job_assign_handle(child.as_raw_handle() as windows_sys::Win32::Foundation::HANDLE);
}

pub(crate) fn job_assign_handle(handle: windows_sys::Win32::Foundation::HANDLE) {
    let job = child_job();
    if job.is_null() || handle.is_null() {
        return;
    }
    unsafe {
        let _ = AssignProcessToJobObject(job, handle);
    }
}

fn kill_private_tools() -> usize {
    let dir = tools_path().to_string_lossy().replace('/', "\\").trim_end_matches('\\').to_lowercase();
    let adb_p = format!("{}\\adb.exe", dir);
    let scrcpy_p = format!("{}\\scrcpy.exe", dir);
    let mut killed = 0usize;
    unsafe {
        let snap = CreateToolhelp32Snapshot(TH32CS_SNAPPROCESS, 0);
        if snap == INVALID_HANDLE_VALUE {
            return 0;
        }
        let mut pe: PROCESSENTRY32W = std::mem::zeroed();
        pe.dwSize = std::mem::size_of::<PROCESSENTRY32W>() as u32;
        let mut ok = Process32FirstW(snap, &mut pe);
        while ok != 0 {
            let raw = &pe.szExeFile;
            let nlen = raw.iter().position(|&c| c == 0).unwrap_or(raw.len());
            let name = String::from_utf16_lossy(&raw[..nlen]);
            if name.eq_ignore_ascii_case("adb.exe") || name.eq_ignore_ascii_case("scrcpy.exe") {
                if let Some(path) = process_image_path(pe.th32ProcessID) {
                    let pl = path.replace('/', "\\").to_lowercase();
                    if pl == adb_p || pl == scrcpy_p {
                        let h = OpenProcess(PROCESS_TERMINATE, 0, pe.th32ProcessID);
                        if !h.is_null() {
                            let _ = TerminateProcess(h, 1);
                            CloseHandle(h);
                            killed += 1;
                        }
                    }
                }
            }
            ok = Process32NextW(snap, &mut pe);
        }
        CloseHandle(snap);
    }
    killed
}

pub fn shutdown_cleanup() {
    if let Some(j) = CHILD_JOB.get() {
        let h = *j as windows_sys::Win32::Foundation::HANDLE;
        if !h.is_null() {
            unsafe {
                let _ = TerminateJobObject(h, 0);
            }
        }
    }
    let n = kill_private_tools();
    if n > 0 {
        crate::log(&format!("shutdown: terminated {} adb/scrcpy child processes", n));
    }
}

const EMBED: &[(&str, &[u8])] = &[
    ("adb.exe", include_bytes!("../vendor-tools/adb.exe")),
    ("AdbWinApi.dll", include_bytes!("../vendor-tools/AdbWinApi.dll")),
    ("AdbWinUsbApi.dll", include_bytes!("../vendor-tools/AdbWinUsbApi.dll")),
    ("scrcpy.exe", include_bytes!("../vendor-tools/scrcpy.exe")),
    ("SDL3.dll", include_bytes!("../vendor-tools/SDL3.dll")),
    ("SDL3_orig.dll", include_bytes!("../vendor-tools/SDL3_orig.dll")),
    ("avcodec-63.dll", include_bytes!("../vendor-tools/avcodec-63.dll")),
    ("avformat-63.dll", include_bytes!("../vendor-tools/avformat-63.dll")),
    ("avutil-61.dll", include_bytes!("../vendor-tools/avutil-61.dll")),
    ("swresample-7.dll", include_bytes!("../vendor-tools/swresample-7.dll")),
    ("libusb-1.0.dll", include_bytes!("../vendor-tools/libusb-1.0.dll")),
    ("scrcpy-server", include_bytes!("../vendor-tools/scrcpy-server")),
];

static TOOLS_INIT: OnceLock<PathBuf> = OnceLock::new();

pub fn tools_path() -> PathBuf {
    let base = std::env::var("LOCALAPPDATA").unwrap_or_else(|_| std::env::temp_dir().to_string_lossy().to_string());
    PathBuf::from(base).join("ONLYLINK").join("tools")
}

pub fn tools_dir() -> PathBuf {
    TOOLS_INIT
        .get_or_init(|| {
            let dir = tools_path();
            let _ = std::fs::create_dir_all(&dir);
            for (name, data) in EMBED {
                let p = dir.join(name);
                let need = match std::fs::metadata(&p) {
                    Ok(m) => m.len() as usize != data.len(),
                    Err(_) => true,
                };
                if need {
                    let _ = std::fs::write(&p, data);
                }
            }
            dir
        })
        .clone()
}

fn adb_exe() -> PathBuf {
    tools_dir().join("adb.exe")
}

fn q(s: &str) -> String {
    format!("'{}'", s.replace('\'', "'\\''"))
}

fn out_text(b: &[u8]) -> String {
    String::from_utf8_lossy(b).to_string()
}

fn run_raw(exe: &Path, args: &[&str], timeout_ms: u64) -> Result<(i32, Vec<u8>, Vec<u8>), String> {
    let mut cmd = Command::new(exe);
    cmd.args(args);
    cmd.stdin(Stdio::null()).stdout(Stdio::piped()).stderr(Stdio::piped());
    cmd.creation_flags(CREATE_NO_WINDOW);
    let mut child = cmd.spawn().map_err(|e| format!("无法启动 {}：{}", exe.display(), e))?;
    job_assign_child(&child);
    let mut so = child.stdout.take().ok_or("stdout unavailable")?;
    let mut se = child.stderr.take().ok_or("stderr unavailable")?;
    let t1 = std::thread::spawn(move || {
        let mut b = Vec::new();
        let _ = so.read_to_end(&mut b);
        b
    });
    let t2 = std::thread::spawn(move || {
        let mut b = Vec::new();
        let _ = se.read_to_end(&mut b);
        b
    });
    let t0 = Instant::now();
    let mut code = -1;
    let mut timed_out = false;
    loop {
        match child.try_wait() {
            Ok(Some(st)) => {
                code = st.code().unwrap_or(-1);
                break;
            }
            Ok(None) => {
                if t0.elapsed().as_millis() as u64 >= timeout_ms {
                    let _ = child.kill();
                    let _ = child.wait();
                    timed_out = true;
                    break;
                }
                std::thread::sleep(Duration::from_millis(15));
            }
            Err(e) => {
                let _ = child.kill();
                return Err(e.to_string());
            }
        }
    }
    let out = t1.join().unwrap_or_default();
    let err = t2.join().unwrap_or_default();
    if timed_out {
        return Err("执行超时".into());
    }
    Ok((code, out, err))
}

fn adb_raw(serial: &str, args: &[&str], timeout_ms: u64) -> Result<(i32, Vec<u8>, Vec<u8>), String> {
    let exe = adb_exe();
    let mut full: Vec<&str> = Vec::new();
    if !serial.is_empty() {
        full.push("-s");
        full.push(serial);
    }
    full.extend_from_slice(args);
    run_raw(&exe, &full, timeout_ms)
}

fn adb_text(serial: &str, args: &[&str], timeout_ms: u64) -> Result<(i32, String, String), String> {
    let (c, o, e) = adb_raw(serial, args, timeout_ms)?;
    Ok((c, out_text(&o), out_text(&e)))
}

#[derive(Clone)]
struct InstallJob {
    token: u64,
    cancel: Arc<AtomicBool>,
}

static INSTALL_JOBS: OnceLock<Mutex<HashMap<String, InstallJob>>> = OnceLock::new();
static INSTALL_JOB_SEQ: AtomicU64 = AtomicU64::new(1);

struct InstallJobGuard {
    serial: String,
    token: u64,
}

impl Drop for InstallJobGuard {
    fn drop(&mut self) {
        if let Some(map) = INSTALL_JOBS.get() {
            if let Ok(mut m) = map.lock() {
                let remove = m.get(&self.serial).map(|j| j.token == self.token).unwrap_or(false);
                if remove {
                    m.remove(&self.serial);
                }
            }
        }
    }
}

fn install_job_begin(serial: &str) -> Result<(u64, Arc<AtomicBool>), String> {
    let map = INSTALL_JOBS.get_or_init(|| Mutex::new(HashMap::new()));
    let mut m = map.lock().map_err(|_| "安装任务状态获取失败".to_string())?;
    if let Some(j) = m.get(serial) {
        if !j.cancel.load(Ordering::SeqCst) {
            return Err("该设备正在安装其他 APK，请先点击「取消安装」或等待完成".into());
        }
    }
    let token = INSTALL_JOB_SEQ.fetch_add(1, Ordering::SeqCst);
    let cancel = Arc::new(AtomicBool::new(false));
    m.insert(serial.to_string(), InstallJob { token, cancel: cancel.clone() });
    Ok((token, cancel))
}

fn install_job_cancel(serial: &str) -> bool {
    let Some(map) = INSTALL_JOBS.get() else { return false; };
    let Ok(m) = map.lock() else { return false; };
    if let Some(j) = m.get(serial) {
        j.cancel.store(true, Ordering::SeqCst);
        return true;
    }
    false
}

fn adb_install_apk(serial: &str, path: &str, timeout_ms: u64) -> Result<(i32, String, String), String> {
    let exe = adb_exe();
    let (token, cancel) = install_job_begin(serial)?;
    let _guard = InstallJobGuard { serial: serial.to_string(), token };
    let full: Vec<&str> = vec!["-s", serial, "install", "-r", path];
    let mut cmd = Command::new(&exe);
    cmd.args(&full);
    cmd.stdin(Stdio::null()).stdout(Stdio::piped()).stderr(Stdio::piped());
    cmd.creation_flags(CREATE_NO_WINDOW);
    let mut child = cmd.spawn().map_err(|e| format!("无法启动 {}：{}", exe.display(), e))?;
    job_assign_child(&child);
    let mut so = child.stdout.take().ok_or("stdout unavailable")?;
    let mut se = child.stderr.take().ok_or("stderr unavailable")?;
    let t1 = std::thread::spawn(move || {
        let mut b = Vec::new();
        let _ = so.read_to_end(&mut b);
        b
    });
    let t2 = std::thread::spawn(move || {
        let mut b = Vec::new();
        let _ = se.read_to_end(&mut b);
        b
    });
    let t0 = Instant::now();
    let mut code = -1;
    let mut cancelled = false;
    let mut timed_out = false;
    loop {
        match child.try_wait() {
            Ok(Some(st)) => {
                code = st.code().unwrap_or(-1);
                break;
            }
            Ok(None) => {
                if cancel.load(Ordering::SeqCst) {
                    let _ = child.kill();
                    let _ = child.wait();
                    cancelled = true;
                    break;
                }
                if t0.elapsed().as_millis() as u64 >= timeout_ms {
                    let _ = child.kill();
                    let _ = child.wait();
                    timed_out = true;
                    break;
                }
                std::thread::sleep(Duration::from_millis(20));
            }
            Err(e) => {
                let _ = child.kill();
                return Err(format!("安装进程异常：{}", e));
            }
        }
    }
    let out = t1.join().unwrap_or_default();
    let err = t2.join().unwrap_or_default();
    if cancelled {
        return Err("已取消安装".into());
    }
    if timed_out {
        return Err("安装超时，已自动终止。请检查设备是否弹出安装确认框、存储空间是否充足或 APK 是否兼容".into());
    }
    Ok((code, out_text(&out), out_text(&err)))
}

fn sh_out(serial: &str, script: &str) -> String {
    match adb_text(serial, &["shell", script], 30000) {
        Ok((_, o, e)) => {
            if o.trim().is_empty() && !e.trim().is_empty() {
                e
            } else {
                o
            }
        }
        Err(e) => e,
    }
}

fn sh_first_line(serial: &str, script: &str) -> String {
    sh_out(serial, script).lines().next().unwrap_or("").trim().to_string()
}

static ROOT_CACHE: OnceLock<Mutex<HashMap<String, String>>> = OnceLock::new();

fn root_mode(serial: &str) -> String {
    let map = ROOT_CACHE.get_or_init(|| Mutex::new(HashMap::new()));
    if let Some(v) = map.lock().unwrap().get(serial) {
        return v.clone();
    }
    let mut mode = String::new();
    let a = sh_out(serial, "su 0 id 2>&1");
    if a.contains("uid=0") {
        mode = "su0".into();
    } else {
        let b = sh_out(serial, "su -c id 2>&1");
        if b.contains("uid=0") {
            mode = "suc".into();
        }
    }
    map.lock().unwrap().insert(serial.to_string(), mode.clone());
    mode
}

fn root_sh(serial: &str, inner: &str) -> (i32, String) {
    let mode = root_mode(serial);
    if mode.is_empty() {
        return (1, "设备未 Root，无权限执行".into());
    }
    let script = if mode == "su0" {
        format!("su 0 sh -c {} 2>&1", q(inner))
    } else {
        format!("su -c {} 2>&1", q(inner))
    };
    match adb_text(serial, &["shell", &script], 60000) {
        Ok((c, o, e)) => (c, format!("{}{}", o, e)),
        Err(e) => (1, e),
    }
}

fn is_err_out(s: &str) -> bool {
    let l = s.to_lowercase();
    l.contains("error") || l.contains("failure") || l.contains("not permitted") || l.contains("permission denied") || l.contains("no such file") || l.contains("not found")
}

fn now_ms() -> u64 {
    SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_millis() as u64).unwrap_or(0)
}

fn now_stamp() -> String {
    chrono::Local::now().format("%Y%m%d_%H%M%S").to_string()
}

fn clean_name(s: &str) -> String {
    s.chars().map(|c| if c.is_ascii_alphanumeric() || c == '_' || c == '-' || c == '.' { c } else { '_' }).collect()
}

fn s(p: &Value, k: &str) -> String {
    p.get(k).and_then(|x| x.as_str()).unwrap_or("").to_string()
}

fn devices() -> Value {
    let out = match adb_text("", &["devices", "-l"], 15000) {
        Ok((_, o, _)) => o,
        Err(e) => return json!({"ok":false, "error":e, "devices":[]}),
    };
    let mut list = Vec::new();
    for line in out.lines() {
        let l = line.trim();
        if l.is_empty() || l.starts_with("List of devices") || l.starts_with("*") {
            continue;
        }
        let toks: Vec<&str> = l.split_whitespace().collect();
        if toks.len() < 2 {
            continue;
        }
        let serial = toks[0].to_string();
        let state = toks[1].to_string();
        let mut model = String::new();
        let mut product = String::new();
        let mut device = String::new();
        for t in &toks[2..] {
            if let Some((k, v)) = t.split_once(':') {
                match k {
                    "model" => model = v.replace('_', " "),
                    "product" => product = v.to_string(),
                    "device" => device = v.to_string(),
                    _ => {}
                }
            }
        }
        let usb = !serial.contains(':');
        let mut ip = String::new();
        if !usb {
            if let Some((h, _)) = serial.rsplit_once(':') {
                ip = h.to_string();
            }
        }
        list.push(json!({
            "serial": serial,
            "state": state,
            "model": model,
            "product": product,
            "device": device,
            "usb": usb,
            "ip": ip
        }));
    }
    json!({"ok":true, "devices":list})
}

fn connect_addr(addr: &str) -> Value {
    let mut a = addr.trim().to_string();
    if a.is_empty() {
        return json!({"ok":false, "error":"地址为空"});
    }
    if !a.contains(':') {
        a.push_str(":5555");
    }
    match adb_text("", &["connect", &a], 12000) {
        Ok((code, o, e)) => {
            let msg = format!("{}{}", o, e).trim().to_string();
            let ok = code == 0 && (msg.contains("connected to") || msg.contains("already connected"));
            let low = msg.to_lowercase();
            let ok = ok && !low.contains("failed") && !low.contains("cannot") && !low.contains("unable");
            json!({"ok":ok, "addr":a, "msg":msg})
        }
        Err(e) => json!({"ok":false, "addr":a, "error":e}),
    }
}

fn disconnect_addr(addr: &str) -> Value {
    let args: Vec<&str> = if addr.is_empty() { vec!["disconnect"] } else { vec!["disconnect", addr] };
    match adb_text("", &args, 8000) {
        Ok((_, o, e)) => json!({"ok":true, "msg":format!("{}{}", o, e).trim()}),
        Err(e) => json!({"ok":false, "error":e}),
    }
}

fn local_ipv4() -> Option<std::net::Ipv4Addr> {
    let sock = UdpSocket::bind("0.0.0.0:0").ok()?;
    sock.connect("8.8.8.8:80").ok()?;
    match sock.local_addr().ok()?.ip() {
        std::net::IpAddr::V4(v4) => Some(v4),
        _ => None,
    }
}

fn find_ip_num(ip: &str) -> u32 {
    ip.split('.').filter_map(|x| x.parse::<u8>().ok()).fold(0u32, |a, b| (a << 8) | (b as u32))
}

fn mdns_adb_candidates() -> Vec<(String, u16)> {
    let mut out: Vec<(String, u16)> = Vec::new();
    if let Ok((_, o, _)) = adb_text("", &["mdns", "services"], 3500) {
        for line in o.lines() {
            let line = line.trim();
            if line.is_empty() { continue; }
            let tok = match line.split_whitespace().last() {
                Some(x) => x,
                None => continue,
            };
            let idx = match tok.rfind(':') {
                Some(i) => i,
                None => continue,
            };
            let ip = match tok[..idx].parse::<std::net::Ipv4Addr>() {
                Ok(v) => v.to_string(),
                Err(_) => continue,
            };
            let port = match tok[idx + 1..].parse::<u16>() {
                Ok(v) if v > 0 => v,
                _ => continue,
            };
            if !out.contains(&(ip.clone(), port)) {
                out.push((ip, port));
            }
        }
    }
    out
}

fn parse_find_extra_ports(p: &Value) -> Vec<u16> {
    let mut out: Vec<u16> = Vec::new();
    let add = |v: &Value, out: &mut Vec<u16>| {
        let n = v
            .as_u64()
            .or_else(|| v.as_str().and_then(|s| s.trim().parse::<u64>().ok()));
        if let Some(n) = n {
            if (1..=65535).contains(&n) {
                let port = n as u16;
                if !out.contains(&port) && out.len() < 24 {
                    out.push(port);
                }
            }
        }
    };
    if let Some(arr) = p.get("ports").and_then(|x| x.as_array()) {
        for v in arr {
            add(v, &mut out);
        }
    }
    if let Some(v) = p.get("port") {
        add(v, &mut out);
    }
    out
}

fn probe_tcp_targets(tasks: Vec<(String, u16)>, timeout_ms: u64) -> (Vec<(String, u16)>, Vec<String>) {
    if tasks.is_empty() {
        return (Vec::new(), Vec::new());
    }
    let tasks = Arc::new(tasks);
    let next = Arc::new(AtomicUsize::new(0));
    let found: Arc<Mutex<Vec<(String, u16)>>> = Arc::new(Mutex::new(Vec::new()));
    let live: Arc<Mutex<Vec<String>>> = Arc::new(Mutex::new(Vec::new()));
    let workers = 96usize.min(tasks.len());
    let mut handles = Vec::new();
    for _ in 0..workers {
        let tasks = tasks.clone();
        let next = next.clone();
        let found = found.clone();
        let live = live.clone();
        handles.push(std::thread::spawn(move || loop {
            let i = next.fetch_add(1, Ordering::Relaxed);
            if i >= tasks.len() {
                break;
            }
            let (ip, port) = &tasks[i];
            let addr = format!("{}:{}", ip, port);
            if let Some(sa) = addr.to_socket_addrs().ok().and_then(|mut x| x.next()) {
                match TcpStream::connect_timeout(&sa, Duration::from_millis(timeout_ms)) {
                    Ok(_) => {
                        found.lock().unwrap().push((ip.clone(), *port));
                        live.lock().unwrap().push(ip.clone());
                    }
                    Err(e) => {
                        let refused = e.kind() == std::io::ErrorKind::ConnectionRefused
                            || e.kind() == std::io::ErrorKind::ConnectionReset
                            || e.kind() == std::io::ErrorKind::ConnectionAborted
                            || matches!(e.raw_os_error(), Some(10061) | Some(10054) | Some(10053));
                        if refused {
                            live.lock().unwrap().push(ip.clone());
                        }
                    }
                }
            }
        }));
    }
    for h in handles {
        let _ = h.join();
    }
    let mut live_ips = live.lock().unwrap().clone();
    live_ips.sort_by_key(|x| find_ip_num(x));
    live_ips.dedup();
    let mut pairs = found.lock().unwrap().clone();
    pairs.sort_by_key(|(ip, port)| (find_ip_num(ip), *port));
    pairs.dedup();
    (pairs, live_ips)
}

fn find_devices(p: &Value) -> Value {
    let local = match local_ipv4() {
        Some(ip) => ip,
        None => return json!({"ok":false, "error":"无法获取本机局域网地址"}),
    };
    let oct = local.octets();
    let mut targets: Vec<String> = Vec::new();
    for i in 1..=254u8 {
        if i == oct[3] {
            continue;
        }
        targets.push(format!("{}.{}.{}.{}", oct[0], oct[1], oct[2], i));
    }
    let mut base_ports: Vec<u16> = vec![5555];
    for port in parse_find_extra_ports(p) {
        if !base_ports.contains(&port) {
            base_ports.push(port);
        }
    }
    let mdns_handle = std::thread::spawn(mdns_adb_candidates);
    let mut tasks: Vec<(String, u16)> = Vec::new();
    for ip in &targets {
        for port in &base_ports {
            tasks.push((ip.clone(), *port));
        }
    }
    let (mut pairs, live_ips) = probe_tcp_targets(tasks, 240);
    if !live_ips.is_empty() {
        let mut ext_ports: Vec<u16> = Vec::new();
        for port in 5555u16..=5585u16 {
            if !base_ports.contains(&port) && !ext_ports.contains(&port) {
                ext_ports.push(port);
            }
        }
        if !ext_ports.is_empty() {
            let mut tasks2: Vec<(String, u16)> = Vec::new();
            for ip in &live_ips {
                for port in &ext_ports {
                    tasks2.push((ip.clone(), *port));
                }
            }
            let (more, _) = probe_tcp_targets(tasks2, 180);
            pairs.extend(more);
        }
    }
    let mdns = mdns_handle.join().unwrap_or_default();
    pairs.extend(mdns);
    pairs.sort_by_key(|(ip, port)| (find_ip_num(ip), *port));
    pairs.dedup();
    let mut seen: HashSet<(String, u16)> = HashSet::new();
    let mut list = Vec::new();
    for (ip, port) in pairs {
        if !seen.insert((ip.clone(), port)) {
            continue;
        }
        let addr = format!("{}:{}", ip, port);
        let r = connect_addr(&addr);
        list.push(json!({
            "ip": ip,
            "port": port,
            "addr": addr,
            "connected": r["ok"].as_bool().unwrap_or(false),
            "msg": r["msg"].as_str().unwrap_or("")
        }));
    }
    json!({"ok":true, "local": local.to_string(), "found": list})
}

fn img_size_fields() -> Vec<String> {
    vec![]
}

static DEVICE_SDK_CACHE: OnceLock<Mutex<HashMap<String, i32>>> = OnceLock::new();
static DEVICE_SIZE_CACHE: OnceLock<Mutex<HashMap<String, (u32, u32)>>> = OnceLock::new();

fn remember_device_sdk(serial: &str, sdk: i32) {
    if serial.is_empty() || sdk <= 0 {
        return;
    }
    let map = DEVICE_SDK_CACHE.get_or_init(|| Mutex::new(HashMap::new()));
    if let Ok(mut g) = map.lock() {
        g.insert(serial.to_string(), sdk);
    }
}

fn cached_device_sdk(serial: &str) -> i32 {
    DEVICE_SDK_CACHE
        .get()
        .and_then(|m| m.lock().ok().and_then(|g| g.get(serial).copied()))
        .unwrap_or(0)
}

fn remember_device_size(serial: &str, width: u32, height: u32) {
    if serial.is_empty() || width < 240 || height < 240 || width > 6000 || height > 6000 {
        return;
    }
    let map = DEVICE_SIZE_CACHE.get_or_init(|| Mutex::new(HashMap::new()));
    if let Ok(mut g) = map.lock() {
        g.insert(serial.to_string(), (width, height));
    }
}

fn cached_device_size(serial: &str) -> (f64, f64) {
    DEVICE_SIZE_CACHE
        .get()
        .and_then(|m| m.lock().ok().and_then(|g| g.get(serial).copied()))
        .map(|(w, h)| (w as f64, h as f64))
        .unwrap_or((0.0, 0.0))
}

fn wm_size(serial: &str) -> Value {
    let out = match adb_text(serial, &["shell", "wm size 2>/dev/null; wm density 2>/dev/null"], 4000) {
        Ok((_, o, e)) => if o.contains("size") || o.contains("density") { o } else { format!("{}{}", o, e) },
        Err(e) => return json!({"ok":false, "error":e}),
    };
    let mut width = 0u32;
    let mut height = 0u32;
    let mut density = 0u32;
    for raw in out.lines() {
        let t = raw.trim();
        if let Some((_, v)) = t.split_once(':') {
            let v = v.trim();
            if t.contains("size") {
                let v = v.replace("Override", "").trim().to_string();
                if let Some((w, h)) = v.split_once('x') {
                    if let (Ok(w), Ok(h)) = (w.trim().parse::<u32>(), h.trim().parse::<u32>()) {
                        width = w;
                        height = h;
                    }
                }
            } else if t.contains("density") {
                density = v.parse().unwrap_or(density);
            }
        }
    }
    remember_device_size(serial, width, height);
    json!({"ok":true, "wm":{"width":width, "height":height, "density":density}})
}

fn qualcomm_soc_marketing(model: &str) -> Option<&'static str> {
    let up = model.trim().to_ascii_uppercase();
    let base = up.split(|c: char| c == '-' || c == ' ' || c == '_' || c == '/').next().unwrap_or("");
    match base {
        "SM8850" => Some("Snapdragon 8 Elite Gen 5"),
        "SM8845" => Some("Snapdragon 8 Gen 5"),
        "SM8750" => Some("Snapdragon 8 Elite"),
        "SM8735" => Some("Snapdragon 8s Gen 4"),
        "SM8635" => Some("Snapdragon 8s Gen 3"),
        "SM8650" => Some("Snapdragon 8 Gen 3"),
        "SM8550" => Some("Snapdragon 8 Gen 2"),
        "SM8475" => Some("Snapdragon 8+ Gen 1"),
        "SM8450" => Some("Snapdragon 8 Gen 1"),
        "SM8350" => Some("Snapdragon 888"),
        "SM8250" => Some("Snapdragon 865"),
        "SM8150" => Some("Snapdragon 855"),
        "SM7675" => Some("Snapdragon 7+ Gen 3"),
        "SM7550" => Some("Snapdragon 7 Gen 3"),
        "SM7475" => Some("Snapdragon 7+ Gen 2"),
        "SM7450" => Some("Snapdragon 7 Gen 1"),
        "SM7435" => Some("Snapdragon 7s Gen 2"),
        "SM7325" => Some("Snapdragon 778G"),
        "SM7250" => Some("Snapdragon 765G"),
        "SM7150" => Some("Snapdragon 730G"),
        "SM7125" => Some("Snapdragon 720G"),
        "SM6450" => Some("Snapdragon 6 Gen 1"),
        "SM6375" => Some("Snapdragon 695"),
        "SM6225" => Some("Snapdragon 680"),
        "SM6115" => Some("Snapdragon 662"),
        "SM4350" => Some("Snapdragon 480"),
        "SM4250" => Some("Snapdragon 460"),
        "SDM845" => Some("Snapdragon 845"),
        "SDM710" => Some("Snapdragon 710"),
        "SDM670" => Some("Snapdragon 670"),
        "SDM660" => Some("Snapdragon 660"),
        "SDM636" => Some("Snapdragon 636"),
        "SDM632" => Some("Snapdragon 632"),
        "SDM450" => Some("Snapdragon 450"),
        "SDM439" => Some("Snapdragon 439"),
        "SDM429" => Some("Snapdragon 429"),
        "MSM8998" => Some("Snapdragon 835"),
        "MSM8996" => Some("Snapdragon 820"),
        "MSM8953" => Some("Snapdragon 625"),
        "MSM8940" => Some("Snapdragon 435"),
        "MSM8937" => Some("Snapdragon 430"),
        "MSM8917" => Some("Snapdragon 425"),
        _ => None,
    }
}

fn qualcomm_platform_marketing(platform: &str) -> Option<&'static str> {
    let low = platform.trim().to_ascii_lowercase();
    match low.as_str() {
        "sun" => Some("Snapdragon 8 Elite"),
        "pineapple" => Some("Snapdragon 8 Gen 3"),
        "kalama" => Some("Snapdragon 8 Gen 2"),
        "taro" | "waipio" => Some("Snapdragon 8 Gen 1"),
        "lahaina" => Some("Snapdragon 888"),
        "kona" => Some("Snapdragon 865"),
        "msmnile" => Some("Snapdragon 855"),
        "sdm845" => Some("Snapdragon 845"),
        "sdm660" => Some("Snapdragon 660"),
        "sdm636" => Some("Snapdragon 636"),
        "sdm710" => Some("Snapdragon 710"),
        "sdm670" => Some("Snapdragon 670"),
        "msm8998" => Some("Snapdragon 835"),
        "atoll" => Some("Snapdragon 690"),
        "lito" => Some("Snapdragon 765G"),
        "lagoon" => Some("Snapdragon 690"),
        "holi" => Some("Snapdragon 680"),
        "bengal" => Some("Snapdragon 662"),
        "blair" => Some("Snapdragon 695"),
        "parrot" => Some("Snapdragon 6 Gen 1"),
        "crow" => Some("Snapdragon 7s Gen 2"),
        "anor" => Some("Snapdragon 7+ Gen 3"),
        _ => None,
    }
}

fn valid_soc_raw(s: &str) -> bool {
    let t = s.trim();
    if t.is_empty() {
        return false;
    }
    let low = t.to_ascii_lowercase();
    !matches!(
        low.as_str(),
        "0" | "unknown" | "unknown chip" | "aarch64" | "armv7l" | "armv8l" | "none" | "null"
            | "na" | "n/a" | "generic" | "qcom" | "qti" | "qualcomm" | "mediatek" | "mtk"
            | "amlogic" | "allwinner" | "rockchip" | "arm" | "android"
    )
}

fn find_ascii_token(s: &str, prefix: &str, min_digits: usize) -> Option<String> {
    let low = s.to_ascii_lowercase();
    let bytes = low.as_bytes();
    let pat = prefix.as_bytes();
    let plen = pat.len();
    if plen == 0 || bytes.len() < plen {
        return None;
    }
    let mut i = 0usize;
    while i + plen <= bytes.len() {
        if &bytes[i..i + plen] == pat {
            let prev_ok = i == 0 || !bytes[i - 1].is_ascii_alphanumeric();
            if prev_ok {
                let mut j = i + plen;
                if j < bytes.len() && bytes[j].is_ascii_digit() {
                    while j < bytes.len() && bytes[j].is_ascii_alphanumeric() {
                        j += 1;
                    }
                    let digits = low[i..j].chars().filter(|c| c.is_ascii_digit()).count();
                    if digits >= min_digits {
                        return Some(s[i..j].to_string());
                    }
                }
            }
        }
        i += 1;
    }
    None
}

fn find_sun_platform(s: &str) -> Option<String> {
    let low = s.to_ascii_lowercase();
    let b = low.as_bytes();
    let mut i = 0usize;
    while i + 3 < b.len() {
        if &b[i..i + 3] == b"sun" && (i == 0 || !b[i - 1].is_ascii_alphanumeric()) {
            let mut j = i + 3;
            while j < b.len() && b[j].is_ascii_digit() {
                j += 1;
            }
            if j > i + 3 && j + 2 <= b.len() && &b[j..j + 2] == b"iw" {
                let mut k = j + 2;
                while k < b.len() && b[k].is_ascii_digit() {
                    k += 1;
                }
                if k > j + 2 {
                    return Some(low[i..k].to_string());
                }
            }
        }
        i += 1;
    }
    None
}

fn allwinner_chip_token(tok: &str) -> bool {
    matches!(
        tok,
        "A10" | "A13" | "A20" | "A23" | "A31" | "A31S" | "A33" | "A40" | "A50" | "A63"
            | "A64" | "A80" | "A83T" | "A100" | "A133" | "A523" | "H2" | "H3" | "H5" | "H6"
            | "H8" | "H616" | "H618" | "H700" | "H713" | "R6" | "R7" | "R16" | "R40" | "R58"
            | "R328" | "R329" | "R528" | "R818" | "T507" | "T509" | "T527" | "T536" | "T113"
            | "D1" | "D1S" | "MR133"
    )
}

fn allwinner_model_from(s: &str) -> Option<String> {
    let up = s.to_ascii_uppercase();
    for tok in up.split(|c: char| !c.is_ascii_alphanumeric() && c != '+') {
        if allwinner_chip_token(tok) {
            return Some(tok.to_string());
        }
    }
    if let Some(base) = find_sun_platform(s) {
        let mapped = match base.as_str() {
            "sun4iw1" => Some("A10"),
            "sun7iw1" => Some("A20"),
            "sun8iw5" => Some("A33"),
            "sun8iw6" => Some("A83T"),
            "sun8iw7" => Some("H3"),
            "sun8iw15" => Some("R40"),
            "sun50iw1" => Some("A64"),
            "sun50iw4" => Some("H5"),
            "sun50iw6" => Some("H6"),
            "sun50iw9" => Some("T507"),
            "sun50iw10" => Some("H616"),
            _ => None,
        };
        if let Some(m) = mapped {
            return Some(m.to_string());
        }
    }
    None
}

fn amlogic_model_from(s: &str) -> Option<String> {
    let up = s.to_ascii_uppercase();
    let tokens: Vec<&str> = up
        .split(|c: char| !c.is_ascii_alphanumeric())
        .filter(|t| !t.is_empty())
        .collect();
    for tok in &tokens {
        if tok.starts_with("S905") || tok.starts_with("S912") || tok.starts_with("S922")
            || tok.starts_with("S928") || tok.starts_with("S805") || tok.starts_with("S812")
            || tok.starts_with("A311") || tok.starts_with("A113") || tok.starts_with("T962")
            || tok.starts_with("T966") || tok.starts_with("T972") || tok.starts_with("T982")
            || tok.starts_with("T950")
        {
            return Some((*tok).to_string());
        }
    }
    for tok in &tokens {
        let low = tok.to_ascii_lowercase();
        let mapped = match low.as_str() {
            "gxbb" => Some("S905"),
            "gxl" => Some("S905X"),
            "gxm" => Some("S912"),
            "g12a" => Some("S905X2"),
            "g12b" => Some("S922X"),
            "sm1" => Some("S905X3"),
            "sc2" => Some("S905X4"),
            "meson8b" => Some("S805"),
            "meson8" => Some("S812"),
            "axg" => Some("A113X"),
            _ => None,
        };
        if let Some(m) = mapped {
            return Some(m.to_string());
        }
    }
    None
}

fn rockchip_model_from(s: &str) -> Option<String> {
    for prefix in ["rk", "rv"] {
        if let Some(t) = find_ascii_token(s, prefix, 4) {
            return Some(t.to_ascii_uppercase());
        }
    }
    if let Some(t) = find_ascii_token(s, "px", 2) {
        return Some(t.to_ascii_uppercase());
    }
    None
}

fn mtk_model_from(s: &str) -> Option<String> {
    let t = find_ascii_token(s, "mtk", 4).or_else(|| find_ascii_token(s, "mt", 4))?;
    let up = t.to_ascii_uppercase();
    if let Some(rest) = up.strip_prefix("MTK") {
        Some(format!("MT{}", rest))
    } else {
        Some(up)
    }
}

fn mtk_marketing(model: &str) -> Option<&'static str> {
    let up = model.trim().to_ascii_uppercase();
    let base = up.split(|c: char| c == '-' || c == ' ' || c == '_').next().unwrap_or("");
    let core = if base.len() > 6 && base.starts_with("MT") {
        &base[..6]
    } else {
        base
    };
    match core {
        "MT6991" => Some("Dimensity 9400"),
        "MT6989" => Some("Dimensity 9300"),
        "MT6985" => Some("Dimensity 9200"),
        "MT6983" => Some("Dimensity 9000"),
        "MT6897" => Some("Dimensity 8300"),
        "MT6896" => Some("Dimensity 8200"),
        "MT6895" => Some("Dimensity 8100"),
        "MT6893" => Some("Dimensity 1200"),
        "MT6891" => Some("Dimensity 1100"),
        "MT6889" => Some("Dimensity 1000"),
        "MT6886" => Some("Dimensity 7200"),
        "MT6878" => Some("Dimensity 7300"),
        "MT6833" => Some("Dimensity 700"),
        _ => None,
    }
}

fn qualcomm_model_token(s: &str) -> Option<String> {
    for (prefix, min_digits) in [("sm", 4), ("sdm", 3), ("msm", 3), ("qcs", 4)] {
        if let Some(t) = find_ascii_token(s, prefix, min_digits) {
            return Some(t.to_ascii_uppercase());
        }
    }
    None
}

fn friendly_soc_fields(soc_model: &str, soc_vendor: &str, platform: &str, hardware: &str, chipname: &str, cpu_model: &str, extra: &str) -> (String, String) {
    let model = soc_model.trim();
    let maker = soc_vendor.trim().to_ascii_lowercase();
    let plat = platform.trim().to_ascii_lowercase();
    let fields = format!("{} {} {} {} {}", soc_model, chipname, platform, hardware, cpu_model);
    let all_fields = format!("{} {}", fields, extra);
    let low = all_fields.to_ascii_lowercase();

    let qcom_fields = qualcomm_model_token(&fields);
    let qcom_ok = maker.contains("qti")
        || maker.contains("qualcomm")
        || low.contains("qualcomm")
        || low.contains("snapdragon")
        || low.contains("qcom")
        || qcom_fields.is_some()
        || qualcomm_platform_marketing(&plat).is_some();
    let mtk_fields = mtk_model_from(&fields);
    let mtk_ok = maker.contains("mediatek")
        || maker.contains("mtk")
        || low.contains("mediatek")
        || low.contains("mtk")
        || mtk_fields.is_some();
    let sun_fields = find_sun_platform(&fields);
    let allwinner_fields = allwinner_model_from(&fields);
    let allwinner_ok = maker.contains("allwinner")
        || low.contains("allwinner")
        || low.contains("sunxi")
        || sun_fields.is_some()
        || (allwinner_fields.is_some() && !qcom_ok && !mtk_ok);
    let amlogic_fields = amlogic_model_from(&fields);
    let amlogic_ok = maker.contains("amlogic")
        || low.contains("amlogic")
        || low.contains("meson")
        || (amlogic_fields.is_some() && !qcom_ok && !mtk_ok && !allwinner_ok);
    let rockchip_fields = rockchip_model_from(&fields);
    let rockchip_ok = maker.contains("rockchip")
        || low.contains("rockchip")
        || rockchip_fields.is_some()
        || find_ascii_token(&fields, "rk", 2).is_some();
    let samsung_ok = maker.contains("samsung") || maker.contains("exynos") || low.contains("exynos");
    let unisoc_ok = maker.contains("unisoc") || maker.contains("spreadtrum") || plat.starts_with("ums") || low.contains("unisoc") || low.contains("spreadtrum");
    let hisi_ok = maker.contains("hisilicon") || maker.contains("kirin") || low.contains("hisilicon") || low.contains("kirin");
    let google_ok = maker.contains("google") || low.contains("google tensor");

    let vendor = if qcom_ok {
        "Qualcomm"
    } else if mtk_ok {
        "MediaTek"
    } else if allwinner_ok {
        "Allwinner"
    } else if amlogic_ok {
        "Amlogic"
    } else if rockchip_ok {
        "Rockchip"
    } else if samsung_ok {
        "Samsung"
    } else if unisoc_ok {
        "Unisoc"
    } else if hisi_ok {
        "HiSilicon"
    } else if google_ok {
        "Google"
    } else {
        ""
    };

    let fallback_raw = |keys: &[&str]| -> String {
        for s in keys {
            if valid_soc_raw(s) {
                return s.trim().to_string();
            }
        }
        String::new()
    };

    let mut name = String::new();
    match vendor {
        "Qualcomm" => {
            if let Some(n) = qualcomm_soc_marketing(model) {
                name = n.to_string();
            } else if let Some(n) = qualcomm_platform_marketing(&plat) {
                name = n.to_string();
            } else if let Some(t) = qualcomm_model_token(&all_fields) {
                if let Some(n) = qualcomm_soc_marketing(&t) {
                    name = n.to_string();
                } else {
                    name = t;
                }
            }
            if name.is_empty() {
                name = fallback_raw(&[chipname, cpu_model, platform, hardware, soc_model]);
            }
        }
        "MediaTek" => {
            if let Some(t) = mtk_model_from(&all_fields) {
                if let Some(n) = mtk_marketing(&t) {
                    name = n.to_string();
                } else {
                    name = t;
                }
            }
            if name.is_empty() {
                name = fallback_raw(&[soc_model, chipname, cpu_model, platform, hardware]);
            }
        }
        "Allwinner" => {
            if let Some(t) = allwinner_model_from(&all_fields) {
                name = t;
            }
            if name.is_empty() {
                name = fallback_raw(&[soc_model, chipname, cpu_model, platform, hardware]);
            }
        }
        "Amlogic" => {
            if let Some(t) = amlogic_model_from(&all_fields) {
                name = t;
            }
            if name.is_empty() {
                name = fallback_raw(&[soc_model, chipname, cpu_model, platform, hardware]);
            }
        }
        "Rockchip" => {
            if let Some(t) = rockchip_model_from(&all_fields) {
                name = t;
            }
            if name.is_empty() {
                name = fallback_raw(&[soc_model, chipname, cpu_model, platform, hardware]);
            }
        }
        _ => {
            name = fallback_raw(&[soc_model, chipname, cpu_model, platform, hardware]);
        }
    }
    (vendor.to_string(), name)
}

fn clean_gpu_name(raw: &str) -> String {
    let mut s = raw.replace("(TM)", " ").replace("(tm)", " ").replace("(R)", " ").replace("(r)", " ");
    for prefix in ["Qualcomm,", "Qualcomm ", "AMD,", "Mali,", "Adreno,"] {
        s = s.replace(prefix, " ");
    }
    s = s.replace(',', " ");
    let s = s.split_whitespace().collect::<Vec<_>>().join(" ");
    let low = s.to_ascii_lowercase();
    if let Some(pos) = low.find("adreno") {
        let rest = &s[pos + 6..];
        let digits: String = rest.chars()
            .skip_while(|c| *c == ' ' || *c == '-' || *c == '(' || *c == ')' || *c == '_')
            .take_while(|c| c.is_ascii_digit())
            .collect();
        if !digits.is_empty() {
            return format!("Adreno {}", digits);
        }
        return "Adreno".to_string();
    }
    s
}

fn storage_life_label(v: u32) -> &'static str {
    match v {
        1 => "0%–10%",
        2 => "10%–20%",
        3 => "20%–30%",
        4 => "30%–40%",
        5 => "40%–50%",
        6 => "50%–60%",
        7 => "60%–70%",
        8 => "70%–80%",
        9 => "80%–90%",
        10 => "90%–100%",
        11 => "已超出寿命",
        _ => "未知",
    }
}

fn info(serial: &str) -> Value {
    const SCRIPT: &str = r#"echo @PROPS
getprop
echo @P
uname -r
echo @CPU
cat /proc/cpuinfo
echo @MEM
cat /proc/meminfo
echo @STAT
head -1 /proc/stat
sleep 0.25 2>/dev/null || sleep 1
head -1 /proc/stat
echo @TEMP
for z in /sys/class/thermal/thermal_zone*; do t=; v=; read t < "$z/type" 2>/dev/null; read v < "$z/temp" 2>/dev/null; echo "$z|$t|$v"; done
echo @GPU
cat /sys/class/misc/mali0/device/gpuinfo 2>/dev/null
cat /sys/class/kgsl/kgsl-3d0/gpu_model 2>/dev/null
cat /sys/kernel/gpu/gpu_model 2>/dev/null
cat /proc/gpuinfo 2>/dev/null
echo @EMMC
for d in /sys/block/mmcblk0 /sys/block/mmcblk1; do if [ -d $d ]; then nm=; mf=; oem=; cid=; dt=; lt=; pe=; fw=; sz=; read nm < $d/device/name 2>/dev/null; read mf < $d/device/manfid 2>/dev/null; read oem < $d/device/oemid 2>/dev/null; read cid < $d/device/cid 2>/dev/null; read dt < $d/device/date 2>/dev/null; read lt < $d/device/life_time 2>/dev/null; read pe < $d/device/pre_eol_info 2>/dev/null; read fw < $d/device/fwrev 2>/dev/null; read sz < $d/size 2>/dev/null; echo "$d|$nm|$mf|$oem|$cid|$dt|$lt|$pe|$fw|$sz"; fi; done
echo @UFS
for hd in /sys/devices/platform/soc/*ufs/health_descriptor /sys/devices/platform/soc@0/*ufs/health_descriptor /sys/devices/platform/*ufs/health_descriptor /sys/devices/platform/*.ufshc/health_descriptor /sys/class/scsi_host/host*/device/health_descriptor /sys/class/scsi_host/host*/health_descriptor; do
  [ -d "$hd" ] || continue
  host=${hd%/health_descriptor}
  eol=$(cat "$hd/eol_info" 2>/dev/null)
  [ -z "$eol" ] && eol=$(cat "$hd/pre_eol_info" 2>/dev/null)
  a=$(cat "$hd/life_time_estimation_a" 2>/dev/null)
  b=$(cat "$hd/life_time_estimation_b" 2>/dev/null)
  dk=; nm=; mf=; rv=; sn=; sz=
  for blk in /sys/block/sd*; do
    [ -d "$blk" ] || continue
    dk=${blk##*/}
    nm=$(cat "$blk/device/model" 2>/dev/null)
    mf=$(cat "$blk/device/vendor" 2>/dev/null)
    rv=$(cat "$blk/device/rev" 2>/dev/null)
    sn=$(cat "$blk/device/wwid" 2>/dev/null)
    sz=$(cat "$blk/size" 2>/dev/null)
    break
  done
  echo "UFS|$host|$dk|$nm|$mf|$rv|$sn|$sz|$eol|$a|$b"
done
for sh in /sys/class/scsi_host/host*; do
  [ -d "$sh" ] || continue
  pn=$(cat "$sh/proc_name" 2>/dev/null)
  case "$pn" in
    *ufs*)
      dk=; nm=; mf=; rv=; sn=; sz=
      for blk in /sys/block/sd*; do
        [ -d "$blk" ] || continue
        dk=${blk##*/}
        nm=$(cat "$blk/device/model" 2>/dev/null)
        mf=$(cat "$blk/device/vendor" 2>/dev/null)
        rv=$(cat "$blk/device/rev" 2>/dev/null)
        sn=$(cat "$blk/device/wwid" 2>/dev/null)
        sz=$(cat "$blk/size" 2>/dev/null)
        break
      done
      echo "UFSHOST|$sh|$pn|$dk|$nm|$mf|$rv|$sn|$sz"
      ;;
  esac
done
echo @UPTIME
cat /proc/uptime 2>/dev/null
echo @ROOT
which su 2>/dev/null
su 0 id 2>&1 | head -1
echo @STOR
df -k /data /system /cache 2>/dev/null
echo @WM
wm size 2>/dev/null
wm density 2>/dev/null
echo @NET
ip route 2>/dev/null | grep '^default' | head -1
cat /proc/net/dev 2>/dev/null
echo @IP
ip -f inet addr show 2>/dev/null
ifconfig 2>/dev/null | grep -E 'inet addr|inet ' | head -8
echo @END"#;
    let out = match adb_text(serial, &["shell", SCRIPT], 30000) {
        Ok((_, o, e)) => {
            if o.contains("@P") {
                o
            } else {
                format!("{}{}", o, e)
            }
        }
        Err(e) => return json!({"ok":false, "error":e}),
    };
    if !out.contains("@P") {
        return json!({"ok":false, "error": if out.trim().is_empty() { "设备无响应".to_string() } else { out.trim().to_string() }});
    }
    let mut sec: HashMap<String, Vec<String>> = HashMap::new();
    let mut cur = String::new();
    for raw in out.lines() {
        let l = raw.trim_end_matches('\r');
        if l.starts_with('@') && l.len() > 1 && l[1..].chars().all(|c| c.is_ascii_uppercase() || c == '_') {
            cur = l[1..].to_string();
            sec.entry(cur.clone()).or_default();
            continue;
        }
        if !cur.is_empty() {
            sec.entry(cur.clone()).or_default().push(l.to_string());
        }
    }
    let get = |k: &str| -> Vec<String> { sec.get(k).cloned().unwrap_or_default() };
    let mut props: HashMap<String, String> = HashMap::new();
    for l in get("PROPS") {
        let l = l.trim();
        if let Some(rest) = l.strip_prefix('[') {
            if let Some((k, v)) = rest.split_once("]: [") {
                props.insert(k.trim().to_string(), v.strip_suffix(']').unwrap_or(v).to_string());
            }
        }
    }
    let prop = |k: &str| -> String { props.get(k).map(|x| x.trim().to_string()).unwrap_or_default() };
    let p = get("P");
    let pv = |i: usize| -> String {
        match i {
            0 => prop("ro.product.model"),
            1 => prop("ro.product.manufacturer"),
            2 => prop("ro.product.brand"),
            3 => prop("ro.product.device"),
            4 => prop("ro.product.name"),
            5 => prop("ro.build.version.release"),
            6 => prop("ro.build.version.sdk"),
            7 => prop("ro.build.display.id"),
            8 => prop("ro.product.cpu.abi"),
            9 => prop("ro.product.cpu.abilist"),
            10 => prop("ro.board.platform"),
            11 => prop("ro.hardware"),
            12 => prop("ro.hardware.egl"),
            13 => prop("ro.serialno"),
            14 => prop("ro.boot.serialno"),
            15 => prop("ro.opengles.version"),
            16 => prop("ro.build.version.security_patch"),
            17 => prop("ro.debuggable"),
            18 => prop("ro.secure"),
            19 => p.get(0).map(|x| x.trim().to_string()).unwrap_or_default(),
            20 => prop("ro.soc.model"),
            21 => prop("ro.soc.manufacturer"),
            22 => prop("ro.chipname"),
            23 => prop("ro.boot.hardware"),
            24 => prop("ro.product.board"),
            25 => prop("ro.build.product"),
            _ => String::new(),
        }
    };
    let sdk: i32 = pv(6).parse().unwrap_or(0);
    remember_device_sdk(serial, sdk);
    let cpu_lines = get("CPU");
    let mut cpu_model = String::new();
    let mut cores = 0;
    for l in &cpu_lines {
        let low = l.to_lowercase();
        if low.starts_with("processor") {
            cores += 1;
        }
        if cpu_model.is_empty() && (low.starts_with("hardware") || low.starts_with("model name")) {
            if let Some((_, v)) = l.split_once(':') {
                let v = v.trim();
                if !v.is_empty() {
                    cpu_model = v.to_string();
                }
            }
        }
    }
    if cpu_model.is_empty() {
        for l in &cpu_lines {
            let low = l.to_lowercase();
            if low.starts_with("processor") {
                if let Some((_, v)) = l.split_once(':') {
                    let v = v.trim();
                    if !v.is_empty() {
                        cpu_model = v.to_string();
                        break;
                    }
                }
            }
        }
    }
    if cores == 0 {
        cores = 1;
    }
    let mem_lines = get("MEM");
    let mut mem: HashMap<String, u64> = HashMap::new();
    for l in &mem_lines {
        if let Some((k, v)) = l.split_once(':') {
            let n = v.trim().split_whitespace().next().and_then(|x| x.parse::<u64>().ok()).unwrap_or(0);
            mem.insert(k.trim().to_string(), n);
        }
    }
    let mem_total = *mem.get("MemTotal").unwrap_or(&0);
    let mem_free = *mem.get("MemFree").unwrap_or(&0);
    let buffers = *mem.get("Buffers").unwrap_or(&0);
    let cached = *mem.get("Cached").unwrap_or(&0);
    let mem_avail = *mem.get("MemAvailable").unwrap_or(&(mem_free + buffers + cached));
    let swap_total = *mem.get("SwapTotal").unwrap_or(&0);
    let swap_free = *mem.get("SwapFree").unwrap_or(&0);
    let stat_src = get("STAT");
    let stat_lines: Vec<&String> = stat_src.iter().filter(|l| l.starts_with("cpu ")).collect();
    let parse_stat = |l: &str| -> (u64, u64) {
        let v: Vec<u64> = l.split_whitespace().skip(1).filter_map(|x| x.parse::<u64>().ok()).collect();
        let total: u64 = v.iter().sum();
        let idle = v.get(3).copied().unwrap_or(0) + v.get(4).copied().unwrap_or(0);
        (total, idle)
    };
    let mut cpu_usage: f64 = 0.0;
    if stat_lines.len() >= 2 {
        let (t1, i1) = parse_stat(stat_lines[0]);
        let (t2, i2) = parse_stat(stat_lines[1]);
        let dt = t2.saturating_sub(t1) as f64;
        let di = i2.saturating_sub(i1) as f64;
        if dt > 0.0 {
            cpu_usage = ((1.0 - di / dt) * 100.0).clamp(0.0, 100.0);
        }
    }
    let mut temps = Vec::new();
    let mut cpu_temp: Option<f64> = None;
    for l in get("TEMP") {
        let parts: Vec<&str> = l.split('|').collect();
        if parts.len() < 3 {
            continue;
        }
        let t: f64 = match parts[2].trim().parse::<f64>() {
            Ok(v) => v,
            Err(_) => continue,
        };
        if t == 0.0 {
            continue;
        }
        let c = if t > 500.0 { t / 1000.0 } else { t };
        let typ = parts[1].trim().to_string();
        temps.push(json!({"zone": parts[0], "type": typ, "temp": (c * 10.0).round() / 10.0}));
        let low = typ.to_lowercase();
        let is_cpu = low.contains("cpu") || low.contains("soc") || low.contains("core") || low.contains("ap") || low.contains("big") || low.contains("little");
        if is_cpu {
            cpu_temp = Some(cpu_temp.map(|x| x.max(c)).unwrap_or(c));
        }
    }
    if cpu_temp.is_none() {
        cpu_temp = temps.iter().filter_map(|t| t["temp"].as_f64()).fold(None, |a, b| Some(a.map(|x: f64| x.max(b)).unwrap_or(b)));
    }
    let gpu_lines: Vec<String> = get("GPU").into_iter().map(|x| x.trim().to_string()).filter(|x| !x.is_empty()).collect();
    let mut gpu_model = gpu_lines.first().cloned().unwrap_or_default();
    if gpu_model.is_empty() {
        let egl = pv(12);
        let hw = pv(11);
        if !egl.is_empty() {
            gpu_model = egl;
        } else if !hw.is_empty() {
            gpu_model = hw;
        }
    }
    let gpu_model = clean_gpu_name(&gpu_model);
    let ogl_raw: u32 = pv(15).parse().unwrap_or(0);
    let opengl = if ogl_raw > 0 { format!("{}.{}", ogl_raw >> 16, ogl_raw & 0xffff) } else { String::new() };
    let mut emmc_list = Vec::new();
    for l in get("EMMC") {
        let parts: Vec<&str> = l.split('|').collect();
        if parts.len() < 10 {
            continue;
        }
        let life_raw = parts[6].trim().to_string();
        let vals: Vec<u32> = life_raw.split_whitespace().map(|x| u32::from_str_radix(x.trim_start_matches("0x").trim_start_matches("0X"), 16).unwrap_or(0)).collect();
        let life_label = |v: u32| -> String {
            match v {
                1 => "0%–10%".into(),
                2 => "10%–20%".into(),
                3 => "20%–30%".into(),
                4 => "30%–40%".into(),
                5 => "40%–50%".into(),
                6 => "50%–60%".into(),
                7 => "60%–70%".into(),
                8 => "70%–80%".into(),
                9 => "80%–90%".into(),
                10 => "90%–100%".into(),
                11 => "已超出寿命".into(),
                _ => "未知".into(),
            }
        };
        let life_desc = if vals.len() >= 2 {
            format!("SLC {} / MLC {}", life_label(vals[0]), life_label(vals[1]))
        } else if vals.len() == 1 {
            life_label(vals[0])
        } else {
            "未知".into()
        };
        let pre = parts[7].trim().to_string();
        let pre_label = match pre.as_str() {
            "01" => "正常",
            "02" => "警告（寿命已达 80%）",
            "03" => "紧急（寿命已达 90%）",
            _ => "未知",
        };
        let max_life = vals.iter().copied().max().unwrap_or(0);
        let health = if pre == "01" && max_life <= 6 { "良好" } else if pre == "01" && max_life <= 8 { "注意" } else { "告警" };
        let size_kb: u64 = parts[9].trim().parse().unwrap_or(0);
        emmc_list.push(json!({
            "disk": parts[0],
            "name": parts[1].trim(),
            "manfid": parts[2].trim(),
            "oemid": parts[3].trim(),
            "cid": parts[4].trim(),
            "date": parts[5].trim(),
            "life_raw": life_raw,
            "life_desc": life_desc,
            "pre_eol": pre,
            "pre_eol_label": pre_label,
            "fwrev": parts[8].trim(),
            "size": size_kb * 512,
            "health": health
        }));
    }
    let parse_hex_u32 = |s: &str| -> Option<u32> {
        let t = s.trim().trim_start_matches("0x").trim_start_matches("0X");
        if t.is_empty() { None } else { u32::from_str_radix(t, 16).ok() }
    };
    let mut ufs_seen: Vec<String> = Vec::new();
    let mut push_ufs = |emmc_list: &mut Vec<Value>, host: &str, disk: &str, model: &str, vendor: &str, rev: &str, serial: &str, size_sec: u64, eol_raw: &str, a_raw: &str, b_raw: &str| {
        let eol_v = parse_hex_u32(eol_raw).unwrap_or(0);
        let eol = match eol_v { 1 => "01", 2 => "02", 3 => "03", _ => "" }.to_string();
        let a_v = parse_hex_u32(a_raw).unwrap_or(0);
        let b_v = parse_hex_u32(b_raw).unwrap_or(0);
        let a_ok = a_v > 0 && a_v <= 11;
        let b_ok = b_v > 0 && b_v <= 11;
        let vals: Vec<u32> = [if a_ok { Some(a_v) } else { None }, if b_ok { Some(b_v) } else { None }].into_iter().flatten().collect();
        let max_life = vals.iter().copied().max().unwrap_or(0);
        let life_raw = if a_ok && b_ok { format!("0x{:02x} 0x{:02x}", a_v, b_v) } else if a_ok { format!("0x{:02x}", a_v) } else if b_ok { format!("0x{:02x}", b_v) } else { String::new() };
        let mut life_parts: Vec<String> = Vec::new();
        if a_ok { life_parts.push(format!("A {}", storage_life_label(a_v))); }
        if b_ok { life_parts.push(format!("B {}", storage_life_label(b_v))); }
        let life_desc = if life_parts.is_empty() { "未知".to_string() } else { life_parts.join(" / ") };
        let (pre_label, health) = match eol.as_str() {
            "01" => ("正常", if max_life > 0 && max_life <= 6 { "良好" } else if max_life > 0 && max_life <= 8 { "注意" } else if max_life > 8 { "告警" } else { "未知" }),
            "02" => ("警告（寿命已达 80%）", "告警"),
            "03" => ("紧急（寿命已达 90%）", "告警"),
            _ => ("未提供 / 未知", if max_life > 0 && max_life <= 6 { "良好" } else if max_life > 0 && max_life <= 8 { "注意" } else if max_life > 8 { "告警" } else { "未知" }),
        };
        let disk_val = if disk.is_empty() { host } else { disk };
        let name_val = if model.is_empty() { "UFS" } else { model };
        let key = format!("{}|{}|{}|{}", disk_val, name_val, life_raw, eol);
        if ufs_seen.contains(&key) { return; }
        ufs_seen.push(key);
        emmc_list.push(json!({
            "bus": "ufs",
            "disk": disk_val,
            "host": host,
            "name": name_val,
            "manfid": vendor,
            "oemid": "",
            "cid": serial,
            "date": "",
            "life_raw": life_raw,
            "life_desc": life_desc,
            "pre_eol": eol,
            "pre_eol_label": pre_label,
            "fwrev": rev,
            "size": size_sec * 512,
            "health": health
        }));
    };
    for l in get("UFS") {
        let parts: Vec<&str> = l.split('|').collect();
        if parts.len() < 11 { continue; }
        let size_sec: u64 = parts[7].trim().parse().unwrap_or(0);
        push_ufs(&mut emmc_list, parts[1].trim(), parts[2].trim(), parts[3].trim(), parts[4].trim(), parts[5].trim(), parts[6].trim(), size_sec, parts[8].trim(), parts[9].trim(), parts[10].trim());
    }
    if !emmc_list.iter().any(|x| x["bus"].as_str() == Some("ufs")) {
        for l in get("UFSHOST") {
            let parts: Vec<&str> = l.split('|').collect();
            if parts.len() < 9 { continue; }
            let size_sec: u64 = parts[8].trim().parse().unwrap_or(0);
            let host = parts[1].trim();
            let proc_name = parts[2].trim();
            let disk = parts[3].trim();
            let disk_val = if disk.is_empty() { host } else { disk };
            let model = parts[4].trim();
            let name_val = if model.is_empty() { "UFS" } else { model };
            let key = format!("{}|{}|host", disk_val, name_val);
            if ufs_seen.contains(&key) { continue; }
            ufs_seen.push(key);
            emmc_list.push(json!({
                "bus": "ufs",
                "disk": disk_val,
                "host": host,
                "name": name_val,
                "manfid": parts[5].trim(),
                "oemid": proc_name,
                "cid": parts[7].trim(),
                "date": "",
                "life_raw": "",
                "life_desc": "未知（内核未暴露 UFS 健康节点）",
                "pre_eol": "",
                "pre_eol_label": "未读取到",
                "fwrev": parts[6].trim(),
                "size": size_sec * 512,
                "health": "未知"
            }));
        }
    }
    let root_lines = get("ROOT");
    let su_line = root_lines.iter().map(|x| x.trim()).find(|x| !x.is_empty()).unwrap_or("").to_string();
    let id_line = root_lines.iter().map(|x| x.trim()).filter(|x| !x.is_empty()).nth(1).unwrap_or("").to_string();
    let rooted = id_line.contains("uid=0");
    let su_path = if su_line.contains('/') { su_line } else { String::new() };
    let mut stor = Vec::new();
    for l in get("STOR") {
        let t: Vec<&str> = l.split_whitespace().collect();
        if t.len() >= 6 && t[0] != "Filesystem" {
            let kb = |x: &str| -> u64 { x.parse::<u64>().unwrap_or(0) };
            stor.push(json!({
                "fs": t[0],
                "size": kb(t[1]) * 1024,
                "used": kb(t[2]) * 1024,
                "avail": kb(t[3]) * 1024,
                "use": t[4],
                "mount": t[5]
            }));
        }
    }
    let mut width = 0u32;
    let mut height = 0u32;
    let mut density = 0u32;
    for l in get("WM") {
        let t = l.trim();
        if let Some((_, v)) = t.split_once(':') {
            let v = v.trim();
            if t.contains("size") {
                let v = v.replace("Override", "").trim().to_string();
                if let Some((w, h)) = v.split_once('x') {
                    if let (Ok(w), Ok(h)) = (w.trim().parse::<u32>(), h.trim().parse::<u32>()) {
                        width = w;
                        height = h;
                    }
                }
            } else if t.contains("density") {
                density = v.parse().unwrap_or(density);
            }
        }
    }
    remember_device_size(serial, width, height);
    let mut net_route_if = String::new();
    let mut net_devs: HashMap<String, (u64, u64)> = HashMap::new();
    for l in get("NET") {
        let t = l.trim();
        if let Some(pos) = t.find(" dev ") {
            if let Some(rest) = t[pos + 5..].split_whitespace().next() {
                let name = rest.trim_matches(|c: char| !(c.is_ascii_alphanumeric() || c == '_' || c == '-' || c == '.'));
                if !name.is_empty() {
                    net_route_if = name.to_string();
                }
            }
        }
        if let Some((name, rest)) = t.split_once(':') {
            let name = name.trim();
            if name.is_empty() || name == "lo" || name == "Inter-|" || name.starts_with("face") { continue; }
            let cols: Vec<&str> = rest.split_whitespace().collect();
            if cols.len() >= 9 {
                let rx = cols[0].parse::<u64>().unwrap_or(0);
                let tx = cols[8].parse::<u64>().unwrap_or(0);
                net_devs.insert(name.to_string(), (rx, tx));
            }
        }
    }
    let mut net_iface = String::new();
    let mut net_rx = 0u64;
    let mut net_tx = 0u64;
    if !net_route_if.is_empty() {
        if let Some((rx, tx)) = net_devs.get(&net_route_if) {
            net_iface = net_route_if.clone();
            net_rx = *rx;
            net_tx = *tx;
        }
    }
    if net_iface.is_empty() {
        let mut best: Option<(String, u64, u64, u64, bool)> = None;
        for (name, (rx, tx)) in &net_devs {
            let preferred = name.starts_with("wlan") || name.starts_with("eth") || name.starts_with("rmnet");
            let total = rx.saturating_add(*tx);
            let take = match &best {
                None => true,
                Some((_, _, _, btot, bpref)) => (preferred && !*bpref) || (preferred == *bpref && total > *btot),
            };
            if take { best = Some((name.clone(), *rx, *tx, total, preferred)); }
        }
        if let Some((name, rx, tx, _, _)) = best {
            net_iface = name;
            net_rx = rx;
            net_tx = tx;
        }
    }
    let mut iface_ip: HashMap<String, String> = HashMap::new();
    let mut cur_if: Option<String> = None;
    for l in get("IP") {
        let t = l.trim();
        if t.is_empty() { continue; }
        if !l.starts_with(' ') && !l.starts_with('\t') {
            let parts: Vec<&str> = t.split(':').collect();
            if parts.len() >= 2 {
                let name = parts[1].trim();
                if !name.is_empty() && !name.contains(' ') && name != "lo" {
                    cur_if = Some(name.to_string());
                }
            }
        }
        if let Some(rest) = t.strip_prefix("inet ") {
            if let Some(ip) = rest.split_whitespace().next() {
                if let Some(ip) = ip.split('/').next() {
                    if let Some(ifname) = cur_if.as_ref() {
                        if ifname != "lo" && !ifname.is_empty() {
                            iface_ip.entry(ifname.clone()).or_insert_with(|| ip.to_string());
                        }
                    }
                }
            }
        }
    }
    let mut net_ip = iface_ip.get(&net_iface).cloned().unwrap_or_default();
    if net_ip.is_empty() {
        net_ip = iface_ip.values().next().cloned().unwrap_or_default();
    }
    if net_ip.is_empty() {
        let host = serial.split(':').next().unwrap_or("");
        let parts: Vec<&str> = host.split('.').collect();
        if parts.len() == 4 && parts.iter().all(|x| x.parse::<u8>().is_ok()) {
            net_ip = host.to_string();
        }
    }
    let _ = img_size_fields();
    let soc_model = pv(20);
    let soc_manufacturer = pv(21);
    let chipname = pv(22);
    let boot_hw = pv(23);
    let hw_for_soc = if pv(11).is_empty() { boot_hw.clone() } else { pv(11) };
    let soc_extra = format!("{} {} {}", pv(24), pv(25), pv(3));
    let (soc_vendor_name, soc_name) = friendly_soc_fields(&soc_model, &soc_manufacturer, &pv(10), &hw_for_soc, &chipname, &cpu_model, &soc_extra);
    let uptime = get("UPTIME")
        .iter()
        .find_map(|l| l.split_whitespace().next())
        .and_then(|x| x.parse::<f64>().ok())
        .filter(|x| x.is_finite() && *x >= 0.0)
        .map(|x| x.floor() as u64);
    json!({
        "ok": true,
        "model": pv(0),
        "manufacturer": pv(1),
        "brand": pv(2),
        "device": pv(3),
        "name": pv(4),
        "android": pv(5),
        "sdk": sdk,
        "build": pv(7),
        "abi": pv(8),
        "abilist": pv(9),
        "platform": pv(10),
        "hardware": pv(11),
        "soc_model": soc_model,
        "soc_vendor": soc_vendor_name,
        "soc_name": soc_name,
        "chipname": chipname,
        "hardware_egl": pv(12),
        "serialno": if pv(13).is_empty() { pv(14) } else { pv(13) },
        "security_patch": pv(16),
        "debuggable": pv(17) == "1",
        "kernel": pv(19),
        "uptime": uptime,
        "cpu_model": cpu_model,
        "cpu_cores": cores,
        "cpu_usage": (cpu_usage * 10.0).round() / 10.0,
        "gpu_model": gpu_model,
        "opengl": opengl,
        "cpu_temp": cpu_temp.map(|x| (x * 10.0).round() / 10.0),
        "temps": temps,
        "mem_total": mem_total * 1024,
        "mem_avail": mem_avail * 1024,
        "mem_free": (mem_free + buffers + cached) * 1024,
        "swap_total": swap_total * 1024,
        "swap_free": swap_free * 1024,
        "emmc": emmc_list,
        "rooted": rooted,
        "su_path": su_path,
        "storage": stor,
        "net_iface": net_iface,
        "net_ip": net_ip,
        "net_rx": net_rx,
        "net_tx": net_tx,
        "wm": {"width": width, "height": height, "density": density}
    })
}

fn pm_packages_script() -> &'static str {
    r#"P=$(pm list packages -f 2>/dev/null)
echo @F
printf '%s\n' "$P"
echo @Z
printf '%s\n' "$P" | sed 's/^package://; s/=[^=]*$//' | xargs stat -c '%s|%n' 2>/dev/null
echo @T
pm list packages -3
echo @D
pm list packages -d
echo @S
getprop ro.build.version.sdk"#
}

static APP_LABEL_CACHE: OnceLock<Mutex<HashMap<String, String>>> = OnceLock::new();
static APP_VER_CACHE: OnceLock<Mutex<HashMap<String, String>>> = OnceLock::new();
static PKG_PATHS_CACHE: OnceLock<Mutex<HashMap<String, HashMap<String, String>>>> = OnceLock::new();
static APP_META_DISK_LOADED: AtomicBool = AtomicBool::new(false);
static APP_META_DISK_DIRTY: AtomicBool = AtomicBool::new(false);

fn app_meta_cache_file() -> Option<PathBuf> {
    let base = std::env::var("LOCALAPPDATA")
        .or_else(|_| std::env::var("APPDATA"))
        .ok()?;
    Some(PathBuf::from(base).join("ONLYLINK").join("adb-app-meta.json"))
}

fn ensure_app_meta_cache_loaded() {
    if APP_META_DISK_LOADED.swap(true, Ordering::AcqRel) {
        return;
    }
    let Some(p) = app_meta_cache_file() else { return; };
    let Ok(txt) = std::fs::read_to_string(&p) else { return; };
    let Ok(val) = serde_json::from_str::<Value>(&txt) else { return; };
    let Some(obj) = val.as_object() else { return; };
    let cache = APP_LABEL_CACHE.get_or_init(|| Mutex::new(HashMap::new()));
    let vcache = APP_VER_CACHE.get_or_init(|| Mutex::new(HashMap::new()));
    let Ok(mut labels) = cache.lock() else { return; };
    let Ok(mut vers) = vcache.lock() else { return; };
    for (k, v) in obj {
        let Some(arr) = v.as_array() else { continue; };
        let lab = arr.first().and_then(|x| x.as_str()).unwrap_or("").to_string();
        let ver = arr.get(1).and_then(|x| x.as_str()).unwrap_or("").to_string();
        let norm = if k.matches('|').count() >= 2 {
            let mut parts = k.splitn(3, '|');
            let _ = parts.next();
            match (parts.next(), parts.next()) {
                (Some(pkg), Some(apk)) if !pkg.is_empty() && apk.starts_with('/') => format!("{}|{}", pkg, apk),
                _ => k.clone(),
            }
        } else {
            k.clone()
        };
        let slot = labels.entry(norm.clone()).or_insert_with(|| lab.clone());
        if slot.is_empty() && !lab.is_empty() {
            *slot = lab;
        }
        let vslot = vers.entry(norm).or_insert_with(|| ver.clone());
        if vslot.is_empty() && !ver.is_empty() {
            *vslot = ver;
        }
    }
}

fn save_app_meta_cache() {
    if !APP_META_DISK_DIRTY.swap(false, Ordering::AcqRel) {
        return;
    }
    let Some(p) = app_meta_cache_file() else { return; };
    let cache = APP_LABEL_CACHE.get_or_init(|| Mutex::new(HashMap::new()));
    let vcache = APP_VER_CACHE.get_or_init(|| Mutex::new(HashMap::new()));
    let Ok(labels) = cache.lock() else { return; };
    let Ok(vers) = vcache.lock() else { return; };
    let mut obj = serde_json::Map::new();
    for (k, lab) in labels.iter() {
        let ver = vers.get(k).cloned().unwrap_or_default();
        obj.insert(k.clone(), json!([lab, ver]));
    }
    if let Ok(s) = serde_json::to_string(&Value::Object(obj)) {
        if let Some(dir) = p.parent() {
            let _ = std::fs::create_dir_all(dir);
        }
        let _ = std::fs::write(&p, s);
    }
}

fn parse_pkg_paths(out: &str) -> HashMap<String, String> {
    let mut map = HashMap::new();
    for line in out.lines() {
        if let Some(rest) = line.trim().strip_prefix("package:") {
            if let Some((path, pkg)) = rest.rsplit_once('=') {
                let p = pkg.trim();
                let apk = path.trim();
                if !p.is_empty() && apk.starts_with('/') {
                    map.insert(p.to_string(), apk.to_string());
                }
            }
        }
    }
    map
}

fn load_pkg_paths(serial: &str) -> HashMap<String, String> {
    let cache = PKG_PATHS_CACHE.get_or_init(|| Mutex::new(HashMap::new()));
    if let Ok(g) = cache.lock() {
        if let Some(m) = g.get(serial) {
            if !m.is_empty() { return m.clone(); }
        }
    }
    let out = sh_out(serial, "pm list packages -f 2>/dev/null");
    let map = parse_pkg_paths(&out);
    if !map.is_empty() {
        if let Ok(mut g) = cache.lock() { g.insert(serial.to_string(), map.clone()); }
    }
    map
}

fn label_key(pkg: &str, apk: &str) -> String {
    format!("{}|{}", pkg, apk)
}

fn resolve_label(serial: &str, pkg: &str, apk: &str) -> String {
    resolve_meta(serial, pkg, apk).0
}

fn resolve_meta(serial: &str, pkg: &str, apk: &str) -> (String, String) {
    if pkg.is_empty() || !apk.starts_with('/') { return (String::new(), String::new()); }
    ensure_app_meta_cache_loaded();
    let key = label_key(pkg, apk);
    let cache = APP_LABEL_CACHE.get_or_init(|| Mutex::new(HashMap::new()));
    let vcache = APP_VER_CACHE.get_or_init(|| Mutex::new(HashMap::new()));
    if let Ok(g) = cache.lock() {
        if let Some(v) = g.get(&key) {
            let ver = vcache.lock().ok().and_then(|m| m.get(&key).cloned()).unwrap_or_default();
            return (v.clone(), ver);
        }
    }
    let mut label = String::new();
    let mut version = String::new();
    if let Ok((_, man, _)) = adb_raw(serial, &["exec-out", "unzip", "-p", apk, "AndroidManifest.xml"], 15000) {
        if let Some(iref) = crate::apkicon::parse_manifest_icon(&man) {
            if let Some(vn) = iref.version_name { version = vn; }
            if let Some(lr) = iref.label {
                if let Some(t) = lr.text {
                    let t = t.trim().to_string();
                    if !t.is_empty() { label = t; }
                }
                if label.is_empty() {
                    if let Some(id) = lr.res_id {
                        if let Ok((_, arsc, _)) = adb_raw(serial, &["exec-out", "unzip", "-p", apk, "resources.arsc"], 20000) {
                            if let Some(s) = crate::apkicon::parse_arsc_strings(&arsc, id).into_iter().next() {
                                label = s.trim().to_string();
                            }
                        }
                    }
                }
            }
        }
    }
    if let Ok(mut g) = cache.lock() {
        if g.len() > 4000 { g.clear(); }
        g.insert(key.clone(), label.clone());
    }
    if let Ok(mut g) = vcache.lock() {
        if g.len() > 4000 { g.clear(); }
        g.insert(key, version.clone());
    }
    APP_META_DISK_DIRTY.store(true, Ordering::Release);
    (label, version)
}

fn resolve_labels_parallel(serial: &str, items: &[(String, String)]) -> HashMap<String, String> {
    ensure_app_meta_cache_loaded();
    let cache = APP_LABEL_CACHE.get_or_init(|| Mutex::new(HashMap::new()));
    let mut out: HashMap<String, String> = HashMap::new();
    let mut missing: Vec<(String, String)> = Vec::new();
    let mut seen: std::collections::HashSet<String> = std::collections::HashSet::new();
    if let Ok(g) = cache.lock() {
        for (pkg, apk) in items {
            if let Some(v) = g.get(&label_key(pkg, apk)) {
                out.insert(pkg.clone(), v.clone());
            } else if seen.insert(pkg.clone()) && !out.contains_key(pkg) {
                missing.push((pkg.clone(), apk.clone()));
            }
        }
    }
    if missing.is_empty() { return out; }
    let workers = 12usize.min(missing.len()).max(1);
    let chunk_size = (missing.len() + workers - 1) / workers;
    let out_m = Mutex::new(out);
    std::thread::scope(|scope| {
        for chunk in missing.chunks(chunk_size) {
            let out_ref = &out_m;
            scope.spawn(move || {
                for (pkg, apk) in chunk {
                    let lab = resolve_label(serial, pkg, apk);
                    if let Ok(mut g) = out_ref.lock() {
                        g.insert(pkg.clone(), lab);
                    }
                }
            });
        }
    });
    save_app_meta_cache();
    out_m.into_inner().unwrap_or_default()
}

fn resolve_metas_parallel(serial: &str, items: &[(String, String)]) -> HashMap<String, (String, String)> {
    ensure_app_meta_cache_loaded();
    let cache = APP_LABEL_CACHE.get_or_init(|| Mutex::new(HashMap::new()));
    let vcache = APP_VER_CACHE.get_or_init(|| Mutex::new(HashMap::new()));
    let mut out: HashMap<String, (String, String)> = HashMap::new();
    let mut missing: Vec<(String, String)> = Vec::new();
    let mut seen: std::collections::HashSet<String> = std::collections::HashSet::new();
    for (pkg, apk) in items {
        let key = label_key(pkg, apk);
        let hit = cache.lock().ok().and_then(|g| g.get(&key).cloned());
        if let Some(lab) = hit {
            let ver = vcache.lock().ok().and_then(|m| m.get(&key).cloned()).unwrap_or_default();
            out.insert(pkg.clone(), (lab, ver));
        } else if seen.insert(pkg.clone()) && !out.contains_key(pkg) {
            missing.push((pkg.clone(), apk.clone()));
        }
    }
    if missing.is_empty() { return out; }
    let workers = 20usize.min(missing.len()).max(1);
    let chunk_size = (missing.len() + workers - 1) / workers;
    let out_m = Mutex::new(out);
    std::thread::scope(|scope| {
        for chunk in missing.chunks(chunk_size) {
            let out_ref = &out_m;
            scope.spawn(move || {
                for (pkg, apk) in chunk {
                    let meta = resolve_meta(serial, pkg, apk);
                    if let Ok(mut g) = out_ref.lock() {
                        g.insert(pkg.clone(), meta);
                    }
                }
            });
        }
    });
    save_app_meta_cache();
    out_m.into_inner().unwrap_or_default()
}

fn remember_pkg_paths(serial: &str, map: &[(String, String)]) {
    let cache = PKG_PATHS_CACHE.get_or_init(|| Mutex::new(HashMap::new()));
    if let Ok(mut g) = cache.lock() {
        let entry = g.entry(serial.to_string()).or_default();
        for (pkg, apk) in map {
            entry.insert(pkg.clone(), apk.clone());
        }
    }
}

static LABEL_WARMING: OnceLock<Mutex<std::collections::HashSet<String>>> = OnceLock::new();
fn resolve_process_labels(serial: &str, procs: &[Value]) -> HashMap<String, String> {
    let mut bases: Vec<String> = Vec::new();
    for p in procs {
        let raw = p.get("name").and_then(|v| v.as_str()).unwrap_or("");
        let base = raw.split(':').next().unwrap_or(raw).trim();
        if base.contains('.') && !base.starts_with('.') && !bases.iter().any(|x| x == base) {
            bases.push(base.to_string());
        }
    }
    if bases.is_empty() { return HashMap::new(); }
    let paths = load_pkg_paths(serial);
    let items: Vec<(String, String)> = bases.iter().filter_map(|b| paths.get(b).map(|p| (b.clone(), p.clone()))).collect();
    if items.is_empty() { return HashMap::new(); }
    ensure_app_meta_cache_loaded();
    let cache = APP_LABEL_CACHE.get_or_init(|| Mutex::new(HashMap::new()));
    let mut out: HashMap<String, String> = HashMap::new();
    let mut missing: Vec<(String, String)> = Vec::new();
    if let Ok(g) = cache.lock() {
        for (pkg, apk) in &items {
            if let Some(lab) = g.get(&label_key(pkg, apk)) {
                if !lab.is_empty() {
                    out.insert(pkg.clone(), lab.clone());
                }
            } else {
                missing.push((pkg.clone(), apk.clone()));
            }
        }
    }
    if !missing.is_empty() {
        let warming = LABEL_WARMING.get_or_init(|| Mutex::new(std::collections::HashSet::new()));
        let should_start = warming.lock().map(|mut w| w.insert(serial.to_string())).unwrap_or(false);
        if should_start {
            let s = serial.to_string();
            std::thread::spawn(move || {
                let _ = resolve_labels_parallel(&s, &missing);
                if let Some(w) = LABEL_WARMING.get() {
                    if let Ok(mut g) = w.lock() {
                        g.remove(&s);
                    }
                }
            });
        }
    }
    out
}

#[derive(Clone)]
struct FgRecord {
    pkg: String,
    label: String,
    activity: String,
    path: String,
    since: u64,
    last: u64,
}

static FG_HISTORY: OnceLock<Mutex<HashMap<String, Vec<FgRecord>>>> = OnceLock::new();

fn now_millis() -> u64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0)
}

fn app_label_for_pkg(serial: &str, pkg: &str) -> String {
    if pkg.is_empty() { return String::new(); }
    let paths = load_pkg_paths(serial);
    if let Some(apk) = paths.get(pkg) {
        let lab = resolve_label(serial, pkg, apk);
        save_app_meta_cache();
        lab
    } else {
        String::new()
    }
}

fn parse_comp_line(line: &str) -> Option<(String, String)> {
    for tok in line.split_whitespace() {
        let t = tok.trim_matches(|c| c == '{' || c == '}' || c == ')' || c == ',' || c == ';');
        if let Some((pkg, act)) = t.split_once('/') {
            let pkg_ok = pkg.contains('.') && pkg.chars().all(|c| c.is_ascii_alphanumeric() || c == '_' || c == '.');
            if pkg_ok && !act.is_empty() {
                let act_full = if act.starts_with('.') {
                    format!("{}{}", pkg, act)
                } else {
                    act.to_string()
                };
                return Some((pkg.to_string(), act_full));
            }
        }
    }
    None
}

fn foreground_component(serial: &str) -> Option<(String, String)> {
    let out = sh_out(serial, "dumpsys activity activities 2>/dev/null | grep -E 'mResumedActivity|mFocusedActivity|topResumedActivity|ResumedActivity' | tail -4");
    for line in out.lines().rev() {
        if let Some(c) = parse_comp_line(line) { return Some(c); }
    }
    for cmd in [
        "dumpsys window 2>/dev/null | grep -E 'mCurrentFocus|mFocusedApp' | tail -6",
        "dumpsys window windows 2>/dev/null | grep -E 'mCurrentFocus|mFocusedApp' | tail -6",
    ] {
        let w = sh_out(serial, cmd);
        let lines: Vec<&str> = w.lines().collect();
        for line in lines.iter().rev() {
            if line.contains("mFocusedApp") {
                if let Some(c) = parse_comp_line(line) { return Some(c); }
            }
        }
        for line in lines.iter().rev() {
            if line.contains("mCurrentFocus") {
                if let Some(c) = parse_comp_line(line) { return Some(c); }
            }
        }
        for line in lines.iter().rev() {
            if let Some(c) = parse_comp_line(line) { return Some(c); }
        }
    }
    None
}

fn foreground(serial: &str) -> Value {
    let comp = match foreground_component(serial) {
        Some(c) => c,
        None => return json!({"ok":false, "error":"无法读取前台应用"}),
    };
    let (pkg, activity) = comp;
    let label = app_label_for_pkg(serial, &pkg);
    let path = load_pkg_paths(serial).get(&pkg).cloned().unwrap_or_default();
    let now = now_millis();
    let hist = FG_HISTORY.get_or_init(|| Mutex::new(HashMap::new()));
    let list_snapshot: Vec<FgRecord> = if let Ok(mut g) = hist.lock() {
        let list = g.entry(serial.to_string()).or_default();
        if let Some(last) = list.last_mut() {
            if last.pkg == pkg && last.activity == activity {
                last.last = now;
                if last.label.is_empty() && !label.is_empty() { last.label = label.clone(); }
                if last.path.is_empty() && !path.is_empty() { last.path = path.clone(); }
            } else {
                list.push(FgRecord { pkg: pkg.clone(), label: label.clone(), activity: activity.clone(), path: path.clone(), since: now, last: now });
                if list.len() > 120 { let cut = list.len() - 120; list.drain(0..cut); }
            }
        } else {
            list.push(FgRecord { pkg: pkg.clone(), label: label.clone(), activity: activity.clone(), path: path.clone(), since: now, last: now });
        }
        list.iter().rev().cloned().collect()
    } else {
        Vec::new()
    };
    let cur = list_snapshot.first().cloned().unwrap_or(FgRecord {
        pkg: pkg.clone(), label: label.clone(), activity: activity.clone(), path: path.clone(), since: now, last: now
    });
    let history: Vec<Value> = list_snapshot.iter().map(|r| json!({
        "pkg": r.pkg, "label": r.label, "activity": r.activity, "path": r.path, "since": r.since, "last": r.last
    })).collect();
    json!({
        "ok": true,
        "current": {
            "pkg": cur.pkg, "label": cur.label, "activity": cur.activity, "path": cur.path,
            "since": cur.since, "last": cur.last
        },
        "history": history
    })
}

fn cached_metas(items: &[(String, String)]) -> HashMap<String, (String, String)> {
    ensure_app_meta_cache_loaded();
    let cache = APP_LABEL_CACHE.get_or_init(|| Mutex::new(HashMap::new()));
    let vcache = APP_VER_CACHE.get_or_init(|| Mutex::new(HashMap::new()));
    let mut out = HashMap::new();
    if let Ok(g) = cache.lock() {
        for (pkg, apk) in items {
            let key = label_key(pkg, apk);
            if let Some(lab) = g.get(&key) {
                let ver = vcache.lock().ok().and_then(|m| m.get(&key).cloned()).unwrap_or_default();
                out.insert(pkg.clone(), (lab.clone(), ver));
            }
        }
    }
    out
}

fn apps(serial: &str, meta: bool, cached: bool) -> Value {
    let out = match adb_text(serial, &["shell", pm_packages_script()], 30000) {
        Ok((_, o, e)) => format!("{}{}", o, e),
        Err(e) => return json!({"ok":false, "error":e}),
    };
    let mut sec: HashMap<String, Vec<String>> = HashMap::new();
    let mut cur = String::new();
    for raw in out.lines() {
        let l = raw.trim_end_matches('\r');
        if l.starts_with('@') && l.len() == 2 {
            cur = l[1..].to_string();
            sec.entry(cur.clone()).or_default();
            continue;
        }
        if !cur.is_empty() {
            sec.entry(cur.clone()).or_default().push(l.to_string());
        }
    }
    let get = |k: &str| -> Vec<String> { sec.get(k).cloned().unwrap_or_default() };
    let sdk: i32 = get("S").first().and_then(|x| x.trim().parse().ok()).unwrap_or(0);
    remember_device_sdk(serial, sdk);
    let third: std::collections::HashSet<String> = get("T").iter().filter_map(|l| l.strip_prefix("package:")).map(|x| x.trim().to_string()).collect();
    let disabled: std::collections::HashSet<String> = get("D").iter().filter_map(|l| l.strip_prefix("package:")).map(|x| x.trim().to_string()).collect();
    let mut map: Vec<(String, String)> = Vec::new();
    let mut sizes: HashMap<String, u64> = HashMap::new();
    let mut size_by_path: HashMap<String, u64> = HashMap::new();
    for l in get("Z") {
        if let Some((sz, path)) = l.trim().split_once('|') {
            if let Ok(n) = sz.trim().parse::<u64>() {
                size_by_path.insert(path.trim().to_string(), n);
            }
        }
    }
    for l in get("F") {
        if let Some(rest) = l.strip_prefix("package:") {
            if let Some((path, pkg)) = rest.rsplit_once('=') {
                let p = pkg.trim().to_string();
                let apk = path.trim().to_string();
                if !p.is_empty() {
                    if let Some(n) = size_by_path.get(&apk).copied() {
                        sizes.insert(p.clone(), n);
                    }
                    map.push((p, apk));
                }
            }
        }
    }
    remember_pkg_paths(serial, &map);
    let metas = if meta {
        resolve_metas_parallel(serial, &map)
    } else if cached {
        cached_metas(&map)
    } else {
        HashMap::new()
    };
    let mut list = Vec::new();
    for (pkg, path) in map {
        let (label, version) = metas.get(&pkg).cloned().unwrap_or_default();
        let size = sizes.get(&pkg).copied().unwrap_or(0);
        list.push(json!({
            "pkg": pkg,
            "label": label,
            "version": version,
            "path": path,
            "size": size,
            "system": !third.contains(&pkg),
            "frozen": disabled.contains(&pkg)
        }));
    }
    list.sort_by(|a, b| {
        let fa = a["frozen"].as_bool().unwrap_or(false) as u8 + a["system"].as_bool().unwrap_or(false) as u8;
        let fb = b["frozen"].as_bool().unwrap_or(false) as u8 + b["system"].as_bool().unwrap_or(false) as u8;
        fa.cmp(&fb).then_with(|| a["pkg"].as_str().unwrap_or("").cmp(b["pkg"].as_str().unwrap_or("")))
    });
    json!({"ok":true, "sdk":sdk, "apps":list})
}

fn app_meta(serial: &str, p: &Value) -> Value {
    let mut items: Vec<(String, String)> = Vec::new();
    if let Some(arr) = p.get("items").and_then(|x| x.as_array()) {
        for it in arr {
            let pkg = it.get("pkg").and_then(|x| x.as_str()).unwrap_or("").trim();
            let path = it.get("path").and_then(|x| x.as_str()).unwrap_or("").trim();
            if !pkg.is_empty() && path.starts_with('/') {
                items.push((pkg.to_string(), path.to_string()));
            }
        }
    }
    if items.is_empty() {
        return json!({"ok":true, "meta":{}});
    }
    let metas = resolve_metas_parallel(serial, &items);
    let mut obj = serde_json::Map::new();
    for (pkg, (label, version)) in metas {
        obj.insert(pkg, json!({"label":label, "version":version}));
    }
    json!({"ok":true, "meta":Value::Object(obj)})
}

fn parse_launcher_from_dump(dump: &str, pkg: &str) -> String {
    let lines: Vec<&str> = dump.lines().collect();
    let mut i = 0;
    while i < lines.len() {
        if lines[i].trim() == "android.intent.action.MAIN:" {
            let mut j = i + 1;
            let mut candidate = String::new();
            let mut has_launcher = false;
            while j < lines.len() && j < i + 80 {
                let t = lines[j].trim();
                if t.starts_with("android.intent.action.") && j > i + 1 {
                    break;
                }
                if t.contains(" filter ") {
                    if has_launcher && !candidate.is_empty() {
                        return candidate;
                    }
                    let toks: Vec<&str> = t.split_whitespace().collect();
                    candidate = toks.iter().find(|x| x.contains('/')).map(|x| x.to_string()).unwrap_or_default();
                    has_launcher = false;
                }
                if t == "Category: \"android.intent.category.LAUNCHER\"" {
                    has_launcher = true;
                }
                j += 1;
            }
            if has_launcher && !candidate.is_empty() {
                return candidate;
            }
        }
        i += 1;
    }
    if !pkg.is_empty() {
        if let Some(idx) = dump.find("android.intent.action.MAIN") {
            let sub = &dump[idx..];
            if let Some(p) = sub.find('/') {
                let start = sub[..p].rfind(|c: char| c == ' ' || c == '\t' || c == '\n').map(|x| x + 1).unwrap_or(0);
                let end = sub[p..].find(|c: char| c.is_whitespace()).map(|x| idx + p + x).unwrap_or(idx + p);
                return sub[start..end].to_string();
            }
        }
    }
    String::new()
}

fn appinfo(serial: &str, pkg: &str) -> Value {
    if pkg.is_empty() {
        return json!({"ok":false, "error":"包名为空"});
    }
    let label = load_pkg_paths(serial)
        .get(pkg)
        .map(|apk| resolve_label(serial, pkg, apk))
        .unwrap_or_default();
    let dump = sh_out(serial, &format!("dumpsys package {} 2>&1", q(pkg)));
    let mut version_name = String::new();
    let mut version_code = String::new();
    let mut first_install = String::new();
    let mut code_path = String::new();
    for l in dump.lines() {
        let t = l.trim();
        if version_name.is_empty() {
            if let Some(v) = t.strip_prefix("versionName=") {
                version_name = v.trim().to_string();
            }
        }
        if version_code.is_empty() {
            if let Some(v) = t.strip_prefix("versionCode=") {
                version_code = v.split_whitespace().next().unwrap_or("").to_string();
            }
        }
        if first_install.is_empty() {
            if let Some(v) = t.strip_prefix("firstInstallTime=") {
                first_install = v.trim().to_string();
            }
        }
        if code_path.is_empty() {
            if let Some(v) = t.strip_prefix("codePath=") {
                code_path = v.trim().to_string();
            }
        }
    }
    let sdk: i32 = sh_first_line(serial, "getprop ro.build.version.sdk").parse().unwrap_or(0);
    let mut activity = String::new();
    if sdk >= 24 {
        let a = sh_out(serial, &format!("cmd package resolve-activity --brief -a android.intent.action.MAIN -c android.intent.category.LAUNCHER -p {} 2>/dev/null | tail -1", q(pkg)));
        let last = a.lines().last().unwrap_or("").trim().to_string();
        if last.contains('/') {
            activity = last;
        }
    }
    if activity.is_empty() {
        activity = parse_launcher_from_dump(&dump, pkg);
    }
    json!({"ok":true, "pkg":pkg, "label":label, "version_name":version_name, "version_code":version_code, "first_install":first_install, "code_path":code_path, "activity":activity})
}

fn app_action(p: &Value) -> Value {
    let serial = s(p, "serial");
    let action = s(p, "op");
    let pkg = s(p, "pkg");
    match action.as_str() {
        "install" => {
            let path = s(p, "path");
            if serial.trim().is_empty() {
                return json!({"ok":false, "error":"设备未连接"});
            }
            if path.is_empty() {
                return json!({"ok":false, "error":"未选择 APK 文件"});
            }
            match adb_install_apk(&serial, &path, 180000) {
                Ok((_, o, e)) => {
                    let all = format!("{}{}", o, e);
                    json!({"ok": all.contains("Success"), "msg": all.trim(), "error": if all.contains("Success") { String::new() } else { all.trim().to_string() }})
                }
                Err(e) => json!({"ok":false, "error":e}),
            }
        }
        "install_cancel" => {
            let canceled = install_job_cancel(&serial);
            json!({"ok":true, "canceled":canceled, "msg": if canceled { "已取消安装" } else { "没有正在进行的安装任务" }})
        }
        "uninstall" => {
            if pkg.is_empty() {
                return json!({"ok":false, "error":"包名为空"});
            }
            let mut res = adb_text(&serial, &["uninstall", &pkg], 90000);
            let mut ok = match &res {
                Ok((_, o, e)) => format!("{}{}", o, e).contains("Success"),
                Err(_) => false,
            };
            let mut msg = match &res {
                Ok((_, o, e)) => format!("{}{}", o, e).trim().to_string(),
                Err(e) => e.clone(),
            };
            if !ok && !root_mode(&serial).is_empty() {
                let (c, m) = root_sh(&serial, &format!("pm uninstall {} 2>&1", pkg));
                msg = m.trim().to_string();
                ok = msg.contains("Success") || c == 0;
            }
            let _ = &mut res;
            json!({"ok":ok, "msg":msg, "error": if ok { String::new() } else { msg }})
        }
        "open" => {
            if pkg.is_empty() {
                return json!({"ok":false, "error":"包名为空"});
            }
            let activity = s(p, "activity");
            let mut msg = String::new();
            let mut ok = false;
            if !activity.is_empty() {
                let o = sh_out(&serial, &format!("am start -n {} 2>&1", q(&activity)));
                msg = o.trim().to_string();
                ok = !msg.contains("Error") && !msg.to_lowercase().contains("does not exist") && !msg.contains("Exception");
            }
            if !ok {
                let mut best = String::new();
                for (i, cat) in ["android.intent.category.LAUNCHER", "android.intent.category.LEANBACK_LAUNCHER"].iter().enumerate() {
                    let o = sh_out(&serial, &format!("monkey -p {} -c {} 1 2>&1", q(&pkg), cat));
                    if i == 0 {
                        best = o.trim().to_string();
                    }
                    let lower = o.to_lowercase();
                    if lower.contains("events injected: 1") || lower.contains("events injected: 1") {
                        msg = o.trim().to_string();
                        ok = true;
                        break;
                    }
                    if !lower.contains("no activities") && !lower.contains("aborted") {
                        msg = o.trim().to_string();
                        ok = true;
                        break;
                    }
                }
                if !ok && best.is_empty() {
                    msg = best;
                }
            }
            json!({"ok":ok, "msg":msg, "error": if ok { String::new() } else { msg }})
        }
        "clear" => {
            let o = sh_out(&serial, &format!("pm clear {} 2>&1", q(&pkg)));
            let ok = o.contains("Success");
            json!({"ok":ok, "msg":o.trim(), "error": if ok { String::new() } else { o.trim().to_string() }})
        }
        "freeze" | "unfreeze" => {
            let freeze = action == "freeze";
            let script = if freeze {
                format!("pm disable-user --user 0 {} 2>&1", q(&pkg))
            } else {
                format!("pm enable {} 2>&1", q(&pkg))
            };
            let mut o = sh_out(&serial, &script);
            let want = if freeze { "disabled" } else { "enabled" };
            let mut ok = o.to_lowercase().contains(want) && !o.contains("Error") && !o.contains("Exception");
            if freeze && !ok {
                let o2 = sh_out(&serial, &format!("pm disable {} 2>&1", q(&pkg)));
                o = format!("{}\n{}", o.trim(), o2.trim());
                ok = o2.to_lowercase().contains("disabled") && !o2.contains("Error");
            }
            if !ok && !root_mode(&serial).is_empty() {
                let (c, m) = root_sh(&serial, &script);
                o = m.trim().to_string();
                ok = o.to_lowercase().contains(want) || c == 0;
            }
            json!({"ok":ok, "msg":o.trim(), "error": if ok { String::new() } else { o.trim().to_string() }})
        }
        "force-stop" => {
            let o = sh_out(&serial, &format!("am force-stop {} 2>&1", q(&pkg)));
            json!({"ok":!o.contains("Error"), "msg":o.trim()})
        }
        "export" => {
            let dir = s(p, "dir");
            let apk = s(p, "apk");
            let apk = if apk.is_empty() { s(p, "path") } else { apk };
            if dir.is_empty() || apk.is_empty() {
                return json!({"ok":false, "error":"缺少路径"});
            }
            let name = apk.rsplit('/').next().unwrap_or("app.apk").to_string();
            let app_name = s(p, "name").trim().to_string();
            let app_ver = s(p, "version").trim().to_string();
            let mut base = if app_name.is_empty() {
                name.trim_end_matches(".apk").to_string()
            } else if app_ver.is_empty() {
                app_name
            } else {
                format!("{} {}", app_name, app_ver)
            };
            base = base
                .chars()
                .map(|c| {
                    if c == '\\' || c == '/' || c == ':' || c == '*' || c == '?' || c == '"' || c == '<' || c == '>' || c == '|' || c.is_control() {
                        ' '
                    } else {
                        c
                    }
                })
                .collect::<String>()
                .split_whitespace()
                .collect::<Vec<_>>()
                .join(" ");
            let base = base.trim().trim_matches('.').trim().to_string();
            let file_name = if base.is_empty() { name } else { format!("{}.apk", base) };
            let local = format!("{}\\{}", dir.trim_end_matches('\\'), file_name);
            match adb_text(&serial, &["pull", &apk, &local], 180000) {
                Ok((c, o, e)) => {
                    let size = std::fs::metadata(&local).map(|m| m.len()).unwrap_or(0);
                    json!({"ok": c == 0, "msg": format!("{}{}", o, e).trim(), "path": local, "size": size})
                }
                Err(e) => json!({"ok":false, "error":e}),
            }
        }
        _ => json!({"ok":false, "error":"未知操作"}),
    }
}

fn parse_ps(out: &str) -> Vec<Value> {
    let mut list = Vec::new();
    let mut name_idx = 8usize;
    let mut started = false;
    for raw in out.lines() {
        let l = raw.trim_end_matches('\r');
        if l.trim().is_empty() {
            continue;
        }
        if !started {
            let th: Vec<&str> = l.split_whitespace().collect();
            if th.iter().any(|x| *x == "NAME") {
                name_idx = th.iter().position(|x| *x == "NAME").unwrap_or(8);
                started = true;
            }
            continue;
        }
        let t: Vec<&str> = l.split_whitespace().collect();
        if t.len() < 4 {
            continue;
        }
        let pid: i64 = t.get(1).and_then(|x| x.parse().ok()).unwrap_or(0);
        if pid <= 0 {
            continue;
        }
        let user = t[0].to_string();
        let ppid: i64 = t.get(2).and_then(|x| x.parse().ok()).unwrap_or(0);
        let vsz: i64 = t.get(3).and_then(|x| x.parse().ok()).unwrap_or(0);
        let rss: i64 = t.get(4).and_then(|x| x.parse().ok()).unwrap_or(0);
        let name = if t.len() > name_idx {
            t[name_idx..].join(" ")
        } else {
            t[t.len() - 1].to_string()
        };
        list.push(json!({"pid": pid, "user": user, "ppid": ppid, "vsz": vsz, "rss": rss, "name": name}));
    }
    list
}

fn processes(serial: &str, meta: bool) -> Value {
    let out = sh_out(serial, "ps -A 2>/dev/null || ps");
    if out.trim().is_empty() {
        return json!({"ok":false, "error":"无法获取进程列表"});
    }
    let mut li = parse_ps(&out);
    if li.is_empty() {
        let out2 = sh_out(serial, "ps");
        let li2 = parse_ps(&out2);
        if li2.is_empty() {
            return json!({"ok":false, "error":"无法解析进程列表", "raw": out.chars().take(400).collect::<String>()});
        }
        li = li2;
    }
    let labels = if meta { resolve_process_labels(serial, &li) } else { HashMap::new() };
    for v in li.iter_mut() {
        let name = v.get("name").and_then(|x| x.as_str()).unwrap_or("");
        let base = name.split(':').next().unwrap_or(name);
        if let Some(lab) = labels.get(base) {
            if !lab.is_empty() {
                if let Some(obj) = v.as_object_mut() {
                    obj.insert("label".to_string(), json!(lab));
                }
            }
        }
    }
    json!({"ok":true, "procs":li})
}

fn procinfo(serial: &str, pid: i64) -> Value {
    if pid <= 0 { return json!({"ok":false, "error":"无效的 PID"}); }
    let script = format!(r#"echo @STATUS
cat /proc/{0}/status 2>/dev/null
echo @CMD
tr '\0' ' ' < /proc/{0}/cmdline 2>/dev/null
echo
echo @EXE
readlink /proc/{0}/exe 2>/dev/null
echo @CWD
readlink /proc/{0}/cwd 2>/dev/null
echo @UPTIME
cat /proc/uptime
echo @END"#, pid);
    let out = sh_out(serial, &script);
    if !out.contains("@STATUS") {
        return json!({"ok":false, "error": if out.trim().is_empty() { "无法读取进程信息".to_string() } else { out.trim().to_string() }});
    }
    let mut sec: HashMap<String, Vec<String>> = HashMap::new();
    let mut cur = String::new();
    for raw in out.lines() {
        let l = raw.trim_end_matches('\r');
        if l.trim() == "@STATUS" || l.trim() == "@CMD" || l.trim() == "@EXE" || l.trim() == "@CWD" || l.trim() == "@UPTIME" || l.trim() == "@END" {
            cur = l.trim().trim_start_matches('@').to_string();
            sec.entry(cur.clone()).or_default();
            continue;
        }
        if !cur.is_empty() {
            sec.entry(cur.clone()).or_default().push(l.to_string());
        }
    }
    let get = |k: &str| -> Vec<String> { sec.get(k).cloned().unwrap_or_default() };
    let mut st: HashMap<String, String> = HashMap::new();
    for l in get("STATUS") {
        if let Some((k, v)) = l.split_once(':') {
            st.insert(k.trim().to_string(), v.trim().to_string());
        }
    }
    let num = |k: &str| -> u64 {
        st.get(k).and_then(|v| v.split_whitespace().next()).and_then(|x| x.parse::<u64>().ok()).unwrap_or(0)
    };
    let name = st.get("Name").cloned().unwrap_or_default();
    let state = st.get("State").cloned().unwrap_or_default();
    let ppid = num("PPid");
    let threads = num("Threads");
    let vm_size = num("VmSize");
    let vm_rss = num("VmRSS");
    let vm_swap = num("VmSwap");
    let uid = st.get("Uid").and_then(|v| v.split_whitespace().next()).map(|x| x.to_string()).unwrap_or_default();
    let gid = st.get("Gid").and_then(|v| v.split_whitespace().next()).map(|x| x.to_string()).unwrap_or_default();
    let cmdline = get("CMD").iter().map(|x| x.trim()).filter(|x| !x.is_empty()).collect::<Vec<_>>().join(" ");
    let exe = get("EXE").iter().map(|x| x.trim()).filter(|x| !x.is_empty()).collect::<Vec<_>>().join(" ");
    let cwd = get("CWD").iter().map(|x| x.trim()).filter(|x| !x.is_empty()).collect::<Vec<_>>().join(" ");
    let uptime: f64 = get("UPTIME").first().and_then(|l| l.split_whitespace().next()).and_then(|x| x.parse::<f64>().ok()).unwrap_or(0.0);
    json!({
        "ok": true,
        "pid": pid,
        "name": name,
        "state": state,
        "ppid": ppid,
        "threads": threads,
        "vm_size_kb": vm_size,
        "vm_rss_kb": vm_rss,
        "vm_swap_kb": vm_swap,
        "uid": uid,
        "gid": gid,
        "cmdline": cmdline,
        "exe": exe,
        "cwd": cwd,
        "uptime": uptime
    })
}

fn kill_pid(serial: &str, pid: i64) -> Value {
    if pid <= 1 {
        return json!({"ok":false, "error":"无效 PID"});
    }
    let o = sh_out(serial, &format!("kill -9 {} 2>&1", pid));
    let mut ok = !is_err_out(&o) || o.trim().is_empty();
    let mut msg = o.trim().to_string();
    if !ok && !root_mode(serial).is_empty() {
        let (_, m) = root_sh(serial, &format!("kill -9 {} 2>&1", pid));
        let o2 = sh_out(serial, &format!("kill -0 {} 2>&1", pid));
        msg = m.trim().to_string();
        ok = !o2.contains("No such process");
    }
    json!({"ok":ok, "msg":msg, "error": if ok { String::new() } else { msg }})
}

fn is_month(s: &str) -> bool {
    matches!(s, "Jan" | "Feb" | "Mar" | "Apr" | "May" | "Jun" | "Jul" | "Aug" | "Sep" | "Oct" | "Nov" | "Dec")
}

fn parse_ls(out: &str) -> Result<Vec<Value>, String> {
    let mut entries = Vec::new();
    let mut err = String::new();
    for raw in out.lines() {
        let l = raw.trim_end_matches('\r');
        let lb = l.as_bytes();
        if lb.len() < 10 {
            continue;
        }
        let c0 = lb[0] as char;
        if c0 != 'd' && c0 != '-' && c0 != 'l' && c0 != 'c' && c0 != 'b' && c0 != 'p' && c0 != 's' {
            if l.to_lowercase().contains("no such file") || l.to_lowercase().contains("permission denied") {
                err = l.trim().to_string();
            }
            continue;
        }
        let valid = lb[1..10].iter().all(|b| b"rwxstST-".contains(b));
        if !valid {
            continue;
        }
        let t: Vec<&str> = l.split_whitespace().collect();
        if t.len() < 8 {
            continue;
        }
        let size: u64 = t[4].parse().unwrap_or(0);
        let (date, name_idx) = if is_month(t[5]) {
            (format!("{} {} {}", t[5], t[6], t[7]), 8usize)
        } else {
            (format!("{} {}", t[5], t.get(6).cloned().unwrap_or("")), 7usize)
        };
        if t.len() <= name_idx {
            continue;
        }
        let full = t[name_idx..].join(" ");
        let (name, target) = if c0 == 'l' {
            if let Some((a, b)) = full.split_once(" -> ") {
                (a.to_string(), b.to_string())
            } else {
                (full.clone(), String::new())
            }
        } else {
            (full.clone(), String::new())
        };
        if name == "." || name == ".." {
            continue;
        }
        entries.push(json!({
            "name": name,
            "dir": c0 == 'd',
            "link": c0 == 'l',
            "target": target,
            "size": size,
            "perm": t[0],
            "date": date
        }));
    }
    if !err.is_empty() && entries.is_empty() {
        return Err(err);
    }
    entries.sort_by(|a, b| {
        let da = a["dir"].as_bool().unwrap_or(false) as u8;
        let db = b["dir"].as_bool().unwrap_or(false) as u8;
        db.cmp(&da).then_with(|| a["name"].as_str().unwrap_or("").to_lowercase().cmp(&b["name"].as_str().unwrap_or("").to_lowercase()))
    });
    Ok(entries)
}

fn ls_dir(serial: &str, path: &str) -> Value {
    let path = if path.trim().is_empty() { "/" } else { path.trim() };
    let list_path = format!("{}/.", path.trim_end_matches('/'));
    let out = sh_out(serial, &format!("ls -la {} 2>&1", q(&list_path)));
    if out.contains("No such file") || out.contains("Permission denied") || out.contains("Not a directory") {
        return json!({"ok":false, "error": out.trim(), "path": path});
    }
    match parse_ls(&out) {
        Ok(entries) => json!({"ok":true, "path": path, "entries": entries}),
        Err(e) => json!({"ok":false, "error": e, "path": path}),
    }
}

fn file_op(p: &Value) -> Value {
    let serial = s(p, "serial");
    let op = s(p, "op");
    match op.as_str() {
        "mkdir" => {
            let path = s(p, "path");
            let o = sh_out(&serial, &format!("mkdir -p {} 2>&1", q(&path)));
            let ok = o.trim().is_empty() || !is_err_out(&o);
            json!({"ok":ok, "msg":o.trim(), "error": if ok { String::new() } else { o.trim().to_string() }})
        }
        "remove" => {
            let path = s(p, "path");
            if path == "/" || path.is_empty() {
                return json!({"ok":false, "error":"非法路径"});
            }
            let o = sh_out(&serial, &format!("rm -rf {} 2>&1", q(&path)));
            let ok = o.trim().is_empty() || !is_err_out(&o);
            json!({"ok":ok, "msg":o.trim(), "error": if ok { String::new() } else { o.trim().to_string() }})
        }
        "rename" => {
            let from = s(p, "from");
            let to = s(p, "to");
            let o = sh_out(&serial, &format!("mv {} {} 2>&1", q(&from), q(&to)));
            let ok = o.trim().is_empty() || !is_err_out(&o);
            json!({"ok":ok, "msg":o.trim(), "error": if ok { String::new() } else { o.trim().to_string() }})
        }
        "touch" => {
            let path = s(p, "path");
            if path.trim().is_empty() || path == "/" {
                return json!({"ok":false, "error":"非法路径"});
            }
            let o = sh_out(&serial, &format!("touch {} 2>&1", q(&path)));
            let ok = o.trim().is_empty() || !is_err_out(&o);
            json!({"ok":ok, "msg":o.trim(), "error": if ok { String::new() } else { o.trim().to_string() }})
        }
        "chmod" => {
            let path = s(p, "path");
            let mode = s(p, "mode");
            if path.trim().is_empty() {
                return json!({"ok":false, "error":"缺少路径"});
            }
            let m: String = mode.trim().trim_start_matches('0').to_string();
            let m = if m.is_empty() { "0".to_string() } else { m };
            if m.len() > 4 || !m.chars().all(|c| ('0'..='7').contains(&c)) {
                return json!({"ok":false, "error":"权限需为 3~4 位八进制，如 644 / 755"});
            }
            let o = sh_out(&serial, &format!("chmod {} {} 2>&1", m, q(&path)));
            let ok = o.trim().is_empty() || !is_err_out(&o);
            json!({"ok":ok, "msg":o.trim(), "error": if ok { String::new() } else { o.trim().to_string() }})
        }
        "push" => {
            let local = s(p, "local");
            let remote = s(p, "remote");
            if local.is_empty() || remote.is_empty() {
                return json!({"ok":false, "error":"缺少路径"});
            }
            let is_dir = sh_out(&serial, &format!("test -d {} && echo 1 || echo 0", q(&remote))).trim() == "1";
            let mut remote_target = remote.clone();
            if is_dir || remote.ends_with('/') {
                let base = std::path::Path::new(&local)
                    .file_name()
                    .map(|x| x.to_string_lossy().to_string())
                    .unwrap_or_default();
                if !base.is_empty() {
                    let root = remote.trim_end_matches('/');
                    remote_target = if root.is_empty() { format!("/{}", base) } else { format!("{}/{}", root, base) };
                }
            }
            match adb_text(&serial, &["push", &local, &remote_target], 600000) {
                Ok((c, o, e)) => json!({"ok": c == 0, "msg": format!("{}{}", o, e).trim(), "error": if c == 0 { String::new() } else { format!("{}{}", o, e).trim().to_string() }}),
                Err(e) => json!({"ok":false, "error":e}),
            }
        }
        "pull" => {
            let remote = s(p, "remote");
            let local = s(p, "local");
            if local.is_empty() || remote.is_empty() {
                return json!({"ok":false, "error":"缺少路径"});
            }
            match adb_text(&serial, &["pull", &remote, &local], 600000) {
                Ok((c, o, e)) => json!({"ok": c == 0, "msg": format!("{}{}", o, e).trim(), "error": if c == 0 { String::new() } else { format!("{}{}", o, e).trim().to_string() }}),
                Err(e) => json!({"ok":false, "error":e}),
            }
        }
        _ => json!({"ok":false, "error":"未知文件操作"}),
    }
}

pub fn screenshot(serial: &str) -> Result<Vec<u8>, String> {
    ensure_startup_ready();
    let (_, o, _) = adb_raw(serial, &["exec-out", "screencap", "-p"], 20000)?;
    if o.len() > 8 && o[0] == 0x89 && o[1] == 0x50 && o[2] == 0x4E && o[3] == 0x47 {
        return Ok(o);
    }
    let _ = sh_out(serial, "screencap -p /data/local/tmp/_ol_shot.png 2>&1");
    let (_, o2, _) = adb_raw(serial, &["exec-out", "cat", "/data/local/tmp/_ol_shot.png"], 20000)?;
    let _ = sh_out(serial, "rm -f /data/local/tmp/_ol_shot.png");
    if o2.len() > 8 && o2[0] == 0x89 && o2[1] == 0x50 {
        Ok(o2)
    } else {
        Err("截图失败：设备未返回有效 PNG 数据".into())
    }
}

static ICON_CACHE: OnceLock<Mutex<HashMap<String, Option<(Vec<u8>, &'static str)>>>> = OnceLock::new();

fn image_mime(b: &[u8]) -> Option<&'static str> {
    if b.len() > 8 && b[0] == 0x89 && b[1] == 0x50 && b[2] == 0x4E && b[3] == 0x47 {
        Some("image/png")
    } else if b.len() > 12 && &b[0..4] == b"RIFF" && &b[8..12] == b"WEBP" {
        Some("image/webp")
    } else if b.len() > 3 && b[0] == 0xFF && b[1] == 0xD8 && b[2] == 0xFF {
        Some("image/jpeg")
    } else {
        None
    }
}

fn read_apk_entry(serial: &str, apk: &str, entry: &str) -> Option<Vec<u8>> {
    let (_, out, _) = adb_raw(serial, &["exec-out", "unzip", "-p", apk, entry], 15000).ok()?;
    if image_mime(&out).is_some() && out.len() > 32 && out.len() < 8 * 1024 * 1024 {
        Some(out)
    } else {
        None
    }
}

fn fallback_icon_entries(serial: &str, apk: &str) -> Vec<String> {
    let cmd = format!("unzip -l {} 2>/dev/null", q(apk));
    let out = match adb_text(serial, &["shell", &cmd], 12000) {
        Ok((_, o, _)) => o,
        Err(_) => return Vec::new(),
    };
    let mut items: Vec<(i32, u64, String)> = Vec::new();
    for line in out.lines() {
        let t = line.trim();
        let toks: Vec<&str> = t.split_whitespace().collect();
        if toks.len() < 4 { continue; }
        let size: u64 = match toks[0].parse() { Ok(x) => x, Err(_) => continue };
        if size < 64 || size > 4 * 1024 * 1024 { continue; }
        let pos = t.find(toks[3]).unwrap_or(0);
        let name = t[pos..].trim().to_string();
        let low = name.to_ascii_lowercase();
        if !(low.ends_with(".png") || low.ends_with(".webp")) { continue; }
        let base = low.rsplit('/').next().unwrap_or(&low);
        let prio = if base == "ic_launcher.png" || base == "ic_launcher.webp" || base == "ic_launcher_round.png" {
            100
        } else if base.contains("ic_launcher") && !base.contains("background") {
            90
        } else if base == "app_icon.png" || base == "app_icon.webp" {
            85
        } else if base == "icon.png" || base == "icon.webp" {
            80
        } else if base.contains("launcher") && !base.contains("bg") && !base.contains("background") {
            70
        } else if base.contains("icon") && !base.contains("ic_") && !base.contains("notify") && !base.contains("small") && !base.contains("stat") && !base.contains("splash") {
            50
        } else {
            0
        };
        if prio > 0 {
            items.push((prio, size, name));
        }
    }
    items.sort_by(|a, b| b.0.cmp(&a.0).then_with(|| b.1.cmp(&a.1)));
    let mut res = Vec::new();
    for (_, _, n) in items {
        if !res.contains(&n) { res.push(n); }
        if res.len() >= 6 { break; }
    }
    res
}

fn extract_icon_bytes(serial: &str, pkg: &str, path_hint: &str) -> Result<(Vec<u8>, &'static str), String> {
    let apk = if path_hint.starts_with('/') {
        path_hint.to_string()
    } else {
        let cmd = format!("pm path {} 2>/dev/null | head -1 | cut -d: -f2", q(pkg));
        sh_out(serial, &cmd).trim().to_string()
    };
    if apk.is_empty() || !apk.starts_with('/') {
        return Err("未找到 APK 路径".into());
    }
    let mut entries: Vec<String> = Vec::new();
    if let Ok((_, man, _)) = adb_raw(serial, &["exec-out", "unzip", "-p", &apk, "AndroidManifest.xml"], 12000) {
        if let Some(iref) = crate::apkicon::parse_manifest_icon(&man) {
            if let Some(p) = iref.path {
                entries.push(p);
            }
            if let Some(id) = iref.res_id {
                if let Ok((_, arsc, _)) = adb_raw(serial, &["exec-out", "unzip", "-p", &apk, "resources.arsc"], 15000) {
                    for p in crate::apkicon::parse_arsc_icon_paths(&arsc, id) {
                        if !entries.contains(&p) { entries.push(p); }
                    }
                }
            }
        }
    }
    for p in fallback_icon_entries(serial, &apk) {
        if !entries.contains(&p) { entries.push(p); }
    }
    entries.truncate(24);
    for e in entries {
        if let Some(bytes) = read_apk_entry(serial, &apk, &e) {
            if let Some(mime) = image_mime(&bytes) {
                return Ok((bytes, mime));
            }
        }
    }
    Err("未找到可用的应用图标".into())
}

pub fn icon(serial: &str, pkg: &str, path_hint: &str) -> Result<(Vec<u8>, &'static str), String> {
    if pkg.is_empty() {
        return Err("包名为空".into());
    }
    let key = format!("{}|{}|{}", serial, pkg, if path_hint.starts_with('/') { path_hint } else { "" });
    let cache = ICON_CACHE.get_or_init(|| Mutex::new(HashMap::new()));
    if let Ok(g) = cache.lock() {
        if let Some(v) = g.get(&key) {
            return match v {
                Some((b, m)) => Ok((b.clone(), *m)),
                None => Err("无图标".into()),
            };
        }
    }
    let res = extract_icon_bytes(serial, pkg, path_hint);
    if let Ok(mut g) = cache.lock() {
        if g.len() > 900 { g.clear(); }
        g.insert(key, res.as_ref().ok().map(|(b, m)| (b.clone(), *m)));
    }
    res
}

fn shot_save(serial: &str, dir: &str) -> Value {
    let bytes = match screenshot(serial) {
        Ok(b) => b,
        Err(e) => return json!({"ok":false, "error":e}),
    };
    let dir = if dir.is_empty() {
        let up = std::env::var("USERPROFILE").unwrap_or_default();
        format!("{}\\Pictures", up)
    } else {
        dir.to_string()
    };
    let _ = std::fs::create_dir_all(&dir);
    let fname = format!("screenshot_{}_{}.png", clean_name(serial), now_stamp());
    let path = Path::new(&dir).join(&fname);
    match std::fs::write(&path, &bytes) {
        Ok(_) => json!({"ok":true, "path": path.to_string_lossy(), "size": bytes.len()}),
        Err(e) => json!({"ok":false, "error":e.to_string()}),
    }
}

fn soft_off_failed(out: &str) -> bool {
    let l = out.to_lowercase();
    l.contains("exception")
        || l.contains("denial")
        || l.contains("denied")
        || l.contains("error")
        || l.contains("unknown")
        || l.contains("not found")
}

fn soft_poweroff(serial: &str) -> (bool, String) {
    let out = sh_out(serial, "svc power shutdown 2>&1");
    if !soft_off_failed(&out) {
        return (true, out);
    }
    let (code, msg) = root_sh(serial, "svc power shutdown");
    if code == 0 && !soft_off_failed(&msg) {
        return (true, msg);
    }
    (false, msg)
}

fn reboot(serial: &str, mode: &str) -> Value {
    if mode == "softpoweroff" {
        let (ok, _) = soft_poweroff(serial);
        if ok {
            return json!({"ok":true, "msg":"软关机指令已发送"});
        }
        return match adb_text(serial, &["reboot", "-p"], 10000) {
            Ok(_) => json!({"ok":true, "msg":"系统电源服务不可用，已回退为关机指令"}),
            Err(e) => json!({"ok":false, "error":e}),
        };
    }
    let args: Vec<&str> = match mode {
        "recovery" => vec!["reboot", "recovery"],
        "fastboot" => vec!["reboot", "fastboot"],
        "bootloader" => vec!["reboot", "bootloader"],
        "sideload" => vec!["reboot", "sideload"],
        "edl" => vec!["reboot", "edl"],
        "poweroff" => vec!["reboot", "-p"],
        _ => vec!["reboot"],
    };
    match adb_text(serial, &args, 10000) {
        Ok((c, o, e)) => {
            let msg = format!("{}{}", o, e).trim().to_string();
            let okmsg = if mode == "poweroff" { "关机指令已发送" } else { "重启指令已发送" };
            json!({"ok": c == 0 && !msg.to_lowercase().contains("error"), "msg": if msg.is_empty() { okmsg.into() } else { msg }})
        }
        Err(e) => json!({"ok":false, "error":e}),
    }
}

fn partitions(serial: &str) -> Value {
    let script = r#"ls -l /dev/block 2>&1
echo @P
cat /proc/partitions 2>&1"#;
    let out = sh_out(serial, script);
    let mut ls_part = String::new();
    let mut proc_part = String::new();
    let mut in_p = false;
    for raw in out.lines() {
        let l = raw.trim_end_matches('\r');
        if l.trim() == "@P" {
            in_p = true;
            continue;
        }
        if in_p {
            proc_part.push_str(l);
            proc_part.push('\n');
        } else {
            ls_part.push_str(l);
            ls_part.push('\n');
        }
    }
    let mut by_minor: HashMap<(u32, u32), String> = HashMap::new();
    for l in ls_part.lines() {
        let t: Vec<&str> = l.split_whitespace().collect();
        if t.len() < 9 || !t[0].starts_with('b') {
            continue;
        }
        let mut maj = 0u32;
        let mut min = 0u32;
        let mut name = String::new();
        for i in 0..t.len() {
            if t[i].ends_with(',') {
                if let Ok(m) = t[i].trim_end_matches(',').parse::<u32>() {
                    if let Some(nx) = t.get(i + 1) {
                        if let Ok(mn) = nx.parse::<u32>() {
                            maj = m;
                            min = mn;
                            name = t.last().cloned().unwrap_or("").to_string();
                        }
                    }
                }
                break;
            }
        }
        if !name.is_empty() {
            by_minor.insert((maj, min), name);
        }
    }
    let mut list = Vec::new();
    for l in proc_part.lines() {
        let t: Vec<&str> = l.split_whitespace().collect();
        if t.len() < 4 {
            continue;
        }
        let maj: u32 = match t[0].parse() {
            Ok(v) => v,
            Err(_) => continue,
        };
        let min: u32 = match t[1].parse() {
            Ok(v) => v,
            Err(_) => continue,
        };
        let blocks: u64 = t[2].parse().unwrap_or(0);
        let devname = t[3].to_string();
        if maj == 7 || maj == 254 || maj == 1 || maj == 253 || maj == 0 {
            continue;
        }
        let alias = by_minor.get(&(maj, min)).cloned().unwrap_or_default();
        let dev = if !alias.is_empty() {
            format!("/dev/block/{}", alias)
        } else if devname.starts_with("mmcblk") {
            format!("/dev/block/{}", devname)
        } else {
            continue;
        };
        let whole = devname.starts_with("mmcblk") && !devname.contains('p');
        let name = if !alias.is_empty() { alias } else { devname.clone() };
        list.push(json!({
            "name": name,
            "devname": devname,
            "dev": dev,
            "blocks": blocks,
            "size": blocks * 1024,
            "whole": whole
        }));
    }
    let rooted = !root_mode(serial).is_empty();
    json!({"ok":true, "rooted":rooted, "partitions":list})
}

struct Job {
    id: String,
    name: String,
    serial: String,
    dev: String,
    path: String,
    total: u64,
    done: AtomicU64,
    state: Mutex<String>,
    error: Mutex<String>,
    child: Mutex<Option<Child>>,
    cancel: AtomicBool,
    started: u64,
}

static JOBS: OnceLock<Mutex<HashMap<String, Arc<Job>>>> = OnceLock::new();

fn jobs_map() -> &'static Mutex<HashMap<String, Arc<Job>>> {
    JOBS.get_or_init(|| Mutex::new(HashMap::new()))
}

fn backup_dir(serial: &str, dir: &str) -> String {
    if !dir.trim().is_empty() {
        return dir.trim().to_string();
    }
    let up = std::env::var("USERPROFILE").unwrap_or_default();
    format!("{}\\Documents\\ONLYLINK\\adb-backups\\{}", up, clean_name(serial))
}

fn start_backup(p: &Value) -> Value {
    let serial = s(p, "serial");
    let name = s(p, "name");
    let mut dev = s(p, "dev");
    let total = p.get("total").and_then(|x| x.as_u64()).unwrap_or(0);
    let dir = backup_dir(&serial, &s(p, "dir"));
    if dev.is_empty() {
        dev = "/dev/block/mmcblk0".into();
    }
    if !dev.starts_with("/dev/block/") || dev.contains("..") || dev.contains(char::is_whitespace) {
        return json!({"ok":false, "error":"非法设备路径"});
    }
    let mode = root_mode(&serial);
    if mode.is_empty() {
        return json!({"ok":false, "error":"设备未 Root，无法直接读取分区镜像"});
    }
    let _ = std::fs::create_dir_all(&dir);
    let safe_name = if name.is_empty() { "emmc_full".to_string() } else { clean_name(&name) };
    let fname = format!("{}_{}.img", safe_name, now_stamp());
    let path = Path::new(&dir).join(&fname);
    let file = match std::fs::File::create(&path) {
        Ok(f) => f,
        Err(e) => return json!({"ok":false, "error": format!("无法创建备份文件：{}", e)}),
    };
    let inner = format!("dd if={} bs=1048576 2>/dev/null", dev);
    let cmd_str = if mode == "su0" {
        format!("su 0 sh -c {}", q(&inner))
    } else {
        format!("su -c {}", q(&inner))
    };
    let exe = adb_exe();
    let mut cmd = Command::new(exe);
    cmd.args(["-s", &serial, "exec-out", &cmd_str]);
    cmd.stdin(Stdio::null()).stdout(Stdio::piped()).stderr(Stdio::piped());
    cmd.creation_flags(CREATE_NO_WINDOW);
    let mut child = match cmd.spawn() {
        Ok(c) => {
            job_assign_child(&c);
            c
        }
        Err(e) => return json!({"ok":false, "error": format!("无法启动 adb：{}", e)}),
    };
    let mut so = match child.stdout.take() {
        Some(x) => x,
        None => return json!({"ok":false, "error":"无法读取 adb 输出"}),
    };
    let mut se = child.stderr.take();
    let id = format!("j{}", now_ms());
    let job = Arc::new(Job {
        id: id.clone(),
        name: if name.is_empty() { "emmc_full".into() } else { name.clone() },
        serial: serial.clone(),
        dev: dev.clone(),
        path: path.to_string_lossy().to_string(),
        total,
        done: AtomicU64::new(0),
        state: Mutex::new("running".into()),
        error: Mutex::new(String::new()),
        child: Mutex::new(Some(child)),
        cancel: AtomicBool::new(false),
        started: now_ms(),
    });
    jobs_map().lock().unwrap().insert(id.clone(), job.clone());
    let job2 = job.clone();
    std::thread::spawn(move || {
        let mut file = file;
        let mut buf = vec![0u8; 1024 * 256];
        let mut err_txt = String::new();
        loop {
            match so.read(&mut buf) {
                Ok(0) => break,
                Ok(n) => {
                    if file.write_all(&buf[..n]).is_err() {
                        *job2.error.lock().unwrap() = "写入本地文件失败".into();
                        break;
                    }
                    job2.done.fetch_add(n as u64, Ordering::SeqCst);
                }
                Err(e) => {
                    err_txt = e.to_string();
                    break;
                }
            }
        }
        if let Some(ref mut se) = se {
            let mut eb = Vec::new();
            let _ = se.read_to_end(&mut eb);
            if !eb.is_empty() {
                err_txt = format!("{}{}", err_txt, String::from_utf8_lossy(&eb));
            }
        }
        let mut code = -1;
        if let Some(mut ch) = job2.child.lock().unwrap().take() {
            if let Ok(st) = ch.wait() {
                code = st.code().unwrap_or(-1);
            }
        }
        let _ = file.flush();
        let done = job2.done.load(Ordering::SeqCst);
        if job2.cancel.load(Ordering::SeqCst) {
            *job2.state.lock().unwrap() = "canceled".into();
        } else if done > 0 && (code == 0 || total == 0 || done >= total) {
            *job2.state.lock().unwrap() = "done".into();
        } else {
            let mut e = err_txt.trim().to_string();
            if e.is_empty() {
                e = format!("备份失败（退出码 {}，已写入 {} 字节）", code, done);
            }
            *job2.error.lock().unwrap() = e;
            *job2.state.lock().unwrap() = "error".into();
        }
    });
    json!({"ok":true, "id": id, "path": job.path, "name": job.name, "total": total})
}

fn start_restore(p: &Value) -> Value {
    let serial = s(p, "serial");
    let name = s(p, "name");
    let mut dev = s(p, "dev");
    let image = s(p, "image");
    if serial.trim().is_empty() {
        return json!({"ok":false, "error":"缺少设备序列号"});
    }
    if image.trim().is_empty() {
        return json!({"ok":false, "error":"请选择要写入的镜像文件"});
    }
    let meta = match std::fs::metadata(&image) {
        Ok(m) if m.is_file() => m,
        _ => return json!({"ok":false, "error": format!("镜像文件不存在：{}", image)}),
    };
    let total = meta.len();
    if total == 0 {
        return json!({"ok":false, "error":"镜像文件为空"});
    }
    if dev.is_empty() {
        dev = "/dev/block/mmcblk0".into();
    }
    if !dev.starts_with("/dev/block/") || dev.contains("..") || dev.contains(char::is_whitespace) {
        return json!({"ok":false, "error":"非法设备路径"});
    }
    let mode = root_mode(&serial);
    if mode.is_empty() {
        return json!({"ok":false, "error":"设备未 Root，无法写入分区镜像"});
    }
    let inner = format!("dd of={} bs=1048576 2>/dev/null", dev);
    let cmd_str = if mode == "su0" {
        format!("su 0 sh -c {}", q(&inner))
    } else {
        format!("su -c {}", q(&inner))
    };
    let exe = adb_exe();
    let mut cmd = Command::new(exe);
    cmd.args(["-s", &serial, "exec-in", &cmd_str]);
    cmd.stdin(Stdio::piped()).stdout(Stdio::null()).stderr(Stdio::piped());
    cmd.creation_flags(CREATE_NO_WINDOW);
    let mut child = match cmd.spawn() {
        Ok(c) => {
            job_assign_child(&c);
            c
        }
        Err(e) => return json!({"ok":false, "error": format!("无法启动 adb：{}", e)}),
    };
    let mut si = match child.stdin.take() {
        Some(x) => x,
        None => return json!({"ok":false, "error":"无法写入 adb 输入"}),
    };
    let mut se = child.stderr.take();
    let id = format!("j{}", now_ms());
    let job_name = if name.is_empty() { "还原镜像".to_string() } else { format!("还原 {}", name) };
    let job = Arc::new(Job {
        id: id.clone(),
        name: job_name,
        serial: serial.clone(),
        dev: dev.clone(),
        path: image.clone(),
        total,
        done: AtomicU64::new(0),
        state: Mutex::new("running".into()),
        error: Mutex::new(String::new()),
        child: Mutex::new(Some(child)),
        cancel: AtomicBool::new(false),
        started: now_ms(),
    });
    jobs_map().lock().unwrap().insert(id.clone(), job.clone());
    let job2 = job.clone();
    let image_thread = image.clone();
    std::thread::spawn(move || {
        let mut err_txt = String::new();
        match std::fs::File::open(&image_thread) {
            Ok(mut file) => {
                let mut buf = vec![0u8; 1024 * 256];
                loop {
                    if job2.cancel.load(Ordering::SeqCst) {
                        break;
                    }
                    match file.read(&mut buf) {
                        Ok(0) => break,
                        Ok(n) => {
                            if let Err(e) = si.write_all(&buf[..n]) {
                                err_txt = format!("写入设备失败：{}", e);
                                break;
                            }
                            job2.done.fetch_add(n as u64, Ordering::SeqCst);
                        }
                        Err(e) => {
                            err_txt = e.to_string();
                            break;
                        }
                    }
                }
            }
            Err(e) => { err_txt = format!("读取镜像失败：{}", e); }
        }
        drop(si);
        if let Some(ref mut se) = se {
            let mut eb = Vec::new();
            let _ = se.read_to_end(&mut eb);
            if !eb.is_empty() {
                let t = String::from_utf8_lossy(&eb).to_string();
                if err_txt.is_empty() { err_txt = t; } else { err_txt.push_str(&t); }
            }
        }
        let mut code = -1;
        if let Some(mut ch) = job2.child.lock().unwrap().take() {
            if let Ok(st) = ch.wait() {
                code = st.code().unwrap_or(-1);
            }
        }
        let done = job2.done.load(Ordering::SeqCst);
        if job2.cancel.load(Ordering::SeqCst) {
            *job2.state.lock().unwrap() = "canceled".into();
        } else if done == total && code == 0 {
            *job2.state.lock().unwrap() = "done".into();
        } else {
            let mut e = err_txt.trim().to_string();
            if e.is_empty() {
                e = format!("还原失败（退出码 {}，已写入 {} / {} 字节）", code, done, total);
            }
            *job2.error.lock().unwrap() = e;
            *job2.state.lock().unwrap() = "error".into();
        }
    });
    json!({"ok":true, "id": id, "path": image, "name": job.name, "total": total})
}

fn valid_pkg(pkg: &str) -> bool {
    let p = pkg.trim();
    !p.is_empty() && p.len() <= 160 && p.contains('.') && !p.starts_with('.') && !p.ends_with('.')
        && p.chars().all(|c| c.is_ascii_alphanumeric() || c == '.' || c == '_')
}

fn su_shell_cmd(mode: &str, inner: &str) -> String {
    if mode == "su0" {
        format!("su 0 sh -c {}", q(inner))
    } else {
        format!("su -c {}", q(inner))
    }
}

fn app_data_backup_dir(serial: &str, dir: &str) -> String {
    if !dir.trim().is_empty() {
        return dir.trim().to_string();
    }
    let up = std::env::var("USERPROFILE").unwrap_or_default();
    format!("{}\\Documents\\ONLYLINK\\adb-app-backups\\{}", up, clean_name(serial))
}

fn start_app_data_backup(p: &Value) -> Value {
    let serial = s(p, "serial");
    let pkg = s(p, "pkg").trim().to_string();
    if serial.trim().is_empty() {
        return json!({"ok":false, "error":"缺少设备序列号"});
    }
    if !valid_pkg(&pkg) {
        return json!({"ok":false, "error":"应用包名格式不正确"});
    }
    let mode = root_mode(&serial);
    if mode.is_empty() {
        return json!({"ok":false, "error":"设备未 Root，无法读取应用数据"});
    }
    let dir = app_data_backup_dir(&serial, &s(p, "dir"));
    if let Err(e) = std::fs::create_dir_all(&dir) {
        return json!({"ok":false, "error": format!("无法创建保存目录：{}", e)});
    }
    let fname = format!("{}_{}.tar", clean_name(&pkg), now_stamp());
    let path = Path::new(&dir).join(&fname);
    let file = match std::fs::File::create(&path) {
        Ok(f) => f,
        Err(e) => return json!({"ok":false, "error": format!("无法创建备份文件：{}", e)}),
    };
    let inner = format!("tar -cpf - -C /data/data {}", pkg);
    let cmd_str = su_shell_cmd(&mode, &inner);
    let mut cmd = Command::new(adb_exe());
    cmd.args(["-s", &serial, "exec-out", &cmd_str]);
    cmd.stdin(Stdio::null()).stdout(Stdio::piped()).stderr(Stdio::piped());
    cmd.creation_flags(CREATE_NO_WINDOW);
    let mut child = match cmd.spawn() {
        Ok(c) => {
            job_assign_child(&c);
            c
        }
        Err(e) => return json!({"ok":false, "error": format!("无法启动 adb：{}", e)}),
    };
    let mut so = match child.stdout.take() {
        Some(x) => x,
        None => return json!({"ok":false, "error":"无法读取 adb 输出"}),
    };
    let mut se = child.stderr.take();
    let id = format!("j{}", now_ms());
    let job = Arc::new(Job {
        id: id.clone(),
        name: format!("应用数据备份 {}", pkg),
        serial: serial.clone(),
        dev: format!("/data/data/{}", pkg),
        path: path.to_string_lossy().to_string(),
        total: 0,
        done: AtomicU64::new(0),
        state: Mutex::new("running".into()),
        error: Mutex::new(String::new()),
        child: Mutex::new(Some(child)),
        cancel: AtomicBool::new(false),
        started: now_ms(),
    });
    jobs_map().lock().unwrap().insert(id.clone(), job.clone());
    let job2 = job.clone();
    std::thread::spawn(move || {
        let mut file = file;
        let mut buf = vec![0u8; 1024 * 256];
        let mut err_txt = String::new();
        loop {
            match so.read(&mut buf) {
                Ok(0) => break,
                Ok(n) => {
                    if job2.cancel.load(Ordering::SeqCst) {
                        break;
                    }
                    if file.write_all(&buf[..n]).is_err() {
                        err_txt = "写入本地文件失败".into();
                        break;
                    }
                    job2.done.fetch_add(n as u64, Ordering::SeqCst);
                }
                Err(e) => {
                    err_txt = e.to_string();
                    break;
                }
            }
        }
        if let Some(ref mut se) = se {
            let mut eb = Vec::new();
            let _ = se.read_to_end(&mut eb);
            if !eb.is_empty() {
                let t = String::from_utf8_lossy(&eb).to_string();
                if err_txt.is_empty() { err_txt = t; } else { err_txt.push_str(&t); }
            }
        }
        let mut code = -1;
        if let Some(mut ch) = job2.child.lock().unwrap().take() {
            if let Ok(st) = ch.wait() {
                code = st.code().unwrap_or(-1);
            }
        }
        let _ = file.flush();
        let done = job2.done.load(Ordering::SeqCst);
        if job2.cancel.load(Ordering::SeqCst) {
            *job2.state.lock().unwrap() = "canceled".into();
        } else if done > 0 && code == 0 {
            *job2.state.lock().unwrap() = "done".into();
        } else {
            let mut e = err_txt.trim().to_string();
            if e.is_empty() {
                e = format!("应用数据备份失败（退出码 {}，已写入 {} 字节）", code, done);
            }
            *job2.error.lock().unwrap() = e;
            *job2.state.lock().unwrap() = "error".into();
        }
    });
    json!({"ok":true, "id": id, "path": job.path, "name": job.name, "total": 0})
}

fn start_app_data_restore(p: &Value) -> Value {
    let serial = s(p, "serial");
    let pkg = s(p, "pkg").trim().to_string();
    let image = s(p, "image");
    if serial.trim().is_empty() {
        return json!({"ok":false, "error":"缺少设备序列号"});
    }
    if !valid_pkg(&pkg) {
        return json!({"ok":false, "error":"应用包名格式不正确"});
    }
    let meta = match std::fs::metadata(&image) {
        Ok(m) if m.is_file() => m,
        _ => return json!({"ok":false, "error": format!("备份文件不存在：{}", image)}),
    };
    let total = meta.len();
    if total == 0 {
        return json!({"ok":false, "error":"备份文件为空"});
    }
    let mode = root_mode(&serial);
    if mode.is_empty() {
        return json!({"ok":false, "error":"设备未 Root，无法恢复应用数据"});
    }
    let inner = "tar -xpf - -C /data/data".to_string();
    let cmd_str = su_shell_cmd(&mode, &inner);
    let mut cmd = Command::new(adb_exe());
    cmd.args(["-s", &serial, "exec-in", &cmd_str]);
    cmd.stdin(Stdio::piped()).stdout(Stdio::null()).stderr(Stdio::piped());
    cmd.creation_flags(CREATE_NO_WINDOW);
    let mut child = match cmd.spawn() {
        Ok(c) => {
            job_assign_child(&c);
            c
        }
        Err(e) => return json!({"ok":false, "error": format!("无法启动 adb：{}", e)}),
    };
    let mut si = match child.stdin.take() {
        Some(x) => x,
        None => return json!({"ok":false, "error":"无法写入 adb 输入"}),
    };
    let mut se = child.stderr.take();
    let id = format!("j{}", now_ms());
    let job = Arc::new(Job {
        id: id.clone(),
        name: format!("应用数据恢复 {}", pkg),
        serial: serial.clone(),
        dev: format!("/data/data/{}", pkg),
        path: image.clone(),
        total,
        done: AtomicU64::new(0),
        state: Mutex::new("running".into()),
        error: Mutex::new(String::new()),
        child: Mutex::new(Some(child)),
        cancel: AtomicBool::new(false),
        started: now_ms(),
    });
    jobs_map().lock().unwrap().insert(id.clone(), job.clone());
    let job2 = job.clone();
    let image_thread = image.clone();
    std::thread::spawn(move || {
        let mut err_txt = String::new();
        match std::fs::File::open(&image_thread) {
            Ok(mut file) => {
                let mut buf = vec![0u8; 1024 * 256];
                loop {
                    if job2.cancel.load(Ordering::SeqCst) {
                        break;
                    }
                    match file.read(&mut buf) {
                        Ok(0) => break,
                        Ok(n) => {
                            if let Err(e) = si.write_all(&buf[..n]) {
                                err_txt = format!("写入设备失败：{}", e);
                                break;
                            }
                            job2.done.fetch_add(n as u64, Ordering::SeqCst);
                        }
                        Err(e) => {
                            err_txt = e.to_string();
                            break;
                        }
                    }
                }
            }
            Err(e) => { err_txt = format!("读取备份文件失败：{}", e); }
        }
        drop(si);
        if let Some(ref mut se) = se {
            let mut eb = Vec::new();
            let _ = se.read_to_end(&mut eb);
            if !eb.is_empty() {
                let t = String::from_utf8_lossy(&eb).to_string();
                if err_txt.is_empty() { err_txt = t; } else { err_txt.push_str(&t); }
            }
        }
        let mut code = -1;
        if let Some(mut ch) = job2.child.lock().unwrap().take() {
            if let Ok(st) = ch.wait() {
                code = st.code().unwrap_or(-1);
            }
        }
        let done = job2.done.load(Ordering::SeqCst);
        if job2.cancel.load(Ordering::SeqCst) {
            *job2.state.lock().unwrap() = "canceled".into();
        } else if done == total && code == 0 {
            let rc = format!("restorecon -R /data/data/{} 2>/dev/null", pkg);
            let rc_cmd = su_shell_cmd(&mode, &rc);
            let _ = adb_text(&serial, &["shell", &rc_cmd], 5000);
            *job2.state.lock().unwrap() = "done".into();
        } else {
            let mut e = err_txt.trim().to_string();
            if e.is_empty() {
                e = format!("应用数据恢复失败（退出码 {}，已写入 {} / {} 字节）", code, done, total);
            }
            *job2.error.lock().unwrap() = e;
            *job2.state.lock().unwrap() = "error".into();
        }
    });
    json!({"ok":true, "id": id, "path": image, "name": job.name, "total": total})
}

fn job_json(j: &Arc<Job>) -> Value {
    let state = j.state.lock().unwrap().clone();
    let error = j.error.lock().unwrap().clone();
    json!({
        "id": j.id,
        "name": j.name,
        "serial": j.serial,
        "dev": j.dev,
        "path": j.path,
        "total": j.total,
        "done": j.done.load(Ordering::SeqCst),
        "state": state,
        "error": error,
        "started": j.started
    })
}

fn job_status(id: &str) -> Value {
    let m = jobs_map().lock().unwrap();
    match m.get(id) {
        Some(j) => json!({"ok":true, "job": job_json(j)}),
        None => json!({"ok":false, "error":"任务不存在"}),
    }
}

fn cancel_job(id: &str) -> Value {
    let m = jobs_map().lock().unwrap();
    if let Some(j) = m.get(id) {
        j.cancel.store(true, Ordering::SeqCst);
        if let Some(ch) = j.child.lock().unwrap().as_mut() {
            let _ = ch.kill();
        }
        json!({"ok":true})
    } else {
        json!({"ok":false, "error":"任务不存在"})
    }
}

#[derive(Clone)]
struct ScrcpyPlace {
    x: f64,
    y: f64,
    w: f64,
    h: f64,
    vw: f64,
    vh: f64,
    visible: bool,
}

struct ScrcpyEntry {
    child: Child,
    hwnd: isize,
    pid: u32,
    attached: bool,
    want_embed: bool,
    place: Option<ScrcpyPlace>,
    title: String,
    cur_w: f64,
    cur_h: f64,
    rot: i32,
    detached_long: f64,
    detached_aspect: f64,
    detached_cw: f64,
    detached_ch: f64,
    detached_cx: f64,
    detached_cy: f64,
}

static SCRCPY: OnceLock<Mutex<HashMap<String, ScrcpyEntry>>> = OnceLock::new();
static SCRCPY_STARTING: OnceLock<Mutex<HashSet<String>>> = OnceLock::new();

fn scrcpy_map() -> &'static Mutex<HashMap<String, ScrcpyEntry>> {
    SCRCPY.get_or_init(|| Mutex::new(HashMap::new()))
}

fn scrcpy_starting() -> &'static Mutex<HashSet<String>> {
    SCRCPY_STARTING.get_or_init(|| Mutex::new(HashSet::new()))
}

struct ScrcpyStartGuard(String);
impl Drop for ScrcpyStartGuard {
    fn drop(&mut self) {
        scrcpy_starting().lock().unwrap().remove(&self.0);
    }
}

fn process_image_path(pid: u32) -> Option<String> {
    unsafe {
        let h = OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, 0, pid);
        if h.is_null() {
            return None;
        }
        let mut buf = [0u16; 1024];
        let mut len = buf.len() as u32;
        let ok = QueryFullProcessImageNameW(h, 0, buf.as_mut_ptr(), &mut len);
        CloseHandle(h);
        if ok != 0 && len > 0 {
            Some(String::from_utf16_lossy(&buf[..len as usize]))
        } else {
            None
        }
    }
}

fn pid_is_running(pid: u32) -> bool {
    if pid == 0 {
        return false;
    }
    unsafe {
        let h = OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, 0, pid);
        if h.is_null() {
            return false;
        }
        let mut code: u32 = 0;
        let ok = GetExitCodeProcess(h, &mut code);
        CloseHandle(h);
        ok != 0 && code == 259
    }
}

fn cleanup_orphan_scrcpy() -> usize {
    let exe = tools_path().join("scrcpy.exe").to_string_lossy().to_lowercase();
    let me = std::process::id();
    let mut killed = 0usize;
    unsafe {
        let snap = CreateToolhelp32Snapshot(TH32CS_SNAPPROCESS, 0);
        if snap == INVALID_HANDLE_VALUE {
            return 0;
        }
        let mut pe: PROCESSENTRY32W = std::mem::zeroed();
        pe.dwSize = std::mem::size_of::<PROCESSENTRY32W>() as u32;
        let mut ok = Process32FirstW(snap, &mut pe);
        while ok != 0 {
            let raw = &pe.szExeFile;
            let nlen = raw.iter().position(|&c| c == 0).unwrap_or(raw.len());
            let name = String::from_utf16_lossy(&raw[..nlen]);
            if name.eq_ignore_ascii_case("scrcpy.exe") {
                let pid = pe.th32ProcessID;
                let ppid = pe.th32ParentProcessID;
                let managed_map = {
                    let m = scrcpy_map().lock().unwrap();
                    m.values().any(|e| e.pid == pid)
                };
                if !managed_map {
                    if let Some(path) = process_image_path(pid) {
                        if path.to_lowercase() == exe {
                            let parent_owner = ppid == me
                                || (pid_is_running(ppid)
                                    && process_image_path(ppid)
                                        .map(|p| {
                                            let pl = p.to_lowercase();
                                            pl.ends_with("\\onlylink.exe") || pl.ends_with("/onlylink.exe")
                                        })
                                        .unwrap_or(false));
                            if !parent_owner {
                                let h = OpenProcess(PROCESS_TERMINATE, 0, pid);
                                if !h.is_null() {
                                    let r = TerminateProcess(h, 1);
                                    CloseHandle(h);
                                    if r != 0 {
                                        killed += 1;
                                        crate::log(&format!("scrcpy: cleaned orphan pid={} ppid={}", pid, ppid));
                                    }
                                }
                            }
                        }
                    }
                }
            }
            ok = Process32NextW(snap, &mut pe);
        }
        CloseHandle(snap);
    }
    killed
}

fn cleanup_orphan_adb() -> usize {
    let dir = tools_path().to_string_lossy().replace('/', "\\").trim_end_matches('\\').to_lowercase();
    let adb_exe = format!("{}\\adb.exe", dir);
    let scrcpy_exe = format!("{}\\scrcpy.exe", dir);
    let me = std::process::id();
    let mut killed = 0usize;
    unsafe {
        let snap = CreateToolhelp32Snapshot(TH32CS_SNAPPROCESS, 0);
        if snap == INVALID_HANDLE_VALUE {
            return 0;
        }
        let mut pe: PROCESSENTRY32W = std::mem::zeroed();
        pe.dwSize = std::mem::size_of::<PROCESSENTRY32W>() as u32;
        let mut ok = Process32FirstW(snap, &mut pe);
        while ok != 0 {
            let raw = &pe.szExeFile;
            let nlen = raw.iter().position(|&c| c == 0).unwrap_or(raw.len());
            let name = String::from_utf16_lossy(&raw[..nlen]);
            if name.eq_ignore_ascii_case("adb.exe") {
                let pid = pe.th32ProcessID;
                let ppid = pe.th32ParentProcessID;
                if let Some(path) = process_image_path(pid) {
                    if path.replace('/', "\\").to_lowercase() == adb_exe {
                        let parent_owner = ppid == me
                            || (pid_is_running(ppid)
                                && process_image_path(ppid)
                                    .map(|p| {
                                        let pl = p.replace('/', "\\").to_lowercase();
                                        pl.ends_with("\\onlylink.exe") || pl == scrcpy_exe
                                    })
                                    .unwrap_or(false));
                        if !parent_owner {
                            let h = OpenProcess(PROCESS_TERMINATE, 0, pid);
                            if !h.is_null() {
                                let r = TerminateProcess(h, 1);
                                CloseHandle(h);
                                if r != 0 {
                                    killed += 1;
                                    crate::log(&format!("adb: cleaned orphan pid={} ppid={}", pid, ppid));
                                }
                            }
                        }
                    }
                }
            }
            ok = Process32NextW(snap, &mut pe);
        }
        CloseHandle(snap);
    }
    killed
}

pub fn cleanup_orphans_on_start() {
    let s = cleanup_orphan_scrcpy();
    if s > 0 {
        std::thread::sleep(Duration::from_millis(80));
    }
    let a = cleanup_orphan_adb();
    if s + a > 0 {
        crate::log(&format!("startup: cleaned orphan scrcpy={} adb={}", s, a));
    }
}

static STARTUP_READY: std::sync::Once = std::sync::Once::new();

pub fn ensure_startup_ready() {
    STARTUP_READY.call_once(|| {
        cleanup_orphans_on_start();
    });
}

fn spawn_scrcpy_args(args: &[String]) -> std::io::Result<Child> {
    let dir = tools_dir();
    let exe = dir.join("scrcpy.exe");
    let mut cmd = Command::new(&exe);
    cmd.args(args);
    cmd.current_dir(&dir);
    cmd.env("ADB", dir.join("adb.exe"));
    cmd.stdin(Stdio::null()).stdout(Stdio::null()).stderr(Stdio::null());
    cmd.creation_flags(CREATE_NO_WINDOW);
    let child = cmd.spawn()?;
    job_assign_child(&child);
    Ok(child)
}

fn wide_str(s: &str) -> Vec<u16> {
    s.encode_utf16().chain(std::iter::once(0)).collect()
}

fn num_f(p: &Value, k: &str) -> f64 {
    p.get(k).and_then(|x| x.as_f64()).unwrap_or(0.0)
}

unsafe fn scrcpy_strip_topmost(h: HWND) {
    let ex = GetWindowLongPtrW(h, GWL_EXSTYLE) as u32;
    if ex & WS_EX_TOPMOST != 0 {
        SetWindowLongPtrW(h, GWL_EXSTYLE, (ex & !WS_EX_TOPMOST) as isize);
    }
}

unsafe fn scrcpy_attach_child(hwnd: isize, parent: isize) {
    if hwnd == 0 || parent == 0 {
        return;
    }
    let h = hwnd as HWND;
    let p = parent as HWND;
    SetParent(h, p);
    scrcpy_strip_topmost(h);
    let style = GetWindowLongPtrW(h, GWL_STYLE) as u32;
    let ns = (style
        & !(WS_POPUP | WS_CAPTION | WS_THICKFRAME | WS_MINIMIZEBOX | WS_MAXIMIZEBOX | WS_SYSMENU))
        | WS_CHILD
        | WS_VISIBLE;
    SetWindowLongPtrW(h, GWL_STYLE, ns as isize);
    SetWindowPos(h, std::ptr::null_mut(), 0, 0, 32, 32, SWP_NOACTIVATE | SWP_FRAMECHANGED);
    ShowWindow(h, SW_HIDE);
}

unsafe fn scrcpy_place_client(hwnd: isize, main_hwnd: isize, pl: &ScrcpyPlace) {
    let h = hwnd as HWND;
    let main = main_hwnd as HWND;
    scrcpy_strip_topmost(h);
    if GetParent(h) != main {
        SetParent(h, main);
        let style = GetWindowLongPtrW(h, GWL_STYLE) as u32;
        let ns = (style
            & !(WS_POPUP | WS_CAPTION | WS_THICKFRAME | WS_MINIMIZEBOX | WS_MAXIMIZEBOX | WS_SYSMENU))
            | WS_CHILD
            | WS_VISIBLE;
        SetWindowLongPtrW(h, GWL_STYLE, ns as isize);
    }
    let mut rc: RECT = std::mem::zeroed();
    if GetClientRect(main, &mut rc) == 0 {
        return;
    }
    let cw = (rc.right - rc.left) as f64;
    let ch = (rc.bottom - rc.top) as f64;
    let sx = cw / pl.vw.max(1.0);
    let sy = ch / pl.vh.max(1.0);
    let x = (pl.x * sx).round() as i32;
    let y = (pl.y * sy).round() as i32;
    let w = (pl.w * sx).round().max(32.0) as i32;
    let hh = (pl.h * sy).round().max(32.0) as i32;
    ShowWindow(h, SW_SHOW);
    SetWindowPos(h, std::ptr::null_mut(), x, y, w, hh, SWP_NOACTIVATE | SWP_SHOWWINDOW);
}

unsafe fn scrcpy_apply_place(hwnd: isize, main_hwnd: isize, pl: &ScrcpyPlace) {
    if hwnd == 0 || main_hwnd == 0 {
        return;
    }
    let h = hwnd as HWND;
    if IsWindow(h) == 0 {
        return;
    }
    if !pl.visible {
        ShowWindow(h, SW_HIDE);
        return;
    }
    scrcpy_place_client(hwnd, main_hwnd, pl);
}

pub fn scrcpy_snapshot_bmp(serial: &str) -> Option<Vec<u8>> {
    ensure_startup_ready();
    #[link(name = "user32")]
    extern "system" {
        fn PrintWindow(hwnd: HWND, hdc: *mut core::ffi::c_void, flags: u32) -> i32;
    }
    let hwnd = {
        let m = scrcpy_map().lock().ok()?;
        m.get(serial).map(|e| e.hwnd).unwrap_or(0)
    };
    if hwnd == 0 {
        return None;
    }
    crate::win::set_detach_overlay_visible(serial, false);
    std::thread::sleep(Duration::from_millis(15));
    unsafe {
        let h = hwnd as HWND;
        if IsWindow(h) == 0 || IsWindowVisible(h) == 0 {
            return None;
        }
        let mut rc: RECT = std::mem::zeroed();
        if GetWindowRect(h, &mut rc) == 0 {
            return None;
        }
        let w = (rc.right - rc.left).max(1);
        let hh = (rc.bottom - rc.top).max(1);
        let dc = CreateCompatibleDC(std::ptr::null_mut());
        if dc.is_null() {
            return None;
        }
        let mut bi: BITMAPINFO = std::mem::zeroed();
        bi.bmiHeader.biSize = std::mem::size_of::<BITMAPINFOHEADER>() as u32;
        bi.bmiHeader.biWidth = w;
        bi.bmiHeader.biHeight = hh;
        bi.bmiHeader.biPlanes = 1;
        bi.bmiHeader.biBitCount = 32;
        bi.bmiHeader.biCompression = 0;
        let mut bits: *mut std::ffi::c_void = std::ptr::null_mut();
        let bmp = CreateDIBSection(dc, &bi, DIB_RGB_COLORS, &mut bits, std::ptr::null_mut(), 0);
        if bmp.is_null() || bits.is_null() {
            DeleteDC(dc);
            return None;
        }
        let old = SelectObject(dc, bmp);
        let mut ok = 0i32;
        let sdc = GetDC(std::ptr::null_mut());
        if !sdc.is_null() {
            ok = BitBlt(dc, 0, 0, w, hh, sdc, rc.left, rc.top, SRCCOPY);
            ReleaseDC(std::ptr::null_mut(), sdc);
        }
        if ok == 0 {
            ok = PrintWindow(h, dc, 2);
        }
        SelectObject(dc, old);
        let len = (w as usize) * 4 * (hh as usize);
        let mut data = vec![0u8; len];
        if ok != 0 {
            std::ptr::copy_nonoverlapping(bits as *const u8, data.as_mut_ptr(), len);
        }
        DeleteObject(bmp);
        DeleteDC(dc);
        if ok == 0 {
            return None;
        }
        let nonblack = data.chunks_exact(4).take(4096).any(|px| px[0] != 0 || px[1] != 0 || px[2] != 0);
        if !nonblack {
            let dc2 = CreateCompatibleDC(std::ptr::null_mut());
            if !dc2.is_null() {
                let mut bi2 = bi;
                bi2.bmiHeader.biWidth = w;
                bi2.bmiHeader.biHeight = hh;
                let mut bits2: *mut std::ffi::c_void = std::ptr::null_mut();
                let bmp2 = CreateDIBSection(dc2, &bi2, DIB_RGB_COLORS, &mut bits2, std::ptr::null_mut(), 0);
                if !bmp2.is_null() && !bits2.is_null() {
                    let old2 = SelectObject(dc2, bmp2);
                    if PrintWindow(h, dc2, 2) != 0 {
                        std::ptr::copy_nonoverlapping(bits2 as *const u8, data.as_mut_ptr(), len);
                    }
                    SelectObject(dc2, old2);
                    DeleteObject(bmp2);
                }
                DeleteDC(dc2);
            }
        }
        let mut out = Vec::with_capacity(54 + len);
        out.extend_from_slice(b"BM");
        out.extend_from_slice(&((54 + len) as u32).to_le_bytes());
        out.extend_from_slice(&0u32.to_le_bytes());
        out.extend_from_slice(&54u32.to_le_bytes());
        out.extend_from_slice(&40u32.to_le_bytes());
        out.extend_from_slice(&w.to_le_bytes());
        out.extend_from_slice(&hh.to_le_bytes());
        out.extend_from_slice(&1u16.to_le_bytes());
        out.extend_from_slice(&32u16.to_le_bytes());
        out.extend_from_slice(&0u32.to_le_bytes());
        out.extend_from_slice(&(len as u32).to_le_bytes());
        out.extend_from_slice(&0i32.to_le_bytes());
        out.extend_from_slice(&0i32.to_le_bytes());
        out.extend_from_slice(&0u32.to_le_bytes());
        out.extend_from_slice(&0u32.to_le_bytes());
        out.extend_from_slice(&data);
        Some(out)
    }
}

fn scrcpy_watch_embed(serial: String, pid: u32, title: String) {
    let main_hwnd = crate::win::main_hwnd();
    if main_hwnd == 0 {
        return;
    }
    let wt = wide_str(&title);
    let mut found: isize = 0;
    for _ in 0..150 {
        {
            let m = scrcpy_map().lock().unwrap();
            match m.get(&serial) {
                Some(e) if e.pid == pid => {}
                _ => return,
            }
        }
        unsafe {
            let h = FindWindowW(std::ptr::null(), wt.as_ptr());
            if !h.is_null() {
                let mut wp: u32 = 0;
                GetWindowThreadProcessId(h, &mut wp);
                if wp == pid {
                    found = h as isize;
                    scrcpy_attach_child(found, main_hwnd);
                    if GetParent(h) == main_hwnd as HWND {
                        break;
                    }
                }
            }
        }
        found = 0;
        std::thread::sleep(Duration::from_millis(100));
    }
    if found == 0 {
        return;
    }
    let mut m = scrcpy_map().lock().unwrap();
    let mut show_overlay = false;
    if let Some(e) = m.get_mut(&serial) {
        if e.pid == pid {
            e.hwnd = found;
            e.attached = true;
            if let Some(pl) = e.place.clone() {
                show_overlay = pl.visible;
                unsafe { scrcpy_apply_place(found, main_hwnd, &pl) };
            } else {
                unsafe { ShowWindow(found as HWND, SW_HIDE); }
            }
        }
    }
    drop(m);
    if show_overlay {
        crate::win::update_detach_overlay(&serial, found, true);
    }
}

fn scrcpy_watch_detached(serial: String, pid: u32, title: String, dev_w: f64, dev_h: f64) {
    let wt = wide_str(&title);
    let mut found: isize = 0;
    for _ in 0..150 {
        {
            let m = scrcpy_map().lock().unwrap();
            match m.get(&serial) {
                Some(e) if e.pid == pid => {}
                _ => {
                    drop(m);
                    crate::win::hide_scrcpy_loading();
                    return;
                }
            }
        }
        unsafe {
            let h = FindWindowW(std::ptr::null(), wt.as_ptr());
            if !h.is_null() {
                let mut wp: u32 = 0;
                GetWindowThreadProcessId(h, &mut wp);
                if wp == pid {
                    found = h as isize;
                    break;
                }
            }
        }
        std::thread::sleep(Duration::from_millis(100));
    }
    if found == 0 {
        crate::win::hide_scrcpy_loading();
        return;
    }
    unsafe {
        let h = found as HWND;
        let main_hwnd = crate::win::main_hwnd();
        if IsWindow(h) != 0 {
            ShowWindow(h, SW_HIDE);
            place_detached_window(h, main_hwnd, dev_w, dev_h, false);
        }
    }
    crate::win::hide_scrcpy_loading();
    unsafe {
        let h = found as HWND;
        if IsWindow(h) != 0 {
            place_detached_window(h, crate::win::main_hwnd(), dev_w, dev_h, true);
            SetForegroundWindow(h);
        }
    }
    std::thread::sleep(Duration::from_millis(240));
    unsafe {
        let h = found as HWND;
        if IsWindow(h) != 0 {
            place_detached_window(h, crate::win::main_hwnd(), dev_w, dev_h, true);
        }
    }
    {
        let mut m = scrcpy_map().lock().unwrap();
        if let Some(e) = m.get_mut(&serial) {
            if e.pid != pid {
                return;
            }
            e.hwnd = found;
            e.attached = false;
            e.want_embed = false;
        }
    }
    let pad_id = format!("pad_{}", clean_name(&serial));
    let _ = crate::win::open_scrcpy_pad(&pad_id, &serial);
}

struct RecEntry {
    child: Child,
    remote: String,
    name: String,
}

static RECORDINGS: OnceLock<Mutex<HashMap<String, RecEntry>>> = OnceLock::new();

fn rec_map() -> &'static Mutex<HashMap<String, RecEntry>> {
    RECORDINGS.get_or_init(|| Mutex::new(HashMap::new()))
}

fn record_start(serial: &str) -> Value {
    if serial.trim().is_empty() {
        return json!({"ok":false, "error":"缺少设备序列号"});
    }
    {
        let mut m = rec_map().lock().unwrap();
        if let Some(e) = m.get_mut(serial) {
            if let Ok(None) = e.child.try_wait() {
                return json!({"ok":true, "recording":true, "name":e.name});
            }
            m.remove(serial);
        }
    }
    let name = format!("ONLYLINK_rec_{}.mp4", now_stamp());
    let remote = format!("/sdcard/{}", name);
    let mut cmd = Command::new(adb_exe());
    cmd.args(["-s", serial, "shell", "screenrecord", "--bit-rate", "8000000", "--time-limit", "180", &remote]);
    cmd.stdin(Stdio::null()).stdout(Stdio::null()).stderr(Stdio::null());
    cmd.creation_flags(CREATE_NO_WINDOW);
    match cmd.spawn() {
        Ok(child) => {
            job_assign_child(&child);
            rec_map().lock().unwrap().insert(serial.to_string(), RecEntry { child, remote, name: name.clone() });
            json!({"ok":true, "recording":true, "name":name})
        }
        Err(e) => json!({"ok":false, "error": format!("无法启动录屏：{}", e)}),
    }
}

fn record_status(serial: &str) -> Value {
    let mut m = rec_map().lock().unwrap();
    if let Some(e) = m.get_mut(serial) {
        if let Ok(None) = e.child.try_wait() {
            return json!({"ok":true, "recording":true, "name":e.name});
        }
    }
    json!({"ok":true, "recording":false, "name":""})
}

fn default_record_dir() -> String {
    let up = std::env::var("USERPROFILE").unwrap_or_default();
    if up.trim().is_empty() {
        std::env::temp_dir().join("ONLYLINK").to_string_lossy().to_string()
    } else {
        PathBuf::from(up).join("Videos").join("ONLYLINK").to_string_lossy().to_string()
    }
}

fn valid_record_remote(remote: &str) -> bool {
    remote.starts_with("/sdcard/ONLYLINK_rec_") && remote.ends_with(".mp4") && !remote.contains("..") && !remote.contains(char::is_whitespace)
}

fn record_stop(serial: &str) -> Value {
    let entry = { rec_map().lock().unwrap().remove(serial) };
    let Some(mut e) = entry else {
        return json!({"ok":false, "error":"当前没有进行中的录屏"});
    };
    let _ = adb_text(serial, &["shell", "pkill -INT screenrecord"], 4000);
    std::thread::sleep(Duration::from_millis(700));
    let _ = e.child.kill();
    let _ = e.child.wait();
    let mut size: u64 = 0;
    for _ in 0..10 {
        let sz = sh_first_line(serial, &format!("stat -c %s {} 2>/dev/null || echo 0", q(&e.remote)));
        size = sz.trim().parse::<u64>().unwrap_or(0);
        if size > 0 {
            break;
        }
        std::thread::sleep(Duration::from_millis(180));
    }
    if size == 0 {
        let _ = adb_text(serial, &["shell", "rm", "-f", &e.remote], 3000);
        return json!({"ok":false, "error":"录屏文件为空，设备可能不支持 screenrecord"});
    }
    json!({
        "ok":true,
        "name":e.name,
        "remote":e.remote,
        "size":size,
        "default_dir":default_record_dir()
    })
}

fn record_save(p: &Value) -> Value {
    let serial = s(p, "serial");
    let remote = s(p, "remote");
    let name = if s(p, "name").trim().is_empty() { "ONLYLINK_rec.mp4".to_string() } else { clean_name(&s(p, "name")) };
    if !valid_record_remote(&remote) || !name.ends_with(".mp4") {
        return json!({"ok":false, "error":"录屏文件路径无效"});
    }
    let mut dir = s(p, "dir").trim().to_string();
    if dir.is_empty() {
        dir = default_record_dir();
    }
    let dir_path = PathBuf::from(&dir);
    if let Err(e) = std::fs::create_dir_all(&dir_path) {
        return json!({"ok":false, "error": format!("无法创建保存目录：{}", e)});
    }
    let local = dir_path.join(&name);
    let local_s = local.to_string_lossy().to_string();
    let pull = adb_text(&serial, &["pull", &remote, &local_s], 120000);
    match pull {
        Ok((0, _, _)) if local.exists() => {
            let len = std::fs::metadata(&local).map(|m| m.len()).unwrap_or(0);
            let _ = adb_text(&serial, &["shell", "rm", "-f", &remote], 3000);
            json!({"ok":true, "path":local_s, "name":name, "size":len})
        }
        Ok((c, _, err)) => json!({"ok":false, "error": format!("保存录屏失败（退出码 {}）：{}", c, err.trim())}),
        Err(err) => json!({"ok":false, "error": format!("保存录屏失败：{}", err)}),
    }
}

fn record_discard(p: &Value) -> Value {
    let serial = s(p, "serial");
    let remote = s(p, "remote");
    if !valid_record_remote(&remote) {
        return json!({"ok":false, "error":"录屏文件路径无效"});
    }
    let _ = adb_text(&serial, &["shell", "rm", "-f", &remote], 5000);
    json!({"ok":true})
}

fn scrcpy_start(p: &Value) -> Value {
    let serial = s(p, "serial");
    let _start_guard = ScrcpyStartGuard(serial.clone());
    let want_embed = p.get("embed").and_then(|x| x.as_bool()).unwrap_or(false);
    let mut sdk = p.get("sdk").and_then(|x| x.as_i64()).unwrap_or(0) as i32;
    if sdk <= 0 {
        sdk = cached_device_sdk(&serial);
    }
    if sdk > 0 {
        remember_device_sdk(&serial, sdk);
    }
    if sdk > 0 && sdk < 21 {
        return json!({"ok":false, "error": format!("scrcpy 需要 Android 5.0（API 21）及以上，当前设备 API {}", sdk)});
    }
    {
        let mut m = scrcpy_map().lock().unwrap();
        if let Some(e) = m.get_mut(&serial) {
            if let Ok(None) = e.child.try_wait() {
                if want_embed && !e.attached {
                    let main_hwnd = crate::win::main_hwnd();
                    if e.hwnd != 0 && main_hwnd != 0 {
                        unsafe { scrcpy_attach_child(e.hwnd, main_hwnd) };
                        e.attached = true;
                        e.want_embed = true;
                        let pl = e.place.clone();
                        if let Some(pl) = pl {
                            unsafe { scrcpy_apply_place(e.hwnd, main_hwnd, &pl) };
                        }
                        let cw = e.cur_w;
                        let chh = e.cur_h;
                        return json!({"ok":true, "attached":true, "w":cw, "h":chh});
                    }
                }
                return json!({"ok":false, "error":"该设备已启动 scrcpy 窗口"});
            }
            m.remove(&serial);
        }
    }
    let title = format!("ONLYLINK · scrcpy · {}", serial);
    let audio = p.get("audio").and_then(|x| x.as_bool()).unwrap_or(true);
    let mut args: Vec<String> = vec![
        "--serial".into(),
        serial.clone(),
        "--window-title".into(),
        title.clone(),
        "--keyboard=sdk".into(),
        "--prefer-text".into(),
    ];
    if !audio || (sdk > 0 && sdk < 30) {
        args.push("--no-audio".into());
    }
    if let Some(ms) = p.get("maxSize").and_then(|x| x.as_u64()) {
        if ms >= 240 && ms <= 4096 {
            args.push("--max-size".into());
            args.push(ms.to_string());
        }
    }
    if let Some(br) = p.get("bitrate").and_then(|x| x.as_u64()) {
        if br >= 500_000 && br <= 100_000_000 {
            args.push("--video-bit-rate".into());
            args.push(br.to_string());
        }
    }
    if p.get("stayAwake").and_then(|x| x.as_bool()).unwrap_or(false) {
        args.push("--stay-awake".into());
    }
    if p.get("turnScreenOff").and_then(|x| x.as_bool()).unwrap_or(false) {
        args.push("--turn-screen-off".into());
    }
    let sw = num_f(p, "screenW");
    let sh = num_f(p, "screenH");
    let (base_w, base_h) = if sw >= 240.0 && sh >= 240.0 && sw <= 10000.0 && sh <= 10000.0 {
        (sw, sh)
    } else {
        query_wm_base_size(&serial).unwrap_or((1080.0, 1920.0))
    };
    let init_rot = device_rotation_quarter(&serial).unwrap_or(0);
    let (dev_w, dev_h) = oriented_size(base_w, base_h, init_rot);
    let mut det_cw = 0.0f64;
    let mut det_ch = 0.0f64;
    let mut det_cx = 0.0f64;
    let mut det_cy = 0.0f64;
    if !want_embed {
        let main_hwnd = crate::win::main_hwnd();
        let (x, y, w, hh) = detached_window_rect(main_hwnd, dev_w, dev_h);
        let mut fr: RECT = unsafe { std::mem::zeroed() };
        unsafe { AdjustWindowRectEx(&mut fr, WS_OVERLAPPEDWINDOW, 0, 0) };
        let cw = (w - (fr.right - fr.left)).max(120);
        let ch = (hh - (fr.bottom - fr.top)).max(120);
        det_cw = cw as f64;
        det_ch = ch as f64;
        det_cx = x as f64 + w as f64 / 2.0;
        det_cy = y as f64 + hh as f64 / 2.0;
        args.push(format!("--window-x={}", x));
        args.push(format!("--window-y={}", y));
        args.push(format!("--window-width={}", cw));
        args.push(format!("--window-height={}", ch));
        crate::win::show_scrcpy_loading(&serial, x, y, w, hh);
    }
    let cleaned = cleanup_orphan_scrcpy();
    if cleaned > 0 {
        std::thread::sleep(Duration::from_millis(180));
    }
    match spawn_scrcpy_args(&args) {
        Ok(ch) => {
            let pid = ch.id();
            scrcpy_map().lock().unwrap().insert(
                serial.clone(),
                ScrcpyEntry {
                    child: ch,
                    hwnd: 0,
                    pid,
                    attached: false,
                    want_embed,
                    place: None,
                    title: title.clone(),
                    cur_w: dev_w,
                    cur_h: dev_h,
                    rot: init_rot,
                    detached_long: if want_embed { 0.0 } else { det_cw.max(det_ch) },
                    detached_aspect: if want_embed || dev_h <= 0.0 { 0.0 } else { dev_w / dev_h },
                    detached_cw: det_cw,
                    detached_ch: det_ch,
                    detached_cx: det_cx,
                    detached_cy: det_cy,
                },
            );
            if want_embed {
                let s2 = serial.clone();
                let t2 = title.clone();
                std::thread::spawn(move || scrcpy_watch_embed(s2, pid, t2));
            } else {
                let s2 = serial.clone();
                let t2 = title.clone();
                std::thread::spawn(move || scrcpy_watch_detached(s2, pid, t2, dev_w, dev_h));
            }
            let s3 = serial.clone();
            std::thread::spawn(move || scrcpy_watch_orientation(s3, pid, base_w, base_h, init_rot));
            json!({"ok":true, "embed": want_embed, "w": dev_w, "h": dev_h})
        }
        Err(e) => {
            crate::win::hide_scrcpy_loading();
            json!({"ok":false, "error": format!("无法启动 scrcpy：{}", e)})
        }
    }
}

fn scrcpy_place_action(p: &Value) -> Value {
    let serial = s(p, "serial");
    let pl = ScrcpyPlace {
        x: num_f(p, "x"),
        y: num_f(p, "y"),
        w: num_f(p, "w"),
        h: num_f(p, "h"),
        vw: num_f(p, "vw").max(1.0),
        vh: num_f(p, "vh").max(1.0),
        visible: p.get("visible").and_then(|x| x.as_bool()).unwrap_or(true),
    };
    let (found, oh, show) = {
        let mut m = scrcpy_map().lock().unwrap();
        if let Some(e) = m.get_mut(&serial) {
            e.place = Some(pl.clone());
            if e.hwnd != 0 && e.attached {
                let main_hwnd = crate::win::main_hwnd();
                if main_hwnd != 0 {
                    unsafe { scrcpy_apply_place(e.hwnd, main_hwnd, &pl) };
                }
            }
            (true, e.hwnd, pl.visible && e.attached)
        } else {
            (false, 0, false)
        }
    };
    if found {
        crate::win::update_detach_overlay(&serial, oh, show);
        json!({"ok":true})
    } else {
        json!({"ok":false, "error":"scrcpy 未运行"})
    }
}

fn parse_size_pair(s: &str) -> Option<(f64, f64)> {
    let t = s.trim();
    let (w, h) = t.split_once('x').or_else(|| t.split_once('X'))?;
    let w: f64 = w.trim().parse().ok()?;
    let h: f64 = h.trim().parse().ok()?;
    if w >= 240.0 && h >= 240.0 && w <= 10000.0 && h <= 10000.0 {
        Some((w, h))
    } else {
        None
    }
}

fn query_wm_base_size(serial: &str) -> Option<(f64, f64)> {
    let out = adb_text(serial, &["shell", "wm size 2>/dev/null"], 1600).ok()?;
    let text = if out.1.trim().is_empty() { out.2 } else { out.1 };
    let mut phys: Option<(f64, f64)> = None;
    let mut over: Option<(f64, f64)> = None;
    for line in text.lines() {
        let l = line.trim();
        if let Some(rest) = l.strip_prefix("Physical size:") {
            if let Some(v) = parse_size_pair(rest) { phys = Some(v); }
        } else if let Some(rest) = l.strip_prefix("Override size:") {
            if let Some(v) = parse_size_pair(rest) { over = Some(v); }
        }
    }
    over.or(phys)
}

fn norm_rotation(v: i32) -> i32 {
    let deg = if v >= 90 { v } else { v.saturating_mul(90) };
    ((deg / 90) % 4 + 4) % 4
}

fn parse_rotation_from_text(text: &str) -> Option<i32> {
    const KEYS: [&str; 7] = [
        "mCurrentOrientation=",
        "mDisplayRotation=ROTATION_",
        "mRotation=ROTATION_",
        "SurfaceOrientation:",
        "SurfaceOrientation=",
        "mRotation=",
        "mCurrentRotation=",
    ];
    for line in text.lines() {
        let l = line.trim();
        for key in KEYS {
            if let Some(pos) = l.find(key) {
                let rest = &l[pos + key.len()..];
                let mut num = String::new();
                for ch in rest.chars() {
                    if ch.is_ascii_digit() {
                        num.push(ch);
                    } else if !num.is_empty() {
                        break;
                    } else if ch == ':' || ch == '=' || ch == ' ' {
                        continue;
                    } else {
                        break;
                    }
                }
                if let Ok(v) = num.parse::<i32>() {
                    return Some(norm_rotation(v));
                }
            }
        }
    }
    None
}

fn device_rotation_quarter(serial: &str) -> Option<i32> {
    const PROBES: [&str; 3] = [
        "dumpsys display 2>/dev/null | grep -m1 mCurrentOrientation",
        "dumpsys window displays 2>/dev/null | grep -m1 mDisplayRotation=ROTATION_",
        "dumpsys input 2>/dev/null | grep -m1 SurfaceOrientation",
    ];
    for probe in PROBES {
        if let Ok((_, o, e)) = adb_text(serial, &["shell", probe], 1600) {
            let text = if o.trim().is_empty() { e } else { o };
            if let Some(r) = parse_rotation_from_text(&text) {
                return Some(r);
            }
        }
    }
    None
}

fn oriented_size(base_w: f64, base_h: f64, rot: i32) -> (f64, f64) {
    if rot.rem_euclid(2) == 1 {
        (base_h, base_w)
    } else {
        (base_w, base_h)
    }
}

fn device_screen_size(serial: &str) -> (f64, f64) {
    let (base_w, base_h) = query_wm_base_size(serial).unwrap_or_else(|| {
        let (cw, ch) = cached_device_size(serial);
        if cw >= 240.0 && ch >= 240.0 {
            (cw, ch)
        } else {
            (1080.0, 1920.0)
        }
    });
    let rot = device_rotation_quarter(serial).unwrap_or(0);
    let (w, h) = oriented_size(base_w, base_h, rot);
    remember_device_size(serial, w as u32, h as u32);
    (w, h)
}

fn detached_window_rect(main_hwnd: isize, dev_w: f64, dev_h: f64) -> (i32, i32, i32, i32) {
    let mut mr: RECT = unsafe { std::mem::zeroed() };
    let ex: u32 = 0;
    let ns = WS_OVERLAPPEDWINDOW;
    let mut fr: RECT = unsafe { std::mem::zeroed() };
    unsafe { AdjustWindowRectEx(&mut fr, ns, 0, ex) };
    let chrome_w = (fr.right - fr.left).max(0) as f64;
    let chrome_h = (fr.bottom - fr.top).max(0) as f64;
    let scr_w = unsafe { GetSystemMetrics(0) }.max(640) as f64;
    let scr_h = unsafe { GetSystemMetrics(1) }.max(420) as f64;
    let max_outer_w = 2880.0f64.min(scr_w * 0.90).max(320.0);
    let max_outer_h = 1680.0f64.min(scr_h * 0.88).max(240.0);
    let max_client_w = (max_outer_w - chrome_w).max(160.0);
    let max_client_h = (max_outer_h - chrome_h).max(160.0);
    let scale = (max_client_w / dev_w).min(max_client_h / dev_h);
    let client_w = (dev_w * scale).round().max(120.0);
    let client_h = (dev_h * scale).round().max(120.0);
    let w = (client_w + chrome_w).round() as i32;
    let hh = (client_h + chrome_h).round() as i32;
    let scr_wi = scr_w as i32;
    let scr_hi = scr_h as i32;
    let (mut x, mut y) = ((scr_wi - w) / 2, (scr_hi - hh) / 2);
    if main_hwnd != 0 && unsafe { GetWindowRect(main_hwnd as HWND, &mut mr) } != 0 {
        let mw = (mr.right - mr.left).max(640);
        let mh = (mr.bottom - mr.top).max(420);
        x = mr.left + (mw - w) / 2;
        y = mr.top + (mh - hh) / 2;
        x = x.max(0).min((scr_wi - w).max(0));
        y = y.max(0).min((scr_hi - hh).max(0));
    }
    (x, y, w, hh)
}

unsafe fn place_detached_window(h: HWND, main_hwnd: isize, dev_w: f64, dev_h: f64, show: bool) {
    let (x, y, w, hh) = detached_window_rect(main_hwnd, dev_w, dev_h);
    let flags = SWP_FRAMECHANGED | if show { SWP_SHOWWINDOW } else { 0 };
    SetWindowPos(h, std::ptr::null_mut(), x, y, w, hh, flags);
    if show {
        ShowWindow(h, SW_SHOW);
    }
}

unsafe fn set_detached_client_rect(h: HWND, cw: f64, ch: f64, cx: f64, cy: f64) {
    let mut wr: RECT = std::mem::zeroed();
    let mut cr: RECT = std::mem::zeroed();
    if GetWindowRect(h, &mut wr) == 0 || GetClientRect(h, &mut cr) == 0 {
        return;
    }
    let old_cw = (cr.right - cr.left).max(120) as f64;
    let old_ch = (cr.bottom - cr.top).max(120) as f64;
    let chrome_w = ((wr.right - wr.left) as f64 - old_cw).max(0.0);
    let chrome_h = ((wr.bottom - wr.top) as f64 - old_ch).max(0.0);
    let scr_w = GetSystemMetrics(0).max(640) as f64;
    let scr_h = GetSystemMetrics(1).max(420) as f64;
    let nw = (cw + chrome_w).round().max(160.0) as i32;
    let nh = (ch + chrome_h).round().max(160.0) as i32;
    let nx = (cx - nw as f64 / 2.0).round() as i32;
    let ny = (cy - nh as f64 / 2.0).round() as i32;
    let nx = nx.max(0).min((scr_w as i32 - nw).max(0));
    let ny = ny.max(0).min((scr_h as i32 - nh).max(0));
    SetWindowPos(h, std::ptr::null_mut(), nx, ny, nw, nh, SWP_NOZORDER | SWP_NOACTIVATE);
}

unsafe fn resize_detached_window_for_aspect(
    h: HWND,
    dev_w: f64,
    dev_h: f64,
    canon_long: &mut f64,
    applied_aspect: &mut f64,
    last_w: &mut f64,
    last_h: &mut f64,
    cx: &mut f64,
    cy: &mut f64,
) {
    if h.is_null() || IsWindow(h) == 0 || dev_w <= 0.0 || dev_h <= 0.0 {
        return;
    }
    if IsIconic(h) != 0 || IsZoomed(h) != 0 {
        return;
    }
    let mut wr: RECT = std::mem::zeroed();
    if GetWindowRect(h, &mut wr) == 0 {
        return;
    }
    let mut cr: RECT = std::mem::zeroed();
    if GetClientRect(h, &mut cr) == 0 {
        return;
    }
    let old_cw = (cr.right - cr.left).max(120) as f64;
    let old_ch = (cr.bottom - cr.top).max(120) as f64;
    let cur_cx = (wr.left + wr.right) as f64 / 2.0;
    let cur_cy = (wr.top + wr.bottom) as f64 / 2.0;
    let cur_aspect = old_cw / old_ch.max(1.0);
    if *applied_aspect <= 0.0 {
        *applied_aspect = cur_aspect;
    }
    let same_aspect = (cur_aspect - *applied_aspect).abs() / *applied_aspect < 0.08;
    let close_dims = (old_cw - *last_w).abs() <= 8.0 && (old_ch - *last_h).abs() <= 8.0;
    if same_aspect {
        if !close_dims || *last_w <= 0.0 {
            *canon_long = old_cw.max(old_ch).max(120.0);
        }
        *cx = cur_cx;
        *cy = cur_cy;
    }
    if *cx == 0.0 && *cy == 0.0 {
        *cx = cur_cx;
        *cy = cur_cy;
    }
    if *canon_long <= 0.0 {
        *canon_long = old_cw.max(old_ch).max(120.0);
    }
    let scr_w = GetSystemMetrics(0).max(640) as f64;
    let scr_h = GetSystemMetrics(1).max(420) as f64;
    let max_outer_w = 2880.0f64.min(scr_w * 0.90).max(320.0);
    let max_outer_h = 1680.0f64.min(scr_h * 0.88).max(240.0);
    let chrome_w = ((wr.right - wr.left) as f64 - old_cw).max(0.0);
    let chrome_h = ((wr.bottom - wr.top) as f64 - old_ch).max(0.0);
    let max_cw = (max_outer_w - chrome_w).max(160.0);
    let max_ch = (max_outer_h - chrome_h).max(160.0);
    let aspect = dev_w / dev_h;
    let base_long = *canon_long;
    let (mut cw, mut ch) = if aspect >= 1.0 {
        (base_long, base_long / aspect)
    } else {
        (base_long * aspect, base_long)
    };
    let fit = (max_cw / cw).min(max_ch / ch);
    if fit < 1.0 {
        cw *= fit;
        ch *= fit;
    }
    cw = cw.max(120.0);
    ch = ch.max(120.0);
    set_detached_client_rect(h, cw, ch, *cx, *cy);
    *last_w = cw;
    *last_h = ch;
    *applied_aspect = aspect;
}

fn scrcpy_enforce_detached(serial: String, pid: u32, rot: i32) {
    const DELAYS: [u64; 5] = [250, 650, 1150, 1700, 2400];
    let mut prev = 0u64;
    for delay in DELAYS {
        std::thread::sleep(Duration::from_millis(delay - prev));
        prev = delay;
        let mut m = scrcpy_map().lock().unwrap();
        let Some(e) = m.get_mut(&serial) else { return };
        if e.pid != pid || e.attached || e.want_embed || e.hwnd == 0 || e.rot != rot {
            return;
        }
        if e.detached_cw < 120.0 || e.detached_ch < 120.0 {
            continue;
        }
        let h = e.hwnd as HWND;
        unsafe {
            if IsIconic(h) != 0 || IsWindow(h) == 0 {
                continue;
            }
            let mut cr: RECT = std::mem::zeroed();
            if GetClientRect(h, &mut cr) == 0 {
                continue;
            }
            let cw = (cr.right - cr.left) as f64;
            let ch = (cr.bottom - cr.top) as f64;
            if (cw - e.detached_cw).abs() > 8.0 || (ch - e.detached_ch).abs() > 8.0 {
                set_detached_client_rect(h, e.detached_cw, e.detached_ch, e.detached_cx, e.detached_cy);
            }
        }
    }
}

fn scrcpy_enforce_embedded(serial: String, pid: u32, rot: i32) {
    const DELAYS: [u64; 5] = [300, 750, 1300, 1900, 2600];
    let mut prev = 0u64;
    for delay in DELAYS {
        std::thread::sleep(Duration::from_millis(delay - prev));
        prev = delay;
        let job = {
            let m = scrcpy_map().lock().unwrap();
            match m.get(&serial) {
                Some(e) if e.pid == pid && e.attached && e.hwnd != 0 && e.rot == rot => {
                    e.place.clone().map(|pl| (e.hwnd, pl))
                }
                _ => None,
            }
        };
        let Some((hwnd, pl)) = job else { continue };
        let main_hwnd = crate::win::main_hwnd();
        if main_hwnd != 0 {
            unsafe { scrcpy_apply_place(hwnd, main_hwnd, &pl); }
        }
    }
}

fn scrcpy_watch_orientation(serial: String, pid: u32, base_w: f64, base_h: f64, mut last_rot: i32) {
    loop {
        std::thread::sleep(Duration::from_millis(450));
        {
            let m = scrcpy_map().lock().unwrap();
            match m.get(&serial) {
                Some(e) if e.pid == pid => {}
                _ => return,
            }
        }
        let rot = match device_rotation_quarter(&serial) {
            Some(r) => r,
            None => continue,
        };
        if rot == last_rot {
            continue;
        }
        last_rot = rot;
        let (w, h) = oriented_size(base_w, base_h, rot);
        let mut need_detached = false;
        let mut need_embedded = false;
        {
            let mut m = scrcpy_map().lock().unwrap();
            if let Some(e) = m.get_mut(&serial) {
                if e.pid != pid {
                    return;
                }
                if e.cur_w == w && e.cur_h == h && e.rot == rot {
                    continue;
                }
                e.rot = rot;
                e.cur_w = w;
                e.cur_h = h;
                if e.hwnd != 0 && !e.attached && !e.want_embed {
                    let hwnd = e.hwnd as HWND;
                    let mut canon = e.detached_long;
                    let mut aspect = e.detached_aspect;
                    let mut lw = e.detached_cw;
                    let mut lh = e.detached_ch;
                    let mut cx = e.detached_cx;
                    let mut cy = e.detached_cy;
                    unsafe {
                        resize_detached_window_for_aspect(hwnd, w, h, &mut canon, &mut aspect, &mut lw, &mut lh, &mut cx, &mut cy);
                    }
                    e.detached_long = canon;
                    e.detached_aspect = aspect;
                    e.detached_cw = lw;
                    e.detached_ch = lh;
                    e.detached_cx = cx;
                    e.detached_cy = cy;
                    need_detached = true;
                } else if e.hwnd != 0 && e.attached {
                    need_embedded = true;
                }
            } else {
                return;
            }
        }
        if need_detached {
            let s = serial.clone();
            std::thread::spawn(move || scrcpy_enforce_detached(s, pid, rot));
        }
        if need_embedded {
            let s = serial.clone();
            std::thread::spawn(move || scrcpy_enforce_embedded(s, pid, rot));
        }
    }
}

fn scrcpy_detach_action(serial: &str) -> Value {
    let (dev_w, dev_h) = device_screen_size(serial);
    let mut m = scrcpy_map().lock().unwrap();
    let main_hwnd = crate::win::main_hwnd();
    if let Some(e) = m.get_mut(serial) {
        if e.hwnd == 0 {
            return json!({"ok":false, "error":"scrcpy 窗口尚未就绪"});
        }
        let mut det_metrics: Option<(f64, f64, f64, f64, f64, f64)> = None;
        {
            let h = e.hwnd as HWND;
            unsafe {
                if IsWindow(h) == 0 {
                    return json!({"ok":false, "error":"scrcpy 窗口已关闭"});
                }
                let style = GetWindowLongPtrW(h, GWL_STYLE) as u32;
                let ns = (style & !(WS_CHILD | WS_POPUP)) | WS_OVERLAPPEDWINDOW | WS_VISIBLE;
                ShowWindow(h, SW_HIDE);
                SetParent(h, std::ptr::null_mut());
                SetWindowLongPtrW(h, GWL_STYLE, ns as isize);
                place_detached_window(h, main_hwnd, dev_w, dev_h, false);
                place_detached_window(h, main_hwnd, dev_w, dev_h, true);
                SetForegroundWindow(h);
                let mut wr: RECT = std::mem::zeroed();
                let mut cr: RECT = std::mem::zeroed();
                if GetWindowRect(h, &mut wr) != 0 && GetClientRect(h, &mut cr) != 0 {
                    let cw = (cr.right - cr.left).max(120) as f64;
                    let ch = (cr.bottom - cr.top).max(120) as f64;
                    det_metrics = Some((
                        cw,
                        ch,
                        cw.max(ch),
                        if dev_h > 0.0 { dev_w / dev_h } else { 0.0 },
                        (wr.left + wr.right) as f64 / 2.0,
                        (wr.top + wr.bottom) as f64 / 2.0,
                    ));
                }
            }
            e.attached = false;
            e.want_embed = false;
            e.place = None;
            e.cur_w = dev_w;
            e.cur_h = dev_h;
            if let Some((cw, ch, lg, asp, cx, cy)) = det_metrics {
                e.detached_cw = cw;
                e.detached_ch = ch;
                e.detached_long = lg;
                e.detached_aspect = asp;
                e.detached_cx = cx;
                e.detached_cy = cy;
            }
            let pad_id = format!("pad_{}", clean_name(serial));
            let _ = crate::win::open_scrcpy_pad(&pad_id, serial);
            crate::win::close_detach_overlay(serial);
            json!({"ok":true})
        }
    } else {
        json!({"ok":false, "error":"scrcpy 未运行"})
    }
}

fn scrcpy_attach_action(serial: &str) -> Value {
    let mut m = scrcpy_map().lock().unwrap();
    let main_hwnd = crate::win::main_hwnd();
    if let Some(e) = m.get_mut(serial) {
        if e.hwnd == 0 {
            return json!({"ok":false, "error":"scrcpy 窗口尚未就绪"});
        }
        if main_hwnd == 0 {
            return json!({"ok":false, "error":"主窗口不可用"});
        }
        unsafe { scrcpy_attach_child(e.hwnd, main_hwnd) };
        e.attached = true;
        e.want_embed = true;
        let title = e.title.clone();
        let _ = crate::win::close_scrcpy_pad(&format!("pad_{}", clean_name(serial)));
        crate::win::close_scrcpy_plus(&title);
        let pl = e.place.clone();
        if let Some(pl) = pl {
            unsafe { scrcpy_apply_place(e.hwnd, main_hwnd, &pl) };
            let show = pl.visible;
            let hw = e.hwnd;
            drop(m);
            crate::win::update_detach_overlay(serial, hw, show);
            return json!({"ok":true});
        }
        drop(m);
        crate::win::update_detach_overlay(serial, 0, false);
        json!({"ok":true})
    } else {
        json!({"ok":false, "error":"scrcpy 未运行"})
    }
}

fn scrcpy_stop(serial: &str) -> Value {
    crate::win::hide_scrcpy_loading();
    let mut m = scrcpy_map().lock().unwrap();
    let removed = if let Some(mut e) = m.remove(serial) {
        let _ = e.child.kill();
        let _ = e.child.wait();
        true
    } else {
        false
    };
    drop(m);
    let _ = crate::win::close_scrcpy_pad(&format!("pad_{}", clean_name(serial)));
    crate::win::close_detach_overlay(serial);
    crate::win::close_scrcpy_plus_for_serial(serial);
    if removed {
        json!({"ok":true})
    } else {
        json!({"ok":true, "msg":"未在运行"})
    }
}

fn scrcpy_status() -> Value {
    let mut exited: Vec<String> = Vec::new();
    let mut running = Vec::new();
    let mut embedded = Vec::new();
    let mut detached = Vec::new();
    let mut starting = Vec::new();
    let mut sizes = serde_json::Map::new();
    {
        let mut m = scrcpy_map().lock().unwrap();
        let keys: Vec<String> = m.keys().cloned().collect();
        for k in keys {
            if let Some(e) = m.get_mut(&k) {
                match e.child.try_wait() {
                    Ok(Some(_)) => {
                        m.remove(&k);
                        exited.push(k);
                    }
                    _ => {
                        running.push(k.clone());
                        if e.cur_w >= 1.0 && e.cur_h >= 1.0 {
                            sizes.insert(k.clone(), json!({"w": e.cur_w, "h": e.cur_h}));
                        }
                        if e.attached && e.hwnd != 0 {
                            embedded.push(k.clone());
                        } else if e.want_embed && e.hwnd == 0 {
                            starting.push(k.clone());
                        } else {
                            detached.push(k.clone());
                        }
                    }
                }
            }
        }
        for k in scrcpy_starting().lock().unwrap().iter() {
            if !running.iter().any(|x| x == k) && !starting.iter().any(|x| x == k) {
                running.push(k.clone());
                starting.push(k.clone());
            }
        }
    }
    for k in exited {
        crate::win::hide_scrcpy_loading();
        crate::win::close_detach_overlay(&k);
        crate::win::close_scrcpy_pad(&format!("pad_{}", clean_name(&k)));
        crate::win::close_scrcpy_plus_for_serial(&k);
    }
    json!({"ok":true, "running":running, "embedded":embedded, "detached":detached, "starting":starting, "sizes":sizes})
}

fn shell_run(p: &Value) -> Value {
    let serial = s(p, "serial");
    let mut cmd = s(p, "cmd");
    if cmd.trim().is_empty() {
        cmd = s(p, "command");
    }
    if serial.trim().is_empty() {
        return json!({"ok":false, "error":"缺少设备序列号"});
    }
    if cmd.trim().is_empty() {
        return json!({"ok":false, "error":"缺少命令"});
    }
    let timeout = p.get("timeout").and_then(|x| x.as_u64()).unwrap_or(30000).clamp(1000, 600000);
    let root = p.get("root").and_then(|x| x.as_bool()).unwrap_or(false);
    if root {
        let (c, o) = root_sh(&serial, &cmd);
        let ok = c == 0;
        return json!({"ok":ok, "exit_code":c, "stdout":o, "stderr":"", "output":o, "error": if ok { String::new() } else { o.clone() }});
    }
    match adb_text(&serial, &["shell", &cmd], timeout) {
        Ok((c, o, e)) => {
            let ok = c == 0;
            let output = if o.is_empty() { e.clone() } else if e.is_empty() { o.clone() } else { format!("{}{}", o, e) };
            let err = if ok {
                String::new()
            } else if !e.trim().is_empty() {
                e.trim().to_string()
            } else if !o.trim().is_empty() {
                o.trim().to_string()
            } else {
                format!("exit code {}", c)
            };
            json!({"ok":ok, "exit_code":c, "stdout":o, "stderr":e, "output":output, "error":err})
        }
        Err(e) => json!({"ok":false, "error":e}),
    }
}

fn screenshot_json(p: &Value) -> Value {
    let serial = s(p, "serial");
    if serial.trim().is_empty() {
        return json!({"ok":false, "error":"缺少设备序列号"});
    }
    match screenshot(&serial) {
        Ok(b) => json!({"ok":true, "serial":serial, "format":"png", "size":b.len(), "base64":B64.encode(&b)}),
        Err(e) => json!({"ok":false, "error":e}),
    }
}

fn mdns_list() -> Vec<Value> {
    let mut items = Vec::new();
    let Ok((_, o, e)) = adb_text("", &["mdns", "services"], 7000) else {
        return items;
    };
    let src = if o.trim().is_empty() { e } else { o };
    for line in src.lines() {
        let line = line.trim();
        if !line.contains("_adb-tls-") {
            continue;
        }
        let toks: Vec<&str> = line.split_whitespace().collect();
        if toks.len() < 3 {
            continue;
        }
        let addr = toks
            .iter()
            .rev()
            .find(|t| t.contains(':') && !t.contains("_tcp"))
            .copied()
            .unwrap_or("");
        if addr.is_empty() {
            continue;
        }
        let service = toks
            .iter()
            .find(|t| t.contains("_adb-tls-"))
            .copied()
            .unwrap_or("");
        let name = toks.first().copied().unwrap_or("");
        let connect = service.contains("_adb-tls-connect");
        let pairing = service.contains("_adb-tls-pairing");
        items.push(json!({
            "name": name,
            "service": service,
            "addr": addr,
            "connect": connect,
            "pairing": pairing
        }));
    }
    items
}

fn mdns_action() -> Value {
    json!({"ok": true, "items": mdns_list()})
}

fn pair_action(p: &Value) -> Value {
    let addr = s(p, "addr").trim().to_string();
    let code = s(p, "code").trim().replace(' ', "");
    if addr.is_empty() || !addr.contains(':') {
        return json!({"ok": false, "error": "请输入配对地址，例如 192.168.2.72:41234"});
    }
    if code.is_empty() {
        return json!({"ok": false, "error": "请输入设备屏幕上的配对码"});
    }
    match adb_text("", &["pair", &addr, &code], 45000) {
        Ok((c, o, e)) => {
            let msg = format!("{}{}", o, e).trim().to_string();
            let low = msg.to_lowercase();
            let ok = low.contains("successfully paired") || (c == 0 && low.contains("success"));
            let items = if ok { mdns_list() } else { Vec::new() };
            let host = addr.split(':').next().unwrap_or("");
            let connect = items
                .iter()
                .find(|x| {
                    x["connect"].as_bool().unwrap_or(false)
                        && x["addr"]
                            .as_str()
                            .unwrap_or("")
                            .split(':')
                            .next()
                            .unwrap_or("")
                            == host
                })
                .and_then(|x| x["addr"].as_str())
                .unwrap_or("")
                .to_string();
            json!({
                "ok": ok,
                "msg": msg,
                "error": if ok { String::new() } else { msg.clone() },
                "items": items,
                "connect": connect
            })
        }
        Err(e) => json!({"ok": false, "error": e}),
    }
}

fn logcat_poll_action(p: &Value) -> Value {
    let serial = s(p, "serial");
    if serial.trim().is_empty() {
        return json!({"ok": false, "error": "缺少设备序列号"});
    }
    let lines = p
        .get("lines")
        .and_then(|x| x.as_u64())
        .unwrap_or(400)
        .clamp(50, 3000);
    let n = lines.to_string();
    match adb_text(&serial, &["logcat", "-d", "-v", "threadtime", "-t", &n, "*:V"], 15000) {
        Ok((_, o, e)) => {
            let src = if o.trim().is_empty() { e } else { o };
            let mut list: Vec<String> = src.lines().map(|x| x.to_string()).collect();
            if list.len() > lines as usize {
                let cut = list.len() - lines as usize;
                list = list.split_off(cut);
            }
            json!({"ok": true, "lines": list})
        }
        Err(e) => json!({"ok": false, "error": e}),
    }
}

fn logcat_clear_action(p: &Value) -> Value {
    let serial = s(p, "serial");
    if serial.trim().is_empty() {
        return json!({"ok": false, "error": "缺少设备序列号"});
    }
    match adb_text(&serial, &["logcat", "-c"], 15000) {
        Ok((c, o, e)) => {
            let msg = format!("{}{}", o, e).trim().to_string();
            json!({"ok": c == 0, "msg": msg, "error": if c == 0 { String::new() } else { msg }})
        }
        Err(e) => json!({"ok": false, "error": e}),
    }
}

fn logcat_save_action(p: &Value) -> Value {
    let serial = s(p, "serial");
    let text = s(p, "text");
    let mut dir = s(p, "dir");
    if dir.trim().is_empty() {
        let home = std::env::var("USERPROFILE").unwrap_or_default();
        dir = if home.is_empty() {
            "C:\\Users\\Public\\Documents\\ONLYLINK\\adb-logs".to_string()
        } else {
            format!("{}\\Documents\\ONLYLINK\\adb-logs", home)
        };
    }
    if std::fs::create_dir_all(&dir).is_err() {
        return json!({"ok": false, "error": format!("无法创建目录：{}", dir)});
    }
    let safe = serial.replace(['\\', '/', ':', '*', '?', '"', '<', '>', '|'], "_");
    let ts = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|x| x.as_secs())
        .unwrap_or(0);
    let path = PathBuf::from(&dir).join(format!("logcat-{}-{}.txt", safe, ts));
    let mut body = text;
    if !body.ends_with('\n') {
        body.push_str("\r\n");
    }
    match std::fs::write(&path, body.as_bytes()) {
        Ok(_) => json!({"ok": true, "path": path.to_string_lossy()}),
        Err(e) => json!({"ok": false, "error": format!("保存失败：{}", e)}),
    }
}

fn adb_port_rules(serial: &str, reverse: bool) -> Vec<Value> {
    let verb = if reverse { "reverse" } else { "forward" };
    let mut rules = Vec::new();
    let Ok((_, o, e)) = adb_text("", &[verb, "--list"], 8000) else {
        return rules;
    };
    let src = if o.trim().is_empty() { e } else { o };
    for line in src.lines() {
        let toks: Vec<&str> = line.split_whitespace().collect();
        if toks.len() < 3 {
            continue;
        }
        let rule_serial = toks[0];
        if !serial.trim().is_empty() && rule_serial != serial {
            continue;
        }
        rules.push(json!({
            "serial": rule_serial,
            "local": toks[1],
            "remote": toks[2],
            "spec": toks[1],
            "reverse": reverse
        }));
    }
    rules
}

fn port_spec(v: &str, default_kind: &str) -> String {
    let t = v.trim();
    if t.is_empty() {
        return String::new();
    }
    if t.contains(':') {
        t.to_string()
    } else {
        format!("{}:{}", default_kind, t)
    }
}

fn adb_ports_action(p: &Value, reverse: bool) -> Value {
    let serial = s(p, "serial").trim().to_string();
    let mode = s(p, "mode");
    let verb = if reverse { "reverse" } else { "forward" };
    if serial.is_empty() && mode != "list" {
        return json!({"ok": false, "error": "缺少设备序列号"});
    }
    let args_err = |e: String| json!({"ok": false, "error": e, "rules": adb_port_rules(&serial, reverse)});
    match mode.as_str() {
        "" | "list" => json!({"ok": true, "rules": adb_port_rules(&serial, reverse), "reverse": reverse}),
        "add" => {
            let local = port_spec(&s(p, "lport"), "tcp");
            let remote = port_spec(&s(p, "rport"), "tcp");
            if local.is_empty() || remote.is_empty() {
                return json!({"ok": false, "error": "请填写本地端口和远端端口"});
            }
            match adb_text(&serial, &[verb, &local, &remote], 12000) {
                Ok((c, o, e)) => {
                    let msg = format!("{}{}", o, e).trim().to_string();
                    if c == 0 && !msg.to_ascii_lowercase().contains("error") {
                        json!({"ok": true, "msg": msg, "rules": adb_port_rules(&serial, reverse), "reverse": reverse})
                    } else {
                        json!({"ok": false, "error": if msg.is_empty() { format!("{} 失败（退出码 {}）", verb, c) } else { msg }, "rules": adb_port_rules(&serial, reverse), "reverse": reverse})
                    }
                }
                Err(e) => args_err(e),
            }
        }
        "remove" => {
            let spec = {
                let sp = s(p, "spec");
                if sp.trim().is_empty() { port_spec(&s(p, "lport"), "tcp") } else { sp.trim().to_string() }
            };
            if spec.is_empty() {
                return json!({"ok": false, "error": "缺少要移除的端口规则"});
            }
            match adb_text(&serial, &[verb, "--remove", &spec], 10000) {
                Ok((c, o, e)) => {
                    let msg = format!("{}{}", o, e).trim().to_string();
                    json!({"ok": c == 0, "msg": msg, "error": if c == 0 { String::new() } else { msg }, "rules": adb_port_rules(&serial, reverse), "reverse": reverse})
                }
                Err(e) => args_err(e),
            }
        }
        "remove_all" => match adb_text(&serial, &[verb, "--remove-all"], 10000) {
            Ok((c, o, e)) => {
                let msg = format!("{}{}", o, e).trim().to_string();
                json!({"ok": c == 0, "msg": msg, "error": if c == 0 { String::new() } else { msg }, "rules": adb_port_rules(&serial, reverse), "reverse": reverse})
            }
            Err(e) => args_err(e),
        },
        _ => json!({"ok": false, "error": format!("未知端口操作：{}", mode)}),
    }
}

fn find_fastboot(custom: &str) -> Option<PathBuf> {
    let c = custom.trim();
    if !c.is_empty() {
        let p = PathBuf::from(c);
        if p.is_file() {
            return Some(p);
        }
    }
    let mut dirs = vec![tools_dir()];
    if let Some(path) = std::env::var_os("PATH") {
        dirs.extend(std::env::split_paths(&path));
    }
    let names: &[&str] = if cfg!(windows) { &["fastboot.exe", "fastboot.bat", "fastboot.cmd"] } else { &["fastboot"] };
    for dir in dirs {
        for name in names {
            let p = dir.join(name);
            if p.is_file() {
                return Some(p);
            }
        }
    }
    None
}

fn fastboot_action(p: &Value) -> Value {
    let op = s(p, "op");
    let exe = match find_fastboot(&s(p, "exe")) {
        Some(x) => x,
        None => return json!({"ok": false, "error": "未找到 fastboot.exe，请将 fastboot 放入 ONLYLINK tools 目录，或在界面填写 fastboot 路径"}),
    };
    let serial = s(p, "serial").trim().to_string();
    let mut args: Vec<String> = Vec::new();
    if op != "devices" && !serial.is_empty() {
        args.push("-s".into());
        args.push(serial.clone());
    }
    match op.as_str() {
        "devices" => {
            args.push("devices".into());
            args.push("-l".into());
        }
        "reboot" => args.push("reboot".into()),
        "reboot-bootloader" => args.push("reboot-bootloader".into()),
        "continue" => args.push("continue".into()),
        "oem-edl" => {
            args.push("oem".into());
            args.push("edl".into());
        }
        "getvar" => {
            args.push("getvar".into());
            let v = s(p, "var");
            args.push(if v.trim().is_empty() { "all".into() } else { v.trim().to_string() });
        }
        "flash" => {
            let part = s(p, "partition").trim().to_string();
            let image = s(p, "image").trim().to_string();
            if part.is_empty() || image.is_empty() {
                return json!({"ok": false, "error": "刷写分区需要填写分区名并选择镜像文件"});
            }
            args.push("flash".into());
            args.push(part);
            args.push(image);
        }
        "unlock" => {
            args.push("flashing".into());
            args.push("unlock".into());
        }
        "oem" => {
            let arg = s(p, "arg").trim().to_string();
            if arg.is_empty() {
                return json!({"ok": false, "error": "缺少 OEM 子命令"});
            }
            args.push("oem".into());
            args.push(arg);
        }
        "set-active" => {
            let slot = s(p, "slot").trim().to_string();
            if slot.is_empty() {
                return json!({"ok": false, "error": "缺少槽位（a / b）"});
            }
            args.push("set_active".into());
            args.push(slot);
        }
        _ => return json!({"ok": false, "error": format!("不支持的 fastboot 操作：{}", op)}),
    }
    let timeout = p.get("timeout").and_then(|x| x.as_u64()).unwrap_or(if op == "flash" { 300000 } else { 60000 }).clamp(3000, 600000);
    let arg_refs: Vec<&str> = args.iter().map(|x| x.as_str()).collect();
    match run_raw(&exe, &arg_refs, timeout) {
        Ok((c, o, e)) => {
            let stdout = out_text(&o);
            let stderr = out_text(&e);
            let msg = if stderr.trim().is_empty() { stdout.clone() } else if stdout.trim().is_empty() { stderr.clone() } else { format!("{}\n{}", stdout, stderr) };
            let mut items: Vec<Value> = Vec::new();
            if op == "devices" {
                for line in stdout.lines() {
                    let toks: Vec<&str> = line.split_whitespace().collect();
                    if toks.len() >= 2 {
                        items.push(json!({"serial": toks[0], "state": toks[1], "desc": toks[2..].join(" ")}));
                    }
                }
            }
            json!({
                "ok": c == 0,
                "code": c,
                "msg": msg.trim(),
                "error": if c == 0 { String::new() } else if msg.trim().is_empty() { format!("fastboot 退出码 {}", c) } else { msg.trim().to_string() },
                "items": items,
                "exe": exe.to_string_lossy()
            })
        }
        Err(e) => json!({"ok": false, "error": e}),
    }
}

fn edl_scan_action() -> Value {
    let mut edl = Vec::new();
    let mut ports = Vec::new();
    if let Ok(list) = serialport::available_ports() {
        for p in list {
            let mut item = json!({"port": p.port_name, "name": p.port_name});
            let mut is_edl = false;
            if let serialport::SerialPortType::UsbPort(info) = p.port_type {
                let product = info.product.unwrap_or_default();
                let low = product.to_ascii_lowercase();
                if let Some(prod) = if product.is_empty() { None } else { Some(product.clone()) } {
                    item["product"] = json!(prod);
                }
                item["vid"] = json!(format!("{:04x}", info.vid));
                item["pid"] = json!(format!("{:04x}", info.pid));
                if low.contains("9008") || low.contains("qdloader") || low.contains("qualcomm") || (info.vid == 0x05c6 && info.pid == 0x9008) {
                    is_edl = true;
                }
            }
            if is_edl {
                item["state"] = json!("edl");
                edl.push(item.clone());
            }
            ports.push(item);
        }
    }
    let mut adb_boot = Vec::new();
    if let Ok((_, o, e)) = adb_text("", &["devices", "-l"], 7000) {
        let src = if o.trim().is_empty() { e } else { o };
        for line in src.lines() {
            let line = line.trim();
            if line.is_empty() || line.starts_with('*') || line.starts_with("List of devices") {
                continue;
            }
            let toks: Vec<&str> = line.split_whitespace().collect();
            if toks.len() < 2 {
                continue;
            }
            let state = toks[1];
            if matches!(state, "bootloader" | "recovery" | "sideload" | "edl" | "fastbootd") {
                adb_boot.push(json!({"serial": toks[0], "state": state, "desc": toks[2..].join(" ")}));
            }
        }
    }
    let fbe = find_fastboot("");
    json!({
        "ok": true,
        "edl": edl,
        "serial_ports": ports,
        "adb_boot": adb_boot,
        "fastboot_available": fbe.is_some(),
        "fastboot_exe": fbe.map(|x| x.to_string_lossy().to_string()).unwrap_or_default()
    })
}

fn find_apksigner(custom: &str) -> Option<String> {
    let c = custom.trim();
    if !c.is_empty() && Path::new(c).is_file() {
        return Some(c.to_string());
    }
    let mut roots: Vec<String> = Vec::new();
    for k in ["ANDROID_HOME", "ANDROID_SDK_ROOT"] {
        if let Ok(v) = std::env::var(k) {
            if !v.trim().is_empty() { roots.push(v); }
        }
    }
    if let Ok(local) = std::env::var("LOCALAPPDATA") {
        if !local.trim().is_empty() { roots.push(format!("{}\\Android\\Sdk", local)); }
    }
    roots.push("C:\\Android\\Sdk".into());
    for root in roots {
        let bt = Path::new(&root).join("build-tools");
        if let Ok(rd) = std::fs::read_dir(&bt) {
            let mut dirs: Vec<PathBuf> = rd.filter_map(|e| e.ok().map(|x| x.path())).filter(|p| p.is_dir()).collect();
            dirs.sort_by(|a, b| b.file_name().cmp(&a.file_name()));
            for d in dirs {
                for name in ["apksigner.bat", "apksigner.exe"] {
                    let p = d.join(name);
                    if p.is_file() { return Some(p.to_string_lossy().to_string()); }
                }
            }
        }
    }
    for name in ["apksigner.bat", "apksigner.exe", "apksigner"] {
        if let Ok(o) = Command::new("where").arg(name).output() {
            if o.status.success() {
                let s = String::from_utf8_lossy(&o.stdout);
                if let Some(line) = s.lines().map(|x| x.trim()).find(|x| !x.is_empty() && Path::new(x).is_file()) {
                    return Some(line.to_string());
                }
            }
        }
    }
    None
}

fn find_java_home() -> Option<String> {
    if let Ok(jh) = std::env::var("JAVA_HOME") {
        let j = jh.trim();
        if !j.is_empty() && (Path::new(j).join("bin").join("java.exe").is_file() || Path::new(j).join("bin").join("keytool.exe").is_file()) {
            return Some(j.to_string());
        }
    }
    let mut cands: Vec<String> = Vec::new();
    for k in ["ProgramFiles", "ProgramFiles(x86)"] {
        if let Ok(v) = std::env::var(k) {
            if !v.trim().is_empty() {
                cands.push(format!("{}\\Android\\Android Studio\\jbr", v));
                cands.push(format!("{}\\Android\\Android Studio\\jre", v));
            }
        }
    }
    if let Ok(local) = std::env::var("LOCALAPPDATA") {
        if !local.trim().is_empty() {
            cands.push(format!("{}\\Programs\\Android Studio\\jbr", local));
        }
    }
    for c in cands {
        let p = Path::new(&c);
        if p.join("bin").join("java.exe").is_file() || p.join("bin").join("keytool.exe").is_file() {
            return Some(c);
        }
    }
    None
}

fn find_keytool(custom: &str) -> Option<String> {
    let c = custom.trim();
    if !c.is_empty() && Path::new(c).is_file() {
        return Some(c.to_string());
    }
    if let Some(jh) = find_java_home() {
        let p = Path::new(&jh).join("bin").join("keytool.exe");
        if p.is_file() { return Some(p.to_string_lossy().to_string()); }
    }
    for name in ["keytool.exe", "keytool"] {
        if let Ok(o) = Command::new("where").arg(name).output() {
            if o.status.success() {
                let s = String::from_utf8_lossy(&o.stdout);
                if let Some(line) = s.lines().map(|x| x.trim()).find(|x| !x.is_empty() && Path::new(x).is_file()) {
                    return Some(line.to_string());
                }
            }
        }
    }
    None
}

fn apk_keygen_action(p: &Value) -> Value {
    let mut ks = s(p, "keystore");
    if ks.trim().is_empty() {
        let up = std::env::var("USERPROFILE").unwrap_or_default();
        ks = format!("{}\\Documents\\ONLYLINK\\keys\\onlylink.jks", up);
    }
    let ks_path = PathBuf::from(&ks);
    if ks_path.exists() {
        return json!({"ok":false, "error": format!("密钥库已存在：{}", ks)});
    }
    if let Some(parent) = ks_path.parent() {
        if let Err(e) = std::fs::create_dir_all(parent) {
            return json!({"ok":false, "error": format!("无法创建目录：{}", e)});
        }
    }
    let alias = {
        let a = s(p, "alias");
        if a.trim().is_empty() { "onlylink".to_string() } else { a.trim().to_string() }
    };
    if !alias.chars().all(|c| c.is_ascii_alphanumeric() || c == '_' || c == '-' || c == '.') {
        return json!({"ok":false, "error":"密钥别名包含非法字符"});
    }
    let pass = s(p, "store_pass");
    if pass.len() < 6 {
        return json!({"ok":false, "error":"密钥库密码至少 6 位"});
    }
    let key_pass = {
        let k = s(p, "key_pass");
        if k.is_empty() { pass.clone() } else { k }
    };
    let dname = {
        let d = s(p, "dname");
        if d.trim().is_empty() { "CN=ONLYLINK".to_string() } else { d.trim().to_string() }
    };
    let exe = match find_keytool(&s(p, "exe")) {
        Some(e) => e,
        None => return json!({"ok":false, "error":"未找到 keytool，请安装 JDK 并配置 JAVA_HOME 或 PATH"}),
    };
    let mut cmd = Command::new(&exe);
    cmd.args([
        "-genkeypair", "-v",
        "-keystore", &ks,
        "-alias", &alias,
        "-keyalg", "RSA",
        "-keysize", "2048",
        "-validity", "10000",
        "-storepass", &pass,
        "-keypass", &key_pass,
        "-dname", &dname,
    ]);
    cmd.stdin(Stdio::null()).stdout(Stdio::piped()).stderr(Stdio::piped());
    cmd.creation_flags(CREATE_NO_WINDOW);
    match cmd.output() {
        Ok(o) if o.status.success() && ks_path.is_file() => {
            let text = String::from_utf8_lossy(&o.stdout).to_string();
            json!({"ok":true, "path":ks, "alias":alias, "output":text.chars().take(1200).collect::<String>()})
        }
        Ok(o) => {
            let mut t = String::from_utf8_lossy(&o.stderr).to_string();
            if t.trim().is_empty() { t = String::from_utf8_lossy(&o.stdout).to_string(); }
            json!({"ok":false, "error": format!("生成密钥失败：{}", t.trim().chars().take(1200).collect::<String>())})
        }
        Err(e) => json!({"ok":false, "error": format!("无法运行 keytool：{}", e)}),
    }
}

fn apk_sign_action(p: &Value) -> Value {
    let input = s(p, "path").trim().to_string();
    if input.is_empty() || !Path::new(&input).is_file() {
        return json!({"ok":false, "error": format!("APK 文件不存在：{}", input)});
    }
    let mut out = s(p, "out").trim().to_string();
    if out.is_empty() {
        let in_path = Path::new(&input);
        let stem = in_path.file_stem().map(|x| x.to_string_lossy().to_string()).unwrap_or_else(|| "app".into());
        let parent = in_path.parent().map(|x| x.to_path_buf()).unwrap_or_default();
        out = parent.join(format!("{}_signed.apk", stem)).to_string_lossy().to_string();
    }
    if out.eq_ignore_ascii_case(&input) {
        return json!({"ok":false, "error":"输出路径不能与原 APK 相同"});
    }
    if let Some(parent) = Path::new(&out).parent() {
        let _ = std::fs::create_dir_all(parent);
    }
    let _ = std::fs::remove_file(&out);
    let ks = s(p, "ks").trim().to_string();
    if ks.is_empty() || !Path::new(&ks).is_file() {
        return json!({"ok":false, "error": format!("密钥库不存在：{}", ks)});
    }
    let alias = {
        let a = s(p, "ks_alias");
        if a.trim().is_empty() { "onlylink".to_string() } else { a.trim().to_string() }
    };
    let ks_pass = s(p, "ks_pass");
    if ks_pass.is_empty() {
        return json!({"ok":false, "error":"请输入密钥库密码"});
    }
    let key_pass = {
        let k = s(p, "key_pass");
        if k.is_empty() { ks_pass.clone() } else { k }
    };
    let exe = match find_apksigner(&s(p, "tool")) {
        Some(e) => e,
        None => return json!({"ok":false, "error":"未找到 apksigner，请安装 Android SDK Build-Tools，或在输入框中填写 apksigner.bat 路径"}),
    };
    let args: Vec<String> = vec![
        "sign".into(),
        "--ks".into(), ks.clone(),
        "--ks-key-alias".into(), alias,
        "--ks-pass".into(), "env:ONLYLINK_KS_PASS".into(),
        "--key-pass".into(), "env:ONLYLINK_KEY_PASS".into(),
        "--out".into(), out.clone(),
        input.clone(),
    ];
    let lower = exe.to_ascii_lowercase();
    let mut cmd = if lower.ends_with(".bat") || lower.ends_with(".cmd") {
        let quoted = args.iter().map(|a| format!("\"{}\"", a.replace('"', "\\\""))).collect::<Vec<_>>().join(" ");
        let line = format!("\"{}\" {}", exe, quoted);
        let mut c = Command::new("cmd");
        c.arg("/C");
        c.raw_arg(&line);
        c
    } else {
        let mut c = Command::new(&exe);
        c.args(&args);
        c
    };
    if lower.ends_with(".bat") || lower.ends_with(".cmd") {
        if let Some(jh) = find_java_home() {
            cmd.env("JAVA_HOME", &jh);
            if let Ok(path) = std::env::var("PATH") {
                cmd.env("PATH", format!("{}\\bin;{}", jh, path));
            }
        }
    }
    cmd.env("ONLYLINK_KS_PASS", &ks_pass)
        .env("ONLYLINK_KEY_PASS", &key_pass)
        .stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .creation_flags(CREATE_NO_WINDOW);
    match cmd.output() {
        Ok(o) if o.status.success() && Path::new(&out).is_file() => {
            let text = String::from_utf8_lossy(&o.stdout).to_string();
            let size = std::fs::metadata(&out).map(|m| m.len()).unwrap_or(0);
            json!({"ok":true, "path":out, "size":size, "output":text.chars().take(1200).collect::<String>()})
        }
        Ok(o) => {
            let mut t = String::from_utf8_lossy(&o.stderr).to_string();
            let so = String::from_utf8_lossy(&o.stdout).to_string();
            if !so.trim().is_empty() { t = format!("{}\n{}", t, so); }
            json!({"ok":false, "error": format!("签名失败：{}", t.trim().chars().take(1500).collect::<String>())})
        }
        Err(e) => json!({"ok":false, "error": format!("无法运行 apksigner：{}", e)}),
    }
}

pub fn dispatch(p: &Value) -> Value {
    ensure_startup_ready();
    let action = s(p, "action");
    match action.as_str() {
        "devices" => devices(),
        "connect" => connect_addr(&s(p, "addr")),
        "disconnect" => disconnect_addr(&s(p, "addr")),
        "find" => find_devices(p),
        "pair" => pair_action(p),
        "mdns" => mdns_action(),
        "forward" => adb_ports_action(p, false),
        "reverse" => adb_ports_action(p, true),
        "fastboot" => fastboot_action(p),
        "edl_scan" => edl_scan_action(),
        "apk_analyze" => match crate::apk::analyze(&s(p, "path")) {
            Ok(v) => v,
            Err(e) => json!({"ok": false, "error": e}),
        },
        "apk_sign" => apk_sign_action(p),
        "apk_keygen" => apk_keygen_action(p),
        "logcat_poll" => logcat_poll_action(p),
        "logcat_clear" => logcat_clear_action(p),
        "logcat_save" => logcat_save_action(p),
        "info" => info(&s(p, "serial")),
        "wm_size" => wm_size(&s(p, "serial")),
        "apps" => apps(&s(p, "serial"), p.get("meta").and_then(|x| x.as_bool()).unwrap_or(true), p.get("cached").and_then(|x| x.as_bool()).unwrap_or(false)),
        "appmeta" => app_meta(&s(p, "serial"), p),
        "foreground" => foreground(&s(p, "serial")),
        "appinfo" => appinfo(&s(p, "serial"), &s(p, "pkg")),
        "appperms" => app_perms(&s(p, "serial"), &s(p, "pkg")),
        "appcomps" => app_components(&s(p, "serial"), &s(p, "pkg")),
        "appperm" => app_perm_set(&s(p, "serial"), &s(p, "pkg"), &s(p, "perm"), s(p, "op") == "grant"),
        "app" => app_action(p),
        "processes" => processes(&s(p, "serial"), p.get("meta").and_then(|x| x.as_bool()).unwrap_or(true)),
        "kill" => kill_pid(&s(p, "serial"), p.get("pid").and_then(|x| x.as_i64()).unwrap_or(0)),
        "procinfo" => procinfo(&s(p, "serial"), p.get("pid").and_then(|x| x.as_i64()).unwrap_or(0)),
        "input" => input_cmd(&s(p, "serial"), &s(p, "cmd")),
        "shell" => shell_run(p),
        "screenshot" => screenshot_json(p),
        "ls" => ls_dir(&s(p, "serial"), &s(p, "path")),
        "file" => file_op(p),
        "shot_save" => shot_save(&s(p, "serial"), &s(p, "dir")),
        "reboot" => reboot(&s(p, "serial"), &s(p, "mode")),
        "partitions" => partitions(&s(p, "serial")),
        "backup_start" => start_backup(p),
        "restore_start" => start_restore(p),
        "app_data_backup" => start_app_data_backup(p),
        "app_data_restore" => start_app_data_restore(p),
        "backup_job" => job_status(&s(p, "id")),
        "backup_cancel" => cancel_job(&s(p, "id")),
        "jobs" => {
            let m = jobs_map().lock().unwrap();
            let list: Vec<Value> = m.values().map(|j| job_json(j)).collect();
            json!({"ok":true, "jobs": list})
        }
        "scrcpy_start" => scrcpy_start(p),
        "scrcpy_stop" => scrcpy_stop(&s(p, "serial")),
        "scrcpy_status" => scrcpy_status(),
        "scrcpy_place" => scrcpy_place_action(p),
        "scrcpy_detach" => scrcpy_detach_action(&s(p, "serial")),
        "scrcpy_attach" => scrcpy_attach_action(&s(p, "serial")),
        "link_test" => link_test(&s(p, "serial")),
        "cursor" => cursor_info(),
        "record_start" => record_start(&s(p, "serial")),
        "record_stop" => record_stop(&s(p, "serial")),
        "record_status" => record_status(&s(p, "serial")),
        "record_save" => record_save(p),
        "record_discard" => record_discard(p),
        _ => json!({"ok":false, "error": format!("未知操作：{}", action)}),
    }
}

fn cursor_info() -> Value {
    let main = crate::win::main_hwnd();
    if main == 0 {
        return json!({"ok":false});
    }
    unsafe {
        let h = main as HWND;
        let mut pt = POINT { x: 0, y: 0 };
        if GetCursorPos(&mut pt) == 0 || ScreenToClient(h, &mut pt) == 0 {
            return json!({"ok":false});
        }
        let mut rc: RECT = std::mem::zeroed();
        if GetClientRect(h, &mut rc) == 0 {
            return json!({"ok":false});
        }
        let cw = (rc.right - rc.left).max(1);
        let ch = (rc.bottom - rc.top).max(1);
        let inside = pt.x >= 0 && pt.y >= 0 && pt.x < cw && pt.y < ch;
        json!({"ok":true, "x":pt.x, "y":pt.y, "cw":cw, "ch":ch, "inside":inside})
    }
}

fn link_test(serial: &str) -> Value {
    let wifi = serial.contains(':');
    let mut lat: Vec<u128> = Vec::new();
    for _ in 0..3 {
        let t0 = Instant::now();
        if let Ok((c, o, _)) = adb_text(serial, &["shell", "echo 1"], 5000) {
            if c == 0 && o.contains('1') {
                lat.push(t0.elapsed().as_millis());
            }
        }
    }
    if lat.is_empty() {
        return json!({"ok":false, "error":"链路测试失败，请检查设备连接"});
    }
    lat.sort();
    let latency = lat[lat.len() / 2] as f64;
    let count: u32 = if wifi { 24 } else { 96 };
    let arg = format!("dd if=/dev/zero bs=65536 count={} 2>/dev/null", count);
    let t0 = Instant::now();
    let mut speed = 0.0_f64;
    if let Ok((c, o, _)) = adb_raw(serial, &["exec-out", &arg], 9000) {
        let secs = t0.elapsed().as_secs_f64();
        if c == 0 && !o.is_empty() && secs > 0.01 {
            speed = o.len() as f64 / 1_048_576.0 / secs;
        }
    }
    let mut eff = speed;
    if latency > 120.0 {
        eff *= 0.6;
    }
    if latency > 300.0 {
        eff *= 0.6;
    }
    let rec: u32 = if speed <= 0.0 {
        if wifi { 1280 } else { 0 }
    } else if !wifi && speed >= 8.0 {
        0
    } else if eff >= 4.0 {
        1920
    } else if eff >= 2.0 {
        1280
    } else if eff >= 1.0 {
        1024
    } else if eff >= 0.5 {
        800
    } else if eff >= 0.25 {
        640
    } else {
        480
    };
    json!({"ok":true, "wifi":wifi, "latency_ms": latency, "speed_mbps": speed, "recommend": rec})
}

fn input_cmd(serial: &str, cmd: &str) -> Value {
    let c = cmd.trim();
    let allowed = c.starts_with("input keyevent ")
        || c.starts_with("input tap ")
        || c.starts_with("input swipe ")
        || c.starts_with("input text ");
    if !allowed {
        return json!({"ok":false, "error":"不支持的输入指令"});
    }
    let out = sh_out(serial, c);
    let low = out.to_lowercase();
    let bad = low.contains("error") || low.contains("exception") || low.contains("usage:") || low.contains("unknown");
    json!({"ok": !bad, "msg": out.trim()})
}

fn open_aux(port: u16, key: &str, url: &str, title: &str, w: f64, h: f64, min_w: f64, min_h: f64) -> bool {
    crate::win::open_aux_window(port, key, url, title, w, h, min_w, min_h)
}

pub fn open_main_window(port: u16, serial: &str, theme: &str) -> Value {
    let id = format!("adb_{}", clean_name(serial));
    let url = format!("/adb.html?serial={}&theme={}&wid={}", enc(serial), enc(theme), id);
    let title = format!("ONLYLINK · ADB · {}", serial);
    let ok = open_aux(port, &id, &url, &title, 1240.0, 830.0, 980.0, 620.0);
    json!({"ok":ok})
}

static UI_REQS: OnceLock<Mutex<Vec<Value>>> = OnceLock::new();

fn ui_reqs() -> &'static Mutex<Vec<Value>> {
    UI_REQS.get_or_init(|| Mutex::new(Vec::new()))
}

pub fn queue_shell_open(serial: &str, model: &str) -> Value {
    let mut q = ui_reqs().lock().unwrap();
    if !q.iter().any(|x| x["type"] == "shell" && x["serial"] == serial) {
        q.push(json!({"type":"shell", "serial": serial, "model": model}));
    }
    if q.len() > 20 {
        let n = q.len() - 20;
        q.drain(0..n);
    }
    drop(q);
    crate::win::focus_main();
    json!({"ok":true, "queued":true})
}

pub fn poll_ui_requests() -> Value {
    let mut q = ui_reqs().lock().unwrap();
    let list: Vec<Value> = q.drain(..).collect();
    json!({"ok":true, "requests": list})
}

fn enc(s: &str) -> String {
    let mut out = String::new();
    for b in s.bytes() {
        match b {
            b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'_' | b'.' | b'~' => out.push(b as char),
            _ => out.push_str(&format!("%{:02X}", b)),
        }
    }
    out
}

pub async fn shell_ws(socket: WebSocket, serial: String) {
    let (mut sink, mut stream) = socket.split();
    let (out_tx, mut out_rx) = tokio::sync::mpsc::unbounded_channel::<String>();
    let writer = tokio::spawn(async move {
        while let Some(t) = out_rx.recv().await {
            if sink.send(Message::Text(t.into())).await.is_err() {
                break;
            }
        }
    });
    let exe = adb_exe();
    let mut cmd = Command::new(exe);
    cmd.args(["-s", &serial, "shell", "-tt"]);
    cmd.stdin(Stdio::piped()).stdout(Stdio::piped()).stderr(Stdio::piped());
    cmd.creation_flags(CREATE_NO_WINDOW);
    let mut child = match cmd.spawn() {
        Ok(c) => {
            job_assign_child(&c);
            c
        }
        Err(e) => {
            let _ = out_tx.send(json!({"t":"out", "d": format!("\r\n无法启动 adb shell：{}\r\n", e)}).to_string());
            drop(out_tx);
            let _ = writer.await;
            return;
        }
    };
    let stdin = Arc::new(Mutex::new(child.stdin.take()));
    let so = child.stdout.take();
    let se = child.stderr.take();
    let tx1 = out_tx.clone();
    if let Some(mut so) = so {
        std::thread::spawn(move || {
            let mut buf = [0u8; 8192];
            loop {
                match so.read(&mut buf) {
                    Ok(0) => break,
                    Ok(n) => {
                        let t = String::from_utf8_lossy(&buf[..n]).to_string();
                        if tx1.send(json!({"t":"out", "d": t}).to_string()).is_err() {
                            break;
                        }
                    }
                    Err(_) => break,
                }
            }
        });
    }
    let tx2 = out_tx.clone();
    if let Some(mut se) = se {
        std::thread::spawn(move || {
            let mut buf = [0u8; 4096];
            loop {
                match se.read(&mut buf) {
                    Ok(0) => break,
                    Ok(n) => {
                        let t = String::from_utf8_lossy(&buf[..n]).to_string();
                        if tx2.send(json!({"t":"out", "d": t}).to_string()).is_err() {
                            break;
                        }
                    }
                    Err(_) => break,
                }
            }
        });
    }
    let child_arc = Arc::new(Mutex::new(child));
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
        match v["t"].as_str().unwrap_or("") {
            "in" => {
                let d = v["d"].as_str().unwrap_or("");
                if let Some(ref mut si) = *stdin.lock().unwrap() {
                    let norm = d.replace("\r\n", "\n").replace('\r', "\n");
                    let _ = si.write_all(norm.as_bytes());
                    let _ = si.flush();
                }
            }
            "close" => break,
            _ => {}
        }
    }
    if let Ok(mut ch) = child_arc.lock() {
        let _ = ch.kill();
        let _ = ch.wait();
    }
    let _ = out_tx.send(json!({"t":"exit"}).to_string());
    drop(out_tx);
    writer.abort();
}
fn app_perms(serial: &str, pkg: &str) -> Value {
    if pkg.trim().is_empty() {
        return json!({"ok":false, "error":"缺少包名"});
    }
    let out = sh_out(serial, &format!("dumpsys package {} 2>&1", q(pkg)));
    let mut granted: Vec<String> = Vec::new();
    let mut denied: Vec<String> = Vec::new();
    let mut requested: Vec<String> = Vec::new();
    let mut revocable: Vec<String> = Vec::new();
    let mut in_req = false;
    let mut runtime_indent: Option<usize> = None;
    for line in out.lines() {
        let t = line.trim();
        if t.is_empty() {
            continue;
        }
        let ind = line.len() - line.trim_start().len();
        if let Some(ri) = runtime_indent {
            if ind <= ri {
                runtime_indent = None;
            }
        }
        if t.starts_with("requested permissions:") {
            in_req = true;
            continue;
        }
        if t.starts_with("install permissions:")
            || t.starts_with("runtime permissions:")
            || t.starts_with("declared permissions:")
            || t.starts_with("User ")
        {
            in_req = false;
        }
        if t.starts_with("runtime permissions:") {
            runtime_indent = Some(ind);
            continue;
        }
        if in_req {
            let name = t.split_whitespace().next().unwrap_or("");
            if name.contains('.') && !requested.iter().any(|x| x == name) {
                requested.push(name.to_string());
            }
            continue;
        }
        if let Some(idx) = t.find(": granted=") {
            let name = t[..idx].trim();
            if name.contains('.') {
                let g = t[idx + 10..].starts_with("true");
                let list = if g { &mut granted } else { &mut denied };
                if !list.iter().any(|x| x == name) {
                    list.push(name.to_string());
                }
                if runtime_indent.is_some() && !revocable.iter().any(|x| x == name) {
                    revocable.push(name.to_string());
                }
            }
        }
    }
    json!({"ok":true, "granted": granted, "denied": denied, "requested": requested, "revocable": revocable})
}

fn app_perm_set(serial: &str, pkg: &str, perm: &str, grant: bool) -> Value {
    if pkg.trim().is_empty() || perm.trim().is_empty() {
        return json!({"ok":false, "error":"缺少包名或权限名"});
    }
    let verb = if grant { "grant" } else { "revoke" };
    let cmd = format!("pm {} {} {}", verb, q(pkg), q(perm));
    let out = sh_out(serial, &cmd);
    let low = out.to_lowercase();
    let bad = low.contains("exception")
        || low.contains("securityexception")
        || low.contains("error:")
        || low.contains("unknown permission")
        || low.contains("not a changeable permission");
    if !bad {
        return json!({"ok":true});
    }
    let (rc, rout) = root_sh(serial, &cmd);
    let rlow = rout.to_lowercase();
    if rc == 0 && !rlow.contains("exception") && !rlow.contains("error:") {
        return json!({"ok":true, "root":true});
    }
    let msg = if low.contains("not a changeable permission") || rlow.contains("not a changeable permission") {
        "该权限不可撤销（系统固定权限）".to_string()
    } else {
        let line = rout.lines().find(|l| !l.trim().is_empty()).unwrap_or("").trim().to_string();
        if line.is_empty() { "撤销失败".to_string() } else { line }
    };
    json!({"ok":false, "error":msg})
}

fn app_components(serial: &str, pkg: &str) -> Value {
    if pkg.trim().is_empty() {
        return json!({"ok":false, "error":"缺少包名"});
    }
    let out = sh_out(serial, &format!("dumpsys package {} 2>&1", q(pkg)));
    let mut acts: Vec<String> = Vec::new();
    let mut svcs: Vec<String> = Vec::new();
    let mut recvs: Vec<String> = Vec::new();
    let mut provs: Vec<String> = Vec::new();
    let mut seen: std::collections::HashSet<String> = std::collections::HashSet::new();
    let mut sec = 0u8;
    for line in out.lines() {
        let t = line.trim();
        if t.starts_with("Activity Resolver Table:") {
            sec = 1;
            continue;
        }
        if t.starts_with("Service Resolver Table:") {
            sec = 2;
            continue;
        }
        if t.starts_with("Receiver Resolver Table:") {
            sec = 3;
            continue;
        }
        if t.starts_with("Provider Resolver Table:") {
            sec = 4;
            continue;
        }
        if t.starts_with("Registered ContentProviders:")
            || t.starts_with("Packages:")
            || t.starts_with("Dexopt state")
            || t.starts_with("Hidden system packages:")
        {
            sec = 0;
            continue;
        }
        if sec == 0 {
            continue;
        }
        let prefix = format!("{}/", pkg);
        let tok = match t.split_whitespace().find(|w| w.starts_with(&prefix)) {
            Some(x) => x,
            None => continue,
        };
        let rest = &tok[prefix.len()..];
        if rest.is_empty()
            || rest.starts_with(|c: char| c.is_ascii_digit())
            || rest.contains('}')
            || !rest.contains('.')
        {
            continue;
        }
        if !seen.insert(tok.to_string()) {
            continue;
        }
        let list = match sec {
            1 => &mut acts,
            2 => &mut svcs,
            3 => &mut recvs,
            _ => &mut provs,
        };
        if !list.iter().any(|x| x == tok) {
            list.push(tok.to_string());
        }
        if list.len() > 400 {
            break;
        }
    }
    json!({"ok":true, "activities": acts, "services": svcs, "receivers": recvs, "providers": provs})
}
