(function(){
  'use strict';
  if (window.__olControlsInit) return;
  window.__olControlsInit = true;

  const style = document.createElement('style');
  style.id = 'olSelectStyle';
  style.textContent = `
  select.ol-native{
    position:absolute !important;width:1px !important;height:1px !important;margin:0 !important;padding:0 !important;
    opacity:0 !important;pointer-events:none !important;clip:rect(0 0 0 0) !important;overflow:hidden !important;border:0 !important;
    -webkit-appearance:none !important;appearance:none !important;
  }
  .ol-select{
    -webkit-appearance:none !important;appearance:none !important;
    position:relative;display:inline-flex !important;align-items:center;justify-content:flex-start;gap:6px;
    box-sizing:border-box;min-width:0;max-width:100%;height:32px;padding:0 26px 0 9px;
    border:1px solid var(--border,rgba(255,255,255,.16));border-radius:5px;
    background-color:var(--input-bg,rgba(8,12,18,.5)) !important;background-image:none !important;
    color:var(--text,#e8eefc) !important;font-family:inherit;font-size:var(--font-body,12.5px);line-height:1.2;
    text-align:left;cursor:pointer;outline:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;
    box-shadow:none;
  }
  .ol-select[hidden]{display:none !important}
  .ol-select .ol-select-label{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;pointer-events:none}
  .ol-select::after{
    content:"";position:absolute;right:9px;top:50%;width:7px;height:7px;margin-top:-5px;
    border-right:1.5px solid var(--text-dim,#9aa7bd);border-bottom:1.5px solid var(--text-dim,#9aa7bd);
    transform:rotate(45deg);pointer-events:none;transition:transform .12s ease,border-color .12s ease;
  }
  .ol-select:hover{border-color:var(--accent-line,rgba(139,125,255,.55));color:var(--text,#fff)}
  .ol-select:hover::after{border-color:var(--accent-2,#c4b5fd)}
  .ol-select:focus-visible,.ol-select.is-open{
    border-color:var(--accent-line,rgba(139,125,255,.72));
    box-shadow:0 0 0 2px var(--accent-soft,rgba(139,125,255,.18));
  }
  .ol-select.is-open::after{transform:rotate(-135deg);margin-top:-1px;border-color:var(--accent-2,#c4b5fd)}
  .ol-select:disabled,.ol-select.is-disabled{opacity:.5;cursor:not-allowed}
  .ol-select-menu{
    position:fixed;z-index:30000;box-sizing:border-box;min-width:96px;max-width:min(360px,calc(100vw - 16px));max-height:min(300px,45vh);
    padding:4px;border:1px solid var(--border,rgba(255,255,255,.16));border-radius:8px;
    background:var(--menu-bg,#151b26);color:var(--text,#e8eefc);
    box-shadow:0 14px 34px rgba(0,0,0,.42),0 1px 0 rgba(255,255,255,.05) inset;
    overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;
    scrollbar-width:thin;scrollbar-color:rgba(150,162,190,.42) transparent;
  }
  .ol-select-menu[hidden]{display:none !important}
  :root[data-theme="glass"] .ol-select-menu{
    background:linear-gradient(160deg,rgba(17,24,32,calc(.62 + .12 * var(--glass-a))) 0%,rgba(8,10,16,calc(.68 + .12 * var(--glass-a))) 100%) !important;
    border-color:rgba(255,255,255,.22) !important;
    -webkit-backdrop-filter:blur(18px) saturate(1.12) !important;
    backdrop-filter:blur(18px) saturate(1.12) !important;
    box-shadow:0 20px 54px rgba(0,0,0,.58),0 1px 0 rgba(255,255,255,.08) inset !important;
  }
  :root[data-theme="glass"] .ol-select-group{color:rgba(251,253,255,.62)}
  :root[data-theme="glass"] .ol-select-opt{color:rgba(251,253,255,.88)}
  :root[data-theme="glass"] .ol-select-opt:hover,
  :root[data-theme="glass"] .ol-select-opt.is-active{background:rgba(255,255,255,.10);color:#fff}
  :root[data-theme="glass"] .ol-select-opt.is-selected{
    background:rgba(184,163,255,.22);color:var(--accent-2,#e0d6ff);
    box-shadow:inset 0 0 0 1px rgba(184,163,255,.28);
  }
  :root[data-theme="glass"] .ol-select-opt.is-selected:hover,
  :root[data-theme="glass"] .ol-select-opt.is-selected.is-active{
    background:rgba(184,163,255,.28);color:#fff;
  }
  :root[data-theme="glass"] .ol-select-menu::-webkit-scrollbar-thumb{background:rgba(196,181,253,.42)}
  :root[data-theme="glass"] .ol-select-menu::-webkit-scrollbar-thumb:hover{background:rgba(210,198,255,.62)}
  .ol-select-menu::-webkit-scrollbar{width:5px;height:0}
  .ol-select-menu::-webkit-scrollbar-track{background:transparent}
  .ol-select-menu::-webkit-scrollbar-thumb{background:rgba(150,162,190,.42);border-radius:4px}
  .ol-select-menu::-webkit-scrollbar-thumb:hover{background:rgba(180,190,215,.6)}
  .ol-select-group{padding:6px 8px 3px;font-size:11px;font-weight:600;letter-spacing:.04em;color:var(--text-faint,#78859b);text-transform:uppercase}
  .ol-select-opt{
    display:flex;align-items:center;gap:8px;min-height:28px;padding:3px 8px;border-radius:5px;
    font-size:12.5px;line-height:1.35;color:var(--text-dim,#c7d1e2);cursor:pointer;white-space:nowrap;
  }
  .ol-select-opt-label{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .ol-select-opt-check{flex:0 0 12px;width:12px;font-size:11px;color:var(--accent-2,#c4b5fd);opacity:0;text-align:center}
  .ol-select-opt:hover,.ol-select-opt.is-active{background:var(--row-hover,rgba(255,255,255,.07));color:var(--text,#fff)}
  .ol-select-opt.is-selected{color:var(--accent-2,#c4b5fd);font-weight:600;background:var(--accent-soft,rgba(139,125,255,.12))}
  .ol-select-opt.is-selected .ol-select-opt-check{opacity:1}
  .ol-select-opt.is-disabled{opacity:.42;cursor:not-allowed}
  .ol-select-menu.ol-menu-compact .ol-select-opt{min-height:26px;font-size:12px}
  @media (prefers-reduced-motion:reduce){.ol-select::after{transition:none}}
  `;
  document.head.appendChild(style);

  const menu = document.createElement('div');
  menu.id = 'olSelectMenu';
  menu.className = 'ol-select-menu';
  menu.hidden = true;
  menu.setAttribute('role', 'listbox');
  document.body.appendChild(menu);

  let openSel = null;
  let openBtn = null;
  let activeIdx = -1;
  let currentOptions = [];

  function cleanText(s){ return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function optionLabel(sel){
    const o = sel.options[sel.selectedIndex];
    return o ? cleanText(o.textContent || o.label || '') : '';
  }
  function syncSelect(sel){
    const btn = sel.__olBtn;
    if (!btn) return;
    btn.disabled = !!sel.disabled;
    btn.classList.toggle('is-disabled', !!sel.disabled);
    const lbl = btn.querySelector('.ol-select-label');
    const text = optionLabel(sel);
    if (lbl) lbl.textContent = text;
    const cs = window.getComputedStyle(sel);
    btn.hidden = !!sel.hidden || cs.display === 'none' || cs.visibility === 'hidden';
    const title = sel.title || text;
    if (title) btn.title = title; else btn.removeAttribute('title');
    const aria = sel.getAttribute('aria-label') || sel.title || text || '选择';
    btn.setAttribute('aria-label', aria);
    if (openSel === sel && !menu.hidden) refreshMenuSelection();
  }
  const pending = new Set();
  function queueSync(sel){
    if (!sel || !sel.__olBtn) return;
    pending.add(sel);
    Promise.resolve().then(()=>{
      pending.forEach(s=>{ try { syncSelect(s); } catch(e){} });
      pending.clear();
    });
  }

  function buildMenuItems(sel){
    const items = [];
    let lastGroup = null;
    const opts = Array.from(sel.options || []);
    opts.forEach((opt, i)=>{
      const group = opt.parentElement && opt.parentElement.tagName === 'OPTGROUP' ? cleanText(opt.parentElement.label) : '';
      if (group && group !== lastGroup){
        items.push({ type:'group', label:group });
        lastGroup = group;
      } else if (!group) lastGroup = null;
      items.push({ type:'opt', index:i, value:opt.value, label:cleanText(opt.textContent || opt.label || ''), selected:!!opt.selected, disabled:!!opt.disabled || !!(opt.parentElement && opt.parentElement.disabled) });
    });
    return items;
  }
  function refreshMenuSelection(){
    if (!openSel || menu.hidden) return;
    const rows = menu.querySelectorAll('.ol-select-opt');
    rows.forEach(row=>{
      const i = parseInt(row.dataset.i, 10);
      const opt = openSel.options[i];
      const selNow = !!(opt && opt.selected);
      row.classList.toggle('is-selected', selNow);
      row.setAttribute('aria-selected', selNow ? 'true' : 'false');
    });
    const cur = menu.querySelector('.ol-select-opt.is-selected');
    if (cur) activeIdx = parseInt(cur.dataset.i, 10);
  }
  function setActive(idx){
    const rows = Array.from(menu.querySelectorAll('.ol-select-opt')).filter(r=>!r.classList.contains('is-disabled'));
    if (!rows.length){ activeIdx = -1; return; }
    let row = rows.find(r=>parseInt(r.dataset.i, 10) === idx);
    if (!row){
      const curRow = menu.querySelector('.ol-select-opt.is-selected:not(.is-disabled)') || rows[0];
      row = curRow;
    }
    activeIdx = parseInt(row.dataset.i, 10);
    menu.querySelectorAll('.ol-select-opt.is-active').forEach(r=>r.classList.remove('is-active'));
    row.classList.add('is-active');
    try { row.scrollIntoView({ block:'nearest' }); } catch(e){}
  }
  function moveActive(delta){
    const rows = Array.from(menu.querySelectorAll('.ol-select-opt')).filter(r=>!r.classList.contains('is-disabled'));
    if (!rows.length) return;
    let p = rows.findIndex(r=>parseInt(r.dataset.i, 10) === activeIdx);
    if (p < 0) p = 0;
    p = (p + delta + rows.length) % rows.length;
    const idx = parseInt(rows[p].dataset.i, 10);
    activeIdx = idx;
    menu.querySelectorAll('.ol-select-opt.is-active').forEach(r=>r.classList.remove('is-active'));
    rows[p].classList.add('is-active');
    try { rows[p].scrollIntoView({ block:'nearest' }); } catch(e){}
  }
  function positionMenu(btn){
    const r = btn.getBoundingClientRect();
    const vw = window.innerWidth, vh = window.innerHeight;
    menu.style.minWidth = Math.min(Math.max(r.width, 96), Math.max(96, vw - 16)) + 'px';
    menu.style.maxWidth = 'min(360px, calc(100vw - 16px))';
    const mw = menu.offsetWidth;
    let left = r.left;
    if (left + mw > vw - 8) left = vw - 8 - mw;
    if (left < 8) left = 8;
    menu.style.left = Math.round(left) + 'px';
    menu.style.top = '0px';
    menu.style.maxHeight = Math.min(300, Math.max(120, vh - 16)) + 'px';
    const mh = menu.offsetHeight;
    let top = r.bottom + 4;
    if (top + mh > vh - 8 && r.top - mh - 4 >= 8){
      top = r.top - mh - 4;
    } else if (top + mh > vh - 8){
      top = Math.max(8, vh - 8 - mh);
    }
    if (top < 8) top = 8;
    menu.style.top = Math.round(top) + 'px';
  }
  function closeMenu(restoreFocus){
    if (!openSel) return;
    const btn = openBtn;
    menu.hidden = true;
    menu.innerHTML = '';
    if (btn){
      btn.classList.remove('is-open');
      btn.setAttribute('aria-expanded', 'false');
    }
    if (restoreFocus && btn && document.contains(btn)) { try { btn.focus({ preventScroll:true }); } catch(e){ btn.focus(); } }
    openSel = null; openBtn = null; activeIdx = -1; currentOptions = [];
  }
  function openMenu(sel, btn){
    if (!sel || sel.disabled) return;
    if (openSel === sel && !menu.hidden){ closeMenu(true); return; }
    closeMenu(false);
    openSel = sel; openBtn = btn;
    const items = buildMenuItems(sel);
    currentOptions = items;
    menu.innerHTML = items.map(it=>{
      if (it.type === 'group') return `<div class="ol-select-group">${escapeHtml(it.label)}</div>`;
      const cls = 'ol-select-opt' + (it.selected ? ' is-selected' : '') + (it.disabled ? ' is-disabled' : '');
      return `<div class="${cls}" role="option" data-i="${it.index}" aria-selected="${it.selected ? 'true' : 'false'}"><span class="ol-select-opt-label">${escapeHtml(it.label)}</span><span class="ol-select-opt-check">✓</span></div>`;
    }).join('');
    menu.classList.toggle('ol-menu-compact', items.length > 9);
    menu.hidden = false;
    btn.classList.add('is-open');
    btn.setAttribute('aria-expanded', 'true');
    positionMenu(btn);
    const curEl = menu.querySelector('.ol-select-opt.is-selected:not(.is-disabled)');
    if (curEl) activeIdx = parseInt(curEl.dataset.i, 10); else activeIdx = -1;
    if (curEl) { try { curEl.scrollIntoView({ block:'nearest' }); } catch(e){} }
  }
  function escapeHtml(s){
    return String(s == null ? '' : s).replace(/[&<>"']/g, c=>({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
  }
  function chooseIndex(i){
    const sel = openSel;
    if (!sel) return;
    const opt = sel.options[i];
    if (!opt || opt.disabled || (opt.parentElement && opt.parentElement.disabled)) return;
    const oldVal = sel.value;
    const oldIdx = sel.selectedIndex;
    const btn = openBtn;
    if (opt.selected !== true){
      try { opt.selected = true; } catch(e){ sel.selectedIndex = i; }
    }
    if (sel.selectedIndex !== oldIdx || sel.value !== oldVal){
      try { sel.dispatchEvent(new Event('input', { bubbles:true })); } catch(e){}
      try { sel.dispatchEvent(new Event('change', { bubbles:true })); } catch(e){}
    }
    syncSelect(sel);
    closeMenu(true);
  }

  menu.addEventListener('mousedown', (e)=>{ e.preventDefault(); });
  menu.addEventListener('click', (e)=>{
    const row = e.target.closest && e.target.closest('.ol-select-opt');
    if (!row || row.classList.contains('is-disabled')) return;
    const i = parseInt(row.dataset.i, 10);
    if (i >= 0) chooseIndex(i);
  });
  menu.addEventListener('mousemove', (e)=>{
    const row = e.target.closest && e.target.closest('.ol-select-opt');
    if (!row || row.classList.contains('is-disabled')) return;
    const i = parseInt(row.dataset.i, 10);
    if (i === activeIdx) return;
    activeIdx = i;
    menu.querySelectorAll('.ol-select-opt.is-active').forEach(r=>r.classList.remove('is-active'));
    row.classList.add('is-active');
  });

  document.addEventListener('pointerdown', (e)=>{
    if (!openSel) return;
    const t = e.target;
    if (t && (menu.contains(t) || t === openBtn || (openBtn && openBtn.contains(t)))) return;
    closeMenu(false);
  }, true);
  document.addEventListener('keydown', (e)=>{
    if (!openSel){
      return;
    }
    if (e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); closeMenu(true); return; }
    if (e.key === 'ArrowDown'){ e.preventDefault(); e.stopPropagation(); moveActive(1); return; }
    if (e.key === 'ArrowUp'){ e.preventDefault(); e.stopPropagation(); moveActive(-1); return; }
    if (e.key === 'Home'){ e.preventDefault(); e.stopPropagation(); const first = menu.querySelector('.ol-select-opt:not(.is-disabled)'); if (first){ activeIdx = parseInt(first.dataset.i, 10); setActive(activeIdx); } return; }
    if (e.key === 'End'){ e.preventDefault(); e.stopPropagation(); const all = Array.from(menu.querySelectorAll('.ol-select-opt:not(.is-disabled)')); const last = all[all.length-1]; if (last){ activeIdx = parseInt(last.dataset.i, 10); setActive(activeIdx); } return; }
    if (e.key === 'Enter' || e.key === ' '){
      e.preventDefault(); e.stopPropagation();
      if (activeIdx >= 0) chooseIndex(activeIdx);
      return;
    }
    if (e.key === 'Tab'){ closeMenu(false); }
  }, true);
  window.addEventListener('scroll', (e)=>{
    if (!openSel) return;
    const t = e.target;
    if (t && (t === menu || (menu.contains && menu.contains(t)))) return;
    if (t && t.nodeType === 1 && t !== document.documentElement && t !== document.body && openBtn && !t.contains(openBtn)) return;
    closeMenu(false);
  }, true);
  window.addEventListener('resize', ()=>{ if (openSel) closeMenu(false); }, true);
  window.addEventListener('blur', ()=>{ if (openSel) closeMenu(false); });
  document.addEventListener('click', (e)=>{
    const lb = e.target && e.target.closest && e.target.closest('label[for]');
    if (!lb) return;
    const target = document.getElementById(lb.htmlFor || lb.getAttribute('for') || '');
    if (target && target.__olBtn){
      e.preventDefault();
      if (!target.__olBtn.disabled){ target.__olBtn.focus(); target.__olBtn.click(); }
    }
  }, true);
  document.addEventListener('reset', (e)=>{
    const form = e.target;
    if (!form || !form.querySelectorAll) return;
    setTimeout(()=>{ form.querySelectorAll('select.ol-native').forEach(s=>queueSync(s)); }, 0);
  }, true);

  function bindSelectEvents(sel){
    if (sel.__olBound) return;
    sel.__olBound = true;
    const onChange = ()=>queueSync(sel);
    sel.addEventListener('change', onChange);
    sel.addEventListener('input', onChange);
    if (window.MutationObserver){
      const mo = new MutationObserver((muts)=>{
        const structural = muts.some(m=>m.type === 'childList' || m.type === 'characterData' || (m.type === 'attributes' && m.attributeName !== 'disabled' && m.attributeName !== 'hidden'));
        queueSync(sel);
        if (structural && openSel === sel && !menu.hidden){
          const items = buildMenuItems(sel);
          currentOptions = items;
          menu.innerHTML = items.map(it=>{
            if (it.type === 'group') return `<div class="ol-select-group">${escapeHtml(it.label)}</div>`;
            const cls = 'ol-select-opt' + (it.selected ? ' is-selected' : '') + (it.disabled ? ' is-disabled' : '');
            return `<div class="${cls}" role="option" data-i="${it.index}" aria-selected="${it.selected ? 'true' : 'false'}"><span class="ol-select-opt-label">${escapeHtml(it.label)}</span><span class="ol-select-opt-check">✓</span></div>`;
          }).join('');
          positionMenu(openBtn);
        }
      });
      mo.observe(sel, { childList:true, subtree:true, characterData:true, attributes:true, attributeFilter:['disabled','hidden','selected','label','style','class'] });
    }
  }

  function enhanceSelect(sel){
    if (!sel || sel.__olBtn || sel.dataset.olEnhanced === '1') return;
    if (sel.multiple || (sel.size && sel.size > 1)) return;
    sel.dataset.olEnhanced = '1';
    const btn = document.createElement('button');
    btn.type = 'button';
    const classes = Array.from(sel.classList || []).filter(c=>c && !c.startsWith('ol-'));
    btn.className = 'ol-select' + (classes.length ? ' ' + classes.join(' ') : '');
    btn.setAttribute('aria-haspopup', 'listbox');
    btn.setAttribute('aria-expanded', 'false');
    const lbl = document.createElement('span');
    lbl.className = 'ol-select-label';
    btn.appendChild(lbl);
    sel.classList.add('ol-native');
    sel.setAttribute('tabindex', '-1');
    sel.setAttribute('aria-hidden', 'true');
    sel.__olBtn = btn;
    btn.__olSel = sel;
    sel.parentNode.insertBefore(btn, sel.nextSibling);
    btn.addEventListener('click', (e)=>{
      e.preventDefault();
      e.stopPropagation();
      if (btn.disabled) return;
      openMenu(sel, btn);
    });
    btn.addEventListener('keydown', (e)=>{
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' '){
        e.preventDefault(); e.stopPropagation();
        if (!openSel || openSel !== sel) openMenu(sel, btn);
        if (openSel === sel) moveActive(e.key === 'ArrowUp' ? -1 : 1);
      }
    });
    bindSelectEvents(sel);
    syncSelect(sel);
  }
  function enhanceAll(root){
    if (!root || !root.querySelectorAll) return;
    if (root.tagName === 'SELECT') enhanceSelect(root);
    root.querySelectorAll('select:not([data-ol-enhanced])').forEach(enhanceSelect);
  }

  try {
    const vDesc = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');
    if (vDesc && vDesc.get && vDesc.set && !HTMLSelectElement.prototype.__olValuePatched){
      Object.defineProperty(HTMLSelectElement.prototype, 'value', {
        configurable:true, enumerable:vDesc.enumerable, get:vDesc.get,
        set:function(v){ vDesc.set.call(this, v); if (this.__olBtn) queueSync(this); }
      });
      Object.defineProperty(HTMLSelectElement.prototype, '__olValuePatched', { value:true, configurable:true });
    }
  } catch(e){}
  try {
    const iDesc = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'selectedIndex');
    if (iDesc && iDesc.get && iDesc.set && !HTMLSelectElement.prototype.__olIndexPatched){
      Object.defineProperty(HTMLSelectElement.prototype, 'selectedIndex', {
        configurable:true, enumerable:iDesc.enumerable, get:iDesc.get,
        set:function(v){ iDesc.set.call(this, v); if (this.__olBtn) queueSync(this); }
      });
      Object.defineProperty(HTMLSelectElement.prototype, '__olIndexPatched', { value:true, configurable:true });
    }
  } catch(e){}
  try {
    const lDesc = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'length');
    if (lDesc && lDesc.get && !HTMLSelectElement.prototype.__olLengthPatched){
      Object.defineProperty(HTMLSelectElement.prototype, '__olLengthPatched', { value:true, configurable:true });
    }
  } catch(e){}

  function start(){
    enhanceAll(document);
    if (window.MutationObserver){
      const bodyObs = new MutationObserver((muts)=>{
        for (const m of muts){
          if (m.type === 'childList'){
            m.addedNodes.forEach(n=>{
              if (!n || n.nodeType !== 1) return;
              if (n.tagName === 'SELECT' && !n.dataset.olEnhanced) enhanceSelect(n);
              else if (n.querySelectorAll) n.querySelectorAll('select:not([data-ol-enhanced])').forEach(enhanceSelect);
            });
          }
        }
        if (openSel && !document.contains(openSel)) closeMenu(false);
      });
      bodyObs.observe(document.body, { childList:true, subtree:true });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once:true });
  else start();

  window.olSelectSync = (sel)=>{
    if (sel) queueSync(sel);
    else document.querySelectorAll('select[data-ol-enhanced]').forEach(queueSync);
  };
})();
