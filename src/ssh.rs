use crate::util::*;
use base64::engine::general_purpose::STANDARD as B64;
use base64::Engine;
use serde_json::{json, Value};
use sha1::{Digest as Sha1Digest, Sha1};
use ssh2::{OpenFlags, OpenType, Session};
use std::io::{Read, Write};
use std::net::{TcpStream, ToSocketAddrs};
use std::path::{Path, PathBuf};
use std::sync::mpsc::{channel, Receiver, Sender};
use std::thread;
use std::time::{Duration, Instant};
use tokio::sync::mpsc::UnboundedSender;

const STAT_CMD: &str = concat!(
    
    "echo __ONLYLINK__;",
    "hostname 2>/dev/null || uname -n;",
    "echo __OS__;",
    "( . /etc/os-release 2>/dev/null; echo \"${PRETTY_NAME}\" ) 2>/dev/null || echo Linux;",
    "echo __KERNEL__; uname -r 2>/dev/null;",
    "echo __ARCH__; uname -m 2>/dev/null;",
    "echo __UPTIME__; cut -d. -f1 /proc/uptime 2>/dev/null;",
    "echo __BOOT__; uptime -s 2>/dev/null;",
    "echo __LOAD__; cut -d' ' -f1-3 /proc/loadavg 2>/dev/null;",
    "echo __CORES__; (nproc 2>/dev/null || grep -c ^processor /proc/cpuinfo);",
    "echo __NET__; cat /proc/net/dev 2>/dev/null;",
    "echo __NETIP4__; { ip -4 -o addr show 2>/dev/null || ip -o addr show 2>/dev/null; hostname -I 2>/dev/null; };",
    "echo __NETIP6__; { ip -6 -o addr show scope global 2>/dev/null || ip -o addr show 2>/dev/null; hostname -I 2>/dev/null; };",
    "echo __CPU__; grep '^cpu' /proc/stat 2>/dev/null;",
    "echo __MEM__; grep -E '^(MemTotal|MemFree|Buffers|Cached|SReclaimable|SwapTotal|SwapFree):' /proc/meminfo 2>/dev/null;",
    "echo __DISK__; df -P -k 2>/dev/null;",
    "echo __PS__;",
    "{ if ps -o pid,args -p 1 >/dev/null 2>&1; then ",
    "    ps -eo pid,pcpu,pmem,args --sort=-pcpu 2>/dev/null || ps aux 2>/dev/null; ",
    "  else ",
    "    ps -o pid,time,vsz,rss,args 2>/dev/null || ps 2>/dev/null; ",
    "  fi; } | head -n 40;",
    "echo __END__"
);

#[derive(Clone, Debug, Default)]
pub struct ConnectCfg {
    pub host: String,
    pub port: u16,
    pub user: String,
    pub pass: String,
    pub key: String,
    pub proxytype: String,
    pub proxyhost: String,
    pub proxyport: u16,
    pub proxyuser: String,
    pub proxypass: String,
}

#[derive(Debug)]
pub enum Cmd {
    Input(Vec<u8>),
    Resize(u32, u32),
    Ls(String, bool),
    Read(String),
    Write(String, String),
    Mkdir(String),
    Rename(String, String),
    Chmod(String, u32),
    Remove(String),
    Copy(String, String, bool),
    Put(String, Vec<u8>, bool, bool),
    Get(String),
    SaveFile(String, String),
    SaveDir(String, String),
    Exists(String),
    Promote(String, String),
    RefreshStats,
    Kill(i32),
    Disconnect,
}

pub fn spawn(cfg: ConnectCfg, out: UnboundedSender<String>) -> Sender<Cmd> {
    let (tx, rx) = channel();
    thread::spawn(move || run(cfg, rx, out));
    tx
}

fn to_json(out: &UnboundedSender<String>, v: Value) {
    let _ = out.send(v.to_string());
}

fn status(out: &UnboundedSender<String>, state: &str, msg: &str) {
    to_json(
        out,
        json!({"t":"status","state":state,"msg":msg}),
    );
}

fn toast(out: &UnboundedSender<String>, msg: &str, kind: &str) {
    to_json(out, json!({"t":"toast","kind":kind,"msg":msg}));
}

