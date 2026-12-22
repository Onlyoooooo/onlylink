use std::path::{Path, PathBuf};
use std::process::Command;

fn run(program: &str, args: &[&str]) {
    run_in(program, args, None)
}

fn run_in(program: &str, args: &[&str], cwd: Option<&Path>) {
    let mut cmd = Command::new(program);
    cmd.args(args);
    if let Some(dir) = cwd {
        cmd.current_dir(dir);
    }
    let out = cmd
        .output()
        .unwrap_or_else(|e| panic!("[build] 无法执行 {program}: {e}"));
    if !out.status.success() {
        panic!(
            "[build] {program} 失败（{:?}）：\n{}{}",
            args,
            String::from_utf8_lossy(&out.stdout),
            String::from_utf8_lossy(&out.stderr)
        );
    }
}

fn main() {
    let root = std::env::var("CARGO_MANIFEST_DIR").unwrap_or_else(|_| ".".to_string());
    let libdir = Path::new(&root).join("lib");
    let lib = libdir.join("libsshlink_security.a");
    let seal = Path::new(&root).join("ui").join("seal.min.js");

    if !lib.exists() {
        panic!(
            "\n[build] 缺少闭源安全模块成品：lib/libsshlink_security.a\n\
             请将提供的 libsshlink_security.a 放入 lib/ 目录后再编译（该模块不开源，仅提供二进制成品）。\n"
        );
    }
    if !seal.exists() {
        panic!(
            "\n[build] 缺少闭源安全模块成品：ui/seal.min.js\n\
             请将提供的 seal.min.js 放入 ui/ 目录后再编译（该模块不开源，仅提供二进制成品）。\n"
        );
    }

    println!("cargo:rustc-link-search=native={}", libdir.display());
    println!("cargo:rustc-link-lib=static=sshlink_security");

    let loader = libdir.join("WebView2Loader.dll");
    let shim_src = Path::new(&root).join("native").join("wv2shim.c");
    if loader.exists() && shim_src.exists() {
        let out_dir = PathBuf::from(std::env::var("OUT_DIR").unwrap());
        let bin = out_dir.join("wv2loader.bin");
        let blob = out_dir.join("wv2blob.o");
        let obj = out_dir.join("wv2shim.o");
        let ar = out_dir.join("libwv2shim.a");
        let gcc = option_env!("WV2_CC").unwrap_or("gcc");
        let ld = option_env!("WV2_LD").unwrap_or("ld");
        let ar_tool = option_env!("WV2_AR").unwrap_or("ar");

        std::fs::copy(&loader, &bin).expect("[build] 复制 WebView2Loader.dll 失败");
        
        run_in(
            ld,
            &["-r", "-b", "binary", "-o", "wv2blob.o", "wv2loader.bin"],
            Some(&out_dir),
        );
        run(
            gcc,
            &[
                "-O2",
                "-c",
                shim_src.to_str().unwrap(),
                "-o",
                obj.to_str().unwrap(),
            ],
        );
        if ar.exists() {
            let _ = std::fs::remove_file(&ar);
        }
        run(
            ar_tool,
            &[
                "crs",
                ar.to_str().unwrap(),
                obj.to_str().unwrap(),
                blob.to_str().unwrap(),
            ],
        );

        println!("cargo:rustc-link-search=native={}", out_dir.display());
        println!("cargo:rustc-link-lib=static=wv2shim");
        for f in [
            "CreateCoreWebView2Environment",
            "CreateCoreWebView2EnvironmentWithOptions",
            "GetAvailableCoreWebView2BrowserVersionString",
            "GetAvailableCoreWebView2BrowserVersionStringWithOptions",
            "CompareBrowserVersions",
        ] {
            println!("cargo:rustc-link-arg=-Wl,--wrap={f}");
        }
        println!("cargo:rerun-if-changed=lib/WebView2Loader.dll");
        println!("cargo:rerun-if-changed=native/wv2shim.c");
    } else {
        println!("cargo:warning=未找到 lib/WebView2Loader.dll 或 native/wv2shim.c，exe 将依赖同目录的 WebView2Loader.dll");
    }

    let assets = Path::new(&root).join("assets");
    let rc = assets.join("app.rc");
    let ico = assets.join("app-icon.ico");
    if rc.exists() && ico.exists() {
        let out_dir = PathBuf::from(std::env::var("OUT_DIR").unwrap());
        let res = out_dir.join("app_icon.res.o");
        let windres = option_env!("RC").unwrap_or("windres");
        run(
            windres,
            &[
                rc.to_str().unwrap(),
                "-O",
                "coff",
                "-o",
                res.to_str().unwrap(),
            ],
        );
        println!("cargo:rustc-link-arg={}", res.display());
        println!("cargo:rerun-if-changed=assets/app.rc");
        println!("cargo:rerun-if-changed=assets/app-icon.ico");
    } else {
        println!("cargo:warning=未找到 assets/app.rc 或 assets/app-icon.ico，exe 将没有应用图标");
    }

    println!("cargo:rerun-if-changed=lib/libsshlink_security.a");
    println!("cargo:rerun-if-changed=ui/seal.min.js");
    println!("cargo:rerun-if-changed=ui");
}