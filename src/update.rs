use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::fs::File;
use std::io::{Read, Write};
use std::path::{Path, PathBuf};
use std::sync::Mutex;
use std::time::{Duration, Instant};

pub const CURRENT: &str = env!("CARGO_PKG_VERSION");
const REPO_API: &str = "https://api.github.com/repos/Onlyoooooo/onlylink/releases/latest";
const GITHUB_HOME: &str = "https://github.com/";
const RELEASE_LATEST: &str = "https://github.com/Onlyoooooo/onlylink/releases/latest";

#[derive(Clone, Default, Deserialize)]
pub struct ProxyCfg {
    #[serde(rename = "type", default)]
    pub kind: String,
    #[serde(default)]
    pub host: String,
    #[serde(default)]
    pub port: u16,
    #[serde(default)]
    pub user: String,
    #[serde(default)]
    pub pass: String,
}

#[derive(Clone, Serialize)]
pub struct UpdateInfo {
    pub current: String,
    pub current_label: String,
    pub latest: Option<String>,
    pub latest_label: Option<String>,
    pub available: bool,
    pub release_url: Option<String>,
    pub release_name: String,
    pub notes: String,
    pub has_asset: bool,
    pub asset_name: Option<String>,
    pub asset_size: u64,
    #[serde(skip_serializing)]
    pub asset_url: Option<String>,
}

#[derive(Clone, Serialize)]
pub struct CheckResult {
    pub skipped: bool,
    pub reason: String,
    pub info: Option<UpdateInfo>,
}

pub fn label(v: &str) -> String {
    let raw = v.trim().trim_start_matches(['v', 'V']);
    let parts: Vec<&str> = raw.split('.').collect();
    let mut out = parts.iter().take(3).map(|x| x.to_string()).collect::<Vec<_>>();
    if out.len() == 3 && out[2] == "0" {
        out.pop();
    }
    if out.is_empty() {
        "V0".to_string()
    } else {
        format!("V{}", out.join("."))
    }
}

fn nums(v: &str) -> Vec<u64> {
    let raw = v.trim().trim_start_matches(['v', 'V']);
    raw.split(|c: char| !c.is_ascii_digit())
        .filter(|x| !x.is_empty())
        .take(3)
        .filter_map(|x| x.parse::<u64>().ok())
        .collect()
}

pub fn newer(latest: &str, current: &str) -> bool {
    let a = nums(latest);
    let b = nums(current);
    if a.is_empty() || b.is_empty() {
        return false;
    }
    for i in 0..3 {
        let x = *a.get(i).unwrap_or(&0);
        let y = *b.get(i).unwrap_or(&0);
        if x != y {
            return x > y;
        }
    }
    false
}

fn pct(s: &str) -> String {
    let mut out = String::new();
    for b in s.as_bytes() {
        let c = *b as char;
        if c.is_ascii_alphanumeric() || matches!(c, '-' | '.' | '_' | '~') {
            out.push(c);
        } else {
            out.push_str(&format!("%{:02X}", b));
        }
    }
    out
}

fn proxy(p: &ProxyCfg) -> Result<Option<reqwest::Proxy>, String> {
    let kind = p.kind.as_str();
    if (kind != "http" && kind != "socks5") || p.host.trim().is_empty() || p.port == 0 {
        return Ok(None);
    }
    let host = p.host.trim();
    if kind == "http" {
        let mut px = reqwest::Proxy::all(format!("http://{host}:{}", p.port))
            .map_err(|e| format!("代理配置无效：{e}"))?;
        if !p.user.is_empty() {
            px = px.basic_auth(&p.user, &p.pass);
        }
        return Ok(Some(px));
    }
    let auth = if p.user.is_empty() {
        String::new()
    } else if p.pass.is_empty() {
        format!("{}@", pct(&p.user))
    } else {
        format!("{}:{}@", pct(&p.user), pct(&p.pass))
    };
    let px = reqwest::Proxy::all(format!("socks5h://{auth}{host}:{}", p.port))
        .map_err(|e| format!("代理配置无效：{e}"))?;
    Ok(Some(px))
}