fn connect_socket(cfg: &ConnectCfg) -> Result<TcpStream, String> {    let target = format!("{}:{}", cfg.host, cfg.port);
    if cfg.proxytype.is_empty() || cfg.proxytype == "none" || cfg.proxyhost.is_empty() {
        let addrs = target
            .to_socket_addrs()
            .map_err(|e| format!("无法解析主机地址：{}", e))?;
        let mut last = String::from("连接失败");
        for a in addrs {
            match TcpStream::connect_timeout(&a, Duration::from_secs(12)) {
                Ok(s) => {
                    let _ = s.set_nodelay(true);
                    return Ok(s);
                }
                Err(e) => last = format!("TCP 连接失败：{}", e),
            }
        }
        return Err(last);
    }
    let proxy_addr = format!("{}:{}", cfg.proxyhost, cfg.proxyport);
    let addrs = proxy_addr
        .to_socket_addrs()
        .map_err(|e| format!("无法解析代理地址：{}", e))?;
    let mut stream = None;
    for a in addrs {
        if let Ok(s) = TcpStream::connect_timeout(&a, Duration::from_secs(12)) {
            stream = Some(s);
            break;
        }
    }
    let mut s = stream.ok_or_else(|| "代理连接失败".to_string())?;
    let _ = s.set_read_timeout(Some(Duration::from_secs(12)));
    let _ = s.set_write_timeout(Some(Duration::from_secs(12)));
    if cfg.proxytype == "http" {
        let auth = if !cfg.proxyuser.is_empty() {
            format!(
                "Proxy-Authorization: Basic {}\r\n",
                B64.encode(format!("{}:{}", cfg.proxyuser, cfg.proxypass))
            )
        } else {
            String::new()
        };
        let req = format!(
            "CONNECT {host}:{port} HTTP/1.1\r\nHost: {host}:{port}\r\n{au}Proxy-Connection: keep-alive\r\n\r\n",
            host = cfg.host,
            port = cfg.port,
            au = auth
        );
        s.write_all(req.as_bytes())
            .map_err(|e| format!("代理握手失败：{}", e))?;
        let mut buf = Vec::new();
        let mut tmp = [0u8; 1];
        while buf.len() < 8192 {
            match s.read(&mut tmp) {
                Ok(0) => break,
                Ok(_) => {
                    buf.push(tmp[0]);
                    if buf.ends_with(b"\r\n\r\n") {
                        break;
                    }
                }
                Err(e) => return Err(format!("代理握手失败：{}", e)),
            }
        }
        let head = String::from_utf8_lossy(&buf);
        if !head.starts_with("HTTP/1.1 200") && !head.starts_with("HTTP/1.0 200") {
            return Err(format!("代理拒绝连接：{}", head.lines().next().unwrap_or("")));
        }
    } else {
        
        let auth = !cfg.proxyuser.is_empty();
        s.write_all(&[5, if auth { 2 } else { 1 }, if auth { 2 } else { 0 }])
            .map_err(|e| format!("SOCKS5 握手失败：{}", e))?;
        let mut b = [0u8; 2];
        s.read_exact(&mut b).map_err(|e| format!("SOCKS5 握手失败：{}", e))?;
        if b[0] != 5 {
            return Err("SOCKS5 代理协议错误".into());
        }
        if b[1] == 2 {
            let u = cfg.proxyuser.as_bytes();
            let p = cfg.proxypass.as_bytes();
            if u.len() > 255 || p.len() > 255 {
                return Err("SOCKS5 用户名或密码过长".into());
            }
            let mut req = vec![1, u.len() as u8];
            req.extend_from_slice(u);
            req.push(p.len() as u8);
            req.extend_from_slice(p);
            s.write_all(&req)
                .map_err(|e| format!("SOCKS5 认证失败：{}", e))?;
            let mut r = [0u8; 2];
            s.read_exact(&mut r)
                .map_err(|e| format!("SOCKS5 认证失败：{}", e))?;
            if r[1] != 0 {
                return Err("SOCKS5 用户名或密码错误".into());
            }
        } else if b[1] == 0xFF {
            return Err("SOCKS5 代理不接受认证方式".into());
        }
        let host_bytes = cfg.host.as_bytes();
        let mut req = vec![5, 1, 0];
        if let Ok(ip) = cfg.host.parse::<std::net::Ipv4Addr>() {
            req.push(1);
            req.extend_from_slice(&ip.octets());
        } else if host_bytes.len() <= 255 {
            req.push(3);
            req.push(host_bytes.len() as u8);
            req.extend_from_slice(host_bytes);
        } else {
            return Err("主机名过长".into());
        }
        req.extend_from_slice(&cfg.port.to_be_bytes());
        s.write_all(&req).map_err(|e| format!("SOCKS5 连接失败：{}", e))?;
        let mut r = [0u8; 4];
        s.read_exact(&mut r)
            .map_err(|e| format!("SOCKS5 连接失败：{}", e))?;
        if r[1] != 0 {
            return Err(format!("SOCKS5 代理返回错误码 {}", r[1]));
        }
        let skip = match r[3] {
            1 => 4,
            4 => 16,
            3 => {
                let mut n = [0u8; 1];
                s.read_exact(&mut n)
                    .map_err(|e| format!("SOCKS5 连接失败：{}", e))?;
                n[0] as usize
            }
            _ => 0,
        };
        let mut tail = vec![0u8; skip + 2];
        s.read_exact(&mut tail)
            .map_err(|e| format!("SOCKS5 连接失败：{}", e))?;
    }
    let _ = s.set_read_timeout(None);
    let _ = s.set_write_timeout(None);
    Ok(s)
}

pub fn connect_socket_for_test(cfg: &ConnectCfg) -> Result<TcpStream, String> {
    connect_socket(cfg)
}

pub fn probe_for_test(cfg: &ConnectCfg) -> Result<(), String> {
    let mut tcp = connect_socket(cfg)?;
    let _ = tcp.set_read_timeout(Some(Duration::from_secs(4)));
    let mut buf = [0u8; 64];
    match tcp.read(&mut buf) {
        Ok(n) if n >= 4 && buf[..4].eq_ignore_ascii_case(b"SSH-") => Ok(()),
        Ok(n) if n > 0 => Err("端口可达，但不是 SSH 服务".to_string()),
        Ok(_) => Err("端口可达，但未返回 SSH 握手".to_string()),
        Err(e) => Err(format!("端口可达，但读取 SSH 握手失败：{}", e)),
    }
}

pub fn authenticate(sess: &mut Session, user: &str, pass: &str, key: &str) -> Result<(), String> {
    if !pass.is_empty() {
        if sess.userauth_password(user, pass).is_ok() && sess.authenticated() {
            return Ok(());
        }
        if !key.is_empty() {
            let p = Path::new(key);
            if sess.userauth_pubkey_file(user, None, p, None).is_ok() && sess.authenticated() {
                return Ok(());
            }
        }
        return Err("身份验证失败".to_string());
    }
    if !key.is_empty() {
        let p = Path::new(key);
        if sess.userauth_pubkey_file(user, None, p, None).is_ok() && sess.authenticated() {
            return Ok(());
        }
    }
    if sess.userauth_password(user, "onlylink").is_ok() && sess.authenticated() {
        return Ok(());
    }
    if sess.userauth_password(user, "").is_ok() && sess.authenticated() {
        return Ok(());
    }
    if sess.userauth_agent(user).is_ok() && sess.authenticated() {
        return Ok(());
    }
    Err("身份验证失败".to_string())
}

fn auth(sess: &mut Session, cfg: &ConnectCfg) -> Result<(), String> {
    authenticate(sess, &cfg.user, &cfg.pass, &cfg.key)
}



pub fn set_hostkey_pref(sess: &Session) {
    let _ = sess.method_pref(
        ssh2::MethodType::HostKey,
        "ecdsa-sha2-nistp256,ssh-ed25519,rsa-sha2-512,rsa-sha2-256",
    );
}

fn open_shell(cfg: &ConnectCfg) -> Result<(Session, ssh2::Channel, String), String> {
    let tcp = connect_socket(cfg)?;
    let mut sess = Session::new().map_err(|e| e.to_string())?;
    sess.set_tcp_stream(tcp);
    set_hostkey_pref(&sess);
    sess.handshake()
        .map_err(|e| format!("SSH 握手失败：{}", e))?;
    let fp = if let Some((hk, _)) = sess.host_key() {
        let dg = Sha1::digest(hk);
        let mut s = String::from("SHA1:");
        for (i, b) in dg.iter().enumerate() {
            if i > 0 {
                s.push(':');
            }
            s.push_str(&format!("{:02x}", b));
        }
        s
    } else {
        String::new()
    };
    auth(&mut sess, cfg)?;
    let mut chan = sess
        .channel_session()
        .map_err(|e| format!("无法打开 SSH 通道：{}", e))?;
    chan.request_pty("xterm-256color", None, Some((120u32, 32u32, 0, 0)))
        .map_err(|e| format!("无法申请终端：{}", e))?;
    chan.shell()
        .map_err(|e| format!("无法启动远程 Shell：{}", e))?;
    let _ = sess.set_keepalive(true, 30);
    sess.set_blocking(false);
    Ok((sess, chan, fp))
}

