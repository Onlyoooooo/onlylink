
fn rd16(d: &[u8], o: usize) -> Option<u16> {
    if o + 2 > d.len() { return None; }
    Some(u16::from_le_bytes([d[o], d[o + 1]]))
}
fn rd32(d: &[u8], o: usize) -> Option<u32> {
    if o + 4 > d.len() { return None; }
    Some(u32::from_le_bytes([d[o], d[o + 1], d[o + 2], d[o + 3]]))
}

struct StrPool {
    strings: Vec<String>,
}

fn parse_pool(d: &[u8], off: usize) -> Option<StrPool> {
    if rd16(d, off)? != 0x0001 { return None; }
    let hs = rd16(d, off + 2)? as usize;
    let chunk_sz = rd32(d, off + 4)? as usize;
    let count = rd32(d, off + 8)? as usize;
    let flags = rd32(d, off + 16)?;
    let strings_start = rd32(d, off + 20)? as usize;
    let utf8 = (flags & 0x0100) != 0;
    let base = off + hs;
    let data_base = off.checked_add(strings_start)?;
    let chunk_end = off.checked_add(chunk_sz).unwrap_or(d.len()).min(d.len());
    let mut strings = Vec::with_capacity(count);
    for i in 0..count {
        let so = rd32(d, base + i * 4)? as usize;
        let mut p = data_base.checked_add(so)?;
        if p >= chunk_end { strings.push(String::new()); continue; }
        if utf8 {
            let n = d[p] as usize;
            p += 1;
            if n & 0x80 != 0 {
                p += 1;
            }
            if p >= chunk_end { strings.push(String::new()); continue; }
            let mut b = d[p] as usize;
            p += 1;
            if b & 0x80 != 0 {
                if p >= chunk_end { strings.push(String::new()); continue; }
                b = ((b & 0x7f) << 8) | (d[p] as usize);
                p += 1;
            }
            let end = p.saturating_add(b).min(chunk_end);
            strings.push(String::from_utf8_lossy(&d[p..end]).to_string());
        } else {
            let mut n = rd16(d, p)? as usize;
            p += 2;
            if n & 0x8000 != 0 {
                let lo = rd16(d, p)? as usize;
                p += 2;
                n = ((n & 0x7fff) << 16) | lo;
            }
            let end = p.saturating_add(n * 2).min(chunk_end);
            let mut units = Vec::with_capacity(n);
            let mut q = p;
            while q + 1 < end {
                units.push(u16::from_le_bytes([d[q], d[q + 1]]));
                q += 2;
            }
            strings.push(String::from_utf16_lossy(&units));
        }
    }
    Some(StrPool { strings })
}

pub struct IconRef {
    pub path: Option<String>,
    pub res_id: Option<u32>,
    pub label: Option<LabelRef>,
    pub version_name: Option<String>,
    pub version_code: Option<String>,
}

pub struct LabelRef {
    pub text: Option<String>,
    pub res_id: Option<u32>,
}