fn parse_sys_proxy(raw: &str) -> Option<(String, u16)> {
    let mut val = raw.trim().to_string();
    if val.contains('=') {
        let mut picked: Option<String> = None;
        for kv in val.split(';') {
            let (k, v) = match kv.split_once('=') {
                Some(x) => x,
                None => continue,
            };
            let k = k.trim().to_ascii_lowercase();
            let v = v.trim().to_string();
            if k == "https" {
                picked = Some(v);
                break;
            }
            if k == "http" && picked.is_none() {
                picked = Some(v);
            }
        }
        val = picked?;
    }
    let val = val
        .trim_start_matches("http://")
        .trim_start_matches("https://")
        .trim_end_matches('/')
        .to_string();
    let (h, p) = val.rsplit_once(':')?;
    let port: u16 = p.trim().parse().ok()?;
    let h = h.trim().trim_matches(['[', ']']).to_string();
    if h.is_empty() || port == 0 {
        return None;
    }
    Some((h, port))
}

#[cfg(windows)]
fn system_proxy_addr() -> Option<(String, u16)> {
    use windows_sys::Win32::System::Registry::{
        RegCloseKey, RegGetValueW, RegOpenKeyExW, HKEY_CURRENT_USER, KEY_READ, RRF_RT_REG_DWORD, RRF_RT_REG_SZ,
    };
    unsafe {
        let mut hkey: windows_sys::Win32::System::Registry::HKEY = std::mem::zeroed();
        let sub: Vec<u16> = "Software\\Microsoft\\Windows\\CurrentVersion\\Internet Settings\0"
            .encode_utf16()
            .collect();
        if RegOpenKeyExW(HKEY_CURRENT_USER, sub.as_ptr(), 0, KEY_READ, &mut hkey) != 0 {
            return None;
        }
        let en: Vec<u16> = "ProxyEnable\0".encode_utf16().collect();
        let mut enable: u32 = 0;
        let mut sz: u32 = 4;
        let ok = RegGetValueW(
            hkey,
            std::ptr::null(),
            en.as_ptr(),
            RRF_RT_REG_DWORD,
            std::ptr::null_mut(),
            &mut enable as *mut u32 as *mut _,
            &mut sz,
        );
        if ok != 0 || enable == 0 {
            RegCloseKey(hkey);
            return None;
        }
        let sn: Vec<u16> = "ProxyServer\0".encode_utf16().collect();
        let mut buf = [0u16; 1024];
        let mut sz: u32 = (buf.len() * 2) as u32;
        let ok = RegGetValueW(
            hkey,
            std::ptr::null(),
            sn.as_ptr(),
            RRF_RT_REG_SZ,
            std::ptr::null_mut(),
            buf.as_mut_ptr() as *mut _,
            &mut sz,
        );
        RegCloseKey(hkey);
        if ok != 0 || sz < 2 {
            return None;
        }
        let s = String::from_utf16_lossy(&buf[..(sz as usize / 2).saturating_sub(1)]);
        parse_sys_proxy(&s)
    }
}

#[cfg(not(windows))]
fn system_proxy_addr() -> Option<(String, u16)> {
    None
}

fn client(p: &ProxyCfg, timeout: u64) -> Result<reqwest::blocking::Client, String> {
    let mut b = reqwest::blocking::Client::builder()
        .timeout(Duration::from_secs(timeout))
        .connect_timeout(Duration::from_secs(10))
        .redirect(reqwest::redirect::Policy::limited(8))
        .user_agent(format!("ONLYLINK/{CURRENT}"));
    match proxy(p)? {
        Some(px) => {
            b = b.proxy(px);
        }
        None => {
            if let Some((h, port)) = system_proxy_addr() {
                if let Ok(px) = reqwest::Proxy::all(format!("http://{h}:{port}")) {
                    b = b.proxy(px);
                }
            }
        }
    }
    b.build().map_err(|e| e.to_string())
}

fn github_ok(c: &reqwest::blocking::Client) -> bool {
    match c.get(GITHUB_HOME).send() {
        Ok(r) => r.status().is_success() || r.status().is_redirection(),
        Err(_) => false,
    }
}

fn no_release() -> CheckResult {
    CheckResult {
        skipped: false,
        reason: String::new(),
        info: Some(UpdateInfo {
            current: CURRENT.to_string(),
            current_label: label(CURRENT),
            latest: None,
            latest_label: None,
            available: false,
            release_url: Some("https://github.com/Onlyoooooo/onlylink".to_string()),
            release_name: String::new(),
            notes: String::new(),
            has_asset: false,
            asset_name: None,
            asset_size: 0,
            asset_url: None,
        }),
    }
}

