(function(){
'use strict';
const HOST_KEY = 'onlylink.adb.hosts';
const $ = (id)=>document.getElementById(id);
const escH = (s)=>String(s == null ? '' : s).replace(/[&<>"']/g, (c)=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const say = (msg, kind)=>{ if (typeof window.toast === 'function') window.toast(msg, kind); };
const rawApi = async (action, params)=>{
  try {
    const r = await fetch('/adb/api', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(Object.assign({ action }, params || {})) });
    return await r.json();
  } catch(e){ return { ok:false, error:String(e) }; }
};

function loadHosts(){
  try {
    const arr = JSON.parse(localStorage.getItem(HOST_KEY) || '[]');
    if (!Array.isArray(arr)) return [];
    return arr.filter(x=>x && typeof x.addr === 'string' && x.addr.trim()).map(x=>({ addr:x.addr.trim(), note:typeof x.note === 'string' ? x.note : '' }));
  } catch(e){ return []; }
}
function saveHosts(list){
  try { localStorage.setItem(HOST_KEY, JSON.stringify(list)); } catch(e){}
}
function normAddr(a){
  let s = String(a || '').trim().replace(/\s+/g, '');
  if (!s) return '';
  s = s.replace(/^(adb:\/\/|tcp:\/\/)/i, '');
  if (!/^[A-Za-z0-9._-]+(:\d{1,5})?$/.test(s)) return '';
  if (!s.includes(':')) s += ':5555';
  return s;
}
function knownAdbPorts(extra){
  const out = [];
  const add = (p)=>{
    const n = Number(p);
    if (!Number.isInteger(n) || n < 1 || n > 65535 || out.includes(n)) return;
    if (out.length < 24) out.push(n);
  };
  loadHosts().forEach((h)=>{
    const s = String(h.addr || '');
    const i = s.lastIndexOf(':');
    if (i >= 0) add(s.slice(i + 1));
  });
  if (Array.isArray(extra)) extra.forEach(add);
  return out;
}
window.__adbKnownPorts = knownAdbPorts;

let devices = [];
let discovered = [];
let finding = false;
let lastDevSig = '';
let pollBusy = false;
let editAddr = null;
let findRows = [];
let mdnsRows = [];
let pairBusy = false;
let mdnsBusy = false;

function deviceInfo(d){ return d && d.state === 'device'; }

function buildCards(){
  const hosts = loadHosts();
  const used = new Set();
  const cards = [];
  hosts.forEach((h)=>{
    const d = devices.find((x)=>x.serial === h.addr);
    if (d) used.add(d.serial);
    const online = d && deviceInfo(d);
    const state = d ? d.state : 'offline';
    const title = (h.note || '').trim() || (d && d.model) || h.addr;
    const tag = online ? (d.usb ? 'USB' : '网络') : (state === 'unauthorized' ? '未授权' : (state === 'offline' ? '离线' : '未连接'));
    const tagCls = online ? 'on' : (state === 'unauthorized' ? 'warn' : '');
    const pingCls = online ? 'on' : (state === 'unauthorized' ? '' : 'off');
    const acts = online
      ? `<button class="mini-btn" data-adb-act="open" data-serial="${escH(d.serial)}" type="button">打开</button><button class="mini-btn" data-adb-act="disconnect" data-serial="${escH(d.serial)}" type="button">断开</button>`
      : `<button class="mini-btn" data-adb-act="connect" data-addr="${escH(h.addr)}" type="button">连接</button><button class="mini-btn" data-adb-act="del" data-addr="${escH(h.addr)}" type="button">删除</button>`;
    cards.push(`<div class="session-card adb-session-card${online ? ' online' : ''}" data-kind="adb" data-serial="${online ? escH(d.serial) : ''}" data-host="${escH(h.addr)}" title="${online ? '单击打开 ADB 窗口' : '单击连接 ' + escH(h.addr)}">
      <div class="session-card-headline">
        <div class="session-note" title="${escH(title)}">${escH(title)}</div>
        <span class="session-ping ${pingCls}" title="${online ? '在线' : (state === 'unauthorized' ? '未授权，请在设备上允许 USB 调试' : '离线')}"></span>
      </div>
      <div class="session-card-meta">
        <div class="session-addr" title="${escH(h.addr)}"><span class="session-addr-text">${escH(h.addr)}</span><span class="session-auth adb-tag${tagCls ? ' ' + tagCls : ''}${online ? ' on' : ''}">${tag}</span></div>
        <div class="session-actions">${acts}</div>
      </div>
    </div>`);
  });
  devices.forEach((d)=>{
    if (used.has(d.serial)) return;
    const online = deviceInfo(d);
    if (!online && String(d.state || '').toLowerCase() === 'offline') return;
    const title = d.model || d.serial;
    const tag = online ? (d.usb ? 'USB' : '网络') : (d.state === 'unauthorized' ? '未授权' : '离线');
    const pingCls = online ? 'on' : (d.state === 'unauthorized' ? '' : 'off');
    cards.push(`<div class="session-card adb-session-card${online ? ' online' : ''}" data-kind="adb" data-serial="${online ? escH(d.serial) : ''}" title="${online ? '单击打开 ADB 窗口' : escH(d.serial)}">
      <div class="session-card-headline">
        <div class="session-note" title="${escH(title)}">${escH(title)}</div>
        <span class="session-ping ${pingCls}"></span>
      </div>
      <div class="session-card-meta">
        <div class="session-addr" title="${escH(d.serial)}"><span class="session-addr-text">${escH(d.serial)}</span><span class="session-auth adb-tag${online ? ' on' : ''}">${tag}</span></div>
        <div class="session-actions">${online ? `<button class="mini-btn" data-adb-act="open" data-serial="${escH(d.serial)}" type="button">打开</button><button class="mini-btn" data-adb-act="disconnect" data-serial="${escH(d.serial)}" type="button">断开</button>` : ''}</div>
      </div>
    </div>`);
  });
  discovered.forEach((f)=>{
    if (hosts.some((h)=>h.addr === f.addr) || devices.some((d)=>d.serial === f.addr)) return;
    const online = !!f.connected;
    const title = f.addr;
    const tag = online ? '可连接' : '未响应';
    const pingCls = online ? '' : 'off';
    cards.push(`<div class="session-card adb-session-card" data-kind="adb" data-serial="" data-host="${escH(f.addr)}" title="单击连接 ${escH(f.addr)}">
      <div class="session-card-headline">
        <div class="session-note" title="${escH(title)}">${escH(title)}</div>
        <span class="session-ping ${pingCls}"></span>
      </div>
      <div class="session-card-meta">
        <div class="session-addr" title="${escH(f.addr)}"><span class="session-addr-text">${escH(f.addr)}</span><span class="session-auth adb-tag${online ? ' on' : ''}">${tag}</span></div>
        <div class="session-actions"><button class="mini-btn" data-adb-act="connect" data-addr="${escH(f.addr)}" type="button">连接</button></div>
      </div>
    </div>`);
  });
  return cards;
}

const ADB_FIND_SVG = '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="4.2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M10.2 10.2L13.6 13.6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';

function adbColumnInner(){
  const cards = buildCards();
  const findingCls = finding ? ' is-finding' : '';
  const empty = '<div class="session-col-empty adb-empty">' +
      '<button class="adb-empty-find' + findingCls + '" data-adb-act="find" type="button" title="查找局域网 ADB 设备" aria-label="查找">' + ADB_FIND_SVG + '</button>' +
      '<div class="adb-empty-title">暂无 ADB 设备</div>' +
      '<span>USB 连接或点击「查找」发现局域网设备</span></div>';
  return '<div class="session-col-head">' +
      '<span class="session-col-title">ADB</span><span class="session-col-count">' + cards.length + '</span>' +
      '<span class="adb-col-acts">' +
        '<button class="adb-head-btn adb-head-text" data-adb-act="batch" type="button" title="多设备批量任务" aria-label="批量任务">批量</button>' +
        '<button class="adb-head-btn" data-adb-act="add" type="button" title="添加 ADB 地址" aria-label="添加 ADB 地址">＋</button>' +
        '<button class="adb-head-btn adb-head-find' + findingCls + '" data-adb-act="find" type="button" title="查找局域网 ADB 设备" aria-label="查找">' + ADB_FIND_SVG + '</button>' +
      '</span>' +
      '<span class="session-col-line"></span>' +
      (typeof window.__offlineEyeHtml === 'function' ? window.__offlineEyeHtml('adb') : '') +
    '</div>' +
    '<div class="session-col-list">' + (cards.join('') || empty) + '</div>';
}

function paintAdbColumn(){
  const host = $('sessionList');
  if (!host) return;
  const col = host.querySelector('.session-col[data-col="adb"]');
  if (!col) return;
  const oldList = col.querySelector('.session-col-list');
  const oldTop = oldList ? oldList.scrollTop : 0;
  const oldDense = oldList ? oldList.classList.contains('dense') : false;
  col.innerHTML = adbColumnInner();
  const list = col.querySelector('.session-col-list');
  if (list){
    if (oldDense) list.classList.add('dense');
    list.scrollTop = oldTop;
  }
  if (typeof window.__applyOfflineVisibility === 'function') window.__applyOfflineVisibility();
}

let lastPaintHostsSig = '';
let lastAdbFetchAt = 0;

async function refreshDevices(force){
  if (pollBusy && !force) return;
  pollBusy = true;
  lastAdbFetchAt = Date.now();
  try {
    const r = await fetch('/adb/devices', { cache:'no-store' }).then((x)=>x.json()).catch(()=>null);
    if (r && Array.isArray(r.devices)){
      const sig = JSON.stringify(r.devices);
      const hostsSig = JSON.stringify(loadHosts());
      const changed = sig !== lastDevSig || hostsSig !== lastPaintHostsSig;
      devices = r.devices;
      lastDevSig = sig;
      lastPaintHostsSig = hostsSig;
      if (changed || force) paintAdbColumn();
    }
  } finally {
    pollBusy = false;
  }
}

let autoConnected = false;
async function autoConnectHosts(){
  if (autoConnected) return;
  autoConnected = true;
  const hosts = loadHosts();
  for (const h of hosts){
    if (!devices.find((d)=>d.serial === h.addr)) await rawApi('connect', { addr: h.addr });
  }
  if (hosts.length) refreshDevices(true);
}

function currentTheme(){
  let t = 'dark';
  try { t = localStorage.getItem('sshlink.theme') || 'system'; } catch(e){}
  if (t === 'system'){
    t = (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
  }
  if (t !== 'dark' && t !== 'light' && t !== 'glass') t = 'dark';
  return t;
}

async function openAdbWindow(serial){
  ensureAdbStarted();
  const dev = devices.find((d)=>d && d.serial === serial);
  const model = (dev && dev.model) || '';
  if (typeof window.openAdbSession === 'function'){
    window.openAdbSession(serial, model);
    return;
  }
  try {
    const r = await fetch('/adb/open?serial=' + encodeURIComponent(serial) + '&theme=' + encodeURIComponent(currentTheme())).then((x)=>x.json());
    if (!r.ok) say('无法打开 ADB 窗口', 'err');
  } catch(e){ say('无法打开 ADB 窗口', 'err'); }
}

async function connectHost(addr, openAfter){
  ensureAdbStarted();
  addr = normAddr(addr) || addr;
  if (!addr) return;
  say('正在连接 ' + addr + ' …');
  const r = await rawApi('connect', { addr });
  if (r.ok){
    const real = r.addr || addr;
    say('已连接 ' + real, 'ok');
    await refreshDevices(true);
    if (openAfter) setTimeout(()=>openAdbWindow(real), 200);
  } else {
    say(r.msg || r.error || '连接失败', 'err');
    refreshDevices(true);
  }
}

function handleCard(card){
  const serial = card.dataset.serial || '';
  const host = card.dataset.host || '';
  if (serial){ openAdbWindow(serial); return; }
  if (host){ connectHost(host, true); }
}

function modalOpen(){ const m = $('adbModal'); return m && !m.hidden; }
function openAdbModal(addr){
  if (!$('adbModal')) return;
  editAddr = addr || null;
  const hosts = loadHosts();
  const h = editAddr ? hosts.find((x)=>x.addr === editAddr) : null;
  $('adbModalTitle').textContent = h ? '编辑 ADB 设备' : '添加 ADB 设备';
  $('adbAddr').value = h ? h.addr : '';
  $('adbNote').value = h ? (h.note || '') : '';
  $('adbSave').textContent = h ? '保存修改' : '保存并连接';
  $('adbFindList').innerHTML = '<div class="adb-add-find-empty">点击「扫描」自动发现同一局域网内开启 ADB 的设备。</div>';
  $('adbPairAddr').value = '';
  $('adbPairCode').value = '';
  $('adbMdnsList').innerHTML = '<div class="adb-add-find-empty">开启设备「无线调试」后点击「发现服务」，或手动输入配对页面显示的地址与配对码。</div>';
  findRows = [];
  mdnsRows = [];
  $('adbModal').hidden = false;
  setTimeout(()=>{ if (h) $('adbNote').focus(); else $('adbAddr').focus(); }, 40);
}
function closeAdbModal(){ if ($('adbModal')) $('adbModal').hidden = true; editAddr = null; findRows = []; mdnsRows = []; }
function renderMdnsRows(items){
  const list = $('adbMdnsList');
  mdnsRows = (items || []).filter((x)=>x && x.addr);
  if (!mdnsRows.length){
    list.innerHTML = '<div class="adb-add-find-empty">未发现无线调试服务。请确认设备与电脑处于同一局域网，且已打开「无线调试」。</div>';
    return;
  }
  list.innerHTML = mdnsRows.map((x, i)=>{
    const tag = x.connect ? '连接服务' : x.pairing ? '配对服务' : '服务';
    const act = x.pairing ? '填入配对地址' : x.connect ? '填入连接地址' : '填入';
    const cls = x.connect ? 'green' : '';
    return '<div class="adb-mdns-row">' +
      '<span class="mono">' + escH(x.addr) + '</span>' +
      '<span class="adb-tag ' + cls + '">' + tag + '</span>' +
      '<span class="adb-spacer"></span>' +
      '<button class="mini-btn" data-adb-mdns="' + i + '" type="button">' + act + '</button>' +
      '</div>';
  }).join('');
}
async function startMdns(){
  const btn = $('adbMdnsBtn');
  if (!btn || mdnsBusy) return;
  mdnsBusy = true;
  btn.disabled = true;
  btn.textContent = '发现中…';
  const r = await rawApi('mdns', {});
  mdnsBusy = false;
  btn.disabled = false;
  btn.textContent = '发现服务';
  if (!r || !r.ok){
    $('adbMdnsList').innerHTML = '<div class="adb-add-find-empty">' + escH((r && (r.error || r.msg)) || '发现服务失败') + '</div>';
    return;
  }
  renderMdnsRows(r.items || []);
  const n = (r.items || []).filter((x)=>x && x.connect).length;
  say(n ? ('发现 ' + n + ' 个无线调试连接服务') : '未发现无线调试连接服务', n ? 'ok' : '');
}
async function startPair(){
  const btn = $('adbPairBtn');
  if (!btn || pairBusy) return;
  const addr = ($('adbPairAddr').value || '').trim().replace(/\s+/g, '');
  const code = ($('adbPairCode').value || '').trim().replace(/\s+/g, '');
  if (!addr || !/^[^:]+:\d{1,5}$/.test(addr)){ say('请输入配对地址，例如 192.168.2.72:41234', 'err'); $('adbPairAddr').focus(); return; }
  if (!code){ say('请输入设备屏幕上的配对码', 'err'); $('adbPairCode').focus(); return; }
  pairBusy = true;
  btn.disabled = true;
  btn.textContent = '配对中…';
  const r = await rawApi('pair', { addr, code });
  pairBusy = false;
  btn.disabled = false;
  btn.textContent = '配对';
  if (!r || !r.ok){
    say((r && (r.error || r.msg)) || '配对失败', 'err');
    return;
  }
  renderMdnsRows(r.items || []);
  if (r.connect){
    $('adbAddr').value = r.connect;
    say('配对成功，已填入连接地址 ' + r.connect, 'ok');
    $('adbNote').focus();
  } else {
    say('配对成功，请在设备无线调试页面查看连接端口并填入设备地址', 'ok');
  }
}

let batchRunning = false;
let batchSelected = new Set();
function batchDevices(){
  return devices.filter((d)=>d && d.serial && d.state === 'device');
}
function batchModalOpen(){ const m = $('adbBatchModal'); return m && !m.hidden; }
function batchOnlineCount(){
  const list = batchDevices();
  if ($('adbBatchCount')) $('adbBatchCount').textContent = batchSelected.size + ' / ' + list.length + ' 台';
}
function renderBatchDevs(){
  const box = $('adbBatchDevs');
  if (!box) return;
  const list = batchDevices();
  if (!list.length){
    box.innerHTML = '<div class="adb-batch-empty">暂无在线 ADB 设备</div>';
    batchOnlineCount();
    return;
  }
  box.innerHTML = list.map((d)=>{
    const name = (d.model || '').trim() || (loadHosts().find((h)=>h.addr === d.serial) || {}).note || d.serial;
    return '<label class="adb-batch-dev"><input type="checkbox" data-adb-bdev="' + escH(d.serial) + '"' + (batchSelected.has(d.serial) ? ' checked' : '') + ' />' +
      '<span class="adb-batch-name">' + escH(name) + '</span><span class="adb-batch-addr">' + escH(d.serial) + '</span></label>';
  }).join('');
  batchOnlineCount();
}
function batchSelectAll(on){
  batchSelected = new Set(on ? batchDevices().map((d)=>d.serial) : []);
  renderBatchDevs();
}
function updateBatchType(){
  const type = ($('adbBatchType') && $('adbBatchType').value) || 'shell';
  $('adbBatchShellRow').hidden = type !== 'shell';
  $('adbBatchInstallRow').hidden = type !== 'install';
  $('adbBatchUninstallRow').hidden = type !== 'uninstall';
  $('adbBatchPushRow').hidden = type !== 'push';
  $('adbBatchPushRow2').hidden = type !== 'push';
  $('adbBatchShotRow').hidden = type !== 'screenshot';
  if ($('adbBatchRecSecRow')) $('adbBatchRecSecRow').hidden = type !== 'record';
  if ($('adbBatchRecDirRow')) $('adbBatchRecDirRow').hidden = type !== 'record';
}
function openBatchModal(){
  if (!$('adbBatchModal')) return;
  const list = batchDevices();
  if (!list.length){ say('暂无在线 ADB 设备', 'err'); return; }
  batchSelected = new Set(list.map((d)=>d.serial));
  batchRunning = false;
  $('adbBatchResults').hidden = true;
  $('adbBatchResults').innerHTML = '';
  $('adbBatchSum').textContent = '';
  $('adbBatchRun').disabled = false;
  if ($('adbBatchType')) $('adbBatchType').value = 'shell';
  updateBatchType();
  renderBatchDevs();
  $('adbBatchModal').hidden = false;
}
function closeBatchModal(){ if (batchRunning) return; if ($('adbBatchModal')) $('adbBatchModal').hidden = true; }
async function batchPickInto(inputId, kind){
  const url = kind === 'folder' ? '/pickfolder' : '/pickfile';
  const r = await fetch(url).then((x)=>x.json()).catch(()=>({ok:0}));
  if (r && r.ok && r.path && $(inputId)) $(inputId).value = r.path;
}
async function runBatch(){
  if (batchRunning) return;
  const serials = batchDevices().map((d)=>d.serial).filter((s)=>batchSelected.has(s));
  if (!serials.length){ say('请先选择在线设备', 'err'); return; }
  const type = ($('adbBatchType') && $('adbBatchType').value) || 'shell';
  const params = {};
  if (type === 'shell'){
    const cmd = ($('adbBatchCmd').value || '').trim();
    if (!cmd){ say('请输入要执行的命令', 'err'); $('adbBatchCmd').focus(); return; }
    params.cmd = cmd;
  } else if (type === 'install'){
    const path = ($('adbBatchApk').value || '').trim();
    if (!path){ say('请选择 APK 文件', 'err'); return; }
    params.path = path;
  } else if (type === 'uninstall'){
    const pkg = ($('adbBatchPkg').value || '').trim();
    if (!pkg){ say('请输入应用包名', 'err'); $('adbBatchPkg').focus(); return; }
    params.pkg = pkg;
  } else if (type === 'push'){
    const local = ($('adbBatchLocal').value || '').trim();
    const remote = ($('adbBatchRemote').value || '').trim() || '/sdcard/Download/';
    if (!local){ say('请选择本地文件', 'err'); return; }
    params.local = local;
    params.remote = remote;
    params.name = local.split(/[\\/]/).pop() || '';
  } else if (type === 'screenshot'){
    params.dir = ($('adbBatchDir').value || '').trim();
  } else if (type === 'record'){
    params.sec = Math.max(1, Math.min(180, parseInt(($('adbBatchRecSec').value || '').trim(), 10) || 5));
    params.dir = ($('adbBatchRecDir').value || '').trim();
  }
  batchRunning = true;
  $('adbBatchRun').disabled = true;
  const box = $('adbBatchResults');
  box.hidden = false;
  box.innerHTML = '';
  const rows = serials.map((serial)=>{
    const row = document.createElement('div');
    row.className = 'adb-batch-res';
    const dev = document.createElement('span');
    dev.className = 'adb-batch-res-dev';
    dev.textContent = serial;
    const st = document.createElement('span');
    st.className = 'adb-batch-res-st';
    st.textContent = '等待';
    const msg = document.createElement('span');
    msg.className = 'adb-batch-res-msg';
    row.appendChild(dev); row.appendChild(st); row.appendChild(msg);
    box.appendChild(row);
    return { serial, el:row, stEl:st, msgEl:msg };
  });
  let okCount = 0;
  let failCount = 0;
  if (type === 'record'){
    const started = [];
    for (const row of rows){
      row.el.className = 'adb-batch-res run';
      row.stEl.textContent = '录制中';
      const r = await rawApi('record_start', { serial: row.serial });
      if (r && r.ok){
        row.rec = r;
        started.push(row);
      } else {
        failCount++;
        row.el.className = 'adb-batch-res err';
        row.stEl.textContent = '失败';
        const full = String((r && (r.error || r.msg)) || '启动录屏失败');
        row.msgEl.textContent = full.replace(/\s+/g, ' ').trim().slice(0, 240);
        row.msgEl.title = full.slice(0, 2000);
      }
    }
    for (let left = params.sec; left > 0; left--){
      if ($('adbBatchSum')) $('adbBatchSum').textContent = '正在录屏，剩余 ' + left + ' 秒…';
      await new Promise((res)=>setTimeout(res, 1000));
    }
    for (const row of started){
      row.stEl.textContent = '保存中';
      const stop = await rawApi('record_stop', { serial: row.serial });
      let r = stop;
      if (stop && stop.ok){
        r = await rawApi('record_save', { serial: row.serial, remote: stop.remote, name: stop.name, dir: params.dir || undefined });
      }
      const ok = !!(r && r.ok);
      if (ok) okCount++; else failCount++;
      row.el.className = 'adb-batch-res ' + (ok ? 'ok' : 'err');
      row.stEl.textContent = ok ? '成功' : '失败';
      const full = String((r && (ok ? (r.path || r.msg || '完成') : (r.error || r.msg || '保存录屏失败'))) || '');
      const oneLine = full.replace(/\s+/g, ' ').trim();
      row.msgEl.textContent = oneLine.length > 240 ? oneLine.slice(0, 240) + '…' : oneLine;
      row.msgEl.title = full.slice(0, 2000);
    }
    batchRunning = false;
    $('adbBatchRun').disabled = false;
    $('adbBatchSum').textContent = '完成：成功 ' + okCount + ' / 失败 ' + failCount;
    say('批量录屏完成：成功 ' + okCount + '，失败 ' + failCount, failCount ? 'err' : 'ok');
    refreshDevices(true);
    return;
  }
  for (const row of rows){
    row.el.className = 'adb-batch-res run';
    row.stEl.textContent = '进行中';
    let r;
    if (type === 'shell') r = await rawApi('shell', { serial:row.serial, cmd:params.cmd });
    else if (type === 'install') r = await rawApi('app', { serial:row.serial, op:'install', path:params.path });
    else if (type === 'uninstall') r = await rawApi('app', { serial:row.serial, op:'uninstall', pkg:params.pkg });
    else if (type === 'push'){
      let remote = params.remote;
      if (remote.endsWith('/') && params.name) remote += params.name;
      r = await rawApi('file', { serial:row.serial, op:'push', local:params.local, remote });
    } else if (type === 'screenshot') r = await rawApi('shot_save', { serial:row.serial, dir:params.dir || undefined });
    const ok = !!(r && r.ok);
    if (ok) okCount++; else failCount++;
    row.el.className = 'adb-batch-res ' + (ok ? 'ok' : 'err');
    row.stEl.textContent = ok ? '成功' : '失败';
    const full = String((r && (ok ? (r.path || r.msg || r.output || '完成') : (r.error || r.msg || '失败'))) || '');
    const oneLine = full.replace(/\s+/g, ' ').trim();
    row.msgEl.textContent = oneLine.length > 240 ? oneLine.slice(0, 240) + '…' : oneLine;
    row.msgEl.title = full.slice(0, 2000);
  }
  batchRunning = false;
  $('adbBatchRun').disabled = false;
  $('adbBatchSum').textContent = '完成：成功 ' + okCount + ' / 失败 ' + failCount;
  say('批量任务完成：成功 ' + okCount + '，失败 ' + failCount, failCount ? 'err' : 'ok');
  refreshDevices(true);
}

function submitAdbModal(){
  const raw = $('adbAddr').value.trim();
  if (!raw){ say('请输入设备地址，例如 192.168.2.72:5555', 'err'); $('adbAddr').focus(); return; }
  const addr = normAddr(raw);
  if (!addr){ say('地址格式不正确，请使用 IP:端口', 'err'); $('adbAddr').focus(); return; }
  const note = $('adbNote').value.trim();
  let hosts = loadHosts();
  if (editAddr){
    const idx = hosts.findIndex((x)=>x.addr === editAddr);
    hosts = hosts.filter((x)=>x.addr !== addr || x.addr === editAddr);
    const item = { addr, note };
    if (idx >= 0 && hosts[idx] && hosts[idx].addr === editAddr) hosts[idx] = item;
    else if (!hosts.find((x)=>x.addr === addr)) hosts.push(item);
  } else {
    const exist = hosts.find((x)=>x.addr === addr);
    if (exist) exist.note = note || exist.note;
    else hosts.push({ addr, note });
  }
  saveHosts(hosts);
  const wasEdit = !!editAddr;
  const target = addr;
  closeAdbModal();
  lastPaintHostsSig = '';
  paintAdbColumn();
  say(wasEdit ? '已保存修改' : '已保存 ' + target, 'ok');
  if (!wasEdit) connectHost(target, true);
  else refreshDevices(true);
}

async function startFind(){
  const btn = $('adbFindBtn');
  const list = $('adbFindList');
  if (!btn || !list) return;
  if (btn.disabled) return;
  btn.disabled = true;
  btn.textContent = '扫描中…';
  list.innerHTML = '<div class="adb-add-find-empty"><span class="adb-spin"></span> 正在查找局域网 ADB 设备并尝试连接…</div>';
  const typed = ($('adbAddr') && $('adbAddr').value || '').trim();
  const extra = [];
  const ci = typed.lastIndexOf(':');
  if (ci >= 0 && /^\d{1,5}$/.test(typed.slice(ci + 1))) extra.push(typed.slice(ci + 1));
  const r = await rawApi('find', { ports: knownAdbPorts(extra) });
  btn.disabled = false;
  btn.textContent = '重新扫描';
  if (!r.ok){
    list.innerHTML = '<div class="adb-add-find-empty">' + escH(r.error || '扫描失败') + '</div>';
    return;
  }
  findRows = r.found || [];
  if (!findRows.length){
    list.innerHTML = '<div class="adb-add-find-empty">未发现设备（本机 ' + escH(r.local || '') + '）。请确认设备与电脑在同一局域网并已开启网络 ADB。</div>';
    return;
  }
  list.innerHTML = findRows.map((f, i)=>{
    const exists = loadHosts().some((x)=>x.addr === f.addr);
    return '<div class="adb-find-row">' +
      '<span class="mono">' + escH(f.addr) + '</span>' +
      '<span class="adb-tag ' + (f.connected ? 'green' : '') + '">' + (f.connected ? '可连接' : '未响应') + '</span>' +
      (exists ? '<span class="adb-add-find-empty" style="padding:0">已保存</span>' : '') +
      '<span class="adb-spacer"></span>' +
      '<button class="mini-btn" data-adb-find="' + i + '" type="button">' + (exists ? '填入' : '填入并添加') + '</button>' +
      '</div>';
  }).join('');
  refreshDevices(true);
  if (findRows.length === 1){
    $('adbAddr').value = findRows[0].addr;
    $('adbNote').focus();
  }
}

async function searchLan(opts){
  if (finding) return;
  ensureAdbStarted();
  const auto = !!(opts && opts.auto);
  finding = true;
  paintAdbColumn();
  try {
    const r = await rawApi('find', { ports: knownAdbPorts() });
    if (!r.ok){
      if (!auto) say(r.error || '查找失败', 'err');
      return;
    }
    discovered = (r.found || []).filter((f)=>f && f.addr).map((f)=>({ addr: f.addr, connected: !!f.connected }));
    await refreshDevices(true);
    if (!discovered.length){
      if (!auto) say('未发现局域网 ADB 设备', 'err');
      return;
    }
  } finally {
    finding = false;
    paintAdbColumn();
  }
}

document.addEventListener('click', (e)=>{
  const mdnsBtn = e.target.closest('[data-adb-mdns]');
  if (mdnsBtn && modalOpen()){
    const item = mdnsRows[+mdnsBtn.dataset.adbMdns];
    if (item){
      if (item.pairing){
        $('adbPairAddr').value = item.addr;
        $('adbPairCode').focus();
      } else {
        const addr = normAddr(item.addr);
        if (addr) $('adbAddr').value = addr;
        $('adbNote').focus();
      }
      say('已填入 ' + item.addr, 'ok');
    }
    return;
  }
  const findBtn = e.target.closest('[data-adb-find]');
  if (findBtn && modalOpen()){
    const f = findRows[+findBtn.dataset.adbFind];
    if (f){
      $('adbAddr').value = f.addr;
      const hosts = loadHosts();
      const host = hosts.find((x)=>x.addr === f.addr);
      if (host){
        $('adbNote').value = host.note || '';
        editAddr = host.addr;
        $('adbModalTitle').textContent = '编辑 ADB 设备';
        $('adbSave').textContent = '保存修改';
      } else if (!editAddr){
        $('adbNote').focus();
      }
    }
    return;
  }
  const btn = e.target.closest('[data-adb-act]');
  if (btn){
    ensureAdbStarted();
    const act = btn.dataset.adbAct;
    if (act === 'add'){ e.preventDefault(); openAdbModal(null); }
    else if (act === 'batch'){ e.preventDefault(); openBatchModal(); }
    else if (act === 'find'){ e.preventDefault(); if (!finding) searchLan(); }
    else if (act === 'open'){ e.preventDefault(); openAdbWindow(btn.dataset.serial); }
    else if (act === 'disconnect'){
      e.preventDefault();
      const serial = btn.dataset.serial;
      discovered = discovered.filter((x)=>x.addr !== serial);
      rawApi('disconnect', { addr: serial }).then((r)=>{
        say(r.ok ? '已断开 ' + serial : (r.error || '断开失败'), r.ok ? 'ok' : 'err');
        refreshDevices(true);
      });
    } else if (act === 'connect'){ e.preventDefault(); connectHost(btn.dataset.addr, true); }
    else if (act === 'del'){
      e.preventDefault();
      const addr = btn.dataset.addr;
      saveHosts(loadHosts().filter((x)=>x.addr !== addr));
      lastPaintHostsSig = '';
      paintAdbColumn();
      say('已删除 ' + addr, 'ok');
    }
    return;
  }
  const bmod = $('adbBatchModal');
  if (bmod && !bmod.hidden && e.target.closest && e.target.closest('#adbBatchModal')){
    const t = e.target;
    if (t.id === 'adbBatchX' || t.id === 'adbBatchClose' || t.id === 'adbBatchModal'){ closeBatchModal(); return; }
    if (t.id === 'adbBatchAll'){ batchSelectAll(true); return; }
    if (t.id === 'adbBatchNone'){ batchSelectAll(false); return; }
    if (t.id === 'adbBatchApkPick'){ batchPickInto('adbBatchApk', 'file'); return; }
    if (t.id === 'adbBatchLocalPick'){ batchPickInto('adbBatchLocal', 'file'); return; }
    if (t.id === 'adbBatchDirPick'){ batchPickInto('adbBatchDir', 'folder'); return; }
    if (t.id === 'adbBatchRecDirPick'){ batchPickInto('adbBatchRecDir', 'folder'); return; }
    if (t.id === 'adbBatchRun'){ runBatch(); return; }
    return;
  }
  if (modalOpen()){
    const t = e.target;
    if (t.id === 'adbModal' || t.id === 'adbModalX' || t.id === 'adbCancel' || t.closest('#adbModalX') || t.closest('#adbCancel')){ closeAdbModal(); return; }
    if (t.id === 'adbSave' || t.closest('#adbSave')){ submitAdbModal(); return; }
    if (t.id === 'adbFindBtn' || t.closest('#adbFindBtn')){ startFind(); return; }
    if (t.id === 'adbMdnsBtn' || t.closest('#adbMdnsBtn')){ startMdns(); return; }
    if (t.id === 'adbPairBtn' || t.closest('#adbPairBtn')){ startPair(); return; }
  }
  const card = e.target.closest && e.target.closest('.adb-session-card');
  if (card && (!e.target.closest('button'))){
    ensureAdbStarted();
    if (card.closest('#sessionList')) handleCard(card);
  }
});
document.addEventListener('change', (e)=>{
  const t = e.target;
  if (!t || !t.closest) return;
  if (t.matches && t.matches('[data-adb-bdev]')){
    const serial = t.dataset.adbBdev;
    if (t.checked) batchSelected.add(serial); else batchSelected.delete(serial);
    batchOnlineCount();
    return;
  }
  if (t.id === 'adbBatchType') updateBatchType();
});
document.addEventListener('keydown', (e)=>{
  if (batchModalOpen()){
    if (e.key === 'Escape') closeBatchModal();
    return;
  }
  if (!modalOpen()) return;
  if (e.key === 'Escape'){ closeAdbModal(); return; }
  if (e.key === 'Enter' && (e.target && (e.target.id === 'adbAddr' || e.target.id === 'adbNote'))){ e.preventDefault(); submitAdbModal(); }
  if (e.key === 'Enter' && (e.target && (e.target.id === 'adbPairAddr' || e.target.id === 'adbPairCode'))){ e.preventDefault(); startPair(); }
});

window.__adbColumnHtml = adbColumnInner;
window.__adbAfterRender = ()=>{ paintAdbColumn(); };
window.__adbHasHosts = ()=>loadHosts().length > 0;
window.__adbHostsCount = ()=>loadHosts().length;
window.__adbManageItems = ()=>loadHosts().slice();
window.__adbDeleteHosts = (addrs)=>{
  const set = new Set((addrs || []).map((x)=>normAddr(x) || x));
  saveHosts(loadHosts().filter((x)=>!set.has(x.addr)));
  lastPaintHostsSig = '';
  paintAdbColumn();
};
window.__adbEditHost = (addr)=>{ ensureAdbStarted(); openAdbModal(addr); };
window.__adbConnectHost = (addr, open)=>{ ensureAdbStarted(); connectHost(addr, open); };
window.__adbDeviceList = ()=>devices.map((d)=>({ serial:String(d.serial || ''), state:String(d.state || ''), usb:!!d.usb, model:String(d.model || '') })).filter((d)=>d.serial);
window.__adbAddHost = (rawAddr, note, connect)=>{
  ensureAdbStarted();
  const addr = normAddr(rawAddr);
  if (!addr) return { ok:false, error:'地址格式不正确，请使用 IP:端口' };
  const n = String(note || '').trim();
  const hosts = loadHosts();
  const exist = hosts.find((x)=>x.addr === addr);
  if (exist) exist.note = n || exist.note || '';
  else hosts.push({ addr, note:n });
  saveHosts(hosts);
  lastPaintHostsSig = '';
  paintAdbColumn();
  if (connect) connectHost(addr, true);
  else refreshDevices(true);
  return { ok:true, addr };
};
window.__adbCardClick = (card)=>{ handleCard(card); };
window.__adbRefresh = (opts)=>{
  ensureAdbStarted();
  if (!(opts && opts.scan)) return refreshDevices(true);
  if (finding) return refreshDevices(true);
  return searchLan({ auto:true }).then(()=>refreshDevices(true)).catch(()=>refreshDevices(true));
};
window.__adbApiState = ()=>{
  const hosts = loadHosts();
  const devs = devices.map((d)=>({
    serial:String(d.serial || ''),
    state:String(d.state || ''),
    usb:!!d.usb,
    model:String(d.model || ''),
    online:String(d.state || '') === 'device'
  })).filter((d)=>d.serial);
  return {
    hosts: hosts.map((h)=>({
      addr:h.addr,
      note:h.note || '',
      online:devs.some((d)=>d.serial === h.addr && d.state === 'device')
    })),
    devices: devs,
    discovered: discovered.filter((f)=>f && f.addr).map((f)=>({ addr:f.addr, connected:!!f.connected }))
  };
};
window.__adbApiPoll = ()=>{ ensureAdbStarted(); return refreshDevices(true); };
window.__adbApiConnect = async (addr, open)=>{
  ensureAdbStarted();
  addr = normAddr(addr) || String(addr || '').trim();
  if (!addr) return { ok:false, error:'地址格式不正确，请使用 IP:端口' };
  const r = await rawApi('connect', { addr });
  await refreshDevices(true);
  if (r && r.ok){
    const real = r.addr || addr;
    if (open) setTimeout(()=>openAdbWindow(real), 160);
    return { ok:true, addr:real, msg:r.msg || ('已连接 ' + real) };
  }
  return { ok:false, error:(r && (r.msg || r.error)) || '连接失败' };
};
window.__adbApiDisconnect = async (addr)=>{
  ensureAdbStarted();
  addr = String(addr || '').trim();
  if (!addr) return { ok:false, error:'缺少设备地址' };
  const r = await rawApi('disconnect', { addr });
  await refreshDevices(true);
  if (r && r.ok) return { ok:true, msg:r.msg || ('已断开 ' + addr) };
  return { ok:false, error:(r && (r.msg || r.error)) || '断开失败' };
};

let uiPollBusy = false;
async function pollUiRequests(){
  if (uiPollBusy) return;
  uiPollBusy = true;
  try {
    const r = await fetch('/adb/ui/poll', { cache:'no-store' }).then((x)=>x.json()).catch(()=>null);
    if (r && r.ok && Array.isArray(r.requests)){
      for (const req of r.requests){
        if (req && req.type === 'shell' && req.serial){
          if (typeof window.openAdbShellSession === 'function'){
            window.openAdbShellSession(req.serial, req.model || '');
          } else {
            say('主窗口尚未就绪，暂时无法打开 ADB Shell', 'err');
            return;
          }
        }
      }
    }
  } finally {
    uiPollBusy = false;
  }
}

let adbStarted = false;
let adbLazyScheduled = false;
let adbPollTimer = 0;
let adbListActive = false;
let adbStateObserver = null;
const ADB_POLL_MS = 2500;
const ADB_POLL_IDLE_MS = 5000;

function isAdbListActive(){
  if (document.hidden) return false;
  if (!document.body || !document.body.classList.contains('home-mode')) return false;
  const host = $('sessionList');
  return !!(host && host.offsetParent !== null);
}

function clearAdbPoll(){
  if (adbPollTimer){ clearTimeout(adbPollTimer); adbPollTimer = 0; }
}

function scheduleAdbPoll(delay){
  clearAdbPoll();
  if (!adbStarted) return;
  adbPollTimer = setTimeout(adbPollTick, delay);
}

async function adbPollTick(){
  adbPollTimer = 0;
  if (!adbStarted || !isAdbListActive()){
    adbListActive = false;
    return;
  }
  adbListActive = true;
  await refreshDevices(false);
  if (!adbStarted || !isAdbListActive()){
    adbListActive = false;
    return;
  }
  scheduleAdbPoll(devices.length ? ADB_POLL_MS : ADB_POLL_IDLE_MS);
}

function syncAdbListState(forceRefresh){
  if (!adbStarted) return;
  const active = isAdbListActive();
  if (!active){
    if (adbListActive || adbPollTimer){
      adbListActive = false;
      clearAdbPoll();
    }
    return;
  }
  if (!adbListActive){
    adbListActive = true;
    scheduleAdbPoll(0);
    return;
  }
  if (forceRefresh && Date.now() - lastAdbFetchAt >= 1200){
    scheduleAdbPoll(0);
  }
}

function watchAdbListState(){
  if (adbStateObserver) return;
  if (typeof MutationObserver !== 'function') return;
  adbStateObserver = new MutationObserver(()=>syncAdbListState(false));
  if (document.body){
    adbStateObserver.observe(document.body, { attributes:true, attributeFilter:['class'] });
  }
  const boot = $('termBoot');
  if (boot){
    adbStateObserver.observe(boot, { attributes:true, attributeFilter:['class','hidden','style'] });
  }
}

function ensureAdbStarted(){
  if (adbStarted) return;
  adbStarted = true;
  watchAdbListState();
  adbListActive = isAdbListActive();
  refreshDevices(true).then(()=>{
    if (!adbStarted) return;
    if (isAdbListActive()){
      adbListActive = true;
      if (!adbPollTimer) scheduleAdbPoll(devices.length ? ADB_POLL_MS : ADB_POLL_IDLE_MS);
    } else {
      adbListActive = false;
    }
  }).catch(()=>{});
  pollUiRequests();
  setInterval(()=>{ if (!document.hidden) pollUiRequests(); }, 600);
  setTimeout(()=>{ if (!document.hidden) searchLan({ auto:true }); }, 300);
  setTimeout(autoConnectHosts, 1000);
}
function scheduleAdbLazyStart(){
  if (adbStarted || adbLazyScheduled) return;
  adbLazyScheduled = true;
  const run = ()=>{
    adbLazyScheduled = false;
    if (adbStarted) return;
    const start = ()=>ensureAdbStarted();
    if (typeof window.requestIdleCallback === 'function'){
      window.requestIdleCallback(start, { timeout: 1200 });
    } else {
      setTimeout(start, 300);
    }
  };
  const arm = ()=>{ clearTimeout(fallback); setTimeout(run, 120); };
  const fallback = setTimeout(()=>{ if (!adbStarted) ensureAdbStarted(); }, 4000);
  if (window.__onlylinkReadyFired) arm();
  else if (typeof window.__onlylinkOnReady === 'function') window.__onlylinkOnReady(arm, 0);
  else window.addEventListener('onlylink-ready', arm, { once:true });
}
window.__adbEnsureStarted = ensureAdbStarted;
document.addEventListener('visibilitychange', ()=>{
  if (document.hidden){
    if (adbStarted){ adbListActive = false; clearAdbPoll(); }
    return;
  }
  if (adbStarted){ syncAdbListState(true); pollUiRequests(); }
  else scheduleAdbLazyStart();
});
window.addEventListener('focus', ()=>{
  if (adbStarted && isAdbListActive()) syncAdbListState(true);
});
if (document.readyState === 'loading'){
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
function init(){
  paintAdbColumn();
  scheduleAdbLazyStart();
}
})();