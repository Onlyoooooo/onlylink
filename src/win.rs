use std::path::PathBuf;
use std::collections::HashMap;
use std::sync::atomic::{AtomicBool, AtomicIsize, AtomicU32, Ordering};
use std::sync::{Mutex, OnceLock};
use std::time::Duration;
use tao::dpi::LogicalSize;
use tao::event::{ElementState, Event, WindowEvent};
use tao::event_loop::{ControlFlow, EventLoopBuilder};
use tao::platform::windows::WindowExtWindows;
use tao::platform::windows::EventLoopBuilderExtWindows;
use tao::platform::run_return::EventLoopExtRunReturn;
use tao::window::{Icon, WindowBuilder};
use wry::{WebContext, WebViewBuilder};
#[cfg(windows)]
use wry::WebViewBuilderExtWindows;
use windows_sys::Win32::Foundation::{GetLastError, HWND, LPARAM, LRESULT, POINT, RECT, SIZE, WPARAM};
use windows_sys::Win32::Graphics::Dwm::{DwmGetWindowAttribute, DwmSetWindowAttribute, DWMWA_WINDOW_CORNER_PREFERENCE};
use windows_sys::Win32::Graphics::Gdi::{
    BeginPaint, CreateCompatibleDC, CreateDIBSection, CreateFontW, CreatePen, CreateSolidBrush, DeleteDC, DeleteObject,
    DrawTextW, Ellipse, EndPaint, FillRect, Arc, GetDC, GetDeviceCaps, GetStockObject, InvalidateRect, ReleaseDC, SelectObject, SetBkMode,
    SetTextColor, AC_SRC_ALPHA, AC_SRC_OVER, BI_RGB, BITMAPINFO, BITMAPINFOHEADER, BLENDFUNCTION,
    CLEARTYPE_QUALITY, CLIP_DEFAULT_PRECIS, DEFAULT_CHARSET, DIB_RGB_COLORS, DT_CENTER, DT_SINGLELINE,
    DT_VCENTER, LOGPIXELSX, OUT_DEFAULT_PRECIS, TRANSPARENT, HDC, PAINTSTRUCT, ScreenToClient, NULL_BRUSH, PS_SOLID,
    GetMonitorInfoW, MonitorFromWindow, MONITORINFO, MONITOR_DEFAULTTONEAREST,
};
use windows_sys::Win32::System::LibraryLoader::GetModuleHandleW;
use windows_sys::Win32::UI::Shell::{
    Shell_NotifyIconW, NIF_ICON, NIF_MESSAGE, NIF_TIP, NIM_ADD, NOTIFYICONDATAW,
};
use windows_sys::Win32::UI::HiDpi::GetDpiForWindow;
use windows_sys::Win32::UI::WindowsAndMessaging::{
    AppendMenuW, CallWindowProcW, CreatePopupMenu, CreateWindowExW, DefWindowProcW, DestroyMenu,
    DispatchMessageW, DrawIconEx, GetClientRect, GetCursorPos, GetMessageW, GetSystemMetrics, GetWindow, IsWindowVisible,
    GetWindowRect, HWND_MESSAGE, IsIconic, IsZoomed, LoadIconW, LoadImageW, PostMessageW, IsWindow, GetParent,
    RegisterClassW, SetForegroundWindow, SetWindowLongPtrW, SetWindowPos, ShowWindow, DestroyWindow, SetTimer,
    PostQuitMessage, LoadCursorW, CS_HREDRAW, CS_VREDRAW, IDC_ARROW, MSG, WS_OVERLAPPEDWINDOW, WS_VISIBLE,
    SystemParametersInfoW, TrackPopupMenu, TranslateMessage, UpdateLayeredWindow, WNDCLASSW, DI_NORMAL, GWLP_WNDPROC,
    GetWindowLongPtrW, FindWindowW, GWL_EXSTYLE, WS_EX_LAYERED, WS_EX_NOACTIVATE, WS_EX_TOOLWINDOW, ULW_ALPHA,
    HICON, IMAGE_ICON, LR_DEFAULTCOLOR, MF_STRING, SW_HIDE, SW_MAXIMIZE, SW_MINIMIZE,
    SW_RESTORE, SW_SHOW, TPM_RETURNCMD, TPM_RIGHTBUTTON, WM_APP, WM_CLOSE, WM_TIMER, WM_DESTROY,
    WM_ERASEBKGND, WM_LBUTTONDBLCLK, WM_LBUTTONUP, WM_NULL, WM_PAINT, WM_RBUTTONUP, SPI_GETWORKAREA,
};

pub struct WindowCtl {
    pub hwnd: AtomicIsize,
}

static MAIN_HWND: AtomicIsize = AtomicIsize::new(0);

pub fn main_hwnd() -> isize {
    MAIN_HWND.load(Ordering::SeqCst)
}

pub fn focus_main() {
    let v = MAIN_HWND.load(Ordering::SeqCst);
    if v == 0 {
        return;
    }
    unsafe {
        let h = v as HWND;
        if IsIconic(h) != 0 {
            ShowWindow(h, SW_RESTORE);
        } else {
            ShowWindow(h, SW_SHOW);
        }
        let _ = SetForegroundWindow(h);
    }
}

const SWP_NOSIZE: u32 = 0x0001;
const SWP_NOMOVE: u32 = 0x0002;
const SWP_NOZORDER: u32 = 0x0004;
const SWP_NOACTIVATE: u32 = 0x0010;
const SWP_FRAMECHANGED: u32 = 0x0020;
const VK_LBUTTON: i32 = 0x01;
const GW_HWNDPREV: u32 = 3;
const SW_SHOWNOACTIVATE: i32 = 4;
const GWLP_HWNDPARENT: i32 = -8;
const WS_EX_TOPMOST: isize = 0x00000008;

struct Rect {
    x: i32,
    y: i32,
    w: i32,
    h: i32,
}

fn get_rect(h: HWND) -> Option<Rect> {
    unsafe {
        let mut r = RECT {
            left: 0,
            top: 0,
            right: 0,
            bottom: 0,
        };
        if GetWindowRect(h, &mut r) == 0 {
            return None;
        }
        Some(Rect {
            x: r.left,
            y: r.top,
            w: r.right - r.left,
            h: r.bottom - r.top,
        })
    }
}

fn cursor() -> (i32, i32) {
    unsafe {
        let mut p = POINT { x: 0, y: 0 };
        let _ = GetCursorPos(&mut p);
        (p.x, p.y)
    }
}

fn left_down() -> bool {
    unsafe { GetAsyncKeyState(VK_LBUTTON) < 0 }
}


fn start_drag(hwnd: isize) {
    std::thread::spawn(move || unsafe {
        let h = hwnd as HWND;
        let zoomed = IsZoomed(h) != 0;
        let Some(mut r0) = get_rect(h) else { return };
        let (cx, cy) = cursor();
        let mut started = !zoomed;
        let mut last = (r0.x, r0.y);
        let mut moves = 0u32;
        while left_down() {
            let (px, py) = cursor();
            if !started {
                if (px - cx).abs() <= 6 && (py - cy).abs() <= 6 {
                    std::thread::sleep(Duration::from_millis(6));
                    continue;
                }
                ShowWindow(h, SW_RESTORE);
                if let Some(r) = get_rect(h) {
                    r0 = r;
                }
                last = (r0.x, r0.y);
                started = true;
            }
            let nx = r0.x + (px - cx);
            let ny = r0.y + (py - cy);
            if (nx, ny) != last {
                SetWindowPos(h, std::ptr::null_mut(), nx, ny, 0, 0, SWP_NOSIZE | SWP_NOZORDER | SWP_NOACTIVATE);
                last = (nx, ny);
                moves += 1;
            }
            std::thread::sleep(Duration::from_millis(6));
        }
        crate::log(&format!(
            "drag: from ({cx},{cy}) rect ({},{}) moves={moves}",
            r0.x, r0.y
        ));
    });
}


const MIN_LOGICAL_W: f64 = 1440.0;
const MIN_LOGICAL_H: f64 = 780.0;

fn min_window_size(h: HWND) -> (i32, i32) {
    unsafe {
        let dpi = GetDpiForWindow(h).max(96) as f64;
        let scale = dpi / 96.0;
        let mut w = (MIN_LOGICAL_W * scale).round() as i32;
        let mut hh = (MIN_LOGICAL_H * scale).round() as i32;
        let mon = MonitorFromWindow(h, MONITOR_DEFAULTTONEAREST);
        let mut mi: MONITORINFO = std::mem::zeroed();
        mi.cbSize = std::mem::size_of::<MONITORINFO>() as u32;
        if GetMonitorInfoW(mon, &mut mi) != 0 {
            let aw = (mi.rcWork.right - mi.rcWork.left).max(640);
            let ah = (mi.rcWork.bottom - mi.rcWork.top).max(420);
            w = w.min(aw);
            hh = hh.min(ah);
        }
        (w.max(640), hh.max(420))
    }
}

fn start_resize(hwnd: isize, edge: &'static str, min_w: i32, min_h: i32) {
    std::thread::spawn(move || unsafe {
        let h = hwnd as HWND;
        if IsZoomed(h) != 0 {
            return;
        }
        let Some(r0) = get_rect(h) else { return };
        let (cx, cy) = cursor();
        let min_w = min_w;
        let min_h = min_h;
        while left_down() {
            let (px, py) = cursor();
            let dx = px - cx;
            let dy = py - cy;
            let mut x = r0.x;
            let mut y = r0.y;
            let mut w = r0.w;
            let mut hh = r0.h;
            if edge.contains("left") {
                w = (r0.w - dx).max(min_w);
                x = r0.x + (r0.w - w);
            }
            if edge.contains("right") {
                w = (r0.w + dx).max(min_w);
            }
            if edge.contains("top") {
                hh = (r0.h - dy).max(min_h);
                y = r0.y + (r0.h - hh);
            }
            if edge.contains("bottom") {
                hh = (r0.h + dy).max(min_h);
            }
            SetWindowPos(h, std::ptr::null_mut(), x, y, w, hh, SWP_NOZORDER | SWP_NOACTIVATE);
            std::thread::sleep(Duration::from_millis(6));
        }
    });
}

fn fs_saved() -> &'static Mutex<Option<(i32, i32, i32, i32, bool)>> {
    static SAVED: OnceLock<Mutex<Option<(i32, i32, i32, i32, bool)>>> = OnceLock::new();
    SAVED.get_or_init(|| Mutex::new(None))
}

