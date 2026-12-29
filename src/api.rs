

use crate::util::now_ms;
use serde_json::{json, Map, Value};
use std::path::PathBuf;
use std::sync::{Arc, Mutex};

pub type Api = Arc<Mutex<ApiState>>;

const SNAP_MAX: usize = 256 * 1024;
const ACT_MAX: usize = 32;
const ACT_TTL: u128 = 120_000;
const ADB_OP_KEYS: &[&str] = &[
    "adbShell",
    "adbApp",
    "adbFile",
    "adbProcess",
    "adbInput",
    "adbScreenshot",
    "adbReboot",
    "adbBackup",
    "adbScreen",
    "adbRecord",
];

#[derive(Clone)]
pub struct Act {
    pub id: i64,
    pub action: String,
    pub session: i64,
    pub text: String,
    pub password: String,
    pub kind: String,
    pub host: String,
    pub user: String,
    pub name: String,
    pub com: String,
    pub port: i64,
    pub baud: i64,
    pub done: bool,
    pub ok: bool,
    pub message: String,
    pub ts: u128,
}

pub struct ApiState {
    pub cfg: Value,
    pub snap: Option<Value>,
    pub snap_ms: u128,
    pub acts: Vec<Act>,
    pub seq: i64,
    pub port: u16,
}

fn dir() -> PathBuf {
    let base = std::env::var("LOCALAPPDATA")
        .or_else(|_| std::env::var("APPDATA"))
        .unwrap_or_else(|_| ".".into());
    PathBuf::from(base).join("ONLYLINK")
}

fn cfg_path() -> PathBuf {
    dir().join("api.json")
}

fn ep_path() -> PathBuf {
    dir().join("api-endpoint.json")
}

fn rand_hex(n: usize) -> String {
    use rand::Rng;
    let mut rng = rand::thread_rng();
    let mut s = String::with_capacity(n * 2);
    for _ in 0..n {
        s.push_str(&format!("{:02x}", rng.gen::<u8>()));
    }
    s
}

fn defaults(port: u16) -> Value {
    json!({
        "enabled": false,
        "rev": 4,
        "view": true,
        "control": false,
        "reconnect": false,
        "command": false,
        "resetPassword": false,
        "create": false,
        "open": false,
        "delete": false,
        "serialView": true,
        "serialControl": false,
        "serialReconnect": false,
        "serialCommand": false,
        "serialClearLog": false,
        "serialCreate": false,
        "serialOpen": false,
        "serialDelete": false,
        "adbView": true,
        "adbControl": false,
        "adbReconnect": false,
        "adbShell": false,
        "adbApp": false,
        "adbFile": false,
        "adbProcess": false,
        "adbInput": false,
        "adbScreenshot": false,
        "adbReboot": false,
        "adbBackup": false,
        "adbScreen": false,
        "adbRecord": false,
        "adbCreate": false,
        "adbOpen": false,
        "adbDelete": false,
        "port": port,
        "token": ""
    })
}

fn bv(v: &Value, k: &str, def: bool) -> bool {
    match v.get(k) {
        Some(Value::Bool(b)) => *b,
        Some(Value::Number(n)) => n.as_i64().unwrap_or(0) != 0,
        Some(Value::String(s)) => s == "1" || s == "true",
        _ => def,
    }
}

impl ApiState {
    pub fn new(port: u16) -> Self {
        let mut cfg = defaults(port);
        let path = cfg_path();
        let mut legacy_cfg = true;
        let mut has_adb_view = false;
        if let Ok(text) = std::fs::read_to_string(&path) {
            if let Ok(old) = serde_json::from_str::<Value>(&text) {
                if let Some(obj) = old.as_object() {
                    if obj.contains_key("rev") {
                        legacy_cfg = false;
                    }
                    for (k, v) in obj {
                        if k == "port" {
                            continue;
                        }
                        if k == "adbView" {
                            has_adb_view = true;
                        }
                        cfg[k] = v.clone();
                    }
                }
            }
        }
        if !bv(&cfg, "adbView", true) {
            for k in ADB_OP_KEYS {
                cfg[*k] = json!(false);
            }
        }
        
        if legacy_cfg {
            cfg["enabled"] = json!(false);
        }
        cfg["rev"] = json!(4);
        
        if !cfg.get("serialView").is_some() || cfg["serialView"].is_null() {
            cfg["serialView"] = json!(bv(&cfg, "view", true));
        }
        if !has_adb_view || !cfg.get("adbView").is_some() || cfg["adbView"].is_null() {
            cfg["adbView"] = json!(bv(&cfg, "view", true));
        }
        let tok = cfg
            .get("token")
            .and_then(|x| x.as_str())
            .unwrap_or("")
            .to_string();
        if tok.len() < 8 {
            cfg["token"] = json!(rand_hex(16));
        }
        let st = ApiState {
            cfg,
            snap: None,
            snap_ms: 0,
            acts: Vec::new(),
            seq: 0,
            port,
        };
        st.save();
        st.write_endpoint();
        st
    }

    pub fn token(&self) -> String {
        self.cfg
            .get("token")
            .and_then(|x| x.as_str())
            .unwrap_or("")
            .to_string()
    }

    pub fn cfg_json(&self, with_token: bool) -> Value {
        json!({
            "enabled": bv(&self.cfg, "enabled", true),
            "view": bv(&self.cfg, "view", true),
            "control": bv(&self.cfg, "control", false),
            "reconnect": bv(&self.cfg, "reconnect", false),
            "command": bv(&self.cfg, "command", false),
            "resetPassword": bv(&self.cfg, "resetPassword", false),
            "create": bv(&self.cfg, "create", false),
            "open": bv(&self.cfg, "open", false),
            "delete": bv(&self.cfg, "delete", false),
            "serialView": bv(&self.cfg, "serialView", true),
            "serialControl": bv(&self.cfg, "serialControl", false),
            "serialReconnect": bv(&self.cfg, "serialReconnect", false),
            "serialCommand": bv(&self.cfg, "serialCommand", false),
            "serialClearLog": bv(&self.cfg, "serialClearLog", false),
            "serialCreate": bv(&self.cfg, "serialCreate", false),
            "serialOpen": bv(&self.cfg, "serialOpen", false),
            "serialDelete": bv(&self.cfg, "serialDelete", false),
            "adbView": bv(&self.cfg, "adbView", true),
            "adbControl": bv(&self.cfg, "adbControl", false),
            "adbReconnect": bv(&self.cfg, "adbReconnect", false),
            "adbShell": bv(&self.cfg, "adbShell", false),
            "adbApp": bv(&self.cfg, "adbApp", false),
            "adbFile": bv(&self.cfg, "adbFile", false),
            "adbProcess": bv(&self.cfg, "adbProcess", false),
            "adbInput": bv(&self.cfg, "adbInput", false),
            "adbScreenshot": bv(&self.cfg, "adbScreenshot", false),
            "adbReboot": bv(&self.cfg, "adbReboot", false),
            "adbBackup": bv(&self.cfg, "adbBackup", false),
            "adbScreen": bv(&self.cfg, "adbScreen", false),
            "adbRecord": bv(&self.cfg, "adbRecord", false),
            "adbCreate": bv(&self.cfg, "adbCreate", false),
            "adbOpen": bv(&self.cfg, "adbOpen", false),
            "adbDelete": bv(&self.cfg, "adbDelete", false),
            "port": self.port,
            "base": format!("http://127.0.0.1:{}/api", self.port),
            "mcp": format!("http://127.0.0.1:{}/mcp", self.port),
            "configPath": cfg_path().to_string_lossy(),
            "endpointPath": ep_path().to_string_lossy(),
            "token": if with_token { self.token() } else { String::new() }
        })
    }