fn run(cfg: ConnectCfg, rx: Receiver<Cmd>, out: UnboundedSender<String>) {
    status(&out, "connecting", "正在连接服务器…");
    let (mut sess, mut chan, fp) = match open_shell(&cfg) {
        Ok(v) => v,
        Err(e) => {
            status(&out, "error", &e);
            toast(&out, &e, "err");
            return;
        }
    };
    status(&out, "connecting", "握手完成，正在验证身份…");
    to_json(
        &out,
        json!({"t":"status","state":"live","msg":"已连接","fp":fp}),
    );

    let mut buf = vec![0u8; 16384];
    let mut last_activity = Instant::now();
    let mut last_beat = Instant::now();
    let mut last_keepalive = Instant::now();
    
    let mut last_stats = Instant::now() - Duration::from_secs(10);
    loop {
        
        for _ in 0..64 {
            match chan.read(&mut buf) {
                Ok(0) => {
                    if chan.eof() && last_activity.elapsed() > Duration::from_millis(800) {
                        crate::log("shell eof (read 0)");
                        status(&out, "closed", "连接已断开");
                        return;
                    }
                    break;
                }
                Ok(n) => {
                    last_activity = Instant::now();
                    to_json(&out, json!({"t":"pty","b":b64e(&buf[..n])}));
                }
                Err(e) => {
                    if io_would_block(&e) {
                        break;
                    }
                    status(&out, "error", &format!("读取终端失败：{}", e));
                    return;
                }
            }
        }
        
        let mut stop = false;
        loop {
            match rx.try_recv() {
                Ok(cmd) => {
                    if !handle_cmd(cmd, &mut sess, &mut chan, &out, &cfg) {
                        stop = true;
                        break;
                    }
                }
                Err(std::sync::mpsc::TryRecvError::Empty) => break,
                Err(std::sync::mpsc::TryRecvError::Disconnected) => {
                    stop = true;
                    break;
                }
            }
        }
        if stop {
            let _ = chan.send_eof();
            let _ = chan.close();
            return;
        }
        thread::sleep(Duration::from_millis(6));
        if last_stats.elapsed() > Duration::from_secs(3) {
            refresh_stats(&sess, &out);
            last_stats = Instant::now();
        }
        if last_beat.elapsed() > Duration::from_secs(5) {
            to_json(&out, json!({"t":"ping"}));
            last_beat = Instant::now();
        }
        if last_keepalive.elapsed() > Duration::from_secs(1) {
            let _ = sess.keepalive_send();
            last_keepalive = Instant::now();
        }
        if last_activity.elapsed() > Duration::from_secs(120) && chan.eof() {
            return;
        }
    }
}

fn io_would_block(e: &std::io::Error) -> bool {
    e.kind() == std::io::ErrorKind::WouldBlock
}

fn handle_cmd(
    cmd: Cmd,
    sess: &mut Session,
    chan: &mut ssh2::Channel,
    out: &UnboundedSender<String>,
    cfg: &ConnectCfg,
) -> bool {
    match cmd {
        Cmd::Input(data) => {
            let _ = chan.write_all(&data);
            let _ = chan.flush();
        }
        Cmd::Resize(c, r) => {
            let _ = chan.request_pty_size(c.max(1), r.max(1), None, None);
        }
        Cmd::Disconnect => return false,
        Cmd::Ls(path, tree) => match list_dir(sess, &path) {
            Ok(mut items) => {
                if !tree && path != "/" {
                    items.insert(
                        0,
                        json!({"n":"..","y":"d","s":0,"m":"","p":"drwxr-xr-x"}),
                    );
                }
                to_json(
                    out,
                    json!({"t": if tree {"tree"} else {"files"}, "path":path, "items":items}),
                );
            }
            Err(e) => {
                to_json(
                    out,
                    json!({"t": if tree {"tree"} else {"files"}, "path":path, "items":[], "err":e}),
                );
                toast(out, &e, "err");
            }
        },
        Cmd::Read(path) => match read_remote(sess, &path) {
            Ok(data) => to_json(
                out,
                json!({"t":"file","path":path,"text":String::from_utf8_lossy(&data).to_string()}),
            ),
            Err(e) => toast(out, &format!("读取失败：{}", e), "err"),
        },
        Cmd::Write(path, text) => match write_remote(sess, &path, text.as_bytes()) {
            Ok(_) => to_json(out, json!({"t":"saved","path":path})),
            Err(e) => toast(out, &format!("保存失败：{}", e), "err"),
        },
        Cmd::Mkdir(path) => {
            let r = with_sftp(sess, |sftp| {
                sftp.mkdir(Path::new(&path), 0o755)
                    .map_err(|e| e.to_string())
            });
            op_result(out, "mkdir", r, "已创建文件夹", &path, None);
        }
        Cmd::Rename(from, to) => {
            let r = with_sftp(sess, |sftp| {
                sftp.rename(Path::new(&from), Path::new(&to), None)
                    .map_err(|e| e.to_string())
            });
            op_result(out, "rename", r, "重命名成功", &from, Some(&to));
        }
        Cmd::Promote(from, to) => {
            let r = with_sftp(sess, |sftp| {
                let _ = sftp.unlink(Path::new(&to));
                sftp.rename(Path::new(&from), Path::new(&to), None)
                    .map_err(|e| e.to_string())
            });
            if r.is_ok() {
                to_json(out, json!({"t":"promoted","from":from,"to":to}));
            } else {
                toast(out, &format!("替换失败：{}", r.err().unwrap_or_default()), "err");
            }
        }
        Cmd::Chmod(path, mode) => {
            let r = with_sftp(sess, |sftp| {
                let st = sftp
                    .stat(Path::new(&path))
                    .map_err(|e| e.to_string())?;
                let st = ssh2::FileStat {
                    size: st.size,
                    uid: st.uid,
                    gid: st.gid,
                    perm: Some(mode),
                    atime: st.atime,
                    mtime: st.mtime,
                };
                sftp.setstat(Path::new(&path), st)
                    .map_err(|e| e.to_string())
            });
            op_result(out, "chmod", r, "权限已修改", &path, None);
        }
        Cmd::Remove(path) => {
            let is_dir = with_sftp(sess, |sftp| {
                Ok::<bool, String>(
                    sftp.stat(Path::new(&path))
                        .map(|s| s.is_dir())
                        .unwrap_or(false),
                )
            })
            .unwrap_or(false);
            let r = if is_dir {
                with_sftp(sess, |sftp| {
                    sftp.rmdir(Path::new(&path)).map_err(|e| e.to_string())
                })
            } else {
                with_sftp(sess, |sftp| {
                    sftp.unlink(Path::new(&path)).map_err(|e| e.to_string())
                })
            };
            op_result(out, "remove", r, if is_dir {"目录已删除"} else {"文件已删除"}, &path, None);
        }
        Cmd::Copy(from, to, _mode) => {
            let r = copy_remote(sess, &from, &to);
            match r {
                Ok(_) => op_result(out, "copy", Ok(()), "复制成功", &from, Some(&to)),
                Err(e) => op_result(out, "copy", Err(e), "复制失败", &from, Some(&to)),
            }
        }
        Cmd::Put(path, data, first, last) => {
            let r = put_chunk(sess, &path, &data, first);
            match r {
                Ok(size) => to_json(
                    out,
                    json!({"t":"put","path":path,"ok":1,"last":if last {1} else {0},"size":size}),
                ),
                Err(e) => to_json(
                    out,
                    json!({"t":"put","path":path,"ok":0,"last":if last {1} else {0},"msg":e}),
                ),
            }
        }
        Cmd::Get(path) => match read_remote(sess, &path) {
            Ok(mut data) => {
                let trunc = data.len() > 8 * 1024 * 1024;
                if trunc {
                    data.truncate(8 * 1024 * 1024);
                }
                to_json(
                    out,
                    json!({"t":"dl","path":path,"ok":1,"b":b64e(&data),"trunc":trunc}),
                );
            }
            Err(e) => to_json(out, json!({"t":"dl","path":path,"ok":0,"msg":e})),
        },
        Cmd::SaveFile(path, dest) => save_file(sess, out, &path, &dest),
        Cmd::SaveDir(path, dest) => save_dir(sess, out, &path, &dest),
        Cmd::Exists(path) => {
            let ex = with_sftp(sess, |sftp| {
                Ok(sftp.stat(Path::new(&path)).is_ok())
            })
            .unwrap_or(false);
            to_json(out, json!({"t":"exists","path":path,"exists":if ex {1} else {0}}));
        }
        Cmd::RefreshStats => refresh_stats(sess, out),
        Cmd::Kill(pid) => {
            sess.set_blocking(true);
            if let Ok(mut ch) = sess.channel_session() {
                let _ = ch.exec(&format!("kill -TERM {} 2>/dev/null || kill -9 {}", pid, pid));
                let mut b = [0u8; 4096];
                let _ = ch.read(&mut b);
                let _ = ch.close();
            }
            sess.set_blocking(false);
            to_json(out, json!({"t":"op","kind":"kill","ok":1,"msg":"已发送结束信号","path":pid.to_string()}));
        }
    }
    let _ = cfg;
    true
}