unsafe fn enter_fullscreen(hwnd: isize) {
    let h = hwnd as HWND;
    let mut r: RECT = std::mem::zeroed();
    if GetWindowRect(h, &mut r) == 0 {
        return;
    }
    let zoomed = IsZoomed(h) != 0;
    {
        let mut g = fs_saved().lock().unwrap();
        if g.is_some() {
            return;
        }
        *g = Some((r.left, r.top, r.right - r.left, r.bottom - r.top, zoomed));
    }
    if zoomed {
        ShowWindow(h, SW_RESTORE);
    }
    let mon = MonitorFromWindow(h, MONITOR_DEFAULTTONEAREST);
    let mut mi: MONITORINFO = std::mem::zeroed();
    mi.cbSize = std::mem::size_of::<MONITORINFO>() as u32;
    if GetMonitorInfoW(mon, &mut mi) != 0 {
        let rc = mi.rcMonitor;
        SetWindowPos(
            h,
            std::ptr::null_mut(),
            rc.left,
            rc.top,
            rc.right - rc.left,
            rc.bottom - rc.top,
            SWP_NOZORDER | SWP_NOACTIVATE | SWP_FRAMECHANGED,
        );
    } else {
        let sw = GetSystemMetrics(0);
        let sh = GetSystemMetrics(1);
        SetWindowPos(
            h,
            std::ptr::null_mut(),
            0,
            0,
            sw,
            sh,
            SWP_NOZORDER | SWP_NOACTIVATE | SWP_FRAMECHANGED,
        );
    }
    SetForegroundWindow(h);
}

unsafe fn exit_fullscreen(hwnd: isize) {
    let saved = fs_saved().lock().unwrap().take();
    if let Some((x, y, w, hh, zoomed)) = saved {
        let h = hwnd as HWND;
        SetWindowPos(
            h,
            std::ptr::null_mut(),
            x,
            y,
            w,
            hh,
            SWP_NOZORDER | SWP_NOACTIVATE | SWP_FRAMECHANGED,
        );
        ShowWindow(h, if zoomed { SW_MAXIMIZE } else { SW_SHOW });
    }
}

impl WindowCtl {
    pub fn new() -> Self {
        Self {
            hwnd: AtomicIsize::new(0),
        }
    }

    pub fn action(&self, hwnd: isize, action: &str) -> bool {
        if hwnd == 0 {
            return false;
        }
        let h = hwnd as HWND;
        unsafe {
            match action {
                "min" => {
                    ShowWindow(h, SW_MINIMIZE);
                    true
                }
                "max" => {
                    if IsZoomed(h) != 0 {
                        ShowWindow(h, SW_RESTORE);
                    } else {
                        ShowWindow(h, SW_MAXIMIZE);
                    }
                    true
                }
                "close" => {
                    PostMessageW(h, WM_CLOSE, 0, 0);
                    true
                }
                "tray" => {
                    ensure_tray(hwnd);
                    ShowWindow(h, SW_HIDE);
                    true
                }
                "force-close" => {
                    crate::adb::shutdown_cleanup();
                    std::process::exit(0);
                }
                "fullscreen-on" => {
                    enter_fullscreen(hwnd);
                    true
                }
                "fullscreen-off" => {
                    exit_fullscreen(hwnd);
                    true
                }
                "drag" => {
                    start_drag(hwnd);
                    true
                }
                a if a.starts_with("ready/") => {
                    let js = a[6..].parse::<u128>().unwrap_or(0);
                    SPLASH_DONE.store(true, Ordering::SeqCst);
                    crate::log(&format!(
                        "boot: page ready +{}ms (js first paint {}ms)",
                        boot_ms(),
                        js
                    ));
                    true
                }
                a if a.starts_with("resize/") => {
                    
                    let edge = match &a[7..] {
                        "l" | "left" => "left",
                        "r" | "right" => "right",
                        "t" | "top" => "top",
                        "b" | "bottom" => "bottom",
                        "tl" | "topleft" => "topleft",
                        "tr" | "topright" => "topright",
                        "bl" | "bottomleft" => "bottomleft",
                        "br" | "bottomright" => "bottomright",
                        _ => return false,
                    };
                    let (mw, mh) = min_window_size(h);
                    start_resize(hwnd, edge, mw, mh);
                    true
                }
                "theme" | "ime-en" | "ime-zh" | "ime-restore" | "reset-webview" => true,
                _ => false,
            }
        }
    }
}

#[link(name = "user32")]
extern "system" {
    fn GetAsyncKeyState(vkey: i32) -> i16;
    fn SetWindowCompositionAttribute(hwnd: HWND, data: *mut AccentData) -> i32;
}

#[repr(C)]
struct AccentPolicy {
    accent_state: i32,
    accent_flags: i32,
    gradient_color: u32,
    animation_id: i32,
}

#[repr(C)]
struct AccentData {
    attribute: i32,
    data: *mut AccentPolicy,
    size: u32,
}

fn apply_acrylic(hwnd: isize, dark: bool) {
    if hwnd == 0 {
        return;
    }
    unsafe {
        let mut policy = AccentPolicy {
            accent_state: 4, 
            accent_flags: 2,
            gradient_color: if dark { 0xCC1B1B22 } else { 0xDDF4F4F7 },
            animation_id: 0,
        };
        let mut data = AccentData {
            attribute: 19, 
            data: &mut policy,
            size: std::mem::size_of::<AccentPolicy>() as u32,
        };
        let _ = SetWindowCompositionAttribute(hwnd as HWND, &mut data);
        let corner: i32 = 2; 
        let _ = DwmSetWindowAttribute(
            hwnd as HWND,
            DWMWA_WINDOW_CORNER_PREFERENCE as u32,
            &corner as *const i32 as *const _,
            std::mem::size_of::<i32>() as u32,
        );
    }
}

static TRAY_HWND: AtomicIsize = AtomicIsize::new(0);
static TRAY_STARTED: AtomicBool = AtomicBool::new(false);
static BOOT_T0: std::sync::OnceLock<std::time::Instant> = std::sync::OnceLock::new();

pub fn boot_start() {
    let _ = BOOT_T0.set(std::time::Instant::now());
}

fn boot_ms() -> u128 {
    BOOT_T0.get().map(|t| t.elapsed().as_millis()).unwrap_or(0)
}

static OLD_WNDPROC: AtomicIsize = AtomicIsize::new(0);
static SPLASH_DONE: AtomicBool = AtomicBool::new(false);

unsafe fn paint_splash(hwnd: HWND, hdc: HDC) {
    let mut rc: RECT = std::mem::zeroed();
    if GetClientRect(hwnd, &mut rc) == 0 {
        return;
    }
    let bg = CreateSolidBrush(0x00251F1B);
    FillRect(hdc, &rc, bg);
    let _ = DeleteObject(bg);
    let w = rc.right - rc.left;
    let h = rc.bottom - rc.top;
    let hinst = GetModuleHandleW(std::ptr::null());
    let icon = LoadImageW(hinst, 1 as *const u16, IMAGE_ICON, 64, 64, LR_DEFAULTCOLOR);
    if !icon.is_null() {
        DrawIconEx(
            hdc,
            w / 2 - 32,
            h / 2 - 82,
            icon as HICON,
            64,
            64,
            0,
            std::ptr::null_mut(),
            DI_NORMAL,
        );
    }
    SetBkMode(hdc, TRANSPARENT as i32);
    SetTextColor(hdc, 0x00ECE8E6);
    let face: Vec<u16> = "Segoe UI\0".encode_utf16().collect();
    let font = CreateFontW(
        -30,
        0,
        0,
        0,
        600,
        0,
        0,
        0,
        DEFAULT_CHARSET as u32,
        OUT_DEFAULT_PRECIS as u32,
        CLIP_DEFAULT_PRECIS as u32,
        CLEARTYPE_QUALITY as u32,
        0,
        face.as_ptr(),
    );
    let old = if font.is_null() { std::ptr::null_mut() } else { SelectObject(hdc, font) };
    let text: Vec<u16> = "ONLYLINK".encode_utf16().collect();
    let mut tr = RECT {
        left: 0,
        top: h / 2 + 2,
        right: w,
        bottom: h / 2 + 58,
    };
    DrawTextW(hdc, text.as_ptr(), text.len() as i32, &mut tr, DT_CENTER | DT_SINGLELINE | DT_VCENTER);
    if !font.is_null() {
        SelectObject(hdc, old);
        let _ = DeleteObject(font);
    }
    SetTextColor(hdc, 0x00A8A09A);
    let face_cn: Vec<u16> = "Microsoft YaHei UI\0".encode_utf16().collect();
    let font_cn = CreateFontW(
        -15,
        0,
        0,
        0,
        400,
        0,
        0,
        0,
        DEFAULT_CHARSET as u32,
        OUT_DEFAULT_PRECIS as u32,
        CLIP_DEFAULT_PRECIS as u32,
        CLEARTYPE_QUALITY as u32,
        0,
        face_cn.as_ptr(),
    );
    let old_cn = if font_cn.is_null() { std::ptr::null_mut() } else { SelectObject(hdc, font_cn) };
    let sub: Vec<u16> = "启动中…".encode_utf16().collect();
    let mut sr = RECT {
        left: 0,
        top: h / 2 + 60,
        right: w,
        bottom: h / 2 + 92,
    };
    DrawTextW(hdc, sub.as_ptr(), sub.len() as i32, &mut sr, DT_CENTER | DT_SINGLELINE | DT_VCENTER);
    if !font_cn.is_null() {
        SelectObject(hdc, old_cn);
        let _ = DeleteObject(font_cn);
    }
}

unsafe extern "system" fn splash_proc(hwnd: HWND, msg: u32, wp: WPARAM, lp: LPARAM) -> LRESULT {
    if !SPLASH_DONE.load(Ordering::SeqCst) {
        if msg == WM_ERASEBKGND {
            return 1;
        }
        if msg == WM_PAINT {
            let mut ps: PAINTSTRUCT = std::mem::zeroed();
            let hdc = BeginPaint(hwnd, &mut ps);
            paint_splash(hwnd, hdc);
            let _ = EndPaint(hwnd, &ps);
            return 0;
        }
    }
    let old = OLD_WNDPROC.load(Ordering::SeqCst);
    if old == 0 {
        return DefWindowProcW(hwnd, msg, wp, lp);
    }
    let prev: unsafe extern "system" fn(HWND, u32, WPARAM, LPARAM) -> LRESULT = std::mem::transmute(old);
    CallWindowProcW(Some(prev), hwnd, msg, wp, lp)
}