    pub fn apply(&mut self, body: &Value) {
        if bv(body, "rotate", false) {
            self.cfg["token"] = json!(rand_hex(16));
        }
        let keys = [
            "enabled",
            "view",
            "control",
            "reconnect",
            "command",
            "resetPassword",
            "create",
            "open",
            "delete",
            "serialView",
            "serialControl",
            "serialReconnect",
            "serialCommand",
            "serialClearLog",
            "serialCreate",
            "serialOpen",
            "serialDelete",
            "adbView",
            "adbControl",
            "adbReconnect",
            "adbShell",
            "adbApp",
            "adbFile",
            "adbProcess",
            "adbInput",
            "adbScreenshot",
            "adbReboot",
            "adbBackup",
            "adbScreen",
            "adbRecord",
            "adbCreate",
            "adbOpen",
            "adbDelete",
        ];
        for k in keys {
            if body.get(k).is_some() {
                self.cfg[k] = json!(bv(body, k, false));
            }
        }
        
        if !bv(&self.cfg, "view", true) {
            for k in ["control", "command", "reconnect", "create", "open", "delete"] {
                self.cfg[k] = json!(false);
            }
        }
        if !bv(&self.cfg, "serialView", true) {
            for k in [
                "serialControl",
                "serialReconnect",
                "serialCommand",
                "serialClearLog",
                "serialCreate",
                "serialOpen",
                "serialDelete",
            ] {
                self.cfg[k] = json!(false);
            }
        }
        if !bv(&self.cfg, "adbView", true) {
            for k in [
                "adbControl",
                "adbReconnect",
                "adbCreate",
                "adbOpen",
                "adbDelete",
            ]
            .into_iter()
            .chain(ADB_OP_KEYS.iter().copied())
            {
                self.cfg[k] = json!(false);
            }
        }
        self.save();
        self.write_endpoint();
    }

    pub fn save(&self) {
        let path = cfg_path();
        if let Some(d) = path.parent() {
            let _ = std::fs::create_dir_all(d);
        }
        let mut out = Map::new();
        for k in [
            "enabled",
            "view",
            "control",
            "reconnect",
            "command",
            "resetPassword",
            "create",
            "open",
            "delete",
            "serialView",
            "serialControl",
            "serialReconnect",
            "serialCommand",
            "serialClearLog",
            "serialCreate",
            "serialOpen",
            "serialDelete",
            "adbView",
            "adbControl",
            "adbReconnect",
            "adbShell",
            "adbApp",
            "adbFile",
            "adbProcess",
            "adbInput",
            "adbScreenshot",
            "adbReboot",
            "adbBackup",
            "adbScreen",
            "adbRecord",
            "adbCreate",
            "adbOpen",
            "adbDelete",
        ] {
            out.insert(k.to_string(), json!(bv(&self.cfg, k, false)));
        }
        out.insert("port".into(), json!(self.port));
        out.insert("token".into(), json!(self.token()));
        out.insert("rev".into(), json!(self.cfg.get("rev").and_then(|x| x.as_i64()).unwrap_or(4)));
        if let Ok(text) = serde_json::to_string_pretty(&Value::Object(out)) {
            let _ = std::fs::write(&path, text);
        }
    }

    pub fn write_endpoint(&self) {
        let token = self.token();
        let groups: Vec<(&str, Vec<(&str, &str)>, &str)> = vec![
            (
                "ssh",
                vec![
                    ("view", "view"),
                    ("control", "control"),
                    ("command", "command"),
                    ("reconnect", "reconnect"),
                    ("resetPassword", "resetPassword"),
                    ("create", "create"),
                    ("open", "open"),
                    ("delete", "delete"),
                ],
                "view",
            ),
            (
                "serial",
                vec![
                    ("view", "serialView"),
                    ("control", "serialControl"),
                    ("command", "serialCommand"),
                    ("reconnect", "serialReconnect"),
                    ("create", "serialCreate"),
                    ("open", "serialOpen"),
                    ("delete", "serialDelete"),
                ],
                "serialView",
            ),
            (
                "adb",
                vec![
                    ("view", "adbView"),
                    ("control", "adbControl"),
                    ("reconnect", "adbReconnect"),
                    ("shell", "adbShell"),
                    ("app", "adbApp"),
                    ("file", "adbFile"),
                    ("process", "adbProcess"),
                    ("input", "adbInput"),
                    ("screenshot", "adbScreenshot"),
                    ("reboot", "adbReboot"),
                    ("backup", "adbBackup"),
                    ("screen", "adbScreen"),
                    ("record", "adbRecord"),
                    ("create", "adbCreate"),
                    ("open", "adbOpen"),
                    ("delete", "adbDelete"),
                ],
                "adbView",
            ),
        ];
        let mut perms_out = Map::new();
        for (group, list, view_key) in groups {
            let mut perms = Vec::new();
            for (label, key) in list {
                let def = key == view_key;
                if bv(&self.cfg, key, def) {
                    perms.push(json!(label));
                }
            }
            perms_out.insert(group.to_string(), Value::Array(perms));
        }
        let body = json!({
            "name": "ONLYLINK",
            "apiVersion": "1.0",
            "base": format!("http://127.0.0.1:{}/api", self.port),
            "mcp": format!("http://127.0.0.1:{}/mcp", self.port),
            "port": self.port,
            "pid": std::process::id(),
            "enabled": bv(&self.cfg, "enabled", true),
            "token": token,
            "permissions": Value::Object(perms_out),
            "mcpHeaders": { "X-Api-Token": token },
            "hint": format!("MCP 客户端添加 http(s)://127.0.0.1:{}/mcp，请求头带 X-Api-Token；也可直接 GET /api/state?token=...", self.port)
        });
        let path = ep_path();
        if let Some(d) = path.parent() {
            let _ = std::fs::create_dir_all(d);
        }
        if let Ok(text) = serde_json::to_string_pretty(&body) {
            let _ = std::fs::write(&path, text);
        }
    }

    fn session_kind(&self, no: i64) -> Option<String> {
        let snap = self.snap.as_ref()?;
        let arr = snap
            .get("sessionKinds")
            .and_then(|x| x.as_array())
            .or_else(|| snap.get("sessions").and_then(|x| x.as_array()))?;
        for it in arr {
            if it.get("no").and_then(|x| x.as_i64()) == Some(no) {
                return it
                    .get("kind")
                    .and_then(|x| x.as_str())
                    .map(|s| s.to_string());
            }
        }
        None
    }

    fn public_snapshot(&self) -> Option<Value> {
        let snap = self.snap.as_ref()?;
        let mut v = snap.clone();
        if let Some(o) = v.as_object_mut() {
            o.remove("sessionKinds");
        }
        Some(v)
    }

    fn tail(&self, no: i64) -> Option<String> {
        let snap = self.snap.as_ref()?;
        let arr = snap.get("sessions").and_then(|x| x.as_array())?;
        for it in arr {
            if it.get("no").and_then(|x| x.as_i64()) == Some(no) {
                return Some(
                    it.get("tail")
                        .and_then(|x| x.as_str())
                        .unwrap_or("")
                        .to_string(),
                );
            }
        }
        None
    }

    fn actions_json(&self) -> Value {
        let now = now_ms();
        let mut list = Vec::new();
        let mut recent = Vec::new();
        for a in &self.acts {
            if a.done || now.saturating_sub(a.ts) > ACT_TTL {
                continue;
            }
            let mut o = Map::new();
            o.insert("id".into(), json!(a.id));
            o.insert("action".into(), json!(a.action));
            o.insert("session".into(), json!(a.session));
            o.insert("text".into(), json!(a.text));
            o.insert("kind".into(), json!(a.kind));
            o.insert("host".into(), json!(a.host));
            o.insert("user".into(), json!(a.user));
            o.insert("name".into(), json!(a.name));
            o.insert("com".into(), json!(a.com));
            if a.action == "setpass" {
                o.insert("password".into(), json!(a.password));
            }
            o.insert("port".into(), json!(a.port));
            o.insert("baud".into(), json!(a.baud));
            list.push(Value::Object(o));
        }
        for a in self.acts.iter().rev() {
            if !a.done || now.saturating_sub(a.ts) > ACT_TTL {
                continue;
            }
            recent.push(json!({"id":a.id,"ok":a.ok,"message":a.message}));
            if recent.len() >= 5 {
                break;
            }
        }
        json!({"actions": list, "recent": recent})
    }