fn op_result(
    out: &UnboundedSender<String>,
    kind: &str,
    r: Result<(), String>,
    okmsg: &str,
    path: &str,
    to: Option<&str>,
) {
    match r {
        Ok(_) => {
            let mut v = json!({"t":"op","kind":kind,"ok":1,"msg":okmsg,"path":path});
            if let Some(t) = to {
                v["to"] = json!(t);
            }
            to_json(out, v);
        }
        Err(e) => {
            let mut v = json!({"t":"op","kind":kind,"ok":0,"msg":e,"path":path});
            if let Some(t) = to {
                v["to"] = json!(t);
            }
            to_json(out, v);
        }
    }
}

fn with_sftp<T>(
    sess: &Session,
    f: impl FnOnce(&ssh2::Sftp) -> Result<T, String>,
) -> Result<T, String> {
    sess.set_blocking(true);
    let result = match sess.sftp() {
        Ok(sftp) => f(&sftp),
        Err(e) => Err(format!("远端未开启 SFTP 子系统：{}", e)),
    };
    sess.set_blocking(false);
    result
}

fn list_dir(sess: &Session, path: &str) -> Result<Vec<Value>, String> {
    with_sftp(sess, |sftp| {
        let rd = sftp
            .readdir(Path::new(path))
            .map_err(|e| format!("目录读取失败：{}", e))?;
        let mut items = Vec::new();
        for (p, st) in rd {
            let mut name = p
                .file_name()
                .map(|s| s.to_string_lossy().to_string())
                .unwrap_or_default();
            if name.is_empty() {
                name = p.to_string_lossy().to_string();
            }
            if name == "." || name == ".." {
                continue;
            }
            let mode = st.perm.unwrap_or(0);
            let ty = if st.is_dir() {
                'd'
            } else if mode & 0o170000 == 0o120000 {
                'l'
            } else {
                'f'
            };
            items.push(json!({
                "n": name,
                "y": ty.to_string(),
                "s": st.size.unwrap_or(0),
                "p": fmt_perm(mode),
                "m": fmt_mtime(st.mtime.unwrap_or(0) as i64),
            }));
            if items.len() >= 5000 {
                break;
            }
        }
        items.sort_by(|a, b| {
            let ad = a["y"] == "d";
            let bd = b["y"] == "d";
            if ad != bd {
                return if ad { std::cmp::Ordering::Less } else { std::cmp::Ordering::Greater };
            }
            a["n"].as_str().unwrap_or("").to_lowercase().cmp(&b["n"].as_str().unwrap_or("").to_lowercase())
        });
        Ok(items)
    })
}

fn read_remote(sess: &Session, path: &str) -> Result<Vec<u8>, String> {
    with_sftp(sess, |sftp| {
        let mut f = sftp.open(Path::new(path)).map_err(|e| e.to_string())?;
        let mut data = Vec::new();
        f.read_to_end(&mut data).map_err(|e| e.to_string())?;
        if data.len() > 1024 * 1024 {
            data.truncate(1024 * 1024);
        }
        Ok(data)
    })
}

fn write_remote(sess: &Session, path: &str, data: &[u8]) -> Result<(), String> {
    with_sftp(sess, |sftp| {
        let mut f = sftp
            .create(Path::new(path))
            .map_err(|e| e.to_string())?;
        f.write_all(data).map_err(|e| e.to_string())?;
        Ok(())
    })
}

fn put_chunk(sess: &Session, path: &str, data: &[u8], first: bool) -> Result<u64, String> {
    with_sftp(sess, |sftp| {
        let flags = if first {
            OpenFlags::WRITE | OpenFlags::CREATE | OpenFlags::TRUNCATE
        } else {
            OpenFlags::WRITE | OpenFlags::CREATE | OpenFlags::APPEND
        };
        let mut f = sftp
            .open_mode(Path::new(path), flags, 0o644, OpenType::File)
            .map_err(|e| e.to_string())?;
        f.write_all(data).map_err(|e| e.to_string())?;
        f.flush().map_err(|e| e.to_string())?;
        Ok(f.stat().map(|s| s.size.unwrap_or(0)).unwrap_or(0))
    })
}