unsafe fn install_splash(hwnd: isize) {
    let old = SetWindowLongPtrW(hwnd as HWND, GWLP_WNDPROC, splash_proc as *const () as usize as isize);
    if old != 0 {
        OLD_WNDPROC.store(old, Ordering::SeqCst);
    }
    InvalidateRect(hwnd as HWND, std::ptr::null(), 1);
}
const WM_TRAY: u32 = WM_APP + 1;
const TRAY_MENU_SHOW: usize = 1;
const TRAY_MENU_EXIT: usize = 2;

unsafe fn ctl_show_main_keep_state() {
    let h = TRAY_HWND.load(Ordering::SeqCst) as HWND;
    if h.is_null() {
        return;
    }
    if IsIconic(h) != 0 {
        ShowWindow(h, SW_RESTORE);
    } else if IsWindowVisible(h) == 0 {
        ShowWindow(h, SW_SHOW);
    }
    let _ = SetForegroundWindow(h);
}

unsafe fn ctl_restore_main() {
    let h = TRAY_HWND.load(Ordering::SeqCst) as HWND;
    if h.is_null() {
        return;
    }
    ShowWindow(h, SW_SHOW);
    ShowWindow(h, SW_RESTORE);
    let _ = SetForegroundWindow(h);
}

unsafe fn ctl_tray_menu(owner: HWND) {
    let h = TRAY_HWND.load(Ordering::SeqCst) as HWND;
    if h.is_null() {
        return;
    }
    let menu = CreatePopupMenu();
    if menu.is_null() {
        return;
    }
    let show: Vec<u16> = "显示主界面\0".encode_utf16().collect();
    let exit: Vec<u16> = "退出 ONLYLINK\0".encode_utf16().collect();
    AppendMenuW(menu, MF_STRING, TRAY_MENU_SHOW, show.as_ptr());
    AppendMenuW(menu, MF_STRING, TRAY_MENU_EXIT, exit.as_ptr());
    let mut p = POINT { x: 0, y: 0 };
    let _ = GetCursorPos(&mut p);
    let _ = SetForegroundWindow(owner);
    let cmd = TrackPopupMenu(
        menu,
        TPM_RIGHTBUTTON | TPM_RETURNCMD,
        p.x,
        p.y,
        0,
        owner,
        std::ptr::null(),
    );
    let _ = DestroyMenu(menu);
    PostMessageW(owner, WM_NULL, 0, 0);
    let cmd = cmd as usize;
    if cmd == TRAY_MENU_SHOW {
        ctl_restore_main();
    } else if cmd == TRAY_MENU_EXIT {
        ctl_show_main_keep_state();
        PostMessageW(h, WM_CLOSE, 0, 0);
    }
}

unsafe extern "system" fn tray_proc(hwnd: HWND, msg: u32, wp: WPARAM, lp: LPARAM) -> LRESULT {
    if msg == WM_TRAY {
        match lp as u32 {
            WM_LBUTTONUP | WM_LBUTTONDBLCLK => ctl_restore_main(),
            WM_RBUTTONUP => ctl_tray_menu(hwnd),
            _ => {}
        }
        return 0;
    }
    DefWindowProcW(hwnd, msg, wp, lp)
}

fn ensure_tray(hwnd: isize) {
    TRAY_HWND.store(hwnd, Ordering::SeqCst);
    if TRAY_STARTED.swap(true, Ordering::SeqCst) {
        return;
    }
    std::thread::spawn(move || unsafe {
        let hinst = GetModuleHandleW(std::ptr::null());
        let class_name: Vec<u16> = "ONLYLINK_TRAY\0".encode_utf16().collect();
        let icon = LoadIconW(hinst, 1 as *const u16);
        let wc = WNDCLASSW {
            style: 0,
            lpfnWndProc: Some(tray_proc),
            cbClsExtra: 0,
            cbWndExtra: 0,
            hInstance: hinst,
            hIcon: icon,
            hCursor: std::ptr::null_mut(),
            hbrBackground: std::ptr::null_mut(),
            lpszMenuName: std::ptr::null(),
            lpszClassName: class_name.as_ptr(),
        };
        RegisterClassW(&wc);
        let owner = CreateWindowExW(
            0,
            class_name.as_ptr(),
            class_name.as_ptr(),
            0,
            0,
            0,
            0,
            0,
            HWND_MESSAGE,
            std::ptr::null_mut(),
            hinst,
            std::ptr::null(),
        );
        if owner.is_null() {
            return;
        }
        let mut nid: NOTIFYICONDATAW = std::mem::zeroed();
        nid.cbSize = std::mem::size_of::<NOTIFYICONDATAW>() as u32;
        nid.hWnd = owner;
        nid.uID = 1;
        nid.uFlags = NIF_ICON | NIF_MESSAGE | NIF_TIP;
        nid.uCallbackMessage = WM_TRAY;
        nid.hIcon = icon;
        for (i, c) in "ONLYLINK".encode_utf16().enumerate() {
            nid.szTip[i] = c;
        }
        if Shell_NotifyIconW(NIM_ADD, &nid) == 0 {
            crate::log("tray: Shell_NotifyIconW(NIM_ADD) failed");
            return;
        }
        crate::log("tray: icon added");
        let mut msg: windows_sys::Win32::UI::WindowsAndMessaging::MSG = std::mem::zeroed();
        while GetMessageW(&mut msg, std::ptr::null_mut(), 0, 0) > 0 {
            TranslateMessage(&msg);
            DispatchMessageW(&msg);
        }
    });
}

pub fn run(port: u16, ctl: std::sync::Arc<WindowCtl>) {
    let _ = APP_PORT.set(port);
    let event_loop = EventLoopBuilder::new().build();
    
    let icon = Icon::from_rgba(
        include_bytes!("../assets/app-icon-64.rgba").to_vec(),
        64,
        64,
    )
    .ok();
    let window = WindowBuilder::new()
        .with_title("ONLYLINK V6.0")
        .with_window_icon(icon)
        .with_decorations(false)
        .with_visible(false)
        .with_transparent(true)
        .with_inner_size(LogicalSize::new(1485.0, 1002.0))
        .with_min_inner_size(LogicalSize::new(MIN_LOGICAL_W, MIN_LOGICAL_H))
        .with_resizable(true)
        .build(&event_loop)
        .expect("无法创建主窗口");
    let hwnd = window.hwnd();
    ctl.hwnd.store(hwnd, Ordering::SeqCst);
    MAIN_HWND.store(hwnd, Ordering::SeqCst);
    
    unsafe {
        let mut wa: RECT = std::mem::zeroed();
        if SystemParametersInfoW(SPI_GETWORKAREA, 0, &mut wa as *mut _ as *mut _, 0) != 0 {
            let ws = window.outer_size();
            let aw = wa.right - wa.left;
            let ah = wa.bottom - wa.top;
            let x = wa.left + ((aw - ws.width as i32) / 2).max(0);
            let y = wa.top + ((ah - ws.height as i32) / 2).max(0);
            SetWindowPos(
                hwnd as HWND,
                std::ptr::null_mut(),
                x,
                y,
                0,
                0,
                SWP_NOSIZE | SWP_NOZORDER | SWP_NOACTIVATE,
            );
        }
    }
    apply_acrylic(hwnd, true);
    unsafe { install_splash(hwnd) };
    let _ = window.set_visible(true);
    let _ = window.set_focus();
    ensure_tray(hwnd);
    crate::log(&format!("boot: window visible +{}ms", boot_ms()));
    let url = format!("http://127.0.0.1:{}/", port);
    let profile = std::env::var("LOCALAPPDATA")
        .ok()
        .map(|p| PathBuf::from(p).join("ONLYLINK").join("WebView2"));
    if let Some(ref dir) = profile {
        let _ = std::fs::create_dir_all(dir);
    }
    let mut web_context = WebContext::new(profile);
    let builder = WebViewBuilder::with_web_context(&mut web_context)
        .with_url(&url)
        .with_additional_browser_args(
            "--disable-features=msWebOOUI,msPdfOOUI,msSmartScreenProtection,OverlayScrollbar,msEdgeIdentityFeature \
             --disable-background-networking --disable-component-update --disable-default-apps \
             --disable-sync --no-first-run --disable-domain-reliability --disable-breakpad",
        )
        .with_transparent(true)
        .with_background_color((0, 0, 0, 0))
        .with_devtools(false);
    let webview = builder.build(&window).expect("无法初始化 WebView2");
    crate::log(&format!("boot: webview created +{}ms", boot_ms()));

    event_loop.run(move |event, _target, control_flow| {
        *control_flow = ControlFlow::Wait;
        if let Event::WindowEvent { event, .. } = event {
            match event {
                
                WindowEvent::CloseRequested => {
                    if webview
                        .evaluate_script("window.__askClose && window.__askClose()")
                        .is_err()
                    {
                        crate::adb::shutdown_cleanup();
                        std::process::exit(0);
                    }
                }
                WindowEvent::Resized(size) => {
                    let _ = webview.set_bounds(wry::Rect {
                        position: wry::dpi::Position::Physical(wry::dpi::PhysicalPosition::new(0, 0)),
                        size: wry::dpi::Size::Physical(wry::dpi::PhysicalSize::new(size.width, size.height)),
                    });
                }
                WindowEvent::Destroyed => {
                    crate::adb::shutdown_cleanup();
                    std::process::exit(0)
                }
                _ => {}
            }
        }
    });
}
static APP_PORT: OnceLock<u16> = OnceLock::new();

static AUX_WINS: OnceLock<Mutex<HashMap<String, isize>>> = OnceLock::new();

fn aux_wins() -> &'static Mutex<HashMap<String, isize>> {
    AUX_WINS.get_or_init(|| Mutex::new(HashMap::new()))
}

fn aux_safe(s: &str) -> String {
    s.chars().map(|c| if c.is_ascii_alphanumeric() || c == '_' || c == '-' { c } else { '_' }).collect()
}