    fn perm_of(&self, action: &str, kind: &str) -> &'static str {
        let key = |ssh: &'static str, serial: &'static str, adb: &'static str| match kind {
            "serial" => serial,
            "adb" => adb,
            _ => ssh,
        };
        match action {
            "send" => key("command", "serialCommand", "adbShell"),
            "disconnect" => key("control", "serialControl", "adbControl"),
            "reconnect" => key("reconnect", "serialReconnect", "adbReconnect"),
            "setpass" => "resetPassword",
            "clearlog" => "serialClearLog",
            "create" => key("create", "serialCreate", "adbCreate"),
            "open" => key("open", "serialOpen", "adbOpen"),
            "delete" => key("delete", "serialDelete", "adbDelete"),
            _ => "",
        }
    }

    fn kind_allowed(&self, kind: &str, action: &str) -> bool {
        let view_ok = match kind {
            "serial" => bv(&self.cfg, "serialView", true),
            "adb" => bv(&self.cfg, "adbView", true),
            _ => bv(&self.cfg, "view", true),
        };
        match action {
            "setpass" => kind == "ssh" && bv(&self.cfg, "resetPassword", false),
            "clearlog" => kind == "serial" && bv(&self.cfg, "serialClearLog", false),
            "send" => {
                view_ok
                    && match kind {
                        "serial" => bv(&self.cfg, "serialCommand", false),
                        "adb" => bv(&self.cfg, "adbShell", false),
                        _ => bv(&self.cfg, "command", false),
                    }
            }
            "disconnect" => {
                view_ok
                    && match kind {
                        "serial" => bv(&self.cfg, "serialControl", false),
                        "adb" => bv(&self.cfg, "adbControl", false),
                        _ => bv(&self.cfg, "control", false),
                    }
            }
            "reconnect" => {
                view_ok
                    && match kind {
                        "serial" => bv(&self.cfg, "serialReconnect", false),
                        "adb" => bv(&self.cfg, "adbReconnect", false),
                        _ => bv(&self.cfg, "reconnect", false),
                    }
            }
            "create" => {
                view_ok
                    && match kind {
                        "serial" => bv(&self.cfg, "serialCreate", false),
                        "adb" => bv(&self.cfg, "adbCreate", false),
                        _ => bv(&self.cfg, "create", false),
                    }
            }
            "open" => {
                view_ok
                    && match kind {
                        "serial" => bv(&self.cfg, "serialOpen", false),
                        "adb" => bv(&self.cfg, "adbOpen", false),
                        _ => bv(&self.cfg, "open", false),
                    }
            }
            "delete" => {
                view_ok
                    && match kind {
                        "serial" => bv(&self.cfg, "serialDelete", false),
                        "adb" => bv(&self.cfg, "adbDelete", false),
                        _ => bv(&self.cfg, "delete", false),
                    }
            }
            _ => false,
        }
    }

    #[allow(clippy::too_many_arguments)]
    fn queue(
        &mut self,
        action: &str,
        session: i64,
        text: &str,
        password: &str,
        kind_hint: &str,
        host: &str,
        user: &str,
        name: &str,
        com: &str,
        port: i64,
        baud: i64,
    ) -> Result<i64, String> {
        let hint = kind_hint.trim().to_ascii_lowercase();
        let kind = if !hint.is_empty() {
            match hint.as_str() {
                "serial" | "com" => "serial".to_string(),
                "adb" => "adb".to_string(),
                _ => "ssh".to_string(),
            }
        } else if action == "create" {
            if !com.is_empty() {
                "serial".to_string()
            } else {
                "ssh".to_string()
            }
        } else if matches!(action, "open" | "delete" | "clearlog") {
            card_key_kind(text).to_string()
        } else if matches!(action, "send" | "disconnect" | "reconnect") {
            if session > 0 {
                self.session_kind(session).unwrap_or_else(|| "ssh".into())
            } else if text.starts_with("adb:") || !host.is_empty() {
                "adb".to_string()
            } else if card_key_is_serial(text) {
                "serial".to_string()
            } else {
                "ssh".to_string()
            }
        } else {
            "ssh".to_string()
        };
        if !matches!(action, "send" | "disconnect" | "reconnect" | "setpass" | "clearlog" | "create" | "open" | "delete") {
            return Err("unsupported".into());
        }
        if !self.kind_allowed(&kind, action) {
            return Err(self.perm_of(action, &kind).to_string());
        }
        let now = now_ms();
        let slot = (0..ACT_MAX).find(|i| {
            let a = self.acts.get(*i);
            match a {
                None => true,
                Some(a) => a.done && now.saturating_sub(a.ts) > ACT_TTL,
            }
        });
        let slot = match slot {
            Some(s) => s,
            None => return Err("busy".into()),
        };
        self.seq += 1;
        let act = Act {
            id: self.seq,
            action: action.into(),
            session,
            text: text.into(),
            password: password.into(),
            kind,
            host: host.into(),
            user: user.into(),
            name: name.into(),
            com: com.into(),
            port,
            baud,
            done: false,
            ok: false,
            message: String::new(),
            ts: now,
        };
        let id = act.id;
        while self.acts.len() <= slot {
            self.acts.push(act.clone());
        }
        self.acts[slot] = act;
        Ok(id)
    }
}

pub fn card_key_is_serial(key: &str) -> bool {
    if key.is_empty() || key.starts_with("ssh:") {
        return false;
    }
    if key.starts_with("sp_") {
        return true;
    }
    let b = key.as_bytes();
    b[0] == b's' && b.len() > 1 && (b[1].is_ascii_digit() || b[1] == b'_')
}

pub fn card_key_kind(key: &str) -> &'static str {
    if key.starts_with("adb:") {
        "adb"
    } else if card_key_is_serial(key) {
        "serial"
    } else {
        "ssh"
    }
}

pub fn perm_label(key: &str) -> &'static str {
    match key {
        "command" => "SSH 发送命令",
        "serialCommand" => "串口发送指令",
        "adbShell" => "ADB Shell 命令",
        "adbApp" => "ADB 应用管理",
        "adbFile" => "ADB 文件管理",
        "adbProcess" => "ADB 进程管理",
        "adbInput" => "ADB 按键输入",
        "adbScreenshot" => "ADB 截图",
        "adbReboot" => "ADB 重启关机",
        "adbBackup" => "ADB 分区备份",
        "adbScreen" => "ADB 投屏控制",
        "adbRecord" => "ADB 录屏",
        "control" => "SSH 断开连接",
        "serialControl" => "串口关闭",
        "adbControl" => "ADB 断开连接",
        "reconnect" => "SSH 重新连接",
        "serialReconnect" => "串口重新连接",
        "adbReconnect" => "ADB 连接设备",
        "serialClearLog" => "串口清空日志",
        "resetPassword" => "重置密码",
        "create" => "SSH 新建会话",
        "serialCreate" => "串口新建会话",
        "adbCreate" => "ADB 新建会话",
        "open" => "SSH 打开会话",
        "serialOpen" => "串口打开会话",
        "adbOpen" => "ADB 打开会话",
        "delete" => "SSH 删除会话",
        "serialDelete" => "串口删除会话",
        "adbDelete" => "ADB 删除会话",
        _ => "查看信息",
    }
}

fn token_ok(api: &Api, given: &str) -> bool {
    let st = api.lock().unwrap();
    let tok = st.token();
    if given.is_empty() || tok.is_empty() {
        return false;
    }
    given.len() == tok.len()
        && given
            .bytes()
            .zip(tok.bytes())
            .fold(0u8, |acc, (a, b)| acc | (a ^ b))
            == 0
}

fn ok_json(status: u16, body: &Value) -> (u16, String) {
    (status, body.to_string())
}

