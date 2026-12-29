(function(){
'use strict';
const $ = (id)=>document.getElementById(id);
const Q = new URLSearchParams(location.search);
const SERIAL = Q.get('serial') || '';
const THEME = Q.get('theme') || 'dark';
const WID = Q.get('wid') || '';
const EMBED = Q.get('embed') === '1';
const PAUSED_START = Q.get('paused') === '1';
document.documentElement.dataset.theme = THEME;
if (EMBED) document.documentElement.classList.add('embed');
const ADB_XTERM_DARK = {
  background:'#0d1117', foreground:'#c9d1d9', cursor:'#58a6ff', cursorAccent:'#0d1117',
  selectionBackground:'rgba(56,139,253,.30)',
  selectionInactiveBackground:'rgba(56,139,253,.20)',
  black:'#484f58', red:'#ff7b72', green:'#3fb950', yellow:'#d29922', blue:'#58a6ff',
  magenta:'#bc8cff', cyan:'#39c5cf', white:'#b1bac4',
  brightBlack:'#6e7681', brightRed:'#ffa198', brightGreen:'#56d364', brightYellow:'#e3b341',
  brightBlue:'#79c0ff', brightMagenta:'#d2a8ff', brightCyan:'#56d4dd', brightWhite:'#f0f6fc'
};
const ADB_XTERM_LIGHT = {
  background:'#fbfbfb', foreground:'#1f2937', cursor:'#168a50', cursorAccent:'#fbfbfb',
  selectionBackground:'rgba(22,138,80,.18)',
  selectionInactiveBackground:'rgba(22,138,80,.12)',
  black:'#1f2937', red:'#b91c1c', green:'#047857', yellow:'#92400e', blue:'#1d4ed8',
  magenta:'#7e22ce', cyan:'#0e7490', white:'#4b5563',
  brightBlack:'#84909d', brightRed:'#dc2626', brightGreen:'#059669', brightYellow:'#b45309',
  brightBlue:'#2563eb', brightMagenta:'#9333ea', brightCyan:'#0891b2', brightWhite:'#111827'
};
const ADB_XTERM_GLASS = Object.assign({}, ADB_XTERM_DARK, {
  background:'rgba(6,10,15,.46)', foreground:'#f2f6fb',
  cursor:'#c4b5fd', cursorAccent:'#0b0f14',
  selectionBackground:'rgba(224,236,250,.24)',
  selectionInactiveBackground:'rgba(224,236,250,.16)',
  blue:'#8fb4ff', brightBlue:'#a9c4ff',
  magenta:'#c4b5fd', brightMagenta:'#ddd0ff',
  cyan:'#7dd3fc', brightCyan:'#a5e3ff'
});
function adbShellTheme(){
  const t = document.documentElement.dataset.theme || 'dark';
  return t === 'light' ? ADB_XTERM_LIGHT : (t === 'glass' ? ADB_XTERM_GLASS : ADB_XTERM_DARK);
}
function requestAdbIme(mode){
  try {
    if (EMBED && window.parent && window.parent !== window && typeof window.parent.requestSessionIme === 'function'){
      window.parent.requestSessionIme(mode);
      return;
    }
  } catch(e){}
  try { fetch('/win/ime-' + mode, {cache:'no-store'}).catch(()=>{}); } catch(e){}
}
document.addEventListener('focusin', (e)=>{
  const t = e.target;
  if (t && t.closest && t.closest('#shellTerm, #localTerm')) requestAdbIme('en');
});
function postParent(msg){
  if (EMBED && window.parent && window.parent !== window){
    try { window.parent.postMessage(msg, '*'); } catch(e){}
  }
}
function adbXferBegin(type, name, path, size){
  try {
    if (EMBED && window.parent && window.parent !== window && window.parent.adbXfer){
      return window.parent.adbXfer.begin(type, name, path, size, SERIAL) || 0;
    }
  } catch(e){}
  return 0;
}
function adbXferUpdate(id, pct, bytes){
  if (!id) return;
  try {
    if (window.parent && window.parent !== window && window.parent.adbXfer) window.parent.adbXfer.update(id, pct, bytes);
  } catch(e){}
}
function adbXferFinish(id, ok, extra){
  if (!id) return;
  try {
    if (window.parent && window.parent !== window && window.parent.adbXfer) window.parent.adbXfer.finish(id, ok, extra);
  } catch(e){}
}
window.addEventListener('message', (ev)=>{
  if (ev.origin !== location.origin) return;
  const m = ev.data || {};
  if (m.type === 'adb-open-files'){
    S.filesPath = normPath(m.path || '/');
    switchTab('files');
  } else if (m.type === 'adb-sync-path'){
    const p = normPath(m.path || '/');
    if (S.tab === 'files') loadFiles(p);
    else S.filesPath = p;
  } else if (m.type === 'adb-fs-changed'){
    if (m.from && (S.filesPath === normPath(m.from) || S.filesPath.startsWith(normPath(m.from) + '/'))){
      S.filesPath = normPath(m.path || '/') + S.filesPath.slice(normPath(m.from).length);
    }
    if (m.removed && (S.filesPath === normPath(m.removed) || S.filesPath.startsWith(normPath(m.removed) + '/'))){
      S.filesPath = normPath(m.path || '/');
    }
    if (S.tab === 'files') loadFiles(S.filesPath);
  } else if (m.type === 'adb-pause'){
    pauseRemote();
  } else if (m.type === 'adb-resume'){
    resumeRemote();
  } else if (m.type === 'adb-reconnect'){
    resumeRemote();
    (async()=>{
      try {
        await pollOnline(true);
        if (S.online) await refreshAdbAfterReconnect();
      } catch(e){}
    })();
  } else if (m.type === 'adb-sync-input' && typeof m.d === 'string'){
    syncAdbShellInput(m.d);
  } else if (m.type === 'adb-theme' && m.theme){
    document.documentElement.dataset.theme = m.theme;
    if (m.vars && typeof m.vars === 'object'){
      Object.keys(m.vars).forEach((k)=>{
        if (/^--[a-z0-9-]+$/i.test(k) && m.vars[k]) document.documentElement.style.setProperty(k, String(m.vars[k]));
      });
    }
    if (m.vars && m.vars['--glass-a']) document.documentElement.dataset.glassClear = '1';
    try { if (shellState && shellState.term) shellState.term.options.theme = adbShellTheme(); } catch(e){}
    try { if (localState && localState.term) localState.term.options.theme = adbShellTheme(); } catch(e){}
  } else if (m.type === 'adb-overlay'){
    S.parentOverlay = !!m.hidden;
    if (typeof syncRemoteOverlay === 'function') syncRemoteOverlay();
  } else if (m.type === 'adb-relayout'){
    if (typeof onRemoteResize === 'function') onRemoteResize();
    if (S.tab === 'remote' && S.remoteEmbedded && !S.remotePaused && canShowScrcpy()) startPlaceTimer();
  } else if (m.type === 'adb-hide-menu'){
    hideCtxMenu();
  }
});

document.addEventListener('contextmenu', (e)=>{ e.preventDefault(); }, true);
document.addEventListener('pointerdown', ()=>{ postParent({ type:'adb-frame-pointerdown' }); }, true);
document.addEventListener('dragstart', (e)=>{ if (!e.target.closest('input,textarea')) e.preventDefault(); }, true);
document.addEventListener('keydown', (e)=>{
  const key = (e.key || '').toLowerCase();
  if (e.key === 'F5' || ((e.ctrlKey || e.metaKey) && (key === 'r' || key === 'f5'))){
    e.preventDefault(); e.stopPropagation();
  }
}, true);

const esc = (s)=>String(s == null ? '' : s).replace(/[&<>"']/g, (c)=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function copyTextSafe(text){
  const txt = String(text == null ? '' : text);
  if (!txt) return false;
  try {
    if (navigator.clipboard && navigator.clipboard.writeText){
      await navigator.clipboard.writeText(txt);
      return true;
    }
  } catch(e){}
  try {
    const ta = document.createElement('textarea');
    ta.value = txt;
    ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
    document.body.appendChild(ta);
    ta.focus(); ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch(e){ return false; }
}
const fmtBytes = (n)=>{
  n = Number(n) || 0;
  if (n < 1024) return n + ' B';
  const u = ['KB','MB','GB','TB'];
  let i = -1;
  do { n /= 1024; i++; } while (n >= 1024 && i < u.length - 1);
  return n.toFixed(n >= 100 ? 0 : (n >= 10 ? 1 : 2)) + ' ' + u[i];
};
const fmtSpeed = (n)=>{
  n = Number(n) || 0;
  if (n < 1024) return n.toFixed(0) + ' B/s';
  if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB/s';
  return (n / 1024 / 1024).toFixed(2) + ' MB/s';
};
function iconHtml(pkg, path, label, cls){
  const src = String(label || pkg || '?').trim();
  const ch = (src.charAt(0) || '?').toUpperCase();
  let h = 0;
  for (let i = 0; i < src.length; i++) h = (h * 31 + src.charCodeAt(i)) >>> 0;
  const hue = h % 360;
  let img = '';
  if (pkg){
    const u = new URL('/adb/icon', location.origin);
    u.searchParams.set('serial', SERIAL);
    u.searchParams.set('pkg', pkg);
    if (path) u.searchParams.set('path', path);
    img = '<img class="app-ico-img" data-src="' + esc(u.toString()) + '" alt="" decoding="async" draggable="false" />';
  }
  return '<span class="app-ico ' + (cls || '') + '" style="--h:' + hue + '"><b>' + esc(ch) + '</b>' + img + '</span>';
}
const iconObserver = ('IntersectionObserver' in window) ? new IntersectionObserver((entries)=>{
  entries.forEach((en)=>{
    if (!en.isIntersecting) return;
    const img = en.target;
    iconObserver.unobserve(img);
    const src = img.getAttribute('data-src');
    if (src){ img.removeAttribute('data-src'); img.src = src; }
  });
}, { rootMargin:'120px' }) : null;
function observeIcons(root){
  if (!root) return;
  root.querySelectorAll('img.app-ico-img[data-src]').forEach((img)=>{
    if (iconObserver) iconObserver.observe(img);
    else { const src = img.getAttribute('data-src'); img.removeAttribute('data-src'); img.src = src; }
  });
}
document.addEventListener('load', (e)=>{
  const t = e.target;
  if (t && t.classList && t.classList.contains('app-ico-img')) t.classList.add('ok');
}, true);
document.addEventListener('error', (e)=>{
  const t = e.target;
  if (t && t.classList && t.classList.contains('app-ico-img')) t.remove();
}, true);
const pad2 = (x)=>String(x).padStart(2, '0');
const nowClock = ()=>{ const d = new Date(); return pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ':' + pad2(d.getSeconds()); };

let toastTimer = 0;
function toast(msg, type){
  const t = $('adbToast');
  if (!t) return;
  t.textContent = msg || '';
  t.className = 'adb-toast' + (type ? ' ' + type : '');
  t.hidden = !msg;
  clearTimeout(toastTimer);
  if (msg) toastTimer = setTimeout(()=>{ t.hidden = true; }, 3200);
}

async function api(action, params, opts){
  try {
    const init = {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.assign({ action }, params || {}))
    };
    if (opts && opts.signal) init.signal = opts.signal;
    const r = await fetch('/adb/api', init);
    if (!r.ok) return { ok: false, error: 'HTTP ' + r.status };
    return await r.json();
  } catch(e) {
    return { ok: false, error: e && e.name === 'AbortError' ? '请求超时' : String(e) };
  }
}

let dlgResolve = null;
function openDlg(opts){
  return new Promise((resolve)=>{
    dlgResolve = resolve;
    $('dlgTitle').textContent = opts.title || '';
    $('dlgText').textContent = opts.text || '';
    $('dlgText').hidden = !opts.text;
    const inp = $('dlgInput');
    if (opts.input){
      inp.hidden = false;
      inp.value = opts.value || '';
      inp.placeholder = opts.placeholder || '';
    } else {
      inp.hidden = true;
    }
    $('dlgOk').textContent = opts.okText || '确定';
    $('dlgOk').className = 'mini-btn' + (opts.danger ? ' danger' : '');
    $('dlgMark').classList.toggle('danger', !!opts.danger);
    $('dlgMask').hidden = false;
    if (opts.input) setTimeout(()=>{ inp.focus(); inp.select(); }, 30);
  });
}
function closeDlg(val){
  $('dlgMask').hidden = true;
  const r = dlgResolve;
  dlgResolve = null;
  if (r) r(val);
}
$('dlgOk').addEventListener('click', ()=>{
  const inp = $('dlgInput');
  closeDlg(inp.hidden ? true : inp.value);
});
$('dlgCancel').addEventListener('click', ()=>closeDlg(null));
$('dlgX').addEventListener('click', ()=>closeDlg(null));
$('dlgMask').addEventListener('mousedown', (e)=>{ if (e.target === $('dlgMask')) closeDlg(null); });
$('dlgInput').addEventListener('keydown', (e)=>{ if (e.key === 'Enter') $('dlgOk').click(); });

function confirmDlg(title, text, okText, danger){
  return openDlg({ title, text, okText, danger }).then((v)=>v === true);
}
function promptDlg(title, text, value, placeholder){
  return openDlg({ title, text, value, placeholder, input: true, okText: '确定' }).then((v)=>typeof v === 'string' ? v.trim() : null);
}

const W = (a)=>fetch('/auxwin/' + encodeURIComponent(WID) + '/' + a).catch(()=>{});
$('winMin').addEventListener('click', ()=>W('min'));
$('winMax').addEventListener('click', ()=>W('max'));
$('winClose').addEventListener('click', ()=>W('close'));
$('adbTitlebar').addEventListener('dblclick', (e)=>{ if (e.target.closest('.win-btn')) return; W('max'); });
$('adbTitlebar').addEventListener('mousedown', (e)=>{ if (e.button !== 0) return; if (e.target.closest('.win-btn')) return; W('drag'); });
document.querySelectorAll('.win-resize').forEach((h)=>{
  h.addEventListener('mousedown', (e)=>{ if (e.button !== 0) return; e.preventDefault(); e.stopPropagation(); W('resize/' + h.dataset.resize); });
});

const S = {
  tab: 'remote',
  info: null,
  filesPath: '/sdcard',
  files: [],
  fsCache: new Map(),
  fsOpen: new Set(),
  fsSel: '',
  fsIndex: new Map(),
  fsSort: (()=>{ try { const j = JSON.parse(localStorage.getItem('onlylink.adb.fsSort') || 'null'); if (j && ['name','size','date'].includes(j.key)) return { key:j.key, asc:j.asc !== false }; } catch(e){} return { key:'name', asc:true }; })(),
  apps: [],
  appSel: '',
  appFilter: 'all',
  appDetail: null,
  appDetailPkg: '',
  appInstalling: false,
  appInstallCancelReq: false,
  procs: [],
  procSortDesc: true,
  procInfoPid: 0,
  partData: null,
  jobsTimer: 0,
  procTimer: 0,
  remotePlaceTimer: 0,
  remotePollTimer: 0,
  remoteRunning: false,
  remoteEmbedded: false,
  remoteDetached: false,
  remoteStarting: false,
  remoteStopping: false,
  remoteLaunching: false,
  remoteVideo: null,
  remoteNotice: '',
  remotePaused: false,
  parentSuspended: false,
  remoteWasStarting: false,
  recording: false,
  recordName: '',
  logcat: { items: [], last: '', loading: false, timer: 0, lastTime: '', renderedRows: [], renderedKey: '' },
  jobTrack: {},
  online: true,
  coverRequested: false,
  coverLoaded: false,
  coverError: false,
  fgTimer: 0,
  fgBusy: false,
  fgIconKey: '',
  fgCur: null,
  parentOverlay: false,
  overlayHidden: false
};
S.parentSuspended = !!(EMBED && PAUSED_START);

if ($('topSerial')) $('topSerial').textContent = SERIAL;

let adbRecoverTimer = 0;
let adbRecoverBusy = false;
let adbRecoverPending = false;
let adbRecoverSuppress = false;
function scheduleAdbRecovery(delay){
  if (adbRecoverSuppress) return;
  if (adbRecoverTimer) clearTimeout(adbRecoverTimer);
  adbRecoverTimer = setTimeout(()=>{
    adbRecoverTimer = 0;
    refreshAdbAfterReconnect();
  }, Math.max(0, (delay == null ? 120 : delay)));
}
function setOnline(ok){
  const prev = S.online;
  S.online = ok;
  if (prev === ok) return;
  const dot = $('topDevDot');
  if (dot){
    dot.classList.toggle('off', !ok);
    dot.title = ok ? '设备在线' : '设备离线';
  }
  postParent({ type:'adb-online', serial:SERIAL, online:ok, msg: ok ? '' : '设备离线' });
  if (ok && !prev) scheduleAdbRecovery(120);
}
async function pollOnline(skipRecovery){
  if (S.parentSuspended) return;
  try {
    const r = await fetch('/adb/devices', { cache: 'no-store' }).then((x)=>x.json());
    const dev = (r.devices || []).find((d)=>d.serial === SERIAL);
    const ok = !!dev && dev.state === 'device';
    const old = adbRecoverSuppress;
    if (skipRecovery) adbRecoverSuppress = true;
    setOnline(ok);
    adbRecoverSuppress = old;
    if (ok && dev.model && !S.info){
      const td = $('topDevice');
      if (td) td.textContent = dev.model;
    }
  } catch(e) {}
}
function reconnectAdbShellForRecovery(){
  const st = shellState;
  if (!st || !st.opened) return;
  try {
    if (st.timer){ clearTimeout(st.timer); st.timer = 0; }
    if (st.ws){ const w = st.ws; st.ws = null; w.onclose = null; try { w.close(); } catch(e){} }
    st.manual = false;
    st.retry = 0;
    connectAdbShellInFrame();
  } catch(e){}
}
async function refreshAdbAfterReconnect(){
  if (adbRecoverSuppress) return;
  if (adbRecoverBusy){ adbRecoverPending = true; return; }
  adbRecoverBusy = true;
  try {
    const r = await fetch('/adb/devices', { cache: 'no-store' }).then((x)=>x.json()).catch(()=>null);
    const dev = r && (r.devices || []).find((d)=>d.serial === SERIAL);
    if (!dev || dev.state !== 'device'){ setOnline(false); return; }
    S.info = null;
    S.apps = [];
    try { await loadWmSize(); } catch(e){}
    try { await loadInfo(); } catch(e){}
    try { await loadForeground(); } catch(e){}
    const tab = S.tab || 'remote';
    if (tab === 'files'){
      loadFiles(S.filesPath || '/');
    } else if (tab === 'apps'){
      loadApps(true);
    } else if (tab === 'procs'){
      loadApps();
      loadProcs();
      startProcTimer();
    } else if (tab === 'partitions'){
      loadPartitions();
      startJobsTimer();
    } else if (tab === 'logcat'){
      S.logcat.last = '';
      enterLogcat();
    } else if (tab === 'remote'){
      S.coverRequested = false;
      S.coverLoaded = false;
      loadCover(true);
      enterRemote();
    } else if (tab === 'shell'){
      reconnectAdbShellForRecovery();
    }
    if (!S.fgTimer && tab !== 'local') startFgTimer();
    try { syncScrcpyStatus(); } catch(e){}
    try { syncRecordState(); } catch(e){}
    postParent({ type:'adb-online', serial:SERIAL, online:true, msg:'' });
  } finally {
    adbRecoverBusy = false;
    if (adbRecoverPending){ adbRecoverPending = false; scheduleAdbRecovery(60); }
  }
}

const LOG_LEVELS = 'VDIWEFA';
function parseLogItem(raw){
  const m = String(raw || '').match(/^(\d\d-\d\d\s+\d\d:\d\d:\d\d\.\d+)\s+(\d+)\s+(\d+)\s+([A-Z])\s+([^:]*):\s?(.*)$/);
  if (!m) return { raw:String(raw || ''), time:'', pid:'', lvl:'', tag:'', msg:String(raw || '') };
  return { raw:String(raw || ''), time:m[1], pid:m[2], lvl:m[4], tag:m[5].trim(), msg:m[6] };
}
function logRowHtml(it){
  if (!it.lvl) return '<div class="adb-log-line"><span class="adb-log-msg">' + esc(it.raw) + '</span></div>';
  const cls = LOG_LEVELS.includes(it.lvl) ? ' lvl-' + it.lvl : '';
  return '<div class="adb-log-line' + cls + '"><span class="adb-log-time">' + esc(it.time) + '</span><span class="adb-log-p">' + esc(it.pid) + '</span><span class="adb-log-lvl">' + esc(it.lvl) + '</span><span class="adb-log-tag" title="' + esc(it.tag) + '">' + esc(it.tag) + '</span><span class="adb-log-msg">' + esc(it.msg) + '</span></div>';
}
function filteredLogItems(){
  const minLevel = ($('logLevel') && $('logLevel').value) || 'V';
  const minIdx = Math.max(0, LOG_LEVELS.indexOf(minLevel));
  const tags = (($('logTag') && $('logTag').value) || '').split(',').map((x)=>x.trim().toLowerCase()).filter(Boolean);
  const kw = (($('logSearch') && $('logSearch').value) || '').trim().toLowerCase();
  const out = [];
  for (const it of S.logcat.items){
    if (it.lvl){
      const li = LOG_LEVELS.indexOf(it.lvl);
      if (li >= 0 && li < minIdx) continue;
      if (tags.length && !tags.some((t)=>it.tag.toLowerCase().includes(t))) continue;
    } else if (tags.length && minLevel !== 'V'){
      continue;
    }
    if (kw && !it.raw.toLowerCase().includes(kw)) continue;
    out.push(it);
  }
  return out;
}
function logcatFilterKey(){
  const level = ($('logLevel') && $('logLevel').value) || 'V';
  const tags = ($('logTag') && $('logTag').value) || '';
  const kw = ($('logSearch') && $('logSearch').value) || '';
  return level + '\u0001' + tags + '\u0001' + kw;
}
function renderLogcat(force){
  const lc = S.logcat;
  const wrap = $('logWrap');
  const list = $('logList');
  if (!list) return;
  const key = logcatFilterKey();
  const prev = Array.isArray(lc.renderedRows) ? lc.renderedRows : [];
  const sameFilter = !force && lc.renderedKey === key;
  const stick = !wrap || (wrap.scrollHeight - wrap.scrollTop - wrap.clientHeight < 48);
  const filtered = filteredLogItems();
  const MAX_ROWS = 2000;
  const cap = filtered.length > MAX_ROWS ? filtered.slice(filtered.length - MAX_ROWS) : filtered;
  const sameRaw = (a, b)=>!!a && !!b && a.raw === b.raw;
  let mutated = false;
  if (sameFilter && prev.length === cap.length && prev.length > 0 && prev.every((it, i)=>sameRaw(it, cap[i]))){
  } else if (sameFilter && cap.length >= prev.length && prev.every((it, i)=>sameRaw(it, cap[i]))){
    const added = cap.slice(prev.length);
    if (!prev.length) list.innerHTML = '';
    if (added.length){
      list.insertAdjacentHTML('beforeend', added.map(logRowHtml).join(''));
      mutated = true;
    }
  } else if (sameFilter && prev.length && cap.length){
    let start = cap[0] ? prev.indexOf(cap[0]) : -1;
    if (start <= 0){
      for (let i = prev.length - 1; i > 0; i--){
        if (!sameRaw(prev[i], cap[0])) continue;
        const overlapLen = Math.min(prev.length - i, cap.length);
        let ok = true;
        for (let j = 0; j < overlapLen; j++){ if (!sameRaw(prev[i + j], cap[j])){ ok = false; break; } }
        if (ok){ start = i; break; }
      }
    }
    if (start > 0){
      const overlap = Math.min(prev.length - start, cap.length);
      const remove = prev.length - overlap;
      const added = cap.slice(overlap);
      let removedH = 0;
      for (let i = 0; i < remove; i++){
        const el = list.firstElementChild;
        if (!el) break;
        if (wrap && !stick) removedH += el.offsetHeight || 0;
        list.removeChild(el);
      }
      if (wrap && !stick && removedH) wrap.scrollTop = Math.max(0, wrap.scrollTop - removedH);
      if (added.length) list.insertAdjacentHTML('beforeend', added.map(logRowHtml).join(''));
      mutated = true;
    } else {
      list.innerHTML = cap.length ? cap.map(logRowHtml).join('') : '<div class="adb-empty">' + (lc.items.length ? '没有匹配的日志' : '暂无日志') + '</div>';
      mutated = true;
    }
  } else {
    list.innerHTML = cap.length ? cap.map(logRowHtml).join('') : '<div class="adb-empty">' + (lc.items.length ? '没有匹配的日志' : '暂无日志') + '</div>';
    mutated = true;
  }
  lc.renderedRows = cap;
  lc.renderedKey = key;
  if (stick && wrap && (mutated || force)) wrap.scrollTop = wrap.scrollHeight;
  const st = $('logStatus');
  if (st) st.textContent = '显示 ' + cap.length + ' / 共 ' + lc.items.length + ' 行' + (lc.lastTime ? ' · 更新 ' + lc.lastTime : '');
}
async function loadLogcat(force){
  const lc = S.logcat;
  if (lc.loading) return;
  if (!force && (!S.tab || S.tab !== 'logcat')) return;
  lc.loading = true;
  const r = await api('logcat_poll', { serial: SERIAL, lines: 1200 });
  lc.loading = false;
  if (S.tab !== 'logcat') return;
  if (!r || !r.ok){
    const st = $('logStatus');
    if (st) st.textContent = (r && (r.error || r.msg)) || '读取日志失败';
    if (!lc.items.length && $('logList')) $('logList').innerHTML = '<div class="adb-empty">' + esc((r && (r.error || r.msg)) || '读取日志失败') + '</div>';
    return;
  }
  const rawLines = Array.isArray(r.lines) ? r.lines : [];
  if (!rawLines.length){
    if (!lc.renderedKey) renderLogcat();
    return;
  }
  const fresh = rawLines.map(parseLogItem);
  let changed = false;
  if (!lc.items.length){
    lc.items = fresh;
    lc.last = fresh[fresh.length - 1].raw;
    changed = true;
  } else {
    let idx = -1;
    for (let i = fresh.length - 1; i >= 0; i--){
      if (fresh[i].raw === lc.last){ idx = i; break; }
    }
    const add = idx >= 0 ? fresh.slice(idx + 1) : fresh;
    if (add.length){
      lc.items = lc.items.concat(add);
      if (lc.items.length > 6000) lc.items = lc.items.slice(lc.items.length - 6000);
      lc.last = fresh[fresh.length - 1].raw;
      changed = true;
    }
  }
  if (changed || !lc.lastTime) lc.lastTime = new Date().toLocaleTimeString('zh-CN', { hour12:false });
  if (changed || !lc.renderedKey) renderLogcat();
}
function enterLogcat(){
  const lc = S.logcat;
  if (!lc.items.length && $('logList')) $('logList').innerHTML = '<div class="adb-empty">正在读取日志…</div>';
  loadLogcat(true);
  clearInterval(lc.timer);
  lc.timer = setInterval(()=>{
    if (S.tab === 'logcat' && !S.parentSuspended && !document.hidden && $('logAuto') && $('logAuto').checked) loadLogcat();
  }, 1000);
}
function leaveLogcat(){
  clearInterval(S.logcat.timer);
  S.logcat.timer = 0;
}

function switchTab(tab){
  S.tab = tab;
  if (tab !== 'logcat') leaveLogcat();
  if (tab !== 'shell'){ const fab = $('shellCopyFab'); if (fab) fab.hidden = true; const h = $('shellSelHandles'); if (h) h.hidden = true; closeCmdPop(); }
  if (tab !== 'local'){ const fab = $('localCopyFab'); if (fab) fab.hidden = true; const h = $('localSelHandles'); if (h) h.hidden = true; closeLocalCmdPop(); }
  document.querySelectorAll('.adb-tab[data-tab]').forEach((b)=>b.classList.toggle('active', b.dataset.tab === tab));
  document.querySelectorAll('.adb-pane').forEach((p)=>p.classList.toggle('active', p.dataset.pane === tab));
  postParent({ type:'adb-tab', serial:SERIAL, tab });
  document.body.classList.toggle('remote-tab', tab === 'remote');
  document.body.classList.toggle('shell-tab', tab === 'shell' || tab === 'local');
  if (tab !== 'remote') leaveRemoteTab();
  if (tab === 'shell') enterShellTab();
  else if (tab === 'local') enterLocalTab();
  else if (tab === 'files') loadFiles(S.filesPath);
  else if (tab === 'apps'){ if (!S.apps.length) loadApps(); else renderApps(); }
  else if (tab === 'procs'){ if (!S.apps.length) loadApps(); loadProcs(); }
  else if (tab === 'remote'){ enterRemote(); loadForeground(); }
  else if (tab === 'partitions'){ loadPartitions(); if (S.info) renderEmmc(S.info); else loadInfo(); }
  else if (tab === 'logcat'){ enterLogcat(); }
  startFgTimer();
  if (tab !== 'procs') stopProcTimer();
  if (tab !== 'partitions') stopJobsTimer();
  else startJobsTimer();
}
document.querySelectorAll('.adb-tab[data-tab]').forEach((b)=>{
  b.addEventListener('click', ()=>switchTab(b.dataset.tab));
});

function progressBar(pct, cls){
  const p = Math.max(0, Math.min(100, Number(pct) || 0));
  return '<div class="adb-bar ' + (cls || '') + '"><i style="width:' + p.toFixed(1) + '%"></i></div>';
}

function parseLifeVals(raw){
  return String(raw || '').trim().split(/\s+/).filter(Boolean).map((x)=>parseInt(x.replace(/^0x/i, ''), 16)).filter((n)=>Number.isFinite(n) && n > 0);
}
function lifeRange(v){
  const map = {1:'0–10%',2:'10–20%',3:'20–30%',4:'30–40%',5:'40–50%',6:'50–60%',7:'60–70%',8:'70–80%',9:'80–90%',10:'90–100%',11:'已超出寿命'};
  return map[v] || '未知';
}
function renderEmmc(r){
  const host = $('ovEmmc');
  const list = r.emmc || [];
  if (!list.length){
    host.innerHTML = '<div class="adb-empty">未读取到 eMMC / UFS 健康信息</div>';
    return;
  }
  host.innerHTML = list.map((e)=>{
    const isUfs = e.bus === 'ufs' || /^ufs/i.test(String(e.name || '')) || String(e.disk || '').includes('ufs');
    const vals = parseLifeVals(e.life_raw);
    const maxLife = vals.length ? Math.max.apply(null, vals) : 0;
    const remainMin = maxLife > 0 ? Math.max(0, 100 - Math.min(maxLife, 10) * 10) : 0;
    const health = e.health || '未知';
    const cls = health === '良好' ? 'good' : (health === '注意' ? 'warn' : (health === '告警' ? 'bad' : 'unknown'));
    const healthLabel = health === '良好' ? '健康 · 良好' : (health === '注意' ? '注意 · 需关注' : (health === '告警' ? '告警 · 寿命不足' : '未读取到寿命信息'));
    const eolColor = e.pre_eol === '01' ? 'var(--accent-2)' : (e.pre_eol === '02' ? 'var(--amber)' : (e.pre_eol === '03' ? 'var(--red)' : 'var(--text-dim)'));
    const labels = isUfs ? ['寿命估计 A','寿命估计 B'] : (vals.length >= 2 ? ['SLC 寿命','MLC 寿命'] : ['寿命消耗']);
    const lifeRows = vals.length ? vals.map((v, i)=>{
      const pct = Math.max(0, Math.min(100, v * 10));
      const barCls = v >= 9 ? 'bad' : (v >= 7 ? 'warn' : '');
      return '<div class="emmc-life">' +
        '<div class="emmc-life-head"><b>' + esc(labels[i] || ('区域 ' + (i + 1))) + '</b><span>已消耗 ' + esc(lifeRange(v)) + '</span></div>' +
        progressBar(pct, barCls) +
      '</div>';
    }).join('') : '<div class="adb-sub">未读取到寿命数据（可能内核未提供）</div>';
    const remainTxt = (maxLife > 0 && maxLife <= 10) ? ('≥ ' + remainMin + '%') : (maxLife > 10 ? '已超设计寿命' : '未知');
    const diskName = String(e.disk || '').split('/').pop();
    const typeTag = isUfs ? 'UFS' : 'eMMC';
    const moreRows = isUfs ? [
      ['设备路径', e.disk, true],
      ['厂商', e.manfid, false],
      ['序列号', e.cid, false],
      ['固件版本', e.fwrev, false],
      ['原始寿命值', e.life_raw, false],
    ] : [
      ['设备路径', e.disk, true],
      ['CID', e.cid, false],
      ['生产日期', e.date, false],
      ['固件版本', e.fwrev, false],
      ['原始寿命值', e.life_raw, false],
    ];
    return '<div class="emmc-disk' + (isUfs ? ' ufs' : '') + '">' +
      '<div class="emmc-head">' +
        '<span class="emmc-type ' + (isUfs ? 'ufs' : 'emmc') + '">' + typeTag + '</span>' +
        '<span class="emmc-name">' + esc(e.name || typeTag) + '</span>' +
        '<span class="emmc-cap">' + esc(e.size ? fmtBytes(e.size) : '') + '</span>' +
        '<span class="emmc-badge ' + cls + '">' + esc(healthLabel) + '</span>' +
        '<span class="adb-spacer"></span>' +
        '<span class="adb-sub">' + esc(diskName) + '</span>' +
      '</div>' +
      '<div class="emmc-panel">' +
        '<div><div class="emmc-box-k">预计剩余寿命</div><div class="emmc-box-v">' + esc(remainTxt) + '</div><div class="emmc-box-sub">' + (isUfs ? '按 UFS 寿命估计寄存器估算' : '按厂商寿命寄存器估算') + '</div></div>' +
        '<div><div class="emmc-box-k">寿命预警</div><div class="emmc-box-v" style="color:' + eolColor + '">' + esc(e.pre_eol_label || '未知') + '</div><div class="emmc-box-sub">' + (e.pre_eol === '01' ? '厂商未报告寿命预警' : (e.pre_eol ? '建议尽快备份并更换存储' : '内核未提供或暂不支持读取')) + '</div></div>' +
      '</div>' +
      '<div class="emmc-life-grid' + (vals.length < 2 ? ' single' : '') + '">' + lifeRows + '</div>' +
      '<div class="emmc-more">' +
        '<div class="emmc-more-grid">' +
          moreRows.map((row)=>'<span class="k">' + row[0] + '</span><span class="v' + (row[2] ? ' copyable' : '') + '"' + (row[2] ? ' data-copy="' + esc(row[1] || '') + '" data-copy-label="' + row[0] + '" title="双击复制"' : '') + '>' + esc(row[1] || '—') + '</span>').join('') +
        '</div>' +
      '</div>' +
    '</div>';
  }).join('');
}

function tempName(t){
  const s = String(t.type || t.zone || 'sensor');
  const low = s.toLowerCase();
  if (low.includes('soc')) return 'SoC';
  if (low.includes('ddr')) return 'DDR';
  if (low.includes('gpu')) return 'GPU';
  if (low.includes('cpu')) return 'CPU';
  if (low.includes('bat')) return '电池';
  return s.replace(/_?thermal$/i, '').replace(/_/g, ' ');
}
function infoItem(k, v, mono, raw, cls){
  const txt = raw != null ? '' : String(v == null || v === '' ? '—' : v);
  return '<div class="info-item' + (cls ? ' ' + cls : '') + '"><div class="info-k">' + esc(k) + '</div><div class="info-v' + (mono ? ' mono' : '') + '" title="' + esc(txt) + '">' + (raw != null ? raw : esc(txt)) + '</div></div>';
}
function mountLabel(m){
  const map = {'/data':'内部存储','/':'System','/system':'System','/cache':'缓存分区','/vendor':'厂商分区','/storage/emulated':'共享存储'};
  return map[m] || m;
}

function wmCacheKey(){
  return 'onlylink.adb.wm.' + SERIAL;
}
function validWm(wm){
  if (!wm || !(Number(wm.width) > 0) || !(Number(wm.height) > 0)) return null;
  return { width: Number(wm.width), height: Number(wm.height), density: Number(wm.density) || 0 };
}
function saveWmCache(wm){
  try { if (wm) localStorage.setItem(wmCacheKey(), JSON.stringify(wm)); } catch(e){}
}
function applyWmSize(wm){
  const v = validWm(wm);
  if (!v) return false;
  if (!S.info) S.info = { wm: v };
  else if (!S.info.wm || S.info.wm.width !== v.width || S.info.wm.height !== v.height) S.info = Object.assign({}, S.info, { wm: v });
  saveWmCache(v);
  try { renderResOptions(resRecommend); } catch(e){}
  if (S.tab === 'remote'){ fitRemoteStage(); schedulePlace(); }
  return true;
}
async function loadWmSize(){
  if (!SERIAL) return;
  let cached = null;
  try { cached = validWm(JSON.parse(localStorage.getItem(wmCacheKey()) || 'null')); } catch(e){}
  if (cached && !(S.info && S.info.wm && S.info.wm.width > 0)) applyWmSize(cached);
  const r = await api('wm_size', { serial: SERIAL });
  if (r && r.ok && r.wm) applyWmSize(r.wm);
}
async function loadInfo(){
  const r = await api('info', { serial: SERIAL });
  if (!r.ok){
    setOnline(false);
    if ($('ovEmmc')) $('ovEmmc').innerHTML = '<div class="adb-empty">设备离线</div>';
    return;
  }
  setOnline(true);
  S.info = r;
  if (r.wm) saveWmCache(validWm(r.wm));
  renderResOptions(resRecommend);
  if (S.tab === 'remote'){ fitRemoteStage(); schedulePlace(); }
  const model = r.model || '未知设备';
  if ($('topDevice')) $('topDevice').textContent = model;
  if ($('topSerial')) $('topSerial').textContent = SERIAL;
  renderEmmc(r);
}

function loadCover(force){
  if (S.coverRequested && !force) return;
  S.coverRequested = true;
  if (S.coverObjUrl){ try { URL.revokeObjectURL(S.coverObjUrl); } catch(e){} S.coverObjUrl = ''; }
  const img = $('remoteImg');
  const hint = $('remoteHint');
  const stage = $('remoteWrap');
  if (!img){ updateRemoteUi(); return; }
  if (!force){
    S.coverError = false;
    if (hint) hint.textContent = '正在读取设备封面…';
  } else if (hint) hint.textContent = '正在刷新设备画面…';
  img.onload = ()=>{
    S.coverLoaded = true;
    S.coverError = false;
    if (stage) stage.classList.add('has-cover');
    updateRemoteUi();
  };
  img.onerror = ()=>{
    S.coverLoaded = false;
    S.coverError = true;
    img.hidden = true;
    if (stage) stage.classList.remove('has-cover');
    updateRemoteUi();
  };
  const u = new URL('/adb/screenshot', location.origin);
  u.searchParams.set('serial', SERIAL);
  u.searchParams.set('t', String(Date.now()));
  img.src = u.toString();
}
function useCoverBlob(url){
  const img = $('remoteImg');
  if (!img){ if (url){ try { URL.revokeObjectURL(url); } catch(e){} } return; }
  if (S.coverObjUrl){ try { URL.revokeObjectURL(S.coverObjUrl); } catch(e){} S.coverObjUrl = ''; }
  S.coverRequested = true;
  if (!url){
    loadCover(true);
    return;
  }
  S.coverObjUrl = url;
  S.coverLoaded = true;
  S.coverError = false;
  img.onload = null;
  img.onerror = null;
  img.src = url;
  updateRemoteUi();
}
async function capturePreviewBeforeStop(){
  try {
    const u = new URL('/adb/screenshot', location.origin);
    u.searchParams.set('serial', SERIAL);
    u.searchParams.set('t', String(Date.now()));
    const r = await fetch(u.toString(), { cache: 'no-store' });
    if (!r.ok) return null;
    const blob = await r.blob();
    if (!blob || !blob.size) return null;
    return URL.createObjectURL(blob);
  } catch(e){ return null; }
}

function fmtDur(ms){
  let s = Math.max(0, Math.floor(ms / 1000));
  if (s < 60) return s + ' 秒';
  const m = Math.floor(s / 60); s = s % 60;
  if (m < 60) return m + ' 分 ' + s + ' 秒';
  const h = Math.floor(m / 60);
  return h + ' 小时 ' + (m % 60) + ' 分';
}
function fmtClockTs(ts){
  try { return new Date(ts).toTimeString().slice(0, 8); } catch(e){ return '—'; }
}
function stopFgTimer(){
  if (S.fgTimer){ clearInterval(S.fgTimer); S.fgTimer = 0; }
}
function startFgTimer(){
  stopFgTimer();
  if (S.parentSuspended) return;
  S.fgTimer = setInterval(()=>{ if (!document.hidden && !S.parentSuspended) loadForeground(); }, 1500);
}
async function loadForeground(){
  if (S.parentSuspended) return;
  if (S.fgBusy) return;
  S.fgBusy = true;
  let r = null;
  try { r = await api('foreground', { serial: SERIAL }); } catch(e){}
  S.fgBusy = false;
  const now = Date.now();
  if (!r || !r.ok){
    S.fgCur = null;
    S.fgHist = [];
    $('fgName').textContent = '未读取到前台应用';
    $('fgPkg').textContent = (r && r.error) || '设备可能处于锁屏或离线状态';
    $('fgAct').textContent = '';
    $('fgSince').textContent = '';
    if (S.fgIconKey !== '' || $('fgIcon').children.length){
      S.fgIconKey = '';
      $('fgIcon').innerHTML = '';
    }
    renderFgHist(now);
    if ($('fgMeta')) $('fgMeta').textContent = '未获取到当前应用';
    return;
  }
  const cur = r.current || {};
  S.fgCur = cur && cur.pkg ? {
    pkg: cur.pkg, label: cur.label || '', path: cur.path || '', activity: cur.activity || ''
  } : null;
  const name = String(cur.label || cur.pkg || '未知应用').trim();
  $('fgName').textContent = name;
  $('fgPkg').textContent = cur.pkg || '—';
  $('fgAct').textContent = cur.activity || '';
  $('fgAct').title = cur.activity || '';
  $('fgSince').textContent = cur.since ? ('已运行 ' + fmtDur(now - cur.since)) : '';
  const iconKey = [cur.pkg || '', cur.path || '', name].join('|');
  if (S.fgIconKey !== iconKey || !$('fgIcon').children.length){
    S.fgIconKey = iconKey;
    $('fgIcon').innerHTML = iconHtml(cur.pkg || '', cur.path || '', name, 'lg');
    observeIcons($('fgIcon'));
  }
  if ($('fgMeta')) $('fgMeta').textContent = '实时监测 · 更新于 ' + nowClock();
  const hist = r.history || [];
  S.fgHist = hist;
  renderFgHist(now);
}
function fgHistRowHtml(h, i, now){
  const nm = String(h.label || h.pkg || '未知应用').trim();
  const isCur = i === 0;
  const pkg = h.pkg || '';
  return '<div class="fg-hist-row' + (isCur ? ' current' : '') + '" data-fgdetail="' + esc(pkg) + '" title="双击查看应用详情">' +
    '<span class="fg-hist-time mono">' + esc(fmtClockTs(h.since)) + '</span>' +
    '<span class="fg-hist-dot"></span>' +
    '<div class="fg-hist-main"><div class="fg-hist-name"><b>' + esc(nm) + '</b>' + (isCur ? '<span class="adb-tag green">当前</span>' : '') + '</div>' +
    '<div class="fg-hist-sub" title="' + esc(pkg) + '">' + esc(pkg) + '</div></div>' +
    '<span class="fg-hist-dur mono">' + esc(fmtDur((h.last || now) - (h.since || now))) + '</span>' +
    '</div>';
}
function renderFgHist(now){
  const hist = S.fgHist || [];
  if ($('fgHistCount')) $('fgHistCount').textContent = hist.length ? ('共 ' + hist.length + ' 条') : '';
  const inline = $('fgHistory');
  if (inline){
    if (!hist.length) inline.innerHTML = '<div class="adb-empty">暂无切换记录</div>';
    else inline.innerHTML = hist.slice(0, 2).map((h, i)=>fgHistRowHtml(h, i, now)).join('');
  }
  const full = $('fgHistFull');
  if (full){
    if (!hist.length) full.innerHTML = '<div class="adb-empty">暂无切换记录</div>';
    else full.innerHTML = hist.slice(0, 80).map((h, i)=>fgHistRowHtml(h, i, now)).join('');
  }
  if ($('fgHistModalCount')) $('fgHistModalCount').textContent = hist.length ? ('共 ' + hist.length + ' 条') : '';
}
function openHistDetail(e){
  const row = e.target.closest('[data-fgdetail]');
  if (!row) return;
  const pkg = row.dataset.fgdetail || '';
  if (!pkg){ toast('未获取到包名', 'err'); return; }
  const h = (S.fgHist || []).find((x)=>x && x.pkg === pkg) || {};
  const a = S.apps.find((x)=>x.pkg === pkg);
  const fb = a || { pkg, label: h.label || '', path: h.path || '', activity: h.activity || '', system:false, frozen:false };
  if ($('fgHistMask')) $('fgHistMask').hidden = true;
  showAppDetail(pkg, fb);
}
if ($('fgHistory')) $('fgHistory').addEventListener('dblclick', openHistDetail);
if ($('fgHistFull')) $('fgHistFull').addEventListener('dblclick', openHistDetail);
if ($('fgMore')) $('fgMore').addEventListener('click', ()=>{
  renderFgHist(Date.now());
  if ($('fgHistMask')) $('fgHistMask').hidden = false;
});
if ($('fgHistClose')) $('fgHistClose').addEventListener('click', ()=>{ if ($('fgHistMask')) $('fgHistMask').hidden = true; });
if ($('fgHistMask')) $('fgHistMask').addEventListener('mousedown', (e)=>{ if (e.target === $('fgHistMask')) $('fgHistMask').hidden = true; });
document.addEventListener('keydown', (e)=>{
  if (e.key === 'Escape' && $('fgHistMask') && !$('fgHistMask').hidden){
    $('fgHistMask').hidden = true;
    e.stopPropagation();
  }
}, true);
if ($('fgRefresh')) $('fgRefresh').addEventListener('click', ()=>loadForeground());
if ($('fgNow')) $('fgNow').addEventListener('dblclick', async ()=>{
  const cur = S.fgCur;
  if (!cur || !cur.pkg){ toast('未获取到当前应用', 'err'); return; }
  const pkg = cur.pkg;
  let a = S.apps.find((x)=>x.pkg === pkg);
  if (!a){
    try {
      const r = await api('apps', { serial: SERIAL });
      if (r && r.ok && Array.isArray(r.apps) && r.apps.length) S.apps = r.apps;
      a = S.apps.find((x)=>x.pkg === pkg);
    } catch(e){}
  }
  const fb = a || { pkg, label: cur.label || '', path: cur.path || '', activity: cur.activity || '', system: false, frozen: false };
  showAppDetail(pkg, fb);
});

function normPath(p){
  if (!p) return '/';
  p = String(p).replace(/\/+/g, '/');
  if (p.length > 1) p = p.replace(/\/+$/, '');
  if (p[0] !== '/') p = '/' + p;
  return p || '/';
}
function joinPath(dir, name){
  dir = normPath(dir);
  return (dir === '/' ? '' : dir) + '/' + name;
}
function parentPath(p){
  p = normPath(p);
  if (p === '/') return '/';
  const i = p.lastIndexOf('/');
  return i <= 0 ? '/' : p.slice(0, i);
}
async function loadFiles(path){
  const p = normPath(path || '/');
  const prevPath = normPath(S.filesPath || '/');
  const keepState = p === prevPath && S.fsCache && S.fsCache.has(p);
  const keepOpen = keepState ? new Set(S.fsOpen) : null;
  const keepCache = keepState ? new Map(S.fsCache) : null;
  S.filesPath = p;
  $('filePath').value = p;
  postParent({ type:'adb-path', serial:SERIAL, path:p });
  if (!keepState) $('fileStatus').innerHTML = '<span class="adb-loading"></span> 正在读取目录…';
  const r = await api('ls', { serial: SERIAL, path: p });
  if (!r.ok){
    S.files = [];
    S.fsCache = new Map();
    S.fsOpen = new Set();
    S.fsIndex = new Map();
    $('fileBody').innerHTML = '<div class="adb-empty">' + esc(r.error || '读取失败') + '</div>';
    $('fileStatus').textContent = p;
    return;
  }
  S.files = r.entries || [];
  const pref = p === '/' ? '/' : p + '/';
  if (keepCache && keepOpen){
    S.fsOpen = new Set([...keepOpen].filter((x)=>x !== p && x.startsWith(pref)));
    S.fsCache = new Map();
    keepCache.forEach((v, k)=>{
      if (k === p || (S.fsOpen.has(k) && k.startsWith(pref))) S.fsCache.set(k, v);
    });
    S.fsCache.set(p, S.files);
  } else {
    S.fsCache = new Map([[p, S.files]]);
    S.fsOpen = new Set();
    S.fsSel = '';
  }
  $('fileStatus').textContent = p + ' · 共 ' + S.files.length + ' 项';
  renderFiles();
  if (keepState && S.fsOpen.size){
    const dirs = [...S.fsOpen];
    let changed = false;
    Promise.all(dirs.map(async (d)=>{
      const rr = await api('ls', { serial: SERIAL, path: d }).catch(()=>null);
      if (rr && rr.ok && S.filesPath === p && S.fsOpen.has(d)){
        const nv = rr.entries || [];
        const ov = S.fsCache.get(d);
        if (!ov || JSON.stringify(ov) !== JSON.stringify(nv)){
          S.fsCache.set(d, nv);
          changed = true;
        }
      }
    })).then(()=>{
      if (changed && S.filesPath === p && S.tab === 'files') renderFiles();
    });
  }
}
const FS_FOLDER_ICO = '<span class="node-ico dir"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M1.7 3.9h4.4l1.3 1.5h7v7.6H1.7z" fill="currentColor" fill-opacity=".2"/><path d="M1.7 3.9h4.4l1.3 1.5h7v7.6H1.7z" fill="none"/></svg></span>';
const FS_FILE_ICO = '<span class="node-ico file"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 1.8h5.1l2.9 2.9v9.5H4z" fill="currentColor" fill-opacity=".12"/><path d="M4 1.8h5.1l2.9 2.9v9.5H4z" fill="none"/><path d="M9.1 1.8v2.9h2.9" fill="none"/></svg></span>';
function fsRowHtml(base, e, depth){
  const full = joinPath(base, e.name);
  const isDir = fsEntryIsDir(e);
  const open = S.fsOpen.has(full);
  const disp = e.name + (e.link && e.target ? ' → ' + e.target : '');
  const pad = 4 + depth * 13;
  return '<div class="adb-fs-row' + (S.fsSel === full ? ' active' : '') + '" data-path="' + esc(full) + '"' + (isDir ? ' data-dir="1"' : '') + '>' +
    '<span class="adb-fs-cell" style="padding-left:' + pad + 'px">' +
      '<span class="arrow' + (isDir ? (open ? ' open' : '') : ' leaf') + '"></span>' +
      (isDir ? FS_FOLDER_ICO : FS_FILE_ICO) +
      '<span class="node-name" title="' + esc(full) + '">' + esc(disp) + '</span>' +
      (e.link ? '<span class="adb-tag">链接</span>' : '') +
    '</span>' +
    '<span class="adb-fs-size mono">' + (isDir ? '—' : fmtBytes(e.size)) + '</span>' +
    '<span class="adb-fs-date mono">' + esc(e.date || '') + '</span>' +
    '<span class="adb-fs-perm mono">' + esc(e.perm || '') + '</span>' +
  '</div>';
}
function fsDateMs(s){
  s = String(s || '').trim();
  if (!s) return 0;
  let t = Date.parse(s.includes('T') ? s : s.replace(' ', 'T'));
  if (isFinite(t)) return t;
  t = Date.parse(s + ' ' + new Date().getFullYear());
  return isFinite(t) ? t : 0;
}
function fsEntryIsDir(e){
  return !!(e && (e.dir || (e.link && (e.name === 'sdcard' || /^\/storage\/self\/primary\/?$/.test(String(e.target || ''))))));
}
function sortFsEntries(entries){
  const key = S.fsSort && S.fsSort.key || 'name';
  const dir = S.fsSort && S.fsSort.asc === false ? -1 : 1;
  return (entries || []).slice().sort((a, b)=>{
    const da = fsEntryIsDir(a) ? 0 : 1;
    const db = fsEntryIsDir(b) ? 0 : 1;
    if (da !== db) return da - db;
    let d = 0;
    if (key === 'size'){
      d = (Number(a.size) || 0) - (Number(b.size) || 0);
    } else if (key === 'date'){
      d = fsDateMs(a.date) - fsDateMs(b.date);
    }
    if (d === 0) d = String(a.name || '').localeCompare(String(b.name || ''), undefined, { numeric:true, sensitivity:'base' });
    return d * dir;
  });
}
function updateFsSortHead(){
  document.querySelectorAll('.adb-fs-sort[data-fs-sort]').forEach((btn)=>{
    const on = btn.dataset.fsSort === S.fsSort.key;
    btn.classList.toggle('active', on);
    const ind = btn.querySelector('.adb-sort-ind');
    if (ind) ind.textContent = on ? (S.fsSort.asc === false ? '▼' : '▲') : '';
  });
}
document.querySelectorAll('.adb-fs-sort[data-fs-sort]').forEach((btn)=>{
  btn.addEventListener('click', ()=>{
    const key = btn.dataset.fsSort;
    if (S.fsSort.key === key) S.fsSort.asc = S.fsSort.asc === false;
    else { S.fsSort.key = key; S.fsSort.asc = key === 'name'; }
    try { localStorage.setItem('onlylink.adb.fsSort', JSON.stringify(S.fsSort)); } catch(e){}
    updateFsSortHead();
    renderFiles();
  });
});
updateFsSortHead();
function renderFiles(){
  S.fsIndex = new Map();
  const out = [];
  const host = $('fileBody');
  const keepTop = host ? host.scrollTop : 0;
  const walk = (base, entries, depth)=>{
    sortFsEntries(entries).forEach((e)=>{
      const full = joinPath(base, e.name);
      S.fsIndex.set(full, e);
      out.push(fsRowHtml(base, e, depth));
      if (fsEntryIsDir(e) && S.fsOpen.has(full)){
        const kids = S.fsCache.get(full);
        if (!kids){
          return;
        }
        if (!kids.length){
          out.push('<div class="adb-fs-row ghost"><span class="adb-fs-cell" style="padding-left:' + (4 + (depth + 1) * 13 + 21) + 'px">（空目录）</span><span class="adb-fs-size mono"></span><span class="adb-fs-date mono"></span><span class="adb-fs-perm mono"></span></div>');
        } else {
          walk(full, kids, depth + 1);
        }
      }
    });
  };
  if (!S.files.length){
    host.innerHTML = '<div class="adb-empty">空目录</div>';
    host.scrollTop = keepTop;
    syncFileCaps();
    return;
  }
  walk(S.filesPath, S.files, 0);
  host.innerHTML = out.join('');
  host.scrollTop = keepTop;
  syncFileCaps();
}
function syncFileCaps(){
  const sc = $('fileBody');
  const up = $('fileCapTop');
  const down = $('fileCapEnd');
  if (!sc || !up || !down) return;
  const more = sc.scrollHeight > sc.clientHeight + 1;
  up.hidden = !more;
  down.hidden = !more;
}
(function(){
  const sc = $('fileBody');
  const up = $('fileCapTop');
  const down = $('fileCapEnd');
  if (!sc || !up || !down) return;
  up.addEventListener('click', ()=> sc.scrollTo({ top:0, behavior:'smooth' }));
  down.addEventListener('click', ()=> sc.scrollTo({ top:sc.scrollHeight, behavior:'smooth' }));
  sc.addEventListener('scroll', syncFileCaps, { passive:true });
  new MutationObserver(syncFileCaps).observe(sc, { childList:true });
  window.addEventListener('resize', syncFileCaps);
})();
function syncAppCaps(){
  const sc = $('appListShell');
  const up = $('appCapTop');
  const down = $('appCapEnd');
  if (!sc || !up || !down) return;
  const more = sc.scrollHeight > sc.clientHeight + 1;
  up.hidden = !more;
  down.hidden = !more;
}
(function(){
  const sc = $('appListShell');
  const up = $('appCapTop');
  const down = $('appCapEnd');
  if (!sc || !up || !down) return;
  up.addEventListener('click', ()=> sc.scrollTo({ top:0, behavior:'smooth' }));
  down.addEventListener('click', ()=> sc.scrollTo({ top:sc.scrollHeight, behavior:'smooth' }));
  sc.addEventListener('scroll', syncAppCaps, { passive:true });
  const list = $('appList');
  if (list) new MutationObserver(syncAppCaps).observe(list, { childList:true });
  if (window.ResizeObserver) new ResizeObserver(syncAppCaps).observe(sc);
  window.addEventListener('resize', syncAppCaps);
})();
function syncProcCaps(){
  const sc = $('procScroll');
  const up = $('procCapTop');
  const down = $('procCapEnd');
  if (!sc || !up || !down) return;
  const more = sc.scrollHeight > sc.clientHeight + 1;
  up.hidden = !more;
  down.hidden = !more;
}
(function(){
  const sc = $('procScroll');
  const up = $('procCapTop');
  const down = $('procCapEnd');
  if (!sc || !up || !down) return;
  up.addEventListener('click', ()=> sc.scrollTo({ top:0, behavior:'smooth' }));
  down.addEventListener('click', ()=> sc.scrollTo({ top:sc.scrollHeight, behavior:'smooth' }));
  sc.addEventListener('scroll', syncProcCaps, { passive:true });
  const body = $('procBody');
  if (body) new MutationObserver(syncProcCaps).observe(body, { childList:true });
  if (window.ResizeObserver) new ResizeObserver(syncProcCaps).observe(sc);
  window.addEventListener('resize', syncProcCaps);
})();
function markFsActive(){
  const host = $('fileBody');
  if (!host) return;
  host.querySelectorAll('.adb-fs-row[data-path]').forEach((r)=>{
    r.classList.toggle('active', r.dataset.path === S.fsSel);
  });
}
async function toggleFsDir(p){
  if (S.fsOpen.has(p)){ S.fsOpen.delete(p); renderFiles(); return; }
  S.fsOpen.add(p);
  if (!S.fsCache.has(p)){
    renderFiles();
    const r = await api('ls', { serial: SERIAL, path: p });
    if (!r.ok) toast(r.error || '读取失败', 'err');
    S.fsCache.set(p, r.ok ? (r.entries || []) : []);
  }
  renderFiles();
}
async function fileAction(act, full){
  if (act === 'open'){
    if (!full) return;
    const f = S.files.find((x)=>joinPath(S.filesPath, x.name) === full);
    if (f && fsEntryIsDir(f)) loadFiles(full);
    return;
  }
  if (act === 'pull'){
    if (!full) return;
    const pf = await fetch('/pickfolder').then((x)=>x.json()).catch(()=>({ok:0}));
    if (!pf.ok || !pf.path) return;
    toast('正在下载 ' + full + ' …');
    const xid = adbXferBegin('download', full.split('/').pop(), full, 0);
    const r = await api('file', { op: 'pull', serial: SERIAL, remote: full, local: pf.path });
    if (r.ok){
      adbXferFinish(xid, true, { dir:pf.path });
      toast('已下载到 ' + pf.path, 'ok');
      fetch('/openfolder?path=' + encodeURIComponent(pf.path)).catch(()=>{});
    } else {
      adbXferFinish(xid, false, { msg:r.error || r.msg || '下载失败' });
      toast(r.error || r.msg || '下载失败', 'err');
    }
  } else if (act === 'rename'){
    if (!full) return;
    const old = full.split('/').pop();
    const name = await promptDlg('重命名', '原名称：' + old, old, '新名称');
    if (!name || name === old) return;
    const r = await api('file', { op: 'rename', serial: SERIAL, from: full, to: joinPath(S.filesPath, name) });
    if (r.ok){ toast('已重命名', 'ok'); loadFiles(S.filesPath); postParent({ type:'adb-fs-changed', serial:SERIAL, path:S.filesPath }); } else toast(r.error || '重命名失败', 'err');
  } else if (act === 'del'){
    if (!full) return;
    if (!(await confirmDlg('删除', '确定删除「' + full + '」？此操作不可恢复。', '删除', true))) return;
    const r = await api('file', { op: 'remove', serial: SERIAL, path: full });
    if (r.ok){ toast('已删除', 'ok'); loadFiles(S.filesPath); postParent({ type:'adb-fs-changed', serial:SERIAL, path:S.filesPath }); } else toast(r.error || '删除失败', 'err');
  } else if (act === 'copy'){
    const target = full || S.filesPath;
    try { await navigator.clipboard.writeText(target); toast('已复制路径', 'ok'); } catch(e){ toast('复制失败', 'err'); }
  } else if (act === 'refresh'){
    loadFiles(S.filesPath);
  } else if (act === 'up'){
    loadFiles(parentPath(S.filesPath));
  } else if (act === 'mkdir'){
    $('fileMkdir').click();
  } else if (act === 'newfile'){
    $('fileNewFile').click();
  } else if (act === 'upload'){
    $('fileUpload').click();
  }
}
$('fileBody').addEventListener('click', async (e)=>{
  const row = e.target.closest('.adb-fs-row[data-path]');
  if (!row) return;
  const p = row.dataset.path;
  S.fsSel = p;
  markFsActive();
  if (row.dataset.dir === '1') await toggleFsDir(p);
});
$('fileBody').addEventListener('dblclick', (e)=>{
  const row = e.target.closest('.adb-fs-row[data-dir="1"]');
  if (!row) return;
  loadFiles(row.dataset.path);
});

let ctxMenuEl = null;
function hideCtxMenu(){
  if (ctxMenuEl){ ctxMenuEl.remove(); ctxMenuEl = null; }
}
function showCtxMenu(x, y, items){
  hideCtxMenu();
  const m = document.createElement('div');
  m.className = 'ctx-menu';
  items.forEach((it)=>{
    if (!it) return;
    if (it.sep){ const s = document.createElement('div'); s.className = 'ctx-sep'; m.appendChild(s); return; }
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'ctx-item' + (it.danger ? ' danger' : '');
    b.textContent = it.label;
    if (it.disabled) b.disabled = true;
    else b.addEventListener('click', (ev)=>{ ev.stopPropagation(); hideCtxMenu(); if (it.onClick) it.onClick(); });
    m.appendChild(b);
  });
  document.body.appendChild(m);
  const r = m.getBoundingClientRect();
  const left = Math.max(4, Math.min(x, window.innerWidth - r.width - 6));
  const top = Math.max(4, Math.min(y, window.innerHeight - r.height - 6));
  m.style.left = left + 'px';
  m.style.top = top + 'px';
  ctxMenuEl = m;
}
document.addEventListener('click', (e)=>{
  if (ctxMenuEl && e.target && !(e.target.closest && (e.target.closest('.ctx-menu') || e.target.closest('select.adb-select')))) hideCtxMenu();
}, true);
document.addEventListener('scroll', (e)=>{
  if (!ctxMenuEl) return;
  const t = e.target;
  if (t && t.nodeType === 1 && (t.id === 'logWrap' || (t.closest && t.closest('#logWrap')))) return;
  hideCtxMenu();
}, true);
document.addEventListener('keydown', (e)=>{ if (e.key === 'Escape') hideCtxMenu(); }, true);
window.addEventListener('blur', hideCtxMenu);
$('fileBody').addEventListener('contextmenu', (e)=>{
  e.preventDefault();
  e.stopPropagation();
  const rowEl = e.target.closest('.adb-fs-row[data-path]');
  const blank = !rowEl;
  const full = rowEl ? rowEl.dataset.path : '';
  const f = rowEl ? S.fsIndex.get(full) : null;
  if (rowEl){
    if (!f) return;
    S.fsSel = full;
    markFsActive();
  }
  const items = [
    { label:'刷新', onClick:()=>fileAction('refresh', S.filesPath) },
    { label:'重命名', disabled:blank, onClick:()=>fileAction('rename', full) },
    { label:'下载文件', disabled:blank, onClick:()=>fileAction('pull', full) },
    { label:'上传文件', onClick:()=>fileAction('upload') },
    { label:'新建文件', onClick:()=>fileAction('newfile') },
    { label:'新建文件夹', onClick:()=>fileAction('mkdir') },
    { label:'复制当前路径', onClick:()=>fileAction('copy', S.filesPath) },
    { label:'复制文件路径', disabled:blank, onClick:()=>fileAction('copy', full) },
    { label:'删除', danger:true, disabled:blank, onClick:()=>fileAction('del', full) }
  ];
  showCtxMenu(e.clientX, e.clientY, items);
});
$('fileGo').addEventListener('click', ()=>loadFiles($('filePath').value));
$('filePath').addEventListener('keydown', (e)=>{ if (e.key === 'Enter') loadFiles($('filePath').value); });
$('fileRefresh').addEventListener('click', ()=>loadFiles(S.filesPath));
$('fileUp').addEventListener('click', ()=>loadFiles(parentPath(S.filesPath)));
$('fileNewFile').addEventListener('click', async ()=>{
  const name = await promptDlg('新建文件', '在当前目录创建：' + S.filesPath, '', '文件名称');
  if (!name) return;
  if (name.indexOf('/') >= 0){ toast('名称不能包含 /', 'err'); return; }
  const r = await api('file', { op: 'touch', serial: SERIAL, path: joinPath(S.filesPath, name) });
  if (r.ok){ toast('已创建 ' + name, 'ok'); postParent({ type:'adb-fs-changed', serial:SERIAL, path:S.filesPath }); loadFiles(S.filesPath); } else toast(r.error || '创建失败', 'err');
});
$('fileMkdir').addEventListener('click', async ()=>{
  const name = await promptDlg('新建文件夹', '在当前目录创建：' + S.filesPath, '', '文件夹名称');
  if (!name) return;
  if (name.indexOf('/') >= 0){ toast('名称不能包含 /', 'err'); return; }
  const r = await api('file', { op: 'mkdir', serial: SERIAL, path: joinPath(S.filesPath, name) });
  if (r.ok){ toast('已创建 ' + name, 'ok'); postParent({ type:'adb-fs-changed', serial:SERIAL, path:S.filesPath }); loadFiles(S.filesPath); } else toast(r.error || '创建失败', 'err');
});
$('fileUpload').addEventListener('click', async ()=>{
  const pf = await fetch('/pickfile').then((x)=>x.json()).catch(()=>({ok:0}));
  if (!pf.ok || !pf.path) return;
  const local = pf.path;
  const name = local.split(/[\\/]/).pop();
  toast('正在上传 ' + name + ' …');
  const xid = adbXferBegin('upload', name, joinPath(S.filesPath, name), 0);
  const r = await api('file', { op: 'push', serial: SERIAL, local, remote: joinPath(S.filesPath, name) });
  if (r.ok){
    adbXferFinish(xid, true);
    toast('已上传到 ' + S.filesPath, 'ok');
    postParent({ type:'adb-fs-changed', serial:SERIAL, path:S.filesPath });
    loadFiles(S.filesPath);
  } else {
    adbXferFinish(xid, false, { msg:r.error || '上传失败' });
    toast(r.error || '上传失败', 'err');
  }
});
async function uploadBlobToRemote(file, remote, xid){
  const url = '/adb/upload?serial=' + encodeURIComponent(SERIAL) + '&remote=' + encodeURIComponent(remote);
  if (!xid){
    try {
      const r = await fetch(url, { method:'POST', headers:{ 'Content-Type':'application/octet-stream' }, body:file });
      const j = await r.json();
      return j && typeof j === 'object' ? j : { ok:false, error:'上传失败' };
    } catch(e){ return { ok:false, error:String(e) }; }
  }
  return new Promise((resolve)=>{
    try {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', url, true);
      xhr.setRequestHeader('Content-Type', 'application/octet-stream');
      xhr.upload.onprogress = (e)=>{
        if (e.lengthComputable && e.total > 0) adbXferUpdate(xid, e.loaded / e.total * 100, file.size ? e.loaded / e.total * file.size : e.loaded);
      };
      xhr.onload = ()=>{
        let j = null;
        try { j = JSON.parse(xhr.responseText || '{}'); } catch(e){}
        resolve(j && typeof j === 'object' ? j : { ok:false, error:'上传失败' });
      };
      xhr.onerror = ()=>resolve({ ok:false, error:'上传失败' });
      xhr.onabort = ()=>resolve({ ok:false, error:'已取消' });
      xhr.send(file);
    } catch(e){ resolve({ ok:false, error:String(e) }); }
  });
}
function dropEntryFile(ent){
  return new Promise((resolve)=>{ try { ent.file((f)=>resolve(f), ()=>resolve(null)); } catch(e){ resolve(null); } });
}
function dropReadAll(reader){
  return new Promise((resolve)=>{
    const out = [];
    const next = ()=>{
      try {
        reader.readEntries((batch)=>{
          if (!batch || !batch.length){ resolve(out); return; }
          for (let i = 0; i < batch.length; i++) out.push(batch[i]);
          next();
        }, ()=>resolve(out));
      } catch(e){ resolve(out); }
    };
    next();
  });
}
function collectDropEntries(items, fileList){
  const roots = [];
  const list = Array.from(items || []);
  for (let i = 0; i < list.length; i++){
    const it = list[i];
    if (!it || it.kind !== 'file') continue;
    let ent = null;
    try { ent = it.webkitGetAsEntry ? it.webkitGetAsEntry() : null; } catch(e){}
    if (ent) roots.push(ent);
  }
  const res = { files: [], dirs: [] };
  if (!roots.length){
    Array.from(fileList || []).forEach((f)=>{ res.files.push({ rel: f.name, file: f }); });
    return Promise.resolve(res);
  }
  const walk = async (ent, prefix)=>{
    if (!ent) return;
    if (ent.isFile){
      const f = await dropEntryFile(ent);
      if (f) res.files.push({ rel: prefix + (ent.name || f.name), file: f });
    } else if (ent.isDirectory){
      res.dirs.push(prefix + ent.name);
      const kids = await dropReadAll(ent.createReader());
      for (let i = 0; i < kids.length; i++) await walk(kids[i], prefix + ent.name + '/');
    }
  };
  return (async ()=>{
    for (let i = 0; i < roots.length; i++) await walk(roots[i], '');
    return res;
  })();
}
async function uploadDropList(targetDir, drop){
  const dirs = (drop.dirs || []).slice().sort((a, b)=>a.split('/').length - b.split('/').length);
  for (let i = 0; i < dirs.length; i++){
    await api('file', { op:'mkdir', serial: SERIAL, path: joinPath(targetDir, dirs[i]) });
  }
  const files = drop.files || [];
  if (!files.length){
    if (dirs.length){
      toast('已创建 ' + dirs.length + ' 个文件夹', 'ok');
      postParent({ type:'adb-fs-changed', serial:SERIAL, path:targetDir });
      if (S.filesPath === normPath(targetDir)) loadFiles(S.filesPath);
    }
    return;
  }
  let ok = 0, fail = 0, lastErr = '';
  for (let i = 0; i < files.length; i++){
    const it = files[i];
    const name = it.rel.split('/').pop();
    toast('正在上传 (' + (i + 1) + '/' + files.length + ') ' + name + ' …');
    const slash = it.rel.lastIndexOf('/');
    if (slash > 0){
      await api('file', { op:'mkdir', serial: SERIAL, path: joinPath(targetDir, it.rel.slice(0, slash)) });
    }
    const remote = joinPath(targetDir, it.rel);
    const xid = adbXferBegin('upload', name, remote, it.file && it.file.size ? it.file.size : 0);
    const r = await uploadBlobToRemote(it.file, remote, xid);
    if (r && r.ok){ ok++; adbXferFinish(xid, true, { size: it.file && it.file.size }); }
    else {
      fail++;
      lastErr = (r && (r.error || r.msg)) || '上传失败';
      adbXferFinish(xid, false, { msg:lastErr });
    }
  }
  if (fail) toast('上传完成：成功 ' + ok + ' 个，失败 ' + fail + ' 个' + (lastErr ? '（' + lastErr + '）' : ''), 'err');
  else toast('已上传 ' + ok + ' 个文件到 ' + targetDir, 'ok');
  postParent({ type:'adb-fs-changed', serial:SERIAL, path:targetDir });
  if (S.filesPath === normPath(targetDir)) loadFiles(S.filesPath);
}
(function(){
  const host = $('fileBody');
  const box = host && (host.closest('.adb-fs') || host.parentElement);
  if (!box) return;
  let depth = 0;
  const hasFiles = (e)=> !!(e.dataTransfer && Array.from(e.dataTransfer.types || []).indexOf('Files') >= 0);
  box.addEventListener('dragenter', (e)=>{
    if (!hasFiles(e)) return;
    e.preventDefault(); e.stopPropagation();
    depth++;
    box.classList.add('drag-over');
  });
  box.addEventListener('dragover', (e)=>{
    if (!hasFiles(e)) return;
    e.preventDefault(); e.stopPropagation();
    try { e.dataTransfer.dropEffect = 'copy'; } catch(err){}
  });
  box.addEventListener('dragleave', (e)=>{
    if (!hasFiles(e)) return;
    e.preventDefault(); e.stopPropagation();
    depth = Math.max(0, depth - 1);
    if (!depth) box.classList.remove('drag-over');
  });
  box.addEventListener('drop', async (e)=>{
    if (!hasFiles(e)) return;
    e.preventDefault(); e.stopPropagation();
    depth = 0;
    box.classList.remove('drag-over');
    const dt = e.dataTransfer;
    const drop = await collectDropEntries(dt.items, dt.files);
    if (!drop.files.length && !drop.dirs.length){ toast('没有可上传的文件', 'err'); return; }
    await uploadDropList(S.filesPath, drop);
  });
})();

let appsLoading = false;
let appsAbort = null;
let appsReqSeq = 0;
async function loadApps(force){
  if (appsLoading && !force) return;
  if (appsAbort){ try { appsAbort.abort(); } catch(e){} appsAbort = null; }
  appsLoading = true;
  const reqId = ++appsReqSeq;
  const ctl = new AbortController();
  appsAbort = ctl;
  const timer = setTimeout(()=>{ try { ctl.abort(); } catch(e){} }, 90000);
  $('appList').innerHTML = '<div class="adb-empty"><span class="adb-loading"></span> 正在读取应用列表…</div>';
  setAppFilterCounts(null);
  try {
    const r = await api('apps', { serial: SERIAL, meta: false, cached: true }, { signal: ctl.signal });
    if (reqId !== appsReqSeq) return;
    if (!r.ok){
      $('appList').innerHTML = '<div class="adb-empty">' + esc(r.error || '读取失败') + '</div>';
      setAppFilterCounts(null);
      return;
    }
    if (r.sdk && !(S.info && S.info.sdk)) S.info = Object.assign({}, S.info || {}, { sdk: r.sdk });
    S.apps = r.apps || [];
    renderApps();
    if (S.tab === 'procs') renderProcs();
    if (!S.apps.length) return;
    const items = S.apps.map((a)=>({ pkg: a.pkg, path: a.path }));
    const r2 = await api('appmeta', { serial: SERIAL, items }, { signal: ctl.signal });
    if (reqId !== appsReqSeq) return;
    if (!r2 || !r2.ok || !r2.meta) return;
    let changed = false;
    for (const a of S.apps){
      const m = r2.meta[a.pkg];
      if (!m) continue;
      if (m.label && m.label !== a.label){ a.label = m.label; changed = true; }
      if (m.version && m.version !== a.version){ a.version = m.version; changed = true; }
    }
    if (changed){
      const box = $('appList');
      const top = box ? box.scrollTop : 0;
      renderApps();
      if (box && top > 0) box.scrollTop = top;
      if (S.tab === 'procs') renderProcs();
    }
  } finally {
    clearTimeout(timer);
    if (reqId === appsReqSeq){
      appsLoading = false;
      if (appsAbort === ctl) appsAbort = null;
    }
  }
}
function filteredApps(){
  const q = ($('appSearch').value || '').trim().toLowerCase();
  const f = S.appFilter || 'all';
  return S.apps.filter((a)=>{
    if (f === 'user' && a.system) return false;
    if (f === 'system' && !a.system) return false;
    if (f === 'frozen' && !a.frozen) return false;
    if (q && !(a.pkg.toLowerCase().includes(q) || String(a.label || '').toLowerCase().includes(q) || (a.path || '').toLowerCase().includes(q) || (a.activity || '').toLowerCase().includes(q))) return false;
    return true;
  });
}
function renderApps(){
  const list = filteredApps();
  const total = S.apps.length;
  const user = S.apps.filter((a)=>!a.system).length;
  const sys = total - user;
  const frozen = S.apps.filter((a)=>a.frozen).length;
  setAppFilterCounts({ total, user, sys, frozen });
  if (!list.length){
    $('appList').innerHTML = '<div class="adb-empty">没有匹配的应用</div>';
    syncAppCaps();
    return;
  }
  const trashIcon = '<svg viewBox="0 0 16 16" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3.4 4.8h9.2"/><path d="M6.5 4.8V3.3h3v1.5"/><path d="M5 4.8l.6 8h4.8l.6-8"/></svg>';
  $('appList').innerHTML = list.map((a)=>{
    const appName = String(a.label || '').trim() || a.pkg;
    const ver = String(a.version || '').trim();
    const size = Number(a.size) || 0;
    const tip = appName + '\n' + a.pkg + (ver ? '\n版本 ' + ver : '') + (a.path ? '\n' + a.path : '');
    const sel = a.pkg === S.appSel ? ' sel' : '';
    const chips = [];
    if (ver) chips.push('<span class="app-chip ver">v' + esc(ver) + '</span>');
    if (size > 0) chips.push('<span class="app-chip size">' + fmtBytes(size) + '</span>');
    chips.push('<span class="app-chip ' + (a.system ? 'sys' : 'owner') + '">' + (a.system ? '系统' : '用户') + '</span>');
    if (a.frozen) chips.push('<span class="app-chip frozen">已冻结</span>');
    return '<article class="app-card' + sel + '" data-pkg="' + esc(a.pkg) + '" title="' + esc(tip) + '">' +
      iconHtml(a.pkg, a.path, appName, 'app-card-ico') +
      '<div class="app-card-main">' +
        '<div class="app-card-title">' + esc(appName) + '</div>' +
        '<div class="app-card-pkg">' + esc(a.pkg) + '</div>' +
        '<div class="app-card-chips">' + chips.join('') + '</div>' +
      '</div>' +
      '<button class="app-card-del" type="button" title="卸载" aria-label="卸载 ' + esc(appName) + '" data-pkg="' + esc(a.pkg) + '">' + trashIcon + '</button>' +
    '</article>';
  }).join('');
  observeIcons($('appList'));
  syncAppCaps();
}
function setAppFilterCounts(c){
  const map = c ? { all: c.total, user: c.user, system: c.sys, frozen: c.frozen } : { all: '—', user: '—', system: '—', frozen: '—' };
  document.querySelectorAll('#appFilter .app-filter-btn').forEach((b)=>{
    const el = b.querySelector('.app-filter-count');
    if (el) el.textContent = String(map[b.dataset.filter] ?? '—');
  });
}
$('appSearch').addEventListener('input', renderApps);
$('procSearch').addEventListener('input', renderProcs);
function bindSearchClear(inputId, btnId){
  const inp = $(inputId), btn = $(btnId);
  if (!inp || !btn) return;
  const sync = ()=>{ btn.hidden = !inp.value; };
  inp.addEventListener('input', sync);
  btn.addEventListener('mousedown', (e)=>e.preventDefault());
  btn.addEventListener('click', ()=>{
    inp.value = '';
    sync();
    inp.dispatchEvent(new Event('input', { bubbles: true }));
    inp.focus();
  });
  sync();
}
bindSearchClear('appSearch', 'appSearchClear');
bindSearchClear('procSearch', 'procSearchClear');
$('appFilter').addEventListener('click', (e)=>{
  const btn = e.target.closest('.app-filter-btn[data-filter]');
  if (!btn) return;
  S.appFilter = btn.dataset.filter || 'all';
  document.querySelectorAll('#appFilter .app-filter-btn').forEach((b)=>{
    const on = b === btn;
    b.classList.toggle('active', on);
    b.setAttribute('aria-selected', on ? 'true' : 'false');
  });
  renderApps();
});
$('appRefresh').addEventListener('click', ()=>{ S.apps = []; loadApps(true); });
$('appList').addEventListener('click', async (e)=>{
  const del = e.target.closest('.app-card-del');
  if (del){
    e.stopPropagation();
    const pkg = del.dataset.pkg;
    if (!pkg) return;
    if (!(await confirmDlg('卸载应用', '确定卸载「' + pkg + '」？', '卸载', true))) return;
    const app = (S.apps || []).find((x)=>x.pkg === pkg);
    const xid = adbXferBegin('uninstall', (app && (app.label || app.name)) || pkg, pkg, 0);
    const r = await api('app', { op: 'uninstall', serial: SERIAL, pkg });
    adbXferFinish(xid, !!r.ok, { msg: r.error || r.msg || '' });
    if (r.ok){
      toast('已卸载', 'ok');
      if (S.appDetailPkg === pkg) closeAppDetail();
      if (S.appSel === pkg) S.appSel = '';
      S.apps = [];
      loadApps();
    } else toast(r.error || '卸载失败', 'err');
    return;
  }
  const card = e.target.closest('.app-card[data-pkg]');
  if (!card) return;
  const pkg = card.dataset.pkg;
  S.appSel = pkg;
  document.querySelectorAll('#appList .app-card').forEach((c)=>c.classList.toggle('sel', c.dataset.pkg === pkg));
  showAppDetail(pkg);
});
function closeAppDetail(){
  const mask = $('appDetailMask');
  if (mask) mask.hidden = true;
  S.appDetailPkg = '';
}
if ($('appDetailClose')) $('appDetailClose').addEventListener('click', closeAppDetail);
if ($('appDetailMask')) $('appDetailMask').addEventListener('mousedown', (e)=>{ if (e.target === $('appDetailMask')) closeAppDetail(); });
if ($('appDetail')) $('appDetail').addEventListener('dblclick', async (e)=>{
  const sp = e.target.closest('.copyable');
  if (!sp) return;
  const val = sp.dataset.copy || '';
  if (!val) return;
  if (await copyTextSafe(val)) toast('已复制' + (sp.dataset.copyLabel || ''), 'ok');
  else toast('复制失败', 'err');
});
document.addEventListener('keydown', (e)=>{
  if (e.key === 'Escape' && $('appDetailMask') && !$('appDetailMask').hidden){
    closeAppDetail();
    e.stopPropagation();
  }
}, true);
const PERM_CN = {
  'android.permission.INTERNET': '访问网络',
  'android.permission.ACCESS_NETWORK_STATE': '查看网络状态',
  'android.permission.CHANGE_NETWORK_STATE': '更改网络连接状态',
  'android.permission.ACCESS_WIFI_STATE': '查看 Wi-Fi 状态',
  'android.permission.CHANGE_WIFI_STATE': '更改 Wi-Fi 状态',
  'android.permission.CHANGE_WIFI_MULTICAST_STATE': '更改 Wi-Fi 组播状态',
  'android.permission.READ_EXTERNAL_STORAGE': '读取外部存储',
  'android.permission.WRITE_EXTERNAL_STORAGE': '写入外部存储',
  'android.permission.MANAGE_EXTERNAL_STORAGE': '管理所有文件',
  'android.permission.READ_MEDIA_IMAGES': '读取图片',
  'android.permission.READ_MEDIA_VIDEO': '读取视频',
  'android.permission.READ_MEDIA_AUDIO': '读取音频',
  'android.permission.ACCESS_MEDIA_LOCATION': '读取照片位置信息',
  'android.permission.CAMERA': '使用相机',
  'android.permission.RECORD_AUDIO': '录制音频',
  'android.permission.MODIFY_AUDIO_SETTINGS': '修改音频设置',
  'android.permission.CAPTURE_AUDIO_OUTPUT': '捕获音频输出',
  'android.permission.CAPTURE_VIDEO_OUTPUT': '捕获视频输出',
  'android.permission.READ_FRAME_BUFFER': '读取屏幕画面',
  'android.permission.VIBRATE': '振动',
  'android.permission.FLASHLIGHT': '闪光灯',
  'android.permission.TRANSMIT_IR': '红外发射',
  'android.permission.WAKE_LOCK': '防止休眠',
  'android.permission.RECEIVE_BOOT_COMPLETED': '开机自启',
  'android.permission.RECEIVE_USER_PRESENT': '接收用户解锁广播',
  'android.permission.FOREGROUND_SERVICE': '前台服务',
  'android.permission.SYSTEM_ALERT_WINDOW': '悬浮窗',
  'android.permission.REQUEST_INSTALL_PACKAGES': '安装应用',
  'android.permission.REQUEST_DELETE_PACKAGES': '卸载应用',
  'android.permission.QUERY_ALL_PACKAGES': '查询所有应用',
  'android.permission.PACKAGE_USAGE_STATS': '使用情况访问',
  'android.permission.GET_TASKS': '获取任务列表',
  'android.permission.REORDER_TASKS': '调整任务顺序',
  'android.permission.KILL_BACKGROUND_PROCESSES': '结束后台进程',
  'android.permission.READ_PHONE_STATE': '读取电话状态',
  'android.permission.READ_PHONE_NUMBERS': '读取本机号码',
  'android.permission.CALL_PHONE': '拨打电话',
  'android.permission.ANSWER_PHONE_CALLS': '接听电话',
  'android.permission.MODIFY_PHONE_STATE': '修改电话状态',
  'android.permission.PROCESS_OUTGOING_CALLS': '处理拨出电话',
  'android.permission.READ_CALL_LOG': '读取通话记录',
  'android.permission.WRITE_CALL_LOG': '写入通话记录',
  'android.permission.READ_CONTACTS': '读取联系人',
  'android.permission.WRITE_CONTACTS': '修改联系人',
  'android.permission.GET_ACCOUNTS': '获取账户',
  'android.permission.AUTHENTICATE_ACCOUNTS': '账户认证',
  'android.permission.MANAGE_ACCOUNTS': '管理账户',
  'android.permission.USE_CREDENTIALS': '使用账户凭据',
  'android.permission.READ_SYNC_SETTINGS': '读取同步设置',
  'android.permission.WRITE_SYNC_SETTINGS': '修改同步设置',
  'android.permission.READ_SMS': '读取短信',
  'android.permission.SEND_SMS': '发送短信',
  'android.permission.RECEIVE_SMS': '接收短信',
  'android.permission.RECEIVE_MMS': '接收彩信',
  'android.permission.ACCESS_FINE_LOCATION': '精确位置',
  'android.permission.ACCESS_COARSE_LOCATION': '大致位置',
  'android.permission.ACCESS_BACKGROUND_LOCATION': '后台位置',
  'android.permission.ACCESS_MOCK_LOCATION': '模拟位置',
  'android.permission.ACCESS_LOCATION_EXTRA_COMMANDS': '位置附加命令',
  'android.permission.READ_CALENDAR': '读取日历',
  'android.permission.WRITE_CALENDAR': '修改日历',
  'android.permission.BODY_SENSORS': '身体传感器',
  'android.permission.ACTIVITY_RECOGNITION': '活动识别',
  'android.permission.USE_FINGERPRINT': '指纹识别',
  'android.permission.USE_BIOMETRIC': '生物识别',
  'android.permission.BLUETOOTH': '蓝牙',
  'android.permission.BLUETOOTH_ADMIN': '管理蓝牙',
  'android.permission.NFC': 'NFC',
  'android.permission.POST_NOTIFICATIONS': '发送通知',
  'android.permission.SCHEDULE_EXACT_ALARM': '精确闹钟',
  'android.permission.USE_EXACT_ALARM': '精确闹钟',
  'android.permission.SET_ALARM': '设置闹钟',
  'android.permission.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS': '忽略电池优化',
  'android.permission.WRITE_SETTINGS': '修改系统设置',
  'android.permission.WRITE_SECURE_SETTINGS': '修改安全设置',
  'android.permission.DUMP': '转储系统信息',
  'android.permission.READ_LOGS': '读取系统日志',
  'android.permission.INSTALL_SHORTCUT': '创建快捷方式',
  'android.permission.UNINSTALL_SHORTCUT': '删除快捷方式',
  'android.permission.EXPAND_STATUS_BAR': '展开状态栏',
  'android.permission.DISABLE_KEYGUARD': '禁用锁屏',
  'android.permission.SET_WALLPAPER': '设置壁纸',
  'android.permission.SET_WALLPAPER_HINTS': '设置壁纸尺寸',
  'android.permission.BROADCAST_STICKY': '发送粘性广播',
  'android.permission.CHANGE_CONFIGURATION': '更改系统配置',
  'android.permission.WRITE_APN_SETTINGS': '修改 APN 设置',
  'android.permission.ACCESS_NOTIFICATION_POLICY': '访问勿扰模式',
  'android.permission.BIND_NOTIFICATION_LISTENER_SERVICE': '通知使用权',
  'android.permission.BIND_ACCESSIBILITY_SERVICE': '无障碍服务',
  'android.permission.BIND_DEVICE_ADMIN': '设备管理',
  'android.permission.BIND_DREAM_SERVICE': '屏保服务',
  'android.permission.BIND_VPN_SERVICE': 'VPN 服务',
  'android.permission.BIND_INPUT_METHOD': '输入法服务',
  'android.permission.BIND_WALLPAPER': '壁纸服务',
  'android.permission.BIND_JOB_SERVICE': '后台任务服务',
  'android.permission.BIND_QUICK_SETTINGS_TILE': '快捷设置磁贴',
  'android.permission.BIND_CARRIER_SERVICES': '运营商服务',
  'android.permission.BIND_TELECOM_CONNECTION_SERVICE': '通话连接服务',
  'android.permission.STATUS_BAR': '状态栏控制',
  'android.permission.INJECT_EVENTS': '注入输入事件',
  'android.permission.SET_ANIMATION_SCALE': '修改动画速度',
};
function permCn(name){
  const k = String(name || '').trim();
  if (!k) return '';
  if (PERM_CN[k]) return PERM_CN[k];
  const short = k.replace(/^android\.permission\./, '');
  return PERM_CN['android.permission.' + short] || '';
}
const adpState = { pkg:'', info:null, app:null, perms:null, comps:null, procs:null, tab:'info' };

async function showAppDetail(pkg, fallback){
  const a = S.apps.find((x)=>x.pkg === pkg) || fallback;
  if (!a) return;
  S.appDetailPkg = pkg;
  $('appDetailMask').hidden = false;
  $('appDetailTitle').textContent = (String(a.label || '').trim() || pkg);
  $('appDetail').innerHTML = '<div class="adb-sub"><span class="adb-loading"></span> 正在读取应用详情…</div>';
  const d = await api('appinfo', { serial: SERIAL, pkg });
  if (S.appDetailPkg !== pkg || $('appDetailMask').hidden) return;
  const info = d.ok ? d : {};
  const appName = String(info.label || a.label || '').trim() || pkg;
  const headVer = String(info.version_name || '').trim();
  const headText = appName + (headVer ? '  ' + headVer : '');
  if (headText !== $('appDetailTitle').textContent) $('appDetailTitle').textContent = headText;
  const act = info.activity || a.activity || '';
  const installPath = a.path || info.code_path || '';
  const frozen = a.frozen;
  Object.assign(adpState, { pkg, info, app:a, perms:null, comps:null, procs:null, tab:'info', compFilter:'all' });

  const copySpan = (val, label)=>{
    const v = String(val == null ? '' : val);
    if (!v || v === '—') return '<span class="v">—</span>';
    return '<span class="v copyable" data-copy="' + esc(v) + '" data-copy-label="' + esc(label) + '" title="双击复制">' + esc(v) + '</span>';
  };
  const actions = [
    ['open', '打开', 'act-open'],
    ['force-stop', '强行停止', 'act-stop'],
    ['clear', '清除数据', 'act-clear'],
    [frozen ? 'unfreeze' : 'freeze', frozen ? '解冻' : '冻结', 'act-freeze'],
    ['uninstall', '卸载', 'act-uninstall'],
    ['export', '导出 APK', 'act-export'],
  ];
  const actIcon = (k)=>{
    const ic = {
      open: '<path d="M5.2 3.4l7.2 4.6-7.2 4.6z"/>',
      'force-stop': '<rect x="3.8" y="3.8" width="8.4" height="8.4" rx="1.3"/>',
      clear: '<path d="M2.6 12.8h10.8"/><path d="M5.4 10.6l5.2-5.2a1.6 1.6 0 0 1 2.2 2.2l-5.2 5.2H5.4z"/>',
      freeze: '<path d="M8 2.4v11.2"/><path d="M3 5.2l10 5.6"/><path d="M13 5.2L3 10.8"/>',
      unfreeze: '<path d="M8 2.4v11.2"/><path d="M3 5.2l10 5.6"/><path d="M13 5.2L3 10.8"/>',
      uninstall: '<path d="M3.4 4.8h9.2"/><path d="M6.5 4.8V3.3h3v1.5"/><path d="M5 4.8l.6 8h4.8l.6-8"/>',
      export: '<path d="M8 2.6v6.6"/><path d="M5.3 6.7L8 9.4l2.7-2.7"/><path d="M3.4 12.4h9.2"/>',
    };
    return '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">' + (ic[k] || ic.open) + '</svg>';
  };
  const infoGrid = '<div class="adb-app-detail-grid">' +
    '<span class="k">应用名称</span>' + copySpan(appName, '应用名称') +
    '<span class="k">应用包名</span>' + copySpan(pkg, '应用包名') +
    '<span class="k">安装地址</span>' + copySpan(installPath, '安装地址') +
    '<span class="k">主 Activity</span>' + copySpan(act, '主 Activity') +
    '<span class="k">版本</span><span class="v">' + esc((info.version_name || '—') + (info.version_code ? '（' + info.version_code + '）' : '')) + '</span>' +
    '<span class="k">首次安装</span><span class="v">' + esc(info.first_install || '—') + '</span>' +
    '<span class="k">类型 / 状态</span><span class="v">' + (a.system ? '系统应用' : '第三方应用') + (frozen ? ' · 已冻结' : ' · 未冻结') + '</span>' +
  '</div>';

  const infoHtml = ()=>{
    const procs = adpState.procs;
    let procHtml = '';
    if (procs === null){
      procHtml = '<div class="adb-sub"><span class="adb-loading"></span> 正在读取进程…</div>';
    } else if (!procs.length){
      procHtml = '<div class="adp-empty">当前没有运行中的进程</div>';
    } else {
      procHtml = '<div class="adp-list">' + procs.map((p)=>
        '<div class="adp-row"><span class="adp-strong" title="' + esc(p.name) + '">' + esc(p.name) + '</span>' +
        '<span class="mono adp-dim">PID ' + p.pid + '</span>' +
        '<span class="mono adp-dim">' + fmtBytes((p.rss || 0) * 1024) + '</span></div>').join('') + '</div>';
    }
    return infoGrid +
      '<div class="adp-sec-title">进程' + (procs && procs.length ? '<span class="adp-count">' + procs.length + '</span>' : '') + '</div>' + procHtml;
  };
  const permsHtml = ()=>{
    const p = adpState.perms || {};
    const g = p.granted || [], dn = p.denied || [];
    const req = (p.requested || []).filter((x)=>g.indexOf(x) < 0 && dn.indexOf(x) < 0);
    const revocable = new Set(Array.isArray(p.revocable) ? p.revocable : []);
    const sec = (title, list, tone, showRevoke)=>{
      if (!list.length) return '';
      return '<div class="adp-sec-title">' + title + '<span class="adp-count">' + list.length + '</span></div>' +
        '<div class="adp-list">' + list.map((x)=>
          '<div class="adp-row"><span class="adp-perm-name" title="' + esc(x) + '">' +
            (permCn(x) ? '<span class="perm-cn">' + esc(permCn(x)) + '</span><span class="perm-en mono">' + esc(x) + '</span>' : '<span class="perm-en mono">' + esc(x) + '</span>') +
          '</span>' +
          (showRevoke && revocable.has(x) ? '<button class="adb-tag green adp-perm-revoke" data-permrevoke="' + esc(x) + '" type="button" title="撤销该权限">撤销</button>' : '') +
          (tone ? '<span class="adb-tag ' + tone.cls + '">' + tone.text + '</span>' : '') + '</div>').join('') + '</div>';
    };
    const html = sec('已授予', g, { cls:'green', text:'已授予' }, true) +
      sec('未授予', dn, { cls:'amber', text:'未授予' }) +
      sec('申请但未授予', req, { cls:'', text:'未授予' });
    return html || '<div class="adp-empty">未读取到权限信息</div>';
  };
  const compsHtml = ()=>{
    const c = adpState.comps || {};
    const groups = [
      ['Activity', c.activities || []],
      ['Service', c.services || []],
      ['Receiver', c.receivers || []],
      ['Provider', c.providers || []],
    ];
    const total = groups.reduce((n, g)=>n + g[1].length, 0);
    if (!total) return '<div class="adp-empty">未读取到组件信息</div>';
    const filter = adpState.compFilter || 'all';
    const chips = '<div class="adp-chips">' +
      [['all', '全部', total]].concat(groups.map((g)=>[g[0], g[0], g[1].length]).filter((x)=>x[2] > 0)).map((x)=>
        '<button class="adp-chip' + (filter === x[0] ? ' active' : '') + '" data-compfilter="' + x[0] + '" type="button">' +
        x[1] + '<span class="adp-count">' + x[2] + '</span></button>').join('') + '</div>';
    const html = groups.filter((g)=>g[1].length && (filter === 'all' || filter === g[0])).map((g)=>
      '<div class="adp-sec-title">' + g[0] + '<span class="adp-count">' + g[1].length + '</span></div>' +
      '<div class="adp-list">' + g[1].map((x)=>
        '<div class="adp-row"><span class="adp-comp-name copyable" data-copy="' + esc(x) + '" data-copy-label="' + g[0] + '" title="双击复制">' + esc(x) + '</span></div>').join('') + '</div>'
    ).join('');
    return chips + html;
  };

  const onAct = async (actName)=>{
    if (actName === 'copy'){
      if (await copyTextSafe(pkg)) toast('已复制包名', 'ok'); else toast('复制失败', 'err');
      return;
    }
    if (actName === 'uninstall'){
      if (!(await confirmDlg('卸载应用', '确定卸载「' + pkg + '」？', '卸载', true))) return;
      const xid = adbXferBegin('uninstall', appName || pkg, pkg, 0);
      const r = await api('app', { op: 'uninstall', serial: SERIAL, pkg });
      adbXferFinish(xid, !!r.ok, { msg: r.error || r.msg || '' });
      if (r.ok){ toast('已卸载', 'ok'); closeAppDetail(); S.apps = []; loadApps(); } else toast(r.error || '卸载失败', 'err');
      return;
    }
    if (actName === 'clear'){
      if (!(await confirmDlg('清除数据', '确定清除「' + pkg + '」的全部应用数据？', '清除数据', true))) return;
      const r = await api('app', { op: 'clear', serial: SERIAL, pkg });
      if (r.ok){ toast('数据已清除', 'ok'); } else toast(r.error || '清除失败', 'err');
      return;
    }
    if (actName === 'export'){
      const pf = await fetch('/pickfolder').then((x)=>x.json()).catch(()=>({ok:0}));
      if (!pf.ok || !pf.path) return;
      toast('正在导出 APK…');
      const ver = String(info.version_name || a.version || '').trim();
      const outName = (appName || pkg) + (ver ? ' ' + ver : '') + '.apk';
      const xid = adbXferBegin('export', outName, pf.path, 0);
      const r = await api('app', { op: 'export', serial: SERIAL, pkg, apk: a.path, dir: pf.path, name: appName, version: ver });
      adbXferFinish(xid, !!r.ok, { msg: r.error || r.msg || '', dir: pf.path, size: r.size || 0 });
      if (r.ok){ toast('已导出到 ' + (r.path || pf.path), 'ok'); fetch('/openfolder?path=' + encodeURIComponent(pf.path)).catch(()=>{}); } else toast(r.error || r.msg || '导出失败', 'err');
      return;
    }
    if (actName === 'freeze' || actName === 'unfreeze'){
      if (actName === 'freeze' && !(await confirmDlg('冻结应用', '确定冻结「' + pkg + '」？冻结后应用将被禁用，可通过「解冻」恢复。', '冻结'))) return;
      const r = await api('app', { op: actName, serial: SERIAL, pkg });
      if (r.ok){ toast(actName === 'freeze' ? '已冻结' : '已解冻', 'ok'); closeAppDetail(); S.apps = []; loadApps(); } else toast(r.error || '操作失败', 'err');
      return;
    }
    const r = await api('app', { op: actName, serial: SERIAL, pkg, activity: act });
    if (r.ok){ toast(actName === 'open' ? '已启动 ' + pkg : '操作完成', 'ok'); }
    else toast(r.error || r.msg || '操作失败', 'err');
  };
  const renderActions = ()=>{
    const foot = $('appDetailFoot');
    if (!foot) return;
    foot.innerHTML = actions.map((x)=>
      '<button class="adp-act ' + x[2] + '" data-appact="' + x[0] + '" type="button">' +
      actIcon(x[0]) + '<span>' + esc(x[1]) + '</span></button>').join('');
    foot.hidden = false;
    foot.querySelectorAll('[data-appact]').forEach((b)=>b.addEventListener('click', ()=>onAct(b.dataset.appact)));
  };

  $('appDetail').innerHTML =
    '<div class="adp-tabs">' +
      '<button class="adp-tab active" data-adp="info" type="button">基本信息</button>' +
      '<button class="adp-tab" data-adp="perm" type="button">权限</button>' +
      '<button class="adp-tab" data-adp="comp" type="button">组件</button>' +
    '</div><div class="adp-body" id="adpBody"></div>';
  renderActions();

  const body = $('adpBody');
  const bindPermActs = ()=>{
    body.querySelectorAll('[data-permrevoke]').forEach((b)=>{
      b.addEventListener('click', async ()=>{
        const perm = b.dataset.permrevoke;
        const label = permCn(perm) || perm;
        if (!(await confirmDlg('撤销权限', '确定撤销「' + label + '」？\n\n撤销后应用将失去该权限。', '撤销', true))) return;
        b.disabled = true;
        const r = await api('appperm', { op:'revoke', serial: SERIAL, pkg, perm });
        b.disabled = false;
        if (r && r.ok){ toast('已撤销：' + label, 'ok'); adpState.perms = null; render(); }
        else toast((r && (r.error || r.msg)) || '撤销失败', 'err');
      });
    });
  };
  const bindCompChips = ()=>{
    body.querySelectorAll('[data-compfilter]').forEach((b)=>{
      b.addEventListener('click', ()=>{ adpState.compFilter = b.dataset.compfilter; body.innerHTML = compsHtml(); bindCompChips(); });
    });
  };
  const render = async ()=>{
    const tab = adpState.tab;
    $('appDetail').querySelectorAll('.adp-tab').forEach((b)=>b.classList.toggle('active', b.dataset.adp === tab));
    if (tab === 'info'){
      body.innerHTML = infoHtml();
      if (adpState.procs === null){
        const r = await api('processes', { serial: SERIAL });
        const all = (r && r.ok) ? (r.procs || r.list || []) : [];
        adpState.procs = all.filter((p)=>String(p.name || '') === pkg || String(p.name || '').startsWith(pkg + ':'));
        if (adpState.tab === 'info'){ body.innerHTML = infoHtml(); }
      }
      return;
    }
    if (tab === 'perm'){
      if (adpState.perms === null){
        body.innerHTML = '<div class="adb-sub"><span class="adb-loading"></span> 正在读取权限…</div>';
        const r = await api('appperms', { serial: SERIAL, pkg });
        adpState.perms = (r && r.ok) ? r : { granted:[], denied:[], requested:[] };
      }
      if (adpState.tab === 'perm') { body.innerHTML = permsHtml(); bindPermActs(); }
      return;
    }
    if (tab === 'comp'){
      if (adpState.comps === null){
        body.innerHTML = '<div class="adb-sub"><span class="adb-loading"></span> 正在读取组件…</div>';
        const r = await api('appcomps', { serial: SERIAL, pkg });
        adpState.comps = (r && r.ok) ? r : { activities:[], services:[], receivers:[], providers:[] };
      }
      if (adpState.tab === 'comp'){ body.innerHTML = compsHtml(); bindCompChips(); }
    }
  };

  $('appDetail').querySelectorAll('.adp-tab').forEach((b)=>{
    b.addEventListener('click', ()=>{ adpState.tab = b.dataset.adp; render(); });
  });
  render();
}
async function cancelApkInstall(){
  if (!S.appInstalling || S.appInstallCancelReq) return;
  S.appInstallCancelReq = true;
  const btn = $('appInstall');
  if (btn){
    btn.textContent = '正在取消…';
    btn.disabled = true;
  }
  const r = await api('app', { op: 'install_cancel', serial: SERIAL });
  if (!S.appInstalling) return;
  if (!r || !r.ok){
    S.appInstallCancelReq = false;
    if (btn){
      btn.disabled = false;
      btn.textContent = '取消安装';
      btn.title = '点击取消当前安装任务';
    }
    toast('取消失败：' + ((r && (r.error || r.msg)) || '请重试'), 'err');
  } else {
    toast('正在取消安装…');
  }
}
async function installApkPaths(paths){
  if (!paths || !paths.length || S.appInstalling) return;
  S.appInstalling = true;
  S.appInstallCancelReq = false;
  const btn = $('appInstall');
  const oldText = btn ? btn.textContent : '安装 APK';
  const oldTitle = btn ? btn.title : '';
  if (btn){
    btn.disabled = false;
    btn.classList.add('danger');
    btn.title = '点击取消当前安装任务';
  }
  let ok = 0, fail = 0, canceled = false;
  const fails = [];
  try {
    for (let i = 0; i < paths.length; i++){
      if (S.appInstallCancelReq){ canceled = true; break; }
      const p = paths[i];
      const name = p.split(/[\\/]/).pop() || p;
      if (btn) btn.textContent = paths.length > 1 ? ('取消安装 ' + (i + 1) + '/' + paths.length) : '取消安装';
      toast('正在安装' + (paths.length > 1 ? ' (' + (i + 1) + '/' + paths.length + ')' : '') + ' · ' + name + ' …');
      const xid = adbXferBegin('install', name, p, 0);
      let r;
      try {
        r = await api('app', { op: 'install', serial: SERIAL, path: p });
      } catch(e) {
        r = { ok: false, error: String(e) };
      }
      if (r && r.ok){
        adbXferFinish(xid, true, { msg: r.msg || '' });
        ok++;
      } else if (S.appInstallCancelReq || /已取消安装/.test((r && (r.error || r.msg)) || '')){
        adbXferFinish(xid, false, { msg: '已取消安装', canceled: true });
        canceled = true;
        break;
      } else {
        const emsg = (r && (r.error || r.msg)) || '安装失败';
        adbXferFinish(xid, false, { msg: emsg });
        fail++;
        fails.push(name + '：' + emsg);
      }
      if (S.appInstallCancelReq){ canceled = true; break; }
    }
  } catch(e) {
    fail++;
    fails.push('安装异常：' + String(e));
  } finally {
    S.appInstalling = false;
    S.appInstallCancelReq = false;
    if (btn){
      btn.disabled = false;
      btn.textContent = oldText;
      btn.title = oldTitle;
      btn.classList.remove('danger');
    }
  }
  if (canceled){
    toast(ok > 0 ? ('安装已取消（已完成 ' + ok + ' 个）') : '已取消安装', 'err');
  } else if (!fail){
    toast(paths.length > 1 ? ('全部安装成功（' + ok + ' 个）') : '安装成功', 'ok');
  } else {
    toast('安装完成：成功 ' + ok + ' 个，失败 ' + fail + ' 个', 'err');
    if (fails.length){
      openDlg({ title: '安装结果', text: '成功 ' + ok + ' 个，失败 ' + fail + ' 个：\n\n' + fails.join('\n'), okText: '知道了' });
    }
  }
  S.apps = [];
  loadApps();
}
async function installApkFilesFlow(){
  const pf = await fetch('/pickfiles').then((x)=>x.json()).catch(()=>({ok:0}));
  const paths = (pf && Array.isArray(pf.paths)) ? pf.paths.filter(Boolean) : (pf && pf.path ? [pf.path] : []);
  if (!paths.length) return;
  if (paths.length > 1){
    const yes = await confirmDlg('批量安装', '已选择 ' + paths.length + ' 个 APK，将依次安装到设备。\n\n继续安装？', '开始安装');
    if (!yes) return;
  }
  await installApkPaths(paths);
}
async function installApkFolderFlow(){
  const pf = await fetch('/pickapkfolder').then((x)=>x.json()).catch(()=>({ok:0}));
  if (!pf || !pf.ok) return;
  const paths = (Array.isArray(pf.files) ? pf.files : []).filter(Boolean);
  if (!paths.length){
    toast('所选文件夹内未找到 APK 文件', 'err');
    return;
  }
  toast('发现 ' + paths.length + ' 个 APK，开始自动安装…');
  await installApkPaths(paths);
}
$('appInstall').addEventListener('click', (e)=>{
  if (S.appInstalling){ cancelApkInstall(); return; }
  const btn = e.currentTarget;
  const r = btn.getBoundingClientRect();
  showCtxMenu(r.right - 210, r.bottom + 4, [
    { label:'选择 APK 文件（可多选）', onClick:()=>{ installApkFilesFlow(); } },
    { label:'选择 APK 文件夹（自动安装全部）', onClick:()=>{ installApkFolderFlow(); } }
  ]);
});

async function loadProcs(){
  const r = await api('processes', { serial: SERIAL });
  if (!r.ok){
    $('procBody').innerHTML = '<tr class="proc-empty-row"><td colspan="6"><div class="adb-empty">' + esc(r.error || '读取失败') + '</div></td></tr>';
    $('procCount').textContent = '';
    return;
  }
  S.procs = (r.procs || []).slice();
  sortProcs();
  renderProcs();
  startProcTimer();
}
function sortProcs(){
  S.procs.sort((a, b)=>{
    const d = (Number(b.rss) || 0) - (Number(a.rss) || 0);
    return S.procSortDesc ? d : -d;
  });
  const ind = $('procSortMemInd');
  if (ind) ind.textContent = S.procSortDesc ? '▼' : '▲';
  const btn = $('procSortMem');
  if (btn) btn.title = S.procSortDesc ? '当前按内存占用从高到低，点击切换为从低到高' : '当前按内存占用从低到高，点击切换为从高到低';
}
function appPathMap(){
  const m = new Map();
  (S.apps || []).forEach((a)=>{ if (a.pkg) m.set(a.pkg, a.path || ''); });
  return m;
}
function procIconInfo(name, map){
  const raw = String(name || '');
  const base = raw.split(':')[0];
  if (map.has(raw)) return { pkg: raw, path: map.get(raw) || '' };
  if (map.has(base)) return { pkg: base, path: map.get(base) || '' };
  const pkgLike = /^[A-Za-z][A-Za-z0-9_]*(\.[A-Za-z0-9_]+)+$/.test(base) ? base : '';
  return { pkg: pkgLike, path: '' };
}
function procRowEl(p, im){
  const ii = procIconInfo(p.name, im);
  const lab = String(p.label || '').trim();
  const disp = lab || p.name;
  const tip = (lab && lab !== p.name) ? (lab + ' · ' + p.name) : p.name;
  const tr = document.createElement('tr');
  tr.className = 'proc-row';
  tr.dataset.pid = p.pid;
  tr.dataset.name = p.name;
  tr.dataset.label = lab;
  tr.dataset.user = p.user || '';
  tr.innerHTML = '<td class="name"><div class="app-name-cell">' + iconHtml(ii.pkg, ii.path, tip, 'sm') +
    '<span class="app-name-text proc-name-label" title="' + esc(tip) + '">' + esc(disp) + '</span></div></td>' +
    '<td class="mono"><div class="adb-ell proc-pkg" title="' + esc(p.name) + '">' + esc(p.name) + '</div></td>' +
    '<td class="mono proc-pid">' + p.pid + '</td>' +
    '<td class="mono proc-user">' + esc(p.user || '') + '</td>' +
    '<td class="mono proc-mem">' + esc(fmtBytes(p.rss * 1024)) + '</td>' +
    '<td class="proc-act"><button class="adb-btn small danger proc-kill" data-kill="' + p.pid + '" data-pname="' + esc(p.name) + '" type="button">结束</button></td>';
  observeIcons(tr);
  return tr;
}
function updateProcRow(tr, p){
  const lab = String(p.label || '').trim();
  const disp = lab || p.name;
  const tip = (lab && lab !== p.name) ? (lab + ' · ' + p.name) : p.name;
  const user = p.user || '';
  if (tr.dataset.name !== p.name || tr.dataset.label !== lab || tr.dataset.user !== user){
    tr.dataset.name = p.name; tr.dataset.label = lab; tr.dataset.user = user;
  }
  const setTxt = (sel, txt)=>{
    const el = tr.querySelector(sel);
    if (el && el.textContent !== txt) el.textContent = txt;
  };
  const setTitle = (sel, txt, attr)=>{
    const el = tr.querySelector(sel);
    if (el && el.title !== txt) el.title = txt;
    if (el && attr && el.getAttribute(attr) !== txt) el.setAttribute(attr, txt);
  };
  setTxt('.proc-name-label', disp);
  setTitle('.proc-name-label', tip, null);
  setTxt('.proc-pkg', p.name);
  setTitle('.proc-pkg', p.name, 'title');
  setTxt('.proc-pid', String(p.pid));
  setTxt('.proc-user', user);
  setTxt('.proc-mem', fmtBytes(p.rss * 1024));
  const btn = tr.querySelector('[data-kill]');
  if (btn && String(btn.dataset.kill) !== String(p.pid)){
    btn.dataset.kill = p.pid;
    btn.dataset.pname = p.name;
  }
}
function renderProcs(){
  const tbody = $('procBody');
  if (!tbody) return;
  const q = ($('procSearch').value || '').trim().toLowerCase();
  const list = S.procs.filter((p)=>{
    if (!q) return true;
    return p.name.toLowerCase().includes(q) || String(p.label || '').toLowerCase().includes(q) || String(p.pid).includes(q) || (p.user || '').toLowerCase().includes(q);
  });
  $('procCount').textContent = '共 ' + S.procs.length + ' 个进程' + (q ? '，匹配 ' + list.length + ' 个' : '') + ' · 更新于 ' + nowClock();
  const desired = list.slice(0, 500);
  if (!desired.length){
    if (tbody.children.length !== 1 || !tbody.querySelector('.proc-empty-row')){
      tbody.innerHTML = '<tr class="proc-empty-row"><td colspan="6"><div class="adb-empty">' + (q ? '没有匹配的进程' : '暂无进程') + '</div></td></tr>';
    }
    syncProcCaps();
    return;
  }
  const emptyRow = tbody.querySelector('.proc-empty-row');
  if (emptyRow) emptyRow.remove();
  const im = appPathMap();
  const exist = new Map();
  Array.from(tbody.children).forEach((tr)=>{
    const pid = tr.dataset && tr.dataset.pid;
    if (pid) exist.set(String(pid), tr);
  });
  const keep = new Set();
  let cur = tbody.firstElementChild;
  desired.forEach((p)=>{
    let tr = exist.get(String(p.pid));
    if (tr) updateProcRow(tr, p);
    else tr = procRowEl(p, im);
    keep.add(tr);
    if (tr === cur) cur = cur.nextElementSibling;
    else tbody.insertBefore(tr, cur);
  });
  Array.from(tbody.children).forEach((tr)=>{
    if (!keep.has(tr)) tr.remove();
  });
  syncProcCaps();
}
$('procBody').addEventListener('click', async (e)=>{
  const btn = e.target.closest('[data-kill]');
  if (btn){
    e.stopPropagation();
    const pid = +btn.dataset.kill;
    if (!(await confirmDlg('结束进程', '确定结束进程 ' + pid + '（' + btn.dataset.pname + '）？', '结束进程', true))) return;
    const r = await api('kill', { serial: SERIAL, pid });
    if (r.ok){ toast('已结束进程 ' + pid, 'ok'); loadProcs(); } else toast(r.error || '结束失败', 'err');
    return;
  }
  const tr = e.target.closest('#procBody tr[data-pid]');
  if (tr) openProcInfo(+tr.dataset.pid, tr.dataset.name || '', tr.dataset.label || '', tr.dataset.user || '');
});
if ($('procSortMem')) $('procSortMem').addEventListener('click', ()=>{
  S.procSortDesc = !S.procSortDesc;
  sortProcs();
  renderProcs();
});
$('procSearch').addEventListener('input', renderProcs);
$('procRefresh').addEventListener('click', loadProcs);
function closeProcInfo(){
  const mask = $('procInfoMask');
  if (mask) mask.hidden = true;
  if ($('procInfoFoot')) $('procInfoFoot').hidden = true;
  S.procInfoPid = 0;
}
if ($('procInfoClose')) $('procInfoClose').addEventListener('click', closeProcInfo);
if ($('procInfoMask')) $('procInfoMask').addEventListener('mousedown', (e)=>{ if (e.target === $('procInfoMask')) closeProcInfo(); });
document.addEventListener('keydown', (e)=>{
  if (e.key === 'Escape' && $('procInfoMask') && !$('procInfoMask').hidden) closeProcInfo();
}, true);
async function openProcInfo(pid, name, label, user){
  const mask = $('procInfoMask');
  if (!mask) return;
  S.procInfoPid = pid;
  const title = String(label || name || '').trim() || ('PID ' + pid);
  const foot = $('procInfoFoot');
  if (foot) foot.hidden = true;
  $('procInfoTitle').textContent = title;
  $('procInfoBody').innerHTML = '<div class="adb-sub"><span class="adb-loading"></span> 正在读取进程详情…</div>';
  mask.hidden = false;
  const d = await api('procinfo', { serial: SERIAL, pid });
  if (S.procInfoPid !== pid || mask.hidden) return;
  if (!d.ok){
    $('procInfoBody').innerHTML = '<div class="adb-empty">' + esc(d.error || '读取进程信息失败') + '</div>';
    return;
  }
  const kbFmt = (kb)=>{ const n = Number(kb) || 0; return n ? fmtBytes(n * 1024) : '—'; };
  const rows = [
    ['进程名称', label && label !== name ? (label + '（' + name + '）') : name],
    ['PID', d.pid],
    ['父进程 PPID', (d.ppid === null || d.ppid === undefined) ? '—' : d.ppid],
    ['运行用户', user ? (user + (d.uid ? '（UID ' + d.uid + '）' : '')) : (d.uid || '—')],
    ['进程状态', d.state || '—'],
    ['线程数', d.threads || '—'],
    ['内存 RSS', kbFmt(d.vm_rss_kb)],
    ['虚拟内存', kbFmt(d.vm_size_kb)],
    ['Swap 占用', kbFmt(d.vm_swap_kb)],
    ['可执行文件', d.exe || '—'],
    ['工作目录', d.cwd || '—'],
    ['命令行', d.cmdline || name || '—']
  ];
  $('procInfoBody').innerHTML =
    '<div class="adb-app-detail-grid">' +
    rows.map((r)=>'<span class="k">' + esc(r[0]) + '</span><span class="v">' + esc(r[1]) + '</span>').join('') +
    '</div>';
  if (!foot) return;
  foot.innerHTML =
    '<button class="adp-act" data-procact="copy" type="button">' +
      '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><rect x="5.2" y="5.2" width="7.2" height="8" rx="1.4"/><path d="M10.8 5.2V3.6a1.4 1.4 0 0 0-1.4-1.4H4.6a1.4 1.4 0 0 0-1.4 1.4v6.2a1.4 1.4 0 0 0 1.4 1.4h.6"/></svg>' +
      '<span>复制 PID</span></button>' +
    '<button class="adp-act act-uninstall" data-procact="kill" type="button">' +
      '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="8" r="5.4"/><path d="M5.9 5.9l4.2 4.2M10.1 5.9l-4.2 4.2"/></svg>' +
      '<span>终止进程</span></button>';
  foot.hidden = false;
  foot.querySelectorAll('[data-procact]').forEach((b)=>{
    b.addEventListener('click', async ()=>{
      const act = b.dataset.procact;
      if (act === 'copy'){
        try { await navigator.clipboard.writeText(String(pid)); toast('已复制 PID ' + pid, 'ok'); } catch(e){ toast('复制失败', 'err'); }
        return;
      }
      if (act === 'kill'){
        if (!(await confirmDlg('终止进程', '确定终止进程 ' + pid + (name ? '（' + name + '）' : '') + '？', '终止进程', true))) return;
        const r = await api('kill', { serial: SERIAL, pid });
        if (r.ok){ toast('已终止进程 ' + pid, 'ok'); closeProcInfo(); loadProcs(); }
        else toast(r.error || '终止失败', 'err');
      }
    });
  });
}
function stopProcTimer(){ clearInterval(S.procTimer); S.procTimer = 0; }
function startProcTimer(){
  stopProcTimer();
  if (S.parentSuspended) return;
  if ($('procAuto').checked && S.tab === 'procs') S.procTimer = setInterval(()=>{ if (S.tab === 'procs' && !S.parentSuspended && $('procAuto').checked) loadProcs(); }, 2000);
}
$('procAuto').addEventListener('change', startProcTimer);

let placeInFlight = false;
let placeQueued = false;
let placeKey = '';
function setRemoteStatus(txt, cls){
  const st = $('remoteState');
  const dot = $('remoteDot');
  if (st) st.textContent = txt || '未启动';
  if (dot) dot.className = 'adb-remote-dot' + (cls ? ' ' + cls : '');
}
function refreshRemoteStatusText(){
  let txt = '未启动', cls = '';
  if (S.remoteStarting){ txt = '正在启动投屏…'; cls = 'warn'; }
  else if (S.remoteEmbedded){
    if (S.remotePaused || document.hidden || S.tab !== 'remote'){ txt = '投屏已暂停'; cls = 'warn'; }
    else { txt = '投屏中 · 已内嵌'; cls = 'on'; }
  } else if (S.remoteDetached){ txt = '投屏运行中 · 全屏'; cls = 'on'; }
  setRemoteStatus(txt, cls);
}
let remoteNoticeTimer = 0;
function showRemoteNotice(text, ms){
  clearTimeout(remoteNoticeTimer);
  S.remoteNotice = text || '';
  updateRemoteUi();
  if (!S.remoteNotice) return;
  remoteNoticeTimer = setTimeout(()=>{
    remoteNoticeTimer = 0;
    S.remoteNotice = '';
    updateRemoteUi();
  }, ms || 1300);
}
function updateRemoteUi(){
  const ph = $('remotePlaceholder');
  const hint = $('remoteHint');
  const cover = $('remoteImg');
  const stage = $('remoteWrap');
  const host = $('remoteWrapHost');
  const startRow = $('remoteStartRow');
  const split = $('remoteSplit');
  const winBtn = $('remoteWindow');
  const winTxt = $('remoteWindowText');
  const live = !!S.remoteEmbedded;
  if (ph) ph.hidden = live;
  if (cover) cover.hidden = live || !S.coverLoaded;
  if (stage){
    stage.classList.toggle('has-cover', !!S.coverLoaded);
    stage.classList.toggle('live', live);
  }
  if (host){
    host.classList.toggle('busy', !!(S.remoteRunning || S.remoteStarting || S.remoteStopping));
    if (S.remoteRunning || S.remoteStarting || S.remoteStopping) host.classList.remove('show-choices');
  }
  const loading = $('remoteLoading');
  const loadingTxt = $('remoteLoadingTxt');
  if (loading){
    const showLoading = !!(S.remoteStarting || S.remoteStopping || S.remoteNotice);
    loading.hidden = !showLoading;
    loading.classList.toggle('is-notice', !!(S.remoteNotice && !S.remoteStarting && !S.remoteStopping));
    if (loadingTxt) loadingTxt.textContent = S.remoteStopping ? '正在退出连接…' : (S.remoteStarting ? '正在连接投屏…' : (S.remoteNotice || '正在连接投屏…'));
  }
  if (hint){
    if (S.remoteStarting || S.remoteStopping) hint.textContent = '';
    else if (S.remoteDetached) hint.textContent = 'scrcpy 正在全屏窗口中运行，点击左侧按钮切回内嵌';
    else if (S.coverLoaded) hint.textContent = '设备封面 · 点击预览区按钮选择内嵌或全屏';
    else if (S.coverError) hint.textContent = '设备封面获取失败';
    else hint.textContent = '正在读取设备封面…';
  }
  const active = !!(S.remoteRunning || S.remoteStarting);
  if (startRow) startRow.classList.toggle('is-active', active);
  if (split) split.classList.toggle('busy', !!(S.remoteStarting || (!S.remoteEmbedded && !S.remoteDetached)));
  if (winBtn){
    const label = S.remoteDetached ? '内嵌' : '全屏';
    const tip = S.remoteDetached ? '切回内嵌' : '全屏';
    if (winTxt) winTxt.textContent = label;
    winBtn.title = tip;
    winBtn.setAttribute('aria-label', tip);
  }
  updateStopButtonLabel();
  refreshRemoteStatusText();
  syncRecordBtn();
}
function localOverlayBlocking(){
  if (document.querySelector('.modal:not([hidden]), .ctx-menu:not([hidden])')) return true;
  const ae = document.activeElement;
  if (ae && ae.tagName === 'SELECT') return true;
  return false;
}
function canShowScrcpy(){
  return S.tab === 'remote' && S.remoteEmbedded && !S.remotePaused && !S.parentSuspended && !document.hidden && !S.overlayHidden && !S.parentOverlay;
}
let snapSeq = 0;
function hideNativeScrcpyForOverlay(){
  if (placeActive) stopPlaceTimer();
  if (S.tab === 'remote' && S.remoteEmbedded && !S.remotePaused) pushScrcpyPlace(false);
}
function dropSnap(){
  const el = $('remoteSnap');
  if (el){ el.hidden = true; el.removeAttribute('src'); }
}
function syncRemoteOverlay(){
  const hide = S.parentOverlay || localOverlayBlocking();
  if (hide === S.overlayHidden) return;
  const el = $('remoteSnap');
  if (hide){
    S.overlayHidden = true;
    const canSnap = el && S.tab === 'remote' && S.remoteEmbedded && !S.remotePaused && !document.hidden;
    if (!canSnap){ hideNativeScrcpyForOverlay(); return; }
    const seq = ++snapSeq;
    const url = '/adb/scrcpy_snap?serial=' + encodeURIComponent(SERIAL) + '&t=' + Date.now();
    const img = new Image();
    let done = false;
    const finish = (ok)=>{
      if (done) return;
      done = true;
      if (seq !== snapSeq || !S.overlayHidden) return;
      if (ok){ el.src = url; el.hidden = false; }
      hideNativeScrcpyForOverlay();
    };
    img.onload = ()=>finish(true);
    img.onerror = ()=>finish(false);
    img.src = url;
    setTimeout(()=>finish(false), 600);
  } else {
    snapSeq++;
    S.overlayHidden = false;
    dropSnap();
    if (S.tab === 'remote' && S.remoteEmbedded && !S.remotePaused && !document.hidden) startPlaceTimer();
  }
}
let overlaySyncTimer = 0;
function scheduleOverlaySync(){
  if (overlaySyncTimer) return;
  overlaySyncTimer = setTimeout(()=>{ overlaySyncTimer = 0; syncRemoteOverlay(); }, 0);
}
try {
  new MutationObserver(scheduleOverlaySync)
    .observe(document.body, { subtree:true, childList:true, attributes:true, attributeFilter:['hidden','class','style'] });
  document.addEventListener('focusin', scheduleOverlaySync, true);
  document.addEventListener('focusout', ()=>setTimeout(scheduleOverlaySync, 60), true);
} catch(e){}
function remoteStageRect(){
  fitRemoteStage();
  const el = $('remoteWrap');
  if (!el) return null;
  const r = el.getBoundingClientRect();
  let ox = 0, oy = 0, vw = window.innerWidth, vh = window.innerHeight;
  try {
    if (window.frameElement && window.parent && window.parent !== window){
      const fr = window.frameElement.getBoundingClientRect();
      ox = fr.left; oy = fr.top;
      vw = window.parent.innerWidth || vw;
      vh = window.parent.innerHeight || vh;
    }
  } catch(e){}
  return {
    x: Math.round(r.left + ox), y: Math.round(r.top + oy),
    w: Math.max(16, Math.round(r.width)), h: Math.max(16, Math.round(r.height)),
    vw, vh
  };
}
async function pushScrcpyPlace(visible){
  if (!SERIAL) return;
  if (visible && placeInFlight){ placeQueued = true; return; }
  const rc = remoteStageRect();
  if (!rc) return;
  if (visible){
    placeInFlight = true;
    placeKey = [rc.x, rc.y, rc.w, rc.h, rc.vw, rc.vh].join(',');
  }
  let shown = false;
  try {
    const res = await api('scrcpy_place', { serial:SERIAL, x:rc.x, y:rc.y, w:rc.w, h:rc.h, vw:rc.vw, vh:rc.vh, visible:!!visible });
    shown = !!(visible && res && res.ok);
  } finally {
    if (visible) placeInFlight = false;
  }
  if (shown) postParent({ type:'adb-place-done', serial:SERIAL, visible:true });
  if (placeQueued){
    placeQueued = false;
    if (canShowScrcpy()) pushScrcpyPlace(true);
  }
}
function stopPlaceTimer(){
  if (!placeActive) return;
  placeActive = false;
  if (placeRaf){ cancelAnimationFrame(placeRaf); placeRaf = 0; }
  if (placeWatch){ clearInterval(placeWatch); placeWatch = 0; }
  placeKey = '';
  window.removeEventListener('resize', onRemoteResize);
  document.removeEventListener('fullscreenchange', onRemoteResize);
  const host = $('remoteWrapHost');
  if (host && host.__adbRO){ host.__adbRO.disconnect(); host.__adbRO = null; }
}
let placeActive = false;
let placeRaf = 0;
let placeWatch = 0;
function latencyText(){
  const r = S.linkInfo;
  const lat = r && r.ok ? +r.latency_ms : NaN;
  return isFinite(lat) ? (Math.round(lat) + ' ms') : '-- ms';
}
function updateStopButtonLabel(){
  const lat = $('remoteLatencyText');
  if (!lat) return;
  const active = !!(S.remoteRunning || S.remoteStarting);
  lat.textContent = active ? latencyText() : '';
}
function fitRemoteStage(){
  const host = $('remoteWrapHost');
  const stage = $('remoteWrap');
  if (!host || !stage) return;
  const hr = host.getBoundingClientRect();
  if (hr.width < 10 || hr.height < 10) return;
  let vw = 16, vh = 9;
  if (S.remoteVideo && S.remoteVideo.w > 0 && S.remoteVideo.h > 0){
    vw = S.remoteVideo.w; vh = S.remoteVideo.h;
  } else {
    const wm = S.info && S.info.wm;
    if (wm && wm.width > 0 && wm.height > 0){ vw = wm.width; vh = wm.height; }
  }
  const ratio = vw / vh;
  let w = hr.width, h = w / ratio;
  if (h > hr.height){ h = hr.height; w = h * ratio; }
  stage.style.width = Math.max(16, Math.floor(w)) + 'px';
  stage.style.height = Math.max(16, Math.floor(h)) + 'px';
}
let remoteFitRaf = 0;
let remoteFitBurst = 0;
function scheduleRemoteFit(){
  const host = $('remoteWrapHost');
  if (host){
    if (!host.classList.contains('resizing')){
      void host.offsetWidth;
      host.classList.add('resizing');
    }
    clearTimeout(remoteFitBurst);
    remoteFitBurst = setTimeout(()=>host.classList.remove('resizing'), 180);
  }
  if (remoteFitRaf) return;
  remoteFitRaf = requestAnimationFrame(()=>{
    remoteFitRaf = 0;
    if (S.tab === 'remote') fitRemoteStage();
  });
}
let adbTermFitRaf = 0;
function fitAdbTerm(kind){
  const st = kind === 'shell' ? shellState : localState;
  if (!st || !st.term || !st.fit) return;
  try { st.fit.fit(); } catch(e){}
  if (kind === 'shell'){
    try { syncShellCopyFab(); syncShellScrollbar(); } catch(e){}
  } else {
    try { syncLocalCopyFab(); syncLocalScrollbar(); } catch(e){}
  }
}
function scheduleAdbTermFit(){
  if (adbTermFitRaf) return;
  adbTermFitRaf = requestAnimationFrame(()=>{
    adbTermFitRaf = 0;
    if (S.tab === 'shell') fitAdbTerm('shell');
    else if (S.tab === 'local') fitAdbTerm('local');
  });
}
function onRemoteResize(){
  scheduleRemoteFit();
  schedulePlace();
  scheduleAdbTermFit();
}
function schedulePlace(){
  if (placeRaf) return;
  placeRaf = requestAnimationFrame(()=>{
    placeRaf = 0;
    if (canShowScrcpy()) pushScrcpyPlace(true);
  });
}
function startPlaceTimer(){
  fitRemoteStage();
  if (!canShowScrcpy()) return;
  if (!placeActive){
    placeActive = true;
    const host = $('remoteWrapHost');
    if (host && window.ResizeObserver && !host.__adbRO){
      host.__adbRO = new ResizeObserver(()=>onRemoteResize());
      host.__adbRO.observe(host);
    }
    window.addEventListener('resize', onRemoteResize);
    document.addEventListener('fullscreenchange', onRemoteResize);
    if (!placeWatch){
      placeWatch = setInterval(()=>{
        if (!placeActive || !canShowScrcpy()) return;
        const rc = remoteStageRect();
        if (!rc) return;
        const k = [rc.x, rc.y, rc.w, rc.h, rc.vw, rc.vh].join(',');
        if (k !== placeKey) pushScrcpyPlace(true);
      }, 320);
    }
  }
  schedulePlace();
}
let scPollSeq = 0;
function stopScrcpyPolling(){
  scPollSeq++;
  if (S.remotePollTimer){ clearTimeout(S.remotePollTimer); S.remotePollTimer = 0; }
}
function startScrcpyPolling(){
  stopScrcpyPolling();
  if (S.parentSuspended) return;
  const seq = scPollSeq;
  const tick = async ()=>{
    if (seq !== scPollSeq || S.tab !== 'remote' || S.parentSuspended) return;
    await syncScrcpyStatus();
    if (seq !== scPollSeq || S.tab !== 'remote' || S.parentSuspended) return;
    const fast = !!(S.remoteLaunching || S.remoteStarting || S.remoteStopping);
    S.remotePollTimer = setTimeout(tick, fast ? 250 : 650);
  };
  const fast = !!(S.remoteLaunching || S.remoteStarting || S.remoteStopping);
  S.remotePollTimer = setTimeout(tick, fast ? 250 : 650);
}
let scStatusBusy = false;
let scStatusEpoch = 0;
let scStatusQueued = false;
async function syncScrcpyStatus(){
  if (scStatusBusy){ scStatusQueued = true; return; }
  scStatusBusy = true;
  const epoch = scStatusEpoch;
  let r = null;
  try { r = await api('scrcpy_status', {}); } catch(e) {}
  scStatusBusy = false;
  const rerun = scStatusQueued;
  scStatusQueued = false;
  if (r && r.ok && epoch === scStatusEpoch && !(S.remoteLaunching && !(r.running || []).includes(SERIAL))){
    const running = (r.running || []).includes(SERIAL);
    const embedded = running && (r.embedded || []).includes(SERIAL);
    const detached = running && (r.detached || []).includes(SERIAL);
    const starting = running && (r.starting || []).includes(SERIAL);
    const wasActive = S.remoteRunning || S.remoteStarting || S.remoteEmbedded || S.remoteDetached;
    const prevStarting = S.remoteStarting;
    const prevVideo = S.remoteVideo;
    S.remoteRunning = running;
    S.remoteEmbedded = embedded;
    S.remoteDetached = detached;
    S.remoteStarting = starting;
    if (!running){
      S.remoteVideo = null;
    } else {
      const sz = r.sizes && r.sizes[SERIAL];
      if (sz && sz.w >= 1 && sz.h >= 1){
        S.remoteVideo = { w: +sz.w, h: +sz.h };
      }
    }
    const videoChanged = !!(prevVideo && S.remoteVideo && (Math.round(prevVideo.w) !== Math.round(S.remoteVideo.w) || Math.round(prevVideo.h) !== Math.round(S.remoteVideo.h)));
    if (videoChanged && (embedded || detached)){
      scheduleRemoteFit();
      if (embedded && placeActive){
        setTimeout(schedulePlace, 240);
        setTimeout(schedulePlace, 900);
        setTimeout(schedulePlace, 1800);
      }
    }
    if (!running && prevStarting && !S.remoteStopping) toast('scrcpy 已退出，请检查设备连接', 'err');
    if (wasActive && !running){
      S.remotePaused = false;
      loadCover(true);
      if (!S.remoteStopping) showRemoteNotice('已退出投屏连接', 1200);
    }
    updateRemoteUi();
    if (embedded){
      if (canShowScrcpy()){ if (!placeActive) startPlaceTimer(); }
      else {
        if (placeActive) stopPlaceTimer();
        if (S.overlayHidden || S.parentOverlay) pushScrcpyPlace(false);
      }
    } else if (placeActive){
      stopPlaceTimer();
    }
  }
  if (rerun) setTimeout(syncScrcpyStatus, 30);
}
function leaveRemoteTab(){
  stopScrcpyPolling();
  stopPlaceTimer();
  if (S.remoteEmbedded) pushScrcpyPlace(false);
  refreshRemoteStatusText();
}
function pauseRemote(){
  S.parentSuspended = true;
  S.remotePaused = true;
  stopPlaceTimer();
  stopScrcpyPolling();
  stopFgTimer();
  stopProcTimer();
  stopJobsTimer();
  if (S.remoteEmbedded) pushScrcpyPlace(false);
  refreshRemoteStatusText();
}
function resumeRemote(){
  S.parentSuspended = false;
  S.remotePaused = false;
  scheduleAdbTermFit();
  if (S.tab === 'remote'){
    fitRemoteStage();
    if (!S.fgTimer) startFgTimer();
    loadForeground();
    startScrcpyPolling();
    if (S.remoteEmbedded){
      syncScrcpyStatus();
      startPlaceTimer();
      if (canShowScrcpy()) pushScrcpyPlace(true);
    } else {
      syncScrcpyStatus();
    }
    try { syncRecordState(); } catch(e){}
    probeRemoteLink();
  } else if (S.tab === 'procs'){
    startProcTimer();
  } else if (S.tab === 'partitions'){
    startJobsTimer();
  }
  refreshRemoteStatusText();
}
function enterRemote(){
  if (!S.info) loadInfo();
  if (!S.remoteFitInit){
    S.remoteFitInit = true;
    window.addEventListener('resize', scheduleRemoteFit);
    const host = $('remoteWrapHost');
    if (host && window.ResizeObserver){
      host.__adbFitRO = new ResizeObserver(scheduleRemoteFit);
      host.__adbFitRO.observe(host);
    }
  }
  updateRemoteUi();
  renderRemoteLinkInfo();
  fitRemoteStage();
  if (S.parentSuspended){
    refreshRemoteStatusText();
    return;
  }
  S.remotePaused = false;
  startScrcpyPolling();
  syncScrcpyStatus();
  syncRecordState();
  probeRemoteLink();
}
async function startScrcpyWithMode(embed){
  if (S.remoteRunning || S.remoteStarting) return;
  const msEl = $('remoteMaxSize') || $('scMaxSize');
  const qEl = $('remoteQuality') || $('scQuality');
  const stayEl = $('scStayAwake');
  const offEl = $('scScreenOff');
  const audioEl = $('scAudio');
  const maxSize = msEl ? (+msEl.value || 0) : 1920;
  const mbps = (qEl && parseFloat(qEl.value)) || 20;
  const bitrate = Math.round(mbps * 1000000);
  S.remotePaused = false;
  const launchEpoch = ++scStatusEpoch;
  scStatusQueued = false;
  S.remoteLaunching = true;
  S.remoteStarting = !!embed;
  S.remoteRunning = true;
  S.remoteEmbedded = false;
  S.remoteDetached = false;
  updateRemoteUi();
  startScrcpyPolling();
  const wm = S.info && S.info.wm;
  const screenW = wm && wm.width > 0 ? wm.width : 0;
  const screenH = wm && wm.height > 0 ? wm.height : 0;
  const sdk = S.info && S.info.sdk ? S.info.sdk : 0;
  let r = null;
  try {
    r = await api('scrcpy_start', {
      serial: SERIAL, embed: !!embed, maxSize: maxSize || undefined, bitrate,
      screenW: screenW || undefined, screenH: screenH || undefined,
      sdk: sdk || undefined,
      stayAwake: !!(stayEl && stayEl.checked), turnScreenOff: !!(offEl && offEl.checked),
      audio: audioEl ? !!audioEl.checked : true
    });
  } finally {
    if (scStatusEpoch === launchEpoch) S.remoteLaunching = false;
  }
  if (scStatusEpoch !== launchEpoch){
    if (r && r.ok) api('scrcpy_stop', { serial: SERIAL }).catch(()=>{});
    return;
  }
  if (!r || !r.ok){
    S.remoteStarting = false;
    S.remoteRunning = false;
    S.remoteVideo = null;
    updateRemoteUi();
    toast((r && r.error) || '启动失败', 'err');
    return;
  }
  if (r.w >= 1 && r.h >= 1){
    S.remoteVideo = { w: +r.w, h: +r.h };
    scheduleRemoteFit();
    if (embed && placeActive) setTimeout(schedulePlace, 240);
  }
  startScrcpyPolling();
  syncScrcpyStatus();
  probeRemoteLink(true);
}
async function startEmbeddedScrcpy(){
  return startScrcpyWithMode(true);
}
async function startDetachedScrcpy(){
  return startScrcpyWithMode(false);
}
if ($('remotePlay')) $('remotePlay').addEventListener('click', (e)=>{
  e.stopPropagation();
  if (S.remoteRunning || S.remoteStarting) return;
  startEmbeddedScrcpy();
});
if ($('remotePlayDetach')) $('remotePlayDetach').addEventListener('click', (e)=>{
  e.stopPropagation();
  if (S.remoteRunning || S.remoteStarting) return;
  startDetachedScrcpy();
});
if ($('remoteStart')) $('remoteStart').addEventListener('click', ()=>{
  if (S.remoteRunning || S.remoteStarting) return;
  startEmbeddedScrcpy();
});
const remoteWrapHostEl = $('remoteWrapHost');
if (remoteWrapHostEl){
  const showChoices = ()=>{
    if (S.remoteRunning || S.remoteStarting || S.remoteStopping) return;
    remoteWrapHostEl.classList.add('show-choices');
  };
  const hideChoices = ()=> remoteWrapHostEl.classList.remove('show-choices');
  remoteWrapHostEl.addEventListener('mouseenter', showChoices);
  remoteWrapHostEl.addEventListener('mousemove', showChoices);
  remoteWrapHostEl.addEventListener('mouseleave', hideChoices);
  document.addEventListener('mouseleave', hideChoices);
  window.addEventListener('blur', hideChoices);
}
if ($('remoteRefresh')) $('remoteRefresh').addEventListener('click', ()=>{
  if (S.remoteEmbedded || S.remoteDetached){ toast('投屏中，画面为实时画面', 'err'); return; }
  S.coverRequested = false;
  S.coverLoaded = false;
  S.coverError = false;
  loadCover();
  updateRemoteUi();
  toast('正在重新读取封面…');
});
if ($('remoteShot')) $('remoteShot').addEventListener('click', async ()=>{
  const btn = $('remoteShot');
  if (btn) btn.disabled = true;
  try {
    toast('正在截取设备屏幕…');
    const resp = await fetch('/adb/screenshot?serial=' + encodeURIComponent(SERIAL), { cache:'no-store' });
    if (!resp.ok) throw new Error('截图失败');
    const blob = await resp.blob();
    if (!blob.size) throw new Error('截图失败');
    if (!navigator.clipboard || !navigator.clipboard.write || typeof ClipboardItem === 'undefined') throw new Error('当前环境不支持复制图片');
    const png = blob.type === 'image/png' ? blob : new Blob([blob], { type:'image/png' });
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': png })]);
    toast('截图已复制到剪切板', 'ok');
  } catch(e) {
    toast((e && e.message) || '复制截图失败', 'err');
  } finally {
    if (btn) btn.disabled = false;
  }
});
function syncRecordBtn(){
  const btn = $('remoteRecord');
  if (!btn) return;
  btn.classList.toggle('on', !!S.recording);
  btn.textContent = S.recording ? '停止录屏' : '录屏';
  btn.title = S.recording ? '停止录屏并保存到本地' : '开始录屏';
}
async function syncRecordState(){
  try {
    const r = await api('record_status', { serial: SERIAL });
    if (r && r.ok){
      S.recording = !!r.recording;
      S.recordName = r.name || '';
      syncRecordBtn();
    }
  } catch(e){}
}
if ($('remoteRecord')) $('remoteRecord').addEventListener('click', async ()=>{
  const btn = $('remoteRecord');
  if (btn) btn.disabled = true;
  try {
    if (!S.recording){
      const r = await api('record_start', { serial: SERIAL });
      if (!r || !r.ok) throw new Error((r && r.error) || '启动录屏失败');
      S.recording = true;
      S.recordName = r.name || '';
      syncRecordBtn();
    } else {
      const r = await api('record_stop', { serial: SERIAL });
      if (!r || !r.ok) throw new Error((r && r.error) || '停止录屏失败');
      S.recording = false;
      S.recordName = '';
      syncRecordBtn();
      openRecSaveDialog(r);
    }
  } catch(e) {
    toast((e && e.message) || '录屏操作失败', 'err');
  } finally {
    if (btn) btn.disabled = false;
  }
});
let pendingRec = null;
function openRecSaveDialog(r){
  pendingRec = { serial: SERIAL, name: r.name || '', remote: r.remote || '', size: r.size || 0, defaultDir: r.default_dir || '' };
  let dir = '';
  try { dir = localStorage.getItem('onlylink.adb.recordDir') || ''; } catch(e){}
  if (!dir) dir = r.default_dir || '';
  if ($('recInfo')) $('recInfo').textContent = '录屏文件：' + (r.name || '') + (r.size ? ('（' + fmtBytes(r.size) + '）') : '') + '\n是否保存到本地？';
  if ($('recPathInput')) $('recPathInput').value = dir;
  if ($('recMask')) $('recMask').hidden = false;
  setTimeout(()=>{ try { $('recPathInput').focus(); } catch(e){} }, 30);
}
function closeRecDialog(){ if ($('recMask')) $('recMask').hidden = true; pendingRec = null; }
if ($('recX')) $('recX').addEventListener('click', ()=>closeRecDialog());
if ($('recPathBrowse')) $('recPathBrowse').addEventListener('click', async ()=>{
  const init = ($('recPathInput') && $('recPathInput').value.trim()) || '';
  const pf = await fetch('/pickfolder' + (init ? '?init=' + encodeURIComponent(init) : '')).then((x)=>x.json()).catch(()=>({ok:0}));
  if (pf.ok && pf.path && $('recPathInput')) $('recPathInput').value = pf.path;
});
if ($('recDiscard')) $('recDiscard').addEventListener('click', async ()=>{
  const p = pendingRec;
  closeRecDialog();
  if (p && p.remote) await api('record_discard', { serial: p.serial, remote: p.remote }).catch(()=>null);
});
if ($('recSave')) $('recSave').addEventListener('click', async ()=>{
  const p = pendingRec;
  if (!p) return;
  const dir = ($('recPathInput') && $('recPathInput').value.trim()) || p.defaultDir || '';
  const btn = $('recSave');
  if (btn) btn.disabled = true;
  try {
    const r = await api('record_save', { serial: p.serial, name: p.name, remote: p.remote, dir });
    if (!r || !r.ok) throw new Error((r && r.error) || '保存录屏失败');
    if (dir){ try { localStorage.setItem('onlylink.adb.recordDir', dir); } catch(e){} }
    closeRecDialog();
    toast('录屏已保存：' + (r.path || ''), 'ok');
  } catch(e) {
    toast((e && e.message) || '保存录屏失败', 'err');
  } finally {
    if (btn) btn.disabled = false;
  }
});
const RES_OPTS = [
  [0, '原始分辨率'], [2560, '极致'], [1920, '超清'], [1600, '高清'], [1280, '标准'], [1024, '均衡'],
  [960, '流畅'], [800, '轻量'], [720, '省流'], [640, '极速'], [480, '低带宽']
];
const QUALITY_OPTS = [[4, '流畅'], [8, '标准'], [20, '高清'], [40, '超清'], [60, '原画']];
let resRecommend = -1;
let resSeq = 0;
let resRestarting = false;
function savedMaxSize(){
  try { const v = localStorage.getItem('onlylink.adb.maxsize'); return v == null ? null : v; } catch(e){ return null; }
}
function savedQuality(){
  try { const v = localStorage.getItem('onlylink.adb.quality'); return v == null ? null : v; } catch(e){ return null; }
}
function resDimsFor(v){
  const wm = S.info && S.info.wm;
  const w = (wm && wm.width > 0) ? wm.width : 1920;
  const h = (wm && wm.height > 0) ? wm.height : 1080;
  const long = Math.max(w, h);
  const target = v > 0 ? Math.min(v, long) : long;
  let dw, dh;
  if (w >= h){ dw = target; dh = Math.round(target * h / w); }
  else { dh = target; dw = Math.round(target * w / h); }
  return Math.max(2, dw) + '×' + Math.max(2, dh);
}
function renderResOptions(rec){
  const sel = $('remoteMaxSize');
  if (!sel) return;
  const keep = savedMaxSize() || sel.value || '1920';
  sel.innerHTML = RES_OPTS.map(([v, label])=>{
    const dims = resDimsFor(v);
    const base = v ? dims + ' · ' + label : '原始 · ' + dims;
    return '<option value="' + v + '">' + base + '</option>';
  }).join('');
  const has = Array.from(sel.options).some((o)=>o.value === keep);
  sel.value = has ? keep : '1920';
}
function renderQualityOptions(){
  const a = $('remoteQuality'), b = $('scQuality');
  const keep = savedQuality() || (a && a.value) || '20';
  const html = QUALITY_OPTS.map(([v, label])=>'<option value="'+v+'">'+label+' · '+v+' Mbps</option>').join('');
  if (a) a.innerHTML = html;
  if (b) b.innerHTML = html;
  const qv = QUALITY_OPTS.some(([v])=>String(v) === keep) ? keep : '20';
  if (a) a.value = qv;
  if (b) b.value = qv;
}
function syncResToModal(){
  const a = $('remoteMaxSize'), b = $('scMaxSize');
  if (a && b && b.querySelector('option[value="' + a.value + '"]')) b.value = a.value;
  const qa = $('remoteQuality'), qb = $('scQuality');
  if (qa && qb && qb.querySelector('option[value="' + qa.value + '"]')) qb.value = qa.value;
}
function renderRemoteLinkInfo(){
  updateStopButtonLabel();
}
async function probeRemoteLink(force){
  if (!SERIAL) return;
  if (!force && Date.now() - (S.linkAt || 0) < 20000){ renderRemoteLinkInfo(); return; }
  const seq = ++resSeq;
  S.linkAt = Date.now();
  renderRemoteLinkInfo();
  const r = await api('link_test', { serial: SERIAL }).catch(()=>null);
  if (seq !== resSeq) return;
  if (!r || !r.ok){ renderRemoteLinkInfo(); return; }
  S.linkInfo = r;
  renderRemoteLinkInfo();
  if (!S.info || !S.info.wm){
    const inf = await api('info', { serial: SERIAL }).catch(()=>null);
    if (inf && inf.ok){
      S.info = Object.assign({}, S.info || {}, inf);
      if (inf.wm){ saveWmCache(validWm(inf.wm)); fitRemoteStage(); schedulePlace(); }
    }
  }
  let rec = +r.recommend || 0;
  const wm = S.info && S.info.wm;
  const maxDim = wm && wm.width > 0 ? Math.max(wm.width, wm.height) : 0;
  if (maxDim > 0 && rec >= maxDim) rec = 0;
  resRecommend = rec;
  renderResOptions(rec);
  renderQualityOptions();
  const saved = savedMaxSize();
  const sel = $('remoteMaxSize');
  if (sel && saved == null) sel.value = '1920';
  syncResToModal();
}
async function waitScrcpyStopped(){
  for (let i = 0; i < 30; i++){
    const st = await api('scrcpy_status', {}).catch(()=>null);
    if (st && st.ok && !(st.running || []).includes(SERIAL)) return true;
    await new Promise((r)=>setTimeout(r, 150));
  }
  return false;
}
async function waitScrcpyRunning(){
  for (let i = 0; i < 20; i++){
    await new Promise((r)=>setTimeout(r, 200));
    const st = await api('scrcpy_status', {}).catch(()=>null);
    if (st && st.ok && (st.running || []).includes(SERIAL)) return true;
  }
  return false;
}
async function applyRemoteResolution(){
  if (!(S.remoteRunning || S.remoteStarting)) return;
  if (resRestarting) return;
  resRestarting = true;
  const wasDetached = !!S.remoteDetached && !S.remoteEmbedded;
  toast('正在应用新画质设置并重连投屏…');
  stopPlaceTimer(); stopScrcpyPolling();
  await api('scrcpy_stop', { serial: SERIAL }).catch(()=>{});
  S.remoteRunning = false; S.remoteEmbedded = false; S.remoteDetached = false; S.remoteStarting = false;
  updateRemoteUi();
  await waitScrcpyStopped();
  let started = false;
  for (let attempt = 0; attempt < 3 && !started; attempt++){
    await startEmbeddedScrcpy();
    started = await waitScrcpyRunning();
  }
  if (!started){
    updateRemoteUi();
    toast('切换分辨率失败，请重试', 'err');
    startScrcpyPolling();
    resRestarting = false;
    return;
  }
  if (wasDetached){
    for (let i = 0; i < 25; i++){
      await new Promise((r)=>setTimeout(r, 200));
      const r = await api('scrcpy_detach', { serial: SERIAL }).catch(()=>null);
      if (r && r.ok){
        S.remoteEmbedded = false; S.remoteDetached = true; S.remoteStarting = false;
        updateRemoteUi();
        break;
      }
    }
  }
  startScrcpyPolling();
  syncScrcpyStatus();
  const sel = $('remoteMaxSize');
  const resLabel = sel && sel.selectedOptions && sel.selectedOptions[0] ? sel.selectedOptions[0].textContent : '';
  const qsel = $('remoteQuality');
  const qLabel = qsel && qsel.selectedOptions && qsel.selectedOptions[0] ? qsel.selectedOptions[0].textContent : '';
  const combo = [resLabel, qLabel].filter(Boolean).join(' · ');
  toast('已按 ' + (combo || '新设置') + ' 重新投屏', 'ok');
  resRestarting = false;
}
$('remoteMaxSize').addEventListener('change', async ()=>{
  const sel = $('remoteMaxSize');
  const val = sel.value;
  try { if (val) localStorage.setItem('onlylink.adb.maxsize', val); } catch(e){}
  syncResToModal();
  await applyRemoteResolution();
});
if ($('remoteQuality')) $('remoteQuality').addEventListener('change', async ()=>{
  const sel = $('remoteQuality');
  const val = sel.value;
  try { if (val) localStorage.setItem('onlylink.adb.quality', val); } catch(e){}
  syncResToModal();
  await applyRemoteResolution();
});
async function toggleRemoteWindow(){
  if (S.remoteStarting) return;
  if (S.remoteEmbedded){
    stopPlaceTimer();
    const r = await api('scrcpy_detach', { serial: SERIAL });
    if (!r.ok){ toast(r.error || '切换全屏失败', 'err'); if (canShowScrcpy()) startPlaceTimer(); return; }
    S.remoteEmbedded = false; S.remoteDetached = true; S.remoteStarting = false;
    updateRemoteUi();
    toast('scrcpy 已切换为全屏窗口', 'ok');
    syncScrcpyStatus();
  } else if (S.remoteDetached){
    const r = await api('scrcpy_attach', { serial: SERIAL });
    if (!r.ok){ toast(r.error || '内嵌失败', 'err'); return; }
    S.remoteDetached = false; S.remoteEmbedded = true; S.remotePaused = false;
    updateRemoteUi(); startPlaceTimer();
    toast('已重新内嵌到当前窗口', 'ok');
    syncScrcpyStatus();
  }
}
if ($('remoteWindow')) $('remoteWindow').addEventListener('click', toggleRemoteWindow);
async function stopRemoteCast(){
  if (!(S.remoteRunning || S.remoteStarting) || S.remoteStopping) return;
  scStatusEpoch++;
  scStatusQueued = false;
  S.remoteLaunching = false;
  const stopShownAt = Date.now();
  S.remoteStopping = true;
  updateRemoteUi();
  const previewUrl = await capturePreviewBeforeStop();
  const r = await api('scrcpy_stop', { serial: SERIAL });
  if (!r.ok){
    S.remoteStopping = false;
    updateRemoteUi();
    if (previewUrl){ try { URL.revokeObjectURL(previewUrl); } catch(e){} }
    toast(r.error || '停止失败', 'err');
    return;
  }
  stopPlaceTimer();
  stopScrcpyPolling();
  S.remoteRunning = false; S.remoteEmbedded = false; S.remoteDetached = false; S.remoteStarting = false;
  S.remotePaused = false;
  S.remoteVideo = null;
  if (previewUrl) useCoverBlob(previewUrl);
  else loadCover(true);
  const minShow = 520 - (Date.now() - stopShownAt);
  if (minShow > 0) await new Promise((res)=>setTimeout(res, minShow));
  S.remoteStopping = false;
  updateRemoteUi();
}
if ($('remoteStopCast')) $('remoteStopCast').addEventListener('click', stopRemoteCast);
document.addEventListener('visibilitychange', ()=>{
  if (document.hidden){
    stopPlaceTimer();
    if (S.remoteEmbedded) pushScrcpyPlace(false);
    refreshRemoteStatusText();
  } else if (S.tab === 'remote' && S.remoteEmbedded && !S.remotePaused){
    startPlaceTimer();
    refreshRemoteStatusText();
  }
});
async function sendInput(cmd){
  const r = await api('input', { serial: SERIAL, cmd });
  if (!r.ok) toast(r.error || '指令发送失败', 'err');
}
document.querySelectorAll('.adb-pad [data-key]').forEach((b)=>{
  b.addEventListener('click', ()=>sendInput('input keyevent ' + b.dataset.key));
});
async function sendRemoteText(){
  const el = $('remoteText');
  const text = el.value;
  if (!text) return;
  const escText = text.replace(/ /g, '%s').replace(/'/g, "'\\''");
  await sendInput("input text '" + escText + "'");
  el.value = '';
}
if ($('remoteSend')) $('remoteSend').addEventListener('click', sendRemoteText);
if ($('remoteText')) $('remoteText').addEventListener('keydown', (e)=>{ if (e.key === 'Enter'){ e.preventDefault(); sendRemoteText(); } });

async function loadPartitions(){
  $('partBody').innerHTML = '<tr><td colspan="4"><div class="adb-empty"><span class="adb-loading"></span> 正在读取分区表…</div></td></tr>';
  const r = await api('partitions', { serial: SERIAL });
  if (!r.ok){
    $('partBody').innerHTML = '<tr><td colspan="4"><div class="adb-empty">' + esc(r.error || '读取失败') + '</div></td></tr>';
    $('partRoot').textContent = '';
    return;
  }
  S.partData = r;
  $('partRoot').innerHTML = r.rooted ? '<span class="adb-tag green">已 Root · 可备份与还原分区</span>' : '<span class="adb-tag red">未 Root · 分区备份与还原不可用</span>';
  const parts = r.partitions || [];
  const whole = parts.find((p)=>p.whole);
  const wholeBtn = $('backupWhole');
  if (whole){
    wholeBtn.disabled = !r.rooted;
    wholeBtn.textContent = '整盘 eMMC 备份（' + fmtBytes(whole.size) + '）';
    wholeBtn.dataset.dev = whole.dev;
    wholeBtn.dataset.total = whole.size;
    wholeBtn.dataset.name = whole.devname || 'emmc_full';
  } else {
    wholeBtn.disabled = true;
    wholeBtn.textContent = '整盘 eMMC 备份（未找到 mmcblk 设备）';
  }
  if (!parts.length){
    $('partBody').innerHTML = '<tr><td colspan="4"><div class="adb-empty">未读取到分区信息</div></td></tr>';
    return;
  }
  $('partBody').innerHTML = parts.map((p, i)=>{
    return '<tr><td class="name mono">' + esc(p.name) + (p.whole ? ' <span class="adb-tag amber">整盘</span>' : '') + '</td>' +
      '<td class="mono copyable" data-copy="' + esc(p.dev) + '" data-copy-label="设备路径" title="双击复制">' + esc(p.dev) + '</td><td class="mono">' + fmtBytes(p.size) + '</td>' +
      '<td><span style="display:inline-flex;gap:6px"><button class="adb-btn small" data-part="' + i + '" type="button"' + (r.rooted ? '' : ' disabled') + '>备份</button><button class="adb-btn small danger" data-part-restore="' + i + '" type="button"' + (r.rooted ? '' : ' disabled') + '>还原</button></span></td></tr>';
  }).join('');
  if (!$('backupDir').value) {
    try { $('backupDir').value = localStorage.getItem('onlylink.adb.backupDir') || ''; } catch(e){}
  }
}
$('partRefresh').addEventListener('click', ()=>{ loadPartitions(); loadInfo(); });
$('backupDir').addEventListener('change', ()=>{ try { localStorage.setItem('onlylink.adb.backupDir', $('backupDir').value.trim()); } catch(e){} });
$('backupPickDir').addEventListener('click', async ()=>{
  const init = $('backupDir').value.trim();
  const pf = await fetch('/pickfolder' + (init ? '?init=' + encodeURIComponent(init) : '')).then((x)=>x.json()).catch(()=>({ok:0}));
  if (pf.ok && pf.path){ $('backupDir').value = pf.path; try { localStorage.setItem('onlylink.adb.backupDir', pf.path); } catch(e){} }
});
let pendingBackup = null;
function startBackup(name, dev, total){
  pendingBackup = { name, dev, total };
  const dirInput = $('backupPathInput');
  let cur = $('backupDir').value.trim();
  if (!cur){ try { cur = localStorage.getItem('onlylink.adb.backupDir') || ''; } catch(e){} }
  if (dirInput) dirInput.value = cur;
  $('backupTitle').textContent = '备份 · ' + name;
  $('backupInfo').textContent = '设备：' + dev + '\n大小：' + fmtBytes(total || 0) + '\n\n请选择或输入自定义保存目录，备份过程会持续读取分区，请勿断开设备连接。';
  $('backupMask').hidden = false;
  setTimeout(()=>{ try { if (dirInput) dirInput.focus(); } catch(e){} }, 30);
}
function closeBackupDialog(){ $('backupMask').hidden = true; pendingBackup = null; }
if ($('backupPathBrowse')) $('backupPathBrowse').addEventListener('click', async ()=>{
  const input = $('backupPathInput');
  const init = (input.value || '').trim();
  const pf = await fetch('/pickfolder' + (init ? '?init=' + encodeURIComponent(init) : '')).then((x)=>x.json()).catch(()=>({ok:0}));
  if (pf.ok && pf.path){
    input.value = pf.path;
    $('backupDir').value = pf.path;
    try { localStorage.setItem('onlylink.adb.backupDir', pf.path); } catch(e){}
  }
});
if ($('backupCancel')) $('backupCancel').addEventListener('click', closeBackupDialog);
if ($('backupX')) $('backupX').addEventListener('click', closeBackupDialog);
if ($('backupMask')) $('backupMask').addEventListener('mousedown', (e)=>{ if (e.target === $('backupMask')) closeBackupDialog(); });
if ($('backupConfirm')) $('backupConfirm').addEventListener('click', async ()=>{
  if (!pendingBackup) return;
  const b = pendingBackup;
  const dir = ($('backupPathInput').value || '').trim();
  if (dir){
    $('backupDir').value = dir;
    try { localStorage.setItem('onlylink.adb.backupDir', dir); } catch(e){}
  }
  closeBackupDialog();
  const r = await api('backup_start', { serial: SERIAL, name: b.name, dev: b.dev, total: b.total, dir });
  if (r.ok){ toast('备份任务已开始：' + (r.name || b.name), 'ok'); startJobsTimer(); pollJobs(); }
  else toast(r.error || '无法开始备份', 'err');
});
$('backupWhole').addEventListener('click', ()=>{
  const b = $('backupWhole');
  if (!b.dataset.dev) return;
  startBackup('emmc_full', b.dataset.dev, +b.dataset.total || 0);
});
let appPickLoading = false;
function closeAppPicker(){
  const mask = $('appPickMask');
  if (mask) mask.hidden = true;
}
function openAppPicker(){
  const mask = $('appPickMask');
  if (!mask) return;
  const inp = $('appPickSearch');
  if (inp) inp.value = '';
  const clr = $('appPickSearchClear');
  if (clr) clr.hidden = true;
  mask.hidden = false;
  loadAppPicker(false);
  setTimeout(()=>{ try { if (inp) inp.focus(); } catch(e){} }, 40);
}
function filteredPickerApps(){
  const q = ($('appPickSearch') && $('appPickSearch').value || '').trim().toLowerCase();
  const all = (S.apps || []).slice().sort((a, b)=>{
    const sys = (a.system ? 1 : 0) - (b.system ? 1 : 0);
    if (sys) return sys;
    const an = String(a.label || a.pkg || '').toLowerCase();
    const bn = String(b.label || b.pkg || '').toLowerCase();
    return an.localeCompare(bn);
  });
  if (!q) return all;
  return all.filter((a)=>String(a.pkg || '').toLowerCase().includes(q) || String(a.label || '').toLowerCase().includes(q) || String(a.path || '').toLowerCase().includes(q));
}
function renderAppPicker(){
  const list = $('appPickList');
  if (!list) return;
  const all = S.apps || [];
  const items = filteredPickerApps();
  const cnt = $('appPickCount');
  if (cnt) cnt.textContent = all.length ? ('显示 ' + items.length + ' / 共 ' + all.length + ' 个应用') : '';
  if (!all.length){
    list.innerHTML = '<div class="adb-empty">未读取到应用列表，可点击「刷新」重试</div>';
    return;
  }
  if (!items.length){
    list.innerHTML = '<div class="adb-empty">没有匹配的应用</div>';
    return;
  }
  const cur = ($('appDataPkg') && $('appDataPkg').value || '').trim();
  list.innerHTML = items.map((a)=>{
    const name = String(a.label || '').trim() || a.pkg;
    const sel = a.pkg === cur ? ' cur' : '';
    return '<button class="app-pick-row' + sel + '" type="button" data-pkg="' + esc(a.pkg) + '" title="' + esc(name + '\n' + a.pkg + (a.path ? '\n' + a.path : '')) + '">' +
      '<span class="app-pick-main">' +
        '<span class="app-pick-name">' + esc(name) + '</span>' +
        '<span class="app-pick-pkg">' + esc(a.pkg) + '</span>' +
      '</span>' +
      '<span class="app-pick-tag">' + (a.system ? '系统' : '用户') + '</span>' +
    '</button>';
  }).join('');
  list.scrollTop = 0;
}
async function loadAppPicker(force){
  if (appPickLoading) return;
  const list = $('appPickList');
  if (!force && S.apps && S.apps.length){
    renderAppPicker();
    return;
  }
  appPickLoading = true;
  if (list) list.innerHTML = '<div class="adb-empty"><span class="adb-loading"></span> 正在读取应用列表…</div>';
  const refreshBtn = $('appPickRefresh');
  if (refreshBtn) refreshBtn.disabled = true;
  try {
    const r = await api('apps', { serial: SERIAL, meta: false, cached: !force });
    if (!r || !r.ok){
      if (!S.apps || !S.apps.length){
        if (list) list.innerHTML = '<div class="adb-empty">' + esc((r && r.error) || '读取应用列表失败') + '</div>';
        return;
      }
    } else {
      S.apps = r.apps || [];
    }
    if (S.tab === 'apps') renderApps();
    renderAppPicker();
    if (S.apps && S.apps.length && S.apps.some((a)=>!a.label)){
      try {
        const items = S.apps.map((a)=>({ pkg:a.pkg, path:a.path }));
        const r2 = await api('appmeta', { serial: SERIAL, items });
        if (r2 && r2.ok && r2.meta){
          for (const a of S.apps){
            const m = r2.meta[a.pkg];
            if (!m) continue;
            if (m.label && m.label !== a.label) a.label = m.label;
            if (m.version && m.version !== a.version) a.version = m.version;
          }
          if ($('appPickMask') && !$('appPickMask').hidden) renderAppPicker();
          if (S.tab === 'apps') renderApps();
        }
      } catch(e){}
    }
  } catch(e){
    if ((!S.apps || !S.apps.length) && list) list.innerHTML = '<div class="adb-empty">读取应用列表失败</div>';
  } finally {
    appPickLoading = false;
    if (refreshBtn) refreshBtn.disabled = false;
  }
}
if ($('appDataPick')) $('appDataPick').addEventListener('click', openAppPicker);
if ($('appPickX')) $('appPickX').addEventListener('click', closeAppPicker);
if ($('appPickCancel')) $('appPickCancel').addEventListener('click', closeAppPicker);
if ($('appPickMask')) $('appPickMask').addEventListener('mousedown', (e)=>{ if (e.target === $('appPickMask')) closeAppPicker(); });
if ($('appPickRefresh')) $('appPickRefresh').addEventListener('click', ()=>loadAppPicker(true));
if ($('appPickSearch')){
  $('appPickSearch').addEventListener('input', ()=>{
    const clr = $('appPickSearchClear');
    if (clr) clr.hidden = !$('appPickSearch').value;
    renderAppPicker();
  });
}
if ($('appPickSearchClear')) $('appPickSearchClear').addEventListener('click', ()=>{
  const inp = $('appPickSearch');
  if (inp){ inp.value = ''; inp.focus(); }
  $('appPickSearchClear').hidden = true;
  renderAppPicker();
});
if ($('appPickList')) $('appPickList').addEventListener('click', (e)=>{
  const row = e.target.closest('.app-pick-row');
  if (!row) return;
  const pkg = row.dataset.pkg || '';
  const inp = $('appDataPkg');
  if (inp){
    inp.value = pkg;
    try { inp.dispatchEvent(new Event('input', { bubbles:true })); } catch(err){}
  }
  closeAppPicker();
  if (inp) try { inp.focus(); } catch(err){}
});
document.addEventListener('keydown', (e)=>{
  if (e.key === 'Escape'){
    const mask = $('appPickMask');
    if (mask && !mask.hidden) closeAppPicker();
  }
});
if ($('appDataBackup')) $('appDataBackup').addEventListener('click', async ()=>{
  const pkg = ($('appDataPkg').value || '').trim();
  if (!/^[A-Za-z0-9_]+(\.[A-Za-z0-9_]+)+$/.test(pkg)){ toast('请输入有效的应用包名', 'err'); $('appDataPkg').focus(); return; }
  const dir = ($('backupDir').value || '').trim();
  const r = await api('app_data_backup', { serial: SERIAL, pkg, dir: dir || undefined });
  if (r.ok){ toast('应用数据备份已开始：' + pkg, 'ok'); startJobsTimer(); pollJobs(); }
  else toast(r.error || '无法开始应用数据备份', 'err');
});
if ($('appDataRestore')) $('appDataRestore').addEventListener('click', async ()=>{
  const pkg = ($('appDataPkg').value || '').trim();
  if (!/^[A-Za-z0-9_]+(\.[A-Za-z0-9_]+)+$/.test(pkg)){ toast('请输入有效的应用包名', 'err'); $('appDataPkg').focus(); return; }
  const pf = await fetch('/pickfile', { cache:'no-store' }).then((x)=>x.json()).catch(()=>({ok:0}));
  if (!pf || !pf.ok || !pf.path) return;
  if (!window.confirm('将把应用数据备份：\n' + pf.path + '\n恢复到应用 ' + pkg + '（/data/data/' + pkg + '）。\n\n此操作会覆盖该应用现有数据，建议先备份当前数据。是否继续？')) return;
  const r = await api('app_data_restore', { serial: SERIAL, pkg, image: pf.path });
  if (r.ok){ toast('应用数据恢复已开始：' + pkg, 'ok'); startJobsTimer(); pollJobs(); }
  else toast(r.error || '无法开始应用数据恢复', 'err');
});
$('partBody').addEventListener('click', async (e)=>{
  const rb = e.target.closest('[data-part-restore]');
  if (rb && S.partData){
    const p = (S.partData.partitions || [])[+rb.dataset.partRestore];
    if (!p) return;
    const pf = await fetch('/pickfile', { cache:'no-store' }).then((x)=>x.json()).catch(()=>({ok:0}));
    if (!pf || !pf.ok || !pf.path) return;
    if (!window.confirm('将把镜像：\n' + pf.path + '\n写入分区 ' + p.name + '（' + p.dev + '）。\n\n此操作会覆盖该分区，镜像不匹配可能导致设备无法启动，请确认电源充足且镜像匹配。是否继续？')) return;
    const r = await api('restore_start', { serial: SERIAL, name: p.name, dev: p.dev, image: pf.path });
    if (r.ok){ toast('还原任务已开始：' + p.name, 'ok'); startJobsTimer(); pollJobs(); }
    else toast(r.error || '无法开始还原', 'err');
    return;
  }
  const btn = e.target.closest('[data-part]');
  if (!btn || !S.partData) return;
  const p = (S.partData.partitions || [])[+btn.dataset.part];
  if (!p) return;
  startBackup(p.name, p.dev, p.size);
});
const onCopyableDblclick = async (e)=>{
  const sp = e.target.closest('.copyable');
  if (!sp) return;
  const val = sp.dataset.copy || '';
  if (!val) return;
  if (await copyTextSafe(val)) toast('已复制' + (sp.dataset.copyLabel || ''), 'ok');
  else toast('复制失败', 'err');
};
if ($('partBody')) $('partBody').addEventListener('dblclick', onCopyableDblclick);
if ($('ovEmmc')) $('ovEmmc').addEventListener('dblclick', onCopyableDblclick);
function stopJobsTimer(){ clearInterval(S.jobsTimer); S.jobsTimer = 0; }
function startJobsTimer(){
  stopJobsTimer();
  if (S.parentSuspended) return;
  S.jobsTimer = setInterval(()=>{ if (S.tab === 'partitions' && !S.parentSuspended) pollJobs(); }, 800);
}
async function pollJobs(){
  const r = await api('jobs', {});
  if (!r.ok) return;
  const jobs = (r.jobs || []).slice().sort((a, b)=>(b.started || 0) - (a.started || 0));
  const now = Date.now();
  const jobCard = $('jobCard');
  if (jobCard) jobCard.hidden = !jobs.length;
  if (!jobs.length){
    $('jobList').innerHTML = '';
    return;
  }
  $('jobList').innerHTML = jobs.map((j)=>{
    const tr = S.jobTrack[j.id] || { done: j.done, t: now, speed: 0 };
    const dt = (now - tr.t) / 1000;
    let speed = tr.speed;
    if (j.state === 'running' && dt >= 0.25){
      const inst = Math.max(0, (j.done - tr.done) / dt);
      speed = tr.speed ? tr.speed * 0.6 + inst * 0.4 : inst;
      S.jobTrack[j.id] = { done: j.done, t: now, speed };
    } else if (!S.jobTrack[j.id]) {
      S.jobTrack[j.id] = { done: j.done, t: now, speed: 0 };
    }
    const pct = j.total ? Math.min(100, j.done / j.total * 100) : 0;
    const stateTxt = j.state === 'running' ? '进行中' : (j.state === 'done' ? '已完成' : (j.state === 'canceled' ? '已取消' : '失败'));
    const cls = j.state === 'done' ? 'green' : (j.state === 'running' ? 'blue' : 'red');
    const barCls = j.state === 'error' ? 'bad' : '';
    const dir = (j.path || '').replace(/[\\/][^\\/]*$/, '');
    return '<div class="adb-job">' +
      '<div class="adb-job-head"><span class="adb-job-name">' + esc(j.name) + '</span><span class="adb-tag ' + cls + '">' + stateTxt + '</span>' +
      '<span class="adb-sub">' + esc(j.serial) + ' · ' + esc(j.dev) + '</span><span class="adb-spacer"></span>' +
      (j.state === 'running' ? '<button class="adb-btn small danger" data-jobcancel="' + esc(j.id) + '" type="button">取消</button>' : '') +
      (j.state === 'done' ? '<button class="adb-btn small" data-jobopen="' + esc(dir) + '" type="button">打开目录</button>' : '') +
      '</div>' +
      '<div class="adb-job-stat"><span>' + fmtBytes(j.done) + ' / ' + fmtBytes(j.total) + '（' + pct.toFixed(1) + '%）</span><span>' + (j.state === 'running' ? fmtSpeed(speed) : '') + '</span></div>' +
      progressBar(pct, barCls) +
      '<div class="adb-job-path">' + esc(j.path) + '</div>' +
      (j.error ? '<div class="adb-sub" style="color:var(--red)">' + esc(j.error) + '</div>' : '') +
      '</div>';
  }).join('');
}
$('jobList').addEventListener('click', async (e)=>{
  const c = e.target.closest('[data-jobcancel]');
  if (c){
    const r = await api('backup_cancel', { id: c.dataset.jobcancel });
    if (r.ok) toast('正在取消任务…', 'ok'); else toast(r.error || '取消失败', 'err');
    return;
  }
  const o = e.target.closest('[data-jobopen]');
  if (o){ fetch('/openfolder?path=' + encodeURIComponent(o.dataset.jobopen)).catch(()=>{}); }
});

document.querySelectorAll('[data-reboot]').forEach((b)=>{
  b.addEventListener('click', async ()=>{
    const mode = b.dataset.reboot;
    const label = b.textContent.trim();
    const poweroff = mode === 'poweroff';
    const title = poweroff ? '关机' : '重启设备';
    if (!(await confirmDlg(title, '确定执行「' + label + '」？\n设备会立即断开 ADB 连接并' + (poweroff ? '关机。' : '重启。'), poweroff ? '确定关机' : '确定重启', true))) return;
    const r = await api('reboot', { serial: SERIAL, mode });
    if (r.ok){ toast(r.msg || (poweroff ? '关机指令已发送' : '重启指令已发送'), 'ok'); setOnline(false); }
    else toast(r.error || r.msg || '发送失败', 'err');
  });
});

const shellState = { term: null, fit: null, ws: null, opened: false, ro: null, retry: 0, timer: 0, manual: false, syncPending: '' };
function syncAdbShellInput(d){
  if (typeof d !== 'string' || !d) return;
  const st = shellState;
  if (st.ws && st.ws.readyState === 1){
    try { st.ws.send(JSON.stringify({ t:'in', d })); } catch(e){}
    return;
  }
  st.syncPending = (st.syncPending || '') + d;
  if (S.online) connectAdbShellInFrame();
}
function syncAdbShellNotifyParent(d){
  try {
    if (!d || !window.parent || window.parent === window) return;
    if (typeof window.parent.__adbShellSyncInput === 'function') window.parent.__adbShellSyncInput(SERIAL, d);
  } catch(e){}
}
function setShellState(txt, cls){
  const el = $('shellState');
  if (el){ el.textContent = txt; el.classList.toggle('adb-shell-on', cls === 'on'); }
}
function connectAdbShellInFrame(){
  const st = shellState;
  if (st.ws && (st.ws.readyState === 0 || st.ws.readyState === 1)) return;
  setShellState('正在连接…');
  const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
  const ws = new WebSocket(proto + '//' + location.host + '/adb/shell/ws?serial=' + encodeURIComponent(SERIAL));
  st.ws = ws;
  ws.onopen = ()=>{
    if (st.ws !== ws) return;
    st.retry = 0;
    st.manual = false;
    setShellState('已连接', 'on');
    try { st.term.focus(); } catch(e){}
    requestAdbIme('en');
    if (st.syncPending){
      const pending = st.syncPending;
      st.syncPending = '';
      try { ws.send(JSON.stringify({ t:'in', d: pending })); } catch(e){}
    }
  };
  ws.onmessage = (ev)=>{
    if (st.ws !== ws) return;
    let m; try { m = JSON.parse(ev.data); } catch(e){ return; }
    if (m.t === 'out'){ if (st.term){ const raw = String(m.d || ''); if (!st.hlState) st.hlState = { list:[] }; st.term.write(window.__adbHlRender ? window.__adbHlRender(raw, st.hlState) : raw); syncShellScrollbar(); } }
    else if (m.t === 'exit'){ if (st.term) st.term.write('\r\n\x1b[2m[ADB Shell 已退出]\x1b[0m\r\n'); setShellState('已退出'); }
  };
  ws.onerror = ()=>{};
  ws.onclose = ()=>{
    if (st.ws !== ws) return;
    st.ws = null;
    if (st.manual || !S.online || st.timer) return;
    if (st.retry < 6){
      st.retry++;
      const wait = Math.min(6000, 600 * Math.pow(1.7, st.retry - 1));
      setShellState('正在重连…');
      if (st.term && st.retry === 1) st.term.write('\r\n\x1b[2m[连接中断，正在自动重连…]\x1b[0m\r\n');
      st.timer = setTimeout(()=>{
        st.timer = 0;
        if (S.online) connectAdbShellInFrame();
      }, wait);
      return;
    }
    setShellState('已断开');
    if (st.term) st.term.write('\r\n\x1b[2m[连接已断开，点击「重连」重新连接]\x1b[0m\r\n');
  };
}
function initShellTab(){
  const st = shellState;
  if (!st.opened){
    const host = $('shellTerm');
    if (!host || typeof Terminal === 'undefined'){ setShellState('终端组件不可用'); return; }
    const term = new Terminal({
      cursorBlink: true, fontSize: 13,
      fontFamily: '"Cascadia Mono","JetBrains Mono",Consolas,"Courier New",monospace',
      theme: adbShellTheme(),
      scrollback: 3000
    });
    const fit = (typeof FitAddon !== 'undefined') ? new FitAddon.FitAddon() : null;
    if (fit) term.loadAddon(fit);
    term.open(host);
    term.onData((d)=>{
      if (st.ws && st.ws.readyState === 1) st.ws.send(JSON.stringify({ t:'in', d }));
      syncAdbShellNotifyParent(d);
    });
    try { term.onSelectionChange(()=>{ if (S.tab === 'shell') syncShellCopyFab(); }); } catch(e){}
    try {
      term.attachCustomKeyEventHandler((ev)=>{
        if (ev.type === 'keydown' && (ev.ctrlKey || ev.metaKey) && ev.shiftKey && (ev.key === 'C' || ev.key === 'c')){
          if (term.hasSelection && term.hasSelection()){ shellCopySelection(); return false; }
        }
        return true;
      });
    } catch(e){}
    st.term = term; st.fit = fit; st.opened = true;
    bindAdbTermPointer('shell', term, host);
    try {
      if (window.ResizeObserver){
        st.ro = new ResizeObserver(()=>{ if (S.tab === 'shell'){ try { if (st.fit) st.fit.fit(); } catch(e){} } });
        st.ro.observe(host);
      }
    } catch(e){}
    connectAdbShellInFrame();
  }
  requestAnimationFrame(()=>{ try { if (st.fit) st.fit.fit(); } catch(e){} try { if (st.term) st.term.focus(); } catch(e){} requestAdbIme('en'); syncShellCopyFab(); scheduleAdbTermFit(); });
}
function enterShellTab(){ requestAdbIme('en'); initShellTab(); }
function syncShellScrollbar(){
  if (S.parentSuspended) return;
  const host = $('shellTerm');
  if (!host) return;
  const st = shellState;
  const can = !!(st.term && st.term.buffer && st.term.buffer.active && st.term.buffer.active.length > st.term.rows);
  const capTop = $('shellCapTop');
  const capEnd = $('shellCapEnd');
  if (capTop) capTop.hidden = !can;
  if (capEnd) capEnd.hidden = !can;
  const vp = host.querySelector('.xterm-viewport');
  if (!vp) return;
  const on = vp.scrollHeight > vp.clientHeight + 1;
  if (vp.classList.contains('has-sb') !== on) vp.classList.toggle('has-sb', on);
}
if ($('shellCapTop')) $('shellCapTop').addEventListener('pointerdown', (e)=>{
  e.preventDefault(); e.stopPropagation();
  try { shellState.term && shellState.term.scrollToTop(); } catch(err){}
});
if ($('shellCapEnd')) $('shellCapEnd').addEventListener('pointerdown', (e)=>{
  e.preventDefault(); e.stopPropagation();
  try { shellState.term && shellState.term.scrollToBottom(); } catch(err){}
});
setInterval(syncShellScrollbar, 300);
if ($('shellReconnect')) $('shellReconnect').addEventListener('click', ()=>{
  try {
    shellState.manual = true;
    shellState.retry = 0;
    if (shellState.timer){ clearTimeout(shellState.timer); shellState.timer = 0; }
    if (shellState.ws){ const w = shellState.ws; shellState.ws = null; w.onclose = null; w.close(); }
  } catch(e){}
  connectAdbShellInFrame();
});
if ($('shellClear')) $('shellClear').addEventListener('click', ()=>{
  const t = shellState.term;
  if (!t) return;
  try { t.clear(); } catch(e){}
});
if ($('shellCopy')) $('shellCopy').addEventListener('click', async ()=>{
  const t = shellState.term;
  if (!t) return;
  let text = '';
  try { text = t.getSelection() || ''; } catch(e){}
  if (!text){
    try {
      const buf = t.buffer.active;
      const lines = [];
      for (let i = 0; i < buf.length; i++){
        const ln = buf.getLine(i);
        if (ln) lines.push(ln.translateToString(true));
      }
      text = lines.join('\n').replace(/\n+$/, '');
    } catch(e){}
  }
  if (!text) return;
  try { await navigator.clipboard.writeText(text); toast('已复制', 'ok'); } catch(e){ toast('复制失败', 'err'); }
});

const ADB_QUICK_CMDS = [
  ['当前前台应用', 'dumpsys activity activities | grep -E "mResumedActivity|topResumedActivity"'],
  ['屏幕分辨率', 'wm size'],
  ['屏幕密度', 'wm density'],
  ['设备型号', 'getprop ro.product.model'],
  ['系统版本', 'getprop ro.build.version.release'],
  ['电池状态', 'dumpsys battery | head -12'],
  ['内存占用', 'cat /proc/meminfo | head -6'],
  ['存储占用', 'df -h /data'],
  ['按键 返回', 'input keyevent 4'],
  ['按键 主页', 'input keyevent 3'],
  ['按键 菜单', 'input keyevent 82'],
  ['点亮屏幕', 'input keyevent 224'],
  ['当前时区', 'getprop persist.sys.timezone'],
  ['最近任务', 'dumpsys activity recents | head -20'],
];
const ADB_HIST_KEY = 'onlylink.adb.cmdhistory';
const ADB_QC_KEY = 'onlylink.adb.quickcmds';
let qcManage = false;
let qcEditIdx = -1;
let qcAdding = false;

function shellHistory(){
  try { return (JSON.parse(localStorage.getItem(ADB_HIST_KEY) || '[]') || []).filter((x)=>typeof x === 'string'); } catch(e){ return []; }
}
function shellHistPush(cmd){
  const c = String(cmd || '').trim();
  if (!c) return;
  let h = shellHistory().filter((x)=>x !== c);
  h.unshift(c);
  if (h.length > 60) h = h.slice(0, 60);
  try { localStorage.setItem(ADB_HIST_KEY, JSON.stringify(h)); } catch(e){}
}
function quickCmdsRaw(){
  try {
    const raw = JSON.parse(localStorage.getItem(ADB_QC_KEY) || 'null');
    if (Array.isArray(raw)) return raw.filter((x)=>x && typeof x.cmd === 'string').map((x)=>({ name:String(x.name || ''), cmd:String(x.cmd) }));
  } catch(e){}
  return ADB_QUICK_CMDS.map(([name, cmd])=>({ name, cmd }));
}
function quickCmdsSave(list){
  try { localStorage.setItem(ADB_QC_KEY, JSON.stringify(list)); } catch(e){}
}
function shellSend(cmd){
  const st = shellState;
  if (!st.ws || st.ws.readyState !== 1){ toast('Shell 未连接', 'err'); return false; }
  const payload = String(cmd) + '\r';
  st.ws.send(JSON.stringify({ t:'in', d: payload }));
  syncAdbShellNotifyParent(payload);
  return true;
}
function shellCopySelection(){
  const t = shellState.term;
  if (!t) return;
  let text = '';
  try { text = t.getSelection() || ''; } catch(e){}
  if (!text) return;
  navigator.clipboard.writeText(text).then(()=>toast('已复制', 'ok')).catch(()=>toast('复制失败', 'err'));
  try { t.clearSelection(); } catch(e){}
  syncShellCopyFab();
}
const adbActiveEdge = { shell:'end', local:'end' };
const adbPointerDown = { shell:null, local:null };
let adbSelDrag = null;
function adbSelUi(kind){
  if (kind === 'shell'){
    return { term:shellState.term, fab:$('shellCopyFab'), handles:$('shellSelHandles'), start:$('shellSelStart'), end:$('shellSelEnd') };
  }
  return { term:localState.term, fab:$('localCopyFab'), handles:$('localSelHandles'), start:$('localSelStart'), end:$('localSelEnd') };
}
function adbSyncForKind(kind){
  if (kind === 'shell') syncShellCopyFab();
  else syncLocalCopyFab();
}
function adbLastSelectedCell(term, end){
  if (end.x >= term.cols) return { x:Math.max(0, term.cols - 1), y:end.y };
  if (end.x > 0) return { x:end.x - 1, y:end.y };
  return { x:Math.max(0, term.cols - 1), y:Math.max(0, end.y - 1) };
}
function adbCellAfter(term, cell){
  return { x:Math.min(term.cols, cell.x + 1), y:cell.y };
}
function adbCellCompare(a, b){
  return (a.y - b.y) || (a.x - b.x);
}
function adbTermSelectionBounds(term){
  try {
    if (!term || !term.element || !term.cols || !term.rows) return null;
    const screen = term.element.querySelector('.xterm-screen');
    if (!screen) return null;
    const r = screen.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    const cw = r.width / term.cols, ch = r.height / term.rows;
    const pos = term.getSelectionPosition && term.getSelectionPosition();
    if (!pos || !pos.start || !pos.end) return null;
    const endCell = adbLastSelectedCell(term, pos.end);
    const vpY = (term.buffer && term.buffer.active && term.buffer.active.viewportY) || 0;
    const topLine = Math.min(pos.start.y, endCell.y) - vpY;
    const bottomLine = Math.max(pos.start.y, endCell.y) - vpY;
    if (bottomLine < 0 || topLine > term.rows - 1) return null;
    const top = Math.max(0, topLine);
    const bottom = Math.min(term.rows - 1, bottomLine);
    const leftCol = Math.max(0, Math.min(pos.start.x, endCell.x));
    const rightCol = Math.min(term.cols, Math.max(pos.start.x, endCell.x) + 1);
    return {
      left: r.left + leftCol * cw,
      right: r.left + rightCol * cw,
      top: r.top + top * ch,
      bottom: r.top + (bottom + 1) * ch,
      screenLeft: r.left,
      screenTop: r.top,
      screenBottom: r.bottom,
      cw: cw,
      ch: ch,
      vpY: vpY,
      startCell: { x:pos.start.x, y:pos.start.y },
      endCell: endCell
    };
  } catch(e){ return null; }
}
function adbTermCellAtPoint(term, clientX, clientY){
  const screen = term.element && term.element.querySelector('.xterm-screen');
  if (!screen || !term.cols || !term.rows) return null;
  const r = screen.getBoundingClientRect();
  if (!r.width || !r.height) return null;
  const cw = r.width / term.cols, ch = r.height / term.rows;
  const vpY = (term.buffer && term.buffer.active && term.buffer.active.viewportY) || 0;
  const col = Math.max(0, Math.min(term.cols - 1, Math.floor((clientX - r.left) / cw)));
  const row = Math.max(0, Math.min(term.rows - 1, Math.floor((clientY - r.top) / ch)));
  return { x:col, y:row + vpY };
}
function adbSetActiveEdgeFromPoint(kind, clientX, clientY){
  const ui = adbSelUi(kind);
  const term = ui.term;
  if (!term) return;
  const b = adbTermSelectionBounds(term);
  if (!b) return;
  const sx = b.screenLeft + (b.startCell.x + 0.5) * b.cw;
  const sy = b.screenTop + (b.startCell.y - b.vpY + 0.5) * b.ch;
  const ex = b.screenLeft + (b.endCell.x + 0.5) * b.cw;
  const ey = b.screenTop + (b.endCell.y - b.vpY + 0.5) * b.ch;
  const ds = (clientX - sx) * (clientX - sx) + (clientY - sy) * (clientY - sy);
  const de = (clientX - ex) * (clientX - ex) + (clientY - ey) * (clientY - ey);
  adbActiveEdge[kind] = ds <= de ? 'start' : 'end';
}
function adbUpdateSelectionDrag(clientX, clientY){
  const drag = adbSelDrag;
  if (!drag) return;
  const term = drag.term;
  const cell = adbTermCellAtPoint(term, clientX, clientY);
  if (!cell) return;
  let start, end;
  if (drag.edge === 'start'){
    const fixedLast = adbLastSelectedCell(term, drag.end);
    if (adbCellCompare(cell, fixedLast) <= 0){
      start = cell;
      end = drag.end;
    } else {
      start = fixedLast;
      end = adbCellAfter(term, cell);
    }
  } else {
    if (adbCellCompare(cell, drag.start) >= 0){
      start = drag.start;
      end = adbCellAfter(term, cell);
    } else {
      start = cell;
      end = adbCellAfter(term, drag.start);
    }
  }
  const len = term.cols * (end.y - start.y) + (end.x - start.x);
  if (len <= 0) return;
  try { term.select(start.x, start.y, len); } catch(e){}
  adbSyncForKind(drag.kind);
}
function adbStartSelectionDrag(e, kind, edge){
  if (!e || e.button !== 0) return;
  const ui = adbSelUi(kind);
  const term = ui.term;
  if (!term) return;
  const pos = term.getSelectionPosition && term.getSelectionPosition();
  if (!pos || !pos.start || !pos.end) return;
  e.preventDefault();
  e.stopPropagation();
  adbSelDrag = { kind, term, edge, start:pos.start, end:pos.end };
  adbActiveEdge[kind] = edge;
  try { e.currentTarget.setPointerCapture(e.pointerId); } catch(err){}
  document.body.classList.add('term-sel-dragging');
  if (ui.fab) ui.fab.hidden = true;
  adbUpdateSelectionDrag(e.clientX, e.clientY);
}
function adbEndSelectionDrag(e){
  const drag = adbSelDrag;
  if (!drag) return;
  if (e && e.clientX !== undefined) adbUpdateSelectionDrag(e.clientX, e.clientY);
  adbSelDrag = null;
  document.body.classList.remove('term-sel-dragging');
  adbSyncForKind(drag.kind);
}
function syncAdbTermCopyUi(kind){
  const ui = adbSelUi(kind);
  const term = ui.term, fab = ui.fab;
  if (!fab) return;
  const visible = S.tab === kind && term && term.element && term.element.isConnected && term.element.offsetParent;
  let has = false;
  try { has = !!(visible && term.hasSelection && term.hasSelection()); } catch(e){}
  if (!has){
    fab.hidden = true;
    if (ui.handles) ui.handles.hidden = true;
    return;
  }
  const b = adbTermSelectionBounds(term);
  if (!b){
    fab.hidden = true;
    if (ui.handles) ui.handles.hidden = true;
    return;
  }
  if (ui.handles){
    ui.handles.hidden = false;
    const place = (node, x, y)=>{
      if (!node) return;
      node.style.left = Math.round(x - 6.5) + 'px';
      node.style.top = Math.round(y + (b.ch - 24) / 2) + 'px';
    };
    place(ui.start, b.left + 3, b.top);
    place(ui.end, b.right - 3, b.bottom - b.ch);
  }
  if (adbSelDrag && adbSelDrag.kind === kind){ fab.hidden = true; return; }
  const active = adbActiveEdge[kind] === 'start' ? 'start' : 'end';
  const cell = active === 'start' ? b.startCell : b.endCell;
  const cellLeft = b.screenLeft + cell.x * b.cw;
  const cellRight = cellLeft + b.cw;
  const cellTop = b.screenTop + (cell.y - b.vpY) * b.ch;
  const cellBottom = cellTop + b.ch;
  fab.hidden = false;
  const fw = fab.offsetWidth || 44, fh = fab.offsetHeight || 24;
  let left, top;
  if (active === 'start'){
    left = cellLeft + 6;
    top = cellTop - fh - 6;
  } else {
    left = cellRight - fw - 6;
    top = cellBottom + 6;
    if (top + fh > b.screenBottom - 2){
      top = cellTop - fh - 6;
      if (top < 8) top = Math.max(8, b.top - fh - 6);
    }
  }
  left = Math.max(8, Math.min(window.innerWidth - fw - 8, left));
  top = Math.max(8, Math.min(window.innerHeight - fh - 8, top));
  fab.style.left = Math.round(left) + 'px';
  fab.style.top = Math.round(top) + 'px';
}
function syncShellCopyFab(){
  syncAdbTermCopyUi('shell');
}
function bindAdbTermPointer(kind, term, host){
  if (!host) return;
  host.addEventListener('pointerdown', (e)=>{
    if (e.button !== 0) return;
    if (e.target && e.target.closest && e.target.closest('.term-sel-handle, .adb-shell-copyfab')) return;
    adbPointerDown[kind] = { id:e.pointerId, x:e.clientX, y:e.clientY };
  }, true);
}
function bindAdbSelectionUi(){
  [['shell',$('shellSelStart')],['shell',$('shellSelEnd')],['local',$('localSelStart')],['local',$('localSelEnd')]].forEach(([kind,node])=>{
    if (!node) return;
    node.addEventListener('pointerdown', (e)=>adbStartSelectionDrag(e, kind, node.dataset.edge));
  });
  document.addEventListener('pointermove', (e)=>{
    ['shell','local'].forEach((kind)=>{
      const d = adbPointerDown[kind];
      if (!d || d.id !== e.pointerId) return;
      if (Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y) > 2) d.moved = true;
      if (d.moved){
        adbSetActiveEdgeFromPoint(kind, e.clientX, e.clientY);
        adbSyncForKind(kind);
      }
    });
    if (!adbSelDrag) return;
    e.preventDefault();
    adbUpdateSelectionDrag(e.clientX, e.clientY);
  }, { passive:false });
  const finishPointer = (e)=>{
    ['shell','local'].forEach((kind)=>{
      const d = adbPointerDown[kind];
      if (!d || d.id !== e.pointerId) return;
      adbPointerDown[kind] = null;
      adbSetActiveEdgeFromPoint(kind, e.clientX, e.clientY);
      adbSyncForKind(kind);
    });
    if (adbSelDrag) adbEndSelectionDrag(e);
  };
  document.addEventListener('pointerup', finishPointer);
  document.addEventListener('pointercancel', (e)=>{
    ['shell','local'].forEach((kind)=>{ if (adbPointerDown[kind] && adbPointerDown[kind].id === e.pointerId) adbPointerDown[kind] = null; });
    if (adbSelDrag) adbEndSelectionDrag(e);
  });
  window.addEventListener('resize', ()=>{
    if (adbSelDrag){ adbEndSelectionDrag(); return; }
    adbSyncForKind('shell');
    adbSyncForKind('local');
  });
}
function closeCmdPop(){
  const pop = $('shellCmdPop');
  if (pop){ pop.hidden = true; pop.dataset.mode = ''; }
  qcManage = false;
  qcEditIdx = -1;
  qcAdding = false;
}
function qcRowEditor(it, i, isAdd){
  const idx = isAdd ? '新' : String(i + 1).padStart(2, '0');
  return '<div class="adb-qc editing' + (isAdd ? ' adding' : '') + '" data-i="' + (isAdd ? -1 : i) + '">' +
    '<span class="adb-qc-idx">' + idx + '</span>' +
    '<input class="adb-qc-in" data-k="name" spellcheck="false" autocomplete="off" placeholder="名称（可选）" value="' + esc(it.name) + '" />' +
    '<input class="adb-qc-in mono" data-k="cmd" spellcheck="false" autocomplete="off" placeholder="命令，例如：wm size" value="' + esc(it.cmd) + '" />' +
    '<span class="adb-qc-acts">' +
      '<button class="adb-qc-btn ok" data-qcok="1" type="button" title="保存">✓</button>' +
      '<button class="adb-qc-btn" data-qccancel="1" type="button" title="取消">✕</button>' +
    '</span></div>';
}
function qcRowItem(it, i){
  const name = String(it.name || '').trim();
  return '<div class="adb-qc' + (qcManage ? ' managing' : '') + '" data-i="' + i + '" data-cmd="' + esc(it.cmd) + '">' +
    '<span class="adb-qc-idx">' + String(i + 1).padStart(2, '0') + '</span>' +
    '<span class="adb-qc-note">' + (name ? esc(name) : '<span class="empty">未命名</span>') + '</span>' +
    '<span class="adb-qc-cmd">' + esc(it.cmd) + '</span>' +
    '<span class="adb-qc-acts">' +
      '<button class="adb-qc-btn" data-qcedit="1" type="button" title="编辑">✎</button>' +
      '<button class="adb-qc-btn del" data-qcdel="1" type="button" title="删除">✕</button>' +
    '</span></div>';
}
function renderQuickList(pop){
  const list = quickCmdsRaw();
  let rows = list.map((it, i)=>qcEditIdx === i ? qcRowEditor(it, i, false) : qcRowItem(it, i)).join('');
  if (qcAdding) rows = qcRowEditor({ name:'', cmd:'' }, -1, true) + rows;
  if (!list.length && !qcAdding) rows = '<div class="adp-empty">还没有快捷命令，点右侧「＋ 添加」新建</div>';
  pop.innerHTML =
    '<div class="pop-head"><span>快捷命令</span><div class="pop-head-actions">' +
      '<button class="adb-btn small' + (qcManage ? ' on' : '') + '" id="shellQcManage" type="button">' + (qcManage ? '完成' : '管理') + '</button>' +
      '<button class="adb-btn small" id="shellQcAdd" type="button">＋ 添加</button>' +
    '</div></div>' +
    '<div class="adb-cmd-cols"><span>序号</span><span>名称</span><span>命令</span><span></span></div>' +
    '<div class="adb-cmd-body">' + rows + '</div>';
  const mg = $('shellQcManage');
  if (mg) mg.addEventListener('click', (e)=>{
    e.stopPropagation();
    if (qcEditIdx >= 0 || qcAdding){ qcEditIdx = -1; qcAdding = false; }
    qcManage = !qcManage;
    renderQuickList(pop);
  });
  const add = $('shellQcAdd');
  if (add) add.addEventListener('click', (e)=>{
    e.stopPropagation();
    qcAdding = true;
    qcEditIdx = -1;
    renderQuickList(pop);
    const inp = pop.querySelector('.adb-qc.editing.adding [data-k="name"]');
    if (inp) inp.focus();
  });
  pop.querySelectorAll('.adb-qc').forEach((row)=>{
    const idx = Number(row.dataset.i);
    const editing = row.classList.contains('editing');
    if (editing){
      const ok = row.querySelector('[data-qcok]');
      const cancel = row.querySelector('[data-qccancel]');
      const save = ()=>{
        const val = (k)=>{ const n = row.querySelector('[data-k="' + k + '"]'); return n ? n.value : ''; };
        const cmd = val('cmd').trim();
        if (!cmd){ const n = row.querySelector('[data-k="cmd"]'); if (n) n.focus(); return; }
        const name = val('name').trim();
        const list2 = quickCmdsRaw();
        if (idx >= 0 && idx < list2.length) list2[idx] = { name, cmd };
        else list2.unshift({ name, cmd });
        quickCmdsSave(list2);
        qcEditIdx = -1;
        qcAdding = false;
        renderQuickList(pop);
      };
      if (ok) ok.addEventListener('click', (e)=>{ e.stopPropagation(); save(); });
      if (cancel) cancel.addEventListener('click', (e)=>{
        e.stopPropagation();
        qcEditIdx = -1;
        qcAdding = false;
        renderQuickList(pop);
      });
      row.querySelectorAll('.adb-qc-in').forEach((inp)=>{
        inp.addEventListener('keydown', (e)=>{
          if (e.key === 'Enter'){ e.preventDefault(); e.stopPropagation(); save(); }
          else if (e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); qcEditIdx = -1; qcAdding = false; renderQuickList(pop); }
        });
      });
      return;
    }
    const ed = row.querySelector('[data-qcedit]');
    if (ed) ed.addEventListener('click', (e)=>{
      e.stopPropagation();
      qcEditIdx = idx;
      qcAdding = false;
      renderQuickList(pop);
      const inp = pop.querySelector('.adb-qc.editing [data-k="cmd"]');
      if (inp) inp.focus();
    });
    const del = row.querySelector('[data-qcdel]');
    if (del) del.addEventListener('click', (e)=>{
      e.stopPropagation();
      const list2 = quickCmdsRaw().filter((_, i2)=>i2 !== idx);
      quickCmdsSave(list2);
      qcEditIdx = -1;
      renderQuickList(pop);
    });
    row.addEventListener('click', ()=>{
      if (qcManage || qcEditIdx >= 0 || qcAdding) return;
      const c = row.dataset.cmd || '';
      if (shellSend(c)){ shellHistPush(c); const inp = $('shellCmdInput'); if (inp) inp.value = ''; }
      closeCmdPop();
    });
  });
}
function renderHistList(pop){
  const h = shellHistory();
  pop.innerHTML =
    '<div class="pop-head"><span>历史命令</span><button class="adb-btn small" id="shellHistClear" type="button">清空</button></div>' +
    '<div class="adb-cmd-body">' +
      (h.length ? h.map((c)=>'<div class="adb-cmd-row" data-fill="' + esc(c) + '"><span class="cm">' + esc(c) + '</span></div>').join('') : '<div class="adp-empty">暂无历史命令</div>') +
    '</div>';
  pop.querySelectorAll('[data-fill]').forEach((row)=>{
    row.addEventListener('click', ()=>{
      const inp = $('shellCmdInput');
      if (inp){ inp.value = row.dataset.fill; inp.focus(); }
      closeCmdPop();
    });
  });
  const clr = $('shellHistClear');
  if (clr) clr.addEventListener('click', (e)=>{
    e.stopPropagation();
    try { localStorage.removeItem(ADB_HIST_KEY); } catch(e2){}
    renderHistList(pop);
  });
}
function renderCmdPop(mode){
  const pop = $('shellCmdPop');
  if (!pop) return;
  if (!pop.hidden && pop.dataset.mode === mode && !qcAdding && qcEditIdx < 0){ closeCmdPop(); return; }
  pop.dataset.mode = mode;
  pop.hidden = false;
  if (mode === 'quick') renderQuickList(pop);
  else renderHistList(pop);
}
if ($('shellCmdQuick')) $('shellCmdQuick').addEventListener('click', (e)=>{ e.stopPropagation(); renderCmdPop('quick'); });
if ($('shellCmdHist')) $('shellCmdHist').addEventListener('click', (e)=>{ e.stopPropagation(); renderCmdPop('hist'); });
let shellCmdHistPos = -1;
let shellCmdHistDraft = '';
if ($('shellCmdInput')){
  const inp = $('shellCmdInput');
  inp.addEventListener('input', ()=>{ shellCmdHistPos = -1; shellCmdHistDraft = inp.value; });
  inp.addEventListener('keydown', (e)=>{
    const h = shellHistory();
    if (e.key === 'ArrowUp'){
      if (!h.length) return;
      e.preventDefault();
      if (shellCmdHistPos < 0) shellCmdHistDraft = inp.value;
      shellCmdHistPos = Math.min(h.length - 1, shellCmdHistPos + 1);
      inp.value = h[shellCmdHistPos];
      inp.setSelectionRange(inp.value.length, inp.value.length);
      return;
    }
    if (e.key === 'ArrowDown'){
      if (shellCmdHistPos < 0) return;
      e.preventDefault();
      shellCmdHistPos--;
      inp.value = shellCmdHistPos < 0 ? shellCmdHistDraft : (h[shellCmdHistPos] || '');
      inp.setSelectionRange(inp.value.length, inp.value.length);
      return;
    }
    if (e.key === 'Escape'){ closeCmdPop(); return; }
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const v = inp.value;
    if (!v.trim()) return;
    if (shellSend(v)){ shellHistPush(v); inp.value = ''; shellCmdHistPos = -1; shellCmdHistDraft = ''; closeCmdPop(); }
  });
}
if ($('shellCopyFab')) $('shellCopyFab').addEventListener('mousedown', (e)=>{ e.preventDefault(); });
if ($('shellCopyFab')) $('shellCopyFab').addEventListener('click', (e)=>{ e.stopPropagation(); shellCopySelection(); });
document.addEventListener('mousedown', (e)=>{
  const pop = $('shellCmdPop');
  if (!pop || pop.hidden) return;
  if (pop.contains(e.target)) return;
  if (e.target === $('shellCmdQuick') || e.target === $('shellCmdHist')) return;
  closeCmdPop();
});

const localState = { term: null, fit: null, ws: null, opened: false, ro: null, retry: 0, timer: 0, manual: false };
function setLocalState(txt, cls){
  const el = $('localState');
  if (el){ el.textContent = txt; el.classList.toggle('adb-shell-on', cls === 'on'); }
}
function localWsUrl(){
  const cols = (localState.term && localState.term.cols) || 120;
  const rows = (localState.term && localState.term.rows) || 30;
  const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
  return proto + '//' + location.host + '/local/shell/ws?cols=' + cols + '&rows=' + rows;
}
function sendLocalResize(){
  const st = localState;
  try { if (st.fit) st.fit.fit(); } catch(e){}
  try {
    if (st.term && st.ws && st.ws.readyState === 1) st.ws.send(JSON.stringify({ t:'resize', cols:st.term.cols, rows:st.term.rows }));
  } catch(e){}
}
function connectLocalShell(){
  const st = localState;
  if (st.ws && (st.ws.readyState === 0 || st.ws.readyState === 1)) return;
  setLocalState('正在连接…');
  const ws = new WebSocket(localWsUrl());
  st.ws = ws;
  ws.onopen = ()=>{
    if (st.ws !== ws) return;
    st.retry = 0;
    st.manual = false;
    setLocalState('已连接', 'on');
    sendLocalResize();
    try { st.term.focus(); } catch(e){}
    requestAdbIme('en');
  };
  ws.onmessage = (ev)=>{
    if (st.ws !== ws) return;
    let m; try { m = JSON.parse(ev.data); } catch(e){ return; }
    if (m.t === 'out'){
      if (st.term){
        const raw = String(m.d || '');
        if (!st.hlState) st.hlState = { list:[] };
        st.term.write(window.__adbHlRender ? window.__adbHlRender(raw, st.hlState) : raw);
        syncLocalScrollbar();
      }
    } else if (m.t === 'exit'){
      if (st.term) st.term.write('\r\n\x1b[2m[本地终端已退出]\x1b[0m\r\n');
      setLocalState('已退出');
    }
  };
  ws.onerror = ()=>{};
  ws.onclose = ()=>{
    if (st.ws !== ws) return;
    st.ws = null;
    if (st.manual || st.timer) return;
    if (st.retry < 6){
      st.retry++;
      const wait = Math.min(6000, 600 * Math.pow(1.7, st.retry - 1));
      setLocalState('正在重连…');
      if (st.term && st.retry === 1) st.term.write('\r\n\x1b[2m[连接中断，正在自动重连…]\x1b[0m\r\n');
      st.timer = setTimeout(()=>{
        st.timer = 0;
        connectLocalShell();
      }, wait);
      return;
    }
    setLocalState('已断开');
    if (st.term) st.term.write('\r\n\x1b[2m[连接已断开，点击「重连」重新连接]\x1b[0m\r\n');
  };
}
function initLocalTab(){
  const st = localState;
  if (!st.opened){
    const host = $('localTerm');
    if (!host || typeof Terminal === 'undefined'){ setLocalState('终端组件不可用'); return; }
    const term = new Terminal({
      cursorBlink: true, fontSize: 13,
      fontFamily: '"Cascadia Mono","JetBrains Mono",Consolas,"Courier New",monospace',
      theme: adbShellTheme(),
      scrollback: 3000
    });
    const fit = (typeof FitAddon !== 'undefined') ? new FitAddon.FitAddon() : null;
    if (fit) term.loadAddon(fit);
    term.open(host);
    term.onData((d)=>{ if (st.ws && st.ws.readyState === 1) st.ws.send(JSON.stringify({ t:'in', d })); });
    try { term.onSelectionChange(()=>{ if (S.tab === 'local') syncLocalCopyFab(); }); } catch(e){}
    try {
      term.attachCustomKeyEventHandler((ev)=>{
        if (ev.type === 'keydown' && (ev.ctrlKey || ev.metaKey) && ev.shiftKey && (ev.key === 'C' || ev.key === 'c')){
          if (term.hasSelection && term.hasSelection()){ localCopySelection(); return false; }
        }
        return true;
      });
    } catch(e){}
    st.term = term; st.fit = fit; st.opened = true;
    bindAdbTermPointer('local', term, host);
    try {
      if (window.ResizeObserver){
        st.ro = new ResizeObserver(()=>{ if (S.tab === 'local') sendLocalResize(); });
        st.ro.observe(host);
      }
    } catch(e){}
    requestAnimationFrame(()=>{
      try { if (st.fit) st.fit.fit(); } catch(e){}
      connectLocalShell();
      try { if (st.term) st.term.focus(); } catch(e){}
      requestAdbIme('en');
      syncLocalCopyFab();
    });
    return;
  }
  requestAnimationFrame(()=>{
    try { if (st.fit) st.fit.fit(); } catch(e){}
    sendLocalResize();
    try { if (st.term) st.term.focus(); } catch(e){}
    requestAdbIme('en');
    syncLocalCopyFab();
    scheduleAdbTermFit();
  });
}
function enterLocalTab(){ requestAdbIme('en'); initLocalTab(); }
function syncLocalScrollbar(){
  if (S.parentSuspended) return;
  const host = $('localTerm');
  if (!host) return;
  const st = localState;
  const can = !!(st.term && st.term.buffer && st.term.buffer.active && st.term.buffer.active.length > st.term.rows);
  const capTop = $('localCapTop');
  const capEnd = $('localCapEnd');
  if (capTop) capTop.hidden = !can;
  if (capEnd) capEnd.hidden = !can;
  const vp = host.querySelector('.xterm-viewport');
  if (!vp) return;
  const on = vp.scrollHeight > vp.clientHeight + 1;
  if (vp.classList.contains('has-sb') !== on) vp.classList.toggle('has-sb', on);
}
if ($('localCapTop')) $('localCapTop').addEventListener('pointerdown', (e)=>{
  e.preventDefault(); e.stopPropagation();
  try { localState.term && localState.term.scrollToTop(); } catch(err){}
});
if ($('localCapEnd')) $('localCapEnd').addEventListener('pointerdown', (e)=>{
  e.preventDefault(); e.stopPropagation();
  try { localState.term && localState.term.scrollToBottom(); } catch(err){}
});
setInterval(syncLocalScrollbar, 300);
if ($('localReconnect')) $('localReconnect').addEventListener('click', ()=>{
  try {
    localState.manual = true;
    localState.retry = 0;
    if (localState.timer){ clearTimeout(localState.timer); localState.timer = 0; }
    if (localState.ws){ const w = localState.ws; localState.ws = null; w.onclose = null; w.close(); }
  } catch(e){}
  connectLocalShell();
});
if ($('localClear')) $('localClear').addEventListener('click', ()=>{
  const t = localState.term;
  if (!t) return;
  try { t.clear(); } catch(e){}
});
if ($('localCopy')) $('localCopy').addEventListener('click', async ()=>{
  const t = localState.term;
  if (!t) return;
  let text = '';
  try { text = t.getSelection() || ''; } catch(e){}
  if (!text){
    try {
      const buf = t.buffer.active;
      const lines = [];
      for (let i = 0; i < buf.length; i++){
        const ln = buf.getLine(i);
        if (ln) lines.push(ln.translateToString(true));
      }
      text = lines.join('\n').replace(/\n+$/, '');
    } catch(e){}
  }
  if (!text) return;
  try { await navigator.clipboard.writeText(text); toast('已复制', 'ok'); } catch(e){ toast('复制失败', 'err'); }
});

const LOCAL_QUICK_CMDS = [
  ['当前目录', 'Get-Location'],
  ['查看目录', 'Get-ChildItem'],
  ['网络配置', 'ipconfig'],
  ['连通性测试', 'ping -n 4 www.baidu.com'],
  ['当前用户', 'whoami'],
  ['环境变量', 'Get-ChildItem Env:'],
  ['进程列表', 'Get-Process | Sort-Object CPU -Descending | Select-Object -First 20'],
  ['监听端口', 'Get-NetTCPConnection -State Listen | Select-Object LocalAddress,LocalPort,OwningProcess'],
  ['磁盘空间', 'Get-PSDrive -PSProvider FileSystem'],
  ['清屏', 'Clear-Host'],
];
const LOCAL_HIST_KEY = 'onlylink.local.cmdhistory';
const LOCAL_QC_KEY = 'onlylink.local.quickcmds';
let lqcManage = false;
let lqcEditIdx = -1;
let lqcAdding = false;

function localHistory(){
  try { return (JSON.parse(localStorage.getItem(LOCAL_HIST_KEY) || '[]') || []).filter((x)=>typeof x === 'string'); } catch(e){ return []; }
}
function localHistPush(cmd){
  const c = String(cmd || '').trim();
  if (!c) return;
  let h = localHistory().filter((x)=>x !== c);
  h.unshift(c);
  if (h.length > 60) h = h.slice(0, 60);
  try { localStorage.setItem(LOCAL_HIST_KEY, JSON.stringify(h)); } catch(e){}
}
function localQuickCmdsRaw(){
  try {
    const raw = JSON.parse(localStorage.getItem(LOCAL_QC_KEY) || 'null');
    if (Array.isArray(raw)) return raw.filter((x)=>x && typeof x.cmd === 'string').map((x)=>({ name:String(x.name || ''), cmd:String(x.cmd) }));
  } catch(e){}
  return LOCAL_QUICK_CMDS.map(([name, cmd])=>({ name, cmd }));
}
function localQuickCmdsSave(list){
  try { localStorage.setItem(LOCAL_QC_KEY, JSON.stringify(list)); } catch(e){}
}
function localSend(cmd){
  const st = localState;
  if (!st.ws || st.ws.readyState !== 1){ toast('本地终端未连接', 'err'); return false; }
  st.ws.send(JSON.stringify({ t:'in', d: String(cmd) + '\r' }));
  return true;
}
function readAdbClipboardText(){
  return new Promise((resolve)=>{
    let done = false;
    const finish = (v)=>{ if (done) return; done = true; resolve(String(v || '')); };
    try {
      const xhr = new XMLHttpRequest();
      xhr.open('GET', '/readclipboard?ts=' + Date.now(), true);
      xhr.timeout = 1500;
      xhr.onload = ()=>{
        try {
          const j = JSON.parse(xhr.responseText || '{}');
          finish(j && j.ok ? j.text : '');
        } catch(e){ finish(''); }
      };
      xhr.onerror = ()=>finish('');
      xhr.ontimeout = ()=>finish('');
      xhr.send(null);
    } catch(e){ finish(''); }
  });
}
function adbPasteIntoTerm(kind, text){
  const st = kind === 'shell' ? shellState : localState;
  const term = st.term;
  const raw = String(text == null ? '' : text);
  if (!raw) return false;
  if (!term) return false;
  if (!st.ws || st.ws.readyState !== 1){
    toast(kind === 'shell' ? 'Shell 未连接' : '本地终端未连接', 'err');
    return false;
  }
  const normalized = raw.replace(/\r\n/g, '\r').replace(/\n/g, '\r');
  try { term.clearSelection(); } catch(e){}
  try { const gs = window.getSelection(); if (gs && gs.rangeCount) gs.removeAllRanges(); } catch(e){}
  try {
    st.ws.send(JSON.stringify({ t:'in', d: normalized }));
    try { term.clearSelection(); } catch(e){}
    try { term.focus(); } catch(e){}
    return true;
  } catch(e){
    toast('粘贴失败', 'err');
    return false;
  }
}
function bindAdbTerminalContext(kind, host){
  if (!host) return;
  host.addEventListener('contextmenu', (e)=>{
    e.preventDefault();
    e.stopPropagation();
    closeCmdPop();
    closeLocalCmdPop();
    const st = kind === 'shell' ? shellState : localState;
    try { if (st.term) st.term.focus(); } catch(err){}
    readAdbClipboardText().then((txt)=>{
      if (!txt){
        try { if (navigator.clipboard && navigator.clipboard.readText){ navigator.clipboard.readText().then((t2)=>{ if (t2) adbPasteIntoTerm(kind, t2); else toast('剪贴板为空或不是文本', 'err'); }).catch(()=>toast('剪贴板为空或不是文本', 'err')); return; } } catch(err){}
        toast('剪贴板为空或不是文本', 'err');
        return;
      }
      adbPasteIntoTerm(kind, txt);
    });
  });
}
function localCopySelection(){
  const t = localState.term;
  if (!t) return;
  let text = '';
  try { text = t.getSelection() || ''; } catch(e){}
  if (!text) return;
  navigator.clipboard.writeText(text).then(()=>toast('已复制', 'ok')).catch(()=>toast('复制失败', 'err'));
  try { t.clearSelection(); } catch(e){}
  syncLocalCopyFab();
}
function syncLocalCopyFab(){
  syncAdbTermCopyUi('local');
}
function closeLocalCmdPop(){
  const pop = $('localCmdPop');
  if (pop){ pop.hidden = true; pop.dataset.mode = ''; }
  lqcManage = false;
  lqcEditIdx = -1;
  lqcAdding = false;
}
function lqcRowEditor(it, i, isAdd){
  const idx = isAdd ? '新' : String(i + 1).padStart(2, '0');
  return '<div class="adb-qc editing' + (isAdd ? ' adding' : '') + '" data-i="' + (isAdd ? -1 : i) + '">' +
    '<span class="adb-qc-idx">' + idx + '</span>' +
    '<input class="adb-qc-in" data-k="name" spellcheck="false" autocomplete="off" placeholder="名称（可选）" value="' + esc(it.name) + '" />' +
    '<input class="adb-qc-in mono" data-k="cmd" spellcheck="false" autocomplete="off" placeholder="命令，例如：Get-ChildItem" value="' + esc(it.cmd) + '" />' +
    '<span class="adb-qc-acts">' +
      '<button class="adb-qc-btn ok" data-qcok="1" type="button" title="保存">✓</button>' +
      '<button class="adb-qc-btn" data-qccancel="1" type="button" title="取消">✕</button>' +
    '</span></div>';
}
function lqcRowItem(it, i){
  const name = String(it.name || '').trim();
  return '<div class="adb-qc' + (lqcManage ? ' managing' : '') + '" data-i="' + i + '" data-cmd="' + esc(it.cmd) + '">' +
    '<span class="adb-qc-idx">' + String(i + 1).padStart(2, '0') + '</span>' +
    '<span class="adb-qc-note">' + (name ? esc(name) : '<span class="empty">未命名</span>') + '</span>' +
    '<span class="adb-qc-cmd">' + esc(it.cmd) + '</span>' +
    '<span class="adb-qc-acts">' +
      '<button class="adb-qc-btn" data-qcedit="1" type="button" title="编辑">✎</button>' +
      '<button class="adb-qc-btn del" data-qcdel="1" type="button" title="删除">✕</button>' +
    '</span></div>';
}
function renderLocalQuickList(pop){
  const list = localQuickCmdsRaw();
  let rows = list.map((it, i)=>lqcEditIdx === i ? lqcRowEditor(it, i, false) : lqcRowItem(it, i)).join('');
  if (lqcAdding) rows = lqcRowEditor({ name:'', cmd:'' }, -1, true) + rows;
  if (!list.length && !lqcAdding) rows = '<div class="adp-empty">还没有快捷命令，点右侧「＋ 添加」新建</div>';
  pop.innerHTML =
    '<div class="pop-head"><span>快捷命令</span><div class="pop-head-actions">' +
      '<button class="adb-btn small' + (lqcManage ? ' on' : '') + '" id="localQcManage" type="button">' + (lqcManage ? '完成' : '管理') + '</button>' +
      '<button class="adb-btn small" id="localQcAdd" type="button">＋ 添加</button>' +
    '</div></div>' +
    '<div class="adb-cmd-cols"><span>序号</span><span>名称</span><span>命令</span><span></span></div>' +
    '<div class="adb-cmd-body">' + rows + '</div>';
  const mg = $('localQcManage');
  if (mg) mg.addEventListener('click', (e)=>{
    e.stopPropagation();
    if (lqcEditIdx >= 0 || lqcAdding){ lqcEditIdx = -1; lqcAdding = false; }
    lqcManage = !lqcManage;
    renderLocalQuickList(pop);
  });
  const add = $('localQcAdd');
  if (add) add.addEventListener('click', (e)=>{
    e.stopPropagation();
    lqcAdding = true;
    lqcEditIdx = -1;
    renderLocalQuickList(pop);
    const inp = pop.querySelector('.adb-qc.editing.adding [data-k="name"]');
    if (inp) inp.focus();
  });
  pop.querySelectorAll('.adb-qc').forEach((row)=>{
    const idx = Number(row.dataset.i);
    const editing = row.classList.contains('editing');
    if (editing){
      const ok = row.querySelector('[data-qcok]');
      const cancel = row.querySelector('[data-qccancel]');
      const save = ()=>{
        const val = (k)=>{ const n = row.querySelector('[data-k="' + k + '"]'); return n ? n.value : ''; };
        const cmd = val('cmd').trim();
        if (!cmd){ const n = row.querySelector('[data-k="cmd"]'); if (n) n.focus(); return; }
        const name = val('name').trim();
        const list2 = localQuickCmdsRaw();
        if (idx >= 0 && idx < list2.length) list2[idx] = { name, cmd };
        else list2.unshift({ name, cmd });
        localQuickCmdsSave(list2);
        lqcEditIdx = -1;
        lqcAdding = false;
        renderLocalQuickList(pop);
      };
      if (ok) ok.addEventListener('click', (e)=>{ e.stopPropagation(); save(); });
      if (cancel) cancel.addEventListener('click', (e)=>{
        e.stopPropagation();
        lqcEditIdx = -1;
        lqcAdding = false;
        renderLocalQuickList(pop);
      });
      row.querySelectorAll('.adb-qc-in').forEach((inp)=>{
        inp.addEventListener('keydown', (e)=>{
          if (e.key === 'Enter'){ e.preventDefault(); e.stopPropagation(); save(); }
          else if (e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); lqcEditIdx = -1; lqcAdding = false; renderLocalQuickList(pop); }
        });
      });
      return;
    }
    const ed = row.querySelector('[data-qcedit]');
    if (ed) ed.addEventListener('click', (e)=>{
      e.stopPropagation();
      lqcEditIdx = idx;
      lqcAdding = false;
      renderLocalQuickList(pop);
      const inp = pop.querySelector('.adb-qc.editing [data-k="cmd"]');
      if (inp) inp.focus();
    });
    const del = row.querySelector('[data-qcdel]');
    if (del) del.addEventListener('click', (e)=>{
      e.stopPropagation();
      const list2 = localQuickCmdsRaw().filter((_, i2)=>i2 !== idx);
      localQuickCmdsSave(list2);
      lqcEditIdx = -1;
      renderLocalQuickList(pop);
    });
    row.addEventListener('click', ()=>{
      if (lqcManage || lqcEditIdx >= 0 || lqcAdding) return;
      const c = row.dataset.cmd || '';
      if (localSend(c)){ localHistPush(c); const inp = $('localCmdInput'); if (inp) inp.value = ''; }
      closeLocalCmdPop();
    });
  });
}
function renderLocalHistList(pop){
  const h = localHistory();
  pop.innerHTML =
    '<div class="pop-head"><span>历史命令</span><button class="adb-btn small" id="localHistClear" type="button">清空</button></div>' +
    '<div class="adb-cmd-body">' +
      (h.length ? h.map((c)=>'<div class="adb-cmd-row" data-fill="' + esc(c) + '"><span class="cm">' + esc(c) + '</span></div>').join('') : '<div class="adp-empty">暂无历史命令</div>') +
    '</div>';
  pop.querySelectorAll('[data-fill]').forEach((row)=>{
    row.addEventListener('click', ()=>{
      const inp = $('localCmdInput');
      if (inp){ inp.value = row.dataset.fill; inp.focus(); }
      closeLocalCmdPop();
    });
  });
  const clr = $('localHistClear');
  if (clr) clr.addEventListener('click', (e)=>{
    e.stopPropagation();
    try { localStorage.removeItem(LOCAL_HIST_KEY); } catch(e2){}
    renderLocalHistList(pop);
  });
}
function renderLocalCmdPop(mode){
  const pop = $('localCmdPop');
  if (!pop) return;
  if (!pop.hidden && pop.dataset.mode === mode && !lqcAdding && lqcEditIdx < 0){ closeLocalCmdPop(); return; }
  closeCmdPop();
  pop.dataset.mode = mode;
  pop.hidden = false;
  if (mode === 'quick') renderLocalQuickList(pop);
  else renderLocalHistList(pop);
}
if ($('localCmdQuick')) $('localCmdQuick').addEventListener('click', (e)=>{ e.stopPropagation(); renderLocalCmdPop('quick'); });
if ($('localCmdHist')) $('localCmdHist').addEventListener('click', (e)=>{ e.stopPropagation(); renderLocalCmdPop('hist'); });
let localCmdHistPos = -1;
let localCmdHistDraft = '';
if ($('localCmdInput')){
  const inp = $('localCmdInput');
  inp.addEventListener('input', ()=>{ localCmdHistPos = -1; localCmdHistDraft = inp.value; });
  inp.addEventListener('keydown', (e)=>{
    const h = localHistory();
    if (e.key === 'ArrowUp'){
      if (!h.length) return;
      e.preventDefault();
      if (localCmdHistPos < 0) localCmdHistDraft = inp.value;
      localCmdHistPos = Math.min(h.length - 1, localCmdHistPos + 1);
      inp.value = h[localCmdHistPos];
      inp.setSelectionRange(inp.value.length, inp.value.length);
      return;
    }
    if (e.key === 'ArrowDown'){
      if (localCmdHistPos < 0) return;
      e.preventDefault();
      localCmdHistPos--;
      inp.value = localCmdHistPos < 0 ? localCmdHistDraft : (h[localCmdHistPos] || '');
      inp.setSelectionRange(inp.value.length, inp.value.length);
      return;
    }
    if (e.key === 'Escape'){ closeLocalCmdPop(); return; }
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const v = inp.value;
    if (!v.trim()) return;
    if (localSend(v)){ localHistPush(v); inp.value = ''; localCmdHistPos = -1; localCmdHistDraft = ''; closeLocalCmdPop(); }
  });
}
if ($('localCopyFab')) $('localCopyFab').addEventListener('mousedown', (e)=>{ e.preventDefault(); });
if ($('localCopyFab')) $('localCopyFab').addEventListener('click', (e)=>{ e.stopPropagation(); localCopySelection(); });
document.addEventListener('mousedown', (e)=>{
  const pop = $('localCmdPop');
  if (!pop || pop.hidden) return;
  if (pop.contains(e.target)) return;
  if (e.target === $('localCmdQuick') || e.target === $('localCmdHist')) return;
  closeLocalCmdPop();
});

$('scCancel').addEventListener('click', ()=>{ $('scrcpyMask').hidden = true; });
$('scX').addEventListener('click', ()=>{ $('scrcpyMask').hidden = true; });
$('scrcpyMask').addEventListener('mousedown', (e)=>{ if (e.target === $('scrcpyMask')) $('scrcpyMask').hidden = true; });
$('scStart').addEventListener('click', async ()=>{
  const maxSize = +$('scMaxSize').value || 0;
  const mbps = parseFloat($('scQuality').value) || 20;
  const bitrate = Math.round(mbps * 1000000);
  $('scrcpyMask').hidden = true;
  const r = await api('scrcpy_start', { serial: SERIAL, maxSize: maxSize || undefined, bitrate, stayAwake: $('scStayAwake').checked, turnScreenOff: $('scScreenOff').checked, audio: $('scAudio') ? $('scAudio').checked : true });
  if (r.ok){
    if (S.tab === 'remote'){ startScrcpyPolling(); syncScrcpyStatus(); }
  } else toast(r.error || '启动失败', 'err');
});

(function bindLogScrollKeys(){
  const lw = $('logWrap');
  if (!lw) return;
  let hovered = false;
  lw.addEventListener('pointerenter', ()=>{ hovered = true; });
  lw.addEventListener('pointerleave', ()=>{ hovered = false; });
  document.addEventListener('keydown', (e)=>{
    if (e.key !== 'Home' && e.key !== 'End') return;
    if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
    const t = e.target;
    if (t && t.closest && t.closest('input,textarea,select,[contenteditable],.ol-select-menu')) return;
    const inside = !!(t && lw.contains(t));
    if (!(hovered || inside)) return;
    if (!lw.scrollHeight || lw.scrollHeight <= lw.clientHeight + 1) return;
    e.preventDefault();
    e.stopPropagation();
    lw.scrollTop = e.key === 'Home' ? 0 : lw.scrollHeight;
  }, true);
})();
if ($('logRefresh')) $('logRefresh').addEventListener('click', ()=>loadLogcat(true));
if ($('logLevel')) $('logLevel').addEventListener('change', ()=>renderLogcat(true));
if ($('logTag')) $('logTag').addEventListener('input', ()=>renderLogcat(true));
if ($('logSearch')) $('logSearch').addEventListener('input', ()=>renderLogcat(true));
if ($('logAuto')) $('logAuto').addEventListener('change', ()=>{ if ($('logAuto').checked && S.tab === 'logcat') loadLogcat(true); });
if ($('logClear')) $('logClear').addEventListener('click', async ()=>{
  const r = await api('logcat_clear', { serial: SERIAL });
  S.logcat.items = [];
  S.logcat.last = '';
  S.logcat.lastTime = '';
  S.logcat.renderedRows = [];
  S.logcat.renderedKey = '';
  renderLogcat();
  if (r && r.ok) toast('已清空日志缓冲', 'ok');
  else toast((r && (r.error || r.msg)) || '清空失败', 'err');
});
if ($('logSave')) $('logSave').addEventListener('click', async ()=>{
  if (!S.logcat.items.length){ toast('暂无日志可保存'); return; }
  const pf = await fetch('/pickfolder').then((x)=>x.json()).catch(()=>({ok:0}));
  if (!pf || !pf.ok || !pf.path) return;
  const text = S.logcat.items.map((x)=>x.raw).join('\r\n');
  const r = await api('logcat_save', { serial: SERIAL, text, dir: pf.path });
  if (r && r.ok) toast('已保存到 ' + r.path, 'ok');
  else toast((r && r.error) || '保存失败', 'err');
});

document.querySelectorAll('select.adb-select').forEach((sel)=>{
  if (sel.dataset.olEnhanced) return;
  sel.addEventListener('mousedown', (e)=>{ e.preventDefault(); });
  sel.addEventListener('click', (e)=>{
    e.preventDefault();
    e.stopPropagation();
    if (ctxMenuEl && ctxMenuEl._ownerSel === sel){ hideCtxMenu(); return; }
    const cur = sel.value;
    const items = Array.from(sel.options).map((o)=>({
      label: (o.value === cur ? '✓  ' : '     ') + o.textContent.trim(),
      onClick: ()=>{
        if (sel.value === o.value) return;
        sel.value = o.value;
        sel.dispatchEvent(new Event('change', { bubbles:true }));
      }
    }));
    const r = sel.getBoundingClientRect();
    showCtxMenu(r.left, r.bottom + 4, items);
    if (ctxMenuEl) ctxMenuEl._ownerSel = sel;
  });
  sel.addEventListener('keydown', (e)=>{ if (e.key === 'Escape') hideCtxMenu(); });
});

bindAdbTerminalContext('shell', $('shellTerm'));
bindAdbTerminalContext('local', $('localTerm'));
window.addEventListener('resize', scheduleAdbTermFit);
bindAdbSelectionUi();
renderResOptions(-1);
renderQualityOptions();
loadCover();
loadWmSize();
loadInfo();
if (!S.parentSuspended){
  loadForeground();
  startFgTimer();
  pollOnline();
}
setInterval(pollOnline, 4000);
(function initAdbTools(){
  if (!$('fwdRefresh')) return;
  let fwdRules = [];
  async function adbPickFile(init){
    try {
      const r = await fetch('/pickfile?init=' + encodeURIComponent(init || ''), {cache:'no-store'});
      const j = await r.json();
      return j.path || '';
    } catch(e){ return ''; }
  }
  function fwdDir(){ return $('fwdDir') && $('fwdDir').value === 'reverse' ? 'reverse' : 'forward'; }
  function renderFwdRules(rules, msg){
    fwdRules = Array.isArray(rules) ? rules : [];
    const dir = fwdDir();
    $('fwdStatus').textContent = (msg || ((dir === 'forward' ? 'forward' : 'reverse') + ' 规则 ' + fwdRules.length + ' 条'));
    if (!fwdRules.length){
      $('fwdList').innerHTML = '<div class="adb-empty">暂无端口规则</div>';
      return;
    }
    $('fwdList').innerHTML = fwdRules.map((x, i)=>`<div class="adb-tools-item"><span class="mono" title="${esc(String(x))}">${esc(String(x))}</span><button class="adb-btn small" type="button" data-fwd-del="${i}">删除</button></div>`).join('');
  }
  async function loadFwdRules(){
    $('fwdStatus').textContent = '正在读取 ' + fwdDir() + ' 规则…';
    const r = await api(fwdDir(), {serial:SERIAL, mode:'list'});
    if (!r || !r.ok){
      fwdRules = (r && Array.isArray(r.rules)) ? r.rules : [];
      renderFwdRules(fwdRules);
      $('fwdStatus').textContent = (r && r.error) || '读取失败';
      return;
    }
    renderFwdRules(r.rules || []);
  }
  $('fwdDir').addEventListener('change', loadFwdRules);
  $('fwdRefresh').addEventListener('click', loadFwdRules);
  $('fwdAdd').addEventListener('click', async ()=>{
    const lport = ($('fwdLocal').value || '').trim();
    const rport = ($('fwdRemote').value || '').trim();
    if (!lport || !rport){ toast('请填写本地端口和设备端口，例如 tcp:8080', 'err'); return; }
    const dir = fwdDir();
    $('fwdStatus').textContent = '正在添加 ' + dir + ' 规则…';
    const r = await api(dir, {serial:SERIAL, mode:'add', lport, rport});
    if (r && r.ok){
      renderFwdRules(r.rules || [], '已添加 ' + dir + '：' + lport + ' → ' + rport);
      toast('端口转发已添加', 'ok');
    } else {
      if (r && Array.isArray(r.rules)) fwdRules = r.rules;
      $('fwdStatus').textContent = (r && r.error) || '添加失败';
      toast((r && r.error) || '添加失败', 'err');
    }
  });
  $('fwdClear').addEventListener('click', async ()=>{
    if (!fwdRules.length){ toast('当前没有可清空的规则', 'err'); return; }
    const ok = await confirmDlg('清空端口转发', '确定清空当前 ' + fwdDir() + ' 的全部规则？', '清空', true);
    if (!ok) return;
    const r = await api(fwdDir(), {serial:SERIAL, mode:'remove_all'});
    if (r && r.ok){
      renderFwdRules(r.rules || [], '已清空 ' + fwdDir() + ' 规则');
      toast('已清空端口转发规则', 'ok');
    } else {
      $('fwdStatus').textContent = (r && r.error) || '清空失败';
      toast((r && r.error) || '清空失败', 'err');
    }
  });
  $('fwdList').addEventListener('click', async (e)=>{
    const btn = e.target.closest('[data-fwd-del]');
    if (!btn) return;
    const idx = parseInt(btn.dataset.fwdDel, 10);
    const rule = fwdRules[idx];
    if (!rule) return;
    const toks = String(rule).trim().split(/\s+/);
    const spec = toks[1] || String(rule).trim();
    const r = await api(fwdDir(), {serial:SERIAL, mode:'remove', spec});
    if (r && r.ok){
      renderFwdRules(r.rules || [], '已移除规则 ' + spec);
      toast('已移除 ' + spec, 'ok');
    } else {
      $('fwdStatus').textContent = (r && r.error) || '移除失败';
      toast((r && r.error) || '移除失败', 'err');
    }
  });

  function updateFbHints(){
    const op = $('fbOp').value;
    const a1 = $('fbArg1'), a2 = $('fbArg2');
    const need1 = ['flash','getvar','oem','set-active'].includes(op);
    a1.disabled = !need1;
    a2.disabled = op !== 'flash';
    $('fbBrowse').disabled = op !== 'flash';
    if (op === 'flash'){ a1.placeholder = '分区名，如 boot'; a2.placeholder = '镜像文件路径'; }
    else if (op === 'getvar'){ a1.placeholder = '变量名，留空读取全部'; a2.placeholder = '仅 flash 使用'; }
    else if (op === 'oem'){ a1.placeholder = 'OEM 子命令，如 edl'; a2.placeholder = '仅 flash 使用'; }
    else if (op === 'set-active'){ a1.placeholder = '槽位 a / b'; a2.placeholder = '仅 flash 使用'; }
    else { a1.placeholder = '分区 / 变量 / 槽位 / OEM 参数'; a2.placeholder = '镜像文件路径（flash 使用）'; }
  }
  $('fbOp').addEventListener('change', updateFbHints);
  updateFbHints();
  $('fbBrowse').addEventListener('click', async ()=>{
    const p = await adbPickFile($('fbArg2').value || '');
    if (p) $('fbArg2').value = p;
  });
  function renderFbDevices(items){
    const list = $('edlList');
    if (!items || !items.length){ list.hidden = true; list.innerHTML = ''; return; }
    list.hidden = false;
    list.innerHTML = items.map(x=>{
      const serial = String(x.serial || '');
      const desc = [x.state, x.desc].filter(Boolean).join(' · ');
      return `<div class="adb-tools-item"><span class="mono">${esc(serial)}</span><span class="adb-sub">${esc(desc)}</span><button class="adb-btn small" type="button" data-fb-use="${esc(serial)}">使用</button></div>`;
    }).join('');
  }
  $('edlList').addEventListener('click', (e)=>{
    const btn = e.target.closest('[data-fb-use]');
    if (!btn) return;
    $('fbSerial').value = btn.dataset.fbUse || '';
    toast('已填入序列号：' + btn.dataset.fbUse, 'ok');
  });
  async function loadFastbootDevices(){
    const r = await api('fastboot', {op:'devices', exe:($('fbExe').value || '').trim()});
    if (r && r.ok){
      const items = Array.isArray(r.items) ? r.items : [];
      $('fbStatus').textContent = 'fastboot devices · ' + items.length + ' 台设备' + (r.exe ? ' · ' + r.exe : '');
      renderFbDevices(items);
      $('fbOut').hidden = true;
    } else {
      $('fbStatus').textContent = (r && r.error) || '查询失败';
      toast((r && r.error) || '查询失败', 'err');
    }
  }
  $('fbRun').addEventListener('click', async ()=>{
    const op = $('fbOp').value;
    if (op === 'devices'){ loadFastbootDevices(); return; }
    if (op === 'flash' && !($('fbArg2').value || '').trim()){
      toast('请选择要刷写的镜像文件', 'err');
      $('fbArg2').focus();
      return;
    }
    const payload = {
      op,
      serial: ($('fbSerial').value || '').trim() || SERIAL,
      exe: ($('fbExe').value || '').trim()
    };
    const a1 = ($('fbArg1').value || '').trim();
    const a2 = ($('fbArg2').value || '').trim();
    if (op === 'flash'){ payload.partition = a1; payload.image = a2; }
    else if (op === 'getvar'){ payload.var = a1; }
    else if (op === 'oem'){ payload.arg = a1; }
    else if (op === 'set-active'){ payload.slot = a1; }
    if (['reboot','reboot-bootloader','continue','oem-edl','unlock','flash','oem','set-active'].includes(op) && !payload.serial){
      toast('缺少设备序列号', 'err');
      $('fbSerial').focus();
      return;
    }
    $('fbStatus').textContent = '正在执行 fastboot ' + op + '…';
    $('fbRun').disabled = true;
    const r = await api('fastboot', payload);
    $('fbRun').disabled = false;
    const out = $('fbOut');
    if (r && r.ok){
      $('fbStatus').textContent = 'fastboot ' + op + ' 执行成功' + (r.exe ? ' · ' + r.exe : '');
      const text = (r.msg || '执行成功').trim();
      out.hidden = !text;
      out.textContent = text;
      toast('fastboot 执行成功', 'ok');
    } else {
      $('fbStatus').textContent = 'fastboot ' + op + ' 失败';
      const text = ((r && (r.error || r.msg)) || '执行失败').trim();
      out.hidden = !text;
      out.textContent = text;
      toast('fastboot 执行失败', 'err');
    }
  });
  $('edlScan').addEventListener('click', async ()=>{
    $('fbStatus').textContent = '正在扫描 EDL / 串口 / ADB 启动模式…';
    const r = await api('edl_scan', {});
    if (!r || !r.ok){
      $('fbStatus').textContent = (r && r.error) || '扫描失败';
      toast((r && r.error) || '扫描失败', 'err');
      return;
    }
    const edl = Array.isArray(r.edl) ? r.edl : [];
    const boot = Array.isArray(r.adb_boot) ? r.adb_boot : [];
    const ports = Array.isArray(r.serial_ports) ? r.serial_ports : [];
    const list = $('edlList');
    const rows = [];
    rows.push(`<div class="adb-tools-item"><span class="adb-sub">fastboot</span><span class="mono">${r.fastboot_available ? esc(r.fastboot_exe || '可用') : '未找到 fastboot.exe'}</span></div>`);
    edl.forEach(x=>{
      const meta = [x.product, x.vid && x.pid ? (x.vid + ':' + x.pid) : ''].filter(Boolean).join(' · ');
      rows.push(`<div class="adb-tools-item"><span class="adb-chip ok">EDL</span><span class="mono">${esc(x.port || '')}</span><span class="adb-sub">${esc(meta || 'Qualcomm 9008')}</span></div>`);
    });
    boot.forEach(x=>{
      const serial = String(x.serial || '');
      rows.push(`<div class="adb-tools-item"><span class="adb-chip warn">${esc(x.state || '')}</span><span class="mono">${esc(serial)}</span><span class="adb-sub">${esc(x.desc || '')}</span><button class="adb-btn small" type="button" data-fb-use="${esc(serial)}">使用</button></div>`);
    });
    if (!edl.length && !boot.length) rows.push('<div class="adb-empty">未发现 EDL 9008 串口或 bootloader / recovery / sideload 设备</div>');
    list.hidden = false;
    list.innerHTML = rows.join('');
    $('fbStatus').textContent = '串口 ' + ports.length + ' 个 · EDL ' + edl.length + ' 个 · 启动模式设备 ' + boot.length + ' 个';
  });

  function escAttr(v){ return String(v == null ? '' : v).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
  function apkChip(text, cls){ return `<span class="adb-chip ${cls || ''}">${esc(String(text))}</span>`; }
  function renderApkResult(r){
    const box = $('apkResult');
    if (!r || !r.ok){
      box.innerHTML = r && r.error ? `<div class="adb-empty">${esc(r.error)}</div>` : '';
      return;
    }
    const sig = r.signature || {};
    const dex = r.dex || {};
    const res = r.resources || {};
    const counts = r.component_counts || {};
    const perms = Array.isArray(r.permissions) ? r.permissions : [];
    const feats = Array.isArray(r.features) ? r.features : [];
    const abis = Array.isArray(r.abis) ? r.abis : [];
    const natives = Array.isArray(r.native_libs) ? r.native_libs : [];
    const comps = Array.isArray(r.components) ? r.components : [];
    const launchers = Array.isArray(r.launcher) ? r.launcher : [];
    const badges = [];
    badges.push(sig.signed ? apkChip('已签名' + (sig.scheme ? ' · ' + sig.scheme : ''), 'ok') : apkChip('未签名', 'bad'));
    badges.push(r.debuggable ? apkChip('debuggable', 'warn') : apkChip('不可调试', 'ok'));
    badges.push(r.uses_cleartext_traffic ? apkChip('允许明文流量', 'warn') : apkChip('禁止明文流量', 'ok'));
    if (r.allow_backup) badges.push(apkChip('允许备份', 'warn'));
    badges.push(apkChip('v1 ' + (sig.v1 ? '✓' : '✗')));
    badges.push(apkChip('v2 ' + (sig.v2 ? '✓' : '✗')));
    badges.push(apkChip('v3 ' + (sig.v3 ? '✓' : '✗')));
    const kv = [];
    const addKv = (k, v)=>{ if (v !== undefined && v !== null && v !== '') kv.push(`<dt>${esc(k)}</dt><dd>${esc(String(v))}</dd>`); };
    addKv('文件', r.file_name || r.path);
    addKv('大小', fmtBytesApk(r.size) + (r.uncompressed_size ? '（解压 ' + fmtBytesApk(r.uncompressed_size) + '）' : ''));
    addKv('包名', r.package);
    addKv('应用名', r.label);
    const verText = r.version_name && r.version_code ? (r.version_name + ' (' + r.version_code + ')') : (r.version_name || (r.version_code ? String(r.version_code) : ''));
    addKv('版本', verText);
    addKv('SDK', [r.min_sdk ? 'min ' + r.min_sdk : '', r.target_sdk ? 'target ' + r.target_sdk : '', r.compile_sdk ? 'compile ' + r.compile_sdk : ''].filter(Boolean).join(' · '));
    addKv('架构', abis.length ? abis.join(' · ') : '无 native 库');
    addKv('DEX', (dex.count || 0) + ' 个 · 类 ' + (dex.classes || 0) + ' · 方法 ' + (dex.methods || 0) + ' · 字符串 ' + (dex.strings || 0));
    addKv('组件', 'Activity ' + (counts.activities || 0) + ' · Service ' + (counts.services || 0) + ' · Receiver ' + (counts.receivers || 0) + ' · Provider ' + (counts.providers || 0) + ' · 导出 ' + (counts.exported || 0));
    addKv('启动入口', launchers.length ? launchers.join('\n') : '');
    addKv('权限', perms.length + ' / ' + (r.permission_count || perms.length) + ' 项');
    addKv('Feature', feats.length + ' / ' + (r.feature_count || feats.length) + ' 项');
    addKv('Native 库', natives.length ? natives.length + ' 个' : '');
    addKv('资源', res.has_resources ? fmtBytesApk(res.size || 0) : '无 resources.arsc');
    const sections = [];
    if (perms.length){
      sections.push(`<div class="adb-apk-sec"><h4>权限列表（${perms.length}${r.permission_count && r.permission_count > perms.length ? ' / 共 ' + r.permission_count : ''}）</h4><div class="adb-apk-list"><div class="mono">${perms.map(esc).join('<br>')}</div></div></div>`);
    }
    if (feats.length){
      sections.push(`<div class="adb-apk-sec"><h4>Feature（${feats.length}${r.feature_count && r.feature_count > feats.length ? ' / 共 ' + r.feature_count : ''}）</h4><div class="adb-apk-list"><div class="mono">${feats.map(esc).join('<br>')}</div></div></div>`);
    }
    if (comps.length){
      const rows = comps.map(c=>{
        const flags = [];
        if (c.launcher) flags.push('LAUNCHER');
        if (c.exported) flags.push('exported');
        return `<div class="mono">${esc((c.kind || '') + '  ' + (c.name || '') + (flags.length ? '  [' + flags.join(', ') + ']' : ''))}${c.permission ? '  · ' + esc(c.permission) : ''}</div>`;
      }).join('');
      sections.push(`<div class="adb-apk-sec"><h4>组件列表（显示 ${comps.length} 个）</h4><div class="adb-apk-list">${rows}</div></div>`);
    }
    if (natives.length){
      sections.push(`<div class="adb-apk-sec"><h4>Native 库（${natives.length} 个）</h4><div class="adb-apk-list"><div class="mono">${natives.map(esc).join('<br>')}</div></div></div>`);
    }
    if (sig.v1_files && sig.v1_files.length){
      sections.push(`<div class="adb-apk-sec"><h4>v1 签名文件</h4><div class="adb-apk-list"><div class="mono">${sig.v1_files.map(esc).join('<br>')}</div></div></div>`);
    }
    box.innerHTML = `<div class="adb-chips">${badges.join('')}</div><dl class="adb-kv">${kv.join('')}</dl>${sections.join('')}`;
  }
  function fmtBytesApk(n){
    n = Number(n) || 0;
    if (n < 1024) return n + ' B';
    if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB';
    if (n < 1024 * 1024 * 1024) return (n / 1024 / 1024).toFixed(1) + ' MB';
    return (n / 1024 / 1024 / 1024).toFixed(2) + ' GB';
  }
  $('apkPick').addEventListener('click', async ()=>{
    const p = await adbPickFile($('apkPath').value || '');
    if (p){ $('apkPath').value = p; $('apkRun').click(); }
  });
  $('apkClear').addEventListener('click', ()=>{
    $('apkPath').value = '';
    $('apkStatus').textContent = '—';
    $('apkResult').innerHTML = '';
  });
  $('apkRun').addEventListener('click', async ()=>{
    const path = ($('apkPath').value || '').trim();
    if (!path){ toast('请选择本地 APK 文件', 'err'); $('apkPath').focus(); return; }
    $('apkStatus').textContent = '正在解析 APK…';
    $('apkRun').disabled = true;
    const r = await api('apk_analyze', {path});
    $('apkRun').disabled = false;
    if (!r || !r.ok){
      $('apkStatus').textContent = (r && r.error) || '解析失败';
      renderApkResult(r);
      toast((r && r.error) || '解析失败', 'err');
      return;
    }
    $('apkStatus').textContent = '解析完成 · ' + (r.package || r.file_name || '');
    renderApkResult(r);
    toast('APK 解析完成', 'ok');
  });
  $('apkSignPick').addEventListener('click', async ()=>{
    const p = await adbPickFile($('apkSignPath').value || '');
    if (p){ $('apkSignPath').value = p; $('apkSignOut').value = ''; }
  });
  $('apkSignKsPick').addEventListener('click', async ()=>{
    const p = await adbPickFile($('apkSignKs').value || '');
    if (p) $('apkSignKs').value = p;
  });
  $('apkSignKeygen').addEventListener('click', async ()=>{
    const storePass = ($('apkSignPass').value || '').trim();
    if (storePass.length < 6){ toast('密钥库密码至少 6 位', 'err'); $('apkSignPass').focus(); return; }
    const ks = ($('apkSignKs').value || '').trim();
    $('apkSignStatus').textContent = '正在生成密钥库…';
    const r = await api('apk_keygen', {
      keystore: ks || undefined,
      alias: ($('apkSignAlias').value || '').trim() || 'onlylink',
      store_pass: storePass,
      key_pass: ($('apkSignKeyPass').value || '').trim() || storePass
    });
    if (r && r.ok){
      $('apkSignKs').value = r.path || '';
      $('apkSignStatus').textContent = '密钥库已生成：' + (r.path || '');
      toast('密钥库已生成', 'ok');
    } else {
      $('apkSignStatus').textContent = (r && r.error) || '生成密钥失败';
      toast((r && r.error) || '生成密钥失败', 'err');
    }
  });
  $('apkSignRun').addEventListener('click', async ()=>{
    const path = ($('apkSignPath').value || '').trim();
    const ks = ($('apkSignKs').value || '').trim();
    const pass = ($('apkSignPass').value || '').trim();
    if (!path){ toast('请选择待签名 APK', 'err'); $('apkSignPath').focus(); return; }
    if (!ks){ toast('请选择或生成密钥库', 'err'); $('apkSignKs').focus(); return; }
    if (!pass){ toast('请输入密钥库密码', 'err'); $('apkSignPass').focus(); return; }
    $('apkSignStatus').textContent = '正在签名 APK…';
    $('apkSignRun').disabled = true;
    const r = await api('apk_sign', {
      path,
      out: ($('apkSignOut').value || '').trim() || undefined,
      ks,
      ks_alias: ($('apkSignAlias').value || '').trim() || 'onlylink',
      ks_pass: pass,
      key_pass: ($('apkSignKeyPass').value || '').trim() || pass,
      tool: ($('apkSignTool').value || '').trim() || undefined
    });
    $('apkSignRun').disabled = false;
    if (r && r.ok){
      $('apkSignOut').value = r.path || '';
      $('apkSignStatus').textContent = '签名完成：' + (r.path || '');
      toast('APK 签名完成', 'ok');
    } else {
      $('apkSignStatus').textContent = (r && r.error) || '签名失败';
      toast((r && r.error) || '签名失败', 'err');
    }
  });
  loadFwdRules();
})();

document.body.classList.add('remote-tab');
enterRemote();
postParent({ type:'adb-tab', serial:SERIAL, tab:S.tab || 'remote' });
})();