pub fn open_aux_window(port: u16, id: &str, url_path: &str, title: &str, w: f64, h: f64, min_w: f64, min_h: f64) -> bool {
    {
        let mut m = aux_wins().lock().unwrap();
        if let Some(&hwnd) = m.get(id) {
            if hwnd != 0 {
                unsafe {
                    let h = hwnd as HWND;
                    ShowWindow(h, SW_SHOW);
                    ShowWindow(h, SW_RESTORE);
                    let _ = SetForegroundWindow(h);
                }
            }
            return true;
        }
        m.insert(id.to_string(), 0);
    }
    let id = id.to_string();
    let url_path = url_path.to_string();
    let title = title.to_string();
    std::thread::spawn(move || run_aux_window(port, id, url_path, title, w, h, min_w, min_h));
    true
}

fn run_aux_window(port: u16, id: String, url_path: String, title: String, w: f64, h: f64, min_w: f64, min_h: f64) {
    let mut elb = EventLoopBuilder::new();
    elb.with_any_thread(true);
    let mut event_loop = elb.build();
    let icon = Icon::from_rgba(
        include_bytes!("../assets/app-icon-64.rgba").to_vec(),
        64,
        64,
    )
    .ok();
    let window = WindowBuilder::new()
        .with_title(&title)
        .with_window_icon(icon)
        .with_decorations(false)
        .with_visible(false)
        .with_transparent(true)
        .with_inner_size(LogicalSize::new(w, h))
        .with_min_inner_size(LogicalSize::new(min_w, min_h))
        .with_resizable(true)
        .build(&event_loop)
        .expect("无法创建窗口");
    let hwnd = window.hwnd();
    aux_wins().lock().unwrap().insert(id.clone(), hwnd);
    unsafe {
        let mut wa: RECT = std::mem::zeroed();
        if SystemParametersInfoW(SPI_GETWORKAREA, 0, &mut wa as *mut _ as *mut _, 0) != 0 {
            let ws = window.outer_size();
            let aw = wa.right - wa.left;
            let ah = wa.bottom - wa.top;
            let x = wa.left + ((aw - ws.width as i32) / 2).max(0);
            let y = wa.top + ((ah - ws.height as i32) / 2).max(0);
            SetWindowPos(
                hwnd as HWND,
                std::ptr::null_mut(),
                x,
                y,
                0,
                0,
                SWP_NOSIZE | SWP_NOZORDER | SWP_NOACTIVATE,
            );
        }
    }
    apply_acrylic(hwnd, true);
    let _ = window.set_visible(true);
    let _ = window.set_focus();
    let profile = std::env::var("LOCALAPPDATA")
        .ok()
        .map(|p| PathBuf::from(p).join("ONLYLINK").join("WebView2-aux").join(aux_safe(&id)));
    if let Some(ref dir) = profile {
        let _ = std::fs::create_dir_all(dir);
    }
    let mut web_context = WebContext::new(profile);
    let url = format!("http://127.0.0.1:{}{}", port, url_path);
    let builder = WebViewBuilder::with_web_context(&mut web_context)
        .with_url(&url)
        .with_additional_browser_args(
            "--disable-features=msWebOOUI,msPdfOOUI,msSmartScreenProtection,OverlayScrollbar,msEdgeIdentityFeature \
             --disable-background-networking --disable-component-update --disable-default-apps \
             --disable-sync --no-first-run --disable-domain-reliability --disable-breakpad",
        )
        .with_transparent(true)
        .with_background_color((0, 0, 0, 0))
        .with_devtools(false);
    let webview = match builder.build(&window) {
        Ok(w) => w,
        Err(_) => {
            aux_wins().lock().unwrap().remove(&id);
            return;
        }
    };
    let ev_id = id.clone();
    let _ = event_loop.run_return(move |event, _target, control_flow| {
        *control_flow = ControlFlow::Wait;
        if let Event::WindowEvent { event, .. } = event {
            match event {
                WindowEvent::CloseRequested | WindowEvent::Destroyed => {
                    aux_wins().lock().unwrap().remove(&ev_id);
                    *control_flow = ControlFlow::Exit;
                }
                WindowEvent::Resized(size) => {
                    let _ = webview.set_bounds(wry::Rect {
                        position: wry::dpi::Position::Physical(wry::dpi::PhysicalPosition::new(0, 0)),
                        size: wry::dpi::Size::Physical(wry::dpi::PhysicalSize::new(size.width, size.height)),
                    });
                }
                _ => {}
            }
        }
    });
    aux_wins().lock().unwrap().remove(&id);
}

pub fn aux_action(id: &str, action: &str) -> bool {
    let hwnd = aux_wins().lock().unwrap().get(id).copied().unwrap_or(0);
    if hwnd == 0 {
        return false;
    }
    let h = hwnd as HWND;
    unsafe {
        match action {
            "min" => {
                ShowWindow(h, SW_MINIMIZE);
                true
            }
            "max" => {
                if IsZoomed(h) != 0 {
                    ShowWindow(h, SW_RESTORE);
                } else {
                    ShowWindow(h, SW_MAXIMIZE);
                }
                true
            }
            "close" => {
                PostMessageW(h, WM_CLOSE, 0, 0);
                true
            }
            "drag" => {
                start_drag(hwnd);
                true
            }
            a if a.starts_with("resize/") => {
                let edge = match &a[7..] {
                    "l" | "left" => "left",
                    "r" | "right" => "right",
                    "t" | "top" => "top",
                    "b" | "bottom" => "bottom",
                    "tl" | "topleft" => "topleft",
                    "tr" | "topright" => "topright",
                    "bl" | "bottomleft" => "bottomleft",
                    "br" | "bottomright" => "bottomright",
                    _ => return false,
                };
                start_resize(hwnd, edge, 640, 400);
                true
            }
            _ => false,
        }
    }
}

fn pad_url_enc(s: &str) -> String {
    let mut out = String::new();
    for b in s.as_bytes() {
        match *b {
            b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'_' | b'.' | b'~' => out.push(*b as char),
            _ => out.push_str(&format!("%{:02X}", b)),
        }
    }
    out
}

pub fn open_scrcpy_pad(id: &str, serial: &str) -> bool {
    {
        let mut m = aux_wins().lock().unwrap();
        if m.contains_key(id) {
            return true;
        }
        m.insert(id.to_string(), 0);
    }
    let port = match APP_PORT.get() {
        Some(p) => *p,
        None => return false,
    };
    let id = id.to_string();
    let serial = serial.to_string();
    std::thread::spawn(move || run_pad_window(port, id, serial));
    true
}

pub fn close_scrcpy_pad(id: &str) {
    let hwnd = aux_wins().lock().unwrap().get(id).copied().unwrap_or(0);
    if hwnd != 0 {
        unsafe {
            PostMessageW(hwnd as HWND, WM_CLOSE, 0, 0);
        }
    }
}

const PAD_W: f64 = 56.0;
const PAD_H: f64 = 286.0;
const PAD_H_COLLAPSED: f64 = 56.0;
const PAD_D: f64 = 42.0;
const PAD_GAP: f64 = 7.0;
const PAD_N: usize = 5;
const PAD_COLLAPSE: i32 = 4;
const PAD_KEYS: [i32; 4] = [4, 3, 82, 187];

fn pad_center(i: usize, collapsed: bool) -> (f64, f64) {
    if collapsed {
        return (PAD_W / 2.0, PAD_H_COLLAPSED / 2.0);
    }
    let total = PAD_D * PAD_N as f64 + PAD_GAP * (PAD_N as f64 - 1.0);
    let top = (PAD_H - total) / 2.0;
    (PAD_W / 2.0, top + PAD_D / 2.0 + i as f64 * (PAD_D + PAD_GAP))
}

fn pad_button_hit(x: f64, y: f64, collapsed: bool) -> i32 {
    let r = PAD_D / 2.0;
    let (start, end) = if collapsed {
        (PAD_COLLAPSE as usize, PAD_COLLAPSE as usize + 1)
    } else {
        (0usize, PAD_N)
    };
    for k in start..end {
        let (cx, cy) = pad_center(k, collapsed);
        let dx = x - cx;
        let dy = y - cy;
        if dx * dx + dy * dy <= r * r {
            return k as i32;
        }
    }
    -1
}

fn pad_hover_at(hwnd: HWND, scale: f64, collapsed: bool) -> i32 {
    unsafe {
        let mut pt: POINT = std::mem::zeroed();
        if GetCursorPos(&mut pt) == 0 || ScreenToClient(hwnd, &mut pt) == 0 {
            return -1;
        }
        pad_button_hit(pt.x as f64 / scale, pt.y as f64 / scale, collapsed)
    }
}

fn seg_dist(px: f64, py: f64, ax: f64, ay: f64, bx: f64, by: f64) -> f64 {
    let vx = bx - ax;
    let vy = by - ay;
    let l2 = vx * vx + vy * vy;
    let t = if l2 <= 0.0 { 0.0 } else { ((px - ax) * vx + (py - ay) * vy) / l2 };
    let t = t.clamp(0.0, 1.0);
    let dx = px - (ax + vx * t);
    let dy = py - (ay + vy * t);
    (dx * dx + dy * dy).sqrt()
}

fn pad_stroke(px: f64, py: f64, ax: f64, ay: f64, bx: f64, by: f64, w: f64) -> bool {
    seg_dist(px, py, ax, ay, bx, by) <= w / 2.0
}