fn err_json(status: u16, err: &str, msg: &str) -> (u16, String) {
    let mut o = Map::new();
    o.insert("ok".into(), json!(false));
    o.insert("error".into(), json!(err));
    if !msg.is_empty() {
        o.insert("message".into(), json!(msg));
    }
    (status, Value::Object(o).to_string())
}

fn query_get(q: &str, key: &str) -> String {
    for part in q.split('&') {
        let mut it = part.splitn(2, '=');
        let k = it.next().unwrap_or("");
        if k == key {
            let v = it.next().unwrap_or("");
            return urldecode(v);
        }
    }
    String::new()
}

fn urldecode(s: &str) -> String {
    let b = s.as_bytes();
    let mut out: Vec<u8> = Vec::with_capacity(b.len());
    let mut i = 0;
    while i < b.len() {
        if b[i] == b'%' && i + 2 < b.len() {
            let h = |c: u8| -> Option<u8> {
                match c {
                    b'0'..=b'9' => Some(c - b'0'),
                    b'a'..=b'f' => Some(c - b'a' + 10),
                    b'A'..=b'F' => Some(c - b'A' + 10),
                    _ => None,
                }
            };
            if let (Some(a), Some(c)) = (h(b[i + 1]), h(b[i + 2])) {
                out.push(a * 16 + c);
                i += 3;
                continue;
            }
        }
        if b[i] == b'+' {
            out.push(b' ');
        } else {
            out.push(b[i]);
        }
        i += 1;
    }
    String::from_utf8_lossy(&out).to_string()
}

fn get_str(v: &Value, k: &str) -> String {
    match v.get(k) {
        Some(Value::String(s)) => s.clone(),
        Some(Value::Number(n)) => n.to_string(),
        Some(Value::Bool(b)) => b.to_string(),
        _ => String::new(),
    }
}

fn get_int(v: &Value, k: &str) -> i64 {
    match v.get(k) {
        Some(Value::Number(n)) => n.as_i64().unwrap_or(0),
        Some(Value::String(s)) => s.parse().unwrap_or(0),
        Some(Value::Bool(b)) => *b as i64,
        _ => 0,
    }
}

const ADB_ACTION_DOCS: &[(&str, &str)] = &[
    ("devices", "列出 ADB 设备"),
    ("connect", "连接 ADB 地址，参数 addr"),
    ("disconnect", "断开 ADB 地址，参数 addr"),
    ("find", "查找局域网 ADB 设备，参数 ports 可选"),
    ("pair", "无线调试配对，参数 addr 为配对地址、code 为配对码"),
    ("mdns", "发现局域网无线调试服务（mDNS）"),
    ("forward", "ADB 本地端口转发管理，参数 serial、mode=list|add|remove|remove_all，add/remove 需 lport、rport 或 spec"),
    ("reverse", "ADB 反向端口转发管理，参数 serial、mode=list|add|remove|remove_all，add/remove 需 lport（设备端口）、rport（主机端口）或 spec"),
    ("fastboot", "Fastboot 与 EDL 操作，参数 op=devices|reboot|reboot-bootloader|continue|oem-edl|getvar|flash|unlock|oem|set-active，可选 serial、exe、partition、image、var、slot"),
    ("edl_scan", "扫描本机 Qualcomm EDL 端口与处于 bootloader/recovery/sideload 的 ADB 设备"),
    ("apk_analyze", "深度分析本地 APK 文件，参数 path，返回清单、权限、组件、ABI、DEX 与签名信息"),
    ("apk_sign", "为本地 APK 签名（本机操作，无需设备在线），参数 path、out 可选、ks 密钥库路径、ks_alias、ks_pass、key_pass 可选、tool 可选 apksigner 路径"),
    ("apk_keygen", "生成 APK 签名密钥库（本机操作，无需设备在线），参数 keystore 可选、alias、store_pass、key_pass 可选、dname、exe 可选 keytool 路径"),
    ("logcat_poll", "读取最近日志，参数 serial，可选 lines（默认 400）"),
    ("logcat_clear", "清空设备日志缓冲，参数 serial"),
    ("logcat_save", "保存日志文本到电脑，参数 serial、text，可选 dir"),
    ("info", "读取设备信息，参数 serial"),
    ("wm_size", "读取屏幕分辨率，参数 serial"),
    ("apps", "列出应用，参数 serial，可选 meta=true 加载名称与版本（首次较慢），默认快速列表"),
    ("foreground", "读取前台应用，参数 serial"),
    ("appinfo", "读取应用详情，参数 serial、pkg"),
    ("appperms", "读取应用权限，参数 serial、pkg"),
    ("appcomps", "读取应用组件，参数 serial、pkg"),
    ("appperm", "授予或撤销应用权限，参数 serial、pkg、perm、op=grant|revoke"),
    ("app", "应用操作，参数 serial、pkg，op=install|install_cancel|uninstall|open|clear|freeze|unfreeze|force-stop|export，install 需 path，open 可带 activity，export 需 apk 与 dir"),
    ("processes", "列出进程，参数 serial，可选 meta=true 加载应用名称（首次较慢），默认快速列表"),
    ("kill", "结束进程，参数 serial、pid"),
    ("procinfo", "读取进程详情，参数 serial、pid"),
    ("input", "发送按键或输入，参数 serial、cmd"),
    ("shell", "执行 ADB Shell 命令，参数 serial、cmd，可选 timeout、root"),
    ("screenshot", "获取 PNG 截图，参数 serial，返回 base64"),
    ("ls", "列出目录，参数 serial、path"),
    ("file", "文件操作，参数 serial，op=mkdir|remove|rename|touch|chmod|push|pull，对应 path/from/to/mode/local/remote"),
    ("shot_save", "截图保存到电脑，参数 serial、dir 可选"),
    ("reboot", "重启设备，参数 serial、mode=normal|recovery|fastboot|bootloader|sideload|edl|poweroff|softpoweroff"),
    ("partitions", "读取分区列表，参数 serial"),
    ("backup_start", "开始分区备份，参数 serial、dev、name、total、dir 可选"),
    ("restore_start", "开始分区镜像还原（需设备 Root），参数 serial、name 分区名、dev 设备路径可选、image 电脑上的镜像文件路径"),
    ("app_data_backup", "备份应用数据到电脑（需设备 Root），参数 serial、pkg、dir 可选保存目录"),
    ("app_data_restore", "从备份文件恢复应用数据（需设备 Root），参数 serial、pkg、image 备份文件路径"),
    ("backup_job", "查询备份任务，参数 id"),
    ("backup_cancel", "取消备份任务，参数 id"),
    ("jobs", "列出备份任务"),
    ("scrcpy_start", "启动投屏，参数 serial，可选 maxSize、bitrate、stayAwake、turnScreenOff、audio、embed"),
    ("scrcpy_stop", "停止投屏，参数 serial"),
    ("scrcpy_status", "查询投屏状态"),
    ("scrcpy_place", "调整内嵌投屏位置，参数 serial、x、y、w、h、vw、vh、visible"),
    ("scrcpy_detach", "分离投屏窗口，参数 serial"),
    ("scrcpy_attach", "重新内嵌投屏窗口，参数 serial"),
    ("link_test", "链路测速，参数 serial"),
    ("cursor", "读取主窗口鼠标位置"),
    ("record_start", "开始录屏，参数 serial"),
    ("record_stop", "停止录屏，参数 serial"),
    ("record_status", "查询录屏状态，参数 serial"),
    ("record_save", "保存录屏到电脑，参数 serial、remote、name、dir 可选"),
    ("record_discard", "丢弃录屏，参数 serial、remote"),
];