fn copy_remote(sess: &Session, from: &str, to: &str) -> Result<(), String> {
    let st = with_sftp(sess, |sftp| sftp.stat(Path::new(from)).map_err(|e| e.to_string()))?;
    if st.is_dir() {
        let _ = with_sftp(sess, |sftp| {
            sftp.mkdir(Path::new(to), 0o755)
                .map_err(|e| e.to_string())
        });
        let items = with_sftp(sess, |sftp| {
            sftp.readdir(Path::new(from)).map_err(|e| e.to_string())
        })?;
        for (p, _) in items {
            let n = p.file_name().map(|s| s.to_string_lossy().to_string()).unwrap_or_default();
            if n.is_empty() || n == "." || n == ".." {
                continue;
            }
            let a = format!("{}/{}", from.trim_end_matches('/'), n);
            let b = format!("{}/{}", to.trim_end_matches('/'), n);
            copy_remote(sess, &a, &b)?;
        }
        Ok(())
    } else {
        let data = with_sftp(sess, |sftp| {
            let mut f = sftp.open(Path::new(from)).map_err(|e| e.to_string())?;
            let mut d = Vec::new();
            f.read_to_end(&mut d).map_err(|e| e.to_string())?;
            Ok(d)
        })?;
        write_remote(sess, to, &data)
    }
}

fn expand_local(path: &str) -> String {
    let mut p = path.trim().to_string();
    if p.is_empty() {
        p = "%USERPROFILE%\\Downloads".into();
    }
    let home = std::env::var("USERPROFILE").unwrap_or_default();
    p = p.replace("%USERPROFILE%", &home);
    if p.len() == 2 && p.as_bytes()[1] == b':' {
        p.push('\\');
    }
    p
}

fn safe_name(name: &str) -> String {
    let mut s: String = name
        .chars()
        .map(|c| match c {
            '\\' | '/' | ':' | '*' | '?' | '"' | '<' | '>' | '|' => '_',
            c if (c as u32) < 32 => '_',
            c => c,
        })
        .collect();
    s = s.trim_matches(|c| c == ' ' || c == '.').to_string();
    if s.is_empty() {
        s = "download.bin".into();
    }
    s
}

fn save_file(sess: &Session, out: &UnboundedSender<String>, path: &str, dest: &str) {
    let base = expand_local(dest);
    let name = safe_name(path.rsplit('/').next().unwrap_or(path));
    let local = PathBuf::from(&base).join(&name);
    let _ = std::fs::create_dir_all(&base);
    let temp = local.with_extension("onlylink-part");
    let result = (|| -> Result<u64, String> {
        let mut f = with_sftp(sess, |sftp| {
            sftp.open(Path::new(path)).map_err(|e| e.to_string())
        })?;
        let mut w = std::fs::File::create(&temp).map_err(|e| e.to_string())?;
        let mut buf = vec![0u8; 65536];
        let mut total = 0u64;
        loop {
            let n = f.read(&mut buf).map_err(|e| e.to_string())?;
            if n == 0 {
                break;
            }
            w.write_all(&buf[..n]).map_err(|e| e.to_string())?;
            total += n as u64;
            if total % (1024 * 1024) < 65536 {
                to_json(
                    out,
                    json!({"t":"dlprog","path":path,"size":total,"total":0}),
                );
            }
        }
        drop(w);
        std::fs::rename(&temp, &local).map_err(|e| e.to_string())?;
        Ok(total)
    })();
    match result {
        Ok(size) => to_json(
            out,
            json!({"t":"dlfile","path":path,"ok":1,"msg":format!("已保存到 {}", local.display()),
                "local":local.to_string_lossy(),"dir":base,"size":size}),
        ),
        Err(e) => {
            let _ = std::fs::remove_file(&temp);
            to_json(out, json!({"t":"dlfile","path":path,"ok":0,"msg":e}));
        }
    }
}

fn save_dir(sess: &Session, out: &UnboundedSender<String>, path: &str, dest: &str) {
    let base = expand_local(dest);
    let name = safe_name(path.rsplit('/').next().unwrap_or(path));
    let root = PathBuf::from(&base).join(&name);
    let _ = std::fs::create_dir_all(&root);
    let result = copy_dir_local(sess, path, &root);
    match result {
        Ok((files, bytes)) => to_json(
            out,
            json!({"t":"dlfile","kind":"dir","path":path,"ok":1,
                "msg":format!("已保存 {} 个文件到 {}", files, root.display()),
                "local":root.to_string_lossy(),"dir":base,"size":bytes}),
        ),
        Err(e) => to_json(out, json!({"t":"dlfile","kind":"dir","path":path,"ok":0,"msg":e})),
    }
}

fn copy_dir_local(sess: &Session, remote: &str, local: &Path) -> Result<(u64, u64), String> {
    std::fs::create_dir_all(local).map_err(|e| e.to_string())?;
    let items = with_sftp(sess, |sftp| {
        sftp.readdir(Path::new(remote)).map_err(|e| e.to_string())
    })?;
    let mut files = 0u64;
    let mut bytes = 0u64;
    for (p, st) in items {
        let n = p.file_name().map(|s| s.to_string_lossy().to_string()).unwrap_or_default();
        if n.is_empty() || n == "." || n == ".." {
            continue;
        }
        let r = format!("{}/{}", remote.trim_end_matches('/'), n);
        let l = local.join(safe_name(&n));
        if st.is_dir() {
            let (f, b) = copy_dir_local(sess, &r, &l)?;
            files += f;
            bytes += b;
        } else {
            let data = with_sftp(sess, |sftp| {
                let mut f = sftp.open(Path::new(&r)).map_err(|e| e.to_string())?;
                let mut d = Vec::new();
                f.read_to_end(&mut d).map_err(|e| e.to_string())?;
                Ok(d)
            })?;
            std::fs::write(&l, &data).map_err(|e| e.to_string())?;
            files += 1;
            bytes += data.len() as u64;
        }
    }
    Ok((files, bytes))
}

struct StatsPrev {
    total: u64,
    idle: u64,
    user: u64,
    sys: u64,
    io: u64,
    core_total: [u64; 64],
    core_idle: [u64; 64],
    ncore: usize,
    net_rx: u64,
    net_tx: u64,
    net_ms: u128,
    if_rx: Vec<(String, u64, u64)>,
}