fn pad_icon_hit(i: usize, x: f64, y: f64, collapsed: bool) -> bool {
    let (cx, cy) = pad_center(i, collapsed);
    let u = x - cx;
    let v = y - cy;
    if i == 0 {
        pad_stroke(u, v, -6.8, 0.0, 7.4, 0.0, 2.2)
            || pad_stroke(u, v, -0.6, -5.8, -7.0, 0.0, 2.2)
            || pad_stroke(u, v, -0.6, 5.8, -7.0, 0.0, 2.2)
    } else if i == 1 {
        pad_stroke(u, v, -8.6, -0.4, 0.0, -8.4, 2.0)
            || pad_stroke(u, v, 0.0, -8.4, 8.6, -0.4, 2.0)
            || pad_stroke(u, v, -6.0, -0.2, -6.0, 7.6, 2.0)
            || pad_stroke(u, v, 6.0, -0.2, 6.0, 7.6, 2.0)
            || pad_stroke(u, v, -6.0, 7.6, 6.0, 7.6, 2.0)
            || pad_stroke(u, v, -1.9, 7.7, -1.9, 2.6, 1.8)
            || pad_stroke(u, v, 1.9, 7.7, 1.9, 2.6, 1.8)
            || pad_stroke(u, v, -1.9, 2.6, 1.9, 2.6, 1.8)
    } else if i == 2 {
        let dot = |ox: f64, oy: f64| {
            let dx = u - ox;
            let dy = v - oy;
            dx * dx + dy * dy <= 4.84
        };
        dot(0.0, -6.4) || dot(0.0, 0.0) || dot(0.0, 6.4)
    } else if i == 3 {
        let sq = |x0: f64, y0: f64, x1: f64, y1: f64| -> bool {
            pad_stroke(u, v, x0, y0, x1, y0, 1.9)
                || pad_stroke(u, v, x1, y0, x1, y1, 1.9)
                || pad_stroke(u, v, x1, y1, x0, y1, 1.9)
                || pad_stroke(u, v, x0, y1, x0, y0, 1.9)
        };
        sq(-6.4, -6.2, 2.0, 2.6) || sq(-1.6, -2.4, 6.8, 6.4)
    } else if collapsed {
        pad_stroke(u, v, 3.0, -6.0, -3.2, 0.0, 2.2)
            || pad_stroke(u, v, -3.2, 0.0, 3.0, 6.0, 2.2)
    } else {
        pad_stroke(u, v, -3.0, -6.0, 3.2, 0.0, 2.2)
            || pad_stroke(u, v, 3.2, 0.0, -3.0, 6.0, 2.2)
    }
}

fn pad_render(w: i32, h: i32, s: f64, hover: i32, press: i32, collapsed: bool) -> Vec<u32> {
    let mut out = vec![0u32; (w * h) as usize];
    let r = PAD_D / 2.0;
    let n = 4i32;
    let inv = 1.0 / (n * n) as f64;
    for py in 0..h {
        for px in 0..w {
            let mut ar = 0.0f64;
            let mut ag = 0.0f64;
            let mut ab = 0.0f64;
            let mut aa = 0.0f64;
            for j in 0..n {
                for i in 0..n {
                    let x = (px as f64 + (i as f64 + 0.5) / n as f64) / s;
                    let y = (py as f64 + (j as f64 + 0.5) / n as f64) / s;
                    let (k0, k1) = if collapsed { (PAD_COLLAPSE as usize, PAD_COLLAPSE as usize + 1) } else { (0usize, PAD_N) };
                    let mut bi = -1i32;
                    for k in k0..k1 {
                        let (cx, cy) = pad_center(k, collapsed);
                        let dx = x - cx;
                        let dy = y - cy;
                        if dx * dx + dy * dy <= r * r {
                            bi = k as i32;
                            break;
                        }
                    }
                    if bi < 0 {
                        continue;
                    }
                    let (cx, cy) = pad_center(bi as usize, collapsed);
                    let dist = ((x - cx) * (x - cx) + (y - cy) * (y - cy)).sqrt();
                    let on = bi == hover || bi == press;
                    let border = dist > r - 1.0;
                    let icon = dist <= r - 1.0 && pad_icon_hit(bi as usize, x, y, collapsed);
                    let (cr, cg, cb, ca) = if icon {
                        if on { (238.0, 245.0, 253.0, 1.0) } else { (206.0, 216.0, 228.0, 1.0) }
                    } else if border {
                        if on { (122.0, 182.0, 255.0, 0.62) } else { (255.0, 255.0, 255.0, 0.18) }
                    } else if bi == press {
                        (38.0, 56.0, 76.0, 0.95)
                    } else if bi == hover {
                        (42.0, 50.0, 62.0, 0.92)
                    } else {
                        (23.0, 27.0, 33.0, 0.86)
                    };
                    ar += cr * ca;
                    ag += cg * ca;
                    ab += cb * ca;
                    aa += ca;
                }
            }
            let f = |v: f64| -> u32 { (v * inv).clamp(0.0, 255.0).round() as u32 };
            let a = |v: f64| -> u32 { (v * inv * 255.0).clamp(0.0, 255.0).round() as u32 };
            out[(py * w + px) as usize] = (a(aa) << 24) | (f(ar) << 16) | (f(ag) << 8) | f(ab);
        }
    }
    out
}

unsafe fn pad_blit(hwnd: isize, pixels: &[u32], w: i32, h: i32) {
    let null = std::ptr::null_mut();
    let screen = GetDC(null);
    if screen.is_null() {
        return;
    }
    let memdc = CreateCompatibleDC(screen);
    let mut bmi: BITMAPINFO = std::mem::zeroed();
    bmi.bmiHeader.biSize = std::mem::size_of::<BITMAPINFOHEADER>() as u32;
    bmi.bmiHeader.biWidth = w;
    bmi.bmiHeader.biHeight = -h;
    bmi.bmiHeader.biPlanes = 1;
    bmi.bmiHeader.biBitCount = 32;
    bmi.bmiHeader.biCompression = BI_RGB;
    let mut bits: *mut core::ffi::c_void = null;
    let hbmp = CreateDIBSection(memdc, &bmi, DIB_RGB_COLORS, &mut bits, null, 0);
    if hbmp.is_null() || bits.is_null() {
        DeleteDC(memdc);
        ReleaseDC(null, screen);
        return;
    }
    std::ptr::copy_nonoverlapping(pixels.as_ptr(), bits as *mut u32, (w * h) as usize);
    let old = SelectObject(memdc, hbmp);
    let size = SIZE { cx: w, cy: h };
    let src = POINT { x: 0, y: 0 };
    let blend = BLENDFUNCTION {
        BlendOp: AC_SRC_OVER as u8,
        BlendFlags: 0,
        SourceConstantAlpha: 255,
        AlphaFormat: AC_SRC_ALPHA as u8,
    };
    let res = UpdateLayeredWindow(hwnd as HWND, screen, std::ptr::null(), &size, memdc, &src, 0, &blend, ULW_ALPHA);
    if res == 0 {
        static PAD_ERR_LOGGED: AtomicBool = AtomicBool::new(false);
        if !PAD_ERR_LOGGED.swap(true, Ordering::Relaxed) {
            crate::log(&format!("pad_blit: UpdateLayeredWindow failed err={}", GetLastError()));
        }
    }
    SelectObject(memdc, old);
    DeleteObject(hbmp);
    DeleteDC(memdc);
    ReleaseDC(null, screen);
}