fn adb_action_perm(action: &str) -> Option<&'static str> {
    match action {
        "devices" | "find" | "mdns" | "info" | "wm_size" | "apps" | "foreground" | "appinfo" | "appperms"
        | "appcomps" | "processes" | "procinfo" | "ls" | "partitions" | "jobs" | "backup_job"
        | "scrcpy_status" | "link_test" | "cursor" | "record_status" | "logcat_poll"
        | "logcat_clear" | "logcat_save" | "edl_scan" | "apk_analyze" => Some("adbView"),
        "connect" | "pair" | "forward" | "reverse" => Some("adbReconnect"),
        "fastboot" => Some("adbReboot"),
        "disconnect" => Some("adbControl"),
        "appperm" | "app" | "apk_sign" | "apk_keygen" => Some("adbApp"),
        "file" => Some("adbFile"),
        "kill" => Some("adbProcess"),
        "input" => Some("adbInput"),
        "shell" => Some("adbShell"),
        "screenshot" | "shot_save" => Some("adbScreenshot"),
        "reboot" => Some("adbReboot"),
        "backup_start" | "backup_cancel" | "restore_start" | "app_data_backup" | "app_data_restore" => Some("adbBackup"),
        "scrcpy_start" | "scrcpy_stop" | "scrcpy_place" | "scrcpy_detach" | "scrcpy_attach" => {
            Some("adbScreen")
        }
        "record_start" | "record_stop" | "record_save" | "record_discard" => Some("adbRecord"),
        _ => None,
    }
}

fn adb_action_needs_serial(action: &str) -> bool {
    !matches!(
        action,
        "devices" | "connect" | "disconnect" | "find" | "pair" | "mdns" | "jobs" | "cursor" | "scrcpy_status"
            | "backup_job" | "backup_cancel" | "forward" | "reverse" | "fastboot" | "edl_scan" | "apk_analyze"
            | "apk_sign" | "apk_keygen"
    )
}

fn adb_action_catalog() -> Value {
    let list: Vec<Value> = ADB_ACTION_DOCS
        .iter()
        .map(|(a, d)| {
            json!({
                "action": a,
                "description": d,
                "need": adb_action_perm(a).unwrap_or(""),
                "serial": adb_action_needs_serial(a)
            })
        })
        .collect();
    json!({"ok":true, "actions": list})
}

async fn adb_exec_value(api: &Api, input: &Value) -> (u16, Value) {
    let action = get_str(input, "action").trim().to_ascii_lowercase();
    if action.is_empty() {
        return (400, json!({"ok":false, "error":"bad_request", "message":"缺少 action"}));
    }
    let Some(need) = adb_action_perm(&action) else {
        return (400, json!({"ok":false, "error":"unsupported_action", "message":format!("不支持的 ADB 操作：{}", action)}));
    };
    let (view_ok, need_ok) = {
        let st = api.lock().unwrap();
        let v = bv(&st.cfg, "adbView", true);
        let p = if need == "adbView" { true } else { bv(&st.cfg, need, false) };
        (v, p)
    };
    if !view_ok || !need_ok {
        let key = if !view_ok { "adbView" } else { need };
        return (403, json!({"ok":false, "error":"permission_denied", "need":key}));
    }
    if adb_action_needs_serial(&action) && get_str(input, "serial").trim().is_empty() {
        return (400, json!({"ok":false, "error":"bad_request", "message":"缺少 serial，可从 GET /api/adb 获取 devices[].serial"}));
    }
    if matches!(action.as_str(), "connect" | "disconnect") && get_str(input, "addr").trim().is_empty() {
        return (400, json!({"ok":false, "error":"bad_request", "message":"缺少 addr"}));
    }
    let mut payload = input.clone();
    if let Some(o) = payload.as_object_mut() {
        o.insert("action".into(), json!(action));
        if matches!(action.as_str(), "apps" | "processes") && !o.contains_key("meta") {
            o.insert("meta".into(), json!(false));
        }
        o.remove("token");
        o.remove("params");
    }
    let r = tokio::task::spawn_blocking(move || crate::adb::dispatch(&payload))
        .await
        .unwrap_or_else(|e| json!({"ok":false, "error":e.to_string()}));
    (200, r)
}

fn adb_exec_input(args: &Value) -> Value {
    let mut p = args.clone();
    if let Some(o) = p.as_object_mut() {
        if let Some(Value::Object(extra)) = args.get("params").cloned() {
            for (k, v) in extra {
                o.entry(k).or_insert(v);
            }
        }
    }
    p
}