impl Default for StatsPrev {
    fn default() -> Self {
        Self {
            total: 0,
            idle: 0,
            user: 0,
            sys: 0,
            io: 0,
            core_total: [0; 64],
            core_idle: [0; 64],
            ncore: 0,
            net_rx: 0,
            net_tx: 0,
            net_ms: 0,
            if_rx: Vec::new(),
        }
    }
}

#[derive(Default)]
struct RawStats {
    host: String,
    os: String,
    kernel: String,
    arch: String,
    boot: String,
    cores: i32,
    uptime: f64,
    load: [f64; 3],
    cpu: [u64; 8],
    per_core: Vec<[u64; 8]>,
    mem: std::collections::HashMap<String, f64>,
    disks: Vec<(String, String, f64, f64, f64)>,
    procs: Vec<(i32, f64, f64, String)>,
    ifs: Vec<(String, u64, u64)>,
    ip4: Vec<String>,
    ip6: Vec<String>,
    if_ip: Vec<(String, Vec<String>, Vec<String>)>,
}

fn refresh_stats(sess: &Session, out: &UnboundedSender<String>) {
    
    let t0 = Instant::now();
    let _ = with_sftp(sess, |sftp| Ok(sftp.stat(Path::new("/")).is_ok()));
    let lat = t0.elapsed().as_millis().min(999) as i64;

    sess.set_blocking(true);
    let mut ch = match sess.channel_session() {
        Ok(c) => c,
        Err(e) => {
            sess.set_blocking(false);
            crate::log(&format!("stats: 打开通道失败 {e}"));
            return;
        }
    };
    if let Err(e) = ch.exec(STAT_CMD) {
        sess.set_blocking(false);
        crate::log(&format!("stats: exec 失败 {e}"));
        return;
    }
    sess.set_blocking(false);
    let mut buf = vec![0u8; 8192];
    let mut data = Vec::new();
    let start = Instant::now();
    while start.elapsed() < Duration::from_millis(1200) && data.len() < 64 * 1024 {
        if data.len() >= 7 && data.windows(7).any(|w| w == b"__END__") {
            break;
        }
        match ch.read(&mut buf) {
            Ok(0) => break,
            Ok(n) => data.extend_from_slice(&buf[..n]),
            Err(e) => {
                if io_would_block(&e) {
                    thread::sleep(Duration::from_millis(4));
                } else {
                    break;
                }
            }
        }
    }
    let _ = ch.close();
    sess.set_blocking(false);
    let raw = parse_stats(&String::from_utf8_lossy(&data));
    if raw.host.is_empty() && raw.mem.is_empty() && raw.procs.is_empty() {
        let head: String = String::from_utf8_lossy(&data).chars().take(160).collect();
        crate::log(&format!("stats: 解析为空，收到 {} 字节：{:?}", data.len(), head));
        return;
    }
    let state = PREV.with(|p| {
        let mut p = p.borrow_mut();
        let d = build_stats(&raw, &mut p, lat);
        d
    });
    if let Some(v) = state {
        to_json(out, v);
    }
}

thread_local! {
    static PREV: std::cell::RefCell<StatsPrev> = std::cell::RefCell::new(StatsPrev::default());
}

fn parse_stats(text: &str) -> RawStats {
    let mut st = RawStats::default();
    let mut sect = 0;
    for line in text.lines() {
        let line = line.trim_end_matches(['\r', ' ', '\t']);
        match line {
            "__ONLYLINK__" => sect = 1,
            "__OS__" => sect = 2,
            "__KERNEL__" => sect = 3,
            "__UPTIME__" => sect = 4,
            "__LOAD__" => sect = 5,
            "__CORES__" => sect = 6,
            "__CPU__" => sect = 7,
            "__MEM__" => sect = 8,
            "__DISK__" => sect = 9,
            "__PS__" => sect = 10,
            "__NET__" => sect = 11,
            "__NETIP4__" => sect = 12,
            "__NETIP6__" => sect = 13,
            "__ARCH__" => sect = 14,
            "__BOOT__" => sect = 15,
            "__END__" => sect = 0,
            _ if line.is_empty() => {}
            _ => match sect {
                1 if st.host.is_empty() => st.host = line.to_string(),
                2 if st.os.is_empty() => st.os = line.to_string(),
                3 if st.kernel.is_empty() => st.kernel = line.to_string(),
                4 if st.uptime == 0.0 => st.uptime = line.parse().unwrap_or(0.0),
                5 => {
                    let p: Vec<&str> = line.split_whitespace().collect();
                    for i in 0..3.min(p.len()) {
                        st.load[i] = p[i].parse().unwrap_or(0.0);
                    }
                }
                6 => st.cores = line.parse().unwrap_or(0),
                7 => {
                    let p: Vec<&str> = line.split_whitespace().collect();
                    if !p.is_empty() && p[0] == "cpu" {
                        for i in 0..8.min(p.len().saturating_sub(1)) {
                            st.cpu[i] = p[i + 1].parse().unwrap_or(0);
                        }
                    } else if p.len() >= 2 && p[0].starts_with("cpu") {
                        let ci: usize = p[0][3..].parse().unwrap_or(usize::MAX);
                        if ci < 64 {
                            while st.per_core.len() <= ci {
                                st.per_core.push([0; 8]);
                            }
                            for i in 0..8.min(p.len().saturating_sub(1)) {
                                st.per_core[ci][i] = p[i + 1].parse().unwrap_or(0);
                            }
                        }
                    }
                }
                8 => {
                    if let Some((k, v)) = line.split_once(':') {
                        if let Ok(v) = v.trim().split_whitespace().next().unwrap_or("0").parse() {
                            st.mem.insert(k.trim().to_string(), v);
                        }
                    }
                }
                9 => {
                    let p: Vec<&str> = line.split_whitespace().collect();
                    if p.len() >= 6 && p[4].ends_with('%') && p[0] != "Filesystem" {
                        let blocks: f64 = p[1].parse().unwrap_or(0.0);
                        let used: f64 = p[2].parse().unwrap_or(0.0);
                        let pct: f64 = p[4].trim_end_matches('%').parse().unwrap_or(0.0);
                        let mut mnt = p[5].to_string();
                        if p.len() > 6 {
                            mnt = p[5..].join(" ");
                        }
                        st.disks.push((p[0].into(), mnt, blocks, used, pct));
                    }
                }
                10 => {
                    if line.starts_with("PID") || line.starts_with("USER") {
                        continue;
                    }
                    let p: Vec<&str> = line.split_whitespace().collect();
                    if p.len() >= 4 {
                        if let Ok(pid) = p[0].parse::<i32>() {
                            let cpu = p[1].parse::<f64>().unwrap_or(0.0);
                            let mem = p[2].parse::<f64>().unwrap_or(0.0);
                            let cmd = p[3..].join(" ");
                            st.procs.push((pid, cpu, mem, cmd));
                        }
                    }
                }
                11 => {
                    if let Some((nm, rest)) = line.split_once(':') {
                        let name = nm.trim().to_string();
                        if name == "lo" {
                            continue;
                        }
                        let vals: Vec<&str> = rest.split_whitespace().collect();
                        if vals.len() >= 16 {
                            let rx: u64 = vals[0].parse().unwrap_or(0);
                            let tx: u64 = vals[8].parse().unwrap_or(0);
                            st.ifs.push((name, rx, tx));
                        }
                    }
                }
                12 | 13 => parse_ip_line(line, &mut st, sect == 13),
                14 if st.arch.is_empty() => st.arch = line.to_string(),
                15 if st.boot.is_empty() => st.boot = line.to_string(),
                _ => {}
            },
        }
    }
    st
}