fn run_pad_window(_port: u16, id: String, serial: String) {
    let mut elb = EventLoopBuilder::new();
    elb.with_any_thread(true);
    let mut event_loop = elb.build();
    let window = WindowBuilder::new()
        .with_title("ONLYLINK · 遥控")
        .with_decorations(false)
        .with_visible(false)
        .with_resizable(false)
        .with_inner_size(LogicalSize::new(PAD_W, PAD_H))
        .build(&event_loop)
        .expect("无法创建窗口");
    let hwnd = window.hwnd();
    aux_wins().lock().unwrap().insert(id.clone(), hwnd);
    let scale = unsafe {
        let screen = GetDC(std::ptr::null_mut());
        let dpi = if screen.is_null() { 96 } else { GetDeviceCaps(screen, LOGPIXELSX as i32) };
        if !screen.is_null() {
            ReleaseDC(std::ptr::null_mut(), screen);
        }
        if dpi <= 0 { 1.0 } else { dpi as f64 / 96.0 }
    };
    let bw = (PAD_W * scale).round() as i32;
    let mut bh = (PAD_H * scale).round() as i32;
    let mut hover: i32 = -1;
    let mut press: i32 = -1;
    let mut collapsed = false;
    let mut owner: isize = 0;
    let _ = window.set_visible(true);
    unsafe {
        let ex = GetWindowLongPtrW(hwnd as HWND, GWL_EXSTYLE) as u32;
        SetWindowLongPtrW(hwnd as HWND, GWL_EXSTYLE, (ex | WS_EX_TOOLWINDOW | WS_EX_LAYERED | WS_EX_NOACTIVATE) as isize);
        SetWindowPos(
            hwnd as HWND,
            std::ptr::null_mut(),
            0,
            0,
            0,
            0,
            SWP_NOMOVE | SWP_NOSIZE | SWP_NOZORDER | SWP_NOACTIVATE | SWP_FRAMECHANGED,
        );
        pad_blit(hwnd, &pad_render(bw, bh, scale, hover, press, collapsed), bw, bh);
    }
    let title_wide: Vec<u16> = format!("ONLYLINK · scrcpy · {}", serial)
        .encode_utf16()
        .chain(std::iter::once(0))
        .collect();
    let start = std::time::Instant::now();
    let ev_id = id.clone();
    let _ = event_loop.run_return(move |event, _, control_flow| {
        *control_flow = ControlFlow::WaitUntil(std::time::Instant::now() + Duration::from_millis(12));
        match event {
            Event::WindowEvent { event, .. } => match event {
                WindowEvent::CloseRequested | WindowEvent::Destroyed => {
                    aux_wins().lock().unwrap().remove(&ev_id);
                    *control_flow = ControlFlow::Exit;
                }
                WindowEvent::CursorMoved { position, .. } => {
                    let x = position.x / scale;
                    let y = position.y / scale;
                    let h = pad_button_hit(x, y, collapsed);
                    if h != hover {
                        hover = h;
                        unsafe {
                            pad_blit(hwnd, &pad_render(bw, bh, scale, hover, press, collapsed), bw, bh);
                        }
                    }
                }
                WindowEvent::CursorLeft { .. } => {
                    if hover != -1 || press != -1 {
                        hover = -1;
                        press = -1;
                        unsafe {
                            pad_blit(hwnd, &pad_render(bw, bh, scale, hover, press, collapsed), bw, bh);
                        }
                    }
                }
                WindowEvent::MouseInput { state, .. } => match state {
                    ElementState::Pressed => {
                        if hover >= 0 {
                            press = hover;
                            unsafe {
                                pad_blit(hwnd, &pad_render(bw, bh, scale, hover, press, collapsed), bw, bh);
                            }
                        }
                    }
                    ElementState::Released => {
                        let idx = if press >= 0 && press == hover { press } else { -1 };
                        press = -1;
                        if idx == PAD_COLLAPSE {
                            collapsed = !collapsed;
                            bh = ((if collapsed { PAD_H_COLLAPSED } else { PAD_H }) * scale).round() as i32;
                            unsafe {
                                pad_blit(hwnd, &pad_render(bw, bh, scale, hover, press, collapsed), bw, bh);
                            }
                            hover = pad_hover_at(hwnd as HWND, scale, collapsed);
                            unsafe {
                                pad_blit(hwnd, &pad_render(bw, bh, scale, hover, press, collapsed), bw, bh);
                            }
                        } else {
                            unsafe {
                                pad_blit(hwnd, &pad_render(bw, bh, scale, hover, press, collapsed), bw, bh);
                            }
                            if idx >= 0 && (idx as usize) < PAD_KEYS.len() {
                                let s = serial.clone();
                                let cmd = format!("input keyevent {}", PAD_KEYS[idx as usize]);
                                std::thread::spawn(move || {
                                    let _ = crate::adb::dispatch(&serde_json::json!({"action":"input","serial":s,"cmd":cmd}));
                                });
                            }
                        }
                    }
                    _ => {}
                },
                _ => {}
            },
            Event::RedrawRequested(_) => unsafe {
                pad_blit(hwnd, &pad_render(bw, bh, scale, hover, press, collapsed), bw, bh);
            },
            Event::MainEventsCleared => unsafe {
                let h = hwnd as HWND;
                let target = FindWindowW(std::ptr::null(), title_wide.as_ptr());
                if target.is_null() {
                    if start.elapsed().as_millis() > 4000 {
                        crate::log("pad: target window not found, closing");
                        PostMessageW(h, WM_CLOSE, 0, 0);
                    }
                } else if IsWindowVisible(target) == 0 || IsIconic(target) != 0 {
                    if IsWindowVisible(h) != 0 {
                        ShowWindow(h, SW_HIDE);
                    }
                } else {
                    if IsWindowVisible(h) == 0 {
                        ShowWindow(h, SW_SHOWNOACTIVATE);
                    }
                    if owner != target as isize {
                        owner = target as isize;
                        let ex = GetWindowLongPtrW(h, GWL_EXSTYLE);
                        if (ex & WS_EX_TOPMOST) != 0 {
                            SetWindowLongPtrW(h, GWL_EXSTYLE, ex & !WS_EX_TOPMOST);
                        }
                        SetWindowLongPtrW(h, GWLP_HWNDPARENT, target as isize);
                    }
                    let mut tr: RECT = std::mem::zeroed();
                    let mut pr: RECT = std::mem::zeroed();
                    if GetWindowRect(target, &mut tr) != 0 && GetWindowRect(h, &mut pr) != 0 {
                        let w = pr.right - pr.left;
                        let hh = pr.bottom - pr.top;
                        let mut work = tr;
                        let mut full = IsZoomed(target) != 0;
                        let mon = MonitorFromWindow(target, MONITOR_DEFAULTTONEAREST);
                        let mut mi: MONITORINFO = std::mem::zeroed();
                        mi.cbSize = std::mem::size_of::<MONITORINFO>() as u32;
                        if GetMonitorInfoW(mon, &mut mi) != 0 {
                            work = mi.rcWork;
                            let rc = mi.rcMonitor;
                            if tr.left <= rc.left + 2
                                && tr.top <= rc.top + 2
                                && tr.right >= rc.right - 2
                                && tr.bottom >= rc.bottom - 2
                            {
                                full = true;
                            }
                            if tr.left <= work.left + 2
                                && tr.top <= work.top + 2
                                && tr.right >= work.right - 2
                                && tr.bottom >= work.bottom - 2
                            {
                                full = true;
                            }
                        }
                        let (x, y) = if full {
                            (tr.right - w - 14, tr.bottom - hh - 14)
                        } else {
                            let gap = 8;
                            let mut ox = tr.right + gap;
                            if ox + w > work.right {
                                let lx = tr.left - w - gap;
                                ox = if lx >= work.left { lx } else { tr.right - w - 14 };
                            }
                            let min_y = work.top + 4;
                            let max_y = (work.bottom - hh - 4).max(min_y);
                            let oy = (tr.bottom - hh - gap).clamp(min_y, max_y);
                            (ox, oy)
                        };
                        let above = GetWindow(target, GW_HWNDPREV);
                        let moved = (pr.left - x).abs() > 0 || (pr.top - y).abs() > 0;
                        if above != h {
                            SetWindowPos(h, above, x, y, 0, 0, SWP_NOSIZE | SWP_NOACTIVATE);
                        } else if moved {
                            SetWindowPos(
                                h,
                                std::ptr::null_mut(),
                                x,
                                y,
                                0,
                                0,
                                SWP_NOSIZE | SWP_NOZORDER | SWP_NOACTIVATE,
                            );
                        }
                    }
                }
                let cur_hover = if IsWindowVisible(h) != 0 {
                    pad_hover_at(h, scale, collapsed)
                } else {
                    -1
                };
                if press < 0 && cur_hover != hover {
                    hover = cur_hover;
                    pad_blit(hwnd, &pad_render(bw, bh, scale, hover, press, collapsed), bw, bh);
                }
            },
            _ => {}
        }
    });
    aux_wins().lock().unwrap().remove(&id);
}

#[derive(Clone, Copy)]
struct DetachState {
    hwnd: isize,
    visible: bool,
}

static DETACH_STATES: OnceLock<Mutex<HashMap<String, DetachState>>> = OnceLock::new();
static PLUS_STATES: OnceLock<Mutex<HashMap<String, String>>> = OnceLock::new();

fn detach_states() -> &'static Mutex<HashMap<String, DetachState>> {
    DETACH_STATES.get_or_init(|| Mutex::new(HashMap::new()))
}
fn plus_states() -> &'static Mutex<HashMap<String, String>> {
    PLUS_STATES.get_or_init(|| Mutex::new(HashMap::new()))
}

fn overlay_scale(hwnd: isize) -> f64 {
    unsafe {
        let d = if hwnd != 0 { GetDpiForWindow(hwnd as HWND) } else { 0 };
        let d = if d > 0 { d } else {
            let screen = GetDC(std::ptr::null_mut());
            let v = if screen.is_null() { 96u32 } else { GetDeviceCaps(screen, LOGPIXELSX as i32).max(0) as u32 };
            if !screen.is_null() { ReleaseDC(std::ptr::null_mut(), screen); }
            v
        };
        if d > 0 { d as f64 / 96.0 } else { 1.0 }
    }
}

fn small_detach_hit(u: f64, v: f64) -> bool {
    let k = 0.68;
    let p = |x: f64, y: f64| ((x - 12.0) * k, (y - 12.0) * k);
    let (a1, a2) = (p(14.0, 4.0), p(20.0, 4.0));
    let (b1, b2) = (p(20.0, 4.0), p(20.0, 10.0));
    let (c1, c2) = (p(20.0, 4.0), p(14.2, 9.8));
    let (d1, d2) = (p(10.0, 20.0), p(4.0, 20.0));
    let (e1, e2) = (p(4.0, 20.0), p(4.0, 14.0));
    let (f1, f2) = (p(4.0, 20.0), p(9.8, 14.2));
    pad_stroke(u, v, a1.0, a1.1, a2.0, a2.1, 1.9)
        || pad_stroke(u, v, b1.0, b1.1, b2.0, b2.1, 1.9)
        || pad_stroke(u, v, c1.0, c1.1, c2.0, c2.1, 1.9)
        || pad_stroke(u, v, d1.0, d1.1, d2.0, d2.1, 1.9)
        || pad_stroke(u, v, e1.0, e1.1, e2.0, e2.1, 1.9)
        || pad_stroke(u, v, f1.0, f1.1, f2.0, f2.1, 1.9)
}

fn small_plus_hit(u: f64, v: f64) -> bool {
    pad_stroke(u, v, -6.2, 0.0, 6.2, 0.0, 2.1) || pad_stroke(u, v, 0.0, -6.2, 0.0, 6.2, 2.1)
}

fn small_overlay_render(w: i32, h: i32, s: f64, hover: bool, press: bool, plus: bool) -> Vec<u32> {
    let mut out = vec![0u32; (w * h) as usize];
    let n = 4i32;
    let inv = 1.0 / (n * n) as f64;
    let cx = w as f64 / s / 2.0;
    let cy = h as f64 / s / 2.0;
    let r = cx.min(cy) - 0.8;
    for py in 0..h {
        for px in 0..w {
            let mut ar = 0.0f64;
            let mut ag = 0.0f64;
            let mut ab = 0.0f64;
            let mut aa = 0.0f64;
            for j in 0..n {
                for i in 0..n {
                    let x = (px as f64 + (i as f64 + 0.5) / n as f64) / s;
                    let y = (py as f64 + (j as f64 + 0.5) / n as f64) / s;
                    let u = x - cx;
                    let v = y - cy;
                    let dist = (u * u + v * v).sqrt();
                    if dist > r {
                        continue;
                    }
                    let border = dist > r - 1.0;
                    let icon = dist <= r - 1.0 && if plus { small_plus_hit(u, v) } else { small_detach_hit(u, v) };
                    let (cr, cg, cb, ca) = if icon {
                        if hover || press { (240.0, 246.0, 253.0, 1.0) } else { (222.0, 232.0, 242.0, 1.0) }
                    } else if border {
                        if hover || press { (122.0, 182.0, 255.0, 0.72) } else { (255.0, 255.0, 255.0, 0.20) }
                    } else if press {
                        (38.0, 56.0, 76.0, 0.96)
                    } else if hover {
                        (42.0, 50.0, 62.0, 0.94)
                    } else {
                        (23.0, 27.0, 33.0, 0.88)
                    };
                    ar += cr * ca;
                    ag += cg * ca;
                    ab += cb * ca;
                    aa += ca;
                }
            }
            let f = |v: f64| -> u32 { (v * inv).clamp(0.0, 255.0).round() as u32 };
            let a = |v: f64| -> u32 { (v * inv * 255.0).clamp(0.0, 255.0).round() as u32 };
            out[(py * w + px) as usize] = (a(aa) << 24) | (f(ar) << 16) | (f(ag) << 8) | f(ab);
        }
    }
    out
}

fn overlay_set_owner(hwnd: isize, owner: isize) {
    if hwnd == 0 || owner == 0 {
        return;
    }
    unsafe {
        let h = hwnd as HWND;
        SetWindowLongPtrW(h, GWLP_HWNDPARENT, owner as isize);
        let ex = GetWindowLongPtrW(h, GWL_EXSTYLE);
        if (ex & WS_EX_TOPMOST) != 0 {
            SetWindowLongPtrW(h, GWL_EXSTYLE, ex & !WS_EX_TOPMOST);
        }
    }
}

fn overlay_wide(s: &str) -> Vec<u16> {
    s.encode_utf16().chain(std::iter::once(0)).collect()
}