pub async fn handle(
    api: &Api,
    method: &str,
    path: &str,
    query: &str,
    header_token: &str,
    body: Option<&Value>,
) -> (u16, String) {
    let p = path.trim_start_matches("/api/");
    let mut token = header_token.to_string();
    if token.is_empty() {
        token = query_get(query, "token");
    }
    let empty = json!({});
    let body = body.unwrap_or(&empty);

    if p == "health" {
        let st = api.lock().unwrap();
        let en = bv(&st.cfg, "enabled", true);
        return ok_json(
            200,
            &json!({"ok":en,"name":"ONLYLINK","api":"1.0","enabled":en,"port":st.port}),
        );
    }

    {
        let st = api.lock().unwrap();
        if !bv(&st.cfg, "enabled", true) {
            return err_json(403, "api_disabled", "API 已在设置中关闭");
        }
    }

    if p == "config" {
        if method == "POST" {
            if !token_ok(api, &token) {
                return err_json(401, "unauthorized", "");
            }
            let mut st = api.lock().unwrap();
            let b = body.clone();
            st.apply(&b);
            return ok_json(200, &json!({"ok":true,"config": st.cfg_json(true)}));
        }
        let full = token_ok(api, &token);
        let st = api.lock().unwrap();
        return ok_json(200, &json!({"ok":true,"config": st.cfg_json(full)}));
    }

    if !token_ok(api, &token) {
        return err_json(
            401,
            "unauthorized",
            "缺少或错误的访问令牌，可在 设置 → API 中查看",
        );
    }

    match p {
        "state" | "sessions" => {
            let st = api.lock().unwrap();
            let view = bv(&st.cfg, "view", true);
            let sview = bv(&st.cfg, "serialView", true);
            let aview = bv(&st.cfg, "adbView", true);
            if !view && !sview && !aview {
                return (
                    403,
                    json!({"ok":false,"error":"permission_denied","need":"view"}).to_string(),
                );
            }
            if st.snap.is_none() {
                return err_json(200, "no_snapshot", "界面尚未上报状态，请保持 ONLYLINK 窗口打开");
            }
            if p == "state" {
                let v = st.public_snapshot().unwrap_or(json!({}));
                return ok_json(200, &v);
            }
            let sess = st
                .snap
                .as_ref()
                .and_then(|s| s.get("sessions").cloned())
                .unwrap_or(Value::Null);
            ok_json(200, &json!({"ok":true,"sessions":sess}))
        }
        "serial" => {
            let st = api.lock().unwrap();
            if !bv(&st.cfg, "serialView", true) {
                return (
                    403,
                    json!({"ok":false,"error":"permission_denied","need":"serialView"}).to_string(),
                );
            }
            if st.snap.is_none() {
                return err_json(200, "no_snapshot", "界面尚未上报状态，请保持 ONLYLINK 窗口打开");
            }
            let ports = st
                .snap
                .as_ref()
                .and_then(|s| s.get("serialPorts").or_else(|| s.get("serial")).cloned())
                .unwrap_or(Value::Null);
            ok_json(200, &json!({"ok":true,"serial":ports}))
        }
        "adb" => {
            let st = api.lock().unwrap();
            if !bv(&st.cfg, "adbView", true) {
                return (
                    403,
                    json!({"ok":false,"error":"permission_denied","need":"adbView"}).to_string(),
                );
            }
            if st.snap.is_none() {
                return err_json(200, "no_snapshot", "界面尚未上报状态，请保持 ONLYLINK 窗口打开");
            }
            let info = st
                .snap
                .as_ref()
                .and_then(|s| s.get("adb").cloned())
                .unwrap_or_else(|| json!({"hosts": [], "devices": [], "discovered": []}));
            ok_json(200, &json!({"ok":true,"adb":info}))
        }
        "adb/actions" => {
            let st = api.lock().unwrap();
            if !bv(&st.cfg, "adbView", true) {
                return (
                    403,
                    json!({"ok":false,"error":"permission_denied","need":"adbView"}).to_string(),
                );
            }
            ok_json(200, &adb_action_catalog())
        }
        "adb/exec" => {
            if method != "POST" {
                return err_json(405, "method_not_allowed", "请使用 POST");
            }
            let (status, v) = adb_exec_value(api, body).await;
            ok_json(status, &v)
        }
        "terminal" => {
            let no = query_get(query, "no").parse::<i64>().unwrap_or(0);
            let st = api.lock().unwrap();
            let kind = st.session_kind(no).unwrap_or_else(|| "ssh".into());
            let allowed = match kind.as_str() {
                "serial" => bv(&st.cfg, "serialView", true),
                "adb" => bv(&st.cfg, "adbView", true),
                _ => bv(&st.cfg, "view", true),
            };
            if !allowed {
                let need = match kind.as_str() {
                    "serial" => "serialView",
                    "adb" => "adbView",
                    _ => "view",
                };
                return (
                    403,
                    json!({"ok":false,"error":"permission_denied","need":need}).to_string(),
                );
            }
            match st.tail(no) {
                Some(t) => ok_json(200, &json!({"ok":true,"session":no,"tail":t})),
                None => ok_json(200, &json!({"ok":false,"error":"not_found","session":no})),
            }
        }
        "action" => {
            if method == "POST" {
                let action = get_str(body, "action");
                if action.is_empty() {
                    return err_json(400, "bad_request", "缺少 action");
                }
                let mut text = get_str(body, "text");
                let card = get_str(body, "card");
                if !card.is_empty() && text.is_empty() {
                    text = card;
                }
                let mut host = get_str(body, "host");
                if host.is_empty() {
                    host = get_str(body, "addr");
                }
                let res = {
                    let mut st = api.lock().unwrap();
                    st.queue(
                        &action,
                        get_int(body, "session"),
                        &text,
                        &get_str(body, "password"),
                        &get_str(body, "kind"),
                        &host,
                        &get_str(body, "user"),
                        &get_str(body, "name"),
                        &get_str(body, "com"),
                        get_int(body, "port"),
                        get_int(body, "baud"),
                    )
                };
                match res {
                    Ok(id) => ok_json(200, &json!({"ok":true,"id":id,"queued":true})),
                    Err(e) if e == "unsupported" => err_json(
                        400,
                        "unsupported_action",
                        "支持 send / disconnect / reconnect / setpass / create / open / delete / clearlog",
                    ),
                    Err(e) if e == "busy" => err_json(429, "busy", "待执行动作过多"),
                    Err(need) => (
                        403,
                        json!({"ok":false,"error":"permission_denied","need":need}).to_string(),
                    ),
                }
            } else {
                let st = api.lock().unwrap();
                let view = bv(&st.cfg, "view", true);
                let sview = bv(&st.cfg, "serialView", true);
                let aview = bv(&st.cfg, "adbView", true);
                if !view && !sview && !aview {
                    return (
                        403,
                        json!({"ok":false,"error":"permission_denied","need":"view"}).to_string(),
                    );
                }
                let mut a = st.actions_json();
                let n = a["actions"].as_array().map(|x| x.len()).unwrap_or(0);
                a["ok"] = json!(true);
                a["count"] = json!(n);
                ok_json(200, &a)
            }
        }
        "snapshot" if method == "POST" => {
            let mut st = api.lock().unwrap();
            let text = body.to_string();
            let text = if text.len() > SNAP_MAX {
                &text[..SNAP_MAX]
            } else {
                &text
            };
            if let Ok(v) = serde_json::from_str::<Value>(text) {
                st.snap = Some(v);
                st.snap_ms = now_ms();
            }
            let mut a = st.actions_json();
            let n = a["actions"].as_array().map(|x| x.len()).unwrap_or(0);
            a["ok"] = json!(true);
            a["count"] = json!(n);
            ok_json(200, &a)
        }
        "action/result" if method == "POST" => {
            let id = get_int(body, "id");
            let ok = body
                .get("ok")
                .map(|v| match v {
                    Value::Bool(b) => *b,
                    Value::Number(n) => n.as_i64().unwrap_or(0) != 0,
                    _ => true,
                })
                .unwrap_or(true);
            let msg = get_str(body, "message");
            let mut st = api.lock().unwrap();
            let now = now_ms();
            for a in st.acts.iter_mut() {
                if a.id == id && !a.done {
                    a.done = true;
                    a.ok = ok;
                    a.message = msg;
                    a.ts = now;
                    break;
                }
            }
            ok_json(200, &json!({"ok":true}))
        }
        _ => err_json(404, "not_found", "未知接口"),
    }
}

async fn wait_action(api: &Api, id: i64) -> Option<(bool, String)> {
    for _ in 0..90 {
        tokio::time::sleep(std::time::Duration::from_millis(100)).await;
        let st = api.lock().unwrap();
        if let Some(a) = st.acts.iter().find(|a| a.id == id && a.done) {
            return Some((a.ok, a.message.clone()));
        }
    }
    None
}

