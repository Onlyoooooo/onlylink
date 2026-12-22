use base64::{engine::general_purpose::STANDARD as B64, Engine};
use chrono::{Local, TimeZone};
use std::ffi::c_void;

pub fn now_ms() -> u128 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_millis())
        .unwrap_or(0)
}

pub fn b64e(data: &[u8]) -> String {
    B64.encode(data)
}

pub fn fmt_mtime(secs: i64) -> String {
    if secs <= 0 {
        return String::new();
    }
    Local
        .timestamp_opt(secs, 0)
        .single()
        .map(|t| t.format("%Y-%m-%d %H:%M").to_string())
        .unwrap_or_default()
}

pub fn fmt_perm(mode: u32) -> String {
    let mode = if mode == 0 { 0o100644 } else { mode };
    let kind = match mode & 0o170000 {
        0o040000 => 'd',
        0o120000 => 'l',
        0o020000 => 'c',
        0o060000 => 'b',
        0o010000 => 'p',
        0o140000 => 's',
        _ => '-',
    };
    let mut s = String::with_capacity(10);
    s.push(kind);
    for shift in [6u32, 3, 0] {
        let bits = (mode >> shift) & 7;
        s.push(if bits & 4 != 0 { 'r' } else { '-' });
        s.push(if bits & 2 != 0 { 'w' } else { '-' });
        s.push(if bits & 1 != 0 { 'x' } else { '-' });
    }
    s
}

 
extern "C" {
    fn sec_available() -> i32;
    fn sec_protect_text(plain: *const u8, out: *mut u8, cap: usize) -> i32;
    fn sec_unprotect_text(b64: *const u8, out: *mut u8, cap: usize) -> i32;
}

fn cstr_of(s: &str) -> Vec<u8> {
    let mut v = Vec::with_capacity(s.len() + 1);
    v.extend_from_slice(s.as_bytes());
    v.push(0);
    v
}

pub fn sec_ready() -> bool {
    unsafe { sec_available() != 0 }
}

pub fn dpapi_protect(text: &str) -> Option<String> {
    if !sec_ready() {
        return None;
    }
    let input = cstr_of(text);
    let mut out = vec![0u8; 16384];
    let ok = unsafe { sec_protect_text(input.as_ptr(), out.as_mut_ptr(), out.len()) };
    if ok == 0 {
        return None;
    }
    let end = out.iter().position(|&b| b == 0).unwrap_or(0);
    if end == 0 {
        return None;
    }
    Some(String::from_utf8_lossy(&out[..end]).to_string())
}

pub fn dpapi_unprotect(data: &str) -> Option<String> {
    if !sec_ready() {
        return None;
    }
    let input = cstr_of(data);
    let mut out = vec![0u8; 16384];
    let ok = unsafe { sec_unprotect_text(input.as_ptr(), out.as_mut_ptr(), out.len()) };
    if ok == 0 {
        return None;
    }
    let end = out.iter().position(|&b| b == 0).unwrap_or(0);
    Some(String::from_utf8_lossy(&out[..end]).to_string())
}

pub fn default_log_dir() -> String {
    let home = std::env::var("USERPROFILE").unwrap_or_default();
    if home.is_empty() {
        "C:\\Users\\Public\\Documents\\ONLYLINK\\serial-logs".to_string()
    } else {
        format!("{}\\Documents\\ONLYLINK\\serial-logs", home)
    }
}

#[link(name = "user32")]
extern "system" {
    fn OpenClipboard(hwnd: *mut c_void) -> i32;
    fn CloseClipboard() -> i32;
    fn GetClipboardData(format: u32) -> *mut c_void;
    fn IsClipboardFormatAvailable(format: u32) -> i32;
}

#[link(name = "kernel32")]
extern "system" {
    fn GlobalLock(h: *mut c_void) -> *mut c_void;
    fn GlobalUnlock(h: *mut c_void) -> i32;
}



pub fn clipboard_read() -> Option<String> {
    let mut opened = false;
    for _ in 0..6 {
        unsafe {
            if OpenClipboard(std::ptr::null_mut()) != 0 {
                opened = true;
                break;
            }
        }
        std::thread::sleep(std::time::Duration::from_millis(25));
    }
    if !opened {
        return None;
    }
    let text = unsafe {
        let mut result = None;
        if IsClipboardFormatAvailable(13) != 0 {
            let handle = GetClipboardData(13);
            if !handle.is_null() {
                let ptr = GlobalLock(handle) as *const u16;
                if !ptr.is_null() {
                    let mut len = 0usize;
                    while len < 8_000_000 && *ptr.add(len) != 0 {
                        len += 1;
                    }
                    let units = std::slice::from_raw_parts(ptr, len);
                    result = Some(String::from_utf16_lossy(units));
                    GlobalUnlock(handle);
                }
            }
        }
        CloseClipboard();
        result
    };
    text
}