static LOADING_HWND: AtomicIsize = AtomicIsize::new(0);
static LOADING_ANGLE: AtomicU32 = AtomicU32::new(0);
static LOADING_CLASS_OK: AtomicBool = AtomicBool::new(false);

unsafe fn loading_draw(hwnd: HWND, hdc: HDC, full: bool) {
    let mut rc: RECT = std::mem::zeroed();
    if GetClientRect(hwnd, &mut rc) == 0 {
        return;
    }
    let w = rc.right - rc.left;
    let h = rc.bottom - rc.top;
    if w <= 0 || h <= 0 {
        return;
    }
    let s = overlay_scale(hwnd as isize).max(0.5);
    let cx = w as f64 / 2.0;
    let cy = h as f64 / 2.0 - 11.0 * s;
    let rad = 15.0 * s;
    let pen_w = (2.6 * s).round().max(2.0) as i32;
    let bg = CreateSolidBrush(0x0018100b);
    if full {
        FillRect(hdc, &rc, bg);
    } else {
        let pad = pen_w as f64 + 4.0 * s;
        let rr = RECT {
            left: (cx - rad - pad) as i32,
            top: (cy - rad - pad) as i32,
            right: (cx + rad + pad) as i32,
            bottom: (cy + rad + pad) as i32,
        };
        FillRect(hdc, &rr, bg);
    }
    let _ = DeleteObject(bg);
    let old_brush = SelectObject(hdc, GetStockObject(NULL_BRUSH));
    let pen_track = CreatePen(PS_SOLID, pen_w, 0x004f4946);
    let old_pen = SelectObject(hdc, pen_track);
    Ellipse(hdc, (cx - rad) as i32, (cy - rad) as i32, (cx + rad) as i32, (cy + rad) as i32);
    let pen_fg = CreatePen(PS_SOLID, pen_w, 0x00ffffff);
    SelectObject(hdc, pen_fg);
    let a0 = (LOADING_ANGLE.load(Ordering::Relaxed) as f64).to_radians();
    let a1 = a0 + 1.75;
    let x1 = cx + rad * a0.cos();
    let y1 = cy + rad * a0.sin();
    let x2 = cx + rad * a1.cos();
    let y2 = cy + rad * a1.sin();
    Arc(
        hdc,
        (cx - rad) as i32,
        (cy - rad) as i32,
        (cx + rad) as i32,
        (cy + rad) as i32,
        x1.round() as i32,
        y1.round() as i32,
        x2.round() as i32,
        y2.round() as i32,
    );
    SelectObject(hdc, old_pen);
    let _ = DeleteObject(pen_fg);
    let _ = DeleteObject(pen_track);
    SelectObject(hdc, old_brush);
    if full {
        SetBkMode(hdc, TRANSPARENT as i32);
        SetTextColor(hdc, 0x00fcf6f2);
        let face: Vec<u16> = "Microsoft YaHei UI\0".encode_utf16().collect();
        let fh = -((13.0 * s).round() as i32);
        let font = CreateFontW(
            fh,
            0,
            0,
            0,
            600,
            0,
            0,
            0,
            DEFAULT_CHARSET as u32,
            OUT_DEFAULT_PRECIS as u32,
            CLIP_DEFAULT_PRECIS as u32,
            CLEARTYPE_QUALITY as u32,
            0,
            face.as_ptr(),
        );
        let old_font = if font.is_null() { std::ptr::null_mut() } else { SelectObject(hdc, font) };
        let txt: Vec<u16> = "正在连接投屏…".encode_utf16().collect();
        let top = (cy + rad + 10.0 * s) as i32;
        let mut tr = RECT {
            left: 0,
            top,
            right: w,
            bottom: top + (20.0 * s) as i32,
        };
        DrawTextW(hdc, txt.as_ptr(), txt.len() as i32, &mut tr, DT_CENTER | DT_SINGLELINE | DT_VCENTER);
        if !font.is_null() {
            SelectObject(hdc, old_font);
            let _ = DeleteObject(font);
        }
    }
}

unsafe extern "system" fn loading_wndproc(hwnd: HWND, msg: u32, wp: WPARAM, lp: LPARAM) -> LRESULT {
    match msg {
        WM_ERASEBKGND => 1,
        WM_PAINT => {
            let mut ps: PAINTSTRUCT = std::mem::zeroed();
            let hdc = BeginPaint(hwnd, &mut ps);
            loading_draw(hwnd, hdc, true);
            let _ = EndPaint(hwnd, &ps);
            0
        }
        WM_TIMER => {
            LOADING_ANGLE.fetch_add(12, Ordering::Relaxed);
            let hdc = GetDC(hwnd);
            if !hdc.is_null() {
                loading_draw(hwnd, hdc, false);
                ReleaseDC(hwnd, hdc);
            }
            0
        }
        WM_CLOSE => {
            let _ = DestroyWindow(hwnd);
            0
        }
        WM_DESTROY => {
            if LOADING_HWND.load(Ordering::SeqCst) == hwnd as isize {
                LOADING_HWND.store(0, Ordering::SeqCst);
            }
            PostQuitMessage(0);
            0
        }
        _ => DefWindowProcW(hwnd, msg, wp, lp),
    }
}

pub fn show_scrcpy_loading(serial: &str, x: i32, y: i32, w: i32, h: i32) {
    hide_scrcpy_loading();
    let title = format!("ONLYLINK · 正在连接 · {}", serial);
    let tw = overlay_wide(&title);
    let (tx, rx) = std::sync::mpsc::channel::<isize>();
    std::thread::spawn(move || unsafe {
        let hinst = GetModuleHandleW(std::ptr::null());
        let cls_name = overlay_wide("ONLYLINK_LoadingWin");
        if !LOADING_CLASS_OK.swap(true, Ordering::SeqCst) {
            let wc = WNDCLASSW {
                style: CS_HREDRAW | CS_VREDRAW,
                lpfnWndProc: Some(loading_wndproc),
                cbClsExtra: 0,
                cbWndExtra: 0,
                hInstance: hinst,
                hIcon: std::ptr::null_mut(),
                hCursor: LoadCursorW(std::ptr::null_mut(), IDC_ARROW),
                hbrBackground: std::ptr::null_mut(),
                lpszMenuName: std::ptr::null(),
                lpszClassName: cls_name.as_ptr(),
            };
            RegisterClassW(&wc);
        }
        let hwnd = CreateWindowExW(
            0,
            cls_name.as_ptr(),
            tw.as_ptr(),
            WS_OVERLAPPEDWINDOW | WS_VISIBLE,
            x,
            y,
            w,
            h,
            std::ptr::null_mut(),
            std::ptr::null_mut(),
            hinst,
            std::ptr::null(),
        );
        if hwnd.is_null() {
            crate::log("scrcpy loading: CreateWindowExW failed");
            let _ = tx.send(0isize);
            return;
        }
        crate::log(&format!("scrcpy loading: window shown title={} rect={},{},{},{}", title, x, y, w, h));
        LOADING_HWND.store(hwnd as isize, Ordering::SeqCst);
        ShowWindow(hwnd, SW_SHOW);
        let _ = SetForegroundWindow(hwnd);
        let _ = tx.send(hwnd as isize);
        SetTimer(hwnd, 1, 33, None);
        let mut msg: MSG = std::mem::zeroed();
        while GetMessageW(&mut msg, std::ptr::null_mut(), 0, 0) > 0 {
            TranslateMessage(&msg);
            DispatchMessageW(&msg);
        }
        if LOADING_HWND.load(Ordering::SeqCst) == hwnd as isize {
            LOADING_HWND.store(0, Ordering::SeqCst);
        }
    });
    let _ = rx.recv_timeout(Duration::from_millis(500));
}

pub fn hide_scrcpy_loading() {
    let h = LOADING_HWND.swap(0, Ordering::SeqCst);
    if h != 0 {
        unsafe {
            let hw = h as HWND;
            if IsWindow(hw) != 0 {
                ShowWindow(hw, SW_HIDE);
                let _ = PostMessageW(hw, WM_CLOSE, 0, 0);
                crate::log("scrcpy loading: window hidden");
            }
        }
    }
}

