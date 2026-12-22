
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
#![recursion_limit = "256"]

mod adb;
mod api;
mod apkicon;
mod serial;
mod server;
mod ssh;
mod update;
mod util;
mod win;

use std::sync::Arc;
use std::time::Duration;

fn log(msg: &str) {
    if let Ok(dir) = std::env::var("LOCALAPPDATA") {
        let path = format!("{}\\ONLYLINK", dir);
        let _ = std::fs::create_dir_all(&path);
        if let Ok(mut f) = std::fs::OpenOptions::new()
            .create(true)
            .append(true)
            .open(format!("{}\\ONLYLINK.log", path))
        {
            use std::io::Write;
            let _ = writeln!(f, "[{}] {}", chrono::Local::now().format("%H:%M:%S"), msg);
        }
    }
}

fn migrate_data_dirs() {
    if let Ok(base) = std::env::var("LOCALAPPDATA") {
        let old = std::path::Path::new(&base).join("SshLink");
        let new = std::path::Path::new(&base).join("ONLYLINK");
        if old.is_dir() && !new.exists() {
            let _ = std::fs::rename(&old, &new);
        }
    }
    if let Ok(home) = std::env::var("USERPROFILE") {
        let docs = std::path::Path::new(&home).join("Documents");
        let old = docs.join("SSHLink");
        let new = docs.join("ONLYLINK");
        if old.is_dir() && !new.exists() {
            let _ = std::fs::rename(&old, &new);
        }
    }
}

fn wide(s: &str) -> Vec<u16> {
    s.encode_utf16().chain(std::iter::once(0)).collect()
}

fn single_instance_check() -> bool {
    if std::env::var("ONLYLINK_ALLOW_MULTI").ok().as_deref() == Some("1") {
        return true;
    }
    let name = wide("Local\\ONLYLINK_V6_SINGLE_INSTANCE");
    let h = unsafe {
        windows_sys::Win32::System::Threading::CreateMutexW(std::ptr::null(), 0, name.as_ptr())
    };
    let exists = unsafe { windows_sys::Win32::Foundation::GetLastError() } == 183;
    if exists {
        if !h.is_null() {
            unsafe { windows_sys::Win32::Foundation::CloseHandle(h); }
        }
        return false;
    }
    if !h.is_null() {
        std::mem::forget(h);
    }
    true
}

fn notify_already_running() {
    use windows_sys::Win32::UI::WindowsAndMessaging::*;
    let title = wide("ONLYLINK V6.0");
    unsafe {
        let h = FindWindowW(std::ptr::null(), title.as_ptr());
        if !h.is_null() {
            if IsIconic(h) != 0 {
                ShowWindow(h, SW_RESTORE);
            } else {
                ShowWindow(h, SW_SHOW);
            }
            let _ = SetForegroundWindow(h);
        }
    }
    let cap = wide("ONLYLINK");
    let text = wide("已经打开一个会话窗口，请勿重复启动。");
    unsafe {
        MessageBoxW(
            std::ptr::null_mut(),
            text.as_ptr(),
            cap.as_ptr(),
            MB_OK | MB_ICONINFORMATION | MB_TOPMOST | MB_SETFOREGROUND,
        );
    }
}

fn main() {
    win::boot_start();
    migrate_data_dirs();
    let args: Vec<String> = std::env::args().collect();
    let mut port: u16 = 7979;
    let mut server_only = false;
    let mut i = 1;
    while i < args.len() {
        match args[i].as_str() {
            "--port" if i + 1 < args.len() => {
                port = args[i + 1].parse().unwrap_or(7979);
                i += 2;
            }
            "--server-only" => {
                server_only = true;
                i += 1;
            }
            _ => i += 1,
        }
    }

    if !server_only {
        if !single_instance_check() {
            notify_already_running();
            return;
        }
    }

    let ctl = Arc::new(win::WindowCtl::new());
    let (tx, rx) = tokio::sync::oneshot::channel::<u16>();
    let ctl2 = ctl.clone();
    std::thread::spawn(move || {
        let rt = tokio::runtime::Builder::new_multi_thread()
            .enable_all()
            .build()
            .expect("无法创建 Tokio 运行时");
        rt.block_on(async move {
            server::serve(port, ctl2, tx).await;
        });
    });
    let actual_port = rx.blocking_recv().unwrap_or(port);
    log(&format!("HTTP/WebSocket 服务已启动：127.0.0.1:{}", actual_port));
    if server_only {
        println!("listening on 127.0.0.1:{}", actual_port);
        loop {
            std::thread::sleep(Duration::from_secs(1));
        }
    }
    win::run(actual_port, ctl);
}
