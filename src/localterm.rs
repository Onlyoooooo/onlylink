use axum::extract::ws::{Message, WebSocket};
use futures_util::{SinkExt, StreamExt};
use serde_json::{json, Value};
use std::ffi::{c_void, OsStr};
use std::fs::File;
use std::io::{Read, Write};
use std::os::windows::ffi::OsStrExt;
use std::os::windows::io::{FromRawHandle, RawHandle};
use std::ptr::{null, null_mut};
use std::sync::{Arc, Mutex};
use windows_sys::Win32::Foundation::{CloseHandle, HANDLE};
use windows_sys::Win32::System::Console::{
    ClosePseudoConsole, CreatePseudoConsole, ResizePseudoConsole, COORD, HPCON,
};
use windows_sys::Win32::System::Pipes::CreatePipe;
use windows_sys::Win32::System::Threading::{
    CreateProcessW, DeleteProcThreadAttributeList, InitializeProcThreadAttributeList,
    TerminateProcess, UpdateProcThreadAttribute, WaitForSingleObject, EXTENDED_STARTUPINFO_PRESENT,
    PROCESS_INFORMATION, PROC_THREAD_ATTRIBUTE_PSEUDOCONSOLE, STARTUPINFOEXW,
};

struct Pty {
    hpc: HPCON,
    proc_handle: usize,
    input: Arc<Mutex<File>>,
    output: File,
}

fn wide_null(s: &str) -> Vec<u16> {
    OsStr::new(s).encode_wide().chain(std::iter::once(0)).collect()
}

fn spawn_pty(cols: i16, rows: i16) -> Result<Pty, String> {
    unsafe {
        let mut pty_in: HANDLE = null_mut();
        let mut in_write: HANDLE = null_mut();
        let mut pty_out: HANDLE = null_mut();
        let mut out_read: HANDLE = null_mut();
        if CreatePipe(&mut pty_in, &mut in_write, null(), 0) == 0 {
            return Err("CreatePipe failed".into());
        }
        if CreatePipe(&mut out_read, &mut pty_out, null(), 0) == 0 {
            CloseHandle(pty_in);
            CloseHandle(in_write);
            return Err("CreatePipe failed".into());
        }
        let mut hpc: HPCON = 0;
        let size = COORD {
            X: cols.max(20),
            Y: rows.max(5),
        };
        let hr = CreatePseudoConsole(size, pty_in, pty_out, 0, &mut hpc);
        CloseHandle(pty_in);
        CloseHandle(pty_out);
        if hr < 0 {
            CloseHandle(in_write);
            CloseHandle(out_read);
            return Err(format!("CreatePseudoConsole failed: 0x{:08X}", hr));
        }

        let mut attr_size: usize = 0;
        InitializeProcThreadAttributeList(null_mut(), 1, 0, &mut attr_size);
        let mut attr_buf: Vec<usize> = vec![0; (attr_size + std::mem::size_of::<usize>() - 1) / std::mem::size_of::<usize>()];
        let attr_ptr = attr_buf.as_mut_ptr() as *mut c_void;
        if InitializeProcThreadAttributeList(attr_ptr, 1, 0, &mut attr_size) == 0 {
            ClosePseudoConsole(hpc);
            CloseHandle(in_write);
            CloseHandle(out_read);
            return Err("InitializeProcThreadAttributeList failed".into());
        }
        let ok_attr = UpdateProcThreadAttribute(
            attr_ptr,
            0,
            PROC_THREAD_ATTRIBUTE_PSEUDOCONSOLE as usize,
            hpc as *const c_void,
            std::mem::size_of::<HPCON>(),
            null_mut(),
            null(),
        );
        if ok_attr == 0 {
            DeleteProcThreadAttributeList(attr_ptr);
            ClosePseudoConsole(hpc);
            CloseHandle(in_write);
            CloseHandle(out_read);
            return Err("UpdateProcThreadAttribute failed".into());
        }

        let mut si: STARTUPINFOEXW = std::mem::zeroed();
        si.StartupInfo.cb = std::mem::size_of::<STARTUPINFOEXW>() as u32;
        si.lpAttributeList = attr_ptr;
        let mut cmd: Vec<u16> = wide_null("powershell.exe -NoLogo");
        let cwd: Vec<u16> = std::env::var("USERPROFILE")
            .ok()
            .map(|p| wide_null(&p))
            .unwrap_or_else(|| wide_null(""));
        let cwd_ptr = if cwd.len() > 1 { cwd.as_ptr() } else { null() };
        let mut pi: PROCESS_INFORMATION = std::mem::zeroed();
        let ok = CreateProcessW(
            null(),
            cmd.as_mut_ptr(),
            null(),
            null(),
            0,
            EXTENDED_STARTUPINFO_PRESENT,
            null(),
            cwd_ptr,
            &si.StartupInfo,
            &mut pi,
        );
        DeleteProcThreadAttributeList(attr_ptr);
        drop(attr_buf);
        if ok == 0 {
            ClosePseudoConsole(hpc);
            CloseHandle(in_write);
            CloseHandle(out_read);
            return Err("CreateProcessW failed".into());
        }
        CloseHandle(pi.hThread);
        crate::adb::job_assign_handle(pi.hProcess);
        let input = File::from_raw_handle(in_write as RawHandle);
        let output = File::from_raw_handle(out_read as RawHandle);
        Ok(Pty {
            hpc,
            proc_handle: pi.hProcess as usize,
            input: Arc::new(Mutex::new(input)),
            output,
        })
    }
}