const MCP_TOOLS: &str = r#"{"tools":[
{"name":"onlylink_state","description":"读取 ONLYLINK 当前状态：模式、会话列表（含每会话最近终端片段）、串口端口、ADB 设备与已保存的卡片。","inputSchema":{"type":"object","properties":{}}},
{"name":"onlylink_adb","description":"读取 ADB 已保存设备与当前在线设备列表，需要 ADB「查看信息」权限。","inputSchema":{"type":"object","properties":{}}},
{"name":"onlylink_adb_exec","description":"执行完整 ADB 操作，参数与 ONLYLINK ADB 后端动作一致，需要 ADB「查看信息」，并按操作分别需要 ADB「Shell 命令 / 应用管理 / 文件管理 / 进程管理 / 按键输入 / 截图 / 重启关机 / 分区备份 / 投屏控制 / 录屏」或「连接设备 / 断开连接」权限。action 支持 devices/connect/disconnect/find/pair/mdns/info/wm_size/apps/foreground/appinfo/appperms/appcomps/appperm/app/processes/kill/procinfo/input/shell/screenshot/ls/file/shot_save/reboot/partitions/backup_start/backup_job/backup_cancel/jobs/restore_start/app_data_backup/app_data_restore/apk_sign/apk_keygen/scrcpy_start/scrcpy_stop/scrcpy_status/scrcpy_place/scrcpy_detach/scrcpy_attach/link_test/cursor/record_start/record_stop/record_status/record_save/record_discard/logcat_poll/logcat_clear/logcat_save。常见参数：serial 设备序列号；app 配 op=install|install_cancel|uninstall|open|clear|freeze|unfreeze|force-stop|export 与 pkg；file 配 op=mkdir|remove|rename|touch|chmod|push|pull；shell 配 cmd。新增操作参数：apk_sign 配 path/out/ks/ks_alias/ks_pass/key_pass/tool；apk_keygen 配 keystore/alias/store_pass/key_pass/dname/exe；restore_start 配 serial/name/dev/image；app_data_backup 配 serial/pkg/dir；app_data_restore 配 serial/pkg/image。","inputSchema":{"type":"object","properties":{"action":{"type":"string","description":"ADB 动作名，如 shell、apps、app、ls、file、info、processes、kill、input、screenshot、reboot"},"serial":{"type":"string","description":"设备序列号，如 192.168.1.5:5555"},"addr":{"type":"string","description":"ADB 地址，用于 connect / disconnect"},"cmd":{"type":"string","description":"shell 或 input 命令"},"root":{"type":"boolean","description":"shell 是否使用 Root 执行"},"timeout":{"type":"integer","description":"shell 超时毫秒，1000-600000"},"op":{"type":"string","description":"app 或 file 的子操作"},"pkg":{"type":"string","description":"应用包名"},"perm":{"type":"string","description":"权限名"},"activity":{"type":"string","description":"应用 Activity"},"path":{"type":"string","description":"设备路径"},"local":{"type":"string","description":"电脑本地路径"},"remote":{"type":"string","description":"设备路径"},"from":{"type":"string","description":"原路径"},"to":{"type":"string","description":"目标路径"},"mode":{"type":"string","description":"chmod 模式或 reboot 模式"},"dir":{"type":"string","description":"保存目录"},"name":{"type":"string","description":"名称"},"pid":{"type":"integer","description":"进程 PID"},"id":{"type":"string","description":"备份任务 ID"},"meta":{"type":"boolean","description":"apps / processes 是否加载名称与版本，默认 false 快速返回"},"params":{"type":"object","description":"其他附加参数对象"}},"required":["action"]}},
{"name":"onlylink_adb_shell","description":"在指定 ADB 设备上直接执行 Shell 命令并返回输出，可执行 pm disable-user 禁用应用、pm enable 启用应用、ls、cat 等，需要 ADB「查看信息」和「Shell 命令」权限。","inputSchema":{"type":"object","properties":{"serial":{"type":"string","description":"设备序列号"},"cmd":{"type":"string","description":"要执行的 Shell 命令"},"timeout":{"type":"integer","description":"超时毫秒，1000-600000"},"root":{"type":"boolean","description":"是否使用 Root 执行"}},"required":["serial","cmd"]}},
{"name":"onlylink_terminal","description":"读取某个 SSH、串口或 ADB Shell 会话最近 80 行终端文本，需要对应类型的查看信息权限。","inputSchema":{"type":"object","properties":{"no":{"type":"integer","description":"会话编号，取自 onlylink_state 的 sessions[].no"}},"required":["no"]}},
{"name":"onlylink_send","description":"向已连接的 SSH、串口或 ADB Shell 会话发送命令/指令（自动补回车或换行），需要对应类型的发送权限。","inputSchema":{"type":"object","properties":{"no":{"type":"integer"},"text":{"type":"string"}},"required":["no","text"]}},
{"name":"onlylink_disconnect","description":"断开 SSH / ADB Shell 会话、关闭串口（保留标签），或断开 ADB 设备（传 card 或 addr），需要对应类型的断开/关闭权限。","inputSchema":{"type":"object","properties":{"no":{"type":"integer"},"card":{"type":["integer","string"],"description":"卡片标识，ADB 形如 adb:192.168.1.5:5555"},"addr":{"type":"string","description":"ADB 设备地址，如 192.168.1.5:5555"}}}},
{"name":"onlylink_reconnect","description":"重新连接已断开的 SSH 会话、重新打开串口，或连接 / 重连 ADB 设备（传 no、card 或 addr），需要对应类型的「重新连接」权限。","inputSchema":{"type":"object","properties":{"no":{"type":"integer"},"card":{"type":["integer","string"],"description":"卡片标识，ADB 形如 adb:192.168.1.5:5555"},"addr":{"type":"string","description":"ADB 设备地址，如 192.168.1.5:5555"}}}},
{"name":"onlylink_create_card","description":"新建一个会话。kind=ssh 需 host，可选 port/user/name；kind=serial 需 com，可选 baud/name；kind=adb 需 addr，可选 name。需要对应类型的「新建会话」权限。","inputSchema":{"type":"object","properties":{"kind":{"type":"string","enum":["ssh","serial","adb"]},"host":{"type":"string"},"addr":{"type":"string","description":"ADB 设备地址，如 192.168.1.5:5555"},"port":{"type":"integer"},"user":{"type":"string"},"com":{"type":"string","description":"串口号，如 COM3"},"baud":{"type":"integer"},"name":{"type":"string","description":"会话备注名"}},"required":["kind"]}},
{"name":"onlylink_open_card","description":"打开会话并发起连接。card 取 onlylink_state 的 cards[].index（SSH）或 cards[].id（串口 / ADB）。需要对应类型的「打开会话」权限。","inputSchema":{"type":"object","properties":{"card":{"type":["integer","string"]}},"required":["card"]}},
{"name":"onlylink_delete_card","description":"删除会话或已保存的 ADB 设备（只删本机记录，不动服务器），需要对应类型的「删除会话」权限。","inputSchema":{"type":"object","properties":{"card":{"type":["integer","string"]}},"required":["card"]}},
{"name":"onlylink_clear_serial_log","description":"清空指定串口会话的日志文件与终端显示，需要「串口清空日志」权限。","inputSchema":{"type":"object","properties":{"card":{"type":["integer","string"]}},"required":["card"]}},
{"name":"onlylink_reset_password","description":"重置某个 SSH 会话保存的密码。只接受新密码，绝不返回旧密码；需要「重置密码」权限。","inputSchema":{"type":"object","properties":{"card":{"type":["integer","string"]},"password":{"type":"string","description":"新密码"}},"required":["card","password"]}}
]}"#;

fn mcp_result(id: &Value, text: &str, is_err: bool) -> String {
    json!({"jsonrpc":"2.0","id":id,"result":{"content":[{"type":"text","text":text}],"isError":is_err}})
        .to_string()
}

fn mcp_error(id: &Value, code: i64, msg: &str) -> String {
    json!({"jsonrpc":"2.0","id":id,"error":{"code":code,"message":msg}}).to_string()
}