fn run_overlay_button(kind: u8, id: String, key: String, serial: String) {
    let is_plus = kind == 1;
    let logical = if is_plus { 22.0 } else { 34.0 };
    let mut elb = EventLoopBuilder::new();
    elb.with_any_thread(true);
    let mut event_loop = elb.build();
    let window = match WindowBuilder::new()
        .with_title("ONLYLINK · overlay")
        .with_decorations(false)
        .with_visible(false)
        .with_resizable(false)
        .with_inner_size(LogicalSize::new(logical, logical))
        .build(&event_loop)
    {
        Ok(w) => w,
        Err(_) => {
            aux_wins().lock().unwrap().remove(&id);
            return;
        }
    };
    let hwnd = window.hwnd();
    {
        let mut am = aux_wins().lock().unwrap();
        if !am.contains_key(&id) {
            return;
        }
        am.insert(id.clone(), hwnd);
    }
    let scale = overlay_scale(hwnd);
    let bw = (logical * scale).round().max(12.0) as i32;
    let bh = bw;
    let mut hover = false;
    let mut press = false;
    let mut shown = false;
    let mut owner: isize = 0;
    let mut last_pos: (i32, i32) = (-99999, -99999);
    unsafe {
        let h = hwnd as HWND;
        let ex = GetWindowLongPtrW(h, GWL_EXSTYLE) as u32;
        SetWindowLongPtrW(h, GWL_EXSTYLE, (ex | WS_EX_TOOLWINDOW | WS_EX_LAYERED | WS_EX_NOACTIVATE) as isize);
        SetWindowPos(h, std::ptr::null_mut(), 0, 0, 0, 0, SWP_NOMOVE | SWP_NOSIZE | SWP_NOZORDER | SWP_NOACTIVATE | SWP_FRAMECHANGED);
        pad_blit(hwnd, &small_overlay_render(bw, bh, scale, hover, press, is_plus), bw, bh);
    }
    let start = std::time::Instant::now();
    let ev_id = id.clone();
    let ev_key = key.clone();
    let ev_serial = serial.clone();
    let _ = event_loop.run_return(move |event, _, control_flow| {
        *control_flow = ControlFlow::WaitUntil(std::time::Instant::now() + Duration::from_millis(28));
        match event {
            Event::WindowEvent { event, .. } => match event {
                WindowEvent::CloseRequested | WindowEvent::Destroyed => {
                    aux_wins().lock().unwrap().remove(&ev_id);
                    if is_plus {
                        plus_states().lock().unwrap().remove(&ev_key);
                    } else {
                        detach_states().lock().unwrap().remove(&ev_key);
                    }
                    *control_flow = ControlFlow::Exit;
                }
                WindowEvent::CursorLeft { .. } => {
                    if hover || press {
                        hover = false;
                        press = false;
                        unsafe { pad_blit(hwnd, &small_overlay_render(bw, bh, scale, hover, press, is_plus), bw, bh); }
                    }
                }
                WindowEvent::MouseInput { state, .. } => match state {
                    ElementState::Pressed => {
                        if !press {
                            press = true;
                            unsafe { pad_blit(hwnd, &small_overlay_render(bw, bh, scale, hover, press, is_plus), bw, bh); }
                        }
                    }
                    ElementState::Released => {
                        let fire = press && hover;
                        press = false;
                        unsafe { pad_blit(hwnd, &small_overlay_render(bw, bh, scale, hover, press, is_plus), bw, bh); }
                        if fire {
                            if is_plus {
                                let t = ev_key.clone();
                                std::thread::spawn(move || {
                                    let _ = crate::adb::clone_scrcpy_for_title(&t);
                                });
                            } else {
                                if let Some(st) = detach_states().lock().unwrap().get_mut(&ev_key) {
                                    st.visible = false;
                                }
                                unsafe { ShowWindow(hwnd as HWND, SW_HIDE); }
                                let s = ev_serial.clone();
                                std::thread::spawn(move || {
                                    let _ = crate::adb::dispatch(&serde_json::json!({"action":"scrcpy_detach", "serial": s}));
                                });
                            }
                            shown = false;
                            last_pos = (-99999, -99999);
                        }
                    }
                    _ => {}
                },
                _ => {}
            },
            Event::MainEventsCleared => {
                let h = hwnd as HWND;
                let mut target: isize = 0;
                let mut want = false;
                let mut desired_owner: isize = 0;
                let mut pos = (0i32, 0i32);
                if is_plus {
                    if !plus_states().lock().unwrap().contains_key(&ev_key) {
                        *control_flow = ControlFlow::Exit;
                        return;
                    }
                    let wt = overlay_wide(&ev_key);
                    let t = unsafe { FindWindowW(std::ptr::null(), wt.as_ptr()) };
                    if t.is_null() {
                        if start.elapsed().as_millis() > 6000 {
                            plus_states().lock().unwrap().remove(&ev_key);
                            aux_wins().lock().unwrap().remove(&ev_id);
                            unsafe { PostMessageW(h, WM_CLOSE, 0, 0); }
                            return;
                        }
                    } else {
                        target = t as isize;
                        want = unsafe { IsWindowVisible(t) != 0 && IsIconic(t) == 0 };
                        desired_owner = target;
                        if want {
                            let ts = overlay_scale(target);
                            let btn_w = 46.0 * ts;
                            let caption_h = unsafe {
                                let v = GetSystemMetrics(4);
                                if v > 0 { v as f64 } else { 23.0 * ts }
                            };
                            unsafe {
                                let mut fr: RECT = std::mem::zeroed();
                                let hr = DwmGetWindowAttribute(t, 9, &mut fr as *mut RECT as *mut core::ffi::c_void, std::mem::size_of::<RECT>() as u32);
                                if hr < 0 {
                                    if GetWindowRect(t, &mut fr) == 0 {
                                        fr = std::mem::zeroed();
                                    }
                                }
                                let x = fr.right - (3.0 * btn_w).round() as i32 - bw - (5.0 * ts).round() as i32;
                                let y = fr.top + ((caption_h - bh as f64) / 2.0).round() as i32;
                                pos = (x, y);
                                let mut pt: POINT = std::mem::zeroed();
                                if GetCursorPos(&mut pt) != 0 {
                                    if pt.x < fr.left || pt.x > fr.right || pt.y < fr.top || pt.y > fr.bottom {
                                        want = false;
                                    }
                                }
                            }
                        }
                    }
                } else {
                    let st = detach_states().lock().unwrap().get(&ev_key).copied();
                    let Some(st) = st else {
                        aux_wins().lock().unwrap().remove(&ev_id);
                        unsafe { PostMessageW(h, WM_CLOSE, 0, 0); }
                        return;
                    };
                    if st.hwnd != 0 && st.visible && unsafe { IsWindow(st.hwnd as HWND) != 0 } {
                        let mh = main_hwnd();
                        let parent_ok = unsafe { GetParent(st.hwnd as HWND) == mh as HWND };
                        let main_ok = mh != 0 && unsafe { IsWindow(mh as HWND) != 0 && IsWindowVisible(mh as HWND) != 0 && IsIconic(mh as HWND) == 0 };
                        if parent_ok && main_ok && unsafe { IsWindowVisible(st.hwnd as HWND) != 0 } {
                            target = st.hwnd;
                            want = true;
                            desired_owner = mh;
                            unsafe {
                                let mut tr: RECT = std::mem::zeroed();
                                if GetWindowRect(st.hwnd as HWND, &mut tr) != 0 {
                                    let m = (8.0 * scale).round() as i32;
                                    pos = (tr.right - bw - m, tr.top + m);
                                    let mut pt: POINT = std::mem::zeroed();
                                    if GetCursorPos(&mut pt) != 0 {
                                        if pt.x < tr.left || pt.x > tr.right || pt.y < tr.top || pt.y > tr.bottom {
                                            want = false;
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
                if want && target != 0 {
                    if owner != desired_owner {
                        owner = desired_owner;
                        overlay_set_owner(hwnd, owner);
                        shown = false;
                    }
                    if !shown {
                        unsafe {
                            ShowWindow(h, SW_SHOWNOACTIVATE);
                            SetWindowPos(h, std::ptr::null_mut(), pos.0, pos.1, 0, 0, SWP_NOSIZE | SWP_NOZORDER | SWP_NOACTIVATE | 0x0040);
                        }
                        shown = true;
                        last_pos = pos;
                    } else if pos != last_pos {
                        unsafe {
                            SetWindowPos(h, std::ptr::null_mut(), pos.0, pos.1, 0, 0, SWP_NOSIZE | SWP_NOZORDER | SWP_NOACTIVATE);
                        }
                        last_pos = pos;
                    }
                    let mut pt: POINT = unsafe { std::mem::zeroed() };
                    let mut pr: RECT = unsafe { std::mem::zeroed() };
                    let inside = unsafe {
                        GetCursorPos(&mut pt) != 0 && GetWindowRect(h, &mut pr) != 0
                            && pt.x >= pr.left && pt.x <= pr.right && pt.y >= pr.top && pt.y <= pr.bottom
                    };
                    if inside != hover && !press {
                        hover = inside;
                        unsafe { pad_blit(hwnd, &small_overlay_render(bw, bh, scale, hover, press, is_plus), bw, bh); }
                    }
                } else {
                    if hover || press {
                        hover = false;
                        press = false;
                        unsafe { pad_blit(hwnd, &small_overlay_render(bw, bh, scale, hover, press, is_plus), bw, bh); }
                    }
                    if shown {
                        shown = false;
                        unsafe { ShowWindow(h, SW_HIDE); }
                    }
                    last_pos = (-99999, -99999);
                }
            }
            _ => {}
        }
    });
    aux_wins().lock().unwrap().remove(&id);
}

fn hide_overlay_hwnd_by_id(id: &str) {
    let h = aux_wins().lock().unwrap().get(id).copied().unwrap_or(0);
    if h != 0 {
        unsafe { ShowWindow(h as HWND, SW_HIDE); }
    }
}

pub fn update_detach_overlay(serial: &str, hwnd: isize, visible: bool) {
    {
        let mut st = detach_states().lock().unwrap();
        st.insert(serial.to_string(), DetachState { hwnd, visible });
    }
    let id = format!("detach_{}", serial);
    if visible {
        set_detach_overlay_visible(serial, false);
    }
    hide_overlay_hwnd_by_id(&id);
}

pub fn set_detach_overlay_visible(serial: &str, visible: bool) {
    if let Some(st) = detach_states().lock().unwrap().get_mut(serial) {
        st.visible = visible;
    }
    if !visible {
        hide_overlay_hwnd_by_id(&format!("detach_{}", serial));
    }
}

pub fn close_detach_overlay(serial: &str) {
    detach_states().lock().unwrap().remove(serial);
    let id = format!("detach_{}", serial);
    let hwnd = aux_wins().lock().unwrap().remove(&id).unwrap_or(0);
    if hwnd != 0 {
        unsafe { PostMessageW(hwnd as HWND, WM_CLOSE, 0, 0); }
    }
}

pub fn open_scrcpy_plus(title: &str, serial: &str) {
    {
        let mut ps = plus_states().lock().unwrap();
        if ps.contains_key(title) {
            return;
        }
        ps.insert(title.to_string(), serial.to_string());
    }
    let id = format!("plus_{}", title);
    {
        let mut am = aux_wins().lock().unwrap();
        if am.contains_key(&id) {
            return;
        }
        am.insert(id.clone(), 0);
    }
    let id2 = id.clone();
    let t = title.to_string();
    std::thread::spawn(move || run_overlay_button(1, id2, t, String::new()));
}

pub fn close_scrcpy_plus(title: &str) {
    plus_states().lock().unwrap().remove(title);
    let id = format!("plus_{}", title);
    let hwnd = aux_wins().lock().unwrap().remove(&id).unwrap_or(0);
    if hwnd != 0 {
        unsafe { PostMessageW(hwnd as HWND, WM_CLOSE, 0, 0); }
    }
}

pub fn close_scrcpy_plus_for_serial(serial: &str) {
    let titles: Vec<String> = {
        let mut ps = plus_states().lock().unwrap();
        let keys: Vec<String> = ps.iter().filter(|(_, s)| s.as_str() == serial).map(|(k, _)| k.clone()).collect();
        for k in &keys {
            ps.remove(k);
        }
        keys
    };
    for t in titles {
        let id = format!("plus_{}", t);
        let hwnd = aux_wins().lock().unwrap().remove(&id).unwrap_or(0);
        if hwnd != 0 {
            unsafe { PostMessageW(hwnd as HWND, WM_CLOSE, 0, 0); }
        }
    }
}
