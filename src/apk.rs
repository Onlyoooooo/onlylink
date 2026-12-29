use serde_json::{json, Map, Value};
use std::collections::BTreeSet;
use std::fs;

struct ZipEntry {
    name: String,
    method: u16,
    comp_size: usize,
    uncomp_size: usize,
    local_off: usize,
}

struct BitReader<'a> {
    data: &'a [u8],
    pos: usize,
    bit: u32,
    nbits: u32,
}

impl<'a> BitReader<'a> {
    fn new(data: &'a [u8]) -> Self {
        Self { data, pos: 0, bit: 0, nbits: 0 }
    }

    fn bits(&mut self, n: u32) -> Result<u32, String> {
        if n == 0 {
            return Ok(0);
        }
        while self.nbits < n {
            if self.pos >= self.data.len() {
                return Err("压缩数据不完整".into());
            }
            self.bit |= (self.data[self.pos] as u32) << self.nbits;
            self.pos += 1;
            self.nbits += 8;
        }
        let v = self.bit & ((1u32 << n) - 1);
        self.bit >>= n;
        self.nbits -= n;
        Ok(v)
    }

    fn align(&mut self) {
        self.bit = 0;
        self.nbits = 0;
    }
}

struct Huffman {
    entries: Vec<(u8, u16, u16)>,
    max_len: u8,
}

impl Huffman {
    fn build(lengths: &[u8]) -> Result<Self, String> {
        let max_len = lengths.iter().copied().max().unwrap_or(0);
        if max_len == 0 {
            return Ok(Self { entries: Vec::new(), max_len: 0 });
        }
        if max_len > 15 {
            return Err("无效的 Huffman 码长".into());
        }
        let mut bl_count = vec![0u32; max_len as usize + 1];
        for &l in lengths {
            if l > 0 {
                bl_count[l as usize] += 1;
            }
        }
        let mut next_code = vec![0u32; max_len as usize + 1];
        let mut code = 0u32;
        for bits in 1..=max_len as usize {
            code = (code + bl_count[bits - 1]) << 1;
            next_code[bits] = code;
        }
        let mut entries = Vec::new();
        for (sym, &len) in lengths.iter().enumerate() {
            if len > 0 {
                let c = next_code[len as usize];
                next_code[len as usize] += 1;
                entries.push((len, c as u16, sym as u16));
            }
        }
        Ok(Self { entries, max_len })
    }

    fn decode(&self, br: &mut BitReader) -> Result<u16, String> {
        if self.max_len == 0 {
            return Err("缺少 Huffman 编码表".into());
        }
        let mut code = 0u16;
        for len in 1..=self.max_len {
            let b = br.bits(1)? as u16;
            code = (code << 1) | b;
            for &(l, c, sym) in &self.entries {
                if l == len && c == code {
                    return Ok(sym);
                }
            }
        }
        Err("无效的 deflate 编码".into())
    }
}

const LEN_BASE: [u16; 29] = [
    3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115,
    131, 163, 195, 227, 258,
];
const LEN_EXTRA: [u8; 29] = [
    0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0,
];
const DIST_BASE: [u16; 30] = [
    1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537,
    2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577,
];
const DIST_EXTRA: [u8; 30] = [
    0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12,
    13, 13,
];

fn fixed_trees() -> Result<(Huffman, Huffman), String> {
    let mut lit = vec![0u8; 288];
    for i in 0..144 {
        lit[i] = 8;
    }
    for i in 144..256 {
        lit[i] = 9;
    }
    for i in 256..280 {
        lit[i] = 7;
    }
    for i in 280..288 {
        lit[i] = 8;
    }
    let dist = vec![5u8; 32];
    Ok((Huffman::build(&lit)?, Huffman::build(&dist)?))
}