fn check_redirect(c: &reqwest::blocking::Client) -> Result<CheckResult, String> {
    let resp = c
        .get(RELEASE_LATEST)
        .send()
        .map_err(|e| format!("请求 GitHub Release 失败：{e}"))?;
    if resp.status() == reqwest::StatusCode::NOT_FOUND {
        return Ok(no_release());
    }
    if !resp.status().is_success() {
        return Err(format!("GitHub Release 返回 {}", resp.status().as_u16()));
    }
    let final_url = resp.url().as_str().to_string();
    let tag = match final_url.split("/releases/tag/").nth(1) {
        Some(x) => x.split(['?', '#']).next().unwrap_or(x).to_string(),
        None => return Ok(no_release()),
    };
    if tag.is_empty() {
        return Ok(no_release());
    }
    let mut asset_name = None;
    let mut asset_url = None;
    let asset_size = 0u64;
    let expanded = format!(
        "https://github.com/Onlyoooooo/onlylink/releases/expanded_assets/{}",
        tag
    );
    if let Ok(r) = c.get(&expanded).send() {
        if r.status().is_success() {
            if let Ok(html) = r.text() {
                let marker = "/Onlyoooooo/onlylink/releases/download/";
                if let Some(pos) = html.find(marker) {
                    let tail = &html[pos..];
                    if let Some(end) = tail.find(".exe") {
                        let path = &tail[..end + 4];
                        if let Some(quote) = path.find(['"', '\'', '<', ' ']) {
                            let clean = &path[..quote];
                            if let Some(name) = clean.rsplit('/').next() {
                                asset_name = Some(name.to_string());
                                asset_url = Some(format!("https://github.com{clean}"));
                            }
                        }
                    }
                }
            }
        }
    }
    if asset_url.is_none() {
        let name = "ONLYLINK.exe".to_string();
        asset_url = Some(format!(
            "https://github.com/Onlyoooooo/onlylink/releases/download/{tag}/{name}"
        ));
        asset_name = Some(name);
    }
    let available = newer(&tag, CURRENT);
    Ok(CheckResult {
        skipped: false,
        reason: String::new(),
        info: Some(UpdateInfo {
            current: CURRENT.to_string(),
            current_label: label(CURRENT),
            latest: Some(tag.clone()),
            latest_label: Some(label(&tag)),
            available,
            release_url: Some(final_url),
            release_name: tag,
            notes: String::new(),
            has_asset: asset_url.is_some(),
            asset_name,
            asset_size,
            asset_url,
        }),
    })
}

pub fn check(p: &ProxyCfg) -> Result<CheckResult, String> {
    let c = client(p, 15)?;
    if !github_ok(&c) {
        return Ok(CheckResult {
            skipped: true,
            reason: "github_unreachable".to_string(),
            info: None,
        });
    }
    let resp = c
        .get(REPO_API)
        .header("Accept", "application/vnd.github+json")
        .send()
        .map_err(|e| format!("请求 GitHub 失败：{e}"))?;
    if resp.status() == reqwest::StatusCode::NOT_FOUND {
        return Ok(no_release());
    }
    if resp.status() == reqwest::StatusCode::FORBIDDEN
        || resp.status() == reqwest::StatusCode::TOO_MANY_REQUESTS
        || resp.status().is_server_error()
    {
        return check_redirect(&c);
    }
    if !resp.status().is_success() {
        return Err(format!("GitHub 返回 {}", resp.status().as_u16()));
    }
    let v: Value = match resp.json() {
        Ok(v) => v,
        Err(_) => return check_redirect(&c),
    };
    let tag = v["tag_name"].as_str().unwrap_or("").trim().to_string();
    let latest = tag.trim_start_matches(['v', 'V']).to_string();
    let available = newer(&latest, CURRENT);
    let mut has_asset = false;
    let mut asset_name = None;
    let mut asset_size = 0u64;
    let mut asset_url = None;
    let assets = v["assets"].as_array().cloned().unwrap_or_default();
    let pick = assets
        .iter()
        .find(|a| {
            a["name"]
                .as_str()
                .map(|n| n.eq_ignore_ascii_case("ONLYLINK.exe"))
                .unwrap_or(false)
        })
        .or_else(|| {
            assets.iter().find(|a| {
                a["name"]
                    .as_str()
                    .map(|n| n.to_ascii_lowercase().ends_with(".exe"))
                    .unwrap_or(false)
            })
        });
    if let Some(a) = pick {
        has_asset = true;
        asset_name = a["name"].as_str().map(|x| x.to_string());
        asset_size = a["size"].as_u64().unwrap_or(0);
        asset_url = a["browser_download_url"].as_str().map(|x| x.to_string());
    }
    let mut notes = v["body"].as_str().unwrap_or("").trim().to_string();
    if notes.chars().count() > 1200 {
        notes = notes.chars().take(1200).collect::<String>() + "…";
    }
    Ok(CheckResult {
        skipped: false,
        reason: String::new(),
        info: Some(UpdateInfo {
            current: CURRENT.to_string(),
            current_label: label(CURRENT),
            latest: if latest.is_empty() { None } else { Some(latest) },
            latest_label: if tag.is_empty() { None } else { Some(label(&tag)) },
            available,
            release_url: v["html_url"].as_str().map(|x| x.to_string()),
            release_name: v["name"].as_str().unwrap_or("").to_string(),
            notes,
            has_asset,
            asset_name,
            asset_size,
            asset_url,
        }),
    })
}