pub fn parse_manifest_icon(d: &[u8]) -> Option<IconRef> {
    if rd16(d, 0)? != 0x0003 { return None; }
    let mut pool: Option<StrPool> = None;
    let mut icon_ref: Option<u32> = None;
    let mut icon_path: Option<String> = None;
    let mut round_ref: Option<u32> = None;
    let mut round_path: Option<String> = None;
    let mut label_text: Option<String> = None;
    let mut label_res: Option<u32> = None;
    let mut ver_name: Option<String> = None;
    let mut ver_code: Option<String> = None;
    let mut off = rd16(d, 2)? as usize;
    let total = d.len();
    while off + 8 <= total {
        let t = rd16(d, off)?;
        let sz = rd32(d, off + 4)? as usize;
        if sz < 8 { break; }
        if t == 0x0001 {
            pool = parse_pool(d, off);
        } else if t == 0x0102 {
            if let Some(pl) = pool.as_ref() {
                let name_idx = rd32(d, off + 20)? as usize;
                let el_name = pl.strings.get(name_idx).map(|s| s.as_str()).unwrap_or("");
                if el_name == "manifest" {
                    let attr_start = rd16(d, off + 24)? as usize;
                    let attr_size = rd16(d, off + 26)? as usize;
                    let attr_count = rd16(d, off + 28)? as usize;
                    let abase = off + 16 + attr_start;
                    for i in 0..attr_count {
                        let a = abase + i * attr_size.max(20);
                        if a + 20 > total { break; }
                        let an_idx = rd32(d, a + 4)? as usize;
                        let an = pl.strings.get(an_idx).map(|s| s.as_str()).unwrap_or("");
                        if an != "versionName" && an != "versionCode" { continue; }
                        let data_type = d[a + 15];
                        let data = rd32(d, a + 16)?;
                        if an == "versionName" {
                            if data_type == 0x03 {
                                if let Some(s) = pl.strings.get(data as usize) {
                                    let s = s.trim();
                                    if !s.is_empty() { ver_name = Some(s.to_string()); }
                                }
                            }
                        } else {
                            ver_code = Some(data.to_string());
                        }
                    }
                }
                if el_name == "application" {
                    let attr_start = rd16(d, off + 24)? as usize;
                    let attr_size = rd16(d, off + 26)? as usize;
                    let attr_count = rd16(d, off + 28)? as usize;
                    let abase = off + 16 + attr_start;
                    for i in 0..attr_count {
                        let a = abase + i * attr_size.max(20);
                        if a + 20 > total { break; }
                        let an_idx = rd32(d, a + 4)? as usize;
                        let an = pl.strings.get(an_idx).map(|s| s.as_str()).unwrap_or("");
                        if an == "label" {
                            let data_type = d[a + 15];
                            let data = rd32(d, a + 16)?;
                            if data_type == 0x03 {
                                if let Some(s) = pl.strings.get(data as usize) {
                                    if !s.is_empty() { label_text = Some(s.clone()); }
                                }
                            } else if data_type == 0x01 || data_type == 0x07 {
                                label_res = Some(data);
                            }
                            continue;
                        }
                        if an != "icon" && an != "roundIcon" { continue; }
                        let data_type = d[a + 15];
                        let data = rd32(d, a + 16)?;
                        if an == "icon" {
                            if data_type == 0x03 {
                                if let Some(s) = pl.strings.get(data as usize) {
                                    if !s.is_empty() { icon_path = Some(s.clone()); }
                                }
                            } else if data_type == 0x01 || data_type == 0x07 {
                                icon_ref = Some(data);
                            }
                        } else {
                            if data_type == 0x03 {
                                if let Some(s) = pl.strings.get(data as usize) {
                                    if !s.is_empty() { round_path = Some(s.clone()); }
                                }
                            } else if data_type == 0x01 || data_type == 0x07 {
                                round_ref = Some(data);
                            }
                        }
                    }
                }
            }
        }
        off = off.saturating_add(sz);
    }
    let label = if label_text.is_some() || label_res.is_some() {
        Some(LabelRef { text: label_text, res_id: label_res })
    } else {
        None
    };
    if icon_path.is_some() || icon_ref.is_some() {
        return Some(IconRef { path: icon_path, res_id: icon_ref, label, version_name: ver_name, version_code: ver_code });
    }
    if round_path.is_some() || round_ref.is_some() {
        return Some(IconRef { path: round_path, res_id: round_ref, label, version_name: ver_name, version_code: ver_code });
    }
    if label.is_some() || ver_name.is_some() || ver_code.is_some() {
        return Some(IconRef { path: None, res_id: None, label, version_name: ver_name, version_code: ver_code });
    }
    None
}