async fn mcp_run(api: &Api, name: &str, args: &Value) -> (String, bool) {
    let no = get_int(args, "no");
    match name {
        "onlylink_adb" => {
            let st = api.lock().unwrap();
            if !bv(&st.cfg, "adbView", true) {
                return ("权限不足：需要开启「ADB 查看信息」".into(), true);
            }
            if st.snap.is_none() {
                return ("界面尚未上报状态，请保持 ONLYLINK 窗口打开".into(), true);
            }
            let info = st
                .snap
                .as_ref()
                .and_then(|s| s.get("adb").cloned())
                .unwrap_or_else(|| json!({"hosts": [], "devices": [], "discovered": []}));
            (info.to_string(), false)
        }
        "onlylink_adb_exec" => {
            let p = adb_exec_input(args);
            let (status, v) = adb_exec_value(api, &p).await;
            let is_err = status != 200 || !v.get("ok").and_then(|x| x.as_bool()).unwrap_or(false);
            (v.to_string(), is_err)
        }
        "onlylink_adb_shell" => {
            let mut p = json!({"action":"shell", "serial":get_str(args, "serial")});
            let cmd = {
                let c = get_str(args, "cmd");
                if c.is_empty() { get_str(args, "command") } else { c }
            };
            p["cmd"] = json!(cmd);
            if let Some(t) = args.get("timeout") {
                p["timeout"] = t.clone();
            }
            if let Some(r) = args.get("root") {
                p["root"] = r.clone();
            }
            let (status, v) = adb_exec_value(api, &p).await;
            let is_err = status != 200 || !v.get("ok").and_then(|x| x.as_bool()).unwrap_or(false);
            (v.to_string(), is_err)
        }
        "onlylink_state" => {
            let st = api.lock().unwrap();
            let view = bv(&st.cfg, "view", true);
            let sview = bv(&st.cfg, "serialView", true);
            let aview = bv(&st.cfg, "adbView", true);
            if !view && !sview && !aview {
                return ("权限不足：需要开启 SSH、串口或 ADB 的「查看信息」".into(), true);
            }
            if st.snap.is_none() {
                return ("界面尚未上报状态，请保持 ONLYLINK 窗口打开".into(), true);
            }
            let v = st.public_snapshot().unwrap_or(json!({}));
            (v.to_string(), false)
        }
        "onlylink_terminal" => {
            let st = api.lock().unwrap();
            let kind = st.session_kind(no).unwrap_or_else(|| "ssh".into());
            let (allowed, label) = match kind.as_str() {
                "serial" => (bv(&st.cfg, "serialView", true), "串口查看信息"),
                "adb" => (bv(&st.cfg, "adbView", true), "ADB 查看信息"),
                _ => (bv(&st.cfg, "view", true), "SSH 查看信息"),
            };
            if !allowed {
                return (format!("权限不足：需要开启「{}」", label), true);
            }
            match st.tail(no) {
                Some(t) => (t, false),
                None => ("会话不存在或界面尚未上报状态".into(), true),
            }
        }
        "onlylink_send" | "onlylink_disconnect" | "onlylink_reconnect" => {
            let act = match name {
                "onlylink_send" => "send",
                "onlylink_disconnect" => "disconnect",
                _ => "reconnect",
            };
            let text = if name == "onlylink_send" {
                let t = get_str(args, "text");
                if t.is_empty() {
                    return ("缺少 text".into(), true);
                }
                t
            } else {
                String::new()
            };
            if name != "onlylink_send" && no == 0 {
                let card = card_arg(args);
                let addr = get_str(args, "addr");
                if !card.is_empty() || !addr.is_empty() {
                    let target = if !card.is_empty() {
                        card
                    } else {
                        format!("adb:{}", addr)
                    };
                    let res = {
                        let mut st = api.lock().unwrap();
                        let kind_hint = if target.starts_with("adb:") { "adb" } else { "" };
                        st.queue(act, 0, &target, "", kind_hint, "", "", "", "", 0, 0)
                    };
                    return handle_queued(api, res, "已完成").await;
                }
            }
            if no == 0 {
                return ("缺少 no（会话编号），或提供 ADB 设备的 card / addr".into(), true);
            }
            let res = {
                let mut st = api.lock().unwrap();
                st.queue(act, no, &text, "", "", "", "", "", "", 0, 0)
            };
            handle_queued(api, res, "已完成").await
        }
        "onlylink_create_card" => {
            let kind = get_str(args, "kind");
            let mut host = get_str(args, "host");
            let addr = get_str(args, "addr");
            let user = get_str(args, "user");
            let com = get_str(args, "com");
            let name = get_str(args, "name");
            let port = get_int(args, "port");
            let baud = get_int(args, "baud");
            let kind = if kind.is_empty() {
                if !com.is_empty() {
                    "serial".to_string()
                } else if !addr.is_empty() {
                    "adb".to_string()
                } else {
                    "ssh".to_string()
                }
            } else {
                kind.to_ascii_lowercase()
            };
            if kind == "adb" {
                if host.is_empty() {
                    host = addr;
                }
                if host.is_empty() {
                    return ("kind=adb 需要 addr（如 192.168.1.5:5555）".into(), true);
                }
            }
            if kind == "ssh" && host.is_empty() {
                return ("kind=ssh 需要 host".into(), true);
            }
            if kind == "serial" && com.is_empty() {
                return ("kind=serial 需要 com（如 COM3）".into(), true);
            }
            let res = {
                let mut st = api.lock().unwrap();
                st.queue("create", 0, "", "", &kind, &host, &user, &name, &com, port, baud)
            };
            handle_queued(api, res, "已创建").await
        }
        "onlylink_clear_serial_log" => {
            let card = card_arg(args);
            if card.is_empty() {
                return ("缺少 card".into(), true);
            }
            let res = {
                let mut st = api.lock().unwrap();
                st.queue("clearlog", 0, &card, "", "serial", "", "", "", "", 0, 0)
            };
            handle_queued(api, res, "已清空串口日志").await
        }
        "onlylink_open_card" | "onlylink_delete_card" => {
            let card = card_arg(args);
            if card.is_empty() {
                return ("缺少 card".into(), true);
            }
            let act = if name == "onlylink_open_card" {
                "open"
            } else {
                "delete"
            };
            let res = {
                let mut st = api.lock().unwrap();
                st.queue(act, 0, &card, "", "", "", "", "", "", 0, 0)
            };
            handle_queued(api, res, "已完成").await
        }
        "onlylink_reset_password" => {
            let card = card_arg(args);
            let pass = get_str(args, "password");
            if card.is_empty() {
                return ("缺少 card".into(), true);
            }
            if pass.is_empty() {
                return ("缺少 password（新密码）".into(), true);
            }
            let res = {
                let mut st = api.lock().unwrap();
                st.queue("setpass", 0, &card, &pass, "", "", "", "", "", 0, 0)
            };
            handle_queued(api, res, "已完成").await
        }
        _ => ("未知工具".into(), true),
    }
}

fn card_arg(args: &Value) -> String {
    match args.get("card") {
        Some(Value::Number(n)) => n.to_string(),
        Some(Value::String(s)) => s.clone(),
        _ => String::new(),
    }
}

async fn handle_queued(
    api: &Api,
    res: Result<i64, String>,
    done_word: &str,
) -> (String, bool) {
    let id = match res {
        Ok(id) => id,
        Err(e) if e == "busy" => return ("动作队列已满，请稍后重试".into(), true),
        Err(need) => {
            return (
                format!("权限不足：需要开启「{}」", perm_label(&need)),
                true,
            )
        }
    };
    match wait_action(api, id).await {
        None => ("已下发，但界面 9 秒内没有回执（确认 ONLYLINK 窗口未最小化到托盘）".into(), true),
        Some((ok, msg)) => {
            let tail = if msg.is_empty() {
                done_word.to_string()
            } else {
                msg
            };
            (
                format!("{}{}", if ok { "成功：" } else { "失败：" }, tail),
                !ok,
            )
        }
    }
}


pub async fn handle_mcp(api: &Api, method: &str, token: &str, body: Option<&Value>) -> (u16, String) {
    if method != "POST" {
        return (405, String::new());
    }
    {
        let st = api.lock().unwrap();
        if !bv(&st.cfg, "enabled", true) {
            return (
                403,
                json!({"jsonrpc":"2.0","id":null,"error":{"code":-32000,"message":"API 已在设置中关闭"}})
                    .to_string(),
            );
        }
    }
    if !token_ok(api, token) {
        return (
            401,
            json!({"jsonrpc":"2.0","id":null,"error":{"code":-32001,"message":"缺少或错误的访问令牌"}})
                .to_string(),
        );
    }
    let body = match body {
        Some(b) if b.as_object().map(|o| !o.is_empty()).unwrap_or(false) => b.clone(),
        _ => {
            return (
                400,
                json!({"jsonrpc":"2.0","id":null,"error":{"code":-32700,"message":"空请求"}})
                    .to_string(),
            )
        }
    };
    let id = body.get("id").cloned().unwrap_or(Value::Null);
    let m = get_str(&body, "method");
    match m.as_str() {
        "initialize" => (
            200,
            json!({"jsonrpc":"2.0","id":id,"result":{"protocolVersion":"2024-11-05","capabilities":{"tools":{"listChanged":false}},"serverInfo":{"name":"ssh-link","version":"1.0"}}})
                .to_string(),
        ),
        "notifications/initialized" | "initialized" => (202, String::new()),
        "ping" => (200, json!({"jsonrpc":"2.0","id":id,"result":{}}).to_string()),
        "tools/list" => {
            let tools: Value = serde_json::from_str(MCP_TOOLS).unwrap_or(json!({"tools":[]}));
            let mut o = Map::new();
            o.insert("jsonrpc".into(), json!("2.0"));
            o.insert("id".into(), id);
            o.insert("result".into(), tools);
            (200, Value::Object(o).to_string())
        }
        "tools/call" => {
            let name = body
                .get("params")
                .and_then(|p| p.get("name"))
                .and_then(|x| x.as_str())
                .map(|s| s.to_string())
                .unwrap_or_else(|| get_str(&body, "name"));
            let args = body
                .get("params")
                .and_then(|p| p.get("arguments"))
                .cloned()
                .or_else(|| body.get("arguments").cloned())
                .unwrap_or(json!({}));
            if name.is_empty() {
                return (200, mcp_result(&id, "缺少工具名", true));
            }
            let (txt, is_err) = mcp_run(api, &name, &args).await;
            (200, mcp_result(&id, &txt, is_err))
        }
        _ => (200, mcp_error(&id, -32601, "不支持的方法")),
    }
}