pub async fn local_shell_ws(socket: WebSocket, cols: i16, rows: i16) {
    let (mut sink, mut stream) = socket.split();
    let (out_tx, mut out_rx) = tokio::sync::mpsc::unbounded_channel::<String>();
    let writer = tokio::spawn(async move {
        while let Some(t) = out_rx.recv().await {
            if sink.send(Message::Text(t.into())).await.is_err() {
                break;
            }
        }
    });
    let pty = match spawn_pty(cols, rows) {
        Ok(p) => p,
        Err(e) => {
            let _ = out_tx.send(json!({"t":"out", "d": format!("\r\n无法启动本地终端：{}\r\n", e)}).to_string());
            let _ = out_tx.send(json!({"t":"exit"}).to_string());
            drop(out_tx);
            let _ = writer.await;
            return;
        }
    };
    let input = pty.input.clone();
    let hpc = pty.hpc;
    let proc_handle = pty.proc_handle;
    let tx1 = out_tx.clone();
    let mut output = pty.output;
    std::thread::spawn(move || {
        let mut buf = [0u8; 8192];
        loop {
            match output.read(&mut buf) {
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
        let _ = tx1.send(json!({"t":"exit"}).to_string());
    });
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
                if let Ok(mut si) = input.lock() {
                    let _ = si.write_all(d.as_bytes());
                    let _ = si.flush();
                }
            }
            "resize" => {
                let c = v["cols"].as_i64().unwrap_or(cols as i64) as i16;
                let r = v["rows"].as_i64().unwrap_or(rows as i64) as i16;
                unsafe {
                    let _ = ResizePseudoConsole(hpc, COORD { X: c.max(20), Y: r.max(5) });
                }
            }
            "close" => break,
            _ => {}
        }
    }
    unsafe {
        if proc_handle != 0 {
            TerminateProcess(proc_handle as HANDLE, 1);
            WaitForSingleObject(proc_handle as HANDLE, 500);
            CloseHandle(proc_handle as HANDLE);
        }
        if hpc != 0 {
            ClosePseudoConsole(hpc);
        }
    }
    let _ = out_tx.send(json!({"t":"exit"}).to_string());
    drop(out_tx);
    let mut writer = writer;
    if tokio::time::timeout(std::time::Duration::from_millis(500), &mut writer).await.is_err() {
        writer.abort();
    }
}