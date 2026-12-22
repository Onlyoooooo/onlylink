

use crate::util::now_ms;
use serde_json::{json, Map, Value};
use std::path::PathBuf;
use std::sync::{Arc, Mutex};

pub type Api = Arc<Mutex<ApiState>>;

const SNAP_MAX: usize = 256 * 1024;
const ACT_MAX: usize = 32;
const ACT_TTL: u128 = 120_000;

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
        "rev": 2,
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
                        cfg[k] = v.clone();
                    }
                }
            }
        }
        
        if legacy_cfg {
            cfg["enabled"] = json!(false);
        }
        cfg["rev"] = json!(2);
        
        if !cfg.get("serialView").is_some() || cfg["serialView"].is_null() {
            cfg["serialView"] = json!(bv(&cfg, "view", true));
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
        ] {
            out.insert(k.to_string(), json!(bv(&self.cfg, k, false)));
        }
        out.insert("port".into(), json!(self.port));
        out.insert("token".into(), json!(self.token()));
        out.insert("rev".into(), json!(self.cfg.get("rev").and_then(|x| x.as_i64()).unwrap_or(2)));
        if let Ok(text) = serde_json::to_string_pretty(&Value::Object(out)) {
            let _ = std::fs::write(&path, text);
        }
    }

    pub fn write_endpoint(&self) {
        let token = self.token();
        let mut ssh: Vec<Value> = Vec::new();
        let mut ser: Vec<Value> = Vec::new();
        let groups: Vec<(&str, Vec<&str>)> = vec![
            (
                "ssh",
                vec![
                    "view",
                    "control",
                    "command",
                    "reconnect",
                    "resetPassword",
                    "create",
                    "open",
                    "delete",
                ],
            ),
            (
                "serial",
                vec![
                    "view",
                    "control",
                    "command",
                    "reconnect",
                    "create",
                    "open",
                    "delete",
                ],
            ),
        ];
        for (k, list) in groups {
            let mut perms = Vec::new();
            for p in list {
                let (key, on) = match (k, p) {
                    ("ssh", "view") => ("view", bv(&self.cfg, "view", true)),
                    ("ssh", "control") => ("control", bv(&self.cfg, "control", false)),
                    ("ssh", "command") => ("command", bv(&self.cfg, "command", false)),
                    ("ssh", "reconnect") => ("reconnect", bv(&self.cfg, "reconnect", false)),
                    ("ssh", "resetPassword") => {
                        ("resetPassword", bv(&self.cfg, "resetPassword", false))
                    }
                    ("ssh", "create") => ("create", bv(&self.cfg, "create", false)),
                    ("ssh", "open") => ("open", bv(&self.cfg, "open", false)),
                    ("ssh", "delete") => ("delete", bv(&self.cfg, "delete", false)),
                    ("serial", "view") => ("view", bv(&self.cfg, "serialView", true)),
                    ("serial", "control") => ("control", bv(&self.cfg, "serialControl", false)),
                    ("serial", "command") => ("command", bv(&self.cfg, "serialCommand", false)),
                    ("serial", "reconnect") => {
                        ("reconnect", bv(&self.cfg, "serialReconnect", false))
                    }
                    ("serial", "create") => ("create", bv(&self.cfg, "serialCreate", false)),
                    ("serial", "open") => ("open", bv(&self.cfg, "serialOpen", false)),
                    ("serial", "delete") => ("delete", bv(&self.cfg, "serialDelete", false)),
                    _ => ("", false),
                };
                if on {
                    perms.push(json!(key));
                }
            }
            if k == "ssh" {
                ssh = perms;
            } else {
                ser = perms;
            }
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
            "permissions": { "ssh": ssh, "serial": ser },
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

    fn perm_of(&self, action: &str, serial: bool) -> &'static str {
        match (action, serial) {
            ("send", true) => "serialCommand",
            ("send", false) => "command",
            ("disconnect", true) => "serialControl",
            ("disconnect", false) => "control",
            ("reconnect", true) => "serialReconnect",
            ("reconnect", false) => "reconnect",
            ("setpass", _) => "resetPassword",
            ("clearlog", _) => "serialClearLog",
            ("create", true) => "serialCreate",
            ("create", false) => "create",
            ("open", true) => "serialOpen",
            ("open", false) => "open",
            ("delete", true) => "serialDelete",
            ("delete", false) => "delete",
            _ => "",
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
        let kind = if !kind_hint.is_empty() {
            kind_hint.to_string()
        } else if action == "create" {
            if com.is_empty() {
                "ssh".into()
            } else {
                "serial".into()
            }
        } else if matches!(action, "open" | "delete" | "clearlog") {
            if card_key_is_serial(text) {
                "serial".into()
            } else {
                "ssh".into()
            }
        } else if matches!(action, "send" | "disconnect" | "reconnect") {
            self.session_kind(session).unwrap_or_else(|| "ssh".into())
        } else {
            "ssh".into()
        };
        let serial = kind == "serial";
        let view_ok = if serial {
            bv(&self.cfg, "serialView", true)
        } else {
            bv(&self.cfg, "view", true)
        };
        let allowed = match action {
            "setpass" => bv(&self.cfg, "resetPassword", false),
            "send" => {
                view_ok
                    && if serial {
                        bv(&self.cfg, "serialCommand", false)
                    } else {
                        bv(&self.cfg, "command", false)
                    }
            }
            "disconnect" => {
                view_ok
                    && if serial {
                        bv(&self.cfg, "serialControl", false)
                    } else {
                        bv(&self.cfg, "control", false)
                    }
            }
            "reconnect" => {
                view_ok
                    && if serial {
                        bv(&self.cfg, "serialReconnect", false)
                    } else {
                        bv(&self.cfg, "reconnect", false)
                    }
            }
            "clearlog" => bv(&self.cfg, "serialClearLog", false),
            "create" => {
                view_ok
                    && if serial {
                        bv(&self.cfg, "serialCreate", false)
                    } else {
                        bv(&self.cfg, "create", false)
                    }
            }
            "open" => {
                view_ok
                    && if serial {
                        bv(&self.cfg, "serialOpen", false)
                    } else {
                        bv(&self.cfg, "open", false)
                    }
            }
            "delete" => {
                view_ok
                    && if serial {
                        bv(&self.cfg, "serialDelete", false)
                    } else {
                        bv(&self.cfg, "delete", false)
                    }
            }
            _ => return Err("unsupported".into()),
        };
        if !allowed {
            return Err(self.perm_of(action, serial).to_string());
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

pub fn perm_label(key: &str) -> &'static str {
    match key {
        "command" => "SSH 发送命令",
        "serialCommand" => "串口发送指令",
        "control" => "SSH 断开连接",
        "serialControl" => "串口关闭",
        "reconnect" => "SSH 重新连接",
        "serialReconnect" => "串口重新连接",
        "serialClearLog" => "串口清空日志",
        "resetPassword" => "重置密码",
        "create" => "SSH 新建会话",
        "serialCreate" => "串口新建会话",
        "open" => "SSH 打开会话",
        "serialOpen" => "串口打开会话",
        "delete" => "SSH 删除会话",
        "serialDelete" => "串口删除会话",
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
        let st = api.lock().unwrap();
        let full = token_ok(api, &token);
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
            if !view && !sview {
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
        "terminal" => {
            let no = query_get(query, "no").parse::<i64>().unwrap_or(0);
            let st = api.lock().unwrap();
            let serial = st.session_kind(no).as_deref() == Some("serial");
            let allowed = if serial {
                bv(&st.cfg, "serialView", true)
            } else {
                bv(&st.cfg, "view", true)
            };
            if !allowed {
                return (
                    403,
                    json!({"ok":false,"error":"permission_denied","need":"view"}).to_string(),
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
                let res = {
                    let mut st = api.lock().unwrap();
                    st.queue(
                        &action,
                        get_int(body, "session"),
                        &text,
                        &get_str(body, "password"),
                        &get_str(body, "kind"),
                        &get_str(body, "host"),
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
                        "支持 send / disconnect / reconnect / setpass / create / open / delete",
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
                if !view && !sview {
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
{"name":"onlylink_state","description":"读取 ONLYLINK 当前状态：模式、会话列表（含每会话最近终端片段）、串口端口、已保存的卡片。","inputSchema":{"type":"object","properties":{}}},
{"name":"onlylink_terminal","description":"读取某个 SSH 或串口会话最近 80 行终端文本，需要对应类型的查看信息权限。","inputSchema":{"type":"object","properties":{"no":{"type":"integer","description":"会话编号，取自 onlylink_state 的 sessions[].no"}},"required":["no"]}},
{"name":"onlylink_send","description":"向已连接的 SSH 或串口会话发送命令/指令（自动补回车或换行），需要对应类型的发送权限。","inputSchema":{"type":"object","properties":{"no":{"type":"integer"},"text":{"type":"string"}},"required":["no","text"]}},
{"name":"onlylink_disconnect","description":"断开 SSH 会话或关闭串口（保留标签），需要对应类型的断开/关闭权限。","inputSchema":{"type":"object","properties":{"no":{"type":"integer"}},"required":["no"]}},
{"name":"onlylink_reconnect","description":"重新连接已断开的 SSH 会话或重新打开串口，需要对应类型的「重新连接」权限。","inputSchema":{"type":"object","properties":{"no":{"type":"integer"}},"required":["no"]}},
{"name":"onlylink_create_card","description":"新建一个会话。kind=ssh 需 host，可选 port/user/name；kind=serial 需 com，可选 baud/name。需要对应类型的「新建会话」权限。","inputSchema":{"type":"object","properties":{"kind":{"type":"string","enum":["ssh","serial"]},"host":{"type":"string"},"port":{"type":"integer"},"user":{"type":"string"},"com":{"type":"string","description":"串口号，如 COM3"},"baud":{"type":"integer"},"name":{"type":"string","description":"会话备注名"}},"required":["kind"]}},
{"name":"onlylink_open_card","description":"打开会话并发起连接。card 取 onlylink_state 的 cards[].index（SSH）或 cards[].id（串口）。需要对应类型的「打开会话」权限。","inputSchema":{"type":"object","properties":{"card":{"type":["integer","string"]}},"required":["card"]}},
{"name":"onlylink_delete_card","description":"删除会话（只删本机记录，不动服务器），需要对应类型的「删除会话」权限。","inputSchema":{"type":"object","properties":{"card":{"type":["integer","string"]}},"required":["card"]}},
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
        "onlylink_state" => {
            let st = api.lock().unwrap();
            let view = bv(&st.cfg, "view", true);
            let sview = bv(&st.cfg, "serialView", true);
            if !view && !sview {
                return ("权限不足：需要开启 SSH 或串口的「查看信息」".into(), true);
            }
            if st.snap.is_none() {
                return ("界面尚未上报状态，请保持 ONLYLINK 窗口打开".into(), true);
            }
            let v = st.public_snapshot().unwrap_or(json!({}));
            (v.to_string(), false)
        }
        "onlylink_terminal" => {
            let st = api.lock().unwrap();
            let serial = st.session_kind(no).as_deref() == Some("serial");
            let allowed = if serial {
                bv(&st.cfg, "serialView", true)
            } else {
                bv(&st.cfg, "view", true)
            };
            if !allowed {
                return (
                    format!(
                        "权限不足：需要开启「{}」",
                        if serial { "串口查看信息" } else { "SSH 查看信息" }
                    ),
                    true,
                );
            }
            match st.tail(no) {
                Some(t) => (t, false),
                None => ("会话不存在或界面尚未上报状态".into(), true),
            }
        }
        "onlylink_send" | "onlylink_disconnect" | "onlylink_reconnect" => {
            let text = if name == "onlylink_send" {
                let t = get_str(args, "text");
                if t.is_empty() {
                    return ("缺少 text".into(), true);
                }
                t
            } else {
                String::new()
            };
            if no == 0 {
                return ("缺少 no（会话编号）".into(), true);
            }
            let act = match name {
                "onlylink_send" => "send",
                "onlylink_disconnect" => "disconnect",
                _ => "reconnect",
            };
            let res = {
                let mut st = api.lock().unwrap();
                st.queue(act, no, &text, "", "", "", "", "", "", 0, 0)
            };
            run_queued(api, res).await
        }
        "onlylink_create_card" => {
            let kind = get_str(args, "kind");
            let host = get_str(args, "host");
            let user = get_str(args, "user");
            let com = get_str(args, "com");
            let name = get_str(args, "name");
            let port = get_int(args, "port");
            let baud = get_int(args, "baud");
            let kind = if kind.is_empty() {
                if com.is_empty() {
                    "ssh".to_string()
                } else {
                    "serial".to_string()
                }
            } else {
                kind
            };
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

async fn run_queued(
    api: &Api,
    res: Result<i64, String>,
) -> (String, bool) {
    handle_queued(api, res, "已完成").await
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