fn inflate_raw(data: &[u8], limit: usize) -> Result<Vec<u8>, String> {
    let mut br = BitReader::new(data);
    let mut out: Vec<u8> = Vec::new();
    loop {
        let last = br.bits(1)? == 1;
        let btype = br.bits(2)?;
        match btype {
            0 => {
                br.align();
                let len = br.bits(16)? as usize;
                let nlen = br.bits(16)? as usize;
                if (len ^ 0xFFFF) != nlen {
                    return Err("无效的存储块".into());
                }
                for _ in 0..len {
                    if out.len() >= limit {
                        return Ok(out);
                    }
                    out.push(br.bits(8)? as u8);
                }
            }
            1 | 2 => {
                let (lit, dist) = if btype == 1 {
                    fixed_trees()?
                } else {
                    let hlit = br.bits(5)? as usize + 257;
                    let hdist = br.bits(5)? as usize + 1;
                    let hclen = br.bits(4)? as usize + 4;
                    let order = [16usize, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
                    let mut cl = vec![0u8; 19];
                    for i in 0..hclen {
                        cl[order[i]] = br.bits(3)? as u8;
                    }
                    let cl_tree = Huffman::build(&cl)?;
                    let total = hlit + hdist;
                    let mut lengths: Vec<u8> = Vec::with_capacity(total);
                    while lengths.len() < total {
                        let sym = cl_tree.decode(&mut br)?;
                        match sym {
                            0..=15 => lengths.push(sym as u8),
                            16 => {
                                if lengths.is_empty() {
                                    return Err("无效的码长重复".into());
                                }
                                let prev = *lengths.last().unwrap();
                                let rep = br.bits(2)? as usize + 3;
                                for _ in 0..rep {
                                    if lengths.len() >= total {
                                        break;
                                    }
                                    lengths.push(prev);
                                }
                            }
                            17 => {
                                let rep = br.bits(3)? as usize + 3;
                                for _ in 0..rep {
                                    if lengths.len() >= total {
                                        break;
                                    }
                                    lengths.push(0);
                                }
                            }
                            18 => {
                                let rep = br.bits(7)? as usize + 11;
                                for _ in 0..rep {
                                    if lengths.len() >= total {
                                        break;
                                    }
                                    lengths.push(0);
                                }
                            }
                            _ => return Err("无效的码长符号".into()),
                        }
                    }
                    let lit_tree = Huffman::build(&lengths[..hlit])?;
                    let dist_tree = Huffman::build(&lengths[hlit..])?;
                    (lit_tree, dist_tree)
                };
                loop {
                    let sym = lit.decode(&mut br)?;
                    if sym < 256 {
                        if out.len() >= limit {
                            return Ok(out);
                        }
                        out.push(sym as u8);
                    } else if sym == 256 {
                        break;
                    } else {
                        let li = (sym - 257) as usize;
                        if li >= LEN_BASE.len() {
                            return Err("无效的长度编码".into());
                        }
                        let len = LEN_BASE[li] as usize + br.bits(LEN_EXTRA[li] as u32)? as usize;
                        let di = dist.decode(&mut br)? as usize;
                        if di >= DIST_BASE.len() {
                            return Err("无效的距离编码".into());
                        }
                        let distance = DIST_BASE[di] as usize + br.bits(DIST_EXTRA[di] as u32)? as usize;
                        if distance == 0 || distance > out.len() {
                            return Err("无效的压缩回溯距离".into());
                        }
                        for _ in 0..len {
                            if out.len() >= limit {
                                return Ok(out);
                            }
                            let b = out[out.len() - distance];
                            out.push(b);
                        }
                    }
                }
            }
            _ => return Err("不支持的压缩方式".into()),
        }
        if last {
            break;
        }
    }
    Ok(out)
}

fn u16le(d: &[u8], o: usize) -> u16 {
    u16::from_le_bytes([d[o], d[o + 1]])
}

fn u32le(d: &[u8], o: usize) -> u32 {
    u32::from_le_bytes([d[o], d[o + 1], d[o + 2], d[o + 3]])
}

fn u64le(d: &[u8], o: usize) -> u64 {
    u64::from_le_bytes([d[o], d[o + 1], d[o + 2], d[o + 3], d[o + 4], d[o + 5], d[o + 6], d[o + 7]])
}

fn find_eocd(d: &[u8]) -> Option<usize> {
    if d.len() < 22 {
        return None;
    }
    let start = d.len().saturating_sub(65557);
    let mut i = d.len() - 22;
    loop {
        if d[i..i + 4] == [0x50, 0x4b, 0x05, 0x06] {
            let comment_len = u16le(d, i + 20) as usize;
            if i + 22 + comment_len <= d.len() {
                return Some(i);
            }
        }
        if i == start {
            break;
        }
        i -= 1;
    }
    None
}

fn read_zip_entries(d: &[u8]) -> Result<(Vec<ZipEntry>, usize), String> {
    let eocd = find_eocd(d).ok_or_else(|| "不是有效的 ZIP/APK 文件".to_string())?;
    let count = u16le(d, eocd + 10) as usize;
    let cd_size = u32le(d, eocd + 12) as usize;
    let cd_off = u32le(d, eocd + 16) as usize;
    if cd_off == 0xFFFF_FFFF || cd_size == 0xFFFF_FFFF || count == 0xFFFF {
        return Err("暂不支持 ZIP64 格式的 APK".into());
    }
    if cd_off + cd_size > d.len() {
        return Err("ZIP 中央目录超出文件范围".into());
    }
    let mut entries = Vec::with_capacity(count);
    let mut p = cd_off;
    for _ in 0..count {
        if p + 46 > d.len() || d[p..p + 4] != [0x50, 0x4b, 0x01, 0x02] {
            break;
        }
        let method = u16le(d, p + 10);
        let comp_size = u32le(d, p + 20) as usize;
        let uncomp_size = u32le(d, p + 24) as usize;
        let nlen = u16le(d, p + 28) as usize;
        let elen = u16le(d, p + 30) as usize;
        let clen = u16le(d, p + 32) as usize;
        let local_off = u32le(d, p + 42) as usize;
        if p + 46 + nlen > d.len() {
            break;
        }
        let name = String::from_utf8_lossy(&d[p + 46..p + 46 + nlen]).to_string();
        entries.push(ZipEntry { name, method, comp_size, uncomp_size, local_off });
        p += 46 + nlen + elen + clen;
    }
    Ok((entries, cd_off))
}

fn entry_data(d: &[u8], e: &ZipEntry, limit: usize) -> Result<Vec<u8>, String> {
    let o = e.local_off;
    if o + 30 > d.len() || d[o..o + 4] != [0x50, 0x4b, 0x03, 0x04] {
        return Err(format!("无效的 ZIP 条目：{}", e.name));
    }
    let nlen = u16le(d, o + 26) as usize;
    let elen = u16le(d, o + 28) as usize;
    let start = o + 30 + nlen + elen;
    let end = start + e.comp_size;
    if end > d.len() {
        return Err(format!("ZIP 条目数据越界：{}", e.name));
    }
    let raw = &d[start..end];
    match e.method {
        0 => Ok(raw[..raw.len().min(limit)].to_vec()),
        8 => inflate_raw(raw, limit.min(e.uncomp_size.max(1))),
        m => Err(format!("不支持的压缩方式 {}：{}", m, e.name)),
    }
}

struct StringPool {
    strings: Vec<String>,
}

impl StringPool {
    fn get(&self, idx: u32) -> String {
        if idx == 0xFFFF_FFFF || idx as usize >= self.strings.len() {
            String::new()
        } else {
            self.strings[idx as usize].clone()
        }
    }
}

fn parse_string_pool(d: &[u8], chunk: usize) -> Result<StringPool, String> {
    let hsize = u16le(d, chunk + 2) as usize;
    let count = u32le(d, chunk + 8) as usize;
    let flags = u32le(d, chunk + 16);
    let strings_start = u32le(d, chunk + 20) as usize;
    let utf8 = flags & 0x100 != 0;
    let offsets_base = chunk + hsize;
    let data_base = chunk + strings_start;
    let mut strings = Vec::with_capacity(count);
    for i in 0..count {
        let off_pos = offsets_base + i * 4;
        if off_pos + 4 > d.len() {
            break;
        }
        let off = u32le(d, off_pos) as usize;
        let mut p = data_base + off;
        if p >= d.len() {
            strings.push(String::new());
            continue;
        }
        if utf8 {
            let mut char_len = d[p] as usize;
            p += 1;
            if char_len & 0x80 != 0 {
                if p >= d.len() {
                    strings.push(String::new());
                    continue;
                }
                char_len = ((char_len & 0x7F) << 8) | d[p] as usize;
                p += 1;
            }
            let byte_len = if p < d.len() && d[p] & 0x80 != 0 {
                if p + 1 >= d.len() {
                    strings.push(String::new());
                    continue;
                }
                let b = (((d[p] & 0x7F) as usize) << 8) | d[p + 1] as usize;
                p += 2;
                b
            } else if p < d.len() {
                let b = d[p] as usize;
                p += 1;
                b
            } else {
                0
            };
            let _ = char_len;
            let end = (p + byte_len).min(d.len());
            strings.push(String::from_utf8_lossy(&d[p..end]).to_string());
        } else {
            let mut char_len = u16le(d, p) as usize;
            p += 2;
            if char_len & 0x8000 != 0 {
                if p + 2 > d.len() {
                    strings.push(String::new());
                    continue;
                }
                char_len = ((char_len & 0x7FFF) << 16) | u16le(d, p) as usize;
                p += 2;
            }
            let end = (p + char_len * 2).min(d.len());
            let mut units = Vec::with_capacity(char_len);
            let mut q = p;
            while q + 1 < end {
                units.push(u16le(d, q));
                q += 2;
            }
            strings.push(String::from_utf16_lossy(&units));
        }
    }
    Ok(StringPool { strings })
}

fn typed_value(pool: &StringPool, raw_idx: u32, dtype: u8, data: u32) -> String {
    if let Some(s) = pool.strings.get(raw_idx as usize) {
        return s.clone();
    }
    match dtype {
        0x03 => pool.get(data),
        0x01 => format!("@0x{:08x}", data),
        0x02 => format!("?0x{:08x}", data),
        0x10 => (data as i32).to_string(),
        0x11 => format!("0x{:x}", data),
        0x12 => if data != 0 { "true".into() } else { "false".into() },
        0x04 => f32::from_bits(data).to_string(),
        _ => format!("0x{:x}", data),
    }
}

struct CompTemp {
    kind: String,
    name: String,
    exported: String,
    permission: String,
    depth: usize,
    has_main: bool,
    has_launcher: bool,
    has_filter: bool,
}

#[derive(Default)]
struct ManifestData {
    package: String,
    version_name: String,
    version_code: String,
    compile_sdk: String,
    split: String,
    min_sdk: String,
    target_sdk: String,
    label: String,
    debuggable: bool,
    cleartext: Option<bool>,
    allow_backup: Option<bool>,
    theme: String,
    icon: String,
    permissions: Vec<String>,
    features: Vec<String>,
    components: Vec<CompTemp>,
    launchers: Vec<String>,
    found: bool,
}

fn attr_get(attrs: &[(String, String)], key: &str) -> String {
    for (k, v) in attrs {
        if k == key {
            return v.clone();
        }
    }
    String::new()
}

fn attr_opt(attrs: &[(String, String)], key: &str) -> Option<String> {
    for (k, v) in attrs {
        if k == key {
            return Some(v.clone());
        }
    }
    None
}

fn parse_bool(s: &str) -> Option<bool> {
    match s.to_ascii_lowercase().as_str() {
        "true" | "1" => Some(true),
        "false" | "0" => Some(false),
        _ => None,
    }
}

fn parse_axml(d: &[u8]) -> Result<ManifestData, String> {
    if d.len() < 8 {
        return Err("AndroidManifest.xml 数据过短".into());
    }
    let mut pool = StringPool { strings: Vec::new() };
    let mut out = ManifestData::default();
    let mut current: Option<CompTemp> = None;
    let mut depth: usize = 0;
    let mut idx = 8usize;
    while idx + 8 <= d.len() {
        let typ = u16le(d, idx);
        let _hsize = u16le(d, idx + 2) as usize;
        let csize = u32le(d, idx + 4) as usize;
        if csize < 8 || idx + csize > d.len() {
            break;
        }
        match typ {
            0x0001 => {
                if let Ok(p) = parse_string_pool(d, idx) {
                    pool = p;
                }
            }
            0x0102 => {
                depth += 1;
                let attr_start = u16le(d, idx + 24) as usize;
                let attr_size = u16le(d, idx + 26) as usize;
                let attr_count = u16le(d, idx + 28) as usize;
                let name_idx = u32le(d, idx + 20);
                let name = pool.get(name_idx);
                let base = idx + 16 + attr_start;
                let stride = if attr_size >= 20 { attr_size } else { 20 };
                let mut attrs: Vec<(String, String)> = Vec::with_capacity(attr_count);
                for i in 0..attr_count {
                    let ap = base + i * stride;
                    if ap + 20 > idx + csize {
                        break;
                    }
                    let aname = pool.get(u32le(d, ap + 4));
                    let raw = u32le(d, ap + 8);
                    let dtype = d[ap + 15];
                    let adata = u32le(d, ap + 16);
                    if !aname.is_empty() {
                        attrs.push((aname, typed_value(&pool, raw, dtype, adata)));
                    }
                }
                match name.as_str() {
                    "manifest" if depth == 1 => {
                        out.found = true;
                        out.package = attr_get(&attrs, "package");
                        out.version_name = attr_get(&attrs, "versionName");
                        out.version_code = attr_get(&attrs, "versionCode");
                        out.compile_sdk = attr_get(&attrs, "compileSdkVersion");
                        out.split = attr_get(&attrs, "split");
                    }
                    "uses-sdk" if depth == 2 => {
                        out.min_sdk = attr_get(&attrs, "minSdkVersion");
                        out.target_sdk = attr_get(&attrs, "targetSdkVersion");
                    }
                    "uses-permission" | "uses-permission-sdk-23" if depth == 2 => {
                        let p = attr_get(&attrs, "name");
                        if !p.is_empty() && !out.permissions.contains(&p) {
                            out.permissions.push(p);
                        }
                    }
                    "uses-feature" if depth == 2 => {
                        let f = attr_get(&attrs, "name");
                        if !f.is_empty() && !out.features.contains(&f) {
                            out.features.push(f);
                        }
                    }
                    "application" if depth == 2 => {
                        out.label = attr_get(&attrs, "label");
                        out.theme = attr_get(&attrs, "theme");
                        out.icon = attr_get(&attrs, "icon");
                        out.debuggable = attr_opt(&attrs, "debuggable").and_then(|x| parse_bool(&x)).unwrap_or(false);
                        out.cleartext = attr_opt(&attrs, "usesCleartextTraffic").and_then(|x| parse_bool(&x));
                        out.allow_backup = attr_opt(&attrs, "allowBackup").and_then(|x| parse_bool(&x));
                    }
                    "activity" | "activity-alias" | "service" | "receiver" | "provider" => {
                        if let Some(prev) = current.take() {
                            finalize_comp(&mut out, prev);
                        }
                        if out.components.len() + out.launchers.len() < 400 {
                            current = Some(CompTemp {
                                kind: name.clone(),
                                name: attr_get(&attrs, "name"),
                                exported: attr_get(&attrs, "exported"),
                                permission: attr_get(&attrs, "permission"),
                                depth,
                                has_main: false,
                                has_launcher: false,
                                has_filter: false,
                            });
                        }
                    }
                    "action" => {
                        if let Some(c) = current.as_mut() {
                            if attr_get(&attrs, "name") == "android.intent.action.MAIN" {
                                c.has_main = true;
                            }
                        }
                    }
                    "category" => {
                        if let Some(c) = current.as_mut() {
                            if attr_get(&attrs, "name") == "android.intent.category.LAUNCHER" {
                                c.has_launcher = true;
                            }
                        }
                    }
                    "intent-filter" => {
                        if let Some(c) = current.as_mut() {
                            c.has_filter = true;
                        }
                    }
                    _ => {}
                }
            }
            0x0103 => {
                if let Some(c) = current.as_ref() {
                    if c.depth == depth {
                        if let Some(done) = current.take() {
                            finalize_comp(&mut out, done);
                        }
                    }
                }
                depth = depth.saturating_sub(1);
            }
            _ => {}
        }
        idx += csize;
    }
    if let Some(done) = current.take() {
        finalize_comp(&mut out, done);
    }
    if !out.found {
        return Err("未在 AndroidManifest.xml 中找到 manifest 节点".into());
    }
    Ok(out)
}

fn finalize_comp(out: &mut ManifestData, c: CompTemp) {
    if c.has_main && c.has_launcher && !c.name.is_empty() && !out.launchers.contains(&c.name) {
        out.launchers.push(c.name.clone());
    }
    if out.components.len() < 120 {
        out.components.push(c);
    }
}

fn dex_info(d: &[u8], e: &ZipEntry) -> Option<Value> {
    let head = entry_data(d, e, 256).ok()?;
    if head.len() < 112 || &head[0..4] != b"dex\n" {
        return None;
    }
    let version = String::from_utf8_lossy(&head[4..7]).to_string();
    Some(json!({
        "name": e.name,
        "version": version,
        "size": e.uncomp_size,
        "classes": u32le(&head, 96),
        "methods": u32le(&head, 88),
        "fields": u32le(&head, 80),
        "strings": u32le(&head, 56),
        "types": u32le(&head, 64),
        "protos": u32le(&head, 72),
    }))
}

pub fn analyze(path: &str) -> Result<Value, String> {
    let p = path.trim();
    if p.is_empty() {
        return Err("请指定 APK 文件路径".into());
    }
    let meta = fs::metadata(p).map_err(|e| format!("无法读取 APK：{}", e))?;
    if meta.len() > 512 * 1024 * 1024 {
        return Err("APK 文件超过 512MB，暂不分析".into());
    }
    let data = fs::read(p).map_err(|e| format!("读取 APK 失败：{}", e))?;
    let (entries, cd_off) = read_zip_entries(&data)?;
    let mut total_uncomp = 0u64;
    let mut abis: BTreeSet<String> = BTreeSet::new();
    let mut dex_entries: Vec<&ZipEntry> = Vec::new();
    let mut manifest_entry: Option<&ZipEntry> = None;
    let mut v1_files: Vec<String> = Vec::new();
    let mut native_libs: Vec<String> = Vec::new();
    let mut has_manifest = false;
    let mut has_resources = false;
    let mut resources_size = 0usize;
    let mut pac_files = 0usize;
    for e in &entries {
        total_uncomp += e.uncomp_size as u64;
        if e.name == "AndroidManifest.xml" {
            manifest_entry = Some(e);
            has_manifest = true;
        }
        if e.name == "resources.arsc" {
            has_resources = true;
            resources_size = e.uncomp_size;
        }
        if let Some(rest) = e.name.strip_prefix("lib/") {
            if let Some((abi, file)) = rest.split_once('/') {
                if !abi.is_empty() && !file.is_empty() {
                    abis.insert(abi.to_string());
                    if native_libs.len() < 80 {
                        native_libs.push(e.name.clone());
                    }
                    pac_files += 1;
                }
            }
        }
        let low = e.name.to_ascii_lowercase();
        if low.starts_with("classes") && low.ends_with(".dex") && !low[7..low.len() - 4].contains('/') {
            dex_entries.push(e);
        }
        if low.starts_with("meta-inf/") {
            if (low.ends_with(".rsa") || low.ends_with(".dsa") || low.ends_with(".ec")) && v1_files.len() < 20 {
                v1_files.push(e.name.clone());
            }
        }
    }
    let mut v2 = false;
    let mut v3 = false;
    let mut sig_block_size = 0usize;
    if cd_off >= 32 && data[cd_off - 16..cd_off] == *b"APK Sig Block 42" {
        let size = u64le(&data, cd_off - 24) as usize;
        sig_block_size = size;
        if size >= 24 && cd_off >= size + 8 {
            let start = cd_off - size - 8;
            let mut pos = start + 8;
            let end = cd_off - 24;
            let mut guard = 0;
            while pos + 12 <= end && guard < 64 {
                guard += 1;
                let pair_len = u64le(&data, pos) as usize;
                if pair_len < 4 || pos + 8 + pair_len > end + 8 {
                    break;
                }
                let id = u32le(&data, pos + 8);
                if id == 0x7109_871a {
                    v2 = true;
                } else if id == 0xf053_68c0 || id == 0x1b93_ad61 || id == 0x3ba0_6f3c {
                    v3 = true;
                }
                pos += 8 + pair_len;
            }
        }
    }
    let manifest = if let Some(me) = manifest_entry {
        match entry_data(&data, me, 8 * 1024 * 1024).and_then(|bytes| parse_axml(&bytes)) {
            Ok(m) => m,
            Err(e) => {
                return Ok(json!({
                    "ok": false,
                    "error": format!("解析 AndroidManifest.xml 失败：{}", e),
                    "size": data.len(),
                    "entries": entries.len(),
                    "has_manifest": has_manifest,
                    "has_resources": has_resources,
                }));
            }
        }
    } else {
        return Err("APK 中缺少 AndroidManifest.xml".into());
    };
    let mut dex_files = Vec::new();
    let mut dex_classes = 0u64;
    let mut dex_methods = 0u64;
    let mut dex_strings = 0u64;
    for de in dex_entries {
        if let Some(info) = dex_info(&data, de) {
            dex_classes += info["classes"].as_u64().unwrap_or(0);
            dex_methods += info["methods"].as_u64().unwrap_or(0);
            dex_strings += info["strings"].as_u64().unwrap_or(0);
            dex_files.push(info);
        }
    }
    let mut counts: Map<String, Value> = Map::new();
    let mut comp_json = Vec::new();
    let mut activities = 0u64;
    let mut services = 0u64;
    let mut receivers = 0u64;
    let mut providers = 0u64;
    let mut exporters = 0u64;
    for c in &manifest.components {
        match c.kind.as_str() {
            "activity" | "activity-alias" => activities += 1,
            "service" => services += 1,
            "receiver" => receivers += 1,
            "provider" => providers += 1,
            _ => {}
        }
        let exported_flag = if c.exported == "true" || (c.exported.is_empty() && c.has_filter) {
            exporters += 1;
            true
        } else {
            false
        };
        if comp_json.len() < 80 {
            comp_json.push(json!({
                "kind": c.kind,
                "name": c.name,
                "exported": exported_flag,
                "permission": c.permission,
                "launcher": c.has_main && c.has_launcher,
            }));
        }
    }
    counts.insert("activities".into(), json!(activities));
    counts.insert("services".into(), json!(services));
    counts.insert("receivers".into(), json!(receivers));
    counts.insert("providers".into(), json!(providers));
    counts.insert("exported".into(), json!(exporters));
    counts.insert("launchers".into(), json!(manifest.launchers));
    let mut perm_preview = manifest.permissions.clone();
    if perm_preview.len() > 120 {
        perm_preview.truncate(120);
    }
    let mut feature_preview = manifest.features.clone();
    if feature_preview.len() > 60 {
        feature_preview.truncate(60);
    }
    let v1 = !v1_files.is_empty();
    let signed = v1 || v2 || v3;
    let scheme = {
        let mut s = Vec::new();
        if v1 {
            s.push("v1");
        }
        if v2 {
            s.push("v2");
        }
        if v3 {
            s.push("v3");
        }
        s.join(" + ")
    };
    Ok(json!({
        "ok": true,
        "path": p,
        "file_name": std::path::Path::new(p).file_name().map(|x| x.to_string_lossy().to_string()).unwrap_or_default(),
        "size": data.len(),
        "uncompressed_size": total_uncomp,
        "entries": entries.len(),
        "package": manifest.package,
        "version_name": manifest.version_name,
        "version_code": manifest.version_code,
        "min_sdk": manifest.min_sdk,
        "target_sdk": manifest.target_sdk,
        "compile_sdk": manifest.compile_sdk,
        "split": manifest.split,
        "label": manifest.label,
        "debuggable": manifest.debuggable,
        "uses_cleartext_traffic": manifest.cleartext,
        "allow_backup": manifest.allow_backup,
        "theme": manifest.theme,
        "icon": manifest.icon,
        "permissions": perm_preview,
        "permission_count": manifest.permissions.len(),
        "features": feature_preview,
        "feature_count": manifest.features.len(),
        "component_counts": Value::Object(counts),
        "components": comp_json,
        "launcher": manifest.launchers,
        "abis": abis.into_iter().collect::<Vec<_>>(),
        "native_lib_count": pac_files,
        "native_libs": native_libs,
        "dex": {
            "count": dex_files.len(),
            "classes": dex_classes,
            "methods": dex_methods,
            "strings": dex_strings,
            "files": dex_files,
        },
        "resources": {"has_resources": has_resources, "size": resources_size},
        "signature": {
            "signed": signed,
            "scheme": scheme,
            "v1": v1,
            "v2": v2,
            "v3": v3,
            "v1_files": v1_files,
            "v2_v3_block_size": sig_block_size,
        },
    }))
}