fn parse_ip_line(line: &str, st: &mut RawStats, v6: bool) {
    let tokens: Vec<&str> = line.split_whitespace().collect();
    if tokens.is_empty() {
        return;
    }
    let mut iface: Option<String> = None;
    let mut ips: Vec<String> = Vec::new();
    for (i, t) in tokens.iter().enumerate() {
        if t == &"inet" || t == &"inet6" {
            if let Some(ip) = tokens.get(i + 1) {
                let ip = ip.split('/').next().unwrap_or(ip).to_string();
                if (v6 && ip.contains(':')) || (!v6 && ip.parse::<std::net::Ipv4Addr>().is_ok()) {
                    ips.push(ip);
                }
            }
        }
    }
    if tokens.len() >= 3 && tokens[1].eq_ignore_ascii_case("eth0") {
        iface = Some(tokens[1].to_string());
    }
    if tokens.len() >= 2 && tokens[1].contains(':') {
        iface = Some(tokens[1].trim_end_matches(':').to_string());
    }
    if iface.is_none() && tokens.len() >= 2 && (tokens[1].starts_with("eth") || tokens[1].starts_with("en")) {
        iface = Some(tokens[1].to_string());
    }
    if ips.is_empty() {
        for t in &tokens {
            let ip = t.split('/').next().unwrap_or(t);
            if (v6 && ip.contains(':')) || (!v6 && ip.parse::<std::net::Ipv4Addr>().is_ok()) {
                ips.push(ip.to_string());
            }
        }
    }
    for ip in ips {
        if v6 {
            if !st.ip6.contains(&ip) {
                st.ip6.push(ip.clone());
            }
        } else if !st.ip4.contains(&ip) {
            st.ip4.push(ip.clone());
        }
        if let Some(nm) = &iface {
            if let Some(e) = st.if_ip.iter_mut().find(|x| &x.0 == nm) {
                if v6 {
                    e.2.push(ip);
                } else {
                    e.1.push(ip);
                }
            } else {
                st.if_ip.push((
                    nm.clone(),
                    if v6 { vec![] } else { vec![ip.clone()] },
                    if v6 { vec![ip] } else { vec![] },
                ));
            }
        }
    }
}

fn build_stats(raw: &RawStats, prev: &mut StatsPrev, lat: i64) -> Option<Value> {
    let total: u64 = raw.cpu.iter().sum();
    let idle = raw.cpu[3] + raw.cpu[4];
    let user = raw.cpu[0];
    let sys = raw.cpu[1] + raw.cpu[2];
    let io = raw.cpu[4];
    let mut pct = 0.0;
    let mut pus = 0.0;
    let mut psy = 0.0;
    let mut pio = 0.0;
    if prev.total > 0 && total > prev.total {
        let dt = (total - prev.total) as f64;
        pct = (1.0 - (idle.saturating_sub(prev.idle)) as f64 / dt) * 100.0;
        pus = user.saturating_sub(prev.user) as f64 / dt * 100.0;
        psy = sys.saturating_sub(prev.sys) as f64 / dt * 100.0;
        pio = io.saturating_sub(prev.io) as f64 / dt * 100.0;
    }
    pct = pct.clamp(0.0, 100.0);
    pus = pus.max(0.0);
    psy = psy.max(0.0);
    pio = pio.max(0.0);

    let mut per_core = Vec::new();
    for (i, c) in raw.per_core.iter().enumerate().take(64) {
        let ct: u64 = c.iter().sum();
        let ci = c[3] + c[4];
        let mut p = 0.0;
        if i < prev.ncore && prev.core_total[i] > 0 && ct > prev.core_total[i] {
            let dt = (ct - prev.core_total[i]) as f64;
            p = (1.0 - ci.saturating_sub(prev.core_idle[i]) as f64 / dt) * 100.0;
        }
        p = p.clamp(0.0, 100.0);
        per_core.push((p * 10.0).round() / 10.0);
    }
    for i in 0..raw.per_core.len().min(64) {
        prev.core_total[i] = raw.per_core[i].iter().sum();
        prev.core_idle[i] = raw.per_core[i][3] + raw.per_core[i][4];
    }
    prev.ncore = raw.per_core.len().min(64);
    prev.total = total;
    prev.idle = idle;
    prev.user = user;
    prev.sys = sys;
    prev.io = io;

    let mem_total = *raw.mem.get("MemTotal").unwrap_or(&0.0);
    let mem_free = *raw.mem.get("MemFree").unwrap_or(&0.0);
    let buffers = *raw.mem.get("Buffers").unwrap_or(&0.0);
    let cached = *raw.mem.get("Cached").unwrap_or(&0.0);
    let sreclaim = *raw.mem.get("SReclaimable").unwrap_or(&0.0);
    let swap_total = *raw.mem.get("SwapTotal").unwrap_or(&0.0);
    let swap_free = *raw.mem.get("SwapFree").unwrap_or(&0.0);
    let cache = buffers + cached + sreclaim;
    let used = (mem_total - mem_free - cache).max(0.0).min(mem_total);

    let now = now_ms();
    let mut rx_s = 0.0;
    let mut tx_s = 0.0;
    let total_rx: u64 = raw.ifs.iter().map(|x| x.1).sum();
    let total_tx: u64 = raw.ifs.iter().map(|x| x.2).sum();
    if prev.net_ms > 0 && now > prev.net_ms {
        let dt = (now - prev.net_ms) as f64 / 1000.0;
        if total_rx >= prev.net_rx {
            rx_s = (total_rx - prev.net_rx) as f64 / dt;
        }
        if total_tx >= prev.net_tx {
            tx_s = (total_tx - prev.net_tx) as f64 / dt;
        }
    }
    prev.net_rx = total_rx;
    prev.net_tx = total_tx;
    prev.net_ms = now;
    let mut ifaces = Vec::new();
    for (nm, rx, tx) in raw.ifs.iter().take(16) {
        let (irx, itx) = prev
            .if_rx
            .iter()
            .find(|x| &x.0 == nm)
            .map(|x| (x.1, x.2))
            .unwrap_or((*rx, *tx));
        let r = if *rx >= irx { (*rx - irx) as f64 / 1.0 } else { 0.0 };
        let t = if *tx >= itx { (*tx - itx) as f64 / 1.0 } else { 0.0 };
        let ip = raw.if_ip.iter().find(|x| &x.0 == nm);
        ifaces.push(json!({
            "name": nm,
            "rx": r.max(0.0), "tx": t.max(0.0),
            "ipv4": ip.map(|x| x.1.clone()).unwrap_or_default(),
            "ipv6": ip.map(|x| x.2.clone()).unwrap_or_default(),
        }));
    }
    prev.if_rx = raw.ifs.iter().take(16).map(|x| (x.0.clone(), x.1, x.2)).collect();

    let iface = raw.ifs.first().map(|x| x.0.clone()).unwrap_or_default();
    let disks: Vec<Value> = raw.disks.iter().map(|(fs, mnt, size, used, p)| json!({
        "fs":fs,"mnt":mnt,"size":size,"used":used,"pct":p
    })).collect();
    let procs: Vec<Value> = raw.procs.iter().take(28).map(|(pid, cpu, mem, cmd)| json!({
        "pid":pid,"cpu":cpu,"mem":mem,"cmd":cmd
    })).collect();

    Some(json!({"t":"stats","d":{
        "host":raw.host,"os":raw.os,"kernel":raw.kernel,"arch":raw.arch,"boot":raw.boot,
        "cores": if raw.cores > 0 {raw.cores} else {1},
        "uptime":raw.uptime,
        "lat":lat,
        "load":[raw.load[0],raw.load[1],raw.load[2]],
        "cpu":{"pct":pct,"user":pus,"sys":psy,"iowait":pio},
        "perCore":per_core,
        "mem":{"total":mem_total,"used":used,"cache":cache,"swapTotal":swap_total,"swapUsed":(swap_total-swap_free).max(0.0)},
        "net":{"rx":rx_s.max(0.0),"tx":tx_s.max(0.0)},
        "iface":iface,
        "ipv4":raw.ip4,"ipv6":raw.ip6,
        "ifaces":ifaces,
        "disks":disks,
        "procs":procs
    }}))
}