#[derive(Clone, Serialize)]
pub struct Progress {
    pub state: String,
    pub total: u64,
    pub downloaded: u64,
    pub speed: u64,
    pub error: String,
}

struct ProgState {
    state: u8,
    total: u64,
    got: u64,
    speed: u64,
    last_t: Instant,
    last_b: u64,
    error: String,
}

static PROG: Mutex<Option<ProgState>> = Mutex::new(None);
static PENDING: Mutex<Option<PathBuf>> = Mutex::new(None);

fn prog_set(state: u8, total: u64, got: u64, speed: u64, error: String) {
    if let Ok(mut g) = PROG.lock() {
        *g = Some(ProgState {
            state,
            total,
            got,
            speed,
            last_t: Instant::now(),
            last_b: got,
            error,
        });
    }
}

fn prog_begin(total: u64) {
    prog_set(1, total, 0, 0, String::new());
}

fn prog_tick(got: u64, total: u64) {
    if let Ok(mut g) = PROG.lock() {
        if let Some(p) = g.as_mut() {
            p.got = got;
            if total > 0 {
                p.total = total;
            }
            let dt = p.last_t.elapsed();
            if dt.as_millis() >= 200 {
                let db = got.saturating_sub(p.last_b);
                p.speed = (db as f64 / dt.as_secs_f64()) as u64;
                p.last_t = Instant::now();
                p.last_b = got;
            }
        }
    }
}

pub fn progress() -> Progress {
    let g = match PROG.lock() {
        Ok(x) => x,
        Err(_) => return Progress { state: "idle".to_string(), total: 0, downloaded: 0, speed: 0, error: String::new() },
    };
    match g.as_ref() {
        Some(p) => {
            let state = match p.state {
                1 => "downloading",
                2 => "ready",
                3 => "error",
                _ => "idle",
            };
            Progress {
                state: state.to_string(),
                total: p.total,
                downloaded: p.got,
                speed: p.speed,
                error: p.error.clone(),
            }
        }
        None => Progress { state: "idle".to_string(), total: 0, downloaded: 0, speed: 0, error: String::new() },
    }
}

pub fn set_pending(p: PathBuf) {
    if let Ok(mut g) = PENDING.lock() {
        *g = Some(p);
    }
}

pub fn take_pending() -> Option<PathBuf> {
    PENDING.lock().ok().and_then(|mut g| g.take())
}

pub fn download(info: &UpdateInfo, p: &ProxyCfg) -> Result<PathBuf, String> {
    prog_begin(info.asset_size);
    match download_inner(info, p) {
        Ok(path) => {
            let total = std::fs::metadata(&path).map(|m| m.len()).unwrap_or(info.asset_size);
            let sp = progress().speed;
            prog_set(2, total, total, sp, String::new());
            set_pending(path.clone());
            Ok(path)
        }
        Err(e) => {
            prog_set(3, info.asset_size, 0, 0, e.clone());
            Err(e)
        }
    }
}