fn collect_values(d: &[u8], pool: &StrPool, target: u32, density_out: &mut Vec<(String, i32)>, depth: usize) {
    if depth > 4 { return; }
    let type_id = (target >> 16) & 0xff;
    let entry_idx = (target & 0xffff) as usize;
    let header_sz = match rd16(d, 2) { Some(x) => x as usize, None => return };
    let total = d.len();
    let mut off = header_sz;
    while off + 8 <= total {
        let t = match rd16(d, off) { Some(x) => x, None => break };
        let sz = match rd32(d, off + 4) { Some(x) => x as usize, None => break };
        if sz < 8 { break; }
        if t == 0x0200 && off + 288 <= total {
            let pkg_end = off.saturating_add(sz).min(total);
            let pkg_id = rd32(d, off + 8).unwrap_or(0);
            let pkg_type_id = pkg_id & 0xff;
            let child0 = rd16(d, off + 2).unwrap_or(288) as usize;
            let mut c = off + child0;
            while c + 8 <= pkg_end {
                let ct = match rd16(d, c) { Some(x) => x, None => break };
                let csz = rd32(d, c + 4).map(|x| x as usize).unwrap_or(0);
                if csz < 8 { break; }
                if ct == 0x0201 && c + 20 <= pkg_end {
                    let id = d[c + 8] as u32;
                    let entry_count = rd32(d, c + 12).unwrap_or(0) as usize;
                    let entries_start = rd32(d, c + 16).unwrap_or(0) as usize;
                    let chs = rd16(d, c + 2).unwrap_or(20) as usize;
                    if pkg_type_id == 0 || pkg_type_id == 0x7f {
                        if id == type_id && entry_idx < entry_count {
                            if let Some(eoff) = rd32(d, c + chs + entry_idx * 4) {
                                if eoff != 0xffff_ffff {
                                    let e = c.saturating_add(entries_start).saturating_add(eoff as usize);
                                    if e + 8 <= pkg_end {
                                        let esz = rd16(d, e).unwrap_or(8) as usize;
                                        let flags = rd16(d, e + 2).unwrap_or(0);
                                        if flags & 0x0001 == 0 && e + esz + 8 <= pkg_end {
                                            let v = e + esz;
                                            let dtype = d[v + 3];
                                            let data = rd32(d, v + 4).unwrap_or(0);
                                            let density = rd16(d, c + 20 + 14).unwrap_or(0) as i32;
                                            if dtype == 0x03 {
                                                if let Some(s) = pool.strings.get(data as usize) {
                                                    if !s.is_empty() {
                                                        density_out.push((s.clone(), density));
                                                    }
                                                }
                                            } else if dtype == 0x01 || dtype == 0x07 {
                                                collect_values(d, pool, data, density_out, depth + 1);
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
                c = c.saturating_add(csz);
            }
        }
        off = off.saturating_add(sz);
    }
}

pub fn parse_arsc_strings(d: &[u8], res_id: u32) -> Vec<String> {
    if rd16(d, 0) != Some(0x0002) { return Vec::new(); }
    let hs = rd16(d, 2).unwrap_or(12) as usize;
    let pool_off = if hs >= 12 { hs } else { 12 };
    let pool = match parse_pool(d, pool_off) { Some(p) => p, None => return Vec::new() };
    let mut vals: Vec<(String, i32)> = Vec::new();
    collect_values(d, &pool, res_id, &mut vals, 0);
    let mut out = Vec::new();
    for (s, _) in vals {
        let v = s.trim().to_string();
        if v.is_empty() || v.len() > 120 { continue; }
        let low = v.to_ascii_lowercase();
        if low.ends_with(".png") || low.ends_with(".webp") || low.ends_with(".xml") || low.ends_with(".jpg") {
            continue;
        }
        if !out.contains(&v) { out.push(v); }
    }
    out
}

pub fn parse_arsc_icon_paths(d: &[u8], res_id: u32) -> Vec<String> {
    if rd16(d, 0) != Some(0x0002) { return Vec::new(); }
    let hs = rd16(d, 2).unwrap_or(12) as usize;
    let pool_off = if hs >= 12 { hs } else { 12 };
    let pool = match parse_pool(d, pool_off) { Some(p) => p, None => return Vec::new() };
    let mut vals: Vec<(String, i32)> = Vec::new();
    collect_values(d, &pool, res_id, &mut vals, 0);
    let mut cands: Vec<(i32, String)> = Vec::new();
    for (p, dens) in vals {
        let low = p.to_ascii_lowercase();
        if !(low.ends_with(".png") || low.ends_with(".webp") || low.ends_with(".jpg")) {
            continue;
        }
        let score = if low.contains("anydpi") || low.contains("nodpi") {
            -100
        } else if dens <= 0 {
            -10
        } else {
            -(dens - 480).abs()
        };
        cands.push((score, p));
    }
    cands.sort_by(|a, b| b.0.cmp(&a.0));
    let mut out = Vec::new();
    for (_, p) in cands {
        if !out.contains(&p) { out.push(p); }
    }
    out
}