#[cfg(test)]
mod tests {
    use super::*;

    const SAMPLE: &str = r#"__ONLYLINK__
Kwort
__OS__
Kwort 4.0
__KERNEL__
6.1.0-kwort
__UPTIME__
345600
__LOAD__
0.12 0.07 0.60
__CORES__
4
__CPU__
cpu  120000 200 30000 400000 500 0 200 0 0 0
cpu0 30000 50 7500 100000 120 0 50 0 0 0
cpu1 30000 50 7500 100000 120 0 50 0 0 0
cpu2 30000 50 7500 100000 120 0 50 0 0 0
cpu3 30000 50 7500 100000 140 0 50 0 0 0
__MEM__
MemTotal:        2023000 kB
MemFree:         1500000 kB
Buffers:           20000 kB
Cached:           300000 kB
SReclaimable:      10000 kB
SwapTotal:        512000 kB
SwapFree:         500000 kB
__DISK__
Filesystem     1024-blocks    Used Available Capacity Mounted on
/dev/mmcblk0p2     995000  230000    715000      24% /
__PS__
  PID %CPU %MEM COMMAND
    1  0.0  0.4 init
  512  1.2  2.1 /usr/sbin/sshd -D
__NET__
Inter-|   Receive                                                |  Transmit
    lo:  120000    1200    0    0    0     0          0         0   120000    1200    0    0    0     0       0          0
  eth0: 8800000    8000    0    0    0     0          0         0  1700000    3000    0    0    0     0       0          0
__NETIP4__
2: eth0    inet 192.168.2.4/24 brd 192.168.2.255 scope global eth0
__NETIP6__
__ARCH__
aarch64
__BOOT__
2026-12-10 09:00:00
__END__
"#;

    #[test]
    fn parses_linux_stats() {
        let raw = parse_stats(SAMPLE);
        assert_eq!(raw.host, "Kwort");
        assert_eq!(raw.os, "Kwort 4.0");
        assert_eq!(raw.kernel, "6.1.0-kwort");
        assert_eq!(raw.arch, "aarch64");
        assert_eq!(raw.cores, 4);
        assert!(raw.uptime > 0.0);
        assert!(raw.load[0] > 0.0);
        assert!(raw.mem.get("MemTotal").copied().unwrap_or(0.0) > 0.0);
        assert_eq!(raw.disks.len(), 1);
        assert_eq!(raw.procs.len(), 2);
        assert_eq!(raw.ifs.len(), 1);
        assert_eq!(raw.ifs[0].0, "eth0");
        assert!(raw.ip4.contains(&"192.168.2.4".to_string()));
    }

    #[test]
    fn builds_stats_payload() {
        let raw = parse_stats(SAMPLE);
        let mut prev = StatsPrev::default();
        let v = build_stats(&raw, &mut prev, 12).expect("stats payload");
        assert_eq!(v["t"], "stats");
        assert_eq!(v["d"]["host"], "Kwort");
        assert!(v["d"]["mem"]["total"].as_f64().unwrap() > 0.0);
        assert!(v["d"]["disks"].as_array().unwrap().len() == 1);
        assert!(v["d"]["procs"].as_array().unwrap().len() == 2);
        assert!(v["d"]["cpu"]["pct"].as_f64().is_some());
    }

    #[test]
    fn parses_real_world_sample() {
        let path = match std::env::var("ONLYLINK_STATS_SAMPLE") {
            Ok(p) => p,
            Err(_) => return,
        };
        let text = std::fs::read_to_string(&path).expect("读取样本");
        let raw = parse_stats(&text);
        println!(
            "host={} os={} kernel={} cores={} mem={} disks={} procs={} ifs={} ip4={:?}",
            raw.host,
            raw.os,
            raw.kernel,
            raw.cores,
            raw.mem.len(),
            raw.disks.len(),
            raw.procs.len(),
            raw.ifs.len(),
            raw.ip4
        );
        assert!(!raw.host.is_empty());
        assert!(!raw.mem.is_empty());
        assert!(!raw.disks.is_empty());
        assert!(!raw.procs.is_empty());
        let mut prev = StatsPrev::default();
        let v = build_stats(&raw, &mut prev, 7).expect("payload");
        println!("{}", serde_json::to_string_pretty(&v).unwrap());
    }
}