fn download_inner(info: &UpdateInfo, p: &ProxyCfg) -> Result<PathBuf, String> {
    if !info.available {
        return Err("当前没有可用更新".to_string());
    }
    let url = info.asset_url.clone().ok_or_else(|| "该版本没有提供 exe 安装包".to_string())?;
    if !url.starts_with("https://") {
        return Err("更新地址不安全".to_string());
    }
    let c = client(p, 300)?;
    let mut r = c
        .get(&url)
        .send()
        .map_err(|e| format!("下载更新失败：{e}"))?;
    if !r.status().is_success() {
        return Err(format!("下载更新失败：HTTP {}", r.status().as_u16()));
    }
    let expect = r.content_length().unwrap_or(info.asset_size);
    if expect > 0 && expect < 1_000_000 {
        return Err("更新包大小异常".to_string());
    }
    if expect > 0 {
        prog_tick(0, expect);
    }
    let path = std::env::temp_dir().join(format!("onlylink-update-{}.exe", std::process::id()));
    let _ = std::fs::remove_file(&path);
    let mut f = File::create(&path).map_err(|e| format!("写入更新包失败：{e}"))?;
    let mut buf = vec![0u8; 64 * 1024];
    let mut total = 0u64;
    loop {
        let n = match r.read(&mut buf) {
            Ok(0) => break,
            Ok(n) => n,
            Err(e) => {
                let _ = std::fs::remove_file(&path);
                return Err(format!("下载更新失败：{e}"));
            }
        };
        total += n as u64;
        if total > 200 * 1024 * 1024 {
            let _ = std::fs::remove_file(&path);
            return Err("更新包超过大小限制".to_string());
        }
        if let Err(e) = f.write_all(&buf[..n]) {
            let _ = std::fs::remove_file(&path);
            return Err(format!("写入更新包失败：{e}"));
        }
        prog_tick(total, expect);
    }
    let _ = f.flush();
    drop(f);
    if total < 1_000_000 {
        let _ = std::fs::remove_file(&path);
        return Err("更新包大小异常".to_string());
    }
    let mut head = [0u8; 2];
    let ok = File::open(&path)
        .and_then(|mut x| x.read_exact(&mut head))
        .is_ok()
        && &head == b"MZ";
    if !ok {
        let _ = std::fs::remove_file(&path);
        return Err("更新包不是有效的 Windows 程序".to_string());
    }
    Ok(path)
}

fn psq(s: &str) -> String {
    s.replace('\'', "''")
}

pub fn launch_installer(new_exe: &Path) -> Result<(), String> {
    let old = std::env::current_exe().map_err(|e| format!("无法定位当前程序：{e}"))?;
    let pid = std::process::id();
    let script = std::env::temp_dir().join(format!("onlylink-update-{pid}.ps1"));
    let log = std::env::temp_dir().join("onlylink-update.log");
    let new_s = psq(&new_exe.to_string_lossy());
    let old_s = psq(&old.to_string_lossy());
    let log_s = psq(&log.to_string_lossy());
    let body = format!(
        "$ErrorActionPreference = 'Stop'\n\
$targetPid = {pid}\n\
$new = '{new_s}'\n\
$old = '{old_s}'\n\
$log = '{log_s}'\n\
function WriteLog($m) {{ try {{ Add-Content -LiteralPath $log -Value ((Get-Date -Format 'yyyy-MM-dd HH:mm:ss') + ' ' + $m) }} catch {{}} }}\n\
try {{\n\
  while (Get-Process -Id $targetPid -ErrorAction SilentlyContinue) {{ Start-Sleep -Milliseconds 300 }}\n\
  $done = $false\n\
  for ($i = 0; $i -lt 60; $i++) {{\n\
    try {{\n\
      Copy-Item -LiteralPath $new -Destination $old -Force -ErrorAction Stop\n\
      $done = $true\n\
      break\n\
    }} catch {{\n\
      WriteLog ('copy failed: ' + $_.Exception.Message)\n\
      Start-Sleep -Milliseconds 500\n\
    }}\n\
  }}\n\
  if (-not $done) {{ WriteLog 'update failed'; Start-Process -FilePath $old -WorkingDirectory (Split-Path -LiteralPath $old); exit 1 }}\n\
  Start-Process -FilePath $old -WorkingDirectory (Split-Path -LiteralPath $old)\n\
  Remove-Item -LiteralPath $new -Force -ErrorAction SilentlyContinue\n\
  Remove-Item -LiteralPath $PSCommandPath -Force -ErrorAction SilentlyContinue\n\
}} catch {{\n\
  WriteLog ('fatal: ' + $_.Exception.Message)\n\
  try {{ Start-Process -FilePath $old -WorkingDirectory (Split-Path -LiteralPath $old) }} catch {{}}\n\
}}\n"
    );
    let mut data = String::from("\u{feff}");
    data.push_str(&body);
    std::fs::write(&script, data).map_err(|e| format!("创建更新脚本失败：{e}"))?;
    let mut cmd = std::process::Command::new("powershell.exe");
    cmd.args([
        "-NoProfile",
        "-NonInteractive",
        "-WindowStyle",
        "Hidden",
        "-ExecutionPolicy",
        "Bypass",
        "-File",
        &script.to_string_lossy(),
    ]);
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        cmd.creation_flags(0x08000000);
    }
    cmd.spawn()
        .map_err(|e| format!("启动更新程序失败：{e}"))?;
    Ok(())
}