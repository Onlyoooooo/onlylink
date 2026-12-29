(function(){
  const $ = (id)=>document.getElementById(id);
  const workHost = $('adbWork');
  const legacyFrame = $('adbWorkFrame');
  if (legacyFrame) legacyFrame.remove();
  const frames = new Map();
  let currentEntry = null;
  let frame = null;
  let activeSession = null;
  let activeSerial = '';
  let statusTimer = 0;
  const statusCache = new Map();
  let procTimer = 0;
  let frameReady = false;
  let pendingFrameMsgs = [];
  let frameTab = 'remote';
  let switchOldEntry = null;
  let switchPauseTimer = 0;
  let deactivatingEntry = null;
  let deactivateTimer = 0;
  let sideProcDesc = true;
  let netSample = null;
  let adbNetIp = '';
  let adbNetEnabled = false;

  let treeSerial = '';
  let treeCache = new Map();
  let treeErrors = new Map();
  let treeOpen = new Set(['/']);
  let treeLoading = new Set();
  let activePath = '/';
  const HIDDEN_DIRS = new Set(['acct','config','d','dev','linkerconfig','lost+found','proc','sys']);
  const PRIORITY_DIRS = ['sdcard','storage','data','system','vendor','cache','mnt','product','odm','oem'];

  function esc(s){
    return String(s == null ? '' : s)
      .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
      .replace(/"/g,'&quot;').replace(/'/g,'&#39;');
  }
  function fmtBytes(n){
    n = Number(n) || 0;
    if (n < 1024) return Math.round(n) + ' B';
    const units = ['KB','MB','GB','TB'];
    let i = -1;
    do { n /= 1024; i++; } while (n >= 1024 && i < units.length - 1);
    return (n >= 100 ? n.toFixed(0) : n.toFixed(1)) + ' ' + units[i];
  }
  function fmtSpeed(v){
    v = Math.max(0, Number(v) || 0);
    if (v < 1024) return Math.round(v) + ' B/s';
    if (v < 1048576) return (v / 1024).toFixed(2) + ' KB/s';
    return (v / 1048576).toFixed(2) + ' MB/s';
  }

  const adbXferBySerial = new Map();
  const adbXferById = new Map();
  let adbXferSeq = 0;
  let adbXferPaint = 0;
  function adbXferKey(serial){
    return String(serial || '').trim();
  }
  function adbXferBucket(key){
    let a = adbXferBySerial.get(key);
    if (!a){ a = []; adbXferBySerial.set(key, a); }
    return a;
  }
  function adbXferCurrent(){
    const key = adbXferKey(activeSerial);
    return key ? (adbXferBySerial.get(key) || []) : [];
  }
  function adbXferLabel(type){
    return ({ upload:'上传', download:'下载', install:'安装', uninstall:'卸载', export:'导出' })[type] || '任务';
  }
  function adbXferTick(){
    if (adbXferPaint) return;
    adbXferPaint = requestAnimationFrame(()=>{ adbXferPaint = 0; paintAdbXfers(); });
  }
  function paintAdbXfers(){
    const dock = $('adbXferDock');
    const list = $('adbXferList');
    const runWrap = $('adbXferRunning');
    const runTxt = $('adbXferRunningText');
    const clearBtn = $('adbXferClear');
    if (!dock || !list) return;
    const all = adbXferCurrent();
    dock.hidden = !all.length;
    if (all.length){
      const listH = Math.min(all.length, 6) * 29;
      dock.style.height = (31 + listH) + 'px';
    } else {
      dock.style.height = '';
    }
    const running = all.filter(t=>t.status === 'running').length;
    if (runWrap){
      runWrap.hidden = !running;
      if (runTxt) runTxt.textContent = running;
    }
    const finished = all.length - running;
    if (clearBtn){
      clearBtn.hidden = !finished;
      clearBtn.disabled = !finished;
    }
    if (!all.length){
      list.innerHTML = '';
      return;
    }
    list.innerHTML = all.map(t=>{
      const actionType = t.type === 'install' || t.type === 'uninstall' || t.type === 'export';
      const state = t.status === 'running'
        ? (t.size > 0 && t.pct > 0 ? Math.round(t.pct || 0) + '%' : '…')
        : t.status === 'done' ? (actionType ? '完成' : '100%') : t.status === 'canceled' ? '已取消' : '失败';
      const cls = t.status === 'running' ? 'running' : (t.status === 'done' ? 'done' : (t.status === 'canceled' ? 'canceled' : 'fail'));
      const spd = t.status === 'running'
        ? (t.speed > 0 ? fmtSpeed(t.speed) : '—')
        : (t.status === 'done' && t.avgSpeed > 0 ? fmtSpeed(t.avgSpeed) : '—');
      const clickable = (t.type === 'download' || t.type === 'export') && t.status === 'done' && t.dir;
      const showPath = (t.type === 'upload' || t.type === 'download') && t.path;
      return `<div class="xfer-row ${t.type} ${cls}${clickable ? ' clickable' : ''}" data-adb-xfer-id="${t.id}" title="${esc(t.msg || t.path || t.name)}">
        <span class="xfer-type">${adbXferLabel(t.type)}</span>
        <span class="xfer-name">${esc(t.name)}</span>
        ${showPath ? `<span class="xfer-path" title="${esc(t.path)}">${esc(t.path)}</span>` : ''}
        <span class="xfer-speed">${esc(spd)}</span>
        <span class="xfer-pct">${esc(state)}</span>
      </div>`;
    }).join('');
  }
  function adbXferBegin(type, name, path, size, serial){
    const key = adbXferKey(serial || activeSerial);
    if (!key) return 0;
    const now = Date.now();
    const t = {
      id:'ax' + (++adbXferSeq), serial:key, type, name:name || String(path || '').split('/').pop() || '未命名',
      path:path || '', size:Number(size) || 0, status:'running', pct:0,
      ts:now, startTs:now, bytes:0, speed:0, avgSpeed:0, msg:'', dir:'',
      bpTs:now, bpBytes:0
    };
    adbXferById.set(t.id, t);
    const bucket = adbXferBucket(key);
    bucket.unshift(t);
    if (bucket.length > 60){
      const dropped = bucket.splice(60);
      dropped.forEach((x)=>{ adbXferById.delete(x.id); });
    }
    adbXferTick();
    return t.id;
  }
  function adbXferUpdate(id, pct, bytes){
    const t = adbXferById.get(id);
    if (!t || t.status !== 'running') return;
    t.pct = Math.max(0, Math.min(100, Number(pct) || 0));
    if (typeof bytes === 'number' && isFinite(bytes)){
      t.bytes = Math.max(t.bytes || 0, bytes);
      const now = Date.now();
      const dt = (now - t.bpTs) / 1000;
      if (dt >= 0.4){
        const inst = dt > 0 ? (t.bytes - t.bpBytes) / dt : 0;
        t.speed = t.speed > 0 ? (t.speed * 0.55 + inst * 0.45) : inst;
        t.bpTs = now;
        t.bpBytes = t.bytes;
      }
    }
    adbXferTick();
  }
  function adbXferFinish(id, ok, extra){
    const t = adbXferById.get(id);
    if (!t) return;
    t.speed = 0;
    const canceled = !!(extra && extra.canceled);
    t.status = canceled ? 'canceled' : (ok ? 'done' : 'fail');
    if (extra){
      if (extra.size) t.size = Number(extra.size) || t.size;
      if (extra.msg) t.msg = String(extra.msg);
      if (extra.dir) t.dir = String(extra.dir);
    }
    if (ok && !canceled){
      t.pct = 100;
      if (t.size) t.bytes = Math.max(t.bytes || 0, t.size);
    }
    const dur = (Date.now() - (t.startTs || t.ts)) / 1000;
    if (ok && !canceled && t.bytes && dur > 0.2) t.avgSpeed = t.bytes / dur;
    adbXferTick();
  }
  window.adbXfer = { begin:adbXferBegin, update:adbXferUpdate, finish:adbXferFinish };
  (function(){
    const list = $('adbXferList');
    const clearBtn = $('adbXferClear');
    if (list){
      list.addEventListener('dblclick', (e)=>{
        const row = e.target.closest('.xfer-row.clickable');
        if (!row) return;
        const t = adbXferById.get(row.getAttribute('data-adb-xfer-id'));
        if (t && t.dir) fetch('/openfolder?path=' + encodeURIComponent(t.dir)).catch(()=>{});
      });
    }
    if (clearBtn){
      clearBtn.addEventListener('click', (e)=>{
        e.stopPropagation();
        const key = adbXferKey(activeSerial);
        if (!key) return;
        const bucket = adbXferBySerial.get(key);
        if (!bucket) return;
        for (let i = bucket.length - 1; i >= 0; i--){
          if (bucket[i].status !== 'running'){
            adbXferById.delete(bucket[i].id);
            bucket.splice(i, 1);
          }
        }
        if (!bucket.length) adbXferBySerial.delete(key);
        adbXferTick();
      });
    }
  })();
  function updateNetSpeed(r, serial){
    const iface = r.net_iface || '';
    let serialIp = '';
    if (serial){
      const m = String(serial).match(/^(\d{1,3}(?:\.\d{1,3}){3})(?::\d+)?$/);
      if (m) serialIp = m[1];
    }
    const ip = serialIp || r.net_ip || '';
    adbNetIp = iface ? ip : '';
    adbNetEnabled = !!iface;
    setText('adbNetIface', iface || '—');
    const netName = $('adbNetIface');
    if (netName) netName.removeAttribute('title');
    if (adbNetTip && !adbNetTip.hidden) showAdbNetTip();
    if (!iface){
      netSample = null;
      setText('adbNetTx', '—');
      setText('adbNetRx', '—');
      return;
    }
    const rx = Math.max(0, Number(r.net_rx) || 0);
    const tx = Math.max(0, Number(r.net_tx) || 0);
    const now = performance.now();
    if (!netSample || netSample.serial !== serial || rx < netSample.rx || tx < netSample.tx){
      netSample = { serial, rx, tx, t: now };
      setText('adbNetTx', '0 B/s');
      setText('adbNetRx', '0 B/s');
      return;
    }
    const dt = (now - netSample.t) / 1000;
    if (dt < 0.2) return;
    setText('adbNetTx', fmtSpeed((tx - netSample.tx) / dt));
    setText('adbNetRx', fmtSpeed((rx - netSample.rx) / dt));
    netSample = { serial, rx, tx, t: now };
  }
  let adbNetTip = null;
  function hideAdbNetTip(){
    if (adbNetTip) adbNetTip.hidden = true;
  }
  function showAdbNetTip(){
    if (!adbNetTip) adbNetTip = $('adbNetIpTip');
    const row = $('adbNetIfaceRow');
    if (!adbNetTip || !row) return;
    let rows = '';
    if (adbNetEnabled && adbNetIp)
      rows = '<div class="ip-row"><span class="ip-k">IPv4</span><span class="ip-v">' + esc(adbNetIp) + '</span></div>';
    else
      rows = '<div class="ip-row"><span class="ip-k">IP</span><span class="ip-v">' + (adbNetEnabled ? '未获取到地址' : '未检测到网络接口') + '</span></div>';
    adbNetTip.innerHTML = rows;
    adbNetTip.hidden = false;
    const r = row.getBoundingClientRect();
    const tw = adbNetTip.offsetWidth || 200;
    const th = adbNetTip.offsetHeight || 36;
    const left = Math.max(8, Math.floor(r.left - tw - 8));
    const top = Math.max(8, Math.min(window.innerHeight - th - 8, Math.floor(r.top + (r.height - th) / 2)));
    adbNetTip.style.left = left + 'px';
    adbNetTip.style.top = top + 'px';
  }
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
  function adbApi(action, params){
    return fetch('/adb/api', {
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify(Object.assign({action}, params || {}))
    }).then((r)=>r.json()).catch(()=>({ok:false, error:'请求失败'}));
  }
  function currentTheme(){
    const t = document.documentElement.dataset.theme || 'dark';
    return t === 'light' ? 'light' : (t === 'glass' ? 'glass' : 'dark');
  }
  function frameThemeMsg(){
    const cs = getComputedStyle(document.documentElement);
    const vars = {};
    ['--glass-a','--glass-blur','--accent','--accent-2','--accent-soft','--accent-line'].forEach((k)=>{
      const v = cs.getPropertyValue(k);
      if (v && v.trim()) vars[k] = v.trim();
    });
    return {type:'adb-theme', theme:currentTheme(), vars};
  }
  function applyTreeVisibility(){
    const layout = document.querySelector('.layout');
    if (!layout) return;
    layout.classList.remove('tree-hidden');
  }
  function updateTreeFoot(){
    const foot = $('treeFoot');
    if (foot) foot.textContent = 'ADB · ' + activePath;
    const empty = $('treeEmpty');
    if (empty) empty.hidden = true;
  }
  function currentLang(){
    return document.documentElement.dataset.uiLang || 'zh-Hans';
  }
  function activeEntry(){
    return currentEntry;
  }
  function postToEntry(entry, msg, force){
    if (!entry || !entry.el || !entry.el.contentWindow) return;
    if (!force && !entry.ready){
      entry.pending.push(msg);
      if (entry === currentEntry) pendingFrameMsgs = entry.pending;
      return;
    }
    try { entry.el.contentWindow.postMessage(msg, location.origin); } catch(e){}
  }
  function createFrameEntry(serial, model){
    const el = document.createElement('iframe');
    el.className = 'adb-work-frame';
    el.setAttribute('title', 'ADB 设备操作窗口');
    el.dataset.serial = serial;
    const entry = { el, serial, model:model || '', ready:false, pending:[], tab:'remote' };
    frames.set(serial, entry);
    const u = '/adb.html?paused=1&embed=1&serial=' + encodeURIComponent(serial) +
      '&theme=' + encodeURIComponent(currentTheme()) +
      (model ? '&model=' + encodeURIComponent(model) : '') +
      '&lang=' + encodeURIComponent(currentLang());
    el.addEventListener('load', ()=>{
      let pathname = '';
      try { pathname = el.contentWindow && el.contentWindow.location ? el.contentWindow.location.pathname : ''; } catch(e){ return; }
      if (pathname !== '/adb.html') return;
      entry.ready = true;
      const queued = entry.pending.slice();
      entry.pending = [];
      const send = (m)=>{ try { el.contentWindow.postMessage(m, location.origin); } catch(e){} };
      queued.forEach((m)=>{ if (m && m.type !== 'adb-resume' && m.type !== 'adb-pause') send(m); });
      send(frameThemeMsg());
      send({ type:'adb-lang', lang:currentLang() });
      send({ type:'adb-overlay', hidden:hasParentOverlay() });
      if (currentEntry === entry){
        frameReady = true;
        pendingFrameMsgs = entry.pending;
        syncParentOverlay(true);
        send({ type:'adb-resume' });
      } else {
        send({ type:'adb-pause' });
      }
    });
    el.src = u;
    if (workHost) workHost.appendChild(el);
    return entry;
  }
  function pauseFrameEntry(entry){
    if (!entry) return;
    entry.el.classList.remove('active');
    if (entry.ready) postToEntry(entry, { type:'adb-pause' }, true);
  }
  function releasePendingSwitch(){
    if (!switchOldEntry) return;
    const old = switchOldEntry;
    switchOldEntry = null;
    if (switchPauseTimer){ clearTimeout(switchPauseTimer); switchPauseTimer = 0; }
    pauseFrameEntry(old);
  }
  function deferPauseOld(entry){
    if (switchOldEntry && switchOldEntry !== entry){
      const earlier = switchOldEntry;
      switchOldEntry = null;
      pauseFrameEntry(earlier);
    }
    switchOldEntry = entry;
    if (switchPauseTimer) clearTimeout(switchPauseTimer);
    switchPauseTimer = setTimeout(()=>{
      switchPauseTimer = 0;
      const old = switchOldEntry;
      switchOldEntry = null;
      pauseFrameEntry(old);
    }, 220);
  }
  function setIframeSerial(serial, model){
    if (!workHost) return;
    let entry = frames.get(serial);
    if (!entry) entry = createFrameEntry(serial, model);
    if (switchOldEntry === entry){
      if (switchPauseTimer){ clearTimeout(switchPauseTimer); switchPauseTimer = 0; }
      switchOldEntry = null;
    }
    const prev = currentEntry;
    currentEntry = entry;
    frame = entry.el;
    frameReady = entry.ready;
    pendingFrameMsgs = entry.pending;
    frameTab = entry.tab || 'remote';
    entry.el.classList.add('active');
    if (prev && prev !== entry){
      prev.el.classList.remove('active');
      if (prev.ready && entry.ready){
        deferPauseOld(prev);
      } else {
        pauseFrameEntry(prev);
      }
    }
    if (entry.ready){
      postToEntry(entry, frameThemeMsg(), true);
      postToEntry(entry, { type:'adb-lang', lang:currentLang() }, true);
    }
  }
  function sendToFrame(msg){
    const entry = currentEntry;
    if (!entry) return;
    postToEntry(entry, msg, false);
  }
  function postFrameNow(msg){
    const entry = currentEntry;
    if (!entry || !entry.el || !entry.el.contentWindow) return;
    try { entry.el.contentWindow.postMessage(msg, location.origin); } catch(e){}
  }
  window.__adbFramePost = postFrameNow;
  try {
    new MutationObserver(()=>{ sendToFrame(frameThemeMsg()); })
      .observe(document.documentElement, { attributes:true, attributeFilter:['data-theme','style','data-glass-clear'] });
  } catch(e){}

  let parentOverlayOn = false;
  let overlayTimer = 0;
  function hasParentOverlay(){
    return !!document.querySelector('.modal:not([hidden]), .preset-menu:not([hidden]), .host-menu:not([hidden]), .ctx-menu:not([hidden]), .net-iface-menu:not([hidden])');
  }
  function syncParentOverlay(force){
    const on = hasParentOverlay();
    if (!force && on === parentOverlayOn) return;
    parentOverlayOn = on;
    if (activeSession || frameReady) sendToFrame({type:'adb-overlay', hidden:on});
  }
  function scheduleParentOverlaySync(){
    if (overlayTimer) return;
    overlayTimer = setTimeout(()=>{ overlayTimer = 0; syncParentOverlay(); }, 0);
  }
  try {
    new MutationObserver(scheduleParentOverlaySync)
      .observe(document.body, { subtree:true, childList:true, attributes:true, attributeFilter:['hidden','class','style'] });
    document.addEventListener('click', scheduleParentOverlaySync, true);
    document.addEventListener('keydown', scheduleParentOverlaySync, true);
  } catch(e){}

  let relayoutTimer = 0;
  function notifyRelayout(){
    if (relayoutTimer) return;
    relayoutTimer = setTimeout(()=>{
      relayoutTimer = 0;
      sendToFrame({type:'adb-relayout'});
    }, 60);
  }
  window.addEventListener('resize', notifyRelayout);
  document.addEventListener('fullscreenchange', notifyRelayout);
  try {
    if (window.ResizeObserver){
      new ResizeObserver(notifyRelayout).observe(document.documentElement);
    }
  } catch(e){}

  function fmtUptime(sec){
    const n = Math.max(0, Math.floor(Number(sec) || 0));
    const d = Math.floor(n / 86400);
    const h = Math.floor((n % 86400) / 3600);
    const m = Math.floor((n % 3600) / 60);
    const s = n % 60;
    if (d > 0) return d + '天 ' + h + '小时 ' + m + '分';
    if (h > 0) return h + '小时 ' + m + '分';
    if (m > 0) return m + '分 ' + s + '秒';
    return s + '秒';
  }
  function uptimeBootTitle(sec){
    const d = new Date(Date.now() - Math.max(0, Number(sec) || 0) * 1000);
    const p = (n)=>String(n).padStart(2, '0');
    return '开机于 ' + d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds());
  }
  function setText(id, v, title){
    const e = $(id);
    if (!e) return;
    const t = (v == null || v === '') ? '—' : String(v);
    e.textContent = t;
    if (title !== undefined) e.title = title;
  }
  function setRing(id, pct){
    const e = $(id);
    if (!e) return;
    const p = Math.max(0, Math.min(100, Number(pct) || 0));
    e.setAttribute('stroke-dasharray', (p * .75).toFixed(2) + ' ' + (100 - p * .75).toFixed(2));
  }
  function setBar(id, pct){
    const e = $(id);
    if (!e) return;
    const p = Math.max(0, Math.min(100, Number(pct) || 0));
    e.style.width = p.toFixed(1) + '%';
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
  function mountLabel(m){
    const map = {'/data':'内部存储','/':'System','/system':'System','/cache':'缓存分区','/vendor':'厂商分区','/storage/emulated':'共享存储'};
    return map[m] || m;
  }
  const SOC_VENDOR_LOCALE = {
    Qualcomm: { zh:'高通', hant:'高通', en:'Qualcomm' },
    MediaTek: { zh:'联发科', hant:'聯發科', en:'MediaTek' },
    Allwinner: { zh:'全志', hant:'全志', en:'Allwinner' },
    Amlogic: { zh:'晶晨', hant:'晶晨', en:'Amlogic' },
    Rockchip: { zh:'瑞芯微', hant:'瑞芯微', en:'Rockchip' },
    Samsung: { zh:'三星', hant:'三星', en:'Samsung' },
    Unisoc: { zh:'紫光展锐', hant:'紫光展銳', en:'Unisoc' },
    HiSilicon: { zh:'海思', hant:'海思', en:'HiSilicon' },
    Google: { zh:'谷歌', hant:'谷歌', en:'Google' }
  };
  function friendlySocName(r){
    const vendor = String(r.soc_vendor || '').trim();
    const loc = SOC_VENDOR_LOCALE[vendor];
    if (loc) return loc.en;
    return vendor || '—';
  }
  function renderStatus(r, serial){
    const model = r.model || '未知设备';
    const memTotal = Number(r.mem_total) || 0;
    const memAvail = Number(r.mem_avail) || 0;
    const memUsed = Math.max(0, memTotal - memAvail);
    const memPct = memTotal ? memUsed / memTotal * 100 : 0;
    const availPct = memTotal ? memAvail / memTotal * 100 : 0;
    const cpuPct = Math.max(0, Math.min(100, Number(r.cpu_usage) || 0));

    const gpuRaw = String(r.gpu_model || '未知')
      .replace(/\((tm|r)\)/gi, ' ')
      .replace(/^qualcomm[,\s]+/i, '')
      .replace(/\s+/g, ' ')
      .trim() || '未知';
    const gpuShort = gpuRaw.match(/^(Adreno\s+\w+|Mali(?:-\w+)?|PowerVR\s*\w*|IMG\s*\w+)/i);
    const gpu = (gpuShort ? gpuShort[1] : gpuRaw);
    const gpuTitle = gpu + (r.opengl ? ' · GL ' + r.opengl : '');
    const socDisplay = friendlySocName(r);
    const socCell = socDisplay;
    const res = r.wm && r.wm.width ? (r.wm.width + '×' + r.wm.height) : '';
    const dpi = r.wm && r.wm.density ? String(r.wm.density) : '';
    const resDpi = [res, dpi].filter(Boolean).join('·') || '—';
    const resTitle = r.wm && r.wm.density ? ([res, r.wm.density + ' dpi'].filter(Boolean).join('·')) : resDpi;
    const vendor = [r.manufacturer, r.device].filter(Boolean).join(' · ') || '—';
    const android = r.android ? String(r.android) : '—';
    const sdk = r.sdk ? ('API ' + r.sdk) : '—';

    const badge = $('adbRootBadge');
    if (badge){
      badge.textContent = r.rooted ? 'ROOT' : '未 ROOT';
      badge.className = 'stat-badge' + (r.rooted ? '' : ' warn');
      badge.title = r.rooted ? '已获取 Root 权限' : '未获取 Root 权限';
    }
    setText('adbHostSerial', r.serialno || serial, r.serialno || serial);
    setText('adbHostSoc', socDisplay, socDisplay);
    setText('adbHostModel', model, model);
    setText('adbHostAndroid', android, 'Android ' + android);
    setText('adbHostSdk', sdk, 'SDK ' + (r.sdk || '—'));
    setText('adbHostArch', r.abi || '—', r.abi);
    setText('adbHostVendor', vendor, vendor);
    setText('adbHostRes', resDpi, resTitle);
    setText('adbHostGpu', gpu, gpuTitle);
    setText('adbHostKernel', r.kernel || '—', r.kernel || '—');
    const uptimeSec = r.uptime != null && isFinite(Number(r.uptime)) ? Number(r.uptime) : null;
    setText('adbHostUptime', uptimeSec == null ? '—' : fmtUptime(uptimeSec), uptimeSec == null ? '—' : uptimeBootTitle(uptimeSec));
    window.__adbUiInfo = {
      serial: serial,
      serialno: r.serialno || serial,
      model: model,
      android: android,
      kernel: r.kernel || '',
      sdk: r.sdk || '',
      arch: r.abi || '',
      rooted: !!r.rooted
    };
    try { if (typeof window.__adbConnbarSync === 'function') window.__adbConnbarSync(); } catch(e){}
    const connAndroid = $('adbConnAndroid');
    if (connAndroid) connAndroid.value = android;

    setText('adbCpuCores', ((r.cpu_cores || 0) || '—') + ' 核');
    setText('adbCpuPct', Math.round(cpuPct));
    setText('adbCpuRate', cpuPct.toFixed(1) + '%');
    setRing('adbCpuRingFill', cpuPct);
    setBar('adbCpuBar', cpuPct);
    const temps = (r.temps || []).map((t)=>({ name:tempName(t), temp:Number(t.temp) })).filter((t)=>isFinite(t.temp) && t.temp >= 10 && t.temp <= 120);
    let avgTemp = null;
    if (temps.length){
      avgTemp = temps.reduce((sum, t)=>sum + t.temp, 0) / temps.length;
    } else if (r.cpu_temp != null && isFinite(Number(r.cpu_temp)) && Number(r.cpu_temp) >= 10 && Number(r.cpu_temp) <= 120){
      avgTemp = Number(r.cpu_temp);
    }
    let socTemp = null;
    const rawCpuTemp = r.cpu_temp != null ? Number(r.cpu_temp) : NaN;
    if (isFinite(rawCpuTemp) && rawCpuTemp >= 10 && rawCpuTemp <= 120) socTemp = rawCpuTemp;
    else if (avgTemp != null) socTemp = avgTemp;
    const socTempText = socTemp == null ? '—' : socTemp.toFixed(1) + '°C';
    const socSummary = (socCell && socCell !== '—') ? (socCell + ' · ' + socTempText) : socTempText;
    setText('adbCpuSummary', socSummary, socSummary);

    setText('adbMemPct', Math.round(memPct));
    setText('adbMemRamPct', Math.round(memPct) + '%');
    setRing('adbMemRingFill', memPct);
    setBar('adbMemUsed', memPct);
    setText('adbMemText', fmtBytes(memUsed) + ' / ' + fmtBytes(memTotal), fmtBytes(memUsed) + ' / ' + fmtBytes(memTotal));

    const diskList = $('adbDiskList');
    if (diskList){
      const seenMounts = new Set();
      const storage = (r.storage || []).map((s)=>{
        const raw = String(s.mount || '');
        const mount = (raw.startsWith('/mnt/pass_through/') && raw.endsWith('/emulated')) ? '/data' : raw;
        return Object.assign({}, s, { mount });
      }).filter((s)=>{
        const key = s.mount || '';
        if (seenMounts.has(key)) return false;
        seenMounts.add(key);
        return true;
      });
      diskList.innerHTML = storage.length ? storage.map((s)=>{
        const pRaw = s.size ? (s.used / s.size * 100) : (parseFloat(s.use) || 0);
        const p = Math.max(0, Math.min(100, pRaw));
        const cls = p > 88 ? 'crit' : (p > 72 ? 'warn' : '');
        const label = mountLabel(s.mount);
        const pctTxt = s.use || Math.round(p) + '%';
        const useLine = (label !== s.mount ? s.mount + ' · ' : '') + fmtBytes(s.used) + ' / ' + fmtBytes(s.size);
        return '<div class="disk-item" data-path="' + esc(s.mount || '') + '" title="' + esc(s.mount || '') + '">' +
          '<div class="disk-top"><span class="disk-mnt">' + esc(label) + '</span><span class="disk-pct ' + cls + '">' + esc(pctTxt) + '</span></div>' +
          '<div class="disk-bar"><div class="disk-fill ' + cls + '" style="width:' + (p || 1).toFixed(1) + '%"></div></div>' +
          '<div class="disk-use">' + esc(useLine) + '</div>' +
          '</div>';
      }).join('') : '<div class="disk-empty">无存储信息</div>';
    }
    updateNetSpeed(r, serial);
  }
  function renderOffline(msg){
    const badge = $('adbRootBadge');
    if (badge){ badge.textContent = '离线'; badge.className = 'stat-badge warn'; badge.title = msg || '设备离线'; }
    setText('adbHostSerial', '离线', msg || '设备离线');
    ['adbHostSoc','adbHostModel','adbHostAndroid','adbHostSdk','adbHostArch','adbHostRes','adbHostGpu','adbHostKernel','adbHostUptime','adbCpuInfo','adbMemText','adbMemRamPct']
      .forEach((id)=>setText(id, '—'));
    setText('adbCpuSummary', '—');
    if (window.__adbUiInfo && window.__adbUiInfo.serial === activeSerial) window.__adbUiInfo = null;
    const connAndroid = $('adbConnAndroid');
    if (connAndroid) connAndroid.value = '—';
    setText('adbCpuCores', '— 核');
    setText('adbCpuPct', '0'); setText('adbCpuRate', '0.0%');
    setRing('adbCpuRingFill', 0); setBar('adbCpuBar', 0);
    setText('adbMemPct', '0'); setRing('adbMemRingFill', 0); setBar('adbMemUsed', 0);
    const diskList = $('adbDiskList');
    if (diskList) diskList.innerHTML = '<div class="disk-empty">' + esc(msg || '设备离线') + '</div>';
    const tbody = $('adbSideProcBody');
    if (tbody) tbody.innerHTML = '';
    const empty = $('adbSideProcEmpty');
    if (empty){ empty.hidden = false; empty.textContent = msg || '设备离线'; }
    const cnt = $('adbProcCount');
    if (cnt) cnt.textContent = '—';
    netSample = null;
    adbNetIp = '';
    adbNetEnabled = false;
    hideAdbNetTip();
    setText('adbNetIface', '—');
    const netName = $('adbNetIface');
    if (netName) netName.removeAttribute('title');
    setText('adbNetTx', '—');
    setText('adbNetRx', '—');
  }
  async function loadStatus(){
    if (!activeSerial) return;
    const serial = activeSerial;
    const epoch = activeSession ? (activeSession.adbStateEpoch || 0) : 0;
    const r = await adbApi('info', {serial});
    if (serial !== activeSerial || !activeSession) return;
    if ((activeSession.adbStateEpoch || 0) !== epoch) return;
    if (!r.ok){
      renderOffline(r.error || '设备离线');
      if (typeof window.setAdbSessionOnline === 'function') window.setAdbSessionOnline(serial, false, r.error || '设备离线');
      return;
    }
    statusCache.set(serial, r);
    renderStatus(r, serial);
    if (typeof window.setAdbSessionOnline === 'function') window.setAdbSessionOnline(serial, true, '');
  }
  async function loadSideProcs(){
    if (!activeSerial) return;
    const serial = activeSerial;
    const r = await adbApi('processes', {serial});
    if (serial !== activeSerial || !activeSession) return;
    const tbody = $('adbSideProcBody');
    const empty = $('adbSideProcEmpty');
    const cnt = $('adbProcCount');
    if (!tbody) return;
    if (!r.ok){
      tbody.innerHTML = '';
      if (empty){ empty.hidden = false; empty.textContent = r.error || '设备离线'; }
      if (cnt) cnt.textContent = '—';
      return;
    }
    const all = (r.procs || []).slice().sort((a, b)=>{
      const d = (Number(b.rss) || 0) - (Number(a.rss) || 0);
      return sideProcDesc ? d : -d;
    });
    const ind = $('adbSideProcSortMemInd');
    if (ind) ind.textContent = sideProcDesc ? '▼' : '▲';
    if (cnt) cnt.textContent = String(all.length);
    if (!all.length){
      tbody.innerHTML = '';
      if (empty){ empty.hidden = false; empty.textContent = '无进程信息'; }
      return;
    }
    if (empty) empty.hidden = true;
    const exist = new Map();
    Array.from(tbody.children).forEach((tr)=>{
      const pid = tr.dataset && tr.dataset.pid;
      if (pid) exist.set(String(pid), tr);
    });
    const keep = new Set();
    let cur = tbody.firstElementChild;
    all.forEach((p)=>{
      const pid = String(p.pid);
      const name = p.name || '?';
      const label = p.label || '';
      const tip = label ? (label + ' · ' + name) : name;
      const mem = fmtBytes((Number(p.rss) || 0) * 1024);
      let tr = exist.get(pid);
      if (!tr){
        tr = document.createElement('tr');
        tr.dataset.pid = pid;
        tr.dataset.name = name;
        tr.title = '右键：复制 PID / 终止进程';
        tr.innerHTML = '<td class="c-pid" title="双击复制 PID"></td><td class="c-mem"></td><td class="cmd"></td>';
      }
      tr.dataset.name = name;
      const cpid = tr.children[0], cmem = tr.children[1], ccmd = tr.children[2];
      if (cpid.textContent !== pid) cpid.textContent = pid;
      if (cmem.textContent !== mem) cmem.textContent = mem;
      const dispHtml = label ? '<span class="side-proc-label">' + esc(label) + '</span><span class="side-proc-sep">·</span>' + esc(name) : esc(name);
      if (ccmd.dataset.disp !== dispHtml){ ccmd.dataset.disp = dispHtml; ccmd.innerHTML = dispHtml; }
      if (ccmd.title !== tip) ccmd.title = tip;
      keep.add(tr);
      if (tr === cur) cur = cur.nextElementSibling;
      else tbody.insertBefore(tr, cur);
    });
    Array.from(tbody.children).forEach((tr)=>{
      if (!keep.has(tr)) tr.remove();
    });
    syncSideProcCaps();
  }
  function syncSideProcCaps(){
    const sc = document.querySelector('.adb-side-panel .proc-scroll');
    const top = $('adbSideProcCapTop'), end = $('adbSideProcCapEnd');
    if (!sc || !top || !end) return;
    const can = sc.scrollHeight > sc.clientHeight + 1;
    if (top.hidden !== !can) top.hidden = !can;
    if (end.hidden !== !can) end.hidden = !can;
  }
  let pidCtxEl = null;
  function hidePidCtx(){
    if (pidCtxEl){ pidCtxEl.remove(); pidCtxEl = null; }
  }
  function copySidePid(pid){
    const txt = String(pid);
    if (typeof window.copyText === 'function'){
      window.copyText(txt, '已复制 PID ' + txt);
      return;
    }
    try { navigator.clipboard.writeText(txt).catch(()=>{}); } catch(e){}
    if (window.toast) window.toast('已复制 PID ' + txt, 'ok');
  }
  function showPidCtxMenu(x, y, pid, pname){
    hideTreeCtx();
    hidePidCtx();
    const serial = activeSerial;
    const m = document.createElement('div');
    m.className = 'ctx-menu';
    const title = document.createElement('div');
    title.className = 'ctx-title';
    title.textContent = 'PID ' + pid;
    m.appendChild(title);
    const bCopy = document.createElement('button');
    bCopy.type = 'button';
    bCopy.className = 'ctx-item';
    bCopy.textContent = '复制 PID';
    bCopy.addEventListener('click', (ev)=>{
      ev.stopPropagation();
      hidePidCtx();
      copySidePid(pid);
    });
    m.appendChild(bCopy);
    const sep = document.createElement('div');
    sep.className = 'ctx-sep';
    m.appendChild(sep);
    const bKill = document.createElement('button');
    bKill.type = 'button';
    bKill.className = 'ctx-item danger';
    bKill.textContent = '终止进程';
    bKill.addEventListener('click', (ev)=>{
      ev.stopPropagation();
      hidePidCtx();
      if (!serial || !window.showConfirm) return;
      window.showConfirm({
        title: '终止进程',
        text: '确定终止进程 ' + pid + (pname ? '（' + pname + '）' : '') + '？',
        okText: '终止进程',
        danger: true,
        onOk: async ()=>{
          const r = await adbApi('kill', { serial, pid });
          if (r && r.ok){
            if (window.toast) window.toast('已终止进程 ' + pid, 'ok');
            loadSideProcs();
          } else if (window.toast) {
            window.toast((r && (r.error || r.msg)) || '终止失败', 'err');
          }
        }
      });
    });
    m.appendChild(bKill);
    document.body.appendChild(m);
    const r = m.getBoundingClientRect();
    m.style.left = Math.max(4, Math.min(x, window.innerWidth - r.width - 6)) + 'px';
    m.style.top = Math.max(4, Math.min(y, window.innerHeight - r.height - 6)) + 'px';
    pidCtxEl = m;
  }
  const sideProcBody = $('adbSideProcBody');
  if (sideProcBody){
    sideProcBody.addEventListener('contextmenu', (e)=>{
      if (!document.body.classList.contains('adb-session-mode') || !activeSerial) return;
      const tr = e.target.closest('tr[data-pid]');
      if (!tr) return;
      e.preventDefault();
      e.stopPropagation();
      showPidCtxMenu(e.clientX, e.clientY, Number(tr.dataset.pid), tr.dataset.name || '');
    });
    sideProcBody.addEventListener('dblclick', (e)=>{
      const td = e.target.closest('td.c-pid');
      if (!td) return;
      const tr = td.closest('tr[data-pid]');
      if (!tr) return;
      copySidePid(tr.dataset.pid);
    });
  }
  function startStatusTimer(){
    stopStatusTimer();
    statusTimer = setInterval(loadStatus, 5000);
    procTimer = setInterval(loadSideProcs, 10000);
  }
  function stopStatusTimer(){
    if (statusTimer){ clearInterval(statusTimer); statusTimer = 0; }
    if (procTimer){ clearInterval(procTimer); procTimer = 0; }
  }
  const refreshBtn = $('adbStatusRefresh');
  if (refreshBtn) refreshBtn.addEventListener('click', ()=>{ loadStatus(); loadSideProcs(); });
  const sideSortBtn = $('adbSideProcSortMem');
  if (sideSortBtn) sideSortBtn.addEventListener('click', ()=>{
    sideProcDesc = !sideProcDesc;
    loadSideProcs();
  });
  const sideProcScroller = document.querySelector('.adb-side-panel .proc-scroll');
  if (sideProcScroller) sideProcScroller.addEventListener('scroll', syncSideProcCaps);
  const sideProcCapTop = $('adbSideProcCapTop'), sideProcCapEnd = $('adbSideProcCapEnd');
  if (sideProcCapTop) sideProcCapTop.addEventListener('click', ()=>{
    const sc = document.querySelector('.adb-side-panel .proc-scroll');
    if (sc) sc.scrollTop = 0;
    syncSideProcCaps();
  });
  if (sideProcCapEnd) sideProcCapEnd.addEventListener('click', ()=>{
    const sc = document.querySelector('.adb-side-panel .proc-scroll');
    if (sc) sc.scrollTop = sc.scrollHeight;
    syncSideProcCaps();
  });
  window.addEventListener('resize', syncSideProcCaps);
  setInterval(syncSideProcCaps, 500);

  function sortDirs(entries){
    return (entries || []).filter((e)=>{
      if (!e || !e.name) return false;
      const name = String(e.name);
      if (name.startsWith('.')) return false;
      if (HIDDEN_DIRS.has(name)) return false;
      return true;
    }).sort((a, b)=>{
      const ad = (a.dir || (a.link && a.name === 'sdcard')) ? 0 : 1;
      const bd = (b.dir || (b.link && b.name === 'sdcard')) ? 0 : 1;
      if (ad !== bd) return ad - bd;
      if (ad === 0){
        const ia = PRIORITY_DIRS.indexOf(a.name);
        const ib = PRIORITY_DIRS.indexOf(b.name);
        const pa = ia < 0 ? 999 : ia;
        const pb = ib < 0 ? 999 : ib;
        if (pa !== pb) return pa - pb;
      }
      return String(a.name).localeCompare(String(b.name));
    });
  }
  function renderTreeRows(path, depth){
    const entries = treeCache.get(path);
    if (!entries){
      return '';
    }
    const list = sortDirs(entries);
    const folderIco = '<span class="node-ico dir"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M1.7 3.9h4.4l1.3 1.5h7v7.6H1.7z" fill="currentColor" fill-opacity=".2"/><path d="M1.7 3.9h4.4l1.3 1.5h7v7.6H1.7z" fill="none"/></svg></span>';
    const fileIco = '<span class="node-ico file"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 1.8h5.1l2.9 2.9v9.5H4z" fill="currentColor" fill-opacity=".12"/><path d="M4 1.8h5.1l2.9 2.9v9.5H4z" fill="none"/><path d="M9.1 1.8v2.9h2.9" fill="none"/></svg></span>';
    if (!list.length){
      const err = treeErrors.get(path);
      const msg = err ? '无法读取：' + (/permission denied/i.test(err) ? '无权限访问' : err) : '（空目录）';
      return '<div class="adb-tree-empty" style="padding-left:' + (4 + depth * 13 + 21) + 'px">' + esc(msg) + '</div>';
    }
    return list.map((e)=>{
      const p = joinPath(path, e.name);
      const isDir = !!(e.dir || (e.link && e.name === 'sdcard'));
      if (!isDir){
        return '<div class="node">' +
          '<div class="node-row adb-tree-row adb-tree-file" data-adb-path="' + esc(p) + '" data-adb-file="1" style="padding-left:' + (4 + depth * 13) + 'px">' +
          '<span class="arrow leaf"></span>' + fileIco +
          '<span class="node-name" title="' + esc(p) + '">' + esc(e.name) + '</span>' +
          '<span class="adb-tree-size">' + esc(fmtBytes(e.size)) + '</span>' +
          '</div></div>';
      }
      const open = treeOpen.has(p);
      const active = activePath === p;
      let children = '';
      if (open){
        children = treeCache.has(p) ? renderTreeRows(p, depth + 1) : '';
      }
      return '<div class="node">' +
        '<div class="node-row adb-tree-row' + (active ? ' active' : '') + '" data-adb-path="' + esc(p) + '" style="padding-left:' + (4 + depth * 13) + 'px">' +
        '<span class="arrow' + (open ? ' open' : '') + '" data-tree-toggle="' + esc(p) + '" title="' + (open ? '收起' : '展开') + '"></span>' +
        folderIco +
        '<span class="node-name" title="' + esc(p) + '">' + esc(e.name) + '</span>' +
        '</div>' + children + '</div>';
    }).join('');
  }
  function renderAdbTree(){
    if (!treeSerial) return;
    const host = $('treeRoot');
    if (!host) return;
    const sc = host.closest('.tree-scroll');
    const keepTop = sc ? sc.scrollTop : 0;
    const rootOpen = treeOpen.has('/');
    const activeRoot = activePath === '/';
    const folderIco = '<span class="node-ico dir"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M1.7 3.9h4.4l1.3 1.5h7v7.6H1.7z" fill="currentColor" fill-opacity=".2"/><path d="M1.7 3.9h4.4l1.3 1.5h7v7.6H1.7z" fill="none"/></svg></span>';
    let html = '<div class="adb-tree"><div class="node">' +
      '<div class="node-row adb-tree-row root' + (activeRoot ? ' active' : '') + '" data-adb-path="/" style="padding-left:4px">' +
        '<span class="arrow' + (rootOpen ? ' open' : '') + '" data-tree-toggle="/" title="' + (rootOpen ? '收起' : '展开') + '"></span>' +
        folderIco +
        '<span class="node-name">设备根目录</span>' +
        '<span class="node-count">/</span>' +
      '</div>';
    if (rootOpen){
      html += renderTreeRows('/', 1);
    }
    html += '</div></div>';
    host.innerHTML = html;
    if (sc) sc.scrollTop = keepTop;
    updateTreeFoot();
  }
  function markActiveTreeRow(){
    const host = $('treeRoot');
    if (!host) return;
    host.querySelectorAll('.adb-tree-row').forEach((r)=>{
      r.classList.toggle('active', r.dataset.adbPath === activePath);
    });
    updateTreeFoot();
  }
  async function loadAdbTree(serial, force){
    const host = $('treeRoot');
    if (!host || !serial) return;
    if (!force && treeSerial === serial && treeCache.has('/')){
      renderAdbTree();
      return;
    }
    treeSerial = serial;
    treeCache = new Map();
    treeErrors = new Map();
    treeOpen = new Set(['/']);
    treeLoading = new Set();
    activePath = '/';
    host.innerHTML = '';
    const r = await adbApi('ls', {serial, path:'/'});
    if (treeSerial !== serial) return;
    if (!r.ok){
      host.innerHTML = '<div class="adb-tree-empty">无法读取设备目录：' + esc(r.error || '设备离线') + '</div>';
      updateTreeFoot();
      return;
    }
    treeCache.set('/', r.entries || []);
    treeErrors.delete('/');
    renderAdbTree();
  }
  async function toggleTreeNode(path){
    const serial = treeSerial;
    if (!serial) return;
    if (treeOpen.has(path)){
      treeOpen.delete(path);
      renderAdbTree();
      return;
    }
    treeOpen.add(path);
    if (!treeCache.has(path)){
      treeLoading.add(path);
      renderAdbTree();
      const r = await adbApi('ls', {serial, path});
      if (treeSerial !== serial) return;
      treeLoading.delete(path);
      if (r.ok){ treeCache.set(path, r.entries || []); treeErrors.delete(path); }
      else { treeCache.set(path, []); treeErrors.set(path, r.error || '无法读取目录'); }
    }
    renderAdbTree();
  }
  async function ensureTreeOpen(path){
    const serial = treeSerial;
    if (!serial || treeOpen.has(path)) return;
    treeOpen.add(path);
    if (!treeCache.has(path)){
      treeLoading.add(path);
      renderAdbTree();
      const r = await adbApi('ls', {serial, path});
      if (treeSerial !== serial) return;
      treeLoading.delete(path);
      if (r.ok){ treeCache.set(path, r.entries || []); treeErrors.delete(path); }
      else { treeCache.set(path, []); treeErrors.set(path, r.error || '无法读取目录'); }
    }
    renderAdbTree();
  }
  async function selectTreeNode(path){
    const serial = treeSerial;
    if (!serial) return;
    path = normPath(path);
    activePath = path;
    await ensureTreeOpen(path);
    if (treeSerial !== serial) return;
    renderAdbTree();
    updateTreeFoot();
  }
  async function openTreeNode(path){
    const serial = treeSerial;
    if (!serial) return;
    path = normPath(path);
    activePath = path;
    await ensureTreeOpen(path);
    if (treeSerial !== serial) return;
    renderAdbTree();
    sendToFrame({type:'adb-open-files', path});
  }
  function parentDirOf(p){
    p = normPath(p);
    if (p === '/') return '/';
    const i = p.lastIndexOf('/');
    return i <= 0 ? '/' : p.slice(0, i);
  }
  function baseNameOf(p){
    p = normPath(p);
    if (p === '/') return '/';
    return p.slice(p.lastIndexOf('/') + 1);
  }
  function dropTreeSubtree(p){
    p = normPath(p);
    for (const k of Array.from(treeCache.keys())) if (k === p || k.startsWith(p + '/')) treeCache.delete(k);
    for (const k of Array.from(treeErrors.keys())) if (k === p || k.startsWith(p + '/')) treeErrors.delete(k);
    for (const k of Array.from(treeOpen)) if (k === p || k.startsWith(p + '/')) treeOpen.delete(k);
  }
  function notifyFsChanged(path, extra){
    sendToFrame(Object.assign({type:'adb-fs-changed', path:normPath(path)}, extra || {}));
  }
  function treePrompt(title, text, value, placeholder){
    return new Promise((resolve)=>{
      const mask = document.createElement('div');
      mask.className = 'modal';
      mask.innerHTML = '<div class="modal-card confirm-card">' +
        '<div class="modal-head"><b>' + esc(title) + '</b><span class="modal-x" data-tp-x>✕</span></div>' +
        '<div class="modal-body confirm-body"><div class="confirm-text" style="font-size:13px">' + esc(text) + '</div>' +
        '<input class="modal-input" style="margin-top:8px" data-tp-input spellcheck="false" autocomplete="off" /></div>' +
        '<div class="modal-foot confirm-foot"><button class="mini-btn" data-tp-cancel type="button">取消</button>' +
        '<button class="mini-btn primary" data-tp-ok type="button">确定</button></div></div>';
      const inp = mask.querySelector('[data-tp-input]');
      inp.value = value || '';
      inp.placeholder = placeholder || '';
      const done = (val)=>{ try{ mask.remove(); }catch(e){} resolve(val); };
      mask.querySelector('[data-tp-ok]').addEventListener('click', ()=>done(inp.value.trim()));
      mask.querySelector('[data-tp-cancel]').addEventListener('click', ()=>done(''));
      mask.querySelector('[data-tp-x]').addEventListener('click', ()=>done(''));
      mask.addEventListener('mousedown', (e)=>{ if (e.target === mask) done(''); });
      inp.addEventListener('keydown', (e)=>{
        if (e.key === 'Enter'){ e.preventDefault(); e.stopPropagation(); done(inp.value.trim()); }
        else if (e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); done(''); }
      });
      document.body.appendChild(mask);
      setTimeout(()=>{ try{ inp.focus(); inp.select(); }catch(e){} }, 30);
    });
  }
  async function treeUpload(path){
    const serial = treeSerial;
    if (!serial) return;
    const pf = await fetch('/pickfiles').then((x)=>x.json()).catch(()=>({ok:0}));
    const list = (pf && Array.isArray(pf.paths)) ? pf.paths.filter(Boolean) : (pf && pf.path ? [pf.path] : []);
    if (!list.length) return;
    let ok = 0, fail = 0;
    for (const local of list){
      const name = String(local).split(/[\\/]/).pop();
      if (window.toast) window.toast('正在上传 ' + name + ' → ' + path + ' …');
      const xid = adbXferBegin('upload', name, joinPath(path, name), 0, serial);
      const r = await adbApi('file', { op:'push', serial, local, remote: path });
      if (r && r.ok){ ok++; adbXferFinish(xid, true); }
      else {
        fail++;
        const msg = (r && (r.error || r.msg)) || ('上传失败：' + name);
        adbXferFinish(xid, false, { msg });
        if (window.toast) window.toast(msg, 'err');
      }
    }
    if (window.toast) window.toast('已上传 ' + ok + ' 个文件到 ' + path + (fail ? '，失败 ' + fail + ' 个' : ''), fail ? 'err' : 'ok');
    await refreshTreeDir(path);
    notifyFsChanged(path);
  }
  function treeEntryFile(ent){
    return new Promise((resolve)=>{ try { ent.file((f)=>resolve(f), ()=>resolve(null)); } catch(e){ resolve(null); } });
  }
  function treeReadAll(reader){
    return new Promise((resolve)=>{
      const out = [];
      const next = ()=>{
        try {
          reader.readEntries((b)=>{
            if (!b || !b.length){ resolve(out); return; }
            for (let i = 0; i < b.length; i++) out.push(b[i]);
            next();
          }, ()=>resolve(out));
        } catch(e){ resolve(out); }
      };
      next();
    });
  }
  function collectTreeDrop(items, fileList){
    const roots = [];
    Array.from(items || []).forEach((it)=>{
      if (!it || it.kind !== 'file') return;
      let ent = null;
      try { ent = it.webkitGetAsEntry ? it.webkitGetAsEntry() : null; } catch(e){}
      if (ent) roots.push(ent);
    });
    const res = { files: [], dirs: [] };
    if (!roots.length){
      Array.from(fileList || []).forEach((f)=>res.files.push({ rel: f.name, file: f }));
      return Promise.resolve(res);
    }
    const walk = async (ent, prefix)=>{
      if (!ent) return;
      if (ent.isFile){
        const f = await treeEntryFile(ent);
        if (f) res.files.push({ rel: prefix + (ent.name || f.name), file: f });
      } else if (ent.isDirectory){
        res.dirs.push(prefix + ent.name);
        const kids = await treeReadAll(ent.createReader());
        for (let i = 0; i < kids.length; i++) await walk(kids[i], prefix + ent.name + '/');
      }
    };
    return (async ()=>{
      for (let i = 0; i < roots.length; i++) await walk(roots[i], '');
      return res;
    })();
  }
  async function uploadTreeBlob(serial, file, remote, xid){
    if (!xid){
      try {
        const url = '/adb/upload?serial=' + encodeURIComponent(serial) + '&remote=' + encodeURIComponent(remote);
        const r = await fetch(url, { method:'POST', headers:{ 'Content-Type':'application/octet-stream' }, body:file });
        const j = await r.json();
        return j && typeof j === 'object' ? j : { ok:false, error:'上传失败' };
      } catch(e){ return { ok:false, error:String(e) }; }
    }
    return new Promise((resolve)=>{
      try {
        const xhr = new XMLHttpRequest();
        const url = '/adb/upload?serial=' + encodeURIComponent(serial) + '&remote=' + encodeURIComponent(remote);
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
  async function uploadTreeDrop(serial, target, drop){
    const dirs = (drop.dirs || []).slice().sort((a, b)=>a.split('/').length - b.split('/').length);
    for (let i = 0; i < dirs.length; i++){
      await adbApi('file', { op:'mkdir', serial, path: joinPath(target, dirs[i]) });
    }
    const files = drop.files || [];
    let ok = 0, fail = 0, lastErr = '';
    for (let i = 0; i < files.length; i++){
      const it = files[i];
      const name = it.rel.split('/').pop();
      const remote = joinPath(target, it.rel);
      if (window.toast) window.toast('正在上传 (' + (i + 1) + '/' + files.length + ') ' + name + ' → ' + target + ' …');
      const slash = it.rel.lastIndexOf('/');
      if (slash > 0) await adbApi('file', { op:'mkdir', serial, path: joinPath(target, it.rel.slice(0, slash)) });
      const xid = adbXferBegin('upload', name, remote, it.file && it.file.size ? it.file.size : 0, serial);
      const r = await uploadTreeBlob(serial, it.file, remote, xid);
      if (r && r.ok){ ok++; adbXferFinish(xid, true, { size: it.file && it.file.size }); }
      else {
        fail++;
        lastErr = (r && (r.error || r.msg)) || '上传失败';
        adbXferFinish(xid, false, { msg:lastErr });
      }
    }
    if (fail){ if (window.toast) window.toast('上传完成：成功 ' + ok + ' 个，失败 ' + fail + ' 个' + (lastErr ? '（' + lastErr + '）' : ''), 'err'); }
    else if (window.toast) window.toast('已上传 ' + ok + ' 个文件到 ' + target, 'ok');
    await refreshTreeDir(target);
    notifyFsChanged(target);
  }
  async function treeDownload(path){
    const serial = treeSerial;
    if (!serial) return;
    const pf = await fetch('/pickfolder').then((x)=>x.json()).catch(()=>({ok:0}));
    if (!pf.ok || !pf.path) return;
    if (window.toast) window.toast('正在下载 ' + baseNameOf(path) + ' …');
    const xid = adbXferBegin('download', baseNameOf(path), path, 0, serial);
    const r = await adbApi('file', { op:'pull', serial, remote: path, local: pf.path });
    if (r && r.ok){
      adbXferFinish(xid, true, { dir:pf.path });
      if (window.toast) window.toast('已下载到 ' + pf.path, 'ok');
      fetch('/openfolder?path=' + encodeURIComponent(pf.path)).catch(()=>{});
    } else {
      adbXferFinish(xid, false, { msg:(r && (r.error || r.msg)) || '下载失败' });
      if (window.toast) window.toast((r && (r.error || r.msg)) || '下载失败', 'err');
    }
  }
  async function treeMkdir(path){
    const serial = treeSerial;
    if (!serial) return;
    const name = await treePrompt('新建文件夹', '在 ' + path + ' 下创建新文件夹：', '', '文件夹名称');
    if (!name) return;
    if (name.indexOf('/') >= 0){ if (window.toast) window.toast('名称不能包含 /', 'err'); return; }
    const r = await adbApi('file', { op:'mkdir', serial, path: joinPath(path, name) });
    if (r && r.ok){ if (window.toast) window.toast('已创建 ' + name, 'ok'); await refreshTreeDir(path); notifyFsChanged(path); }
    else if (window.toast) window.toast((r && (r.error || r.msg)) || '创建失败', 'err');
  }
  async function treeNewFile(path){
    const serial = treeSerial;
    if (!serial) return;
    const name = await treePrompt('新建文件', '在 ' + path + ' 下创建新文件：', '', '文件名称');
    if (!name) return;
    if (name.indexOf('/') >= 0){ if (window.toast) window.toast('名称不能包含 /', 'err'); return; }
    const r = await adbApi('file', { op:'touch', serial, path: joinPath(path, name) });
    if (r && r.ok){ if (window.toast) window.toast('已创建 ' + name, 'ok'); await refreshTreeDir(path); notifyFsChanged(path); }
    else if (window.toast) window.toast((r && (r.error || r.msg)) || '创建失败', 'err');
  }
  async function treeRename(path){
    const serial = treeSerial;
    if (!serial || path === '/') return;
    const parent = parentDirOf(path);
    const old = baseNameOf(path);
    const name = await treePrompt('重命名', '原名称：' + old, old, '新名称');
    if (!name || name === old) return;
    if (name.indexOf('/') >= 0){ if (window.toast) window.toast('名称不能包含 /', 'err'); return; }
    const to = joinPath(parent, name);
    const r = await adbApi('file', { op:'rename', serial, from: path, to });
    if (r && r.ok){
      dropTreeSubtree(path);
      if (activePath === path || activePath.startsWith(path + '/')) activePath = activePath.replace(path, to);
      if (window.toast) window.toast('已重命名为 ' + name, 'ok');
      await refreshTreeDir(parent);
      notifyFsChanged(parent, { from:path, to });
    } else if (window.toast) window.toast((r && (r.error || r.msg)) || '重命名失败', 'err');
  }
  async function treeDelete(path, isFile){
    const serial = treeSerial;
    if (!serial || path === '/') return;
    const parent = parentDirOf(path);
    if (!window.showConfirm) return;
    window.showConfirm({
      title: isFile ? '删除文件' : '删除目录',
      text: isFile ? ('确定删除文件「' + path + '」？此操作不可恢复。') : ('确定删除「' + path + '」及其中的全部内容？此操作不可恢复。'),
      okText: '删除',
      danger: true,
      onOk: async ()=>{
        const r = await adbApi('file', { op:'remove', serial, path });
        if (r && r.ok){
          dropTreeSubtree(path);
          if (activePath === path || activePath.startsWith(path + '/')) activePath = parent;
          if (window.toast) window.toast('已删除 ' + path, 'ok');
          await refreshTreeDir(parent);
          notifyFsChanged(parent, { removed:path });
        } else if (window.toast) window.toast((r && (r.error || r.msg)) || '删除失败', 'err');
      }
    });
  }

  const treeRoot = $('treeRoot');
  if (treeRoot){
    treeRoot.addEventListener('click', (e)=>{
      if (!document.body.classList.contains('adb-session-mode') || !activeSerial) return;
      const tw = e.target.closest('[data-tree-toggle]');
      if (tw){
        e.preventDefault();
        e.stopPropagation();
        toggleTreeNode(normPath(tw.dataset.treeToggle));
        return;
      }
      const row = e.target.closest('.adb-tree-row[data-adb-path]');
      if (!row) return;
      e.preventDefault();
      e.stopPropagation();
      const p = normPath(row.dataset.adbPath);
      if (row.dataset.adbFile === '1'){
        activePath = p;
        renderAdbTree();
        updateTreeFoot();
        return;
      }
      if (treeOpen.has(p)){
        activePath = p;
        treeOpen.delete(p);
        renderAdbTree();
        updateTreeFoot();
      } else {
        selectTreeNode(p);
      }
    });
    treeRoot.addEventListener('contextmenu', (e)=>{
      if (!document.body.classList.contains('adb-session-mode') || !activeSerial) return;
      e.preventDefault();
      e.stopPropagation();
      const row = e.target.closest('.adb-tree-row[data-adb-path]');
      if (!row) return;
      const p = normPath(row.dataset.adbPath);
      showTreeCtxMenu(e.clientX, e.clientY, p, row.dataset.adbFile === '1');
    });
    let treeDragDepth = 0;
    let treeDragRow = null;
    const canDropFiles = (e)=> !!(e.dataTransfer && Array.from(e.dataTransfer.types || []).includes('Files'));
    const treeDropRowDir = (e)=>{
      const row = e.target && e.target.closest ? e.target.closest('.adb-tree-row[data-adb-path]') : null;
      if (!row) return null;
      const p = normPath(row.dataset.adbPath);
      return row.dataset.adbFile === '1' ? parentDirOf(p) : p;
    };
    const markTreeDrop = (e)=>{
      const dir = treeDropRowDir(e);
      let mark = null;
      if (dir){
        const rows = treeRoot.querySelectorAll('.adb-tree-row[data-adb-path]');
        for (let i = 0; i < rows.length; i++){
          if (normPath(rows[i].dataset.adbPath) === dir && rows[i].dataset.adbFile !== '1'){ mark = rows[i]; break; }
        }
      }
      if (treeDragRow && treeDragRow !== mark) treeDragRow.classList.remove('drop-target');
      if (mark) mark.classList.add('drop-target');
      treeDragRow = mark;
    };
    const clearTreeDrop = ()=>{
      treeDragDepth = 0;
      if (treeDragRow){ treeDragRow.classList.remove('drop-target'); treeDragRow = null; }
      treeRoot.querySelectorAll('.adb-tree-row.drop-target').forEach((r)=>r.classList.remove('drop-target'));
    };
    treeRoot.addEventListener('dragenter', (e)=>{
      if (!document.body.classList.contains('adb-session-mode') || !treeSerial) return;
      if (!canDropFiles(e)) return;
      e.preventDefault(); e.stopPropagation();
      treeDragDepth++;
      markTreeDrop(e);
    });
    treeRoot.addEventListener('dragover', (e)=>{
      if (!document.body.classList.contains('adb-session-mode') || !treeSerial) return;
      if (!canDropFiles(e)) return;
      e.preventDefault(); e.stopPropagation();
      try { e.dataTransfer.dropEffect = 'copy'; } catch(err){}
      markTreeDrop(e);
    });
    treeRoot.addEventListener('dragleave', (e)=>{
      if (!canDropFiles(e)) return;
      e.preventDefault(); e.stopPropagation();
      treeDragDepth = Math.max(0, treeDragDepth - 1);
      if (!treeDragDepth) clearTreeDrop();
    });
    treeRoot.addEventListener('drop', async (e)=>{
      if (!document.body.classList.contains('adb-session-mode') || !treeSerial) return;
      if (!canDropFiles(e)) return;
      e.preventDefault(); e.stopPropagation();
      const serial = treeSerial;
      const target = normPath(treeDropRowDir(e) || activePath || '/');
      clearTreeDrop();
      const dt = e.dataTransfer;
      const drop = await collectTreeDrop(dt.items, dt.files);
      if (!drop.files.length && !drop.dirs.length) return;
      await uploadTreeDrop(serial, target, drop);
    });
  }

  let treeCtxEl = null;
  function hideTreeCtx(){ if (treeCtxEl){ treeCtxEl.remove(); treeCtxEl = null; } }
  function showTreeCtxMenu(x, y, p, isFile){
    hideTreeCtx();
    p = normPath(p);
    const dir = isFile ? parentDirOf(p) : p;
    const items = [
      { label:'刷新', onClick:()=>refreshTreeDir(dir) },
      { label:'重命名', disabled:p === '/', onClick:()=>treeRename(p) },
      { label:'下载文件', onClick:()=>treeDownload(p) },
      { label:'上传文件', onClick:()=>treeUpload(dir) },
      { label:'新建文件', onClick:()=>treeNewFile(dir) },
      { label:'新建文件夹', onClick:()=>treeMkdir(dir) },
      { label:'复制当前路径', onClick:()=>copyPathText(dir) },
      { label:'复制文件路径', onClick:()=>copyPathText(p) },
      { label:'删除', danger:true, disabled:p === '/', onClick:()=>treeDelete(p, isFile) }
    ];
    const m = document.createElement('div');
    m.className = 'ctx-menu';
    items.forEach((it)=>{
      if (it.sep){ const s = document.createElement('div'); s.className = 'ctx-sep'; m.appendChild(s); return; }
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'ctx-item' + (it.danger ? ' danger' : '');
      b.textContent = it.label;
      if (it.disabled) b.disabled = true;
      else b.addEventListener('click', (ev)=>{ ev.stopPropagation(); hideTreeCtx(); it.onClick(); });
      m.appendChild(b);
    });
    document.body.appendChild(m);
    const r = m.getBoundingClientRect();
    m.style.left = Math.max(4, Math.min(x, window.innerWidth - r.width - 6)) + 'px';
    m.style.top = Math.max(4, Math.min(y, window.innerHeight - r.height - 6)) + 'px';
    treeCtxEl = m;
  }
  function copyPathText(txt){
    const done = ()=>setTimeout(()=>{}, 0);
    if (navigator.clipboard && navigator.clipboard.writeText){
      navigator.clipboard.writeText(txt).catch(()=>{});
    } else {
      const ta = document.createElement('textarea');
      ta.value = txt;
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch(e){}
      ta.remove();
    }
    done();
  }
  async function refreshTreeDir(path){
    const serial = treeSerial;
    if (!serial) return;
    path = normPath(path);
    if (!treeOpen.has(path)){
      treeCache.delete(path);
      treeErrors.delete(path);
      return;
    }
    const r = await adbApi('ls', {serial, path});
    if (treeSerial !== serial) return;
    if (!treeOpen.has(path)){
      if (r.ok){ treeCache.set(path, r.entries || []); treeErrors.delete(path); }
      else { treeCache.delete(path); treeErrors.set(path, r.error || '无法读取目录'); }
      return;
    }
    if (r.ok){
      const entries = r.entries || [];
      const old = treeCache.get(path) || [];
      const nextNames = new Set(entries.map((e)=>e && e.name));
      for (const e of old){
        if (!e || !e.name) continue;
        const wasDir = !!(e.dir || (e.link && e.name === 'sdcard'));
        if (wasDir && !nextNames.has(e.name)) dropTreeSubtree(joinPath(path, e.name));
      }
      treeCache.set(path, entries);
      treeErrors.delete(path);
    } else if (!treeCache.has(path)){
      treeCache.set(path, []);
      treeErrors.set(path, r.error || '无法读取目录');
    }
    renderAdbTree();
  }
  document.addEventListener('click', (e)=>{
    if (treeCtxEl && !e.target.closest('.ctx-menu')) hideTreeCtx();
    if (pidCtxEl && !e.target.closest('.ctx-menu')) hidePidCtx();
  }, true);
  document.addEventListener('scroll', hideTreeCtx, true);
  document.addEventListener('scroll', hidePidCtx, true);
  document.addEventListener('keydown', (e)=>{ if (e.key === 'Escape'){ hideTreeCtx(); hidePidCtx(); } }, true);
  window.addEventListener('blur', ()=>{ hideTreeCtx(); hidePidCtx(); });

  document.addEventListener('click', (e)=>{
    if (!document.body.classList.contains('adb-session-mode') || !activeSerial) return;
    const btn = e.target.closest && e.target.closest('button');
    if (!btn) return;
    if (btn.id === 'btnRefreshTree'){
      e.preventDefault();
      e.stopImmediatePropagation();
      loadAdbTree(activeSerial, true);
    } else if (btn.id === 'btnCollapseTree'){
      e.preventDefault();
      e.stopImmediatePropagation();
      treeOpen = new Set(['/']);
      renderAdbTree();
    }
  }, true);

  window.addEventListener('message', (ev)=>{
    if (ev.origin !== location.origin) return;
    let srcEntry = null;
    for (const entry of frames.values()){
      if (entry.el && entry.el.contentWindow === ev.source){ srcEntry = entry; break; }
    }
    if (!srcEntry) return;
    const m = ev.data || {};
    if (m.type === 'adb-path' && m.path && activeSerial && m.serial === activeSerial){
      activePath = normPath(m.path);
      markActiveTreeRow();
    } else if (m.type === 'adb-tab'){
      srcEntry.tab = m.tab || 'remote';
      if (srcEntry === currentEntry && activeSerial && m.serial === activeSerial){
        frameTab = srcEntry.tab;
        applyTreeVisibility();
      }
    } else if (m.type === 'adb-fs-changed' && activeSerial && (!m.serial || m.serial === activeSerial)){
      refreshTreeDir(m.path || '/');
    } else if (m.type === 'adb-place-done' && m.visible && m.serial === activeSerial){
      if (switchOldEntry && srcEntry === currentEntry) releasePendingSwitch();
    }
  });

  window.__adbWorkspaceSyncInput = function(serial, text){
    const key = String(serial || '').trim();
    if (!key) return false;
    let entry = frames.get(key);
    if (!entry){
      for (const e of frames.values()){ if (e && e.serial === key){ entry = e; break; } }
    }
    if (!entry || !entry.el || !entry.el.contentWindow) return false;
    postToEntry(entry, { type:'adb-sync-input', d:String(text || '') }, !!entry.ready);
    return true;
  };
  window.__adbWorkspaceRefresh = function(serial){
    const key = String(serial || '').trim();
    if (!key || activeSerial !== key) return;
    if (typeof statusCache !== 'undefined' && statusCache && statusCache.delete) statusCache.delete(key);
    loadStatus();
    loadSideProcs();
    loadAdbTree(key, true);
    const entry = currentEntry || frames.get(key);
    if (entry && entry.el && entry.el.contentWindow){
      try {
        entry.el.contentWindow.postMessage({type:'adb-resume'}, location.origin);
        entry.el.contentWindow.postMessage({type:'adb-reconnect'}, location.origin);
      } catch(e){}
    }
  };
  window.__adbWorkspaceActivate = function(s){
    if (!s) return;
    const serial = String(s.adbSerial || s.host || '').trim();
    if (!serial) return;
    if (deactivateTimer){ clearTimeout(deactivateTimer); deactivateTimer = 0; }
    deactivatingEntry = null;
    activeSession = s;
    activeSerial = serial;
    paintAdbXfers();
    netSample = null;
    applyTreeVisibility();
    const icon = $('treePanelIcon');
    const title = $('treePanelTitle');
    if (icon) icon.textContent = '▤';
    if (title) title.textContent = '设备目录';
    const empty = $('treeEmpty');
    if (empty) empty.hidden = true;

    setIframeSerial(serial, s.adbModel || '');
    loadAdbTree(serial, treeSerial !== serial);
    updateTreeFoot();
    if (statusCache.has(serial)) renderStatus(statusCache.get(serial), serial);
    else {
      setText('adbHostSerial', serial, serial);
      setText('adbHostUptime', '—');
      setText('adbHostModel', '—');
      setText('adbCpuSummary', '—');
    }
    loadStatus();
    loadSideProcs();
    startStatusTimer();
    sendToFrame({type:'adb-resume'});
    if (s.adbOffline || s.mode !== 'live') sendToFrame({type:'adb-reconnect'});
    sendToFrame({type:'adb-relayout'});
    syncParentOverlay(true);
  };
  window.__adbWorkspaceDeactivate = function(s){
    if (s && activeSession && s !== activeSession) return;
    const entry = currentEntry;
    if (entry){
      deactivatingEntry = entry;
      if (deactivateTimer) clearTimeout(deactivateTimer);
      deactivateTimer = setTimeout(()=>{
        deactivateTimer = 0;
        const e = deactivatingEntry;
        deactivatingEntry = null;
        if (e && currentEntry === e){
          pauseFrameEntry(e);
          currentEntry = null;
          frame = null;
          frameReady = false;
          pendingFrameMsgs = [];
        }
      }, 0);
    }
    stopStatusTimer();
    hideTreeCtx();
    hideAdbNetTip();
    const layout = document.querySelector('.layout');
    if (layout) layout.classList.remove('tree-hidden');
    activeSession = null;
    activeSerial = '';
    paintAdbXfers();
    treeSerial = '';
    netSample = null;
    treeCache = new Map();
    treeErrors = new Map();
    treeOpen = new Set(['/']);
    treeLoading = new Set();
  };
  window.__adbWorkspaceClose = function(s){
    if (!s) return;
    const serial = String(s.adbSerial || s.host || '');
    const isActive = activeSession === s || activeSerial === serial;
    const entry = frames.get(serial) || (s.adbSerial ? frames.get(String(s.adbSerial)) : null) || (s.host ? frames.get(String(s.host)) : null);
    if (!isActive && !entry) return;
    if (isActive){
      stopStatusTimer();
      hideTreeCtx();
    }
    if (serial) adbApi('scrcpy_stop', { serial });
    if (entry){
      if (switchOldEntry === entry){
        if (switchPauseTimer){ clearTimeout(switchPauseTimer); switchPauseTimer = 0; }
        switchOldEntry = null;
      }
      if (deactivatingEntry === entry){
        if (deactivateTimer){ clearTimeout(deactivateTimer); deactivateTimer = 0; }
        deactivatingEntry = null;
      }
      try { if (entry.el && entry.el.contentWindow) entry.el.contentWindow.postMessage({type:'adb-pause'}, location.origin); } catch(e){}
      if (entry.el && entry.el.parentNode) entry.el.parentNode.removeChild(entry.el);
      frames.delete(entry.serial);
      if (currentEntry === entry){
        currentEntry = null;
        frame = null;
        frameReady = false;
        pendingFrameMsgs = [];
      }
    }
    if (isActive){
      const layout = document.querySelector('.layout');
      if (layout) layout.classList.remove('tree-hidden');
      activeSession = null;
      activeSerial = '';
      paintAdbXfers();
      treeSerial = '';
      netSample = null;
    }
  };
  window.__adbBroadcastLang = function(lang){
    if (activeSession && activeSerial && statusCache.has(activeSerial)){
      try { renderStatus(statusCache.get(activeSerial), activeSerial); } catch(e){}
    }
    frames.forEach(entry=>{
      if (entry.ready) postToEntry(entry, { type:'adb-lang', lang }, true);
    });
  };
  adbNetTip = $('adbNetIpTip');
  const adbNetRow = $('adbNetIfaceRow');
  if (adbNetRow){
    adbNetRow.addEventListener('mouseenter', showAdbNetTip);
    adbNetRow.addEventListener('mouseleave', hideAdbNetTip);
    adbNetRow.addEventListener('click', ()=>{ if (adbNetTip && adbNetTip.hidden) showAdbNetTip(); else hideAdbNetTip(); });
  }
  window.addEventListener('blur', hideAdbNetTip);
  window.addEventListener('resize', hideAdbNetTip);
  document.addEventListener('scroll', hideAdbNetTip, true);
})();
