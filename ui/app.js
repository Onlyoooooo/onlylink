

'use strict';

window.__onlylinkOnReady = function(fn, delay){
  const invoke = ()=>{ if (typeof fn !== 'function') return; if (delay) setTimeout(fn, delay); else fn(); };
  if (window.__onlylinkReadyFired) invoke();
  else window.addEventListener('onlylink-ready', invoke, { once:true });
};

 
window.addEventListener('error', (e)=>{
  document.title = 'ERR: ' + (e.message || '') + ' @' + (e.lineno || '');
});
window.addEventListener('unhandledrejection', (e)=>{
  document.title = 'ERR-P: ' + (e.reason && e.reason.message ? e.reason.message : e.reason);
});

 
const XTERM_DARK = {
  background:'#0d1117', foreground:'#c9d1d9', cursor:'#58a6ff', cursorAccent:'#0d1117',
  selectionBackground:'rgba(56,139,253,.30)',
  selectionInactiveBackground:'rgba(56,139,253,.20)',
  black:'#484f58', red:'#ff7b72', green:'#3fb950', yellow:'#d29922', blue:'#58a6ff',
  magenta:'#bc8cff', cyan:'#39c5cf', white:'#b1bac4',
  brightBlack:'#6e7681', brightRed:'#ffa198', brightGreen:'#56d364', brightYellow:'#e3b341',
  brightBlue:'#79c0ff', brightMagenta:'#d2a8ff', brightCyan:'#56d4dd', brightWhite:'#f0f6fc'
};
const XTERM_LIGHT = {
  background:'#fbfbfb', foreground:'#1f2937', cursor:'#168a50', cursorAccent:'#fbfbfb',
  selectionBackground:'rgba(22,138,80,.18)',
  selectionInactiveBackground:'rgba(22,138,80,.12)',
  black:'#1f2937', red:'#b91c1c', green:'#047857', yellow:'#92400e', blue:'#1d4ed8',
  magenta:'#7e22ce', cyan:'#0e7490', white:'#4b5563',
  brightBlack:'#84909d', brightRed:'#dc2626', brightGreen:'#059669', brightYellow:'#b45309',
  brightBlue:'#2563eb', brightMagenta:'#9333ea', brightCyan:'#0891b2', brightWhite:'#111827'
};
 
const XTERM_GLASS = Object.assign({}, XTERM_DARK, {
  background:'rgba(6,10,15,.46)', foreground:'#f2f6fb',
  cursor:'#c4b5fd', cursorAccent:'#0b0f14',
   
  selectionBackground:'rgba(224,236,250,.24)',
  selectionInactiveBackground:'rgba(224,236,250,.16)',
  blue:'#8fb4ff', brightBlue:'#a9c4ff',
  magenta:'#c4b5fd', brightMagenta:'#ddd0ff',
  cyan:'#7dd3fc', brightCyan:'#a5e3ff'
});

 
const $ = (id) => document.getElementById(id);
const el = {
  statusPill:null, statusText:null, btnSettings:$('btnSettings'),
  presetMenu:$('presetMenu'), connectbar:$('connectbar'), sshHostBox:$('sshHostBox'), btnHostPick:$('btnHostPick'),
  chkHist:$('chkHist'), histItems:$('histItems'), histArea:$('histArea'),
  btnSessionHistory:$('btnSessionHistory'), sessionHistoryMenu:$('sessionHistoryMenu'), histCount:$('histCount'),
  fHost:$('fHost'), fPort:$('fPort'), fUser:$('fUser'), fPass:$('fPass'), fPassEye:$('fPassEye'),
  btnConnToggle:$('btnConnToggle'),
  btnSaveSession:$('btnSaveSession'),
  btnKey:$('btnKey'),
  sessionTabs:$('sessionTabs'), btnNewSession:$('btnNewSession'),
  sessLatency:$('sessLatency'),
  treeRoot:$('treeRoot'), treeEmpty:$('treeEmpty'), treeFoot:$('treeFoot'),
  btnRefreshTree:$('btnRefreshTree'), btnCollapseTree:$('btnCollapseTree'), treeSplitter:$('treeSplitter'),
  fileSplitter:$('fileSplitter'),
  termHost:$('termHost'), termMeta:$('termMeta'), termBoot:$('termBoot'),
  panelTerm:document.querySelector('.panel-term'), btnOpenSerial:$('btnOpenSerial'),
  serialPaneHost:$('serialPaneHost'), serialPaneTerm:$('serialPaneTerm'),
  serialPaneName:$('serialPaneName'), serialPaneCfg:$('serialPaneCfg'), serialPaneState:$('serialPaneState'),
  serialPaneDot:$('serialPaneDot'), serialPaneStats:$('serialPaneStats'),
  serialPaneEol:$('serialPaneEol'), serialPaneInput:$('serialPaneInput'),
  btnSerialPaneSsh:$('btnSerialPaneSsh'), btnSerialPaneCfg:$('btnSerialPaneCfg'),
  btnSerialPaneConn:$('btnSerialPaneConn'), btnSerialPaneHex:$('btnSerialPaneHex'), btnSerialPaneSend:$('btnSerialPaneSend'),
  serialPower:$('serialPower'), serialPowerHint:$('serialPowerHint'),
  serialLogDir:$('serialLogDir'), serialLogEnabled:$('serialLogEnabled'), serialLogRx:$('serialLogRx'),
  serialLogTx:$('serialLogTx'), serialLogHex:$('serialLogHex'), serialPaneTs:$('serialPaneTs'),
  serialPaneEcho:$('serialPaneEcho'), serialLogFile:$('serialLogFile'), serialLogView:$('serialLogView'),
  btnSerialLogOpenDir:$('btnSerialLogOpenDir'), btnSerialLogPick:$('btnSerialLogPick'), btnSerialLogFolder:$('btnSerialLogFolder'), btnSerialLogClear:$('btnSerialLogClear'),
  btnSerialBack:$('btnSerialBack'),
  sessionList:$('sessionList'), btnAddSession:$('btnAddSession'), btnManageSessions:$('btnManageSessions'),
  btnClear:$('btnClear'), btnCopyAll:$('btnCopyAll'), termCopyFab:$('termCopyFab'),
  termSelHandles:$('termSelHandles'), termSelStart:$('termSelStart'), termSelEnd:$('termSelEnd'),
  qcList:$('qcList'), btnManageCmds:$('btnManageCmds'), btnAddCmd:$('btnAddCmd'),
  quickPop:$('quickPop'), histPop:$('histPop'), histList:$('histList'), btnClearHistory:$('btnClearHistory'),
  cmdInput:$('cmdInput'), btnHistory:$('btnHistory'), btnQuick:$('btnQuick'), cmdPrompt:$('cmdPrompt'),
  btnSerialQuick:$('btnSerialQuick'), sqModal:$('sqModal'), sqList:$('sqList'),
  btnSerial:$('btnSerial'), btnAddSerial:null, serialbar:$('serialbar'),
  treePanelTitle:$('treePanelTitle'), treePanelIcon:$('treePanelIcon'),
  serialLeft:$('serialLeft'), serialLeftPort:$('serialLeftPort'), serialLeftState:$('serialLeftState'),
  serialTopBaudCombo:$('serialTopBaudCombo'), serialTopBaudMenu:$('serialTopBaudMenu'),
  btnSerialTopBaudPick:$('btnSerialTopBaudPick'), serialTopBaudInput:$('serialTopBaud'),
  serialTopFrameCombo:$('serialTopFrameCombo'), serialTopFrameMenu:$('serialTopFrameMenu'),
  btnSerialTopFramePick:$('btnSerialTopFramePick'), serialTopFrameInput:$('serialTopFrame'),
  serialTopEncodingCombo:$('serialTopEncodingCombo'), serialTopEncodingMenu:$('serialTopEncodingMenu'),
  btnSerialTopEncodingPick:$('btnSerialTopEncodingPick'), serialTopEncodingInput:$('serialTopEncoding'),
  serialTopEolCombo:$('serialTopEolCombo'), serialTopEolMenu:$('serialTopEolMenu'),
  btnSerialTopEolPick:$('btnSerialTopEolPick'), serialTopEolInput:$('serialTopEol'),
  serialLeftBaud:$('serialLeftBaud'),
  serialLeftRx:$('serialLeftRx'), serialLeftTx:$('serialLeftTx'),
  btnSerialLeftCfg:$('btnSerialLeftCfg'), btnSerialLeftRefresh:$('btnSerialLeftRefresh'),
  serialLeftCount:$('serialLeftCount'), serialLeftList:$('serialLeftList'), serialLeftHint:$('serialLeftHint'),
  serialInfoCard:$('serialInfoCard'), serialInfoState:$('serialInfoState'), serialInfoPort:$('serialInfoPort'),
  serialInfoBaud:$('serialInfoBaud'), serialInfoBits:$('serialInfoBits'), serialInfoFrame:$('serialInfoFrame'),
  serialInfoEncoding:$('serialInfoEncoding'), serialInfoEol:$('serialInfoEol'),
  serialInfoRx:$('serialInfoRx'), serialInfoTx:$('serialInfoTx'), serialInfoHint:$('serialInfoHint'),
  btnSerialInfoCfg:$('btnSerialInfoCfg'), btnSerialInfoConn:$('btnSerialInfoConn'),
  serialName:$('serialName'), serialCfg:$('serialCfg'), serialState:$('serialState'), serialDot:$('serialDot'),
  serialHostCombo:$('serialHostCombo'), serialHostMenu:$('serialHostMenu'), btnSerialHostPick:$('btnSerialHostPick'), serialHostLabel:$('serialHostLabel'),
  serialStats:$('serialStats'), btnSerialHex:$('btnSerialHex'),
  btnSerialTs:$('btnSerialTs'), btnSerialEcho:$('btnSerialEcho'), btnSerialCfg:$('btnSerialCfg'),
  btnSerialTimed:$('btnSerialTimed'), serialTimedPop:$('serialTimedPop'), serialTimedState:$('serialTimedState'),
  serialTimedInterval:$('serialTimedInterval'), serialTimedText:$('serialTimedText'),
  serialTimedStart:$('serialTimedStart'), serialTimedStop:$('serialTimedStop'),
  serialLineWrap:$('serialLineWrap'), serialLinePop:$('serialLinePop'), btnSerialLine:$('btnSerialLine'),
  serialDtrToggle:$('serialDtrToggle'), serialRtsToggle:$('serialRtsToggle'), serialBreakBtn:$('serialBreakBtn'),
  serialPinCts:$('serialPinCts'), serialPinDsr:$('serialPinDsr'), serialPinCd:$('serialPinCd'), serialPinRi:$('serialPinRi'),
  btnSerialConn:$('btnSerialConn'), btnSerialSave:$('btnSerialSave'), btnSerialNewSession:$('btnSerialNewSession'),
  serialModal:$('serialModal'), serialTitle:$('serialTitle'), serialPort:$('serialPort'),
  serialCombo:$('serialCombo'), serialPortMenu:$('serialPortMenu'), btnSerialPortMenu:$('btnSerialPortMenu'),
  serialBaudCombo:$('serialBaudCombo'), serialBaudMenu:$('serialBaudMenu'), btnSerialBaudMenu:$('btnSerialBaudMenu'),
  serialBaud:$('serialBaud'), serialData:$('serialData'),
  serialParity:$('serialParity'), serialStop:$('serialStop'), serialFlow:$('serialFlow'), serialEncoding:$('serialEncoding'),
  serialEolModal:$('serialEolModal'), serialOptHex:$('serialOptHex'), serialOptTs:$('serialOptTs'),
  serialOptEcho:$('serialOptEcho'), serialScanHint:$('serialScanHint'), serialOk:$('serialOk'),
  serialCancel:$('serialCancel'), serialX:$('serialX'), btnSerialRefresh:$('btnSerialRefresh'),
  fileBody:$('fileBody'), filePath:$('filePath'), fileEmpty:$('fileEmpty'), fileFoot:$('fileFoot'),
  fileSelAll:$('fileSelAll'), fileSelCount:$('fileSelCount'),
  btnClearHist:$('btnClearHist'),
  transferDock:$('transferDock'), xferRunning:$('xferRunning'), xferRunningText:$('xferRunningText'),
  xferClear:$('xferClear'), xferList:$('xferList'),
  upConflictModal:$('upConflictModal'), upConflictText:$('upConflictText'), upConflictSub:$('upConflictSub'),
  upConflictCancel:$('upConflictCancel'), upConflictSkip:$('upConflictSkip'), upConflictOverwrite:$('upConflictOverwrite'),
  fileSearch:$('fileSearch'), btnFollowTree:$('btnFollowTree'), btnRefreshDir:$('btnRefreshDir'),
  netIface:$('netIface'), netRx:$('netRx'), netTx:$('netTx'),
  netIfaceRow:$('netIfaceRow'), netIpTip:$('netIpTip'), netIfaceMenu:$('netIfaceMenu'),
  sideCol:$('sideCol'),
  ovHost:$('ovHost'), ovOs:$('ovOs'), ovArch:$('ovArch'), ovKernel:$('ovKernel'), ovUptime:$('ovUptime'), ovFp:$('ovFp'),
  cpuPct:$('cpuPct'), cpuBar:$('cpuBar'), cpuInfo:$('cpuInfo'),
  cpuRate:$('cpuRate'), cpuRingFill:$('cpuRingFill'), cpuCoresLabel:$('cpuCoresLabel'), cpuCoresBtn:$('cpuCoresBtn'),
  coreSection:$('coreSection'), coreList:$('coreList'), coreRange:$('coreRange'),
  memPct:$('memPct'), memRingFill:$('memRingFill'), memRamPct:$('memRamPct'),
  memUsed:$('memUsed'), memCache:$('memCache'), memText:$('memText'),
  swapPct:$('swapPct'), swapUsed:$('swapUsed'), swapText:$('swapText'),
  diskList:$('diskList'),
  procBody:$('procBody'), procEmpty:$('procEmpty'), procCount:$('procCount'), btnRefreshProc:$('btnRefreshProc'),
  confirmModal:$('confirmModal'), confirmTitle:$('confirmTitle'), confirmText:$('confirmText'),
  confirmSub:$('confirmSub'), confirmOk:$('confirmOk'), confirmCancel:$('confirmCancel'),
  confirmX:$('confirmX'), confirmMark:$('confirmMark'),
  stDot:$('stDot'), stConn:$('stConn'), stMeta:$('stMeta'), stRx:$('stRx'), stTx:$('stTx'), stClock:$('stClock'),
  editPanel:$('editPanel'), editName:$('editName'), editArea:$('editArea'), editMeta:$('editMeta'),
  editTabs:$('editTabs'), editFoot:$('editFoot'), btnEditSave:$('btnEditSave'), btnEditClose:$('btnEditClose'),
  btnEditFull:$('btnEditFull'),
  splitter:$('splitter'), fileScroll:$('fileScroll'), btnUpload:$('btnUpload'), fileUp:$('fileUp'),
  dropMask:$('dropMask'),
  connModal:$('connModal'), connSpin:$('connSpin'), connTitle:$('connTitle'), connTarget:$('connTarget'),
  connSteps:$('connSteps'), connError:$('connError'), connErrText:$('connErrText'),
  connDismiss:$('connDismiss'), connX:$('connX'), connCopy:$('connCopy'),
  connInline:$('connInline'), connInlineText:$('connInlineText'),
  connInlineFill:$('connInlineFill'), connInlinePct:$('connInlinePct'),
  renameModal:$('renameModal'), renameFrom:$('renameFrom'), renameInput:$('renameInput'),
  renameOk:$('renameOk'), renameCancel:$('renameCancel'), renameX:$('renameX'),
  mkdirModal:$('mkdirModal'), mkdirTitle:$('mkdirTitle'), mkdirFrom:$('mkdirFrom'), mkdirInput:$('mkdirInput'),
  mkdirOk:$('mkdirOk'), mkdirCancel:$('mkdirCancel'), mkdirX:$('mkdirX'),
  propModal:$('propModal'), propPath:$('propPath'), propType:$('propType'), propSize:$('propSize'),
  propDate:$('propDate'), propPerm:$('propPerm'), propMode:$('propMode'), permQuick:$('permQuick'),
  propOk:$('propOk'), propCancel:$('propCancel'), propX:$('propX'),
  dlModal:$('dlModal'), dlBase:$('dlBase'), dlByIp:$('dlByIp'), dlByTime:$('dlByTime'),
  proxyType:$('proxyType'), proxyHost:$('proxyHost'), proxyPort:$('proxyPort'),
  proxyUser:$('proxyUser'), proxyPass:$('proxyPass'), proxyTest:$('proxyTest'), proxyPassEye:$('proxyPassEye'),
  dlAskCfg:$('dlAsk'), dlPreview:$('dlPreview'), dlSave:$('dlSave'),
  dlX:$('dlX'), dlReset:$('dlReset'), dlBrowse:$('dlBrowse'), dlAskBrowse:$('dlAskBrowse'),
  sessModal:$('sessModal'), sessTitle:$('sessTitle'), sessNote:$('sessNote'), sessHost:$('sessHost'),
  sessPort:$('sessPort'), sessUser:$('sessUser'), sessAuth:$('sessAuth'), sessPass:$('sessPass'), sessPassEye:$('sessPassEye'),
  sessPaneSsh:$('sessPaneSsh'), sessPaneSerial:$('sessPaneSerial'),
  asPort:$('asPort'), asPortCombo:$('asPortCombo'), asPortMenu:$('asPortMenu'), btnAsPortMenu:$('btnAsPortMenu'), asScan:$('asScan'),
  asBaud:$('asBaud'), asBaudCombo:$('asBaudCombo'), asBaudMenu:$('asBaudMenu'), btnAsBaudMenu:$('btnAsBaudMenu'),
  asNote:$('asNote'),
  asData:$('asData'), asParity:$('asParity'), asStop:$('asStop'),
  asFlow:$('asFlow'),
  asEncoding:$('asEncoding'), asEol:$('asEol'), asHex:$('asHex'), asTs:$('asTs'), asEcho:$('asEcho'),
  sessKey:$('sessKey'), sessKeyRow:$('sessKeyRow'), sessKeyBrowse:$('sessKeyBrowse'),
  sessKeyName:$('sessKeyName'), sessKeyClear:$('sessKeyClear'),
  sessProxy:$('sessProxy'), sessRemember:$('sessRemember'),
  btnPresetScripts:$('btnPresetScripts'),
  manageScriptList:$('manageScriptList'), manageScriptCount:$('manageScriptCount'), manageScriptAdd:$('manageScriptAdd'),
  scriptModal:$('scriptModal'), scriptModalTitle:$('scriptModalTitle'), scriptModalX:$('scriptModalX'),
  scriptName:$('scriptName'), scriptBody:$('scriptBody'), scriptOk:$('scriptOk'), scriptCancel:$('scriptCancel'),
  sessSave:$('sessSave'), sessX:$('sessX'), sessTest:$('sessTest'), sessTemp:$('sessTemp'),
  sessFoot:$('sessFoot'), sessFootFlex:$('sessFootFlex'),
  shortcutList:$('shortcutList'), shortcutReset:$('shortcutReset'),
  termFind:$('termFind'), termFindInput:$('termFindInput'), termFindCount:$('termFindCount'),
  termFindPrev:$('termFindPrev'), termFindNext:$('termFindNext'), termFindClose:$('termFindClose'),
  termFontSize:$('termFontSize'), termFontSizeVal:$('termFontSizeVal'),
  manageModal:$('manageModal'), manageList:$('manageList'), manageAll:$('manageAll'),
  manageCount:$('manageCount'), manageDelete:$('manageDelete'), manageCancel:$('manageCancel'), manageX:$('manageX'),
  manageSshCount:$('manageSshCount'), manageSerialCount:$('manageSerialCount'),
  dlAskModal:$('dlAskModal'), dlAskName:$('dlAskName'), dlAskPath:$('dlAskPath'),
  dlAskOk:$('dlAskOk'), dlAskCancel:$('dlAskCancel'), dlAskX:$('dlAskX'),
  vaultModal:$('vaultModal'), vaultTitle:$('vaultTitle'),
  vaultOldWrap:$('vaultOldWrap'), vaultNewWrap:$('vaultNewWrap'), vaultOldLabel:$('vaultOldLabel'),
  vaultOld:$('vaultOld'), vaultNew:$('vaultNew'), vaultConfirm:$('vaultConfirm'),
  vaultError:$('vaultError'), vaultX:$('vaultX'), vaultCancel:$('vaultCancel'), vaultOk:$('vaultOk'),
  btnVaultChange:$('btnVaultChange'),
  btnResetWebView:$('btnResetWebView'),
  btnBackupExport:$('btnBackupExport'), btnBackupImport:$('btnBackupImport'), backupStatus:$('backupStatus'),
  backupFileInput:$('backupFileInput'), backupPassModal:$('backupPassModal'), backupPassTitle:$('backupPassTitle'),
  backupPassDesc:$('backupPassDesc'), backupPass1:$('backupPass1'), backupPass2:$('backupPass2'),
  backupPass1Eye:$('backupPass1Eye'), backupPass2Eye:$('backupPass2Eye'),
  backupPassConfirmWrap:$('backupPassConfirmWrap'), backupPassHint:$('backupPassHint'),
  backupPassError:$('backupPassError'), backupPassX:$('backupPassX'), backupPassCancel:$('backupPassCancel'),
  backupPassOk:$('backupPassOk'),
  saveAskModal:$('saveAskModal'), saveAskText:$('saveAskText'),
  saveAskSave:$('saveAskSave'), saveAskDiscard:$('saveAskDiscard'), saveAskCancel:$('saveAskCancel'),
  ctxMenu:$('ctxMenu'),
  winMin:$('winMin'), winMax:$('winMax'), winClose:$('winClose'), titlebar:$('titlebar'),
  toastWrap:$('toastWrap')
};
const FOLLOW_TREE_KEY = 'sshlink.followTree';
let followTree = true;
try { followTree = localStorage.getItem(FOLLOW_TREE_KEY) !== '0'; } catch(e){}

 
function setPassVisible(btn, input, show){
  if (!btn || !input) return;
  input.type = show ? 'text' : 'password';
  btn.classList.toggle('on', !!show);
  btn.title = show ? '隐藏密码' : '显示密码';
  btn.setAttribute('aria-label', btn.title);
}
function bindPassEye(btn, input, needVault){
  if (!btn || !input) return;
  let busy = false;
  btn.addEventListener('click', async ()=>{
    if (input.type === 'text'){
      setPassVisible(btn, input, false);
      return;
    }
    if (typeof needVault === 'function' && needVault()){
      if (busy) return;
      busy = true;
      let ok = false;
      try { ok = await ensureVaultVerified('查看已保存的会话密码'); }
      finally { busy = false; }
      if (!ok) return;
    }
    setPassVisible(btn, input, true);
  });
  setPassVisible(btn, input, false);
}
bindPassEye(el.sessPassEye, el.sessPass, ()=> sessEditIndex >= 0);
bindPassEye(el.proxyPassEye, el.proxyPass);
bindPassEye(el.fPassEye, el.fPass, ()=> !!(active && presetIndexForSession(active) >= 0));



const VAULT_STORE_KEY = 'sshlink.vault';
const VAULT_ITERATIONS = 210000;
const VAULT_MIN_LEN = 6;
let vaultModalMode = 'verify';
let vaultResolve = null;
let vaultBusy = false;
let vaultVerifiedPassword = '';

function bytesToB64(bytes){
  let s = '';
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  return btoa(s);
}
function b64ToBytes(text){
  const bin = atob(String(text || ''));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
function sameSecret(a, b){
  a = String(a || ''); b = String(b || '');
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= (a.charCodeAt(i) ^ b.charCodeAt(i));
  return d === 0;
}
function readVaultConfig(){
  try {
    const raw = JSON.parse(localStorage.getItem(VAULT_STORE_KEY) || 'null');
    if (!raw || raw.v !== 1 || !raw.salt || !raw.verifier) return null;
    return raw;
  } catch(e){ return null; }
}
async function vaultHash(password, saltBytes, iterations){
  return window.SSHLINK_SEAL.vaultHash(password, saltBytes, iterations);
}
async function saveVaultPassword(password){
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const verifier = await vaultHash(password, salt, VAULT_ITERATIONS);
  const cfg = {v:1, iter:VAULT_ITERATIONS, salt:bytesToB64(salt), verifier, createdAt:Date.now()};
  localStorage.setItem(VAULT_STORE_KEY, JSON.stringify(cfg));
  return cfg;
}
async function verifyVaultPassword(password){
  const cfg = readVaultConfig();
  if (!cfg) return false;
  const got = await vaultHash(password, b64ToBytes(cfg.salt), +cfg.iter || VAULT_ITERATIONS);
  return sameSecret(got, cfg.verifier);
}
function showVaultError(text){
  el.vaultError.textContent = text || '';
  el.vaultError.hidden = !text;
}
function closeVaultModal(result){
  popHide(el.vaultModal);
  const done = vaultResolve;
  vaultResolve = null;
  vaultBusy = false;
  el.vaultOk.disabled = false;
  if (done) done(!!result);
}
function openVaultModal(mode, reason){
  vaultModalMode = mode;
  vaultResolve = null;
  vaultBusy = false;
  el.vaultOk.disabled = false;
  showVaultError('');
  el.vaultOld.value = '';
  el.vaultNew.value = '';
  el.vaultConfirm.value = '';
  const isSetup = mode === 'setup';
  const isChange = mode === 'change';
  el.vaultTitle.textContent = isSetup ? '设定仓库密码' : (isChange ? '修改仓库密码' : '验证仓库密码');
  el.vaultOldLabel.textContent = isChange ? '当前密码' : '仓库密码';
  el.vaultOld.placeholder = '';
  el.vaultOldWrap.hidden = isSetup;
  el.vaultNewWrap.hidden = !(isSetup || isChange);
  el.vaultX.hidden = isSetup;
  el.vaultCancel.hidden = isSetup;
  el.vaultOk.textContent = isSetup ? '设定密码' : (isChange ? '保存新密码' : '验证');
  popShow(el.vaultModal);
  setTimeout(()=>{
    if (isSetup || isChange) el.vaultNew.focus();
    else el.vaultOld.focus();
  }, 40);
  return new Promise(resolve=>{ vaultResolve = resolve; });
}
async function submitVaultModal(){
  if (vaultBusy) return;
  const mode = vaultModalMode;
  const oldPass = el.vaultOld.value;
  const newPass = el.vaultNew.value;
  const confirmPass = el.vaultConfirm.value;
  showVaultError('');
  if (mode !== 'verify'){
    if (!newPass){ showVaultError('请输入新的仓库密码'); el.vaultNew.focus(); return; }
    if (newPass.length < VAULT_MIN_LEN){ showVaultError('仓库密码至少需要 ' + VAULT_MIN_LEN + ' 位'); el.vaultNew.focus(); return; }
    if (newPass !== confirmPass){ showVaultError('两次输入的新密码不一致'); el.vaultConfirm.focus(); return; }
  }
  if (mode === 'verify' || mode === 'change'){
    if (!oldPass){ showVaultError('请输入当前仓库密码'); el.vaultOld.focus(); return; }
  }
  vaultBusy = true;
  el.vaultOk.disabled = true;
  try {
    if (mode === 'verify' || mode === 'change'){
      const ok = await verifyVaultPassword(oldPass);
      if (!ok){
        vaultBusy = false;
        el.vaultOk.disabled = false;
        showVaultError('当前仓库密码不正确');
        el.vaultOld.focus();
        el.vaultOld.select();
        return;
      }
    }
    if (mode === 'setup' || mode === 'change'){
      await saveVaultPassword(newPass);
      vaultVerifiedPassword = newPass;
      closeVaultModal(true);
      toast(mode === 'setup' ? '仓库密码已设定' : '仓库密码已修改', 'ok');
    } else {
      vaultVerifiedPassword = oldPass;
      closeVaultModal(true);
    }
  } catch(e){
    vaultBusy = false;
    el.vaultOk.disabled = false;
    showVaultError('仓库密码保存失败：' + (e && e.message ? e.message : '未知错误'));
  }
}
async function ensureVaultVerified(reason){
  if (popIsOpen(el.vaultModal)) return false;
  if (!readVaultConfig()) return await openVaultModal('setup', reason);
  return await openVaultModal('verify', reason);
}
function initVault(){
  if (readVaultConfig()) return;
  setTimeout(()=>{ if (!readVaultConfig()) openVaultModal('setup'); }, 80);
}
el.vaultOk.addEventListener('click', submitVaultModal);
el.vaultCancel.addEventListener('click', ()=> closeVaultModal(false));
el.vaultX.addEventListener('click', ()=> closeVaultModal(false));
if (el.btnVaultChange){
  el.btnVaultChange.addEventListener('click', ()=>{
    openVaultModal('change', '修改后请使用新密码验证。');
  });
}
[el.vaultOld, el.vaultNew, el.vaultConfirm].forEach(input=>{
  input.addEventListener('keydown', (e)=>{ if (e.key === 'Enter'){ e.preventDefault(); submitVaultModal(); } });
});
window.addEventListener('keydown', (e)=>{
  if (!popIsOpen(el.vaultModal)) return;
  if (e.key === 'Escape'){
    e.preventDefault();
    e.stopImmediatePropagation();
    if (vaultModalMode !== 'setup') closeVaultModal(false);
  }
}, true);



const BACKUP_MIN_LEN = 8;
const BACKUP_MAX_TEXT = 16 * 1024 * 1024;
const BACKUP_STATUS_KEY = 'sshlink.backup.last';
let backupMode = 'export';
let backupBusy = false;
let backupPending = null;

 
async function encryptBackupSnapshot(snapshot, password){
  return window.SSHLINK_SEAL.encryptBackupSnapshot(snapshot, password);
}
async function decryptBackupText(text, password){
  return window.SSHLINK_SEAL.decryptBackupText(text, password);
}
function buildBackupSnapshot(){
  const items = {};
  for (let i = 0; i < localStorage.length; i++){
    const k = localStorage.key(i);
    if (!k || !k.startsWith('sshlink.')) continue;
    if (k === VAULT_STORE_KEY || k === 'sshlink.showHistory' || k === BACKUP_STATUS_KEY) continue;
    items[k] = localStorage.getItem(k) || '';
  }
  const presets = (presetList || []).slice(0, MAX_PRESETS).map(p=>{
    const out = Object.assign({}, p);
    delete out.passEnc;
    if (out.remember === false) delete out.pass;
    else out.pass = String(p.pass || '');
    return out;
  });
  items['sshlink.presets'] = JSON.stringify(presets);
  const px = readProxyCfg();
  items['sshlink.proxy'] = JSON.stringify({
    type: px.type, host: px.host, port: px.port, user: px.user, pass: px.pass
  });
  let serialCount = 0;
  try {
    const arr = JSON.parse(items['sshlink.serial.profiles'] || '[]');
    serialCount = Array.isArray(arr) ? arr.length : 0;
  } catch(e){}
  return {
    format: 'sshlink-backup-snapshot',
    version: 2,
    app: 'SSH LINK',
    exportedAt: new Date().toISOString(),
    counts: {ssh: presets.length, serial: serialCount},
    items
  };
}
function applyBackupSnapshot(snapshot){
  if (!snapshot || snapshot.format !== 'sshlink-backup-snapshot' || !snapshot.items)
    throw new Error('BACKUP_FORMAT');
  const items = snapshot.items;
  const vaultRaw = localStorage.getItem(VAULT_STORE_KEY);
  const remove = [];
  for (let i = 0; i < localStorage.length; i++){
    const k = localStorage.key(i);
    if (k && k.startsWith('sshlink.') && k !== VAULT_STORE_KEY) remove.push(k);
  }
  remove.forEach(k=>{ try { localStorage.removeItem(k); } catch(e){} });
  Object.keys(items).forEach(k=>{
    if (!k.startsWith('sshlink.') || k === VAULT_STORE_KEY ||
        k === 'sshlink.presets' || k === 'sshlink.proxy' || k === 'sshlink.showHistory') return;
    localStorage.setItem(k, String(items[k] == null ? '' : items[k]));
  });
  let presets = [];
  try {
    const arr = JSON.parse(items['sshlink.presets'] || '[]');
    presets = Array.isArray(arr) ? arr.map(normalizePreset).filter(Boolean).slice(0, MAX_PRESETS) : [];
  } catch(e){ presets = []; }
  writePresetsStorage(presets);
  let proxy = null;
  try { proxy = JSON.parse(items['sshlink.proxy'] || 'null'); } catch(e){ proxy = null; }
  if (proxy && typeof proxy === 'object'){
    saveProxyCfg({
      type: (proxy.type === 'http' || proxy.type === 'socks5') ? proxy.type : 'none',
      host: String(proxy.host || ''),
      port: parseInt(proxy.port, 10) || 0,
      user: String(proxy.user || ''),
      pass: String(proxy.pass || '')
    });
  }
  if (vaultRaw) localStorage.setItem(VAULT_STORE_KEY, vaultRaw);
  return {ssh: presets.length, serial: (()=>{
    try { const arr = JSON.parse(items['sshlink.serial.profiles'] || '[]'); return Array.isArray(arr) ? arr.length : 0; }
    catch(e){ return 0; }
  })()};
}
function readBackupStatus(){
  try {
    const raw = JSON.parse(localStorage.getItem(BACKUP_STATUS_KEY) || 'null');
    return raw && typeof raw === 'object' ? raw : null;
  } catch(e){ return null; }
}
function renderBackupStatus(){
  if (!el.backupStatus) return;
  const st = readBackupStatus();
  if (!st){
    el.backupStatus.innerHTML = '<div class="backup-status-empty">尚未导出或导入备份</div>';
    return;
  }
  const when = st.at ? new Date(st.at).toLocaleString('zh-CN', {hour12:false}) : '';
  const label = st.type === 'import' ? '上次导入' : '上次导出';
  const counts = [
    st.ssh != null ? 'SSH ' + st.ssh + ' 条' : '',
    st.serial != null ? '串口 ' + st.serial + ' 条' : ''
  ].filter(Boolean).join(' · ');
  el.backupStatus.innerHTML =
    '<div class="backup-status-top">' +
      '<span class="backup-status-label' + (st.type === 'import' ? ' import' : '') + '">' + label + '</span>' +
      '<span class="backup-status-time">' + esc(when) + '</span>' +
    '</div>' +
    '<div class="backup-status-file" title="' + esc(st.name || '加密备份') + '">' + esc(st.name || '加密备份') + '</div>' +
    (counts ? '<div class="backup-status-counts">' + esc(counts) + '</div>' : '');
}
function saveBackupStatus(type, name, counts){
  const st = {
    type, name, at: Date.now(),
    ssh: counts && counts.ssh != null ? counts.ssh : null,
    serial: counts && counts.serial != null ? counts.serial : null
  };
  try { localStorage.setItem(BACKUP_STATUS_KEY, JSON.stringify(st)); } catch(e){}
  renderBackupStatus();
}
function showBackupError(text){
  if (!el.backupPassError) return;
  el.backupPassError.textContent = text || '';
  el.backupPassError.hidden = !text;
}
function openBackupPassModal(mode){
  backupMode = 'import';
  backupBusy = false;
  showBackupError('');
  el.backupPass1.value = '';
  el.backupPass2.value = '';
  setPassVisible(el.backupPass1Eye, el.backupPass1, false);
  setPassVisible(el.backupPass2Eye, el.backupPass2, false);
  el.backupPassTitle.textContent = '导入备份';
  el.backupPassDesc.textContent = '文件：' + ((backupPending && backupPending.name) || '加密备份') +
    '。输入这份备份导出时使用的密码；新版备份沿用仓库密码，旧备份使用当时的备份密码。';
  el.backupPassConfirmWrap.hidden = true;
  el.backupPassHint.hidden = true;
  el.backupPass1.placeholder = '输入这份备份的密码';
  el.backupPassOk.textContent = '解密并导入';
  el.backupPassOk.disabled = false;
  popShow(el.backupPassModal);
  setTimeout(()=>{ try { el.backupPass1.focus(); } catch(e){} }, 40);
}
function closeBackupPassModal(){
  popHide(el.backupPassModal);
  backupBusy = false;
  el.backupPassOk.disabled = false;
  showBackupError('');
}
function backupFileName(){
  const d = new Date();
  const p = v=>String(v).padStart(2, '0');
  return 'onlylink-backup-' + d.getFullYear() + p(d.getMonth()+1) + p(d.getDate()) + '_' +
    p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds()) + '.slbak';
}
async function exportBackupWithVault(){
  const verified = await ensureVaultVerified('导出备份');
  if (!verified) return;
  const pass = vaultVerifiedPassword;
  if (!pass){
    toast('请先验证仓库密码再导出', 'err');
    return;
  }
  const name = backupFileName();
  const saveChoice = await chooseBackupSaveHandle(name);
  if (saveChoice.canceled) return;
  try {
    const snapshot = buildBackupSnapshot();
    const text = await encryptBackupSnapshot(snapshot, pass);
    if (saveChoice.handle) await writeBackupToHandle(saveChoice.handle, text);
    else downloadBackupText(text, name);
    saveBackupStatus('export', name, snapshot.counts);
    toast('加密备份已导出：' + name, 'ok');
  } catch(e){
    toast('导出失败：' + (e && e.message ? e.message : '未知错误'), 'err');
  } finally {
    vaultVerifiedPassword = '';
  }
}
async function chooseBackupSaveHandle(name){
  if (typeof window.showSaveFilePicker !== 'function') return {handle:null};
  try {
    const handle = await window.showSaveFilePicker({
      suggestedName: name,
      types: [{description:'SSH LINK 加密备份', accept:{'application/x-sshlink-backup':['.slbak']}}]
    });
    return {handle};
  } catch(e){
    if (e && (e.name === 'AbortError' || e.code === 20)) return {canceled:true};
    return {handle:null};
  }
}
function downloadBackupText(text, name){
  const blob = new Blob([text], {type:'application/x-sshlink-backup'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name;
  a.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(()=>{ try { URL.revokeObjectURL(url); } catch(e){} }, 5000);
}
async function writeBackupToHandle(handle, text){
  const w = await handle.createWritable();
  await w.write(new Blob([text], {type:'application/x-sshlink-backup'}));
  await w.close();
}
async function submitBackupPass(){
  if (backupBusy) return;
  const pass = el.backupPass1.value;
  const confirm = el.backupPass2.value;
  showBackupError('');
  if (!pass){ showBackupError('请输入备份密码'); el.backupPass1.focus(); return; }
  if (backupMode === 'export' && pass.length < BACKUP_MIN_LEN){
    showBackupError('备份密码至少需要 ' + BACKUP_MIN_LEN + ' 位'); el.backupPass1.focus(); return;
  }
  if (backupMode === 'export' && pass !== confirm){
    showBackupError('两次输入的备份密码不一致'); el.backupPass2.focus(); return;
  }
  if (backupMode === 'import' && (!backupPending || !backupPending.text)){
    showBackupError('请先选择要导入的备份文件'); return;
  }
  backupBusy = true;
  el.backupPassOk.disabled = true;
  el.backupPassOk.textContent = backupMode === 'export' ? '导出中…' : '解密中…';
  let saveChoice = null;
  try {
    if (backupMode === 'export'){
      const name = backupFileName();
      saveChoice = await chooseBackupSaveHandle(name);
      if (saveChoice.canceled){
        backupBusy = false;
        el.backupPassOk.disabled = false;
        el.backupPassOk.textContent = '导出';
        return;
      }
      const snapshot = buildBackupSnapshot();
      const text = await encryptBackupSnapshot(snapshot, pass);
      if (saveChoice.handle) await writeBackupToHandle(saveChoice.handle, text);
      else downloadBackupText(text, name);
      saveBackupStatus('export', name, snapshot.counts);
      closeBackupPassModal();
      toast('加密备份已导出：' + name, 'ok');
      return;
    }
    const snapshot = await decryptBackupText(backupPending.text, pass);
    const name = backupPending.name || '加密备份';
    const counts = snapshot.counts || {};
    closeBackupPassModal();
    backupPending = null;
    showConfirm({
      title: '导入备份',
      text: '将用备份覆盖本机当前的会话、配置和设置。',
      sub: '备份时间：' + (snapshot.exportedAt ? new Date(snapshot.exportedAt).toLocaleString('zh-CN', {hour12:false}) : '未知') +
        ' · SSH ' + (counts.ssh || 0) + ' 条 · 串口 ' + (counts.serial || 0) + ' 条。仓库密码不会被覆盖。',
      okText: '覆盖并导入',
      onOk: ()=>{
        try {
          const applied = applyBackupSnapshot(snapshot);
          saveBackupStatus('import', name, applied);
          toast('备份已导入，正在刷新界面…', 'ok');
          setTimeout(()=>{ try { location.reload(); } catch(e){} }, 700);
        } catch(e){
          toast('导入失败：' + (e && e.message ? e.message : '数据格式错误'), 'err');
        }
      }
    });
  } catch(e){
    backupBusy = false;
    el.backupPassOk.disabled = false;
    el.backupPassOk.textContent = backupMode === 'export' ? '导出' : '解密并导入';
    const msg = e && e.message === 'BACKUP_PASSWORD'
      ? '备份密码错误，或文件已损坏'
      : (e && e.message === 'BACKUP_FORMAT'
        ? '不是有效的 SSH LINK 加密备份'
        : '操作失败：' + (e && e.message ? e.message : '未知错误'));
    showBackupError(msg);
  }
}
if (el.btnBackupExport) el.btnBackupExport.addEventListener('click', ()=>exportBackupWithVault());
if (el.btnBackupImport) el.btnBackupImport.addEventListener('click', ()=>{
  if (!el.backupFileInput) return;
  el.backupFileInput.value = '';
  el.backupFileInput.click();
});
if (el.backupFileInput){
  el.backupFileInput.addEventListener('change', async ()=>{
    const file = el.backupFileInput.files && el.backupFileInput.files[0];
    el.backupFileInput.value = '';
    if (!file) return;
    if (file.size > BACKUP_MAX_TEXT){ toast('备份文件过大，无法导入', 'err'); return; }
    try {
      const text = await file.text();
      backupPending = {text, name: file.name || '加密备份'};
      openBackupPassModal('import');
    } catch(e){
      toast('读取备份文件失败', 'err');
    }
  });
}
if (el.backupPassOk) el.backupPassOk.addEventListener('click', submitBackupPass);
if (el.backupPassCancel) el.backupPassCancel.addEventListener('click', closeBackupPassModal);
if (el.backupPassX) el.backupPassX.addEventListener('click', closeBackupPassModal);
bindPassEye(el.backupPass1Eye, el.backupPass1, false);
bindPassEye(el.backupPass2Eye, el.backupPass2, false);
[el.backupPass1, el.backupPass2].forEach(input=>{
  if (input) input.addEventListener('keydown', (e)=>{ if (e.key === 'Enter'){ e.preventDefault(); submitBackupPass(); } });
});
window.addEventListener('keydown', (e)=>{
  if (!el.backupPassModal || !popIsOpen(el.backupPassModal)) return;
  if (e.key === 'Escape'){ e.preventDefault(); e.stopImmediatePropagation(); closeBackupPassModal(); }
}, true);

 
let confirmAction = null;
function closeConfirm(){
  popHide(el.confirmModal);
  confirmAction = null;
}
function showConfirm(opts){
  opts = opts || {};
  el.confirmTitle.textContent = opts.title || '确认操作';
  el.confirmText.textContent = opts.text || '';
  el.confirmSub.textContent = opts.sub || '';
  el.confirmSub.hidden = !opts.sub;
  el.confirmOk.textContent = opts.okText || '确定';
  el.confirmOk.classList.toggle('danger', opts.danger !== false);
  el.confirmMark.classList.toggle('danger', opts.danger !== false);
  if (el.confirmX) el.confirmX.hidden = !!opts.hideX;
  popShow(el.confirmModal);
  confirmAction = typeof opts.onOk === 'function' ? opts.onOk : null;
  setTimeout(()=>{ try { el.confirmOk.focus(); } catch(e){} }, 40);
}
el.confirmOk.addEventListener('click', ()=>{
  const cb = confirmAction;
  closeConfirm();
  if (cb) cb();
});
el.confirmCancel.addEventListener('click', closeConfirm);
el.confirmX.addEventListener('click', closeConfirm);
el.confirmModal.addEventListener('mousedown', (e)=>{
  if (e.target === el.confirmModal) closeConfirm();
});

 
const closeAppModal = $('closeAppModal');
function hideCloseApp(){
  if (closeAppModal) popHide(closeAppModal);
}
function askCloseApp(){
  if (!closeAppModal) return;
  popShow(closeAppModal);
  setTimeout(()=>{ try { $('closeAppCancel').focus(); } catch(e){} }, 40);
}
if (closeAppModal){
  $('closeAppCancel').addEventListener('click', hideCloseApp);
  $('closeAppX').addEventListener('click', hideCloseApp);
  closeAppModal.addEventListener('mousedown', (e)=>{
    if (e.target === closeAppModal) hideCloseApp();
  });
  $('closeAppOk').addEventListener('click', ()=>{
    try { fetch('/win/force-close', { method: 'GET', cache: 'no-store' }); } catch(e){}
  });
}
window.__askClose = askCloseApp;



const sessions = [];
let active = null;
const TERM_FONT_KEY = 'sshlink.termFontSize';
let termFontSize = (()=>{
  const n = parseInt(localStorage.getItem(TERM_FONT_KEY) || '14', 10);
  return Math.max(11, Math.min(20, Number.isFinite(n) ? n : 14));
})();
function syncTermFontSizeUI(){
  if (el.termFontSize) el.termFontSize.value = termFontSize;
  if (el.termFontSizeVal) el.termFontSizeVal.textContent = termFontSize + ' px';
}
if (el.termFontSize){
  el.termFontSize.addEventListener('input', ()=>{
    applyTermFontSize(el.termFontSize.value, true);
    syncTermFontSizeUI();
  });
}
syncTermFontSizeUI();

function applyTermFontSize(n, persist){
  termFontSize = Math.max(11, Math.min(20, parseInt(n, 10) || 14));
  if (persist){
    try { localStorage.setItem(TERM_FONT_KEY, String(termFontSize)); } catch(e){}
  }
  sessions.forEach(s=>{
    const terms = [s, s.serialPane].filter(x=>x && x.term);
    terms.forEach(x=>{
      try {
        x.term.options.fontSize = termFontSize;
        if (x.fit && x.fit.fit) x.fit.fit();
        x.term.refresh(0, Math.max(0, x.term.rows - 1));
      } catch(e){}
    });
  });
}
let seqNum = 0;

 
let termFitRaf = 0;
let termRemoteHold = 0;



function termSizeOk(s){
  if (document.hidden) return false;
  if (window.innerWidth < 320 || window.innerHeight < 240) return false;
  const node = s && s.termEl;
  if (!node || !node.isConnected) return false;
  const r = node.getBoundingClientRect();
  return r.width >= 200 && r.height >= 120;
}
function safeFit(s){
  if (!s || !s.fit) return false;
  if (!termSizeOk(s)) return false;
  try { s.fit.fit(); return true; } catch(e){ return false; }
}
function fitActiveTerm(){
  if (termFitRaf) { cancelAnimationFrame(termFitRaf); termFitRaf = 0; }
  safeFit(active);
}


function scheduleTermFit(){
  if (termFitRaf) return;
  termFitRaf = requestAnimationFrame(()=>{
    termFitRaf = 0;
    fitActiveTerm();
  });
}
function beginPanelResize(){
  termRemoteHold++;
}
function endPanelResize(){
  const held = termRemoteHold > 0;
  

  fitActiveTerm();
  if (held) termRemoteHold--;
  if (!held) return;
  const s = active;
  if (s && s.kind !== 'serial' && s.mode === 'live' && s.ws && s.term && termSizeOk(s)){
    const cols = s.term.cols, rows = s.term.rows;
    if (cols >= 20 && rows >= 4) wsSend(s, {t:'resize', cols, rows});
  }
}

const SPARK_LEN = 64;



const TAB_HUES = [120,130,140,150,160,170,180,190,200,210,
                  220,230,240,250,260,270,280,290,300];
let tabHueBag = [];
function nextTabHue(){
  const used = sessions.map(s => s.tabHue).filter(v => typeof v === 'number');
  if (!tabHueBag.length){
    tabHueBag = TAB_HUES.slice();
    for (let i = tabHueBag.length - 1; i > 0; i--){
      const j = Math.floor(Math.random() * (i + 1));
      const t = tabHueBag[i]; tabHueBag[i] = tabHueBag[j]; tabHueBag[j] = t;
    }
  }
  const gapOf = h => used.length ? Math.min(...used.map(u => Math.abs(u - h))) : 999;
  const want = Math.max(12, 170 / Math.max(1, used.length));
  let best = -1, bestGap = -1;
  for (let i = tabHueBag.length - 1; i >= 0; i--){
    const h = tabHueBag[i];
    if (used.includes(h)){ tabHueBag.splice(i, 1); continue; }
    const gap = gapOf(h);
    if (gap >= want) return tabHueBag.splice(i, 1)[0];
    if (gap > bestGap){ bestGap = gap; best = i; }
  }
  if (best >= 0) return tabHueBag.splice(best, 1)[0];
  let fallback = 120;
  let fallbackGap = -1;
  for (let h = 120; h <= 300; h += 2){
    const gap = gapOf(h);
    if (gap > fallbackGap){ fallbackGap = gap; fallback = h; }
  }
  return fallback;
}

function isInnerSerial(s){
  return !!(s && s.kind === 'ssh' && s.serialView && s.serialPane);
}
let serialPaneSeq = 0;
function createSerialPane(owner, cfg){
  if (!owner) return null;
  if (owner.serialPane){
    Object.assign(owner.serialPane.serial, cfg || {});
    owner.serialPane.host = cfg.port;
    owner.serialPane.port = Number(cfg.baud || 1500000);
    return owner.serialPane;
  }
  const p = {
    id:'p' + (++serialPaneSeq),
    kind:'serial', pane:true, owner, no:0,
    host:cfg.port, port:Number(cfg.baud || 1500000), user:'',
    serial:Object.assign({}, cfg),
    mode:'idle', latency:-1,
    ws:null, wsReady:false, connGen:0,
    term:null, fit:null, termEl:null,
    cols:120, rows:32, rx:0, tx:0, connectedAt:0,
    sessionEnded:false, closed:false,
    cmdHistory:[], histPos:-1, cmdDraft:'',
    serialDec:null, serialDecEnc:'', logFile:'', logDir:cfg.logDir || ''
  };
  buildTerm(p);
  owner.serialPane = p;
  return p;
}
function closeSerialPane(owner){
  if (!owner || !owner.serialPane) return;
  const p = owner.serialPane;
  p.closed = true;
  p.serialManualStop = true;
  cancelSerialReconnect(p);
  if (termCopyFabTerm === p.term) hideTermCopyFab();
  if (p.ws){
    try { wsSend(p, {t:'disconnect'}); } catch(e){}
    try { p.ws.close(); } catch(e){}
  }
  try { p.term.dispose(); } catch(e){}
  try { p.termEl.remove(); } catch(e){}
  owner.serialPane = null;
  owner.serialView = false;
}
function toggleSerialView(owner, on){
  if (!owner || !owner.serialPane) return;
  owner.serialView = !!on;
  if (owner === active) activateSession(owner);
}
function newSession(opts){
  const idNo = ++seqNum;
  const kind = opts.kind || 'ssh';
  const s = {
    id:'s' + idNo,
    no:idNo,
    tabHue:nextTabHue(),
    tabTone:idNo % 2,
    kind,
    host:opts.host || '', port:opts.port || (kind === 'serial' ? 1500000 : 22), user:opts.user || 'root',
    pass:opts.pass || '', keyPath:opts.keyPath || '', proxy:!!opts.proxy,
    jump:normalizeJump(opts.jump) || null,
    serial:opts.serial ? Object.assign({}, opts.serial) : null,
    mode:'idle',
    latency:-1,
    ws:null, wsReady:false, pending:null,
    term:null, fit:null, termEl:null,
    cols:120, rows:32, rx:0, tx:0, connectedAt:0,
    presetIndex:-1, liveOnce:false,
    everLive:false,
    keepOnFail:false,
    sessionEnded:false, sessionEndedNotified:false,
    disconnectedNotified:false, retryingNotified:false,
    cwd:'/', treeLoaded:false, treeFootText:'SFTP · readdir', treeWrap:null, treeActive:'',
    cwdScan:'', cwdManual:false, lastPromptPath:'', shellCwd:'',
    treeOpen:new Set(), restoreTree:[],
    cmdHistory:[], histPos:-1, cmdDraft:'',
    sideScroll:0,
    spark:[], net:{rxSum:0,txSum:0,max:262144,last:0},
    transfers:[], lastStats:null, files:null, fileSel:new Set()
  };
  s.label = opts.label || (s.user + '@' + s.host);
  s.note = opts.note || '';
  s.treeWrap = document.createElement('div');
  buildTerm(s);
  sessions.push(s);
  renderTabs();
  return s;
}

function labelOf(s){
  return s.label || (s.user + '@' + (s.host || 'new'));
}

function buildTerm(s){
  const wrap = document.createElement('div');
  wrap.className = 'term-wrap';
  s.termEl = wrap;
  const theme = document.documentElement.dataset.theme === 'light'
    ? XTERM_LIGHT
    : (document.documentElement.dataset.theme === 'glass' ? XTERM_GLASS : XTERM_DARK);
  const t = new Terminal({
    fontFamily:'"Cascadia Mono","JetBrains Mono",Consolas,"Courier New",monospace',
    fontSize:termFontSize, lineHeight:1.24, letterSpacing:0,
    cursorBlink:termCursorBlink, cursorStyle:termCursorStyle, scrollback:6000,
    allowProposedApi:true, allowTransparency:true, convertEol:false, theme:theme
  });
  s.term = t;
  s.fit = new FitAddon.FitAddon();
  t.loadAddon(s.fit);
  t.open(wrap);
  

  try { t._core.viewport.scrollBarWidth = 9; } catch(e){}
   
  const capUp = document.createElement('button');
  capUp.type = 'button'; capUp.className = 'term-scroll-cap up';
  capUp.title = '回到顶部'; capUp.setAttribute('aria-label', '回到顶部');
  const capDown = document.createElement('button');
  capDown.type = 'button'; capDown.className = 'term-scroll-cap down';
  capDown.title = '跳到末尾'; capDown.setAttribute('aria-label', '跳到末尾');
  wrap.appendChild(capUp); wrap.appendChild(capDown);
  const syncScrollCaps = ()=>{
    const can = !!(t.buffer && t.buffer.active && t.buffer.active.length > t.rows);
    capUp.hidden = capDown.hidden = !can;
  };
  const jump = (e, fn)=>{
    e.preventDefault(); e.stopPropagation();
    try { fn(); } catch(err){}
  };
  capUp.addEventListener('pointerdown', (e)=>jump(e, ()=>t.scrollToTop()));
  capDown.addEventListener('pointerdown', (e)=>jump(e, ()=>t.scrollToBottom()));
  if (t.onWriteParsed) t.onWriteParsed(()=>syncScrollCaps());
  syncScrollCaps();
  t.onData(d => onTermData(s, d));
  wrap.addEventListener('pointerdown', (e)=>{
    if (e.button === 0 && !(e.target && e.target.closest && e.target.closest('.term-sel-handle, .term-copy-fab'))){
      t.__selDown = { id:e.pointerId, x:e.clientX, y:e.clientY, moved:false };
    }
    setTimeout(()=>{ try { t.focus(); } catch(e){} }, 0);
  });
  wrap.addEventListener('contextmenu', (e)=>{
     
    e.preventDefault();
    e.stopPropagation();
    try { t.focus(); } catch(err){}
    pasteClipboardToTerm(s);
  });
  t.onSelectionChange(()=>scheduleTermCopyFab(t, s.kind === 'serial' || isInnerSerial(s)));
  t.onScroll(()=>{
    syncScrollCaps();
    if (termCopyFabTerm === t) scheduleTermCopyFab(t, s.kind === 'serial' || isInnerSerial(s));
  });
  t.onResize(({cols, rows})=>{
    s.cols = cols; s.rows = rows;
    syncScrollCaps();
    if (cols < 20 || rows < 4) return;    
    

    if (termRemoteHold > 0) return;
    if (s.mode === 'live' && s.ws) wsSend(s, {t:'resize', cols, rows});
  });
}

function onTermData(s, d){
  if (s.mode !== 'live'){
    if (s.sessionEnded && s.kind !== 'serial' && s.kind !== 'adb') retryLostSession(s);
    return;
  }
  if (s.kind === 'adb'){
    if (!wsSend(s, {t:'in', d})) return;
    s.tx += d.length;
    if (s === active) updateCounters(s);
    if (s.adbView === 'shell') syncBroadcastText(s, d);
    return;
  }
  if (s.kind === 'serial'){
    const bytes = new TextEncoder().encode(d);
    wsSend(s, {t:'serial_input', b:bytesToB64(bytes)});
    s.tx += bytes.length;
    syncBroadcastBytes(s, bytes);
    const sq = serialUiCfg(s);
    if (sq.echo){
      const shown = d.replace(/\r/g, '\\r').replace(/\n/g, '\\n');
      try { s.term.write('\x1b[2m› ' + shown + '\x1b[0m\r\n', ()=>serialFollowBottom(s)); } catch(e){}
      s.serialLineStart = true;
      serialFollowBottom(s);
    }
    if (serialVisible(s)){ updateCounters(s); updateSerialBar(s); }
    return;
  }
  wsSend(s, {t:'input', b:strToB64(d)});
  s.tx += d.length; if (s === active) updateCounters(s);
  syncBroadcastText(s, d);
}

function adbShellWriteBanner(s, text, cls){
  try { s.term.write((cls || '\x1b[2m') + text + '\x1b[0m\r\n'); } catch(e){}
}
function openAdbSession(serial, model){
  serial = String(serial || '').trim();
  if (!serial) return;
  let s = sessions.find(x=>x && x.kind === 'adb' && x.adbView === 'workspace' && x.host === serial);
  if (s && !s.closed){
    if (model) s.adbModel = model;
    activateSession(s);
    return;
  }
  if (sessions.length >= 8){ toast('同时最多 8 个会话', 'err'); return; }
  s = newSession({ kind:'adb', host:serial, port:22, user:'adb' });
  s.label = 'ADB · ' + serial;
  s.adbSerial = serial;
  s.adbModel = model || '';
  s.adbView = 'workspace';
  s.mode = 'live';
  s.statusText = '设备在线';
  s.liveOnce = true;
  s.everLive = true;
  activateSession(s);
}
window.openAdbSession = openAdbSession;
function openAdbShellSession(serial, model){
  serial = String(serial || '').trim();
  if (!serial) return;
  let s = sessions.find(x=>x && x.kind === 'adb' && x.adbView !== 'workspace' && x.host === serial);
  if (s && !s.closed){
    if (model) s.adbModel = model;
    s.adbView = 'shell';
    activateSession(s);
    if (s.mode !== 'live' && s.mode !== 'connecting') connectAdbShell(s);
    return;
  }
  if (sessions.length >= 8){ toast('同时最多 8 个会话', 'err'); return; }
  s = newSession({ kind:'adb', host:serial, port:22, user:'adb' });
  s.label = 'ADB · ' + serial;
  s.adbSerial = serial;
  s.adbModel = model || '';
  s.adbView = 'shell';
  s.adbBannerShown = false;
  activateSession(s);
  connectAdbShell(s);
}
window.openAdbShellSession = openAdbShellSession;
function connectAdbShell(s){
  if (!s || s.closed) return;
  if (s.ws && (s.ws.readyState === 0 || s.ws.readyState === 1)) return;
  s.adbManual = false;
  const gen = (s.connGen || 0) + 1;
  s.connGen = gen;
  s.wsReady = false;
  if (!s.adbBannerShown){
    try { s.term.reset(); } catch(e){}
    s.adbBannerShown = true;
  }
  adbShellWriteBanner(s, trUi('› 正在连接 ADB Shell ·') + ' ' + s.host, '\x1b[36m');
  setMode(s, 'connecting', '正在连接 ADB Shell');
  const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
  const ws = new WebSocket(proto + '//' + location.host + '/adb/shell/ws?serial=' + encodeURIComponent(s.host));
  s.ws = ws;
  ws.onopen = ()=>{
    if (s.closed || s.connGen !== gen || s.ws !== ws) return;
    s.wsReady = true;
    s.connectedAt = Date.now();
    s.lastRxAt = Date.now();
    s.liveOnce = true;
    s.everLive = true;
    s.sessionEnded = false;
    s.sessionEndedNotified = false;
    setMode(s, 'live', '已连接');
    if (s === active){
      updateCounters(s);
      try { s.term.focus(); } catch(e){}
      requestSessionIme('en');
    }
  };
  ws.onmessage = (ev)=>{
    if (s.closed || s.connGen !== gen || s.ws !== ws) return;
    s.lastRxAt = Date.now();
    let m; try { m = JSON.parse(ev.data); } catch(e){ return; }
    if (m.t === 'out'){
      const d = String(m.d || '');
      if (!d) return;
      const follow = termIsAtBottom(s.term) || !document.hasFocus() || document.hidden;
      try { s.term.write(d, ()=>{ if (follow) termFollowLatest(s, true); }); } catch(e){}
      if (follow) termFollowLatest(s, true);
      s.rx += d.length;
      checkTriggers(s, d);
      if (s === active) updateCounters(s);
    } else if (m.t === 'exit'){
      adbShellWriteBanner(s, trUi('[ADB Shell 已退出]'), '\x1b[2m');
    }
  };
  ws.onerror = ()=>{};
  ws.onclose = ()=>{
    if (s.closed || s.connGen !== gen || s.ws !== ws) return;
    s.ws = null;
    s.wsReady = false;
    if (s.adbManual){
      setMode(s, 'idle', '已断开');
      return;
    }
    if (s.mode === 'live' || s.mode === 'connecting'){
      setMode(s, 'error', 'ADB Shell 连接已断开');
      adbShellWriteBanner(s, trUi('ADB Shell 连接已断开，点击右上角「连接」重新连接。'), '\x1b[33m');
    }
  };
}
function disconnectAdbShell(s){
  if (!s || s.closed) return;
  s.adbManual = true;
  try { if (s.ws) wsSend(s, {t:'close'}); } catch(e){}
  try { if (s.ws) s.ws.close(); } catch(e){}
  s.ws = null;
  s.wsReady = false;
  setMode(s, 'idle', '已断开');
  adbShellWriteBanner(s, trUi('[已断开 ADB Shell]'), '\x1b[2m');
}

 
function stripTerminalAnsi(text){
  return String(text || '')
    .replace(/\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)/g, '')
    .replace(/\x1b\[[0-?]*[ -\/]*[@-~]/g, '')
    .replace(/\x1b[@-_]/g, '')
    .replace(/\r\n?/g, '\n');
}
function shellHome(s){
  const u = String(s && s.user ? s.user : '').trim();
  return u === 'root' ? '/root' : (u ? '/home/' + u : '/root');
}
function normalizeRemotePath(path){
  const out = [];
  String(path || '').split('/').forEach(seg=>{
    if (!seg || seg === '.') return;
    if (seg === '..') out.pop();
    else out.push(seg);
  });
  return '/' + out.join('/');
}
function resolveRemotePath(s, raw, base){
  let p = String(raw || '').replace(/\\/g, '/').trim();
  if (!p) return '';
  if (p === '~') p = shellHome(s);
  else if (p.indexOf('~/') === 0) p = shellHome(s) + p.slice(1);
  else if (p.charAt(0) === '~'){
    const m = /^~([^\/]+)(\/.*)?$/.exec(p);
    if (!m) return '';
    p = (m[1] === 'root' ? '/root' : '/home/' + m[1]) + (m[2] || '');
  }
  if (p.charAt(0) !== '/'){
    if (p === '.') return normalizeRemotePath(base || '/');
    if (p === '..') return normalizeRemotePath((base || '/') + '/..');
    if (p.indexOf('/') < 0 && base && base !== '/'){
      const b = base.replace(/\/+$/, '').split('/').pop();
      if (p !== b) return '';
    }
    p = (base || '/') + '/' + p;
  }
  return normalizeRemotePath(p);
}
function promptPathFromLine(line){
  line = String(line || '').replace(/\u00a0/g, ' ').replace(/[ \t]+$/, '');
  if (!/[#$%]\s*$/.test(line)) return '';
  let body = line.replace(/[#$%]\s*$/, '').trim();
  if (body.charAt(body.length - 1) === ']') body = body.slice(0, -1).trim();
  body = body.replace(/^[\[\(]+/, '').trim();

   
  const paths = body.match(/(?:^|[\s:])(~(?:\/[^\s]*)?|\/[^\s]*)/g);
  if (paths && paths.length){
    let p = paths[paths.length - 1].replace(/^[\s:]+/, '').trim();
    p = p.replace(/[\]\)]+$/, '');
    if (p) return p;
  }

   
  const at = body.lastIndexOf('@');
  if (at < 0) return '';
  let tail = body.slice(at + 1);
  tail = tail.replace(/^[^\s]+/, '').trim();    
  if (!tail) return '';
  const parts = tail.split(/\s+/).filter(Boolean);
  while (parts.length && (/^\d{1,2}:\d{2}$/.test(parts[0]) || /^(AM|PM)$/i.test(parts[0]))) parts.shift();
  if (parts.length === 1 && !/^(AM|PM)$/i.test(parts[0]) && !/^\d{1,2}:\d{2}$/.test(parts[0])) return parts[0];
  return '';
}
function trackSessionCwd(s, text){
  if (!s || s.kind === 'serial' || s.kind === 'adb') return;
  s.cwdScan = (s.cwdScan + String(text || '')).slice(-4096);
  const clean = stripTerminalAnsi(s.cwdScan);
  const lines = clean.split('\n');
  let line = '';
  for (let i = lines.length - 1; i >= 0; i--){
    if (lines[i].trim()){ line = lines[i].replace(/[ \t]+$/, ''); break; }
  }
  if (!line) return;
  const raw = promptPathFromLine(line);
  if (!raw) return;
  const path = resolveRemotePath(s, raw, s.cwd);
  if (!path) return;
   
  if (s.cwdManual && path === s.lastPromptPath) return;
  s.lastPromptPath = path;
  if (path === s.shellCwd){ s.cwdManual = false; return; }
  s.shellCwd = path;
  s.cwdManual = false;
   
  if (!followTree){
    if (s.mode === 'live') revealTreePath(s, path);
    return;
  }
  if (path === s.cwd){ revealTreePath(s, path); return; }
  lsPath(s, path, {reveal:true});
}

function containerOf(s){
  return s === active ? el.treeRoot : s.treeWrap;
}

function dotCls(s){
  if (s.mode === 'live') return 'live';
  if (s.mode === 'connecting') return 'connecting';
  if (s.mode === 'error') return 'err';
  return '';
}

function sessionNeedsEdit(s){
  if (!s) return false;
  if (s.kind === 'serial' || s.kind === 'adb') return false;
  if (s.mode === 'error') return true;
  return !!s.liveOnce && s.mode !== 'live' &&
    (s.reconPending || s.reconTimer || (s.reconCount || 0) > 0 || s.sessionEnded);
}
function renderTabs(){
  const keepScroll = el.sessionTabs.scrollLeft;
  el.sessionTabs.innerHTML = '';
  sessions.forEach(s=>{
    const t = document.createElement('div');
    const serial = s.kind === 'serial';
    const isAdb = s.kind === 'adb';
    const isAdbWorkspace = isAdb && s.adbView === 'workspace';
    const hasSerial = serial || !!s.serialPane;
    t.className = 'tab' + (s === active ? ' active' : '') + (serial ? ' serial' : '') + (isAdb ? ' adb' : '');
    t.dataset.sid = s.id;
    if (typeof s.tabHue === 'number') t.style.setProperty('--tab-hue', s.tabHue);
    const tone = s.tabTone ? 1 : 0;
    const sat = 72 + tone * 2;
    const light = 37 + tone * 2;
    t.style.setProperty('--tab-sat', sat + '%');
    t.style.setProperty('--tab-l', light + '%');
    t.draggable = false;
    const note = (s.note || '').trim();
    t.title = isAdb
      ? (isAdbWorkspace ? 'ADB 设备 · ' : 'ADB Shell · ') + s.host + (s.adbModel ? ' · ' + s.adbModel : '') + (note ? ' · ' + note : '')
      : (serial
        ? (note ? note + ' · ' : '') + s.host + ' · ' + serialCfgText(s)
        : (note ? note + ' · ' : '') + s.host + ':' + s.port + (s.mode === 'live' ? ' · 双击复制会话' : ''));
    t.innerHTML = isAdb
      ? `<span class="tab-no ${dotCls(s)}">${s.no || ''}</span>` +
        `<span class="tab-name">${esc(s.adbModel || s.host || translateCore(isAdbWorkspace ? 'ADB 设备' : 'ADB Shell'))}</span>` +
        `<span class="x" title="关闭会话">✕</span>`
      : (serial
        ? `<span class="tab-no ${dotCls(s)}">${s.no || ''}</span>` +
          `<span class="tab-name">${esc(s.host || 'COM')}</span>` +
          `<span class="x" title="关闭会话">✕</span>`
        : `<span class="tab-no ${dotCls(s)}">${s.no || ''}</span>` +
          `<span class="tab-name">${esc(note || s.host || '新会话')}</span>` +
          (hasSerial ? `<span class="tab-serial" title="此会话内已启用串口">串</span>` : '') +
          `<span class="x" title="关闭会话">✕</span>`);
    t.addEventListener('click', (e)=>{
      if (tabDragMoved){ tabDragMoved = false; return; }
      if (e.target.classList.contains('x')){ closeSession(s); return; }
       
      if (sessionNeedsEdit(s)){ if (s !== active) activateSession(s); openSessionEditorFor(s); return; }
      if (s !== active) activateSession(s);
    });
     
    t.addEventListener('dblclick', (e)=>{
      if (e.target.classList.contains('x')) return;
      if (s.mode !== 'live' || s.kind === 'serial' || s.kind === 'adb') return;
      e.preventDefault();
      e.stopPropagation();
      duplicateSession(s);
    });
     
    t.addEventListener('mousedown', (e)=>{
      if (e.button === 1) e.preventDefault();
    });
    t.addEventListener('auxclick', (e)=>{
      if (e.button === 1){
        e.preventDefault();
        e.stopPropagation();
        closeSession(s);
      }
    });
    t.addEventListener('pointerdown', (e)=>{
      if (e.button !== 0 || e.target.closest('.x')) return;
      tabPointer = { session:s, tab:t, startX:e.clientX, startY:e.clientY, pointerId:e.pointerId, dragging:false };
      tabDragMoved = false;
    });
     
    t.addEventListener('dragstart', (e)=> e.preventDefault());
    el.sessionTabs.appendChild(t);
  });
  el.sessionTabs.scrollLeft = keepScroll;
  requestAnimationFrame(ensureActiveTabVisible);
  const bar = document.querySelector('.tabs-bar');
  if (bar) bar.classList.toggle('hide', sessions.length === 0);
}

let tabPointer = null;
let tabGhost = null;
let tabHoverTimer = 0;
let tabDragSession = null;
let tabDropSession = null;
let tabDropBefore = false;
let tabDragMoved = false;

function clearTabDropMarks(){
  el.sessionTabs.querySelectorAll('.tab').forEach(t=>t.classList.remove('drop-before','drop-after'));
}

function makeTabDragGhost(tab){
  const r = tab.getBoundingClientRect();
  const g = tab.cloneNode(true);
  g.classList.remove('active','dragging','drop-before','drop-after');
  g.classList.add('tab-drag-ghost');
  g.removeAttribute('data-sid');
  g.removeAttribute('title');
  g.setAttribute('aria-hidden','true');
  g.style.width = r.width + 'px';
  g.style.height = r.height + 'px';
  g.style.left = r.left + 'px';
  g.style.top = r.top + 'px';
  document.body.appendChild(g);
  return g;
}

function ensureActiveTabVisible(){
  const t = el.sessionTabs.querySelector('.tab.active');
  if (!t) return;
  const tr = t.getBoundingClientRect();
  const cr = el.sessionTabs.getBoundingClientRect();
  if (tr.left < cr.left) el.sessionTabs.scrollLeft -= (cr.left - tr.left) + 4;
  else if (tr.right > cr.right) el.sessionTabs.scrollLeft += (tr.right - cr.right) + 4;
}

function updateTabDropAt(x, y){
  const boxRect = el.sessionTabs.getBoundingClientRect();
  

  const ghostRect = tabGhost ? tabGhost.getBoundingClientRect() : null;
  let best = null, bestRatio = 0;
  if (ghostRect && tabDragSession){
    const ghostArea = Math.max(1, ghostRect.width * ghostRect.height);
    el.sessionTabs.querySelectorAll('.tab').forEach(t=>{
      if (tabPointer && t === tabPointer.tab) return;
      const r = t.getBoundingClientRect();
      const ox = Math.max(0, Math.min(ghostRect.right, r.right) - Math.max(ghostRect.left, r.left));
      const oy = Math.max(0, Math.min(ghostRect.bottom, r.bottom) - Math.max(ghostRect.top, r.top));
      const ratio = (ox * oy) / Math.max(1, Math.min(ghostArea, r.width * r.height));
      if (ratio >= 0.5 && ratio > bestRatio){
        bestRatio = ratio;
        best = t;
      }
    });
  }
  if (!best){
    clearTabDropMarks();
    tabDropSession = null;
  } else {
    const from = sessions.indexOf(tabDragSession);
    const to = sessions.findIndex(s=>s.id === best.dataset.sid);
    tabDropSession = to >= 0 ? sessions[to] : null;
    tabDropBefore = to >= 0 && to < from;
    clearTabDropMarks();
    best.classList.add(tabDropBefore ? 'drop-before' : 'drop-after');
  }
  if (x < boxRect.left + 24) el.sessionTabs.scrollLeft -= 16;
  else if (x > boxRect.right - 24) el.sessionTabs.scrollLeft += 16;
}

function applyTabDrop(){
  if (!tabDragSession || !tabDropSession) return;
  const from = sessions.indexOf(tabDragSession);
  let to = sessions.indexOf(tabDropSession);
  if (from < 0 || to < 0 || from === to) return;
  sessions.splice(from, 1);
  if (from < to) to--;
  if (!tabDropBefore) to++;
  sessions.splice(Math.max(0, Math.min(sessions.length, to)), 0, tabDragSession);
  clearTabDropMarks();
  tabDropSession = null;
  renderTabs();
}

function endTabPointer(e, cancelled){
  if (!tabPointer || (e.pointerId !== tabPointer.pointerId && e.type !== 'pointercancel')) return;
  const wasDragging = tabPointer.dragging;
  const tab = tabPointer.tab;
  try { if (tab.hasPointerCapture(tabPointer.pointerId)) tab.releasePointerCapture(tabPointer.pointerId); } catch(_){}
  if (tabGhost){
    const g = tabGhost;
    tabGhost = null;
    g.style.transition = 'opacity .12s ease';
    g.style.opacity = '0';
    setTimeout(()=>g.remove(), 130);
  }
  tab.classList.remove('dragging');
  document.body.classList.remove('tab-dragging');
  tabPointer = null;
  if (wasDragging && !cancelled) applyTabDrop();
  else clearTabDropMarks();
  tabDragSession = null;
  tabDropSession = null;
  if (wasDragging) setTimeout(()=>{ tabDragMoved = false; }, 80);
}

function cancelTabPointer(){
  if (!tabPointer) return;
  const tab = tabPointer.tab;
  try { if (tab.hasPointerCapture(tabPointer.pointerId)) tab.releasePointerCapture(tabPointer.pointerId); } catch(_){}
  if (tabGhost){ tabGhost.remove(); tabGhost = null; }
  tab.classList.remove('dragging');
  document.body.classList.remove('tab-dragging');
  clearTabDropMarks();
  tabPointer = null;
  tabDragSession = null;
  tabDropSession = null;
  tabDragMoved = false;
}

document.addEventListener('pointermove', (e)=>{
  if (!tabPointer || e.pointerId !== tabPointer.pointerId) return;
  const dx = e.clientX - tabPointer.startX;
  const dy = e.clientY - tabPointer.startY;
  if (!tabPointer.dragging){
    if (Math.hypot(dx, dy) < 4) return;
    tabPointer.dragging = true;
    tabDragSession = tabPointer.session;
    tabDropSession = null;
    tabDropBefore = false;
    tabDragMoved = true;
    tabPointer.tab.classList.add('dragging');
    document.body.classList.add('tab-dragging');
    try { tabPointer.tab.setPointerCapture(e.pointerId); } catch(_){}
    tabGhost = makeTabDragGhost(tabPointer.tab);
  }
  e.preventDefault();
  if (tabGhost)
    tabGhost.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(1.02)`;
  updateTabDropAt(e.clientX, e.clientY);
}, { passive:false });

document.addEventListener('pointerup', (e)=> endTabPointer(e, false));
document.addEventListener('pointercancel', (e)=> endTabPointer(e, true));
window.addEventListener('blur', cancelTabPointer);

el.sessionTabs.addEventListener('wheel', (e)=>{
  if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
  if (el.sessionTabs.scrollWidth <= el.sessionTabs.clientWidth) return;
  e.preventDefault();
  const step = e.deltaMode === 1 ? e.deltaY * 18 : e.deltaY * 1.4;
  el.sessionTabs.scrollLeft += step;
}, { passive: false });

 
function focusActiveTermByHover(){
  if (!active) return;
  const s = isInnerSerial(active) ? active.serialPane : active;
  if (!s || !s.term || typeof s.term.focus !== 'function') return;
  try { s.term.focus(); } catch(e){}
}
if (el.termHost) el.termHost.addEventListener('mouseenter', focusActiveTermByHover);
if (el.serialPaneTerm) el.serialPaneTerm.addEventListener('mouseenter', focusActiveTermByHover);

let kernelWidthSyncBound = false;
function syncKernelInputWidth(){
  const bar = document.getElementById('adbConnbar');
  if (!bar || bar.classList.contains('hide')) return;
  const input = document.getElementById('adbConnKernel');
  const model = document.getElementById('adbConnModel');
  if (!input || !model) return;
  const w = model.getBoundingClientRect().width;
  if (w > 0) input.style.width = Math.max(72, Math.round(w)) + 'px';
}
function bindKernelWidthSync(){
  if (kernelWidthSyncBound) return;
  kernelWidthSyncBound = true;
  window.addEventListener('resize', syncKernelInputWidth);
  const model = document.getElementById('adbConnModel');
  if (model && typeof ResizeObserver === 'function' && !model.__kwObs){
    model.__kwObs = new ResizeObserver(syncKernelInputWidth);
    model.__kwObs.observe(model);
  }
}
function syncAdbConnbar(s){
  window.__adbConnbarSync = ()=>{ if (active && active.kind === 'adb') syncAdbConnbar(active); };
  const bar = document.getElementById('adbConnbar');
  if (!bar) return;
  const isAdb = s && s.kind === 'adb';
  if (!isAdb){ bar.classList.add('hide'); closeAdbConnHostMenu(); return; }
  bar.classList.remove('hide');
  const serial = s.host || '';
  const serialEl = document.getElementById('adbConnSerial');
  const portEl = document.getElementById('adbConnPort');
  const modelEl = document.getElementById('adbConnModel');
  const androidEl = document.getElementById('adbConnAndroid');
  const kernelEl = document.getElementById('adbConnKernel');
  const typeEl = document.getElementById('adbConnType');
  let host = serial || '—';
  let port = '—';
  if (serial){
    const m6 = serial.match(/^\[([0-9a-fA-F:]+)\](?::(\d+))?$/);
    const m4 = serial.match(/^(\d{1,3}(?:\.\d{1,3}){3})(?::(\d+))?$/);
    if (m6){ host = m6[1]; if (m6[2]) port = m6[2]; }
    else if (m4){ host = m4[1]; if (m4[2]) port = m4[2]; }
    else if (serial.indexOf(':') > 0){
      const i = serial.lastIndexOf(':');
      host = serial.slice(0, i);
      const tail = serial.slice(i + 1);
      if (/^\d+$/.test(tail)) port = tail;
      else host = serial;
    } else {
      host = serial;
    }
  }
  if (serialEl){ serialEl.value = host; serialEl.title = serial || ''; }
  if (portEl){ portEl.value = port; portEl.title = port === '—' ? 'USB 连接无端口' : ('端口 ' + port); }
  if (modelEl){ modelEl.value = s.adbModel || '—'; modelEl.title = s.adbModel || ''; }
  const info = window.__adbUiInfo;
  const infoOk = info && info.serial === serial;
  if (androidEl){
    const av = (infoOk && info.android) ? info.android : '—';
    androidEl.value = av; androidEl.title = av;
  }
  if (kernelEl){
    const kv = (infoOk && info.kernel) ? info.kernel : '—';
    kernelEl.value = kv; kernelEl.title = kv;
    bindKernelWidthSync();
    syncKernelInputWidth();
  }
  if (typeEl){
    const wireless = /:\d+$/.test(serial);
    const rawType = s.adbView === 'workspace' ? (wireless ? 'ADB · 无线' : 'ADB · USB') : 'ADB Shell';
    typeEl.value = translateCore(rawType);
  }
  const live = s.mode === 'live';
  const dot = document.getElementById('adbConnDot');
  if (dot) dot.classList.toggle('off', !live);
  const state = document.getElementById('adbConnState');
  if (state) state.textContent = live ? '已连接' : (s.mode === 'connecting' ? '连接中' : (s.adbOffline ? '设备离线' : '未连接'));
  const btn = document.getElementById('adbConnToggle');
  if (btn){
    btn.dataset.state = live ? 'live' : (s.mode === 'connecting' ? 'connecting' : 'idle');
    const lab = btn.querySelector('.btn-label');
    if (lab) lab.textContent = live ? '断开' : (s.mode === 'connecting' ? '连接中' : '连接');
    const isWorkspace = s.adbView === 'workspace';
    btn.title = live
      ? (isWorkspace ? '断开当前 ADB 设备' : '断开当前 ADB Shell')
      : (s.mode === 'connecting'
        ? (isWorkspace ? '正在连接当前 ADB 设备' : '正在连接当前 ADB Shell')
        : (isWorkspace ? '重新连接当前 ADB 设备' : '重新连接当前 ADB Shell'));
  }
  if (typeof localizeSubtree === 'function'){ try { localizeSubtree(bar); } catch(e){} }
}
function setAdbSessionOnline(serial, online, msg){
  const key = String(serial || '').trim();
  if (!key) return;
  sessions.forEach(s=>{
    if (!s || s.closed || s.kind !== 'adb' || s.host !== key) return;
    if (s.adbView === 'workspace'){
      if (s.adbReconnecting) return;
      const next = online ? 'live' : 'error';
      const wasOffline = !!s.adbOffline || s.mode === 'error';
      const changed = s.mode !== next || !!s.adbOffline !== !online;
      s.adbOffline = !online;
      s.mode = next;
      s.statusText = online ? '设备在线' : (msg || '设备离线');
      if (s === active) syncAdbConnbar(s);
      if (changed) renderTabs();
      if (online && wasOffline && typeof window.__adbWorkspaceRefresh === 'function'){
        setTimeout(()=>{ try { window.__adbWorkspaceRefresh(key); } catch(e){} }, 0);
      }
      return;
    }
    if (!online){
      if (s.mode === 'live' && !s.adbOffline){
        s.adbOffline = true;
        s.adbManual = false;
        try { if (s.ws) s.ws.close(); } catch(e){}
        setMode(s, 'error', msg || 'ADB 设备已离线');
        adbShellWriteBanner(s, trUi('ADB 设备已离线，点击右上角「连接」重新连接。'), '\x1b[33m');
      }
    } else if (s.adbOffline){
      s.adbOffline = false;
    }
  });
}
window.setAdbSessionOnline = setAdbSessionOnline;
let adbSessionPollBusy = false;
let adbSessionPollPending = false;
async function refreshAdbSessionStates(){
  if (document.hidden) return;
  if (adbSessionPollBusy){ adbSessionPollPending = true; return; }
  const list = sessions.filter(s=>s && !s.closed && s.kind === 'adb');
  if (!list.length) return;
  adbSessionPollBusy = true;
  const targets = [];
  const seen = new Set();
  list.forEach(s=>{
    if (s.closed || !s.host || seen.has(s.host)) return;
    seen.add(s.host);
    targets.push({ host:s.host, epoch:s.adbStateEpoch || 0 });
  });
  try {
    const r = await fetch('/adb/devices', {cache:'no-store'}).then(x=>x.json());
    if (!r || !Array.isArray(r.devices)) return;
    const map = new Map();
    r.devices.forEach(d=>{
      if (d && d.serial) map.set(String(d.serial), String(d.state || ''));
    });
    targets.forEach(t=>{
      const cur = sessions.find(s=>s && !s.closed && s.kind === 'adb' && s.host === t.host);
      if (!cur || (cur.adbStateEpoch || 0) !== t.epoch) return;
      const st = map.get(String(t.host));
      const online = st === 'device';
      const msg = st === 'unauthorized' ? '设备未授权' : '设备离线';
      setAdbSessionOnline(t.host, online, online ? '' : msg);
    });
  } catch(e){}
  finally {
    adbSessionPollBusy = false;
    if (adbSessionPollPending){
      adbSessionPollPending = false;
      refreshAdbSessionStates();
    }
  }
}
window.refreshAdbSessionStates = refreshAdbSessionStates;
setInterval(refreshAdbSessionStates, 4000);
async function reconnectAdbWorkspace(s){
  if (!s || s.closed || s.adbReconnecting) return;
  s.adbReconnecting = true;
  s.adbStateEpoch = (s.adbStateEpoch || 0) + 1;
  s.mode = 'connecting';
  s.statusText = '正在重新连接';
  if (s === active) syncAdbConnbar(s);
  renderTabs();
  let online = false;
  try {
    const devR = await fetch('/adb/devices', {cache:'no-store'}).then(r=>r.json()).catch(()=>null);
    if (devR && Array.isArray(devR.devices)){
      online = devR.devices.some(d=>d && d.serial === s.host && d.state === 'device');
    }
    if (!online && String(s.host).includes(':')){
      const r = await fetch('/adb/api', {
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify({ action:'connect', addr:s.host })
      }).then(r=>r.json()).catch(()=>null);
      if (r && r.ok){
        try { if (typeof window.__adbRefresh === 'function') await window.__adbRefresh(); } catch(e){}
        online = true;
      }
    }
  } catch(e){}
  s.adbReconnecting = false;
  if (s.closed) return;
  if (online){
    s.adbOffline = false;
    s.mode = 'live';
    s.statusText = '设备在线';
    if (s === active) syncAdbConnbar(s);
    renderTabs();
    if (typeof window.__adbWorkspaceRefresh === 'function') window.__adbWorkspaceRefresh(s.host);
    toast('已重新连接 ' + s.host, 'ok');
  } else {
    s.adbOffline = true;
    s.mode = 'error';
    s.statusText = '设备离线';
    if (s === active) syncAdbConnbar(s);
    renderTabs();
    toast('设备离线，无法连接 ' + s.host, 'err');
  }
}
(function bindAdbConnbar(){
  const ssh = document.getElementById('adbConnSsh');
  const ser = document.getElementById('adbConnSerialBtn');
  const tg = document.getElementById('adbConnToggle');
  if (ssh) ssh.addEventListener('click', ()=>{
    const s = sessions.find((x)=>x && !x.closed && x.kind === 'ssh');
    if (s) activateSession(s);
    else openSessionModal(-1, true);
  });
  if (ser) ser.addEventListener('click', ()=>{
    const s = sessions.find((x)=>x && !x.closed && x.kind === 'serial');
    if (s){ activateSession(s); return; }
    const q = (typeof serialLoadLast === 'function') ? serialLoadLast() : null;
    if (q && q.port) openSerialTab(q, '');
    else openSerialDialog(null);
  });
  if (tg) tg.addEventListener('click', ()=>{
    if (!active || active.kind !== 'adb') return;
    const cur = active;
    if (cur.adbView === 'workspace'){
      if (cur.mode === 'connecting') return;
      if (cur.mode !== 'live'){ reconnectAdbWorkspace(cur); return; }
      showConfirm({
        title: '断开 ADB 会话',
        text: '确定断开 ' + (cur.host || '当前设备') + ' 并关闭当前 ADB 设备会话？',
        okText: '断开',
        danger: true,
        onOk: ()=>{ closeSession(cur); }
      });
    } else if (typeof connectAdbShell === 'function') {
      if (cur.mode === 'live' || cur.mode === 'connecting') closeSession(cur);
      else connectAdbShell(cur);
    }
  });
})();
(function bindAdbPower(){
  const btn = document.getElementById('adbPowerBtn');
  const modal = document.getElementById('adbPowerModal');
  const grid = document.getElementById('adbPowerGrid');
  const x = document.getElementById('adbPowerX');
  if (!btn || !modal) return;
  const labels = { reboot:'重启', poweroff:'关机', softpoweroff:'软关机', recovery:'Recovery', fastboot:'Fastboot', bootloader:'Bootloader' };
  const close = ()=>{ modal.hidden = true; };
  const open = ()=>{ modal.hidden = false; };
  btn.addEventListener('click', (e)=>{ e.stopPropagation(); open(); });
  if (x) x.addEventListener('click', close);
  const pclose = document.getElementById('adbPowerClose');
  if (pclose) pclose.addEventListener('click', close);
  modal.addEventListener('mousedown', (e)=>{ if (e.target === modal) close(); });
  document.addEventListener('keydown', (e)=>{ if (e.key === 'Escape' && !modal.hidden) close(); }, true);
  if (grid) grid.addEventListener('pointerdown', (e)=>{
    const it = e.target.closest('[data-power]');
    if (!it || !active || active.kind !== 'adb') return;
    it.classList.remove('is-tap');
    void it.offsetWidth;
    it.classList.add('is-tap');
  });
  if (grid) grid.addEventListener('animationend', (e)=>{
    if (e.target && e.target.classList) e.target.classList.remove('is-tap');
  });
  if (grid) grid.addEventListener('click', (e)=>{
    const it = e.target.closest('[data-power]');
    if (!it || !active || active.kind !== 'adb') return;
    const mode = it.dataset.power;
    const serial = active.host || '';
    close();
    const poweroff = mode === 'poweroff';
    const soft = mode === 'softpoweroff';
    showConfirm({
      title: (poweroff || soft) ? '关机' : '重启设备',
      text: '确定执行「' + (labels[mode] || mode) + '」？' + (soft ? '设备将通过系统电源服务正常关机。' : ('设备会立即断开 ADB 连接并' + (poweroff ? '关机。' : '重启。'))),
      okText: (poweroff || soft) ? '确定关机' : '确定重启',
      danger: true,
      onOk: async ()=>{
        try {
          const r = await fetch('/adb/api', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action:'reboot', serial, mode })
          }).then((x)=>x.json());
          if (r && r.ok) toast((r.msg || '指令已发送'), 'ok');
          else toast((r && (r.error || r.msg)) || '执行失败', 'err');
        } catch(err){ toast('执行失败', 'err'); }
      }
    });
  });
})();
(function bindAdbConnHostMenu(){
  const p = adbConnHostParts();
  if (!p.menu) return;
  if (p.btn) p.btn.addEventListener('click', (e)=>{
    e.stopPropagation();
    toggleAdbConnHostMenu();
  });
  if (p.input) p.input.addEventListener('click', (e)=>{
    e.stopPropagation();
    toggleAdbConnHostMenu();
  });
  document.addEventListener('click', (e)=>{
    const cur = adbConnHostParts();
    if (!cur.menu || cur.menu.hidden) return;
    if (cur.box && cur.box.contains(e.target)) return;
    closeAdbConnHostMenu();
  }, true);
  document.addEventListener('keydown', (e)=>{
    if (e.key === 'Escape') closeAdbConnHostMenu();
  });
  p.menu.addEventListener('keydown', (e)=>{
    if (e.key !== 'Enter' && e.key !== ' ') return;
    if (e.target.closest('button')) return;
    const row = e.target.closest('.hist-row');
    if (!row) return;
    e.preventDefault();
    row.click();
  });
  p.menu.addEventListener('click', (e)=>{
    e.stopPropagation();
    if (e.target.closest('[data-host-manage]')){
      closeAdbConnHostMenu();
      openManageSessions();
      return;
    }
    if (e.target.closest('[data-host-refresh]')){
      refreshHostMenu(p.menu, renderAdbConnHostMenu);
      return;
    }
    if (handleAdbHostMenuClick(e, closeAdbConnHostMenu)) return;
    const edit = e.target.closest('.hist-edit');
    if (edit){
      e.stopPropagation();
      closeAdbConnHostMenu();
      if (edit.dataset.hostSerialEdit){
        const profile = loadSerialProfiles().find(x=>x.id === edit.dataset.hostSerialEdit);
        if (profile) editSerialProfile(profile);
        return;
      }
      const i = +edit.dataset.hostEdit;
      if (Number.isFinite(i)) openSessionModal(i);
      return;
    }
    const row = e.target.closest('.hist-row');
    if (!row) return;
    closeAdbConnHostMenu();
    if (row.dataset.hostAutoPort){
      openSerialDiscovered(row.dataset.hostAutoPort);
      return;
    }
    if (row.dataset.hostSid){
      const profile = loadSerialProfiles().find(x=>x.id === row.dataset.hostSid);
      if (profile) openSerialProfile(profile);
      return;
    }
    const i = +(row.dataset.hostI ?? -1);
    if (i < 0) return;
    const preset = presetList[i];
    if (!preset) return;
    const openSess = sessions.find(s=>s && s.kind === 'ssh' && !s.closed && s.presetIndex === i);
    if (openSess) activateSession(openSess);
    else connectSavedSession(preset, i);
  });
  document.addEventListener('pointerdown', (e)=>{
    if (p.box && !p.box.contains(e.target)) closeAdbConnHostMenu();
  });
  document.addEventListener('keydown', (e)=>{
    if (e.key === 'Escape') closeAdbConnHostMenu();
  }, true);
  window.addEventListener('scroll', (e)=>{
    if (!p.box || p.box.hidden) return;
    const t = e.target;
    if (t && t.nodeType === 1 && (t === p.box || p.box.contains(t))) return;
    closeAdbConnHostMenu();
  }, true);
})();
window.addEventListener('message', (ev)=>{
  if (ev.origin !== location.origin) return;
  const m = ev.data || {};
  if (m.type === 'adb-frame-pointerdown'){
    closeAdbConnHostMenu();
    hidePresetMenu();
    closeSerialHostMenu();
    if (el.sessionHistoryMenu) popHide(el.sessionHistoryMenu);
    if (el.btnSessionHistory) el.btnSessionHistory.classList.remove('open');
  } else if (m.type === 'adb-online' && m.serial){
    refreshAdbSessionStates();
  }
});
function adbFramePost(msg){
  if (typeof window.__adbFramePost === 'function'){ try { window.__adbFramePost(msg); return; } catch(e){} }
  const f = document.querySelector('.adb-work-frame.active') || document.getElementById('adbWorkFrame');
  if (f && f.contentWindow){ try { f.contentWindow.postMessage(msg, location.origin); } catch(e){} }
}
document.addEventListener('pointerdown', ()=>{ adbFramePost({ type:'adb-hide-menu' }); }, true);
document.addEventListener('keydown', (e)=>{ if (e.key === 'Escape') adbFramePost({ type:'adb-hide-menu' }); }, true);
function syncConnectbar(s){
  if (!el.fHost) return;
  setPassVisible(el.fPassEye, el.fPass, false);
  if (!s){
    el.fHost.value = '';
    el.fPort.value = '22';
    el.fUser.value = '';
    el.fPass.value = '';
    el.fHost.readOnly = false;
    connectJump = {host:'',port:22,user:'',pass:'',key:''};
    if (el.btnSaveSession) markSaveButton(el.btnSaveSession, false);
    return;
  }
  el.fHost.value = s.host || '';
  el.fPort.value = s.port || 22;
  el.fUser.value = s.user || '';
  el.fPass.value = s.pass || '';
  keyPath = s.keyPath || '';
  connectProxy = !!s.proxy;
  connectJump = normalizeJump(s.jump) || {host:'',port:22,user:'',pass:'',key:''};
  pendingSessionNote = s.note || '';
  el.fHost.readOnly = !!s.host;
  syncActiveSaveState();
}
function syncActiveSaveState(){
  const s = active;
  if (!el.btnSaveSession) return;
  if (!s || !s.host){ markSaveButton(el.btnSaveSession, false); return; }
  const port = parseInt(el.fPort.value, 10);
  const dirty = String(port || '') !== String(+s.port || 22) ||
    String(el.fUser.value || '').trim() !== String(s.user || '').trim() ||
    String(el.fPass.value || '') !== String(s.pass || '') ||
    String(keyPath || '') !== String(s.keyPath || '') ||
    !!connectProxy !== !!s.proxy ||
    JSON.stringify(normalizeJump(connectJump)) !== JSON.stringify(normalizeJump(s.jump));
  markSaveButton(el.btnSaveSession, dirty);
}
function requestSessionIme(mode){
  if (mode === true) mode = 'en';
  else if (mode === false || !mode) mode = 'orig';
  const url = mode === 'en' ? '/win/ime-en' : (mode === 'zh' ? '/win/ime-zh' : '/win/ime-restore');
  try {
    fetch(url, {cache:'no-store'}).catch(()=>{});
  } catch(e){}
}
function isNoteInput(t){
  return !!t && ((el.sessNote && t === el.sessNote) || (el.asNote && t === el.asNote));
}
 
document.addEventListener('focusin', (e)=>{
  const t = e.target;
  if (!t) return;
  if (isNoteInput(t)){
    requestSessionIme('zh');
    return;
  }
  if ((el.cmdInput && (t === el.cmdInput || el.cmdInput.contains(t))) ||
      (el.termHost && el.termHost.contains(t))) {
    requestSessionIme('en');
    return;
  }
  if (t.matches && t.matches('input, textarea, select, [contenteditable="true"]')){
    requestSessionIme('en');
  }
});
function activateSession(s){
  if (!s) return;
  hideTermCopyFab();
  closeTermFind();
  closeSerialTimedPop();
  closeSerialTopMenus();
  if (el.serialLinePop) el.serialLinePop.hidden = true;
  const serialProtoPopEl = document.getElementById('serialProtoPop');
  if (serialProtoPopEl) serialProtoPopEl.hidden = true;
  if (el.serialHostMenu) el.serialHostMenu.hidden = true;
  if (el.serialHostCombo) el.serialHostCombo.classList.remove('open', 'active');
  const isSerial = s.kind === 'serial';
  const isAdb = s.kind === 'adb';
  const isAdbWorkspace = isAdb && s.adbView === 'workspace';
  const isAdbShell = isAdb && !isAdbWorkspace;
  const innerSerial = isInnerSerial(s);
  const serialMode = isSerial || innerSerial;
  const serialObj = innerSerial ? s.serialPane : (isSerial ? s : null);
  const prev = active;
  if (prev && el.sideCol && el.sideCol.offsetParent !== null) prev.sideScroll = el.sideCol.scrollTop;
  if (prev && prev !== s){
    prev.cmdDraft = el.cmdInput.value;
    if (prev.kind === 'adb' && prev.adbView === 'workspace'){
      el.treeRoot.innerHTML = '';
      if (window.__adbWorkspaceDeactivate) window.__adbWorkspaceDeactivate(prev);
    } else if (prev.kind !== 'serial'){
      while (el.treeRoot.firstChild) prev.treeWrap.appendChild(el.treeRoot.firstChild);
    }
  }
  active = s;
  updateSessionFingerprint(s);
  try { syncUpdateButton(); } catch(e){}
  try { updateSerialLineUI(s); updateSerialProtoUI(s); } catch(e){}
   
  setTimeout(()=>{ if (active === s) requestSessionIme('en'); }, 90);
  closeSerialHostMenu();
  const layout = document.querySelector('.layout');
  if (layout){
    layout.classList.toggle('serial-mode', serialMode);
    layout.classList.toggle('adb-shell-mode', isAdbShell);
    layout.classList.toggle('adb-session-mode', isAdbWorkspace);
  }
  document.body.classList.toggle('serial-mode', serialMode);
  document.body.classList.toggle('adb-shell-mode', isAdbShell);
  document.body.classList.toggle('adb-session-mode', isAdbWorkspace);
  document.body.classList.toggle('adb-mode', isAdb);
  if (el.panelTerm) el.panelTerm.classList.toggle('serial-submode', innerSerial);
  syncConnectbar(s);
  syncAdbConnbar(s);
  if (serialMode){
    el.connectbar.classList.add('hide');
    if (innerSerial) el.serialbar.classList.add('hide');
    else el.serialbar.classList.remove('hide');
    el.treePanelIcon.textContent = '⌁';
    el.treePanelTitle.textContent = '串口';
    if (el.serialLeft) el.serialLeft.hidden = false;
    if (el.serialInfoCard) el.serialInfoCard.hidden = false;
    if (el.btnSerialBack) el.btnSerialBack.hidden = !innerSerial;
    if (el.sessLatency) el.sessLatency.hidden = true;
  } else if (isAdb){
    el.connectbar.classList.add('hide');
    el.serialbar.classList.add('hide');
    if (el.serialLeft) el.serialLeft.hidden = true;
    if (el.serialInfoCard) el.serialInfoCard.hidden = true;
    if (el.sessLatency) el.sessLatency.hidden = true;
    el.treePanelIcon.textContent = '▤';
    el.treePanelTitle.textContent = isAdbWorkspace ? '设备目录' : '目录';
  } else {
    el.connectbar.classList.remove('hide');
    el.serialbar.classList.add('hide');
    el.treePanelIcon.textContent = '▤';
    el.treePanelTitle.textContent = '目录';
    if (el.serialLeft) el.serialLeft.hidden = true;
    if (el.serialInfoCard) el.serialInfoCard.hidden = true;
    if (el.sessLatency) el.sessLatency.hidden = false;
  }
  el.cmdInput.value = s.cmdDraft || '';
  s.histPos = -1;
  hideTermPops();
  while (el.termHost.firstChild) el.termHost.removeChild(el.termHost.firstChild);
  el.termHost.appendChild(s.termEl);
  if (innerSerial){
    while (el.treeRoot.firstChild) s.treeWrap.appendChild(el.treeRoot.firstChild);
    if (el.serialPaneHost) el.serialPaneHost.hidden = false;
    if (el.serialPaneTerm){
      while (el.serialPaneTerm.firstChild) el.serialPaneTerm.removeChild(el.serialPaneTerm.firstChild);
      el.serialPaneTerm.appendChild(serialObj.termEl);
    }
  } else if (el.serialPaneHost){
    el.serialPaneHost.hidden = true;
  }
  if (!isSerial && !innerSerial && !isAdb){
    while (s.treeWrap.firstChild) el.treeRoot.appendChild(s.treeWrap.firstChild);
    el.treeEmpty.hidden = !!s.treeLoaded;
    el.treeFoot.textContent = s.treeFootText || 'SFTP · readdir';
    if (s.treeActive) markTreePath(s, s.treeActive);
  }
  if (serialMode){
    el.cmdPrompt.textContent = '›';
    el.cmdInput.placeholder = '输入要发送的数据，Enter 发送';
    if (el.btnQuick) el.btnQuick.style.display = 'none';
    if (el.btnSerialQuick) el.btnSerialQuick.hidden = false;
    if (el.btnHistory) el.btnHistory.style.display = '';
    if (el.termMeta) el.termMeta.textContent = '串口 ' + ((serialObj && serialObj.host) || '—') + ' · ' + serialCfgText(serialObj);
  } else if (isAdb){
    el.cmdPrompt.textContent = '›';
    el.cmdInput.placeholder = isAdbWorkspace ? '请通过 ADB Shell 标签执行终端命令' : '输入命令，Enter 发送到 ADB Shell';
    if (el.btnQuick) el.btnQuick.style.display = isAdbWorkspace ? 'none' : '';
    if (el.btnSerialQuick) el.btnSerialQuick.hidden = true;
    if (el.btnHistory) el.btnHistory.style.display = '';
    if (el.termMeta) el.termMeta.textContent = (isAdbWorkspace ? 'ADB 设备 · ' : 'ADB Shell · ') + s.host + (s.adbModel ? ' · ' + s.adbModel : '');
  } else {
    el.cmdPrompt.textContent = '$';
    el.cmdInput.placeholder = '输入命令，Enter 执行';
    if (el.btnQuick) el.btnQuick.style.display = '';
    if (el.btnSerialQuick) el.btnSerialQuick.hidden = true;
    if (el.btnHistory) el.btnHistory.style.display = '';
    if (el.termMeta) el.termMeta.textContent = (s.host || '—') + ':' + s.port + ' · ' + s.user;
  }
  el.termBoot.classList.add('hide');
  document.body.classList.remove('home-mode');
  applyStatusDom(innerSerial ? serialObj : s);
  if (isAdb){
    s.net.last = 0;
  } else if (!serialMode){
    s.net.last = 0;
    applyStats(s, s.lastStats);
    if (s.files) drawFiles(s, s.files.path, s.files.items);
    else clearFilesDom();
  } else {
    clearFilesDom();
    resetStatsDom();
    if (innerSerial) applyStatusDom(serialObj);
  }
  renderTransferHistory();
  

  const restoreSideScroll = ()=>{
    if (!el.sideCol || el.sideCol.offsetParent === null) return;
    el.sideCol.scrollTop = Math.max(0, +s.sideScroll || 0);
  };
  restoreSideScroll();
  requestAnimationFrame(restoreSideScroll);
  renderTabs();
  syncConnInlineVisibility();
  updateButtons();
  if (isAdbWorkspace){
    if (window.__adbWorkspaceActivate) window.__adbWorkspaceActivate(s);
  } else if (innerSerial){
    updateSerialBar(serialObj);
    updateSerialPaneUI(serialObj);
    refreshSerialLeft(serialObj);
    setTimeout(()=>{ if (safeFit(serialObj)){ try { serialObj.term.focus(); } catch(e){} } termFollowLatest(serialObj, true); }, 60);
  } else if (isSerial){
    updateSerialBar(s);
    refreshSerialLeft(s);
    setTimeout(()=>{ if (safeFit(s)){ try { s.term.focus(); } catch(e){} } termFollowLatest(s, true); }, 60);
  } else if (isAdb){
    setTimeout(()=>{
      if (active !== s) return;
      if (safeFit(s)){ try { s.term.focus(); } catch(e){} }
      termFollowLatest(s, true);
      requestSessionIme('en');
    }, 60);
  } else {
    setTimeout(()=>{ safeFit(s); if (active === s) termFollowLatest(s, true); }, 60);
  }
}

function closeSession(s){
  if (connFailSession === s) connClose();
  if (s && s.kind === 'serial') stopSerialTimed(s, true);
   
  if (s === active && popIsOpen(el.connModal) && (s.mode === 'connecting' || s.mode === 'error')) connClose();
  s.closed = true;
  cancelReconnect(s);
  cancelSerialReconnect(s);
   
  sessTransfers(s).forEach(t=>{
    if (t.status !== 'running') return;
    wsSend(s, {t:'cancelxfer', kind:t.type, path:(t.type === 'upload' ? (t.tmpPath || t.path) : t.path)});
  });
  abortSessionTransfers(s, '会话已关闭');
  if (s === active){
    hideUploadBar();
  }
  if (s.serialPane) closeSerialPane(s);
  if (s.kind === 'adb' && s.adbView === 'workspace' && window.__adbWorkspaceClose) window.__adbWorkspaceClose(s);
  if (s.ws){
    try { wsSend(s, s.kind === 'adb' ? {t:'close'} : {t:'disconnect'}); } catch(e){}
    try { s.ws.close(); } catch(e){}
  }
  if (termCopyFabTerm === s.term) hideTermCopyFab();
  try { s.term.dispose(); } catch(e){}
  const i = sessions.indexOf(s);
  if (i >= 0) sessions.splice(i, 1);
  if (active === s){
    active = null;
    const next = sessions[i] || sessions[i-1] || sessions[0];
    if (next) activateSession(next);
    else showEmptyState();
  }
  invalidatePresetStatus(s);
  renderTabs();
}

function showEmptyState(){
  requestSessionIme('orig');
  hideUploadBar();
  renderTransferHistory();
  while (el.termHost.firstChild) el.termHost.removeChild(el.termHost.firstChild);
  if (el.connectbar) el.connectbar.classList.add('hide');
  if (el.serialbar) el.serialbar.classList.add('hide');
  const acb = document.getElementById('adbConnbar');
  if (acb) acb.classList.add('hide');
  const layout = document.querySelector('.layout');
  if (layout){ layout.classList.remove('serial-mode'); layout.classList.remove('adb-shell-mode'); layout.classList.remove('adb-session-mode'); }
  document.body.classList.remove('serial-mode');
  document.body.classList.remove('adb-shell-mode');
  document.body.classList.remove('adb-session-mode');
  if (window.__adbWorkspaceDeactivate) window.__adbWorkspaceDeactivate();
  if (el.treePanelTitle){ el.treePanelTitle.textContent = '目录'; el.treePanelIcon.textContent = '▤'; }
  if (el.serialLeft) el.serialLeft.hidden = true;
  if (el.serialInfoCard) el.serialInfoCard.hidden = true;
  if (el.serialPaneHost) el.serialPaneHost.hidden = true;
  if (el.panelTerm) el.panelTerm.classList.remove('serial-submode');
  if (el.cmdPrompt) el.cmdPrompt.textContent = '$';
  if (el.cmdInput) el.cmdInput.placeholder = '输入命令，Enter 执行';
  if (el.btnQuick) el.btnQuick.style.display = '';
  document.body.classList.add('home-mode');
  renderSessionHome();
  el.termBoot.classList.remove('hide');
  if (el.termMeta) el.termMeta.textContent = '—';
  el.treeRoot.innerHTML = ''; el.treeEmpty.hidden = false; el.treeFoot.textContent = 'SFTP · readdir';
  clearFilesDom();
  resetStatsDom();
  applyStatusDom(null);
  updateButtons();
}

function copyText(text, okMsg){
  let done = false;
  let settled = false;
  const ok = ()=>{ if (done) return; done = true; toast(okMsg || ('已复制 ' + text), 'ok'); };
  const fail = ()=>toast('复制失败', 'err');
  const legacy = ()=>{
    try {
      const ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
      document.body.appendChild(ta);
      ta.select(); ta.setSelectionRange(0, ta.value.length);
      const copied = document.execCommand('copy');
      ta.remove();
      if (copied) ok(); else fail();
    } catch(e){ fail(); }
  };
  if (navigator.clipboard && navigator.clipboard.writeText){
    

    const timer = setTimeout(()=>{
      if (settled) return;
      settled = true;
      legacy();
    }, 700);
    navigator.clipboard.writeText(text).then(
      ()=>{ if (settled) return; settled = true; clearTimeout(timer); ok(); },
      ()=>{ if (settled) return; settled = true; clearTimeout(timer); legacy(); }
    );
  } else legacy();
}

 
function readClipboardText(){
  return new Promise(resolve=>{
    let settled = false;
    const finish = (v)=>{ if (settled) return; settled = true; resolve(String(v || '')); };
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
function pasteIntoTerm(s, text){
  const v = String(text == null ? '' : text);
  if (!v) return false;
  if (!s || !s.term) return false;
  if (s.mode !== 'live'){
    toast('会话未连接，无法粘贴', 'err');
    return false;
  }
   
  const normalized = v.replace(/\r\n/g, '\r').replace(/\n/g, '\r');
   
  try { s.term.clearSelection(); } catch(e){}
  try { const gs = window.getSelection(); if (gs && gs.rangeCount) gs.removeAllRanges(); } catch(e){}
  try {
    

    onTermData(s, normalized);
    try { s.term.clearSelection(); } catch(e){}
    try { const gs = window.getSelection(); if (gs && gs.rangeCount) gs.removeAllRanges(); } catch(e){}
    try { s.term.focus(); } catch(e){}
    return true;
  } catch(e){
    toast('粘贴失败', 'err');
    return false;
  }
}
function pasteClipboardToTerm(s){
  readClipboardText().then(txt=>{
    if (!txt) { toast('剪贴板为空或不是文本', 'err'); return; }
    pasteIntoTerm(s, txt);
  });
}



function termBufferText(term){
  if (!term) return '';
  try {
    const buf = term.buffer.active;
    const lines = [];
    for (let i = 0; i < buf.length; i++){
      const line = buf.getLine(i);
      if (line) lines.push(line.translateToString(true));
    }
    while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
    while (lines.length && !lines[0].trim()) lines.shift();
    return lines.join('\n');
  } catch(e){ return ''; }
}
function copyTermContent(term, opts){
  if (!term) return false;
  const mode = (opts && opts.mode) || 'auto';
  const sel = (term.getSelection && term.getSelection()) || '';
  const wantsAll = mode === 'all' || (mode === 'auto' && !sel);
  let text = wantsAll ? termBufferText(term) : sel;
  if (!text || (wantsAll && !text.trim())){
    toast(wantsAll ? '当前会话没有可复制内容' : '请先选中要复制的内容', 'err');
    return false;
  }
  text = String(text).replace(/\r\n?/g, '\n');
  const selected = mode !== 'all' && !!sel;
  copyText(text, selected ? '已复制选中内容' : ((opts && opts.serial) ? '已复制串口内容' : '已复制全部内容'));
  return true;
}
function currentTermView(){
  const sp = active && active.kind === 'ssh' && active.serialView ? active.serialPane : null;
  return {
    term: sp ? sp.term : (active && active.term),
    serial: !!(sp || (active && active.kind === 'serial'))
  };
}



let termCopyFabTerm = null;
let termCopyFabSerial = false;
let termCopyFabRaf = 0;
let termSelectionDrag = null;

function hideTermCopyFab(){
  termCopyFabTerm = null;
  termCopyFabSerial = false;
  if (termSelectionDrag){
    termSelectionDrag = null;
    document.body.classList.remove('term-sel-dragging');
  }
  if (termCopyFabRaf){ cancelAnimationFrame(termCopyFabRaf); termCopyFabRaf = 0; }
  if (el.termCopyFab) el.termCopyFab.hidden = true;
  if (el.termSelHandles) el.termSelHandles.hidden = true;
  if (el.btnCopyAll) el.btnCopyAll.hidden = false;
}

 
function lastSelectedCell(term, end){
  if (end.x >= term.cols) return {x:Math.max(0, term.cols - 1), y:end.y};
  if (end.x > 0) return {x:end.x - 1, y:end.y};
  return {x:Math.max(0, term.cols - 1), y:Math.max(0, end.y - 1)};
}
function cellAfter(term, cell){
  return {x:Math.min(term.cols, cell.x + 1), y:cell.y};
}
function cellCompare(a, b){
  return (a.y - b.y) || (a.x - b.x);
}

function termSelectionBounds(term){
  try {
    if (!term || !term.element || !term.cols || !term.rows) return null;
    const screen = term.element.querySelector('.xterm-screen');
    if (!screen) return null;
    const r = screen.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    const cw = r.width / term.cols, ch = r.height / term.rows;
    const pos = term.getSelectionPosition && term.getSelectionPosition();
    if (!pos || !pos.start || !pos.end) return null;
    const endCell = lastSelectedCell(term, pos.end);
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

function syncTermCopyFab(term, serial){
  const fab = el.termCopyFab;
  const handles = el.termSelHandles;
  if (!fab || !term || !term.element || !term.element.isConnected || !term.element.offsetParent){
    hideTermCopyFab();
    return;
  }
  const hasSel = !!(term.hasSelection && term.hasSelection());
  if (!hasSel){
     
    if (termSelectionDrag && termSelectionDrag.term === term){
      if (el.termCopyFab) el.termCopyFab.hidden = true;
      if (el.termSelHandles) el.termSelHandles.hidden = true;
      return;
    }
    hideTermCopyFab();
    return;
  }
  const selectedText = (term.getSelection && term.getSelection()) || '';
   
  if (active){
    const tv = currentTermView();
    if (tv.term && tv.term !== term){ hideTermCopyFab(); return; }
  }
  const b = termSelectionBounds(term);
  if (!b){ hideTermCopyFab(); return; }
  termCopyFabTerm = term;
  termCopyFabSerial = !!serial;
   
  if (el.btnCopyAll) el.btnCopyAll.hidden = true;

  if (handles){
    handles.hidden = false;
    const place = (node, x, y)=>{
      if (!node) return;
      node.style.left = Math.round(x - 6.5) + 'px';
      node.style.top = Math.round(y + (b.ch - 24) / 2) + 'px';
    };
    place(el.termSelStart, b.left + 3, b.top);
    place(el.termSelEnd, b.right - 3, b.bottom - b.ch);
  }

   
  if (termSelectionDrag || !selectedText){ fab.hidden = true; return; }

  fab.hidden = false;
  const fw = fab.offsetWidth || 44, fh = fab.offsetHeight || 24;
  const copyEdge = term.__copyEdge === 'start' ? 'start' : 'end';
  const cell = copyEdge === 'start' ? b.startCell : b.endCell;
  const cellLeft = b.screenLeft + cell.x * b.cw;
  const cellRight = cellLeft + b.cw;
  const cellTop = b.screenTop + (cell.y - b.vpY) * b.ch;
  const cellBottom = cellTop + b.ch;
  let left, top;
  if (copyEdge === 'start'){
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

function scheduleTermCopyFab(term, serial){
  if (termCopyFabRaf) cancelAnimationFrame(termCopyFabRaf);
  termCopyFabRaf = requestAnimationFrame(()=>{
    termCopyFabRaf = 0;
    syncTermCopyFab(term, serial);
  });
}

function termCellAtPoint(term, clientX, clientY){
  const screen = term.element && term.element.querySelector('.xterm-screen');
  if (!screen || !term.cols || !term.rows) return null;
  const r = screen.getBoundingClientRect();
  if (!r.width || !r.height) return null;
  const cw = r.width / term.cols, ch = r.height / term.rows;
  const vpY = (term.buffer && term.buffer.active && term.buffer.active.viewportY) || 0;
  const col = Math.max(0, Math.min(term.cols - 1, Math.floor((clientX - r.left) / cw)));
  const row = Math.max(0, Math.min(term.rows - 1, Math.floor((clientY - r.top) / ch)));
  return {x:col, y:row + vpY};
}

function updateTermSelectionDrag(clientX, clientY){
  const drag = termSelectionDrag;
  if (!drag) return;
  const term = drag.term;
  const cell = termCellAtPoint(term, clientX, clientY);
  if (!cell) return;
  let start, end;
  if (drag.edge === 'start'){
    const fixedLast = lastSelectedCell(term, drag.end);
    if (cellCompare(cell, fixedLast) <= 0){
      start = cell;
      end = drag.end;
    } else {
      start = fixedLast;
      end = cellAfter(term, cell);
    }
  } else {
    if (cellCompare(cell, drag.start) >= 0){
      start = drag.start;
      end = cellAfter(term, cell);
    } else {
      start = cell;
      end = cellAfter(term, drag.start);
    }
  }
  const len = term.cols * (end.y - start.y) + (end.x - start.x);
  if (len <= 0) return;
  try { term.select(start.x, start.y, len); } catch(e){}
  scheduleTermCopyFab(term, drag.serial);
}

function startTermSelectionDrag(e, edge){
  if (!e || e.button !== 0 || !termCopyFabTerm) return;
  const term = termCopyFabTerm;
  const pos = term.getSelectionPosition && term.getSelectionPosition();
  if (!pos || !pos.start || !pos.end) return;
  e.preventDefault();
  e.stopPropagation();
  termSelectionDrag = {
    term,
    serial: termCopyFabSerial,
    edge,
    start: pos.start,
    end: pos.end
  };
  try { e.currentTarget.setPointerCapture(e.pointerId); } catch(err){}
  term.__copyEdge = edge;
  document.body.classList.add('term-sel-dragging');
  if (el.termCopyFab) el.termCopyFab.hidden = true;
  updateTermSelectionDrag(e.clientX, e.clientY);
}

function endTermSelectionDrag(e){
  const drag = termSelectionDrag;
  if (!drag) return;
  if (e && e.clientX !== undefined) updateTermSelectionDrag(e.clientX, e.clientY);
  termSelectionDrag = null;
  document.body.classList.remove('term-sel-dragging');
  scheduleTermCopyFab(drag.term, drag.serial);
}
function termSetActiveEdgeFromPoint(term, clientX, clientY){
  const b = termSelectionBounds(term);
  if (!b) return;
  const sx = b.screenLeft + (b.startCell.x + 0.5) * b.cw;
  const sy = b.screenTop + (b.startCell.y - b.vpY + 0.5) * b.ch;
  const ex = b.screenLeft + (b.endCell.x + 0.5) * b.cw;
  const ey = b.screenTop + (b.endCell.y - b.vpY + 0.5) * b.ch;
  const ds = (clientX - sx) * (clientX - sx) + (clientY - sy) * (clientY - sy);
  const de = (clientX - ex) * (clientX - ex) + (clientY - ey) * (clientY - ey);
  term.__copyEdge = ds <= de ? 'start' : 'end';
}

function bindTermCopyFab(){
  const fab = el.termCopyFab;
  if (!fab) return;
  fab.addEventListener('pointerdown', (e)=>{
     
    e.preventDefault();
    e.stopPropagation();
  });
  fab.addEventListener('click', (e)=>{
    e.preventDefault();
    e.stopPropagation();
    const term = termCopyFabTerm;
    if (!term){ hideTermCopyFab(); return; }
    const ok = copyTermContent(term, {mode:'selection', serial:termCopyFabSerial});
    if (ok) hideTermCopyFab();
  });
  [el.termSelStart, el.termSelEnd].forEach(node=>{
    if (!node) return;
    node.addEventListener('pointerdown', (e)=>startTermSelectionDrag(e, node.dataset.edge));
  });
  document.addEventListener('pointermove', (e)=>{
    if (!termSelectionDrag) return;
    e.preventDefault();
    updateTermSelectionDrag(e.clientX, e.clientY);
  }, {passive:false});
  document.addEventListener('pointerup', endTermSelectionDrag);
  document.addEventListener('pointercancel', endTermSelectionDrag);
}
bindTermCopyFab();

function eachMainTermUi(fn){
  for (const s of sessions){
    if (!s) continue;
    if (s.term) fn(s.term, s);
    if (s.serialPane && s.serialPane.term) fn(s.serialPane.term, s);
  }
}
window.addEventListener('pointermove', (e)=>{
  eachMainTermUi((t, s)=>{
    const d = t.__selDown;
    if (!d || d.id !== e.pointerId) return;
    if (Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y) > 2) d.moved = true;
    if (!d.moved) return;
    termSetActiveEdgeFromPoint(t, e.clientX, e.clientY);
    if (termCopyFabTerm === t) scheduleTermCopyFab(t, s.kind === 'serial' || isInnerSerial(s));
  });
});
const finishMainTermPointer = (e)=>{
  eachMainTermUi((t, s)=>{
    const d = t.__selDown;
    if (!d || d.id !== e.pointerId) return;
    t.__selDown = null;
    termSetActiveEdgeFromPoint(t, e.clientX, e.clientY);
    if (termCopyFabTerm === t) scheduleTermCopyFab(t, s.kind === 'serial' || isInnerSerial(s));
  });
};
window.addEventListener('pointerup', finishMainTermPointer);
window.addEventListener('pointercancel', finishMainTermPointer);

window.addEventListener('resize', ()=>{
  if (termSelectionDrag){ endTermSelectionDrag(); return; }
  const tv = currentTermView();
  if (tv.term) setTimeout(()=>scheduleTermCopyFab(tv.term, tv.serial), 40);
  else hideTermCopyFab();
});

function showTermCtxMenu(x, y, s, term, serial){
  ctxTarget = { term, termSess:s, serial:!!serial };
  const hasSel = !!(term && term.getSelection && term.getSelection());
  let html = '';
  if (hasSel) html += ctxItem('termCopySel', '复制选中');
  html += ctxItem('termCopyAll', '复制全部');
  html += ctxItem('termSelectAll', '全选');
  el.ctxMenu.innerHTML = html;
  popShow(el.ctxMenu);
  const w = el.ctxMenu.offsetWidth, h = el.ctxMenu.offsetHeight;
  el.ctxMenu.style.left = Math.min(x, window.innerWidth - w - 8) + 'px';
  el.ctxMenu.style.top = Math.min(y, window.innerHeight - h - 8) + 'px';
}



function b64ToBytes(b64){
  const s = atob(b64); const a = new Uint8Array(s.length);
  for (let i=0;i<s.length;i++) a[i] = s.charCodeAt(i);
  return a;
}
function bytesToText(bytes){
  try { return new TextDecoder('utf-8', {fatal:false}).decode(bytes); } catch(e){ return ''; }
}
function strToB64(str){
  const u = new TextEncoder().encode(str);
  let s = ''; const CH = 0x8000;
  for (let i=0;i<u.length;i+=CH) s += String.fromCharCode.apply(null, u.subarray(i, i+CH));
  return btoa(s);
}
function fmtBytes(n, kbMode){
  n = Number(n)||0;
  if (kbMode) n *= 1024;
  const u = ['B','KB','MB','GB','TB','PB']; let i = 0;
  while (n >= 1024 && i < u.length-1){ n /= 1024; i++; }
  return (i === 0 ? n.toFixed(0) : n.toFixed(n < 10 ? 1 : 0)) + ' ' + u[i];
}
function fmtSpeed(bps){
  bps = Number(bps)||0;
  if (bps < 1024) return bps.toFixed(0) + ' B/s';
  if (bps < 1048576) return (bps/1024).toFixed(2) + ' KB/s';
  return (bps/1048576).toFixed(2) + ' MB/s';
}
function fmtUptime(sec){
  sec = Math.max(0, Math.floor(sec));
  const d = Math.floor(sec/86400), h = Math.floor(sec%86400/3600), m = Math.floor(sec%3600/60);
  if (uiLang === 'en'){
    if (d > 0) return d + 'd ' + h + 'h';
    if (h > 0) return h + 'h ' + m + 'm';
    return m + 'm';
  }
  const hs = uiLang === 'zh-Hant' ? '小時' : '小时';
  if (d > 0) return d + '天' + h + hs;
  if (h > 0) return h + hs + m + '分';
  return m + '分';
}
function esc(s){
  return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
let toastLastMsg = '', toastLastAt = 0;
function toast(msg, kind){
  msg = String(msg || '').trim();
  if (!msg) return;
  const now = Date.now();
  if (msg === toastLastMsg && now - toastLastAt < 2600) return;
  toastLastMsg = msg; toastLastAt = now;
  Array.from(el.toastWrap.children).forEach(n=>{ if (n.textContent === msg) n.remove(); });
  while (el.toastWrap.children.length >= 3) el.toastWrap.firstElementChild.remove();
  const d = document.createElement('div');
  d.className = 'toast' + (kind ? ' ' + kind : '');
  d.textContent = msg;
  el.toastWrap.appendChild(d);
  setTimeout(()=>{ d.style.opacity = '0'; d.style.transition = 'opacity .2s'; setTimeout(()=>d.remove(), 200); }, kind === 'err' ? 3000 : (kind === 'warn' ? 5000 : 2000));
}

 
let olTipEl = null, olTipAnchor = null;
function ensureOlTip(){
  if (olTipEl && olTipEl.isConnected) return olTipEl;
  olTipEl = document.getElementById('olTip');
  if (!olTipEl){
    olTipEl = document.createElement('div');
    olTipEl.id = 'olTip';
    olTipEl.className = 'ol-tip';
    olTipEl.setAttribute('role', 'tooltip');
    document.body.appendChild(olTipEl);
  }
  return olTipEl;
}
function setOlTip(target, text){
  if (!target) return;
  if (target.hasAttribute('title')) target.removeAttribute('title');
  if (text == null || text === '') target.removeAttribute('data-tip');
  else target.setAttribute('data-tip', String(text));
}
function hideOlTip(){
  olTipAnchor = null;
  if (olTipEl) olTipEl.classList.remove('show');
}
function placeOlTip(anchor){
  const text = anchor && anchor.getAttribute ? (anchor.getAttribute('data-tip') || '') : '';
  if (!text){ hideOlTip(); return; }
  const tip = ensureOlTip();
  olTipAnchor = anchor;
  tip.textContent = text;
  tip.classList.add('show');
  tip.style.left = '0px';
  tip.style.top = '0px';
  const r = anchor.getBoundingClientRect();
  const tw = tip.offsetWidth, th = tip.offsetHeight;
  const vw = window.innerWidth, vh = window.innerHeight;
  const pad = 8, gap = 8;
  let left = r.left;
  if (left + tw > vw - pad) left = vw - pad - tw;
  if (left < pad) left = pad;
  let top = r.top - th - gap;
  if (top < pad){
    const below = r.bottom + gap;
    top = (below + th <= vh - pad) ? below : Math.max(pad, vh - pad - th);
  }
  tip.style.left = Math.round(left) + 'px';
  tip.style.top = Math.round(top) + 'px';
}
document.addEventListener('mouseover', (e)=>{
  const anchor = e.target && e.target.closest ? e.target.closest('[data-tip]') : null;
  if (anchor){
    if (anchor !== olTipAnchor) placeOlTip(anchor);
  } else if (olTipAnchor && !olTipAnchor.contains(e.target)){
    hideOlTip();
  }
});
document.addEventListener('mouseout', (e)=>{
  if (!olTipAnchor) return;
  const to = e.relatedTarget;
  if (!to || !olTipAnchor.contains(to)) hideOlTip();
});
document.addEventListener('focusin', (e)=>{
  const anchor = e.target && e.target.closest ? e.target.closest('[data-tip]') : null;
  if (anchor && e.target.matches && e.target.matches(':focus-visible')) placeOlTip(anchor);
});
document.addEventListener('focusout', ()=>{ if (olTipAnchor) hideOlTip(); });
window.addEventListener('scroll', ()=>{ if (olTipAnchor) hideOlTip(); }, true);
window.addEventListener('resize', ()=>{ if (olTipAnchor) hideOlTip(); });
document.addEventListener('pointerdown', ()=>{ if (olTipAnchor) hideOlTip(); }, true);

const POPUP_FADE_MS = 160;
function popIsOpen(node){
  return !!node && !node.hidden && !node.classList.contains('pop-out');
}
function popShow(node){
  if (!node) return;
  node.querySelectorAll('select[data-combo-enhanced]').forEach(sel=>{
    if (sel.__syncCombo) sel.__syncCombo();
  });
  if (node._popTimer){ clearTimeout(node._popTimer); node._popTimer = 0; }
  node.classList.remove('pop-out');
  node.hidden = false;
   
  if (!node.classList.contains('modal')){
    void node.offsetWidth;
    node.classList.add('pop-in');
    setTimeout(()=>node.classList.remove('pop-in'), POPUP_FADE_MS + 20);
  }
}
function popHide(node){
  if (!node || node.hidden) return;
  if (node._popTimer) return;
  node.classList.remove('pop-in');
  node.classList.add('pop-out');
  node._popTimer = setTimeout(()=>{
    node.hidden = true;
    node.classList.remove('pop-out');
    node._popTimer = 0;
  }, POPUP_FADE_MS);
}



const THEME_KEY = 'sshlink.theme';
const WALLPAPER_KEY = 'sshlink.wallpaper';
const WALLPAPER_NAME_KEY = 'sshlink.wallpaper.name';
const GLASS_TRANSPARENCY_KEY = 'sshlink.glassTransparency';
const ACCENT_KEY = 'sshlink.accent';
const UI_RADIUS_KEY = 'sshlink.uiRadius';
const UI_DENSITY_KEY = 'sshlink.uiDensity';
const TERM_CURSOR_KEY = 'sshlink.termCursor';
const TERM_CURSOR_BLINK_KEY = 'sshlink.termCursorBlink';
const systemDarkMQ = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
let themeMode = 'dark';
let wallpaperData = '';
let wallpaperName = '';
let glassTransparency = 60;
let accentColor = '';
let uiRadius = 8;
let uiDensity = 'standard';
let termCursorStyle = 'bar';
let termCursorBlink = true;
try {
  const ac = localStorage.getItem(ACCENT_KEY) || '';
  accentColor = /^#[0-9a-f]{6}$/i.test(ac) ? ac.toLowerCase() : '';
  const rd = parseInt(localStorage.getItem(UI_RADIUS_KEY) || '8', 10);
  uiRadius = [4, 8, 12, 16].includes(rd) ? rd : 8;
  const dn = localStorage.getItem(UI_DENSITY_KEY) || 'standard';
  uiDensity = ['compact', 'standard', 'comfortable'].includes(dn) ? dn : 'standard';
  const cs = localStorage.getItem(TERM_CURSOR_KEY) || 'bar';
  termCursorStyle = ['bar', 'block', 'underline'].includes(cs) ? cs : 'bar';
  termCursorBlink = localStorage.getItem(TERM_CURSOR_BLINK_KEY) !== '0';
} catch(e){}
function resolvedTheme(mode){
  if (mode === 'system') return systemDarkMQ && systemDarkMQ.matches ? 'dark' : 'light';
  return (mode === 'light' || mode === 'glass') ? mode : 'dark';
}
function glassAlphaFactor(){
   
  const t = (glassTransparency - 25) / 75;
  return Math.max(.30, Math.min(1, 1 - t * .70));
}
function syncGlassAlphaUi(){
  const range = document.getElementById('glassAlpha');
  const val = document.getElementById('glassAlphaVal');
  if (range) range.value = String(glassTransparency);
  if (val) val.textContent = glassTransparency + '%';
}
function applyGlassAlpha(refreshTerms){
  const root = document.documentElement;
  const factor = glassAlphaFactor();
   
  root.style.setProperty('--glass-a', factor.toFixed(3));
  root.style.setProperty('--glass-blur', '0px');
  root.dataset.glassClear = '1';
  const termAlpha = Math.max(.16, Math.min(.55, .46 * factor));
  XTERM_GLASS.background = 'rgba(6,10,15,' + termAlpha.toFixed(3) + ')';
  if (refreshTerms !== false && root.dataset.theme === 'glass'){
    sessions.forEach(s=>{
      try {
        if (!s.term) return;
        s.term.options.theme = XTERM_GLASS;
        s.term.refresh(0, Math.max(0, s.term.rows - 1));
      } catch(e){}
    });
  }
}
function setGlassTransparency(value, save){
  const n = Number(value);
  glassTransparency = Math.max(25, Math.min(100, Number.isFinite(n) ? Math.round(n) : 60));
  if (save !== false){
    try { localStorage.setItem(GLASS_TRANSPARENCY_KEY, String(glassTransparency)); } catch(e){}
  }
  applyGlassAlpha(true);
  syncGlassAlphaUi();
}
function loadGlassTransparency(){
  try {
    const saved = parseInt(localStorage.getItem(GLASS_TRANSPARENCY_KEY), 10);
    if (Number.isFinite(saved)) glassTransparency = Math.max(25, Math.min(100, saved));
  } catch(e){}
  applyGlassAlpha(false);
  syncGlassAlphaUi();
}
const THEME_MODES = ['dark', 'light', 'glass', 'system'];
const THEME_LABEL = { dark:'深色', light:'浅色', glass:'毛玻璃', system:'跟随系统' };
function nextThemeMode(){
  const i = THEME_MODES.indexOf(themeMode);
  return THEME_MODES[(i + 1) % THEME_MODES.length];
}
function updateThemeButton(){
  const b = document.getElementById('btnTheme');
  if (!b) return;
  b.dataset.mode = themeMode;
  b.title = '外观：' + THEME_LABEL[themeMode] + '（点击切换为' + THEME_LABEL[nextThemeMode()] + '）';
}
function syncThemeChoices(){
  document.querySelectorAll('input[name="themeChoice"]').forEach(r=>{
    r.checked = (r.value === themeMode);
  });
}
function updateWallpaperUi(){
  const name = document.getElementById('wallpaperName');
  const preview = document.getElementById('wallpaperPreview');
  if (name) name.textContent = wallpaperData ? (wallpaperName || '自定义壁纸') : '纯色磨砂（默认）';
  if (preview){
    preview.classList.toggle('empty', !wallpaperData);
    preview.style.backgroundImage = wallpaperData ? 'url("' + wallpaperData + '")' : '';
    const label = preview.querySelector('span');
    if (label) label.textContent = wallpaperData ? '当前壁纸' : '纯色磨砂';
  }
}
function applyWallpaperLayer(){
  const root = document.documentElement;
  if (wallpaperData) root.style.setProperty('--wallpaper', 'url("' + wallpaperData + '")');
  else root.style.removeProperty('--wallpaper');
  root.dataset.wallpaper = (root.dataset.theme === 'glass' && wallpaperData) ? '1' : '0';
  updateWallpaperUi();
}
function hexRgb(hex){
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || ''));
  if (!m) return [54,209,124];
  return [parseInt(m[1].slice(0,2),16), parseInt(m[1].slice(2,4),16), parseInt(m[1].slice(4,6),16)];
}
function mixHex(hex, target, amount){
  const a = hexRgb(hex), b = hexRgb(target), out = [];
  for (let i=0;i<3;i++) out.push(Math.round(a[i] + (b[i]-a[i]) * amount));
  return '#' + out.map(v=>v.toString(16).padStart(2,'0')).join('');
}
function applyAccent(){
  const root = document.documentElement;
  if (!accentColor){
    root.style.removeProperty('--accent');
    root.style.removeProperty('--accent-2');
    root.style.removeProperty('--accent-soft');
    root.style.removeProperty('--accent-line');
    return;
  }
  const [r,g,b] = hexRgb(accentColor);
  root.style.setProperty('--accent', accentColor);
  root.style.setProperty('--accent-2', mixHex(accentColor, '#ffffff', .34));
  root.style.setProperty('--accent-soft', 'rgba(' + r + ',' + g + ',' + b + ',.12)');
  root.style.setProperty('--accent-line', 'rgba(' + r + ',' + g + ',' + b + ',.32)');
}
function syncAccentUi(){
  document.querySelectorAll('#accentRow .accent-swatch').forEach(b=>{
    b.classList.toggle('active', (b.dataset.accent || '') === accentColor);
  });
  const pick = document.getElementById('accentCustom');
  if (pick) pick.value = accentColor || '#36d17c';
}
function setAccent(value, save){
  const v = String(value || '').toLowerCase();
  accentColor = /^#[0-9a-f]{6}$/.test(v) ? v : '';
  if (save !== false){
    try {
      if (accentColor) localStorage.setItem(ACCENT_KEY, accentColor);
      else localStorage.removeItem(ACCENT_KEY);
    } catch(e){}
  }
  applyAccent();
  syncAccentUi();
  sessions.forEach(s=>{
    try {
      if (!s.term) return;
      s.term.options.theme = (document.documentElement.dataset.theme === 'light' ? XTERM_LIGHT :
        (document.documentElement.dataset.theme === 'glass' ? XTERM_GLASS : XTERM_DARK));
      s.term.refresh(0, Math.max(0, s.term.rows - 1));
    } catch(e){}
  });
}
function applyUiRadius(){
  document.documentElement.style.setProperty('--ui-radius', uiRadius + 'px');
}
function syncRadiusUi(){
  document.querySelectorAll('#radiusRow .segment-btn').forEach(b=>{
    b.classList.toggle('active', +b.dataset.radius === uiRadius);
  });
}
function setUiRadius(v, save){
  const n = parseInt(v, 10);
  uiRadius = [4,8,12,16].includes(n) ? n : 8;
  if (save !== false){ try { localStorage.setItem(UI_RADIUS_KEY, String(uiRadius)); } catch(e){} }
  applyUiRadius(); syncRadiusUi();
}
function applyUiDensity(){
  document.documentElement.dataset.density = uiDensity;
}
function syncDensityUi(){
  document.querySelectorAll('#densityRow .segment-btn').forEach(b=>{
    b.classList.toggle('active', b.dataset.density === uiDensity);
  });
}
function setUiDensity(v, save){
  uiDensity = ['compact','standard','comfortable'].includes(v) ? v : 'standard';
  if (save !== false){ try { localStorage.setItem(UI_DENSITY_KEY, uiDensity); } catch(e){} }
  applyUiDensity(); syncDensityUi();
}
function syncTermCursorUi(){
  document.querySelectorAll('input[name="termCursorStyle"]').forEach(r=>{ r.checked = r.value === termCursorStyle; });
  const blink = document.getElementById('termCursorBlink');
  if (blink) blink.checked = termCursorBlink;
}
function applyTermCursor(refresh){
  sessions.forEach(s=>{
    const terms = [s, s.serialPane].filter(x=>x && x.term);
    terms.forEach(x=>{
      try {
        x.term.options.cursorStyle = termCursorStyle;
        x.term.options.cursorBlink = termCursorBlink;
        if (refresh !== false) x.term.refresh(0, Math.max(0, x.term.rows - 1));
      } catch(e){}
    });
  });
}
function loadThemeExtras(){
  applyAccent();
  applyUiRadius();
  applyUiDensity();
  syncAccentUi();
  syncRadiusUi();
  syncDensityUi();
  syncTermCursorUi();
}
function loadWallpaper(){
  try {
    wallpaperData = localStorage.getItem(WALLPAPER_KEY) || '';
    wallpaperName = localStorage.getItem(WALLPAPER_NAME_KEY) || '';
  } catch(e){ wallpaperData = ''; wallpaperName = ''; }
  if (wallpaperData && !/^data:image\//.test(wallpaperData)){ wallpaperData = ''; wallpaperName = ''; }
  if (!wallpaperData) wallpaperName = '';
  applyWallpaperLayer();
}
function applyTheme(t){
  document.documentElement.dataset.theme = t;
  applyAccent();
  applyGlassAlpha(false);
  applyWallpaperLayer();
  renderTabs();
  sessions.forEach(s=>{
    try {
      if (!s.term) return;
      s.term.options.theme = (t === 'light' ? XTERM_LIGHT : (t === 'glass' ? XTERM_GLASS : XTERM_DARK));
      s.term.refresh(0, Math.max(0, s.term.rows - 1));
    } catch(e){}
  });
  setTimeout(()=>{ safeFit(active); }, 30);
  try { fetch('/win/theme?dark=' + (t === 'light' ? '0' : '1')); } catch(e){}
  syncThemeChoices();
  updateThemeButton();
}
function setThemeMode(mode, save){
  themeMode = (mode === 'system' || mode === 'light' || mode === 'glass' || mode === 'dark') ? mode : 'dark';
  if (save !== false) localStorage.setItem(THEME_KEY, themeMode);
  applyTheme(resolvedTheme(themeMode));
  syncThemeChoices();
  updateThemeButton();
}
 
const UI_LANG_KEY = 'sshlink.lang';
const UI_LANGS = ['zh-Hans', 'zh-Hant', 'en'];
let uiLang = 'zh-Hans';
try {
  const savedLang = localStorage.getItem(UI_LANG_KEY) || 'zh-Hans';
  uiLang = UI_LANGS.includes(savedLang) ? savedLang : 'zh-Hans';
} catch(e){}
const EN_UI = {
  '设置':'Settings','系统':'System','快捷':'Shortcuts','主题':'Theme','仓库':'Vault','代理':'Proxy','语言':'Language','关于':'About',
  '主机':'Host','端口':'Port','用户':'User','密码':'Password','私钥':'Key','保存':'Save','＋ 新会话':'＋ New session','连接':'Connect','断开':'Disconnect','取消':'Cancel',
  '主题模式':'Theme mode','深色':'Dark','浅色':'Light','毛玻璃':'Frosted','跟随系统':'System',
  '强调色':'Accent','界面圆角':'Corner radius','界面密度':'UI density','紧凑':'Compact','标准':'Standard','宽松':'Comfortable',
  '终端':'Terminal','终端字号':'Terminal font size','光标样式':'Cursor style','竖线':'Bar','方块':'Block','下划线':'Underline','光标闪烁':'Blink cursor',
  '背景':'Background','面板透明度':'Panel opacity','背景壁纸':'Background wallpaper','选择图片':'Choose image','恢复纯色':'Reset to solid','纯色磨砂（默认）':'Solid frosted (default)','纯色磨砂':'Solid frosted',
  '下载保存':'Downloads','下载根目录':'Download folder','浏览…':'Browse…','系统默认':'System default','按 IP 建立子文件夹':'Subfolder by IP','按时间戳建立子文件夹':'Subfolder by timestamp','每次下载前询问保存目录':'Ask before each download','下次保存示例':'Next save example',
  '卡片排序':'Card order','自定义排序':'Custom order','按添加日期':'Date added','按最后打开时间':'Last opened',
  '初始化':'Reset','初始化 ONLYLINK':'Reset ONLYLINK',
  '仓库密码':'Vault password','保护已保存卡片的密码':'Protect saved card passwords','修改密码':'Change password','加密备份':'Encrypted backup','导出 / 导入全部数据':'Export / import all data','导出备份':'Export backup','导入备份':'Import backup','尚未导出或导入备份':'No backup exported or imported yet',
  '本地接口':'Local API','允许 AI 与脚本读取本程序信息':'Allow AI and scripts to read app information','接口地址':'Endpoint','访问令牌':'Access token','复制地址':'Copy URL','复制令牌':'Copy token','重置令牌':'Rotate token',
  '权限范围':'Permissions','SSH 会话':'SSH sessions','串口会话':'Serial sessions','查看信息':'View info','发送命令':'Send command','断开连接':'Disconnect','重新连接':'Reconnect','新建卡片':'New card','打开卡片':'Open card','删除卡片':'Delete card','重置卡片密码':'Reset card password','发送指令':'Send command','关闭串口':'Close port','ADB 操作':'ADB operations','Shell 命令':'Shell commands','应用管理':'App management','文件管理':'File management','进程管理':'Process management','按键输入':'Key input','截图':'Screenshot','重启关机':'Reboot / power','分区备份':'Partition backup','投屏控制':'Screen control','录屏':'Screen recording',
  '接口一览':'API overview','一键复制':'Copy all',
  '快捷方式':'Shortcuts','恢复默认':'Reset defaults','界面语言':'Interface language','简体中文':'Chinese (Simplified)','中文繁體':'Chinese (Traditional)',
  '开发者':'Developer','功能实现':'Implemented by','添加会话':'Add session','管理':'Manage','编辑':'Edit','删除':'Delete','打开':'Open','关闭':'Close','重试':'Retry','刷新':'Refresh','清空':'Clear','选择':'Choose','游客访问':'Guest access','保存配置':'Save config',
  '串口':'Serial','未设置':'Not set','未备注':'No note','代理':'Proxy','私钥':'Private key',
  '会话':'Sessions','暂无 SSH 会话':'No SSH sessions yet','暂无串口会话':'No serial sessions yet','点击「添加会话」保存一台服务器':'Click “Add session” to save a server','点击「添加会话」保存一个串口':'Click “Add session” to save a serial port',
  '断开串口':'Close serial','重新连接串口':'Reconnect serial','发送':'Send','粘贴':'Paste','复制':'Copy','全选':'Select all','查找':'Find','设置':'Settings'
};
Object.assign(EN_UI, {
  '新建会话':'New session','打开会话':'Open session','删除会话':'Delete session','重置密码':'Reset password','清空日志':'Clear log','串口清空日志':'Serial log clear',
  '点「浏览…」可直接选择保存目录，无需手动输入路径。':'Use Browse… to pick a download folder; manual paths are optional.',
  '「自定义排序」可直接拖拽卡片调整顺序；其余两种方式按时间从新到旧自动排序，拖拽排序暂停。':'Custom order: drag cards to reorder. Time-based modes sort newest first and pause dragging.',
  '清除会话卡片、设置、密码校验和缓存，恢复到首次运行状态；不会删除程序文件和日志。':'Clears saved sessions, settings, credential checks, and cache. Program files and logs are preserved.',
  '查看已保存卡片密码前需验证；临时会话无需验证。API 永远不能读取已保存密码。':'Saved credentials require vault verification; guest sessions do not. The API can never read stored passwords.',
  '包含 SSH 会话及已记住的密码、串口配置、快捷命令、下载与代理设置。备份文件使用仓库密码加密，不再单独设置备份密码。':'Includes SSH sessions and remembered passwords, serial profiles, shortcuts, download and proxy settings. Backups use the vault password; no separate backup password.',
  '导出时自动沿用仓库密码；导入旧备份时，输入那份备份导出时使用的密码。':'Exports reuse the vault password. For older backups, enter the password used when they were created.',
  '导入会覆盖本机当前的会话与设置；仓库密码本身不会被覆盖。':'Import replaces local sessions and settings; the vault password is retained.',
  '仅绑定回环地址 127.0.0.1，不对外网开放。':'Binds to loopback 127.0.0.1 only; no external access.',
  '认证：X-Api-Token 请求头或 ?token=；动作异步执行，回执保留在 recent。POST /api/adb/exec 为同步完整 ADB 操作，需 ADB「查看信息」，并按操作需要对应的 ADB 操作权限（Shell 命令 / 应用管理 / 文件管理 / 进程管理 / 按键输入 / 截图 / 重启关机 / 分区备份 / 投屏控制 / 录屏）；连接与断开需要「连接设备 / 断开连接」。响应不含已保存凭据。':'Auth: X-Api-Token header or ?token=. Actions run asynchronously; results stay in recent. POST /api/adb/exec runs full ADB operations synchronously and requires ADB View info plus the matching ADB operation permission (Shell commands / App management / File management / Process management / Key input / Screenshot / Reboot / Partition backup / Screen control / Screen recording); connect and disconnect require Connect device / Disconnect. Responses never expose stored credentials.',
  '包含地址、令牌、权限和接口说明，可直接粘贴给 AI':'Includes endpoint, token, permissions, and API reference for AI clients.',
  '完整状态：会话、终端片段、串口、ADB 设备、卡片（按已授权类型过滤）':'Full state: sessions, terminal excerpts, serial status, ADB devices, and cards filtered by granted scopes.',
  'ADB 完整操作列表、参数说明与所需权限':'Full ADB action list, parameters, and required permissions',
  '完整 ADB 操作：Shell 命令 / 应用禁用启用与卸载安装 / 文件管理 / 进程管理 / 输入 / 截图 / 重启 / 分区备份 / 投屏 / 录屏':'Full ADB operations: shell commands, app disable/enable/install/uninstall, files, processes, input, screenshots, reboot, partition backup, screen mirroring, screen recording',
  '会话列表':'Session list','串口状态与端口':'Serial status and ports','ADB 已保存设备与在线设备':'Saved and online ADB devices','指定 SSH / 串口 / ADB Shell 会话的终端文本':'Terminal text for an SSH, serial, or ADB Shell session',
  '待执行动作与最近回执':'Pending actions and recent results',
  '发送命令 / 串口发指令 / ADB 连接与断开 / 清空串口日志 / 断开 / 重新连接 / 新建会话 / 打开会话 / 删除会话 / 重置密码':'Send command / serial data / ADB connect and disconnect / clear serial log / disconnect / reconnect / create, open, delete session / reset password',
  'MCP 地址':'MCP endpoint','复制 MCP 配置':'Copy MCP config',
  'MCP 与 REST 共用令牌；工具覆盖状态、终端、SSH / 串口 / ADB 控制、完整 ADB 操作（Shell / 应用 / 文件 / 截图 / 重启 / 投屏 / 录屏等）、会话管理与密码重置。':'MCP shares the REST token. Tools cover state, terminal, SSH / serial / ADB control, full ADB operations (shell, apps, files, screenshots, reboot, screen mirroring, recording), session management, and password reset.',
  'ADB 设备':'ADB devices','连接设备':'Connect device',
  '键盘快捷键':'Keyboard shortcuts','复制选中内容':'Copy selection',
  '终端有选区时复制；无选区时 Ctrl+C 仍发送到会话':'Copies the terminal selection; with no selection, Ctrl+C is sent to the session.',
  '粘贴剪贴板':'Paste clipboard','SSH / 串口终端都可用，右键同样直接粘贴':'Works in SSH and serial terminals; right-click also pastes.',
  '复制全部终端内容':'Copy entire terminal','不受选区限制，复制当前终端缓冲区':'Copies the full terminal buffer regardless of selection.',
  '在终端中查找':'Find in terminal','打开终端搜索栏，Enter 下一个、Shift+Enter 上一个':'Opens terminal search; Enter next, Shift+Enter previous.',
  '全选终端内容':'Select all terminal text','选中当前终端缓冲区':'Selects the entire terminal buffer.',
  '清屏':'Clear screen','SSH 发送清屏；串口清空本地显示':'SSH sends clear; serial clears the local display.',
  '打开 SSH / 串口新建窗口':'Opens the SSH / serial creation dialog.','关闭当前会话':'Close current session',
  '关闭当前标签，不影响已保存配置':'Closes the tab; saved profiles are unaffected.','下一个会话':'Next session',
  '按标签顺序切换会话':'Switches to the next tab.','上一个会话':'Previous session',
  '点击右侧输入框后按下新的组合键即可修改；':'Click the input on the right and press a new combination; ',
  '取消，':'Esc to cancel, ','恢复该项默认。快捷键需包含 Ctrl / Alt / Shift 或为 F1–F12。':'Backspace to restore the default. Shortcuts require Ctrl / Alt / Shift or F1–F12.',
  '修改后立即生效并保存在本机。':'Changes apply immediately and are stored locally.',
  '毛玻璃模式使用半透明面板；背景壁纸只在该模式下显示。':'Frosted mode uses translucent panels; wallpapers appear only in this mode.',
  '用于按钮、焦点、连接状态和终端滚动条':'Applied to buttons, focus states, connection status, and terminal scrollbars.',
  '跟随主题':'Follow theme','自动':'Auto','自定义':'Custom',
  '统一调整卡片、弹窗、输入框和按钮的圆角，连接状态胶囊保持原样。':'Adjusts corner radius for cards, dialogs, inputs, and buttons; status pills stay unchanged.',
  '只调整卡片与设置项的垂直间距，不改变控件高度和终端字号。':'Adjusts vertical spacing only; control heights and terminal font size are unchanged.',
  '同时作用于 SSH 与 COM 终端，修改后立即生效。':'Applies to both SSH and COM terminals immediately.',
  '越高越透，背景壁纸越清晰':'Higher values increase transparency and reveal more of the wallpaper.',
  '只影响毛玻璃模式；会同步调整面板、卡片、菜单、弹窗和终端的透光程度。':'Frosted mode only; adjusts panel, card, menu, dialog, and terminal translucency.',
  '支持 JPG / PNG / WebP。图片会压缩后保存在本机，不会上传。':'Supports JPG / PNG / WebP. Images are compressed and stored locally; never uploaded.',
  '切换后立即生效并保存在本机。终端输出和会话备注不会被翻译。':'Applies immediately and is stored locally. Terminal output and session notes are not translated.',
  'SSH / 串口一体化桌面终端':'Integrated SSH / serial desktop terminal','豆包 AI':'Doubao AI',
  '本工具仅供学习交流使用，仍在持续完善；欢迎反馈使用中的问题与建议。':'For learning and evaluation; actively improving. Feedback is welcome.',
  '代理服务器':'Proxy server','类型':'Type','不使用代理':'No proxy','服务器':'Server','用户名':'Username','测试':'Test',
  '支持 HTTP CONNECT 和 SOCKS5；只有会话开启「加速访问」时才会使用。':'Supports HTTP CONNECT and SOCKS5; used only when a session enables accelerated access.',
  '目录':'Directories','历史':'History','当前目录':'Current directory','↑ 上传':'↑ Upload','↻ 刷新':'↻ Refresh','⇄ 跟随':'⇄ Follow',
  '名称':'Name','大小':'Size','修改日期':'Modified','权限':'Permissions','运行时长':'Uptime','架构':'Architecture','内核':'Kernel','指纹':'Fingerprint',
  '平均使用率':'Average usage','内存':'Memory','网络':'Network','磁盘':'Disk','进程':'Processes','命令':'Command','已连接':'Connected','未连接':'Disconnected',
  '连接中':'Connecting','正在连接':'Connecting','就绪':'Ready','空闲':'Idle','简':'S','繁':'T'
});
Object.assign(EN_UI, {
  '外观':'Appearance','最小化':'Minimize','最小化到托盘':'Minimize to tray','最大化 / 还原':'Maximize / Restore','IP 或 域名':'Host or IP','选择主机':'Select host',
  '会话管理':'Session manager','暂无串口配置':'No serial profiles','留空则使用私钥':'Leave blank to use a private key','显示密码':'Show password',
  '选择本地私钥文件':'Choose a local private key file','保存当前会话的主机、端口、用户名和密码 / 私钥到会话卡片':'Save this host, port, user, and password / key to the session card',
  '新建会话：填写主机后点击连接':'New session: enter a host, then connect',
  '波特率':'Baud rate','常用波特率':'Common baud rates','数据格式':'Data format','常用数据格式':'Common data formats','编码':'Encoding','常用编码':'Common encodings',
  '行尾':'Line ending','常用行尾':'Common line endings','HEX 发送与显示':'HEX send and display','在接收数据前显示时间戳':'Timestamp received data','时间戳':'Timestamp',
  '发送时在终端显示本地回显':'Local echo while sending','回显':'Echo','按固定间隔循环发送同一段内容':'Repeat the same payload at a fixed interval','定时':'Interval send',
  '周期发送':'Periodic send','已停止':'Stopped','间隔':'Interval','要循环发送的内容':'Payload to repeat','开始':'Start','停止':'Stop',
  '保存当前串口参数':'Save serial parameters','保存当前串口配置':'Save serial configuration','新建串口会话：添加一条新的串口配置':'New serial session: add a serial profile',
  'SSH 终端':'SSH terminal','展开目录':'Expand directories','收起全部目录':'Collapse all directories','刷新目录树（保留已展开目录）':'Refresh the tree and keep expanded folders',
  '收起目录面板':'Hide tree panel','当前串口':'Current serial','串口连接状态':'Serial status','本机串口':'Local serial ports','扫描端口':'Scan ports',
  '串口直接显示在当前 SSH 标签内，切换 SSH 终端不会断开串口。':'Serial data is shown inside the current SSH tab; switching SSH tabs does not close the port.',
  '日志':'Log','未生成日志文件':'No log file yet','选择日志保存目录':'Choose log folder','打开日志保存目录':'Open log folder','清空当前日志':'Clear current log',
  '连接后显示远端目录结构':'Remote directory tree after connection','回到顶部':'Back to top','跳到末尾':'Jump to end','文件传输':'File transfer',
  '拖动调整目录宽度':'Drag to resize the tree','SSH 连接延迟':'SSH latency','复制选中内容；未选中时复制全部（Ctrl+C）':'Copy selection, or the full buffer when nothing is selected (Ctrl+C)',
  '在终端中查找…':'Find in terminal…','上一个':'Previous','下一个':'Next','正在连接…':'Connecting…',
  '双击卡片连接 · 按住拖动可调整排序':'Double-click to connect; drag to reorder',
  '正在检测 VPS 状态':'Checking VPS status',
  '快捷命令':'Quick commands','管理快捷命令':'Manage quick commands','＋ 添加':'＋ Add','序号':'#','备注':'Note',
  '查看实时进程与负载':'Show live processes and load','查看磁盘空间使用率':'Show disk usage','查看内存使用量':'Show memory usage','查看当前目录详情':'List the current directory',
  '查看运行时间与负载':'Show uptime and load','查看 Nginx 服务状态':'Show Nginx service status','查看 CPU 占用最高进程':'Show top CPU processes',
  '查看各目录占用并排序':'Show directory usage, sorted','查看监听端口与进程':'Show listening ports and processes','查看最近系统日志':'Show recent system logs',
  '查看最近 50 条内核日志':'Show the last 50 kernel messages',
  '历史命令':'Command history','输入命令，Enter 执行':'Enter a command; press Enter to run','查看历史命令':'Show command history',
  '展开快捷命令':'Show quick commands','回到当前 SSH 终端':'Return to the current SSH terminal','串口设置':'Serial settings',
  '输入要发送的数据，Enter 发送':'Enter data; press Enter to send','发送行尾':'Send line ending','无行尾':'No line ending',
  '文件':'Files','全屏编辑（Esc 退出）':'Full-screen editor (Esc to exit)','全屏':'Full screen','关闭当前文件':'Close current file',
  '双击文件列表中的文件以预览':'Double-click a file to preview','双击文件行可预览 / 编辑':'Double-click a file row to preview / edit',
  '拖动调整当前目录高度':'Drag to resize the current directory','当前目录路径，输入后回车跳转':'Current path; press Enter to navigate',
  '已选 0 项':'0 selected','筛选名称…':'Filter by name…','上传文件（也可直接拖拽到列表）':'Upload files, or drag them into the list',
  '刷新当前目录':'Refresh current directory','当前目录跟随左侧目录':'Follow the selected tree directory','全选当前列表':'Select all in the list',
  '尚未读取目录':'Directory not loaded','松开鼠标即可上传到当前目录':'Release to upload to the current directory','0 项':'0 items',
  '展开每核心使用率':'Show per-core usage','— 核':'— cores','每核心使用率':'Per-core usage','显示其他网络接口':'Show other interfaces',
  '立即刷新进程与指标':'Refresh processes and metrics now','点击切换 CPU 占用升序 / 倒序':'Toggle CPU usage sort order',
  '点击切换内存占用升序 / 倒序':'Toggle memory usage sort order','连接状态':'Connection status','连接失败':'Connection failed','复制错误':'Copy error'
});
Object.assign(EN_UI, {
  '重命名':'Rename','确定':'OK','新建文件夹':'New folder','文件夹名称':'Folder name','创建':'Create','属性':'Properties','路径':'Path','修改时间':'Modified',
  '当前权限':'Current permissions','修改权限（八进制，如 644 / 755）':'Permissions (octal, e.g. 644 / 755)',
  '读':'Read','写':'Write','执行':'Execute','所有者':'Owner','所有者 读':'Owner read','所有者 写':'Owner write','所有者 执行':'Owner execute',
  '用户组':'Group','用户组 读':'Group read','用户组 写':'Group write','用户组 执行':'Group execute','其他':'Other','其他 读':'Other read','其他 写':'Other write','其他 执行':'Other execute',
  '应用':'Apply','留空则使用 IP 地址':'Leave blank to use the IP address','SSH 登录密码（可选）':'SSH password (optional)','选择私钥文件':'Choose private key file',
  '改用密码':'Use password','加速访问':'Accelerated access','记住密码':'Remember password','留空则不显示备注':'Leave blank for no note',
  '选择串口':'Select serial port','重新扫描本机串口':'Rescan local serial ports','扫描':'Scan','扫描结果':'Scan results','暂无扫描结果，请点击「扫描」':'No scan results yet. Click Scan to search.','数据位':'Data bits','校验':'Parity','无':'None','奇':'Odd','偶':'Even',
  '停止位':'Stop bits','流控':'Flow control','HEX 发送/显示':'HEX send / display','显示时间戳':'Timestamp','本地回显':'Local echo','测试连接':'Test connection',
  '游客访问：直接打开会话，不写入会话列表，关闭窗口后不保留连接信息':'Guest access: open a session without adding it to the list or retaining connection details after closing.',
  '连接串口':'Connect serial','HEX 发送 / 显示':'HEX send / display',
  '串口直接使用本机 COM 端口，参数需与设备一致；同一端口同时只能被一个程序占用。':'Uses a local COM port. Parameters must match the device; a port can be opened by only one application at a time.',
  '正在扫描本机串口…':'Scanning local serial ports…','删除选中':'Delete selected','留空使用系统下载目录':'Leave blank to use the system Downloads folder','串口已打开':'Serial port opened','未发现串口':'No serial ports','未发现串口，请检查设备连接或驱动。':'No serial ports. Check the device connection or driver.',
  '卡片排序方式':'Card order','开启 / 关闭本地接口':'Enable / disable the local API','点击后按下新的组合键':'Click, then press a new key combination',
  '青绿':'Teal','湖蓝':'Lake blue','雾紫':'Mist purple','琥珀':'Amber','珊瑚':'Coral','自定义强调色':'Custom accent color','终端光标样式':'Terminal cursor style','毛玻璃面板透明度':'Frosted panel opacity',
  '代理类型':'Proxy type','代理服务器 IP 或域名':'Proxy host or IP','可选':'Optional','选择保存目录':'Choose download folder','保存到本机目录':'Save to a local folder',
  '目录不存在会自动创建。':'The folder is created if it does not exist.','保存并下载':'Save and download','文件有未保存的修改':'Unsaved changes',
  '关闭后会丢失本文件未保存的内容。':'Closing will discard unsaved changes.','不保存':'Discard','保存并关闭':'Save and close',
  '设定仓库密码':'Set vault password',
  '新仓库密码':'New vault password','至少 6 位':'At least 6 characters','确认新密码':'Confirm new password','再次输入新密码':'Re-enter the new password','设定密码':'Set password',
  '输入这份备份导出时使用的密码。新版备份沿用仓库密码，旧备份使用当时的备份密码。':'Enter the password used when this backup was created. New backups use the vault password; older backups use their original backup password.',
  '备份密码':'Backup password','输入备份密码':'Enter backup password','确认密码':'Confirm password','再次输入备份密码':'Re-enter backup password',
  '备份密码只用于解密这份文件，不会保存到本机。':'The backup password is used only to decrypt this file and is not stored locally.',
  '解密并导入':'Decrypt and import','确认操作':'Confirm action','此操作不可撤销。':'This action cannot be undone.',
  '关闭应用':'Close application','确定要关闭吗？':'Close ONLYLINK?','当前所有远程连接将会断开。':'All remote connections will be closed.','退出':'Exit',
  '文件已存在':'File already exists','目标目录中已有同名文件':'A file with the same name already exists in the destination.','请选择如何处理这个文件。':'Choose how to handle this file.',
  '取消上传':'Cancel upload','跳过':'Skip','覆盖':'Overwrite','拖动调整选中起点':'Drag to set the selection start','拖动调整选中终点':'Drag to set the selection end',
  '连接':'Connect','断开':'Disconnect','取消':'Cancel','保存配置':'Save config','添加会话':'Add session','编辑会话':'Edit session','添加串口':'Add serial','编辑串口':'Edit serial'
});
if (window.ONLYLINK_ADB_I18N && window.ONLYLINK_ADB_I18N.en){
  Object.assign(EN_UI, window.ONLYLINK_ADB_I18N.en);
}
Object.assign(EN_UI, {
  '无':'None','奇':'Odd','偶':'Even','无行尾':'No line ending','不限速':'Unlimited','限速':'Speed limit','SFTP 传输限速':'SFTP speed limit',
  'SFTP 传输限速（同时对上传与下载生效）':'SFTP speed limit (applies to both upload and download)',
  '转发':'Forward','跳板':'Jump host','线路':'Lines','线路控制':'Line control','发送 Break':'Send Break',
  'DTR / RTS 默认输出高电平，Break 会拉低 TX 约 200ms；信号灯随串口实时刷新。':'DTR / RTS output high by default; Break pulls TX low for about 200 ms. Signal lamps update in real time with the serial port.',
  'DTR / RTS / Break 与信号线状态':'DTR / RTS / Break and signal line status','发送约 200ms 的 Break 信号':'Send an approximately 200 ms Break signal',
  '协议':'Protocol','串口协议':'Serial protocol','模式':'Mode','从站':'Slave','功能':'Function','地址':'Address','数量':'Quantity','超时 ms':'Timeout (ms)','写入数值':'Value to write',
  'XMODEM 发送':'XMODEM send','XMODEM 接收':'XMODEM receive','YMODEM 发送':'YMODEM send','YMODEM 接收':'YMODEM receive',
  '03 读保持寄存器':'03 Read holding registers','04 读输入寄存器':'04 Read input registers','01 读线圈':'01 Read coils','02 读离散输入':'02 Read discrete inputs',
  '06 写单个寄存器':'06 Write single register','16 写多个寄存器':'16 Write multiple registers',
  '多口':'Ports','多串口监控':'Multi-port serial monitor','暂停':'Pause','同步':'Sync','多会话同步输入':'Multi-session sync input','清空目标':'Clear targets',
  '触发':'Triggers','终端输出触发器':'Terminal output triggers','会话输出中出现匹配内容时自动发送指定文本；每条规则有 1 秒防重复触发间隔。':'Automatically sends text when a session output matches; each rule has a 1-second cooldown.',
  '适用会话':'Applies to','全部会话':'All sessions','串口':'Serial','匹配文本':'Match text','正则':'Regex','自动发送':'Auto-send','回车':'Enter','添加':'Add',
  '工作流':'Workflow','图形化批量工作流':'Visual batch workflow','串口 COM':'Serial COM',
  'SSH 分区：只向选中的 SSH 终端会话发送命令，与串口、ADB 工作流互不混用。':'SSH section: sends commands only to selected SSH sessions; kept separate from serial and ADB workflows.',
  '目标会话':'Target sessions','执行步骤':'Steps','＋ 添加步骤':'＋ Add step','装 APK':'Install APK','改分辨率':'Set resolution','导出日志':'Export log',
  '编辑命令脚本':'Edit command script','支持多行脚本；执行时逐行发送，空行自动忽略。':'Supports multi-line scripts; sent line by line with blank lines ignored.',
  '＋ 新建脚本':'＋ New script','新建脚本':'New script','脚本内容（Shell）':'Script (Shell)','留空则采用默认的脚本名称':'Leave blank for the default script name',
  '预设脚本':'Preset scripts','预设命令':'Preset commands','还没有预设，点右上角「＋ 添加」创建命令或脚本':'No presets yet. Click “＋ Add” in the top-right to create a command or script.',
  '批量':'Batch','内容':'Content','排序':'Sort','打开预设脚本管理':'Open preset script manager',
  'ADB 批量任务':'ADB batch task','多设备批量任务':'Batch tasks for multiple devices','批量任务':'Batch tasks','在线设备':'Online devices','0 台':'0 devices','任务类型':'Task type',
  '执行 Shell 命令':'Run shell command','安装 APK':'Install APK','卸载应用':'Uninstall app','推送文件':'Push file','截图到电脑':'Screenshot to PC','录屏到电脑':'Screen record to PC',
  'APK 文件':'APK file','本地文件':'Local file','录制时长（秒）':'Recording duration (seconds)','开始执行':'Run',
  'SSH 端口转发':'SSH port forwarding','SSH 本地端口转发':'SSH local port forwarding',
  '将本机 127.0.0.1:本地端口 的流量通过当前 SSH 连接转发到目标主机端口（等效 ssh -L）。':'Forward traffic from local 127.0.0.1:local-port through the current SSH connection to the target host port (equivalent to ssh -L).',
  '转发方式':'Forwarding mode','本地转发（-L）':'Local forward (-L)','远程转发（-R）':'Remote forward (-R)','动态 SOCKS5（-D）':'Dynamic SOCKS5 (-D)',
  '本地端口':'Local port','目标主机':'Target host','目标端口':'Target port','远程监听地址':'Remote bind address','远程监听端口':'Remote bind port',
  '本机目标主机':'Local target host','本机目标端口':'Local target port','本地 SOCKS5 端口':'Local SOCKS5 port','暂无转发规则':'No forwarding rules','开始转发':'Start forwarding',
  'SSH 跳板机':'SSH jump host','SSH 跳板机（ProxyJump）':'SSH jump host (ProxyJump)',
  '先登录跳板机，再通过跳板机转发连接到目标主机（等效 ssh -J）。修改后重新连接生效。':'Log in to the jump host first, then forward through it to the target host (equivalent to ssh -J). Reconnect to apply changes.',
  '跳板主机':'Jump host','清除':'Clear','保存并应用':'Save & apply',
  '完整 ADB 操作：Shell 命令 / 应用禁用启用与卸载安装 / APK 签名与生成密钥 / 应用数据备份恢复 / 文件管理 / 进程管理 / 输入 / 截图 / 重启 / 分区备份与还原 / 投屏 / 录屏':'Full ADB operations: shell commands, app disable/enable/install/uninstall, APK signing and key generation, app data backup/restore, files, processes, input, screenshots, reboot, partition backup/restore, screen mirroring, screen recording',
  '认证：X-Api-Token 请求头或 ?token=；动作异步执行，回执保留在 recent。POST /api/adb/exec 为同步完整 ADB 操作，需 ADB「查看信息」，并按操作需要对应的 ADB 操作权限（Shell 命令 / 应用管理 / 文件管理 / 进程管理 / 按键输入 / 截图 / 重启关机 / 分区备份 / 投屏控制 / 录屏）；连接与断开需要「连接设备 / 断开连接」。分区还原、应用数据备份与恢复归「分区备份 / 还原」权限；APK 签名与生成密钥归「应用管理」权限（本机操作，无需设备在线）。响应不含已保存凭据。':'Auth: X-Api-Token header or ?token=. Actions run asynchronously; results stay in recent. POST /api/adb/exec runs full ADB operations synchronously and requires ADB View info plus the matching ADB operation permission (Shell commands / App management / File management / Process management / Key input / Screenshot / Reboot / Partition backup / Screen control / Screen recording); connect and disconnect require Connect device / Disconnect. Partition restore and app data backup/restore use Partition backup / restore; APK signing and key generation use App management (local operations, no device required). Responses never expose stored credentials.',
  'MCP 与 REST 共用令牌；工具覆盖状态、终端、SSH / 串口 / ADB 控制、完整 ADB 操作（Shell / 应用 / APK 签名与密钥 / 应用数据备份恢复 / 文件 / 截图 / 重启 / 分区还原 / 投屏 / 录屏等）、会话管理与密码重置。':'MCP shares the REST token. Tools cover state, terminal, SSH / serial / ADB control, full ADB operations (shell, apps, APK signing and keys, app data backup/restore, files, screenshots, reboot, partition restore, screen mirroring, recording, etc.), session management, and password reset.',
  '分区备份 / 还原':'Partition backup / restore',
  '点击右侧输入框后按下新的组合键即可修改；':'Click the input on the right and press a new combination; ',
  '取消，':'Esc to cancel, ','恢复该项默认。快捷键需包含':'Backspace to restore the default. Shortcuts require','或为':'or',
  '修改后立即生效并保存在本机':'Changes apply immediately and are stored locally',
  '串口会话里的「快捷」按钮：单击发送第一条，长按回到本页。命令支持':'The Quick button in serial sessions sends the first command on click and returns here on long-press. Commands support','这类写法。':' syntax.',
  '当前版本':'Current version','测试人员':'Tester','项目地址':'Project','版本更新':'Check for updates',
  '下载完成，请重启更新':'Download complete. Restart to update.','立即下载':'Download now',
  '隐藏离线设备':'Hide offline devices','当前目录跟随左侧目录（已开启）':'Follow the selected tree directory (enabled)',
  '查看本机所有串口与已打开会话':'View all local serial ports and open sessions','暂停终端显示（串口仍在后台接收）':'Pause terminal display (serial data is still received in the background)',
  '打开 COM14 串口':'Open COM14 serial port','打开 COM1 串口':'Open COM1 serial port','串口在线':'Serial online',
  '例如 8080':'e.g. 8080','默认 127.0.0.1':'Default 127.0.0.1','例如 80':'e.g. 80','例如 9000':'e.g. 9000','例如 22':'e.g. 22','例如 1080':'e.g. 1080',
  '例如 getprop ro.product.model':'e.g. getprop ro.product.model','APK 文件路径':'APK file path','例如 com.example.app':'e.g. com.example.app',
  '本地文件路径':'Local file path','例如 /sdcard/Download/':'e.g. /sdcard/Download/',
  '留空保存到 文档\\ONLYLINK\\adb-screenshots':'Leave blank to save to Documents\\ONLYLINK\\adb-screenshots',
  '默认 5 秒，最长 180 秒':'Default 5 s, max 180 s','留空保存到 视频\\ONLYLINK':'Leave blank to save to Videos\\ONLYLINK',
  '跳板机 IP 或 域名':'Jump host IP or domain','跳板机端口':'Jump host port','跳板机私钥路径（可选）':'Jump host key path (optional)',
  '例如 登录提示':'e.g. Login prompt','要监听的输出内容':'Output text to match','匹配后发送的内容':'Text to send on match','工作流分区':'Workflow section',
  '选择或输入本地文件':'Choose or enter a local file','留空保存到下载目录':'Leave blank to save to the Downloads folder','单值或逗号分隔，如 100,200':'Single value or comma-separated, e.g. 100,200'
});
Object.assign(EN_UI, {
  "隐藏密码": "Hide password",
  "查看已保存的会话密码": "View saved session passwords",
  "修改仓库密码": "Change vault password",
  "验证仓库密码": "Verify vault password",
  "当前密码": "Current password",
  "保存新密码": "Save new password",
  "验证": "Verify",
  "请输入新的仓库密码": "Enter a new vault password",
  "仓库密码至少需要": "Vault password must be at least",
  "位": "characters",
  "两次输入的新密码不一致": "New passwords do not match",
  "请输入当前仓库密码": "Enter the current vault password",
  "当前仓库密码不正确": "Current vault password is incorrect",
  "仓库密码已设定": "Vault password set",
  "仓库密码已修改": "Vault password changed",
  "仓库密码保存失败：": "Failed to save vault password: ",
  "未知错误": "Unknown error",
  "修改后请使用新密码验证。": "Use the new password to verify after changing.",
  "上次导入": "Last import",
  "上次导出": "Last export",
  "条": " items",
  "文件：": "File: ",
  "。输入这份备份导出时使用的密码；新版备份沿用仓库密码，旧备份使用当时的备份密码。": ". Enter the password used when this backup was exported; new backups use the vault password, while older backups use the backup password set at the time.",
  "输入这份备份的密码": "Enter the backup password",
  "请先验证仓库密码再导出": "Verify the vault password before exporting",
  "加密备份已导出：": "Encrypted backup exported: ",
  "导出失败：": "Export failed: ",
  "SSH LINK 加密备份": "SSH LINK encrypted backup",
  "请输入备份密码": "Enter the backup password",
  "备份密码至少需要": "Backup password must be at least",
  "两次输入的备份密码不一致": "Backup passwords do not match",
  "请先选择要导入的备份文件": "Select a backup file to import first",
  "导出中…": "Exporting…",
  "解密中…": "Decrypting…",
  "将用备份覆盖本机当前的会话、配置和设置。": "This will overwrite the current local sessions, configuration, and settings with the backup.",
  "备份时间：": "Backup time: ",
  "条 · 串口": " · serial ",
  "条。仓库密码不会被覆盖。": "). The vault password will not be overwritten.",
  "覆盖并导入": "Overwrite and import",
  "备份已导入，正在刷新界面…": "Backup imported. Refreshing…",
  "导入失败：": "Import failed: ",
  "数据格式错误": "Invalid data format",
  "备份密码错误，或文件已损坏": "Wrong backup password or corrupted file",
  "不是有效的 SSH LINK 加密备份": "Not a valid SSH LINK encrypted backup",
  "操作失败：": "Operation failed: ",
  "备份文件过大，无法导入": "Backup file is too large to import",
  "读取备份文件失败": "Failed to read backup file",
  "同时最多 8 个会话": "Up to 8 sessions at once",
  "› 正在连接 ADB Shell ·": "› Connecting to ADB Shell ·",
  "[ADB Shell 已退出]": "[ADB Shell exited]",
  "ADB Shell 连接已断开": "ADB Shell disconnected",
  "ADB Shell 连接已断开，点击右上角「连接」重新连接。": "ADB Shell disconnected. Click Connect in the top-right corner to reconnect.",
  "[已断开 ADB Shell]": "[ADB Shell disconnected]",
  "ADB 设备 ·": "ADB device ·",
  "· 双击复制会话": "· Double-click to duplicate session",
  "断开当前 ADB 设备": "Disconnect current ADB device",
  "断开当前 ADB Shell": "Disconnect current ADB Shell",
  "正在连接当前 ADB 设备": "Connecting to current ADB device",
  "正在连接当前 ADB Shell": "Connecting to current ADB Shell",
  "重新连接当前 ADB 设备": "Reconnect current ADB device",
  "重新连接当前 ADB Shell": "Reconnect current ADB Shell",
  "ADB 设备已离线": "ADB device offline",
  "ADB 设备已离线，点击右上角「连接」重新连接。": "ADB device offline. Click Connect in the top-right corner to reconnect.",
  "设备未授权": "Device unauthorized",
  "正在重新连接": "Reconnecting",
  "已重新连接": "Reconnected",
  "设备离线，无法连接": "Device offline; cannot connect",
  "断开 ADB 会话": "Disconnect ADB session",
  "确定断开": "Disconnect",
  "当前设备": "current device",
  "并关闭当前 ADB 设备会话？": " and close the current ADB device session?",
  "确定执行「": "Run “",
  "设备将通过系统电源服务正常关机。": "The device will shut down normally via the system power service.",
  "设备会立即断开 ADB 连接并": "The device will immediately disconnect ADB and ",
  "关机。": "shut down.",
  "重启。": "reboot.",
  "指令已发送": "Command sent",
  "执行失败": "Execution failed",
  "请通过 ADB Shell 标签执行终端命令": "Run terminal commands in the ADB Shell tab",
  "输入命令，Enter 发送到 ADB Shell": "Enter a command; press Enter to send to ADB Shell",
  "会话已关闭": "Session closed",
  "会话未连接，无法粘贴": "Session is not connected; cannot paste",
  "粘贴失败": "Paste failed",
  "剪贴板为空或不是文本": "Clipboard is empty or not text",
  "当前会话没有可复制内容": "Nothing to copy in this session",
  "请先选中要复制的内容": "Select the content to copy first",
  "复制选中": "Copy selection",
  "复制全部": "Copy all",
  "小時": " hours",
  "小时": " hours",
  "天": "d ",
  "分": "m",
  "URL 与连接地址": "URLs and connection addresses",
  "邮箱地址": "Email addresses",
  "分布式跟踪 ID": "Distributed trace IDs",
  "摘要与指纹": "Digests and fingerprints",
  "Git 提交 ID": "Git commit IDs",
  "MAC 地址": "MAC addresses",
  "IPv6 地址": "IPv6 addresses",
  "本地与监听地址": "Local and listen addresses",
  "IPv4 与 CIDR": "IPv4 and CIDR",
  "HTTP 5xx 服务端错误": "HTTP 5xx server errors",
  "HTTP 4xx 客户端错误": "HTTP 4xx client errors",
  "HTTP 2xx 成功": "HTTP 2xx success",
  "HTTP 3xx 重定向": "HTTP 3xx redirects",
  "HTTP 1xx 临时响应": "HTTP 1xx informational responses",
  "堆栈源码位置": "Stack source locations",
  "构建与容器配置": "Build and container configs",
  "服务单元名": "Service unit names",
  "内核与设备名": "Kernel and device names",
  "Git 分支引用": "Git branch references",
  "吞吐速率": "Throughput rates",
  "退出码失败": "Non-zero exit codes",
  "退出码成功": "Zero exit codes",
  "SQL 事务完成": "SQL commits",
  "SQL 事务回滚": "SQL rollbacks",
  "缓存命中": "Cache hits",
  "缓存未命中": "Cache misses",
  "资源指标字段": "Resource metric fields",
  "Kubernetes 对象字段": "Kubernetes object fields",
  "证书有效期字段": "Certificate validity fields",
  "对象检测关键字段": "Object detection key fields",
  "容器与 Kubernetes 故障": "Container and Kubernetes failures",
  "容器与任务等待状态": "Container and job wait states",
  "资源与存储故障": "Resource and storage failures",
  "认证与证书异常": "Authentication and certificate errors",
  "数据库异常": "Database errors",
  "系统严重故障": "Critical system failures",
  "严重错误与失败": "Severe errors and failures",
  "异常退出与不可用": "Abnormal exits and unavailable states",
  "警告与重试": "Warnings and retries",
  "正常运行与完成": "Normal operation and completion",
  "肯定状态": "Affirmative states",
  "否定状态": "Negative states",
  "日志 INFO": "Log INFO",
  "日志 NOTICE": "Log NOTICE",
  "日志 DEBUG": "Log DEBUG",
  "日志 TRACE": "Log TRACE",
  "文件权限": "File permissions",
  "Unix 完整路径": "Unix full paths",
  "Windows 与 UNC 路径": "Windows and UNC paths",
  "常见配置与源码文件": "Common config and source files",
  "隐藏配置文件": "Hidden config files",
  "归档与安装包": "Archives and packages",
  "语义版本": "Semantic versions",
  "网络设备接口": "Network device interfaces",
  "Linux 网络接口": "Linux network interfaces",
  "端口标记": "Port markers",
  "传输耗时": "Transfer durations",
  "容量与内存": "Capacity and memory",
  "百分比": "Percentages",
  "进程与线程 ID": "Process and thread IDs",
  "进程信号": "Process signals",
  "HTTP 请求方法": "HTTP request methods",
  "SSH 与网络命令": "SSH and network commands",
  "系统管理命令": "System administration commands",
  "Git 命令": "Git commands",
  "Docker 与 Kubernetes 命令": "Docker and Kubernetes commands",
  "软件包管理命令": "Package management commands",
  "数据库客户端": "Database clients",
  "进程与性能诊断命令": "Process and performance diagnostics",
  "文件与磁盘命令": "File and disk commands",
  "归档与校验命令": "Archive and checksum commands",
  "构建与测试命令": "Build and test commands",
  "云与基础设施命令": "Cloud and infrastructure commands",
  "会话与后台命令": "Session and background commands",
  "防火墙与安全命令": "Firewall and security commands",
  "DNS 记录类型": "DNS record types",
  "TCP 连接状态": "TCP connection states",
  "网络协议": "Network protocols",
  "文件变更提示": "File change indicators",
  "错误|失败|异常|拒绝访问|权限不足|连接超时|无法连接|磁盘已满|内存不足|认证失败": "Errors and failures in Chinese logs",
  "中文错误状态": "Chinese error states",
  "警告|告警|重试|已弃用|即将过期|等待中|降级|限流": "Warnings and retries in Chinese logs",
  "中文警告状态": "Chinese warning states",
  "成功|已完成|已连接|运行中|已启动|验证通过|健康检查通过": "Success states in Chinese logs",
  "中文成功状态": "Chinese success states",
  "布尔开关": "Boolean switches",
  "连接已断开": "Connection lost",
  "串口连接已断开": "Serial connection lost",
  "内核连接断开": "Kernel connection lost",
  "已中断": "Interrupted",
  "SSH 广播": "SSH broadcast",
  "（空消息）": "(empty message)",
  "正在握手": "Handshaking",
  "已自动重连": "Reconnected automatically",
  "端口转发失败": "Port forwarding failed",
  "端口转发已启动": "Port forwarding started",
  "已保存到": "Saved to ",
  "正在打开": "Opening",
  "打开失败": "Failed to open",
  "加密：": "Encryption: ",
  "⚠ 与上次记录的主机指纹不一致，可能存在中间人攻击": "⚠ Host fingerprint differs from the previous record; possible man-in-the-middle attack",
  "点击复制完整指纹": "Click to copy full fingerprint",
  "主机指纹已变化：": "Host fingerprint changed: ",
  "，可能存在中间人攻击，请核对后再操作": ". Possible man-in-the-middle attack; verify before continuing",
  "重新打开串口": "Reopen serial port",
  "打开串口": "Open serial port",
  "继续": "Continue",
  "继续显示并回放缓存输出": "Continue showing and replay buffered output",
  "请先选择串口会话": "Select a serial session first",
  "请先连接串口": "Connect the serial port first",
  "已暂停终端显示，串口仍在后台接收": "Terminal display paused; serial data is still received in the background",
  "已继续显示串口输出": "Resumed serial output display",
  "串口未连接": "Serial port not connected",
  "已连接，关闭开关会断开串口": "Connected; turning this off disconnects the serial port",
  "正在打开串口…": "Opening serial port…",
  "打开失败，可关闭再打开重试": "Failed to open; turn off and on again to retry",
  "已断开，打开开关后连接串口": "Disconnected; turn on to connect the serial port",
  "点击复制完整路径：": "Click to copy full path: ",
  "尚未生成日志文件": "No log file generated yet",
  "输入 HEX 字节，如 01 03 00 00": "Enter HEX bytes, e.g. 01 03 00 00",
  "正在打开串口": "Opening serial port",
  "● 串口已打开": "● Serial port opened",
  "● 串口已自动重新连接，继续接收输出": "● Serial port reconnected automatically; receiving output",
  "串口已自动重连": "Serial port reconnected automatically",
  "串口打开失败": "Failed to open serial port",
  "· 等待串口上线后自动重连…": "· Waiting for the serial port to reconnect…",
  "串口已关闭": "Serial port closed",
  "请先打开串口": "Open the serial port first",
  "串口连接未就绪": "Serial connection not ready",
  "HEX 字节个数必须为偶数": "HEX byte count must be even",
  "运行中 ·": "Running ·",
  "周期发送运行中，点击暂停": "Periodic send running; click to pause",
  "周期发送已停止": "Periodic send stopped",
  "请先打开一个串口会话": "Open a serial session first",
  "串口尚未连接": "Serial port not connected yet",
  "间隔需在 50ms 到 3600000ms 之间": "Interval must be between 50 ms and 3600000 ms",
  "请输入要循环发送的内容": "Enter the content to send repeatedly",
  "周期发送已开始（": "Periodic send started (",
  "运行中": "Running",
  "已传输": "Transferred ",
  "块": " blocks",
  "已接收": "Received ",
  "个文件": " files",
  "请求:": "Request: ",
  "协议传输完成": "Protocol transfer complete",
  "文件:": "File: ",
  "大小:": "Size: ",
  "字节)": " bytes)",
  "块数:": "Blocks: ",
  "目录:": "Directory: ",
  "数量:": "Quantity: ",
  "响应:": "Response: ",
  "寄存器:": "Register: ",
  "位:": "Bits: ",
  "值:": "Value: ",
  "写入:": "Write: ",
  "已取消协议操作": "Protocol operation canceled",
  "协议操作失败": "Protocol operation failed",
  "请先打开串口会话": "Open a serial session first",
  "请选择要发送的文件": "Select a file to send",
  "正在执行": "Running",
  "串口设备": "Serial device",
  "已关闭": "Closed",
  "未打开": "Not open",
  "个 · 已打开会话": " · open sessions",
  "个": " ",
  "\\r · 老式 Mac": "CR · Old Mac",
  "等待串口上线后自动重连…": "Waiting for the serial port to reconnect…",
  "· 日志目录": "· Log folder",
  "串口扫描失败，可在串口设置中手动输入。": "Serial scan failed; enter the port manually in serial settings.",
  "无校验": "No parity",
  "奇校验": "Odd parity",
  "偶校验": "Even parity",
  "Mark 校验": "Mark parity",
  "Space 校验": "Space parity",
  "不启用流控": "No flow control",
  "硬件 RTS/CTS 握手": "Hardware RTS/CTS handshake",
  "软件 XON/XOFF 握手": "Software XON/XOFF handshake",
  "Unicode 通用": "Unicode",
  "纯英文": "ASCII",
  "西欧字符": "Western European",
  "自定义编码": "Custom encoding",
  "不追加": "None",
  "在当前标签打开串口": "Open serial in the current tab",
  "应用并重连": "Apply and reconnect",
  "发现": "Found",
  "个串口：": " serial ports:",
  "未发现串口；请检查设备连接，或手动输入 COM 端口": "No serial ports found; check the device connection or enter a COM port manually",
  "串口扫描失败，可手动输入 COM 端口": "Serial scan failed; enter a COM port manually",
  "串口名称应类似 COM3": "Serial port name should look like COM3",
  "波特率无效": "Invalid baud rate",
  "请先打开一个 SSH 会话，串口会直接显示在当前标签内": "Open an SSH session first; the serial port will open directly in the current tab",
  "— 串口已关闭 —": "— Serial port closed —",
  "正在重新打开串口": "Reopening serial port",
  "8 数据位 · 无校验 · 1 停止位": "8 data bits · no parity · 1 stop bit",
  "8 数据位 · 无校验 · 2 停止位": "8 data bits · no parity · 2 stop bits",
  "8 数据位 · 偶校验 · 1 停止位": "8 data bits · even parity · 1 stop bit",
  "8 数据位 · 奇校验 · 1 停止位": "8 data bits · odd parity · 1 stop bit",
  "7 数据位 · 偶校验 · 1 停止位": "7 data bits · even parity · 1 stop bit",
  "7 数据位 · 奇校验 · 1 停止位": "7 data bits · odd parity · 1 stop bit",
  "7 数据位 · 无校验 · 1 停止位": "7 data bits · no parity · 1 stop bit",
  "8 数据位 · Mark 校验 · 1 停止位": "8 data bits · mark parity · 1 stop bit",
  "8 数据位 · Space 校验 · 1 停止位": "8 data bits · space parity · 1 stop bit",
  "不追加任何字符": "Append nothing",
  "当前手动值": "Current manual value",
  "正在按新参数重连": "Reconnecting with new settings",
  "波特率需为 1–10000000": "Baud rate must be 1–10000000",
  "数据格式示例：8N1、8E1、7O1": "Examples: 8N1, 8E1, 7O1",
  "行尾可填 CRLF、LF、CR 或“无行尾”": "Line ending can be CRLF, LF, CR, or “None”",
  "检测到": "Detected ",
  "，正在自动重连": ", reconnecting automatically",
  "● 检测到": "● Detected ",
  "，正在自动重连…": ", reconnecting automatically…",
  "打开日志目录失败": "Failed to open log folder",
  "3 秒后自动重新连接 ...": "Reconnecting in 3 seconds ...",
  "正在重连 ...": "Reconnecting ...",
  "会话已结束": "Session ended",
  "按任意键重新连接": "Press any key to reconnect",
  "自动重连失败：代理配置不完整": "Auto-reconnect failed: proxy configuration incomplete",
  "重新连接失败：代理配置不完整": "Reconnect failed: proxy configuration incomplete",
  "正在建立新的 SSH 连接": "Establishing a new SSH connection",
  "连接已断开：主机端口不可达": "Disconnected: host port unreachable",
  "连接无响应，正在自动重连": "No response; reconnecting automatically",
  "SSH 往返延迟": "SSH round-trip latency",
  "断开当前会话": "Disconnect current session",
  "正在连接，点击可取消": "Connecting; click to cancel",
  "只有已连接的会话可以复制": "Only connected sessions can be duplicated",
  "请填写主机地址": "Enter a host address",
  "代理配置不完整，请先在「设置 → 代理」中填写服务器和端口": "Proxy configuration incomplete; enter server and port in Settings → Proxy first",
  "会话已断开": "Session disconnected",
  "── 已断开 · 标签已保留 ──": "── Disconnected · tab kept ──",
  "开始连接": "Start connection",
  "连接成功": "Connected",
  "错误信息已复制": "Error message copied",
  "已选择私钥：": "Key selected: ",
  "启动中": "Starting",
  "停止中": "Stopping",
  "远程": "Remote",
  "在远程主机监听端口，把连入的流量转发回本机目标端口（等效 ssh -R）。": "Listen on the remote host and forward incoming traffic to the local target port (equivalent to ssh -R).",
  "在本机监听 SOCKS5 代理端口，所有流量经当前 SSH 连接动态转发（等效 ssh -D）。": "Listen for a local SOCKS5 proxy and forward all traffic through the current SSH connection (equivalent to ssh -D).",
  "当前没有 SSH 会话": "No SSH session active",
  "请先连接 SSH 后再设置端口转发": "Connect SSH before setting up port forwarding",
  "SSH 会话未连接": "SSH session not connected",
  "请输入有效的远程监听端口": "Enter a valid remote bind port",
  "请输入有效的本机目标端口": "Enter a valid local target port",
  "请输入有效的 SOCKS5 端口": "Enter a valid SOCKS5 port",
  "请输入有效的本地端口": "Enter a valid local port",
  "请输入有效的目标端口": "Enter a valid target port",
  "正在启动…": "Starting…",
  "正在停止…": "Stopping…",
  "未命名脚本": "Untitled script",
  "脚本": "Script",
  "编辑脚本": "Edit script",
  "请填写脚本内容": "Enter script content",
  "脚本已保存": "Script saved",
  "脚本不存在": "Script not found",
  "请先连接 SSH 会话": "Connect an SSH session first",
  "已执行：": "Executed: ",
  "VPS 在线 ·": "VPS online ·",
  "VPS 离线 ·": "VPS offline ·",
  "正在检测串口状态": "Checking serial status",
  "串口在线 ·": "Serial online ·",
  "串口离线 ·": "Serial offline ·",
  "（本机未检测到该端口）": " (port not detected locally)",
  "显示离线设备": "Show offline devices",
  "· 按住拖动可调整排序": "· Hold and drag to reorder",
  "历史会话": "Session history",
  "当前没有可保存的会话": "No session available to save",
  "端口应为 1–65535": "Port must be 1–65535",
  "保存失败：会话信息不完整": "Save failed: incomplete session information",
  "会话卡片已更新": "Session card updated",
  "只会移除本机保存的会话记录，不会影响服务器上的任何数据。": "Only the locally saved session record is removed; no data on the server is affected.",
  "会话已删除": "Session deleted",
  "清空历史会话": "Clear session history",
  "清空后需重新添加会话和登录信息，此操作不可恢复。": "You will need to add sessions and login details again; this cannot be undone.",
  "历史会话已清空": "Session history cleared",
  "已用私钥，输入密码可切换": "Using private key; enter a password to switch",
  "串口配置已保存": "Serial configuration saved",
  "IP 或域名，编辑会话时可以直接修改": "IP or domain; editable when editing the session",
  "当前会话不支持串口": "The current session does not support serial",
  "当前没有可复制的主机指纹": "No host fingerprint to copy",
  "主机指纹已复制": "Host fingerprint copied",
  "Ctrl+C 中断": "Ctrl+C interrupt",
  "Ctrl+Z 挂起": "Ctrl+Z suspend",
  "还没有预设命令，长按进入预设命令设置": "No preset commands yet; long-press to manage presets",
  "单击发送：": "Click to send: ",
  "长按进入预设命令设置": "Long-press to manage preset commands",
  "还没有预设命令，点下方「添加」": "No preset commands yet; click Add below",
  "按住拖动调整顺序": "Hold and drag to reorder",
  "如 ^C 或 \\x03": "e.g. ^C or \\x03",
  "上移": "Move up",
  "下移": "Move down",
  "预设命令已保存": "Preset command saved",
  "还没有生成日志文件": "No log file generated yet",
  "选择日志目录失败": "Failed to select log folder",
  "已清空串口日志并清屏": "Serial log cleared and screen cleared",
  "串口未打开，已清屏；日志文件未改动": "Serial port not open; screen cleared, log file unchanged",
  "扫描完成，发现": "Scan complete; found ",
  "台设备": " devices",
  "请输入 IP 地址，例如 192.168.2.72": "Enter an IP address, e.g. 192.168.2.72",
  "IP 地址格式不正确": "Invalid IP address format",
  "ADB 模块未就绪": "ADB module not ready",
  "地址格式不正确": "Invalid address format",
  "ADB 会话已添加，正在连接…": "ADB session added; connecting…",
  "串口已添加，正在连接…": "Serial port added; connecting…",
  "串口配置已更新": "Serial configuration updated",
  "串口已添加": "Serial port added",
  "请选择私钥文件": "Select a key file",
  "请先在「设置 → 代理」中填写代理服务器": "Enter the proxy server in Settings → Proxy first",
  "；正在连接的会话重连后生效": "; active sessions will use it after reconnecting",
  "会话已保存，正在连接…": "Session saved; connecting…",
  "会话已更新，正在重连…": "Session updated; reconnecting…",
  "会话已更新": "Session updated",
  "会话已添加": "Session added",
  "请输入 IP 地址": "Enter an IP address",
  "游客访问：不保存该 ADB 设备": "Guest access: this ADB device will not be saved",
  "游客访问：不保存该串口配置": "Guest access: this serial configuration will not be saved",
  "游客访问失败：会话信息不完整": "Guest access failed: incomplete session information",
  "游客访问：关闭窗口后不保留该连接信息": "Guest access: connection details will not be kept after closing",
  "测试中…": "Testing…",
  "TCP 已连通，正在进行 SSH 握手…": "TCP connected; performing SSH handshake…",
  "握手完成，正在验证身份…": "Handshake complete; authenticating…",
  "身份验证通过": "Authentication successful",
  "测试失败": "Test failed",
  "测试连接失败：": "Connection test failed: ",
  "这个会话已开启代理，但「设置 → 代理」还没有配置完成": "This session uses a proxy, but Settings → Proxy is not fully configured",
  "删除串口配置": "Delete serial configuration",
  "只会移除本机保存的串口配置，不会影响串口设备。": "Only the local serial configuration is removed; the serial device is unaffected.",
  "删除配置": "Delete configuration",
  "串口配置已删除": "Serial configuration deleted",
  "还没有保存的串口会话": "No saved serial sessions",
  "还没有保存的 SSH 会话": "No saved SSH sessions",
  "ADB 地址已删除": "ADB address deleted",
  "删除串口": "Delete serial port",
  "只会移除本机保存的串口配置，不会影响设备。": "Only the local serial configuration is removed; the device is unaffected.",
  "SSH 会话和串口配置都只会移除本机保存记录，不会影响远端数据。": "Only local records of SSH sessions and serial configurations are removed; remote data is unaffected.",
  "删除所选": "Delete selected",
  "删除脚本": "Delete script",
  "只移除本机保存的预设，不影响远端服务器。": "Only local presets are removed; remote servers are unaffected.",
  "脚本已删除": "Script deleted",
  "退出管理": "Exit management",
  "请先新建会话": "Create a session first",
  "请先连接 ADB Shell": "Connect ADB Shell first",
  "请先连接服务器": "Connect to a server first",
  "双击打开": "Double-click to open",
  "（空目录）": "(empty directory)",
  "当前目录跟随左侧目录（已关闭）": "Follow the selected tree directory (disabled)",
  "返回上级目录": "Go to parent directory",
  "单击进入目录": "Click to open directory",
  "双击预览 / 编辑": "Double-click to preview / edit",
  "已选": "Selected ",
  "项": " items",
  "没有匹配的文件或目录": "No matching files or directories",
  "SFTP 传输限速：": "SFTP speed limit: ",
  "SFTP 传输已取消限速": "SFTP speed limit removed",
  "已暂停，可点击继续": "Paused; click to continue",
  "还原": "Restore",
  "副本": "Copy",
  "命名": "Rename",
  "已暂停": "Paused",
  "已终止": "Terminated",
  "没有可打开的目录": "No directory to open",
  "目录不存在：": "Directory does not exist: ",
  "打开目录失败": "Failed to open directory",
  "文件夹不能被同名文件覆盖，请选择跳过或取消上传。": "A folder cannot be overwritten by a file with the same name; skip or cancel the upload.",
  "覆盖会先上传到临时文件，完整传完后才会替换原文件。": "Overwrite uploads to a temporary file and replaces the original only after completion.",
  "替换目标失败": "Failed to replace target",
  "已暂停上传": "Upload paused",
  "没有文件上传": "No files uploading",
  "请先重新连接会话后再继续": "Reconnect the session before continuing",
  "继续下载：": "Resume download: ",
  "原文件已失效，请重新选择该文件上传以继续断点续传": "The source file is no longer available; select it again to resume the upload",
  "缺少上传目录，无法继续": "Upload directory missing; cannot continue",
  "继续上传：": "Resume upload: ",
  "上传完成：": "Upload complete: ",
  "上传失败：": "Upload failed: ",
  "未获取到 IP": "No IP obtained",
  "清空选择": "Clear selection",
  "清空目录": "Clear directory",
  "命令，例如：Get-ChildItem": "commands, e.g. Get-ChildItem",
  "单击连接": "Click to connect"
});
Object.assign(EN_UI, {
  "串口分区：只向选中的串口会话发送指令，按各会话当前的行尾设置自动结尾，与 SSH、ADB 工作流互不混用。": "Serial section: sends commands only to selected serial sessions, ending each line with that session's line ending; kept separate from SSH and ADB workflows.",
  "ADB 分区：只对选中的 ADB 设备执行设备动作（Shell 命令、装 APK、改分辨率、截图、导出日志），与 SSH / 串口命令互不混用。": "ADB section: runs device actions only on selected ADB devices (shell commands, install APK, set resolution, screenshot, export log); kept separate from SSH and serial commands.",
  "SSH 命令": "SSH command",
  "要发送到 SSH 终端的命令": "Command to send to the SSH terminal",
  "串口指令": "Serial command",
  "要发送到串口的指令（按当前行尾自动结尾）": "Command to send to the serial port (appends the current line ending)",
  "在设备上执行的 Shell 命令，如 pm list packages": "Shell command to run on the device, e.g. pm list packages",
  "ADB 截图": "ADB screenshot",
  "保存目录，留空使用默认目录": "Save folder; leave blank for the default folder",
  "导出 Logcat": "Export Logcat",
  "例如 1080x1920@320": "e.g. 1080x1920@320",
  "在线 SSH 会话": "online SSH sessions",
  "在线串口会话": "online serial sessions",
  "在线 ADB 设备": "online ADB devices",
  "当前分区暂无": "No ",
  "暂无步骤，点击「添加步骤」开始编排": "No steps yet. Click “Add step” to get started.",
  "点击编辑命令脚本…": "Click to edit command script…",
  "点击选择 APK 或文件夹": "Click to select APK or folder",
  "点击浏览选择保存目录（留空使用默认目录）": "Browse for a save folder (leave blank for the default)",
  "等待": "Wait",
  "编辑 SSH 命令脚本": "Edit SSH command script",
  "编辑串口 COM 指令脚本": "Edit serial COM command script",
  "编辑 ADB Shell 脚本": "Edit ADB Shell script",
  "编辑命令脚本": "Edit command script",
  "工作流正在执行，请先停止": "Workflow is running; stop it first",
  "支持多行脚本；执行时逐行发送，每行按当前串口行尾设置自动结尾，空行自动忽略。": "Supports multi-line scripts, sent line by line using the current serial line ending; blank lines are ignored.",
  "支持多行脚本；执行时逐行发送，空行自动忽略。": "Supports multi-line scripts, sent line by line; blank lines are ignored.",
  "在这里输入命令脚本…": "Enter command script here…",
  "请选择 .apk 文件": "Select a .apk file",
  "选择 APK 文件（可多选）": "Select APK files (multiple allowed)",
  "选择 APK 文件夹（自动扫描全部 APK）": "Select APK folder (scan all APKs automatically)",
  "已选择 APK 文件": "APK file selected",
  "所选文件夹内未找到 APK 文件": "No APK files found in the selected folder",
  "缺少 ADB 设备序列号": "Missing ADB device serial",
  "命令为空": "Command is empty",
  "文件夹不存在或未找到 APK 文件": "Folder does not exist or no APK files found",
  "未选择 APK 文件": "No APK file selected",
  "安装成功": "Installation successful",
  "安装失败": "Installation failed",
  "分辨率格式示例：1080x1920@320": "Resolution format example: 1080x1920@320",
  "修改分辨率失败": "Failed to set resolution",
  "读取 Logcat 失败": "Failed to read Logcat",
  "不支持的步骤类型": "Unsupported step type",
  "已离线，跳过": "offline, skipped",
  "跳过": "Skip",
  "完成": "Done",
  "失败": "Failed",
  "已停止": "Stopped",
  "执行完成": "Completed",
  "工作流已停止": "Workflow stopped",
  "工作流执行完成": "Workflow completed",
  "最多添加 50 个步骤": "Up to 50 steps allowed",
  "修改分辨率": "Set resolution",
  "尚未导出或导入备份": "No backup exported or imported yet",
  "关闭会话": "Close session",
  "此会话内已启用串口": "Serial port enabled in this session",
  "测试机": "Test device",
  "调试口": "Debug port",
  "新密码": "New password",
  "还没有预设脚本，点右上角「＋ 新建脚本」": "No preset scripts yet. Click “+ New script” at the top right.",
  "当前没有其他在线的会话。": "No other online sessions.",
  "暂无触发器规则。添加后，匹配到会话输出会自动发送指定内容。": "No trigger rules yet. After adding a rule, matching session output will automatically send the specified content."
});
const EN_PREFIXES = Object.keys(EN_UI).filter(k=>k.length>=4 && (/[:：]\s*$/.test(EN_UI[k]) || / $/.test(EN_UI[k]))).sort((a,b)=>b.length-a.length);
const S2T = {
  '设':'設','置':'置','系':'系','统':'統','仓':'倉','库':'庫','密':'密','码':'碼','连':'連','线':'線','关':'關','闭':'閉','开':'開',
  '删':'刪','页':'頁','项':'項','为':'為','这':'這','个':'個','应':'應','该':'該','读':'讀','写':'寫','权':'權','务':'務',
  '终':'終','号':'號','体':'體','语':'語','选':'選','择':'擇','图':'圖','压':'壓','缩':'縮','储':'儲','备':'備','导':'導',
  '复':'復','杂':'雜','简':'簡','单':'單','临':'臨','时':'時','会':'會','话':'話','缓':'緩','启':'啟','动':'動','载':'載',
  '点':'點','击':'擊','链':'鏈','后':'後','显':'顯','示':'示','标':'標','签':'籤','窗':'窗','口':'口','内':'內','容':'容',
  '长':'長','度':'度','宽':'寬','按':'按','钮':'鈕','输':'輸','入':'入','框':'框','高':'高','颜':'顏','色':'色','强':'強',
  '调':'調','圆':'圓','角':'角','密':'密','度':'度','端':'端','光':'光','样':'樣','式':'式','闪':'閃','烁':'爍','背':'背',
  '景':'景','壁':'壁','纸':'紙','透':'透','明':'明','支':'支','持':'持','图':'圖','片':'片','压':'壓','缩':'縮','上':'上',
  '传':'傳','下':'下','载':'載','根':'根','目':'目','录':'錄','浏':'瀏','览':'覽','询':'詢','问':'問','保':'保','存':'存',
  '卡':'卡','片':'片','排':'排','序':'序','添':'添','加':'加','日':'日','期':'期','最':'最','后':'後','打':'打','开':'開',
  '时':'時','间':'間','清':'清','除':'除','恢':'恢','复':'復','初':'初','始':'始','化':'化','码':'碼','保':'保','护':'護',
  '已':'已','栏':'欄','改':'改','加':'加','密':'密','份':'份','全':'全','部':'部','数':'數','据':'據','导':'導','出':'出',
  '入':'入','尚':'尚','未':'未','或':'或','本':'本','地':'地','接':'接','口':'口','允':'允','许':'許','脚':'腳','本':'本',
  '读':'讀','取':'取','信':'信','息':'息','访':'訪','令':'令','牌':'牌','复':'複','制':'製','地':'地','址':'址','权':'權',
  '限':'限','范':'範','围':'圍','会':'會','话':'話','查':'查','看':'看','发':'發','送':'送','命':'命','令':'令','断':'斷',
  '开':'開','重':'重','新':'新','连':'連','接':'接','建':'建','卡':'卡','片':'片','打':'打','开':'開','删':'刪','除':'除',
  '重':'重','置':'置','关':'關','闭':'閉','串':'串','口':'口','机':'機','免':'免','令':'令','牌':'牌','推':'推','荐':'薦',
  '一':'一','键':'鍵','快':'快','捷':'捷','方':'方','式':'式','默':'默','认':'認','界':'界','面':'面','语':'語','言':'言',
  '简':'簡','体':'體','中':'中','文':'文','繁':'繁','开':'開','发':'發','者':'者','功':'功','能':'能','实':'實','现':'現',
  '管':'管','理':'理','编':'編','辑':'輯','打':'打','开':'開','关':'關','闭':'閉','重':'重','试':'試','刷':'刷','新':'新',
  '清':'清','空':'空','选':'選','择':'擇','游':'遊','客':'客','访':'訪','问':'問','配':'配','置':'置','备':'備','注':'註',
  '代':'代','理':'理','私':'私','钥':'鑰','暂':'暫','无':'無','点':'點','击':'擊','添':'添','加':'加','服':'服','务':'務',
  '器':'器','端':'端','连':'連','线':'線','错':'錯','误':'誤','成':'成','功':'功','失':'失','败':'敗','等':'等','待':'待',
  '正':'正','在':'在','已':'已','保':'保','存':'存','取':'取','消':'消','确':'確','定':'定','是':'是','否':'否','将':'將',
  '会':'會','覆':'覆','盖':'蓋','当':'當','前':'前','设':'設','置':'置','文':'文','件':'件','夹':'夾','路':'路','径':'徑',
  '错':'錯','误':'誤','无':'無','法':'法','恢':'恢','复':'復','忘':'忘','记':'記','使':'使','用':'用','输':'輸','入':'入'
};
const S2T_EXTRA = {
  '邮':'郵','络':'絡','进':'進','软':'軟','盘':'盤','脑':'腦','网':'網','页':'頁','签':'籤','双':'雙','数':'數','据':'據',
  '档':'檔','览':'覽','创':'創','计':'計','与':'與','并':'並','现':'現','际':'際','远':'遠','运':'運','达':'達','过':'過',
  '还':'還','题':'題','项':'項','张':'張','钥':'鑰','证':'證','凭':'憑','务':'務','员':'員','块':'塊','区':'區','间':'間',
  '问':'問','题':'題','错':'錯','误':'誤','删':'刪','读':'讀','写':'寫','简':'簡','体':'體','为':'為','这':'這','个':'個',
  '应':'應','该':'該','后':'後','里':'裡','于':'於','发':'發','选':'選','择':'擇','图':'圖','标':'標','样':'樣','类':'類',
  '开':'開','关':'關','闭':'閉','启':'啟','动':'動','载':'載','缓':'緩','储':'儲','备':'備','导':'導','设':'設','统':'統',
  '语':'語','权':'權','连':'連','线':'線','终':'終','号':'號','压':'壓','缩':'縮','复':'複','杂':'雜','单':'單','临':'臨',
  '时':'時','会':'話','话':'話','链':'鏈','接':'接','访':'訪','问':'問','牌':'牌','范':'範','围':'圍','断':'斷','重':'重',
  '置':'置','串':'串','口':'口','机':'機','荐':'薦','键':'鍵','捷':'捷','认':'認','编':'編','辑':'輯','试':'試','刷':'刷',
  '空':'空','游':'遊','客':'客','配':'配','注':'註','暂':'暫','无':'無','点':'點','击':'擊','添':'添','服':'服','器':'器',
  '败':'敗','等':'等','待':'待','正':'正','确':'確','定':'定','将':'將','覆':'覆','盖':'蓋','当':'當','前':'前','夹':'夾',
  '径':'徑','法':'法','记':'記','使':'使','用':'用','输':'輸','入':'入'
};
const S2T_PHRASES = [
  ['文件夹','資料夾'],['文件','檔案'],['复制','複製'],['恢复','恢復'],['重复','重複'],['复杂','複雜'],['复位','復位'],['复习','複習'],
  ['发布','發佈'],['后台','後台'],['里面','裡面'],['设置','設定'],['网络','網路'],['默认','預設'],['信息','資訊'],['支持','支援'],
  ['链接','連結'],['登录','登入'],['账号','帳號'],['服务器','伺服器'],['内存','記憶體'],['磁盘','磁碟'],['进程','進程'],['用户','使用者']
];
function toHant(text){
  if (window.ONLYLINK_ADB_I18N && typeof window.ONLYLINK_ADB_I18N.toHant === 'function'){
    return window.ONLYLINK_ADB_I18N.toHant(text);
  }
  let out = String(text || '');
  for (const [a,b] of S2T_PHRASES) out = out.split(a).join(b);
  let conv = '';
  for (const ch of out) conv += (S2T[ch] || S2T_EXTRA[ch] || ch);
  return conv;
}
const I18N_ORIG_TEXT = new WeakMap();
const I18N_ORIG_ATTR = new WeakMap();
function i18nAllowed(el){
  if (!el || !el.closest) return false;
  if (el.closest('script, style, noscript, pre, code, textarea, input, .xterm, .CodeMirror, .editor-body, [data-no-i18n]')) return false;
  if (el.closest('.tree-scroll') && !el.closest('.tree-empty, .adb-tree-empty, .adb-tree-row.root .node-name, .adb-tree-row > .arrow')) return false;
  if (el.closest('.session-note, .session-addr-text, .tab-name, .hist-name, .hist-addr, .file-name, .dir-name, .task-name')) return false;
  return true;
}
function i18nAttrAllowed(el){
  if (!el || !el.closest) return false;
  if (el.closest('script, style, noscript, pre, code, .xterm, .CodeMirror, .editor-body, [data-no-i18n]')) return false;
  if (el.closest('.tree-scroll') && !el.closest('.adb-tree-row > .arrow')) return false;
  if (el.closest('.session-note, .session-addr-text, .tab-name, .hist-name, .hist-addr, .file-name, .dir-name, .task-name')) return false;
  return true;
}
function translateCore(text){
  const s = String(text || '');
  if (!s.trim()) return s;
  if (uiLang === 'en'){
    const exact = EN_UI[s];
    if (exact) return exact;
    let m = s.match(/^连接 (.+)$/);
    if (m) return 'Connect ' + m[1];
    m = s.match(/^扫描完成，发现 (\d+) 台设备$/);
    if (m) return 'Scan complete: ' + m[1] + (m[1] === '1' ? ' device' : ' devices') + ' found';
    m = s.match(/^编辑「(.+)」$/);
    if (m) return 'Edit “' + m[1] + '”';
    m = s.match(/^(\d+) 个$/);
    if (m) return m[1] + (m[1] === '1' ? ' port' : ' ports');
    m = s.match(/^(\d+) 台$/);
    if (m) return m[1] + (m[1] === '1' ? ' device' : ' devices');
    m = s.match(/^单击打开 (.+) 串口 · (.+)$/);
    if (m) return 'Click to open serial ' + m[1] + ' · ' + m[2];
    m = s.match(/^串口在线 · (.+)$/);
    if (m) return 'Serial online · ' + m[1];
    m = s.match(/^串口 (.+) · (.+) · (.+)$/);
    if (m) return 'Serial ' + m[1] + ' · ' + m[2] + ' · ' + m[3];
    m = s.match(/^已选 (\d+) 项$/);
    if (m) return m[1] + ' selected';
    m = s.match(/^(\d+) 项$/);
    if (m) return m[1] + ' items';
    m = s.match(/^(\d+) 项 · (\d+) 目录 · (\d+) 文件 · (.+)$/);
    if (m) return m[1] + ' items · ' + m[2] + ' dirs · ' + m[3] + ' files · ' + m[4];
    m = s.match(/^(\d+) 项 · 匹配“(.+)”$/);
    if (m) return m[1] + ' items · match “' + m[2] + '”';
    m = s.match(/^(\d+) 项匹配 · (\d+) 项总计$/);
    if (m) return m[1] + ' matches · ' + m[2] + ' total';
    m = s.match(/^(\d+) 核$/);
    if (m) return m[1] + ' cores';
    m = s.match(/^仓库密码至少需要 (\d+) 位$/);
    if (m) return 'Vault password must be at least ' + m[1] + ' characters';
    m = s.match(/^备份密码至少需要 (\d+) 位$/);
    if (m) return 'Backup password must be at least ' + m[1] + ' characters';
    m = s.match(/^文件：(.+)。输入这份备份导出时使用的密码；新版备份沿用仓库密码，旧备份使用当时的备份密码。$/);
    if (m) return 'File: ' + m[1] + '. Enter the password used when this backup was exported; new backups use the vault password, while older backups use the backup password set at the time.';
    m = s.match(/^备份时间：(.+) · SSH (\d+) 条 · 串口 (\d+) 条。仓库密码不会被覆盖。$/);
    if (m) return 'Backup time: ' + m[1] + ' · SSH: ' + m[2] + ' · Serial: ' + m[3] + '. The vault password will not be overwritten.';
    m = s.match(/^SSH (\d+) 条$/);
    if (m) return 'SSH ' + m[1] + (m[1] === '1' ? ' session' : ' sessions');
    m = s.match(/^串口 (\d+) 条$/);
    if (m) return 'Serial ' + m[1] + (m[1] === '1' ? ' profile' : ' profiles');
    m = s.match(/^主机指纹已变化：(.+)，可能存在中间人攻击，请核对后再操作$/);
    if (m) return 'Host fingerprint changed: ' + m[1] + '. Possible man-in-the-middle attack; verify before continuing';
    m = s.match(/^确定断开 (.+) 并关闭当前 ADB 设备会话？$/);
    if (m) return 'Disconnect ' + m[1] + ' and close the current ADB device session?';
    m = s.match(/^确定执行「(.+)」？(.*)$/);
    if (m){
      let rest = m[2];
      if (rest === '设备将通过系统电源服务正常关机。') rest = ' The device will shut down normally via the system power service.';
      else if (rest === '设备会立即断开 ADB 连接并关机。') rest = ' The device will immediately disconnect ADB and shut down.';
      else if (rest === '设备会立即断开 ADB 连接并重启。') rest = ' The device will immediately disconnect ADB and reboot.';
      else if (rest) rest = ' ' + (EN_UI[rest] || rest);
      return 'Run “' + m[1] + '”?' + rest;
    }
    m = s.match(/^已重新连接 (.+)$/);
    if (m) return 'Reconnected ' + m[1];
    m = s.match(/^设备离线，无法连接 (.+)$/);
    if (m) return 'Device offline; cannot connect ' + m[1];
    m = s.match(/^连接已断开 · (\d+)\/15 次重连将在 3 秒后开始$/);
    if (m) return 'Disconnected · reconnect ' + m[1] + '/15 starts in 3 seconds';
    m = s.match(/^自动重连 (\d+)\/15$/);
    if (m) return 'Reconnecting ' + m[1] + '/15';
    m = s.match(/^本机串口 (\d+) 个 · 已打开会话 (\d+) 个(?: · 日志目录 (.+))?$/);
    if (m) return 'Local serial ports: ' + m[1] + ' · open sessions: ' + m[2] + (m[3] ? ' · log folder: ' + m[3] : '');
    m = s.match(/^已下载 (.+) · (.+)$/);
    if (m) return 'Downloaded ' + m[1] + ' · ' + m[2];
    m = s.match(/^已上传 (\d+) 个$/);
    if (m) return m[1] + ' uploaded';
    m = s.match(/^跳过 (\d+) 个$/);
    if (m) return m[1] + ' skipped';
    m = s.match(/^失败 (\d+) 个$/);
    if (m) return m[1] + ' failed';
    m = s.match(/^确定删除「(.+)」？$/);
    if (m) return 'Delete “' + m[1] + '”?';
    m = s.match(/^确定清空全部 (\d+) 个会话记录吗？$/);
    if (m) return 'Clear all ' + m[1] + ' saved sessions?';
    m = s.match(/^确定删除选中的 (\d+) 个？$/);
    if (m) return 'Delete selected ' + m[1] + ' items?';
    m = s.match(/^已删除 (\d+) 个会话$/);
    if (m) return 'Deleted ' + m[1] + (m[1] === '1' ? ' session' : ' sessions');
    m = s.match(/^已恢复「(.+)」默认快捷键$/);
    if (m) return 'Restored default shortcut for “' + m[1] + '”';
    m = s.match(/^该组合已被「(.+)」使用$/);
    if (m) return 'That combination is already used by “' + m[1] + '”';
    m = s.match(/^已更新「(.+)」：(.+)$/);
    if (m) return 'Updated “' + m[1] + '”: ' + m[2];
    m = s.match(/^正在终止进程 (.+)…$/);
    if (m) return 'Terminating process ' + m[1] + '…';
    m = s.match(/^已复制 (.+)（在目标目录右键选择粘贴）$/);
    if (m) return 'Copied ' + m[1] + ' (right-click the target folder to paste)';
    m = s.match(/^文件超过 8MB，仅下载前 8MB：(.+)$/);
    if (m) return 'File exceeds 8 MB; downloading only the first 8 MB: ' + m[1];
    m = s.match(/^已选择 (\d+) 个 APK$/);
    if (m) return 'Selected ' + m[1] + ' APKs';
    m = s.match(/^已扫描到 (\d+) 个 APK$/);
    if (m) return 'Found ' + m[1] + ' APKs';
    m = s.match(/^已暂停(上传|下载)：(.+)（可点击继续）$/);
    if (m) return (m[1] === '上传' ? 'Upload' : 'Download') + ' paused: ' + m[2] + ' (click to continue)';
    m = s.match(/^续传上传：(.+) 从 (.+) 继续$/);
    if (m) return 'Resuming upload: ' + m[1] + ' from ' + m[2];
    m = s.match(/^触发器「(.+)」已触发$/);
    if (m) return 'Trigger “' + m[1] + '” fired';
    m = s.match(/^终端输出触发器（(\d+) 条启用）$/);
    if (m) return 'Terminal output triggers (' + m[1] + ' active)';
    m = s.match(/^多会话同步输入（已选 (\d+) 个同类目标）$/);
    if (m) return 'Multi-session sync input (' + m[1] + ' targets selected)';
    m = s.match(/^同步输入已启用，共 (\d+) 个目标$/);
    if (m) return 'Sync input enabled for ' + m[1] + ' targets';
    m = s.match(/^输入命令，Enter 发送到 ADB Shell$/);
    if (m) return 'Enter a command; press Enter to send to ADB Shell';
    m = s.match(/^目标位置已存在同名文件夹“(.+)”$/);
    if (m) return 'A folder named “' + m[1] + '” already exists at the destination';
    m = s.match(/^目标目录中已有同名文件“(.+)”$/);
    if (m) return 'A file named “' + m[1] + '” already exists in the destination';
    m = s.match(/^确定删除“(.+)”吗？$/);
    if (m) return 'Delete “' + m[1] + '”?';
    m = s.match(/^会用 (.+) 覆盖 (.+)，是否继续？$/);
    if (m) return 'This will overwrite ' + m[2] + ' with ' + m[1] + '. Continue?';
    m = s.match(/^将 (.+) 复制为 (.+)？$/);
    if (m) return 'Copy ' + m[1] + ' to ' + m[2] + '?';
    m = s.match(/^目录“(.+)”会递归复制其中所有文件，可能较慢。是否继续？$/);
    if (m) return 'The folder “' + m[1] + '” and all its files will be copied recursively. This may take a while. Continue?';
    m = s.match(/^打开 (.+)$/);
    if (m) return 'Open ' + m[1];
    m = s.match(/^请在 (.+) 分区至少添加一个步骤并填写内容$/);
    if (m) return 'Add at least one step with content in the ' + (EN_UI[m[1]] || m[1]) + ' section';
    m = s.match(/^请在 (.+) 分区至少选择一个在线目标$/);
    if (m) return 'Select at least one online target in the ' + (EN_UI[m[1]] || m[1]) + ' section';
    m = s.match(/^开始执行（(.+) 分区）：(\d+) 个目标，(\d+) 个步骤$/);
    if (m) return 'Started (' + (EN_UI[m[1]] || m[1]) + ' section): ' + m[2] + ' targets, ' + m[3] + ' steps';
    m = s.match(/^\[(.+)\] 已离线，跳过$/);
    if (m) return '[' + m[1] + '] offline, skipped';
    m = s.match(/^－ \[(.+)\] (.+) 跳过 (.+)（仅支持 ADB 设备）$/);
    if (m) return '－ [' + m[1] + '] ' + m[2] + ' skipped ' + (EN_UI[m[3]] || m[3]) + ' (ADB devices only)';
    m = s.match(/^已停止（成功 (\d+) 个，失败 (\d+) 个）$/);
    if (m) return 'Stopped (' + m[1] + ' succeeded, ' + m[2] + ' failed)';
    m = s.match(/^全部安装成功（(\d+) 个）$/);
    if (m) return 'All installations succeeded (' + m[1] + ')';
    m = s.match(/^成功 (\d+) 个，失败 (\d+) 个(.*)$/);
    if (m) return m[1] + ' succeeded, ' + m[2] + ' failed' + m[3];
    m = s.match(/^(\d+) 个 APK：(.+)$/);
    if (m) return m[1] + ' APKs: ' + m[2];
    m = s.match(/^（(\d+) 个 APK）$/);
    if (m) return ' (' + m[1] + ' APKs)';
    m = s.match(/^正则表达式无效：(.+)$/);
    if (m) return 'Invalid regular expression: ' + m[1];
    m = s.match(/^打开浏览窗口失败：(.+)$/);
    if (m) return 'Failed to open file picker: ' + m[1];
    m = s.match(/^只能选择 \.apk 文件：(.+)$/);
    if (m) return 'Only .apk files can be selected: ' + m[1];
    if (window.ONLYLINK_ADB_I18N && typeof window.ONLYLINK_ADB_I18N.pattern === 'function'){
      const pat = window.ONLYLINK_ADB_I18N.pattern(s);
      if (pat != null) return pat;
    }
    let best = null;
    for (const k of EN_PREFIXES){
      if (s.length <= k.length || !s.startsWith(k)) continue;
      const v = EN_UI[k];
      if (!v) continue;
      if (!best || k.length > best.length) best = {k, v};
    }
    if (best){
      const rest = s.slice(best.k.length).replace(/^\s+/, '');
      return best.v + translateCore(rest);
    }
    return s;
  }
  if (uiLang === 'zh-Hant') return toHant(s);
  return s;
}
function trUi(text){
  if (uiLang === 'zh-Hans') return String(text || '');
  const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(String(text || ''));
  if (!m) return String(text || '');
  return m[1] + translateCore(m[2]) + m[3];
}
function localizeTextNode(node){
  if (!node || node.nodeType !== 3) return;
  const parent = node.parentElement;
  if (!i18nAllowed(parent)) return;
  let rec = I18N_ORIG_TEXT.get(node);
  const cur = node.nodeValue;
  if (!rec){
    rec = {src:cur, out:null, last:cur};
    I18N_ORIG_TEXT.set(node, rec);
  } else if (rec.last != null && cur !== rec.last){
    rec.src = cur; rec.out = null;
  }
  const raw = rec.src;
  const m = raw.match(/^(\s*)(.*?)(\s*)$/s);
  if (!m) return;
  const core = m[2];
  const out = translateCore(core);
  const next = m[1] + out + m[3];
  if (next !== cur) node.nodeValue = next;
  rec.out = (out !== core) ? next : null;
  rec.last = node.nodeValue;
}
function localizeAttributes(el){
  if (!el || el.nodeType !== 1 || !i18nAttrAllowed(el)) return;
  let rec = I18N_ORIG_ATTR.get(el);
  if (!rec){ rec = {}; I18N_ORIG_ATTR.set(el, rec); }
  ['placeholder','title','aria-label'].forEach(name=>{
    if (!el.hasAttribute(name)) return;
    const cur = el.getAttribute(name);
    if (rec[name] == null){
      rec[name] = { src: cur, out: null, last: cur };
    } else if (rec[name].last != null && cur !== rec[name].last){
      rec[name] = { src: cur, out: null, last: cur };
    }
    const src = rec[name].src;
    const out = translateCore(src);
    if (out !== cur) el.setAttribute(name, out);
    rec[name].out = (out !== src) ? out : null;
    rec[name].last = el.getAttribute(name);
  });
}
function localizeSubtree(root){
  if (!root) return;
  if (root.nodeType === 3){ localizeTextNode(root); return; }
  if (root.nodeType !== 1) return;
  localizeAttributes(root);
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, null);
  let n = walker.nextNode();
  while (n){
    if (n.nodeType === 3) localizeTextNode(n);
    else localizeAttributes(n);
    n = walker.nextNode();
  }
}
let langObserver = null;
let langNeedsRestore = false;
function ensureLangObserver(){
  if (langObserver) return;
  langObserver = new MutationObserver(muts=>{
    if (uiLang === 'zh-Hans') return;
    muts.forEach(m=>{
      if (m.type === 'attributes') localizeAttributes(m.target);
      else {
        m.addedNodes.forEach(n=>localizeSubtree(n));
        if (m.type === 'characterData') localizeTextNode(m.target);
      }
    });
  });
  langObserver.observe(document.body, {childList:true, subtree:true, characterData:true, attributes:true, attributeFilter:['placeholder','title','aria-label']});
}
function stopLangObserver(){
  if (langObserver){ langObserver.disconnect(); langObserver = null; }
}
function applyLanguage(lang, persist){
  uiLang = UI_LANGS.includes(lang) ? lang : 'zh-Hans';
  if (persist !== false){ try { localStorage.setItem(UI_LANG_KEY, uiLang); } catch(e){} }
  document.documentElement.lang = (uiLang === 'en' ? 'en' : (uiLang === 'zh-Hant' ? 'zh-Hant' : 'zh-CN'));
  document.documentElement.dataset.uiLang = uiLang;
  if (active && active.kind === 'adb'){ try { syncAdbConnbar(active); } catch(e){} }
  if (uiLang !== 'zh-Hans' || langNeedsRestore) localizeSubtree(document.body);
  langNeedsRestore = uiLang !== 'zh-Hans';
  if (uiLang === 'zh-Hans') stopLangObserver(); else ensureLangObserver();
  if (el.ovUptime && el.ovUptime.dataset.sec != null) el.ovUptime.textContent = fmtUptime(+el.ovUptime.dataset.sec);
  syncLanguageUi();
  try {
    if (typeof window.__adbBroadcastLang === 'function') window.__adbBroadcastLang(uiLang);
    else document.querySelectorAll('.adb-work-frame').forEach(f=>{
      try { if (f.contentWindow) f.contentWindow.postMessage({type:'adb-lang', lang:uiLang}, location.origin); } catch(e){}
    });
  } catch(e){}
}
function syncLanguageUi(){
  document.querySelectorAll('input[name="uiLanguage"]').forEach(r=>{ r.checked = r.value === uiLang; });
}
function loadLanguage(){
  applyLanguage(uiLang, false);
}
(function bindLanguage(){
  document.querySelectorAll('input[name="uiLanguage"]').forEach(r=>{
    r.addEventListener('change', ()=>{
      if (!r.checked) return;
      applyLanguage(r.value, true);
      toast(uiLang === 'en' ? 'Language switched' : '界面语言已切换');
    });
  });
})();
loadGlassTransparency();
loadWallpaper();
loadThemeExtras();
loadLanguage();
(function initTheme(){
  const q = new URLSearchParams(location.search).get('theme');
  const saved = localStorage.getItem(THEME_KEY) || 'system';
  setThemeMode((q === 'system' || q === 'light' || q === 'glass' || q === 'dark') ? q : saved, true);
})();
if (systemDarkMQ){
  const onSystemTheme = ()=>{ if (themeMode === 'system') applyTheme(resolvedTheme('system')); };
  if (systemDarkMQ.addEventListener) systemDarkMQ.addEventListener('change', onSystemTheme);
  else if (systemDarkMQ.addListener) systemDarkMQ.addListener(onSystemTheme);
}
const btnThemeNode = document.getElementById('btnTheme');
if (btnThemeNode) btnThemeNode.addEventListener('click', ()=>{
  const next = nextThemeMode();
  setThemeMode(next, true);
  toast('已切换为' + THEME_LABEL[next]);
});
document.querySelectorAll('input[name="themeChoice"]').forEach(r=>{
  r.addEventListener('change', ()=>{
    if (!r.checked) return;
    setThemeMode(r.value, true);
    toast('已切换为' + THEME_LABEL[r.value] + (r.value === 'glass' ? '主题' : ''));
  });
});
(function bindGlassAlpha(){
  const range = document.getElementById('glassAlpha');
  if (!range) return;
  range.addEventListener('input', ()=>setGlassTransparency(range.value, false));
  range.addEventListener('change', ()=>setGlassTransparency(range.value, true));
})();
(function bindThemeExtras(){
  document.querySelectorAll('#accentRow .accent-swatch').forEach(b=>{
    b.addEventListener('click', ()=>setAccent(b.dataset.accent || '', true));
  });
  const reset = document.getElementById('accentReset');
  if (reset) reset.addEventListener('click', ()=>setAccent('', true));
  const custom = document.getElementById('accentCustom');
  if (custom) custom.addEventListener('input', ()=>setAccent(custom.value, false));
  if (custom) custom.addEventListener('change', ()=>setAccent(custom.value, true));
  document.querySelectorAll('#radiusRow .segment-btn').forEach(b=>{
    b.addEventListener('click', ()=>setUiRadius(b.dataset.radius, true));
  });
  document.querySelectorAll('#densityRow .segment-btn').forEach(b=>{
    b.addEventListener('click', ()=>setUiDensity(b.dataset.density, true));
  });
  document.querySelectorAll('input[name="termCursorStyle"]').forEach(r=>{
    r.addEventListener('change', ()=>{
      if (!r.checked) return;
      termCursorStyle = r.value;
      try { localStorage.setItem(TERM_CURSOR_KEY, termCursorStyle); } catch(e){}
      applyTermCursor(true);
    });
  });
  const blink = document.getElementById('termCursorBlink');
  if (blink) blink.addEventListener('change', ()=>{
    termCursorBlink = !!blink.checked;
    try { localStorage.setItem(TERM_CURSOR_BLINK_KEY, termCursorBlink ? '1' : '0'); } catch(e){}
    applyTermCursor(true);
  });
})();

 
function setWallpaperData(data, name){
  try {
    localStorage.setItem(WALLPAPER_KEY, data);
    localStorage.setItem(WALLPAPER_NAME_KEY, name || '自定义壁纸');
  } catch(e){
    toast('壁纸保存失败：本地存储空间不足，请换一张更小的图片', 'err');
    return false;
  }
  wallpaperData = data;
  wallpaperName = name || '自定义壁纸';
  if (themeMode !== 'glass') setThemeMode('glass', true);
  else applyTheme('glass');
  return true;
}
function clearWallpaper(){
  wallpaperData = '';
  wallpaperName = '';
  try {
    localStorage.removeItem(WALLPAPER_KEY);
    localStorage.removeItem(WALLPAPER_NAME_KEY);
  } catch(e){}
  applyWallpaperLayer();
  toast('已恢复纯色磨砂背景');
}
function encodeWallpaperImage(img){
  const attempts = [
    { w:2560, h:1600, q:.82 },
    { w:2200, h:1400, q:.76 },
    { w:1800, h:1150, q:.70 }
  ];
  let fallback = '';
  for (const a of attempts){
    const scale = Math.min(1, a.w / img.naturalWidth, a.h / img.naturalHeight);
    const cw = Math.max(1, Math.round(img.naturalWidth * scale));
    const ch = Math.max(1, Math.round(img.naturalHeight * scale));
    const canvas = document.createElement('canvas');
    canvas.width = cw; canvas.height = ch;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';
    ctx.fillStyle = '#0b0f14';
    ctx.fillRect(0, 0, cw, ch);
    ctx.drawImage(img, 0, 0, cw, ch);
    const data = canvas.toDataURL('image/jpeg', a.q);
    fallback = data;
    if (data.length <= 3200000) return data;
  }
  return fallback;
}
function applyWallpaperFile(file){
  if (!file) return;
  if (!/^image\//.test(file.type || '')){ toast('请选择图片文件', 'err'); return; }
  const pick = document.getElementById('wallpaperPick');
  const old = pick ? pick.textContent : '';
  if (pick){ pick.disabled = true; pick.textContent = '处理中…'; }
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = ()=>{
    try {
      const data = encodeWallpaperImage(img);
      if (!data || data.length > 4800000) throw new Error('TOO_LARGE');
      if (!setWallpaperData(data, file.name)) return;
      toast('壁纸已应用');
    } catch(e){
      toast('壁纸处理失败：图片过大或格式不支持', 'err');
    } finally {
      URL.revokeObjectURL(url);
      if (pick){ pick.disabled = false; pick.textContent = old || '选择图片'; }
    }
  };
  img.onerror = ()=>{
    URL.revokeObjectURL(url);
    if (pick){ pick.disabled = false; pick.textContent = old || '选择图片'; }
    toast('无法读取这张图片', 'err');
  };
  img.src = url;
}
(function bindWallpaperControls(){
  const pick = document.getElementById('wallpaperPick');
  const file = document.getElementById('wallpaperFile');
  const clear = document.getElementById('wallpaperClear');
  if (pick && file) pick.addEventListener('click', ()=>file.click());
  if (file) file.addEventListener('change', ()=>{
    const f = file.files && file.files[0];
    file.value = '';
    applyWallpaperFile(f);
  });
  if (clear) clear.addEventListener('click', clearWallpaper);
})();




const HL_RULES = [{"enabled":true,"pattern":"\\b\\d{4}-\\d{2}-\\d{2}(?:[T ]\\d{2}:\\d{2}(?::\\d{2}(?:[.,]\\d{1,9})?)?(?:Z|[+-]\\d{2}:?\\d{2})?)?\\b","note":"ISO 日期与时间戳","color":"#8B949E"},{"enabled":true,"pattern":"\\b\\d{1,2}/[A-Za-z]{3}/\\d{4}:\\d{2}:\\d{2}:\\d{2}\\s+[+-]\\d{4}\\b","note":"访问日志时间戳","color":"#8B949E"},{"enabled":true,"pattern":"\\b\\d{2}:\\d{2}:\\d{2}(?:[.,]\\d{1,9})?\\b","note":"独立时间","color":"#8B949E"},{"enabled":true,"pattern":"\\b(?:https?|wss?|ssh|sftp|ftp|file|redis|rediss|postgres|postgresql|mysql|mongodb|amqp|amqps)://[^\\s<>\"\\x27]+","note":"URL 与连接地址","color":"#56D4DD"},{"enabled":true,"pattern":"\\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}\\b","note":"邮箱地址","color":"#56D4DD"},{"enabled":true,"pattern":"\\b[0-9a-fA-F]{8}-(?:[0-9a-fA-F]{4}-){3}[0-9a-fA-F]{12}\\b","note":"UUID","color":"#8B949E"},{"enabled":true,"pattern":"\\b(?:trace_?id|span_?id|request_?id|correlation_?id|traceId|spanId|requestId)\\s*[:=]\\s*[A-Za-z0-9_.:-]+","note":"分布式跟踪 ID","color":"#8B949E"},{"enabled":true,"pattern":"\\b(?:sha256|sha512|sha1|md5|SHA256|SHA512|SHA1|MD5)[:=]\\s*[A-Za-z0-9+/=:-]+","note":"摘要与指纹","color":"#8B949E"},{"enabled":true,"pattern":"\\b(?:commit|Commit|COMMIT)\\s+[0-9a-fA-F]{7,40}\\b","note":"Git 提交 ID","color":"#8B949E"},{"enabled":true,"pattern":"\\b(?:[0-9a-fA-F]{2}:){5}[0-9a-fA-F]{2}\\b|\\b(?:[0-9a-fA-F]{2}-){5}[0-9a-fA-F]{2}\\b|\\b(?:[0-9a-fA-F]{4}[-.]){2}[0-9a-fA-F]{4}\\b","note":"MAC 地址","color":"#79C0FF"},{"enabled":true,"pattern":"\\b(?:(?:[0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}|(?:[0-9a-fA-F]{1,4}:){6}:(?:[0-9a-fA-F]{1,4}:){0,0}[0-9a-fA-F]{1,4}|(?:[0-9a-fA-F]{1,4}:){5}:(?:[0-9a-fA-F]{1,4}:){0,1}[0-9a-fA-F]{1,4}|(?:[0-9a-fA-F]{1,4}:){4}:(?:[0-9a-fA-F]{1,4}:){0,2}[0-9a-fA-F]{1,4}|(?:[0-9a-fA-F]{1,4}:){3}:(?:[0-9a-fA-F]{1,4}:){0,3}[0-9a-fA-F]{1,4}|(?:[0-9a-fA-F]{1,4}:){2}:(?:[0-9a-fA-F]{1,4}:){0,4}[0-9a-fA-F]{1,4}|(?:[0-9a-fA-F]{1,4}:){1}:(?:[0-9a-fA-F]{1,4}:){0,5}[0-9a-fA-F]{1,4}|(?:[0-9a-fA-F]{1,4}:){1,7}:)(?![0-9a-fA-F:])|::(?:[0-9a-fA-F]{1,4}:){0,6}[0-9a-fA-F]{1,4}\\b","note":"IPv6 地址","color":"#79C0FF"},{"enabled":true,"pattern":"\\b(?:localhost|LOCALHOST|127\\.0\\.0\\.1|0\\.0\\.0\\.0)\\b","note":"本地与监听地址","color":"#56D4DD"},{"enabled":true,"pattern":"\\b(?:25[0-5]|2[0-4]\\d|1\\d{2}|[1-9]?\\d)(?:\\.(?:25[0-5]|2[0-4]\\d|1\\d{2}|[1-9]?\\d)){3}(?:/(?:3[0-2]|[12]?\\d))?\\b","note":"IPv4 与 CIDR","color":"#79C0FF"},{"enabled":true,"pattern":"\\b(?:HTTP/\\d(?:\\.\\d)?\\s+|(?:status|status_code|statusCode)\\s*[:=]\\s*)5\\d{2}\\b","note":"HTTP 5xx 服务端错误","color":"#F85149"},{"enabled":true,"pattern":"\\b(?:HTTP/\\d(?:\\.\\d)?\\s+|(?:status|status_code|statusCode)\\s*[:=]\\s*)4\\d{2}\\b","note":"HTTP 4xx 客户端错误","color":"#D29922"},{"enabled":true,"pattern":"\\b(?:HTTP/\\d(?:\\.\\d)?\\s+|(?:status|status_code|statusCode)\\s*[:=]\\s*)2\\d{2}\\b","note":"HTTP 2xx 成功","color":"#3FB950"},{"enabled":true,"pattern":"\\b(?:HTTP/\\d(?:\\.\\d)?\\s+|(?:status|status_code|statusCode)\\s*[:=]\\s*)3\\d{2}\\b","note":"HTTP 3xx 重定向","color":"#79C0FF"},{"enabled":true,"pattern":"\\b(?:HTTP/\\d(?:\\.\\d)?\\s+|(?:status|status_code|statusCode)\\s*[:=]\\s*)1\\d{2}\\b","note":"HTTP 1xx 临时响应","color":"#8B949E"},{"enabled":true,"pattern":"\\b[A-Za-z0-9_.-]+\\.(?:py|js|ts|go|rs|java|c|cpp|rb|php):\\d+(?::\\d+)?\\b","note":"堆栈源码位置","color":"#8B949E"},{"enabled":true,"pattern":"\\b(?:Dockerfile(?:\\.[A-Za-z0-9_-]+)?|Containerfile|Makefile|Justfile|CMakeLists\\.txt|Cargo\\.lock|package-lock\\.json|pnpm-lock\\.yaml|yarn\\.lock|go\\.mod|go\\.sum)\\b","note":"构建与容器配置","color":"#E3B341"},{"enabled":true,"pattern":"\\b[A-Za-z0-9_@.-]+\\.(?:service|socket|timer|target|mount|automount|slice|scope|path)\\b","note":"服务单元名","color":"#56D4DD"},{"enabled":true,"pattern":"/dev/(?:sd[a-z]\\d*|vd[a-z]\\d*|xvd[a-z]\\d*|nvme\\d+n\\d+(?:p\\d+)?|mapper/[A-Za-z0-9_.-]+|tty[A-Za-z0-9]+|null|zero|random|urandom)\\b","note":"内核与设备名","color":"#8B949E"},{"enabled":true,"pattern":"\\b(?:refs/(?:heads|tags|remotes)/|origin/)[A-Za-z0-9_./-]+","note":"Git 分支引用","color":"#56D4DD"},{"enabled":true,"pattern":"\\b\\d+(?:\\.\\d+)?\\s?(?:[KMGT]i?B/s|[kKMGT]?bps|[kKMGT]?bit/s|[kKMGT]?Bps)\\b","note":"吞吐速率","color":"#79C0FF"},{"enabled":true,"pattern":"\\b(?:exit(?:ed)?(?:\\s+with)?(?:\\s+(?:code|status))?|exit_code|exitCode|rc)\\s*[:=]?\\s*[1-9]\\d*\\b","note":"退出码失败","color":"#F85149"},{"enabled":true,"pattern":"\\b(?:exit(?:ed)?(?:\\s+with)?(?:\\s+(?:code|status))?|exit_code|exitCode|rc)\\s*[:=]?\\s*0\\b","note":"退出码成功","color":"#3FB950"},{"enabled":true,"pattern":"\\b(?:COMMIT|COMMITTED|committed)\\b","note":"SQL 事务完成","color":"#3FB950"},{"enabled":true,"pattern":"\\b(?:ROLLBACK|ROLLED\\s+BACK|rollback|rolled\\s+back)\\b","note":"SQL 事务回滚","color":"#D29922"},{"enabled":true,"pattern":"\\b(?:cache[_ -]?hit|CACHE[_ -]?HIT|Cache[_ -]?Hit)\\b","note":"缓存命中","color":"#3FB950"},{"enabled":true,"pattern":"\\b(?:cache[_ -]?miss|CACHE[_ -]?MISS|Cache[_ -]?Miss)\\b","note":"缓存未命中","color":"#8B949E"},{"enabled":true,"pattern":"\\b(?:cpu|CPU|mem|memory|rss|heap|load|loadavg|latency|duration|elapsed|uptime|iowait|swap|used|available|capacity|requests|restarts)\\s*[:=]","note":"资源指标字段","color":"#8B949E"},{"enabled":true,"pattern":"\\b(?:namespace|pod|node|deployment|replicaset|statefulset|daemonset|replicas|image|container_id|containerId)\\s*[:=]","note":"Kubernetes 对象字段","color":"#8B949E"},{"enabled":true,"pattern":"\\b(?:notBefore|notAfter|valid_from|valid_until|expires_at|expires_in)\\s*[:=]","note":"证书有效期字段","color":"#8B949E"},{"enabled":true,"pattern":"\\bbox:person\\b|\\blabel=danger\\b|\\bdetected_boxes_num=\\d+\\b","note":"对象检测关键字段","color":"#56D4DD"},{"enabled":true,"pattern":"\\b(?:CrashLoopBackOff|crashloopbackoff|CRASHLOOPBACKOFF|Crashloopbackoff|ImagePullBackOff|imagepullbackoff|IMAGEPULLBACKOFF|Imagepullbackoff|ErrImagePull|errimagepull|ERRIMAGEPULL|Errimagepull|OOMKilled|oomkilled|OOMKILLED|Oomkilled|CreateContainerConfigError|createcontainerconfigerror|CREATECONTAINERCONFIGERROR|Createcontainerconfigerror|NodeNotReady|nodenotready|NODENOTREADY|Nodenotready|Evicted|evicted|EVICTED)\\b","note":"容器与 Kubernetes 故障","color":"#F85149"},{"enabled":true,"pattern":"\\b(?:ContainerCreating|containercreating|CONTAINERCREATING|Containercreating|PodInitializing|podinitializing|PODINITIALIZING|Podinitializing|Terminating|terminating|TERMINATING|Pending|pending|PENDING|NotReady|notready|NOTREADY|Notready)\\b","note":"容器与任务等待状态","color":"#D29922"},{"enabled":true,"pattern":"\\b(?:no\\s+space\\s+left\\s+on\\s+device|NO\\s+SPACE\\s+LEFT\\s+ON\\s+DEVICE|No\\s+Space\\s+Left\\s+On\\s+Device|disk\\s+quota\\s+exceeded|DISK\\s+QUOTA\\s+EXCEEDED|Disk\\s+Quota\\s+Exceeded|read-only\\s+file\\s+system|READ-ONLY\\s+FILE\\s+SYSTEM|Read-Only\\s+File\\s+System|too\\s+many\\s+open\\s+files|TOO\\s+MANY\\s+OPEN\\s+FILES|Too\\s+Many\\s+Open\\s+Files|address\\s+already\\s+in\\s+use|ADDRESS\\s+ALREADY\\s+IN\\s+USE|Address\\s+Already\\s+In\\s+Use|broken\\s+pipe|BROKEN\\s+PIPE|Broken\\s+Pipe|connection\\s+reset\\s+by\\s+peer|CONNECTION\\s+RESET\\s+BY\\s+PEER|Connection\\s+Reset\\s+By\\s+Peer)\\b","note":"资源与存储故障","color":"#F85149"},{"enabled":true,"pattern":"\\b(?:authentication\\s+failed|AUTHENTICATION\\s+FAILED|Authentication\\s+Failed|verification\\s+failed|VERIFICATION\\s+FAILED|Verification\\s+Failed|certificate\\s+expired|CERTIFICATE\\s+EXPIRED|Certificate\\s+Expired|certificate\\s+has\\s+expired|CERTIFICATE\\s+HAS\\s+EXPIRED|Certificate\\s+Has\\s+Expired|host\\s+key\\s+verification\\s+failed|HOST\\s+KEY\\s+VERIFICATION\\s+FAILED|Host\\s+Key\\s+Verification\\s+Failed|invalid\\s+token|INVALID\\s+TOKEN|Invalid\\s+Token|unauthorized|UNAUTHORIZED|Unauthorized|forbidden|FORBIDDEN|Forbidden)\\b","note":"认证与证书异常","color":"#F85149"},{"enabled":true,"pattern":"\\b(?:deadlock|DEADLOCK|Deadlock|duplicate\\s+key|DUPLICATE\\s+KEY|Duplicate\\s+Key|syntax\\s+error|SYNTAX\\s+ERROR|Syntax\\s+Error|lock\\s+wait\\s+timeout|LOCK\\s+WAIT\\s+TIMEOUT|Lock\\s+Wait\\s+Timeout|too\\s+many\\s+connections|TOO\\s+MANY\\s+CONNECTIONS|Too\\s+Many\\s+Connections|connection\\s+pool\\s+exhausted|CONNECTION\\s+POOL\\s+EXHAUSTED|Connection\\s+Pool\\s+Exhausted)\\b","note":"数据库异常","color":"#F85149"},{"enabled":true,"pattern":"\\b(?:critical|CRITICAL|Critical|panic|PANIC|Panic|emergency|EMERGENCY|Emergency|segfault|SEGFAULT|Segfault|segmentation\\s+fault|SEGMENTATION\\s+FAULT|Segmentation\\s+Fault|out\\s+of\\s+memory|OUT\\s+OF\\s+MEMORY|Out\\s+Of\\s+Memory|oom|OOM|Oom|kernel\\s+panic|KERNEL\\s+PANIC|Kernel\\s+Panic)\\b","note":"系统严重故障","color":"#FF6B6B"},{"enabled":true,"pattern":"\\b(?:error|ERROR|Error|err|ERR|Err|failed|FAILED|Failed|failure|FAILURE|Failure|fatal|FATAL|Fatal|denied|DENIED|Denied|refused|REFUSED|Refused|exception|EXCEPTION|Exception|timeout|TIMEOUT|Timeout|timed\\s+out|TIMED\\s+OUT|Timed\\s+Out|unreachable|UNREACHABLE|Unreachable|not\\s+found|NOT\\s+FOUND|Not\\s+Found|permission\\s+denied|PERMISSION\\s+DENIED|Permission\\s+Denied|invalid|INVALID|Invalid|aborted|ABORTED|Aborted)\\b","note":"严重错误与失败","color":"#F85149"},{"enabled":true,"pattern":"\\b(?:stopped|STOPPED|Stopped|inactive|INACTIVE|Inactive|disabled|DISABLED|Disabled|dead|DEAD|Dead|exited|EXITED|Exited|killed|KILLED|Killed|unhealthy|UNHEALTHY|Unhealthy|disconnected|DISCONNECTED|Disconnected|offline|OFFLINE|Offline|down|DOWN|Down)\\b","note":"异常退出与不可用","color":"#F0883E"},{"enabled":true,"pattern":"\\b(?:warn|WARN|Warn|warning|WARNING|Warning|deprecated|DEPRECATED|Deprecated|retry|RETRY|Retry|retrying|RETRYING|Retrying|caution|CAUTION|Caution|conflict|CONFLICT|Conflict|unstable|UNSTABLE|Unstable|degraded|DEGRADED|Degraded|throttled|THROTTLED|Throttled|rate\\s+limited|RATE\\s+LIMITED|Rate\\s+Limited)\\b","note":"警告与重试","color":"#D29922"},{"enabled":true,"pattern":"\\b(?:success|SUCCESS|Success|successful|SUCCESSFUL|Successful|successfully|SUCCESSFULLY|Successfully|succeeded|SUCCEEDED|Succeeded|completed|COMPLETED|Completed|passed|PASSED|Passed|healthy|HEALTHY|Healthy|active|ACTIVE|Active|running|RUNNING|Running|connected|CONNECTED|Connected|listening|LISTENING|Listening|enabled|ENABLED|Enabled|ready|READY|Ready|established|ESTABLISHED|Established|online|ONLINE|Online|done|DONE|Done)\\b","note":"正常运行与完成","color":"#3FB950"},{"enabled":true,"pattern":"\\b(?:true|TRUE|True|yes|YES|Yes|ok|OK|Ok)\\b","note":"肯定状态","color":"#3FB950"},{"enabled":true,"pattern":"\\b(?:false|FALSE|False|no|NO|No|fail|FAIL|Fail)\\b","note":"否定状态","color":"#F85149"},{"enabled":true,"pattern":"\\b(?:info|INFO|Info|information|INFORMATION|Information)\\b","note":"日志 INFO","color":"#79C0FF"},{"enabled":true,"pattern":"\\b(?:notice|NOTICE|Notice)\\b","note":"日志 NOTICE","color":"#56D4DD"},{"enabled":true,"pattern":"\\b(?:debug|DEBUG|Debug)\\b","note":"日志 DEBUG","color":"#8B949E"},{"enabled":true,"pattern":"\\b(?:trace|TRACE|Trace|verbose|VERBOSE|Verbose)\\b","note":"日志 TRACE","color":"#8B949E"},{"enabled":true,"pattern":"(?:^|\\s)[bcdlps-][rwxstST-]{9}(?:[+@.])?(?=\\s|$)","note":"文件权限","color":"#8B949E"},{"enabled":true,"pattern":"(?:~?/|\\./|\\.\\./)[A-Za-z0-9_./@+~:-]+","note":"Unix 完整路径","color":"#E3B341"},{"enabled":true,"pattern":"\\b[A-Za-z]:\\\\[^\\s<>\"|?*]+|\\\\\\\\[A-Za-z0-9_.-]+\\\\[^\\s<>\"|?*]+","note":"Windows 与 UNC 路径","color":"#E3B341"},{"enabled":true,"pattern":"\\b[A-Za-z0-9_.-]+\\.(?:sh|bash|zsh|fish|conf|cfg|ini|toml|properties|log|json|jsonl|xml|yaml|yml|service|socket|timer|env|pem|crt|cer|key|pub|sql|db|sqlite3?|py|js|jsx|ts|tsx|mjs|cjs|go|rs|java|kt|c|h|cpp|hpp|rb|php|html|css|scss|md|txt)\\b","note":"常见配置与源码文件","color":"#E3B341"},{"enabled":true,"pattern":"(?:^|\\s)(?:\\.env(?:\\.[A-Za-z0-9_-]+)?|\\.gitignore|\\.dockerignore|\\.bashrc|\\.zshrc|\\.npmrc|\\.ssh/config)(?=\\s|$)","note":"隐藏配置文件","color":"#E3B341"},{"enabled":true,"pattern":"\\b[A-Za-z0-9_.-]+\\.(?:tar(?:\\.(?:gz|bz2|xz|zst))?|tgz|tbz2|zip|7z|gz|xz|zst|deb|rpm|apk|dmg|pkg|iso|whl)\\b","note":"归档与安装包","color":"#E3B341"},{"enabled":true,"pattern":"\\bv?\\d+\\.\\d+\\.\\d+(?:-[A-Za-z0-9.-]+)?(?:\\+[A-Za-z0-9.-]+)?\\b","note":"语义版本","color":"#56D4DD"},{"enabled":true,"pattern":"\\b(?:GigabitEthernet|XGigabitEthernet|TenGigabitEthernet|Ethernet|FastEthernet|10GE|25GE|40GE|100GE|Eth-Trunk|Port-channel|Vlanif|LoopBack)\\s*\\d[0-9/.-]*\\b","note":"网络设备接口","color":"#79C0FF"},{"enabled":true,"pattern":"\\b(?:eth\\d+|ens\\d+[a-z0-9]*|enp\\d+s\\d+[a-z0-9]*|eno\\d+|wlan\\d+|wlp\\d+s\\d+[a-z0-9]*|bond\\d+|br\\d+|docker\\d+|veth[0-9a-f]+|tun\\d+|tap\\d+)\\b","note":"Linux 网络接口","color":"#79C0FF"},{"enabled":true,"pattern":"\\b(?:[Pp][Oo][Rr][Tt]\\s*[:=]?\\s*\\d{1,5}|tcp/\\d{1,5}|udp/\\d{1,5})\\b|:\\d{2,5}\\b","note":"端口标记","color":"#D2A8FF"},{"enabled":true,"pattern":"\\b\\d+(?:\\.\\d+)?\\s?(?:ns|us|µs|μs|ms|msec|s|sec|secs|seconds|min|mins|minutes|hours)\\b","note":"传输耗时","color":"#56D4DD"},{"enabled":true,"pattern":"\\b\\d+(?:\\.\\d+)?\\s?(?:B|KB|MB|GB|TB|PB|KiB|MiB|GiB|TiB|PiB|bytes)\\b","note":"容量与内存","color":"#79C0FF"},{"enabled":true,"pattern":"\\b\\d+(?:\\.\\d+)?\\s?%","note":"百分比","color":"#79C0FF"},{"enabled":true,"pattern":"\\b(?:pid|PID|ppid|PPID|tid|TID)\\s*[:=]?\\s*\\d+\\b","note":"进程与线程 ID","color":"#8B949E"},{"enabled":true,"pattern":"\\bSIG(?:TERM|KILL|SEGV|ABRT|INT|QUIT|HUP|PIPE|BUS|FPE|ILL|STOP|CONT|USR1|USR2)\\b","note":"进程信号","color":"#F0883E"},{"enabled":true,"pattern":"\\b(?:GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS|CONNECT|TRACE)\\b","note":"HTTP 请求方法","color":"#79C0FF"},{"enabled":true,"pattern":"\\b(?:ssh|ssh-add|ssh-keygen|scp|sftp|rsync|curl|wget|ping|ping6|traceroute|tracepath|tcpdump|telnet|nslookup|dig|host|netstat|ss|ifconfig|ip|mtr|nc|ncat|iperf3|openssl)\\b","note":"SSH 与网络命令","color":"#D2A8FF"},{"enabled":true,"pattern":"\\b(?:sudo|su|chmod|chown|chgrp|systemctl|journalctl|service|kill|pkill|killall|reboot|shutdown|mount|umount|sysctl|loginctl|timedatectl|hostnamectl)\\b","note":"系统管理命令","color":"#D2A8FF"},{"enabled":true,"pattern":"\\b(?:git|clone|pull|push|fetch|commit|checkout|switch|merge|rebase|stash|cherry-pick|bisect)\\b","note":"Git 命令","color":"#D2A8FF"},{"enabled":true,"pattern":"\\b(?:docker|podman|kubectl|compose|container|kubernetes|helm|kustomize|crictl|ctr|nerdctl|minikube|k3s|k9s)\\b","note":"Docker 与 Kubernetes 命令","color":"#D2A8FF"},{"enabled":true,"pattern":"\\b(?:apt|apt-get|apt-cache|yum|dnf|rpm|dpkg|pacman|zypper|apk|brew|npm|npx|pnpm|yarn|bun|pip|pip3|pipx|uv|poetry|conda|cargo|rustup|gem|composer)\\b","note":"软件包管理命令","color":"#D2A8FF"},{"enabled":true,"pattern":"\\b(?:mysql|mariadb|psql|pg_dump|pg_restore|redis-cli|redis-server|mongosh|mongodump|mongorestore|sqlplus|sqlite3|clickhouse-client)\\b","note":"数据库客户端","color":"#D2A8FF"},{"enabled":true,"pattern":"\\b(?:ps|top|htop|btop|atop|iotop|iostat|vmstat|mpstat|pidstat|sar|dstat|free|uptime|lsof|strace|perf|nice|renice|pgrep)\\b","note":"进程与性能诊断命令","color":"#D2A8FF"},{"enabled":true,"pattern":"\\b(?:ls|cd|pwd|cat|tail|head|less|find|locate|grep|rg|awk|sed|cut|sort|uniq|wc|tee|df|du|lsblk|blkid|fdisk|parted|smartctl|stat|file|readlink|realpath)\\b","note":"文件与磁盘命令","color":"#D2A8FF"},{"enabled":true,"pattern":"\\b(?:tar|gzip|gunzip|bzip2|xz|zstd|zip|unzip|7z|sha256sum|sha512sum|sha1sum|md5sum|shasum)\\b","note":"归档与校验命令","color":"#D2A8FF"},{"enabled":true,"pattern":"\\b(?:make|cmake|ninja|gcc|g\\+\\+|clang|javac|mvn|gradle|pytest|vitest|jest|eslint|ruff|mypy|tsc)\\b","note":"构建与测试命令","color":"#D2A8FF"},{"enabled":true,"pattern":"\\b(?:terraform|tofu|ansible|ansible-playbook|packer|vagrant|aws|gcloud|az|doctl|flyctl|wrangler)\\b","note":"云与基础设施命令","color":"#D2A8FF"},{"enabled":true,"pattern":"\\b(?:tmux|screen|nohup|watch|timeout|xargs|parallel|setsid)\\b","note":"会话与后台命令","color":"#D2A8FF"},{"enabled":true,"pattern":"\\b(?:iptables|ip6tables|nft|ufw|firewall-cmd|fail2ban-client|sestatus|getenforce|restorecon|auditctl|ausearch)\\b","note":"防火墙与安全命令","color":"#D2A8FF"},{"enabled":true,"pattern":"\\b(?:IN\\s+)?(?:AAAA|CNAME|MX|TXT|NS|SOA|PTR|SRV|CAA|DNSKEY|RRSIG)\\b","note":"DNS 记录类型","color":"#79C0FF"},{"enabled":true,"pattern":"\\b(?:ESTAB|ESTABLISHED|LISTEN|SYN-SENT|SYN-RECV|FIN-WAIT-1|FIN-WAIT-2|TIME-WAIT|CLOSE-WAIT|LAST-ACK|CLOSING)\\b","note":"TCP 连接状态","color":"#56D4DD"},{"enabled":true,"pattern":"\\b(?:TCP|UDP|ICMP|ICMPv6|TLSv1\\.[0-3]|HTTP/[123](?:\\.\\d)?|HTTP2|HTTP3|QUIC)\\b","note":"网络协议","color":"#79C0FF"},{"enabled":true,"pattern":"\\b(?:modified|MODIFIED|Modified|renamed|RENAMED|Renamed|untracked|UNTRACKED|Untracked|changed|CHANGED|Changed|outdated|OUTDATED|Outdated|obsolete|OBSOLETE|Obsolete)\\b","note":"文件变更提示","color":"#D29922"},{"enabled":true,"pattern":"错误|失败|异常|拒绝访问|权限不足|连接超时|无法连接|磁盘已满|内存不足|认证失败","note":"中文错误状态","color":"#F85149"},{"enabled":true,"pattern":"警告|告警|重试|已弃用|即将过期|等待中|降级|限流","note":"中文警告状态","color":"#D29922"},{"enabled":true,"pattern":"成功|已完成|已连接|运行中|已启动|验证通过|健康检查通过","note":"中文成功状态","color":"#3FB950"},{"enabled":true,"pattern":"\\b(?:on|ON|On|off|OFF|Off)\\b","note":"布尔开关","color":"#8B949E"}];
const HL_STYLES = (function(){
  const list = [];
  for (const r of HL_RULES){
    if (!r || !r.enabled || !r.pattern) continue;
    let re;
    try { re = new RegExp(r.pattern, 'g'); } catch(e){ continue; }
    list.push({ re, sgr: hlColor(r.color) });
  }
  return list;
})();
function hlColor(hex){
  const m = /^#?([0-9a-fA-F]{6})$/.exec(String(hex || ''));
  if (!m) return '\x1b[39m';
  const v = parseInt(m[1], 16);
  return `\x1b[38;2;${(v >> 16) & 255};${(v >> 8) & 255};${v & 255}m`;
}
const HL_ESC = /\x1b\[[0-9;?]*[ -/]*[@-~]|\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)/g;
function hlPlain(text, curSgr){
  if (!text) return text;
  const used = new Uint8Array(text.length);
  const claims = [];
  for (const st of HL_STYLES){
    const re = st.re;
    re.lastIndex = 0;
    let m;
    while ((m = re.exec(text)) !== null){
      if (!m[0].length){ re.lastIndex++; continue; }
      const s = m.index, e = s + m[0].length;
      let free = true;
      for (let k = s; k < e; k++){ if (used[k]){ free = false; break; } }
      if (!free) continue;
      used.fill(1, s, e);
      claims.push({ s, e, sgr: st.sgr });
    }
  }
  if (!claims.length) return text;
  claims.sort((a, b)=> a.s - b.s);
  let out = '', pos = 0;
  for (const c of claims){
    if (c.s > pos) out += text.slice(pos, c.s);
    out += c.sgr + text.slice(c.s, c.e) + '\x1b[0m' + curSgr;
    pos = c.e;
  }
  if (pos < text.length) out += text.slice(pos);
  return out;
}
function hlRender(text, state){
  if (!text) return text;
  let out = '', last = 0;
  let sgrList = (state && state.list) ? state.list : [];
  HL_ESC.lastIndex = 0;
  let m;
  while ((m = HL_ESC.exec(text)) !== null){
    const plain = text.slice(last, m.index);
    if (plain) out += hlPlain(plain, sgrList.join(''));
    const seq = m[0];
    out += seq;
    if (/^\x1b\[[0-9;]*m$/.test(seq)){
      const body = seq.slice(2, -1);
      if (body === '' || body === '0') sgrList = [];
      else {
        sgrList.push(seq);
        if (sgrList.length > 6) sgrList.shift();
      }
    }
    last = m.index + seq.length;
  }
  const tail = text.slice(last);
  if (tail) out += hlPlain(tail, sgrList.join(''));
  if (state) state.list = sgrList;
  return out;
}



function syncTermScrollbars(){
  document.querySelectorAll('.term-wrap .xterm-viewport').forEach((vp)=>{
    const on = vp.scrollHeight > vp.clientHeight + 1;
    if (vp.classList.contains('has-sb') !== on) vp.classList.toggle('has-sb', on);
  });
}
setInterval(syncTermScrollbars, 350);
function wsUrl(){
  const p = location.protocol === 'https:' ? 'wss:' : 'ws:';
  return p + '//' + location.host + '/ws';
}
function openWS(s, first){
  if (s.ws && (s.ws.readyState === 0 || s.ws.readyState === 1)) { if (first) wsSend(s, first); return; }
  if (s.kind === 'ssh'){
    if (s.sshWallTimer){ clearTimeout(s.sshWallTimer); s.sshWallTimer = 0; }
    s.sshWallPending = '';
    s.sshWallHoldKind = 0;
  }
  const ws = new WebSocket(wsUrl());
  const gen = (s.connGen || 0) + 1;
  s.connGen = gen;
  s.ws = ws;
  s.fwds = {};
  s.fwdNotified = {};
  if (s === active && $('sshFwdModal') && !$('sshFwdModal').hidden) renderSshFwds();
  ws.onopen = ()=>{
    if (s.connGen !== gen || s.ws !== ws) return;
    s.wsReady = true;
    s.lastRxAt = Date.now();
    if (first) wsSend(s, first);
    else if (s.pending){ wsSend(s, s.pending); s.pending = null; }
  };
  ws.onclose = ()=>{
    if (s.closed || s.connGen !== gen || s.ws !== ws) return;
    const wasConnecting = s.mode === 'connecting';
    s.wsReady = false; s.ws = null;
    s.fwds = {}; s.fwdNotified = {};
    if (s.putWaiters && s.putWaiters.length){
      const ws = s.putWaiters; s.putWaiters = [];
      ws.forEach(w=>w({ok:0, msg:'连接已断开'}));
    }
    if (s.mode === 'live' || s.mode === 'connecting'){
      if (s.kind === 'serial'){
        setMode(s, 'error', '串口连接已断开');
        scheduleSerialReconnect(s);
      } else {
        setMode(s, 'error', '内核连接断开');
        invalidatePresetStatus(s);
      }
    }
    if (s.kind !== 'serial' && wasConnecting && !s.reconPending) connFail('内核连接断开', s);
    if (s.kind !== 'serial') scheduleReconnect(s);
    abortSessionTransfers(s, '已中断');
    if (s === active) hideUploadBar();
  };
  ws.onerror = ()=>{};
  ws.onmessage = (ev)=>{
    if (s.closed || s.connGen !== gen || s.ws !== ws) return;
    s.lastRxAt = Date.now();
    let m; try { m = JSON.parse(ev.data); } catch(e){ return; }
    handleMsg(s, m);
  };
}
function wsSend(s, obj){
  if (!s.ws || s.ws.readyState !== 1) return false;
  s.ws.send(JSON.stringify(obj)); return true;
}
const SSH_WALL_MARKER = 'Broadcast message from ';
function isSshWallHeader(line){
  return /^Broadcast message from\s+.+?\([^()]*\)\s+\([^()]*\):\s*$/.test(String(line || ''));
}
function parseSshWallBody(buf, pos){
  const bodyLines = [];
  while (pos < buf.length){
    const nxt = buf.indexOf('\n', pos);
    if (nxt < 0) return null;
    const line = buf.slice(pos, nxt).replace(/\r$/, '');
    pos = nxt + 1;
    if (!bodyLines.length && line === '') continue;
    if (line === '') return { end: pos, body: bodyLines.join('\n') };
    bodyLines.push(line);
  }
  return null;
}
function parseSshWallBlock(buf, idx){
  const nl = buf.indexOf('\n', idx);
  if (nl < 0) return null;
  const headerLine = buf.slice(idx, nl).replace(/\r$/, '');
  if (!isSshWallHeader(headerLine)) return { bad: true };
  const body = parseSshWallBody(buf, nl + 1);
  if (!body) return null;
  return { end: body.end, headerLine, body: body.body };
}
function sshWallNotify(s, headerLine, body){
  const cleanBody = String(body || '').replace(/\x1b\[[0-?]*[ -\/]*[@-~]/g, '').trim();
  const hm = String(headerLine || '').match(/^Broadcast message from\s+(.+?)\s+\(([^()]*)\)\s+\(([^()]*)\):\s*$/);
  const sender = hm ? hm[1].trim() : '';
  const msg = 'SSH 广播' + (sender ? ' · ' + sender : '') + '：' + (cleanBody || '（空消息）');
  const now = Date.now();
  if (s.lastSshWallMsg === msg && now - (s.lastSshWallAt || 0) < 15000) return;
  s.lastSshWallMsg = msg;
  s.lastSshWallAt = now;
  try { toast(msg, 'warn'); } catch(e){}
}
function sshWallPendingHasBody(pending){
  const idx = pending.indexOf(SSH_WALL_MARKER);
  if (idx < 0) return false;
  const nl = pending.indexOf('\n', idx);
  if (nl < 0) return false;
  let pos = nl + 1;
  while (pos < pending.length){
    const nxt = pending.indexOf('\n', pos);
    if (nxt < 0) return false;
    const line = pending.slice(pos, nxt).replace(/\r$/, '');
    pos = nxt + 1;
    if (line) return true;
  }
  return false;
}
function consumeSshWallPendingBlock(s, pending){
  const idx = pending.indexOf(SSH_WALL_MARKER);
  if (idx < 0) return false;
  const nl = pending.indexOf('\n', idx);
  if (nl < 0) return false;
  const headerLine = pending.slice(idx, nl).replace(/\r$/, '');
  if (!isSshWallHeader(headerLine)) return false;
  let pos = nl + 1;
  const lines = [];
  while (pos < pending.length){
    const nxt = pending.indexOf('\n', pos);
    if (nxt < 0){
      const tail = pending.slice(pos).replace(/\r$/, '');
      if (tail) lines.push(tail);
      break;
    }
    const line = pending.slice(pos, nxt).replace(/\r$/, '');
    pos = nxt + 1;
    if (!lines.length && line === '') continue;
    if (line === '') break;
    lines.push(line);
  }
  sshWallNotify(s, headerLine, lines.join('\n'));
  return true;
}
function flushSshWallPending(s){
  s.sshWallTimer = 0;
  if (!s || s.closed || !s.term) return;
  const pending = s.sshWallPending || '';
  const kind = s.sshWallHoldKind || 0;
  s.sshWallPending = '';
  s.sshWallHoldKind = 0;
  if (!pending) return;
  if (kind === 2){
    if (consumeSshWallPendingBlock(s, pending)) return;
  }
  try {
    if (!s.hlState) s.hlState = {list:[]};
    const out = hlRender(pending, s.hlState);
    const follow = termIsAtBottom(s.term) || !document.hasFocus() || document.hidden;
    s.term.write(out, ()=>{ if (follow) termFollowLatest(s, true); });
  } catch(e){ try { s.term.write(pending); } catch(_){} }
}
function sshFilterTerminalText(s, incoming, final){
  let pending = s.sshWallPending || '';
  const holdWas = s.sshWallHoldKind || 0;
  let incomingText = incoming || '';
  if (pending && holdWas === 2 && incomingText && pending.endsWith('\n') && incomingText[0] !== '\n' && incomingText[0] !== '\r' && sshWallPendingHasBody(pending)){
    if (consumeSshWallPendingBlock(s, pending)){
      pending = '';
      if (incomingText[0] === '\x07') incomingText = incomingText.slice(1);
    }
  }
  let buf = pending + incomingText;
  s.sshWallPending = '';
  s.sshWallHoldKind = 0;
  if (s.sshWallTimer){ clearTimeout(s.sshWallTimer); s.sshWallTimer = 0; }
  let out = '';
  let holdKind = 0;
  while (buf.length){
    const idx = buf.indexOf(SSH_WALL_MARKER);
    if (idx < 0){ holdKind = 0; break; }
    if (idx > 0){
      const prev = buf[idx - 1];
      if (prev !== '\n' && prev !== '\r' && prev !== '\x07'){
        const cut = idx + 1;
        out += buf.slice(0, cut);
        buf = buf.slice(cut);
        continue;
      }
    }
    let start = idx;
    while (start > 0 && (buf[start - 1] === '\n' || buf[start - 1] === '\r' || buf[start - 1] === '\x07')) start--;
    const parsed = parseSshWallBlock(buf, idx);
    if (!parsed){
      out += buf.slice(0, start);
      buf = buf.slice(start);
      holdKind = 2;
      break;
    }
    if (parsed.bad){
      out += buf.slice(0, idx + SSH_WALL_MARKER.length);
      buf = buf.slice(idx + SSH_WALL_MARKER.length);
      continue;
    }
    out += buf.slice(0, start);
    sshWallNotify(s, parsed.headerLine, parsed.body);
    buf = buf.slice(parsed.end);
    if (buf[0] === '\x07') buf = buf.slice(1);
  }
  if (buf && holdKind === 0){
    let hold = 0;
    let j = buf.length;
    while (j > 0 && (buf[j - 1] === '\n' || buf[j - 1] === '\r')) j--;
    if (j < buf.length){
      hold = buf.length - j;
    } else {
      for (let k = Math.min(SSH_WALL_MARKER.length - 1, buf.length); k >= 1; k--){
        if (buf.endsWith(SSH_WALL_MARKER.slice(0, k))){
          const st = buf.length - k;
          if (st === 0 || buf[st - 1] === '\n' || buf[st - 1] === '\r' || buf[st - 1] === '\x07'){
            let h = st;
            while (h > 0 && (buf[h - 1] === '\n' || buf[h - 1] === '\r' || buf[h - 1] === '\x07')) h--;
            hold = buf.length - h;
            break;
          }
        }
      }
    }
    if (hold > 0 && !final){
      if (hold < buf.length) out += buf.slice(0, buf.length - hold);
      buf = buf.slice(buf.length - hold);
      holdKind = 1;
    } else {
      out += buf;
      buf = '';
    }
  }
  if (!buf) holdKind = 0;
  s.sshWallPending = buf;
  s.sshWallHoldKind = holdKind;
  if (buf && !final){
    const delay = holdKind === 2 ? 180 : 70;
    s.sshWallTimer = setTimeout(()=>flushSshWallPending(s), delay);
  } else if (buf && final){
    out += buf;
    s.sshWallPending = '';
    s.sshWallHoldKind = 0;
  }
  return out;
}
function handleMsg(s, m){
  if (!s || s.closed) return;
  if (s.kind === 'serial'){ handleSerialMsg(s, m); return; }
  switch(m.t){
    case 'hello':
      break;
    case 'status':{
      const st = m.state;
       
      if (s.manualDisconnect && s.mode === 'idle') break;
      if (st === 'connecting') { setMode(s, 'connecting', m.msg || '正在握手'); connStep(m.msg || '正在握手'); }
      else if (st === 'live') {
        cancelReconnect(s);
        s.reconCount = 0;
        s.connectedAt = Date.now();
        s.lastRxAt = Date.now();
        s.probeFails = 0;
        s.liveOnce = true;
        s.everLive = true;
        s.sessionEnded = false;
        s.sessionEndedNotified = false;
        s.disconnectedNotified = false;
        s.retryingNotified = false;
        if (s.presetIndex >= 0) setPresetStatus(s.presetIndex, true);
        if (m.lat !== undefined) s.latency = +m.lat;
        if (m.fp){ s.fp = m.fp; s.crypto = m.crypto || s.crypto || ''; checkHostKey(s); if (s === active) updateSessionFingerprint(s); }
        setMode(s, 'live', m.msg || '已连接');
        connSuccess();
        if (s.reconPending){ s.reconPending = false; toast(s.manualRetry ? '已重新连接' : '已自动重连', 'ok'); s.manualRetry = false; }
      }
      else if (st === 'error'){
        setMode(s, 'error', m.msg || '连接失败');
        if (!s.reconPending) connFail(m.msg || '连接失败', s);
        scheduleReconnect(s);
      }
      else if (st === 'closed'){
        setMode(s, 'idle', '已断开');
        abortSessionTransfers(s, '已中断');
        if (s === active) hideUploadBar();
        scheduleReconnect(s);
      }
      break;
    }
    case 'pty':{
      if (s.manualDisconnect && s.mode === 'idle') break;
      const bytes = b64ToBytes(m.b || '');
      let trigText = '';
      let follow = false;
      try {
        follow = termIsAtBottom(s.term) || !document.hasFocus() || document.hidden;
        if (!s.dec) s.dec = new TextDecoder('utf-8');
        if (!s.hlState) s.hlState = {list:[]};
        let text = s.dec.decode(bytes, {stream:true});
        if (s.kind === 'ssh' && text) text = sshFilterTerminalText(s, text, false);
        trigText = text;
        if (text){
          trackSessionCwd(s, text);
          const out = hlRender(text, s.hlState);
          s.term.write(out, ()=>{ if (follow) termFollowLatest(s, true); });
        }
      } catch(e){ s.term.write(bytes); }
      if (follow) termFollowLatest(s, true);
      if (trigText) checkTriggers(s, trigText);
      s.rx += bytes.length; if (s === active) updateCounters(s);
      break;
    }
    case 'files':{
      if (m.path && m.path !== s.cwd) break;
      s.files = { path:m.path, items:m.items || [] };
      s.cwd = m.path;
      s.treeFootText = 'SFTP · ' + m.path;
      if (s === active){ setFilePathValue(m.path); el.treeFoot.textContent = s.treeFootText; drawFiles(s, m.path, m.items || []); }
      if (m.err) toast(m.err, 'err');
      break;
    }
    case 'tree':{
      renderTree(s, m.path, m.items || []);
      if (m.err) toast(m.err, 'err');
      break;
    }
    case 'fwd':{
      if (!s.fwds) s.fwds = {};
      const prev = s.fwds[m.id] || {};
      s.fwds[m.id] = {
        id: m.id,
        state: m.state || prev.state || 'starting',
        mode: m.mode || prev.mode || '',
        listen: m.listen || prev.listen || '',
        target: m.target || prev.target || '',
        msg: m.msg || ''
      };
      if (m.state === 'stopped') delete s.fwds[m.id];
      if (s === active) renderSshFwds();
      if (m.state === 'error') toast(m.msg || '端口转发失败', 'err');
      else if (m.state === 'listening'){
        if (!s.fwdNotified) s.fwdNotified = {};
        if (!s.fwdNotified[m.id]){
          s.fwdNotified[m.id] = 1;
          toast(m.msg || '端口转发已启动', 'ok');
        }
      }
      break;
    }
    case 'stats': renderStats(s, m.d || {}); break;
    case 'file': onFileContent(s, m); break;
    case 'saved': onSaved(s, m); break;
    case 'op':{
      if (m.kind === 'kill'){
        if (m.ok) setTimeout(()=>{ if (s.mode === 'live') wsSend(s, {t:'refreshstats'}); }, 700);
        break;
      }
      if (m.kind === 'copy'){
        const t = sessTransfers(s).find(x=>x.status === 'running' && x.path === m.path && x.toPath === m.to);
        if (t) finishTransfer(t, !!m.ok, {msg:m.msg, size:t.size});
      }
      if (m.kind === 'rename'){
        const t = sessTransfers(s).find(x=>x.status === 'running' && x.type === 'rename' && x.path === m.path);
        if (t) finishTransfer(t, !!m.ok, {msg:m.msg});
      }
      if (s === active && s.mode === 'live' && ['mkdir','rename','remove','copy','chmod'].includes(m.kind)){
        wsSend(s, {t:'ls', path:s.cwd});
        if (['mkdir','rename','remove','copy'].includes(m.kind) && s.treeLoaded) refreshTree(s);
      }
      break;
    }
    case 'put': onPutChunk(s, m); break;
    case 'exists': onExists(s, m); break;
    case 'stat': onStat(s, m); break;
    case 'promoted': onPromoted(s, m); break;
    case 'dl': onDownload(s, m); break;
    case 'dlprog':{
      let t = null;
      if (m.id) t = sessTransfers(s).find(x=>x.type === 'download' && x.id === m.id && x.status === 'running');
      if (!t) t = sessTransfers(s).find(x=>x.type === 'download' && x.path === m.path && x.status === 'running');
      if (t){
        if (m.file_count != null) t.fileCount = Number(m.file_count) || 0;
        if (m.total > 0) updateTransfer(t, m.size / m.total * 100, m.unit === 'files' ? (m.bytes || 0) : m.size);
        else if (m.size){ t.bytes = m.size; renderTransferHistory(); }
      }
      break;
    }
    case 'copyprog':{
      const t = sessTransfers(s).find(x=>x.status === 'running' && x.path === m.from && x.toPath === m.to);
      if (t){
        if (Number(m.total) > 0) t.size = Number(m.total);
        t.files = Number(m.files) || 0;
        t.dirs = Number(m.dirs) || 0;
        const bytes = Number(m.bytes) || 0;
        const pct = t.size > 0 ? bytes / t.size * 100 : 0;
        updateTransfer(t, pct, bytes);
      }
      break;
    }
    case 'dlfile':{
      const wasCanceled = sessTransfers(s).some(x=>x.type === 'download' && (m.id ? x.id === m.id : x.path === m.path) && (x.canceled || x.paused));
      finishDownloadByPath(s, m.path, !!m.ok, m);
      if (wasCanceled) break;
      if (m.ok) toast(m.msg || ('已保存到 ' + (m.local || 'Downloads')), 'ok');
      else toast(m.msg || '下载失败', 'err');
      break;
    }
    case 'toast': toast(m.msg || '', m.kind || ''); break;
  }
}
function setMode(s, mode, text){
  if (s && s.kind === 'serial' && mode !== 'live' && s.serialTimed && s.serialTimed.timer){
    stopSerialTimed(s, true);
  }
  s.mode = mode;
  if (mode !== 'live') s.latency = -1;
  if (text) s.statusText = text;
  if (s.pane){
    if (s.owner === active && s.owner.serialView) applyStatusDom(s);
    updateSerialBar(s);
    updateSerialPaneUI(s);
    return;
  }
  if (s === active){
    applyStatusDom(s);
    updateButtons();
     
    el.termBoot.classList.add('hide');
  }
  if (mode === 'live' && !s.treeLoaded && s.kind === 'ssh'){
    s.treeLoaded = true;
    wsSend(s, {t:'tree', path:'/'});
    lsPath(s, '/');
  }
  if (s === active) updateConnToggle(s);
  if (s === active && s.kind === 'adb') syncAdbConnbar(s);
  updateSerialBar(s);
  renderTabs();
}



function serialCfgText(s){
  const q = serialUiCfg(s);
  const baud = Number(q.baud || (s && s.port) || 1500000);
  const bits = Number(q.dataBits || 8);
  const pf = {none:'N', odd:'O', even:'E', mark:'M', space:'S'}[q.parity || 'none'] || 'N';
  const stop = String(q.stop || '1');
  const flow = {rts:'RTS/CTS', xon:'XON/XOFF'}[q.flow || ''] || '';
  return baud + ' · ' + bits + pf + stop + (flow ? ' · ' + flow : '');
}
function serialParityName(q){
  return {none:'无', odd:'奇', even:'偶', mark:'Mark', space:'Space'}[(q && q.parity) || 'none'] || '无';
}
function serialEncodingName(q){
  const v = String((q && q.encoding) || 'utf-8');
  const map = { 'utf-8':'UTF-8', gbk:'GBK', ascii:'ASCII', latin1:'Latin-1' };
  return map[v.toLowerCase()] || v.toUpperCase();
}
function serialEncodingValue(text){
  const t = String(text || '').trim();
  const low = t.toLowerCase().replace(/\s+/g, '');
  if (low === 'utf8' || low === 'utf-8') return 'utf-8';
  if (low === 'latin1' || low === 'latin-1') return 'latin1';
  return t;
}
function serialEolName(q){
  const v = String((q && q.eol) || 'crlf');
  const map = { none:'无行尾', cr:'CR', lf:'LF', crlf:'CRLF' };
  return map[v.toLowerCase()] || v.toUpperCase();
}
function serialEolValue(text){
  const t = String(text || '').trim().toLowerCase();
  if (!t || t === 'none' || t === '无' || t === '无行尾') return 'none';
  if (t === 'crlf' || t === '\\r\\n' || t === '0d0a') return 'crlf';
  if (t === 'lf' || t === '\\n' || t === '0a') return 'lf';
  if (t === 'cr' || t === '\\r' || t === '0d') return 'cr';
  return '';
}
function serialFrameParse(text){
  const m = String(text || '').trim().toUpperCase().match(/^([5-8])\s*([NEOMS])\s*(1(?:\.5)?|2)$/);
  if (!m) return null;
  const pmap = { N:'none', E:'even', O:'odd', M:'mark', S:'space' };
  return { dataBits:parseInt(m[1], 10), parity:pmap[m[2]], stop:m[3] };
}
function serialFrameText(q){
  const bits = Number((q && q.dataBits) || 8);
  const pf = {none:'N', odd:'O', even:'E', mark:'M', space:'S'}[(q && q.parity) || 'none'] || 'N';
  return bits + pf + String((q && q.stop) || '1');
}
function serialModeText(s){
  if (!s) return '未连接';
  if (s.statusText) return s.statusText;
  return {live:'已连接', connecting:'正在打开', error:'打开失败', idle:'未连接'}[s.mode] || '未连接';
}
function serialVisible(s){
  return !!s && (s === active || (s.pane && s.owner === active && s.owner.serialView));
}
function updateSessionFingerprint(s){
  if (!el.ovFp) return;
  const fp = (s && s.kind === 'ssh' && s.fp) ? String(s.fp) : '';
  if (!fp){
    el.ovFp.textContent = '—';
    el.ovFp.title = '';
    el.ovFp.classList.remove('has-fp', 'changed');
    return;
  }
  const body = fp.replace(/^SHA1:/i, '');
  el.ovFp.textContent = body.length > 20 ? body.slice(0, 20) + '…' : body;
  const changed = !!(s && s.hostKeyChanged);
  el.ovFp.title = fp + (s && s.crypto ? '\n加密：' + s.crypto : '') +
    (changed ? '\n⚠ 与上次记录的主机指纹不一致，可能存在中间人攻击' : '\n点击复制完整指纹');
  el.ovFp.classList.add('has-fp');
  el.ovFp.classList.toggle('changed', changed);
}
const HOSTKEY_STORE_KEY = 'sshlink.hostkeys';
function loadHostKeys(){
  try { return JSON.parse(localStorage.getItem(HOSTKEY_STORE_KEY) || '{}') || {}; }
  catch(e){ return {}; }
}


function checkHostKey(s){
  if (!s || s.kind !== 'ssh' || s.temp || !s.fp || !s.host || !s.port) return;
  const key = String(s.host).toLowerCase() + ':' + String(s.port);
  const map = loadHostKeys();
  if (!map[key]){
    map[key] = String(s.fp);
    try { localStorage.setItem(HOSTKEY_STORE_KEY, JSON.stringify(map)); } catch(e){}
    return;
  }
  if (map[key] !== String(s.fp)){
    s.hostKeyChanged = true;
    s.hostKeyOld = map[key];
    toast('主机指纹已变化：' + s.host + ':' + s.port + '，可能存在中间人攻击，请核对后再操作', 'err');
  }
}
function serialUiCfg(s){
  return (s && s.serial) ? s.serial : {};
}
const SERIAL_SAVE_KEYS = ['port','baud','dataBits','parity','stop','flow','encoding','eol','hex','timestamp','echo'];
function serialSnapshot(q){
  q = q || {};
  return {
    port:String(q.port || '').toUpperCase(),
    baud:Number(q.baud || 1500000),
    dataBits:Number(q.dataBits || 8),
    parity:String(q.parity || 'none').toLowerCase(),
    stop:String(q.stop || '1'),
    flow:String(q.flow || 'none').toLowerCase(),
    encoding:String(q.encoding || 'utf-8').toLowerCase(),
    eol:String(q.eol || 'crlf').toLowerCase(),
    hex:!!q.hex,
    timestamp:q.timestamp !== false,
    echo:!!q.echo
  };
}
function serialSnapshotsEqual(a, b){
  const x = serialSnapshot(a);
  const y = serialSnapshot(b);
  return SERIAL_SAVE_KEYS.every(k => String(x[k]) === String(y[k]));
}
function setTopComboValue(input, val){
  if (input && document.activeElement !== input) input.value = String(val);
}
function markSerialLeftCurrent(port){
  if (!el.serialLeftList) return;
  const cur = String(port || '').toUpperCase();
  el.serialLeftList.querySelectorAll('.serial-port-row-item').forEach(btn=>{
    btn.classList.toggle('cur', String(btn.dataset.port || '').toUpperCase() === cur);
  });
}
function updateSerialBar(s){
  if (!el.serialbar) return;
  if (!s || s.kind !== 'serial'){
    if (!active || active.kind !== 'serial'){
      el.serialbar.classList.add('hide');
      markSaveButton(el.btnSerialSave, false);
    }
    return;
  }
  const visible = (s === active) || (s.pane && s.owner === active && s.owner.serialView);
  if (!visible) return;
  if (s.pane) el.serialbar.classList.add('hide');
  else el.serialbar.classList.remove('hide');
  const q = serialUiCfg(s);
  if (el.serialHostLabel) el.serialHostLabel.textContent = q.port || s.host || '选择串口';
  if (el.serialName) el.serialName.textContent = q.port || s.host || 'COM';
  if (el.serialCfg) el.serialCfg.textContent = serialCfgText(s);
  if (el.serialState) el.serialState.textContent = serialModeText(s);
  if (el.serialDot){
    el.serialDot.className = 'serial-dot' +
      (s.mode === 'live' ? ' live' : s.mode === 'connecting' ? ' connecting' : s.mode === 'error' ? ' error' : '');
    el.serialDot.title = serialModeText(s);
  }
  el.serialStats.textContent = 'RX ' + fmtBytes(s.rx) + ' · TX ' + fmtBytes(s.tx);
  if (el.serialLeftPort) el.serialLeftPort.textContent = q.port || s.host || '—';
  markSerialLeftCurrent(q.port || s.host || '');
  if (el.serialLeftBaud) el.serialLeftBaud.textContent = String(q.baud || s.port || 1500000);
  setTopComboValue(el.serialTopBaudInput, String(q.baud || s.port || 1500000));
  setTopComboValue(el.serialTopFrameInput, serialFrameText(q));
  setTopComboValue(el.serialTopEncodingInput, serialEncodingName(q));
  setTopComboValue(el.serialTopEolInput, serialEolName(q));
  if (el.serialInfoPort){
    el.serialInfoPort.textContent = q.port || s.host || '—';
    el.serialInfoBaud.textContent = String(q.baud || s.port || 1500000);
    el.serialInfoBits.textContent = String(Number(q.dataBits || 8));
    el.serialInfoFrame.textContent = serialParityName(q) + ' / ' + String(q.stop || '1');
    el.serialInfoEncoding.textContent = serialEncodingName(q);
    el.serialInfoEol.textContent = serialEolName(q);
    el.serialInfoRx.textContent = fmtBytes(s.rx);
    el.serialInfoTx.textContent = fmtBytes(s.tx);
    el.serialInfoState.textContent = serialModeText(s);
    el.serialInfoState.className = 'serial-info-state' +
      (s.mode === 'live' ? ' live' : s.mode === 'error' ? ' error' : '');
    if (el.btnSerialInfoConn){
      el.btnSerialInfoConn.textContent = s.mode === 'live' ? '断开' : s.mode === 'connecting' ? '取消' : s.mode === 'error' ? '重连' : '连接';
    }
  }
  el.btnSerialHex.classList.toggle('on', !!q.hex);
  el.btnSerialTs.classList.toggle('on', q.timestamp !== false);
  el.btnSerialEcho.classList.toggle('on', !!q.echo);
  const st = s.mode === 'live' ? 'live' : s.mode === 'connecting' ? 'connecting' : s.mode === 'error' ? 'error' : 'idle';
  el.btnSerialConn.dataset.state = st;
  const label = el.btnSerialConn.querySelector('.btn-label');
  if (label) label.textContent = st === 'live' ? '断开' : st === 'connecting' ? '取消' : st === 'error' ? '重连' : '连接';
  el.btnSerialConn.title = st === 'live' ? '关闭串口' : st === 'error' ? '重新打开串口' : '打开串口';
  updateSerialPaneUI(s);
  updateSerialTimedUI(s);
  updateSerialLineUI(s);
  updateSerialPauseButtons(s);
  if (s.kind === 'serial') updateSerialLogUI(s);
  syncSerialSaveState(s);
}
function updateSerialPauseButtons(s){
  const b1 = $('btnSerialPause');
  if (b1){
    const show = !!(s && s.kind === 'serial' && !s.pane && s.mode === 'live');
    b1.hidden = !show;
    const paused = !!(s && s.serialPaused);
    b1.textContent = paused ? '继续' : '暂停';
    b1.classList.toggle('on', paused);
    b1.title = paused ? '继续显示并回放缓存输出' : '暂停终端显示（串口仍在后台接收）';
  }
  const b2 = $('btnSerialPanePause');
  if (b2){
    const show = !!(s && s.kind === 'serial' && s.pane && s.mode === 'live');
    b2.hidden = !show;
    const paused = !!(s && s.serialPaused);
    b2.textContent = paused ? '继续' : '暂停';
    b2.classList.toggle('on', paused);
  }
}
function resetSerialPause(s){
  if (!s) return;
  s.serialPaused = false;
  s.serialPauseBuf = [];
  s.serialPauseBytes = 0;
  resetSerialPretty(s);
}
function toggleSerialPause(s){
  if (!s || s.kind !== 'serial'){ toast('请先选择串口会话', 'err'); return; }
  if (s.mode !== 'live'){ toast('请先连接串口', 'err'); return; }
  if (!s.serialPaused){
    s.serialPaused = true;
    s.serialPauseBuf = s.serialPauseBuf || [];
    s.serialPauseBytes = 0;
    toast('已暂停终端显示，串口仍在后台接收', 'ok');
  } else {
    const buf = s.serialPauseBuf || [];
    s.serialPaused = false;
    s.serialPauseBuf = [];
    s.serialPauseBytes = 0;
    if (buf.length && s.term){
      try { s.term.write(buf.join(''), ()=>serialFollowBottom(s)); } catch(e){}
    }
    serialFollowBottom(s);
    toast('已继续显示串口输出', 'ok');
  }
  updateSerialPauseButtons(s);
  if (s === active) updateSerialBar(s);
  if (s.pane) updateSerialPaneUI(s);
}
function serialLineState(s){
  if (!s.serialLine) s.serialLine = {dtr:true, rts:true, cts:false, dsr:false, cd:false, ri:false};
  return s.serialLine;
}
function updateSerialLineUI(s){
  if (!el.btnSerialLine) return;
  const live = !!(s && s.kind === 'serial' && s.mode === 'live');
  const st = serialLineState(s || {});
  const setPin = (node, on)=>{
    if (!node) return;
    node.classList.toggle('on', !!(live && on));
  };
  setPin(el.serialPinCts, st.cts);
  setPin(el.serialPinDsr, st.dsr);
  setPin(el.serialPinCd, st.cd);
  setPin(el.serialPinRi, st.ri);
  const setSw = (node, on)=>{
    if (!node) return;
    node.classList.toggle('on', !!(live && on));
    node.setAttribute('aria-pressed', on ? 'true' : 'false');
    node.disabled = !live;
  };
  setSw(el.serialDtrToggle, st.dtr);
  setSw(el.serialRtsToggle, st.rts);
  if (el.serialBreakBtn) el.serialBreakBtn.disabled = !live;
  el.btnSerialLine.classList.toggle('on', live && !!el.serialLinePop && !el.serialLinePop.hidden);
}
function serialLineSend(patch){
  const s = active;
  if (!s || s.kind !== 'serial' || s.mode !== 'live'){ toast('请先连接串口', 'err'); return false; }
  if (!wsSend(s, Object.assign({t:'serial_line'}, patch))){ toast('串口未连接', 'err'); return false; }
  return true;
}
function syncSerialSaveState(s){
  if (!el.btnSerialSave) return;
  s = s || serialTargetForUi();
  if (!s || s.kind !== 'serial' || s.pane || !s.serialSaved){ markSaveButton(el.btnSerialSave, false); return; }
  markSaveButton(el.btnSerialSave, !serialSnapshotsEqual(s.serial, s.serialSaved));
}
function updateSerialLogUI(p){
  if (!p || (!p.pane && p.kind !== 'serial')) return;
  const q = p.serial || {};
  if (el.serialPower){
    el.serialPower.checked = p.mode === 'live' || p.mode === 'connecting';
    const hint = p.mode === 'live' ? '已连接，关闭开关会断开串口'
      : p.mode === 'connecting' ? '正在打开串口…'
      : p.mode === 'error' ? '打开失败，可关闭再打开重试'
      : '已断开，打开开关后连接串口';
    el.serialPowerHint.textContent = hint;
    el.serialPower.disabled = false;
  }
  if (el.serialLogEnabled) el.serialLogEnabled.checked = q.logEnabled !== false;
  if (el.serialLogRx) el.serialLogRx.checked = q.logRx !== false;
  if (el.serialLogTx) el.serialLogTx.checked = q.logTx !== false;
  if (el.serialLogHex) el.serialLogHex.checked = q.logHex !== false;
  if (el.serialPaneTs) el.serialPaneTs.checked = q.timestamp !== false;
  if (el.serialPaneEcho) el.serialPaneEcho.checked = !!q.echo;
  if (el.serialLogDir && document.activeElement !== el.serialLogDir){
    el.serialLogDir.value = q.logDir || p.logDir || '';
    el.serialLogDir.title = el.serialLogDir.value;
  }
  if (el.serialLogFile){
    const full = p.logFile || '';
     
    el.serialLogFile.textContent = full || '未生成日志文件';
    el.serialLogFile.dataset.path = full;
    el.serialLogFile.classList.toggle('has-file', !!full);
    el.serialLogFile.title = full ? ('点击复制完整路径：' + full) : '尚未生成日志文件';
  }
  updateSerialLogView(p, true);
}
 
function serialLogSnapshot(p){
  if (!p || !p.term) return '';
  const b = p.term.buffer.active;
  if (!b) return '';
  const total = b.length || 0;
  const start = Math.max(0, b.baseY + total - 80);
  const rows = [];
  for (let i=start;i<b.baseY + total;i++){
    const line = b.getLine(i);
    if (!line) continue;
    rows.push(line.translateToString(true).replace(/\s+$/,''));
  }
  while (rows.length && !rows[0]) rows.shift();
  while (rows.length && !rows[rows.length - 1]) rows.pop();
  return rows.join('\n');
}
function updateSerialLogView(p, force){
  if (!p || p.kind !== 'serial' || !el.serialLogView || !serialVisible(p)) return;
  const text = serialLogSnapshot(p);
  if (!force && text === p.logViewText) return;
  const view = el.serialLogView;
  const atBottom = view.scrollTop + view.clientHeight >= view.scrollHeight - 6;
  p.logViewText = text;
  view.textContent = text;
  if (force || atBottom) view.scrollTop = view.scrollHeight;
}
function scheduleSerialLogView(p){
  if (!p || p.kind !== 'serial' || !serialVisible(p)) return;
  if (p.logViewTimer) return;
  p.logViewTimer = setTimeout(()=>{
    p.logViewTimer = 0;
    updateSerialLogView(p, false);
  }, 220);
}
function updateSerialPaneUI(p){
  if (!p || !p.pane || !el.serialPaneName) return;
  const q = p.serial || {};
  el.serialPaneName.textContent = q.port || p.host || 'COM';
  el.serialPaneCfg.textContent = serialCfgText(p);
  el.serialPaneState.textContent = serialModeText(p);
  el.serialPaneState.className = 'serial-pane-state' +
    (p.mode === 'live' ? ' live' : p.mode === 'error' ? ' error' : '');
  el.serialPaneDot.className = 'serial-dot' +
    (p.mode === 'live' ? ' live' : p.mode === 'connecting' ? ' connecting' : p.mode === 'error' ? ' error' : '');
  el.serialPaneStats.textContent = 'RX ' + fmtBytes(p.rx) + ' · TX ' + fmtBytes(p.tx);
  el.serialPaneEol.value = q.eol || 'crlf';
  el.btnSerialPaneHex.classList.toggle('on', !!q.hex);
  el.serialPaneInput.placeholder = q.hex ? '输入 HEX 字节，如 01 03 00 00' : '输入要发送的数据，Enter 发送';
  el.btnSerialPaneConn.textContent = p.mode === 'live' ? '断开' : p.mode === 'connecting' ? '取消' : p.mode === 'error' ? '重连' : '连接';
  updateSerialPauseButtons(p);
  updateSerialLogUI(p);
}
function serialStamp(){
  const d = new Date();
  const p = v=>String(v).padStart(2, '0');
  return p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds()) + '.' + String(d.getMilliseconds()).padStart(3, '0');
}


function serialStampText(s, text, enabled){
  const parts = String(text == null ? '' : text).split('\n');
  const stamp = '\x1b[2m[' + serialStamp() + ']\x1b[22m ';
  let out = '';
  for (let i=0;i<parts.length;i++){
    if (i) out += '\n';
    const line = parts[i];
    const atLineStart = i > 0 || s.serialLineStart !== false;
    if (line && atLineStart && enabled) out += stamp;
    out += line;
  }
  s.serialLineStart = parts[parts.length - 1] === '';
  return out;
}
function serialDecode(s, bytes){
  

  const q = serialUiCfg(s);
  if (q.hex){
    const hex = Array.from(bytes, b=>b.toString(16).padStart(2, '0').toUpperCase()).join(' ');
    return hex + ' ';
  }
  let enc = q.encoding || 'utf-8';
  if (enc === 'latin1') enc = 'windows-1252';
  try {
    if (!s.serialDec || s.serialDecEnc !== enc){
      s.serialDec = new TextDecoder(enc, {fatal:false});
      s.serialDecEnc = enc;
    }
    let text = s.serialDec.decode(bytes, {stream:true});
    if (q.encoding === 'ascii') text = text.replace(/[^\x09\x0A\x0D\x20-\x7E]/g, '.');
    return text;
  } catch(e){
    return bytesToText(bytes);
  }
}
function termIsAtBottom(t){
  try {
    const b = t && t.buffer && t.buffer.active;
    if (!b) return true;
    return b.viewportY >= b.baseY - 1;
  } catch(e){ return true; }
}
function termScrollBottom(s){
  try { if (s && s.term && !s.closed) s.term.scrollToBottom(); } catch(e){}
}
function termFollowLatest(s, force){
  if (!s || !s.term || s.closed) return;
  if (s.kind === 'serial'){
    if (serialUiCfg(s).autoscroll === false) return;
  } else if (!force && s.autoscroll === false){
    return;
  }
  const run = ()=>termScrollBottom(s);
  run();
  setTimeout(run, 0);
  setTimeout(run, 60);
  requestAnimationFrame(run);
}
function serialFmtCharWidth(ch){
  const cp = ch.codePointAt(0);
  if (cp === 9) return 4;
  if (cp < 32 || (cp >= 0x7f && cp < 0xa0)) return 0;
  if ((cp >= 0x1100 && cp <= 0x115f) || (cp >= 0x2e80 && cp <= 0xa4cf) || (cp >= 0xac00 && cp <= 0xd7a3) || (cp >= 0xf900 && cp <= 0xfaff) || (cp >= 0xfe30 && cp <= 0xfe6f) || (cp >= 0xff00 && cp <= 0xff60) || (cp >= 0xffe0 && cp <= 0xffe6) || (cp >= 0x1f300 && cp <= 0x1faff)) return 2;
  return 1;
}
function serialAnsiTokens(line){
  const tokens = [];
  const re = /\x1b\[[0-9;?]*[ -/]*[@-~]|\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)/g;
  let last = 0, m;
  const addChars = (str)=>{
    for (const ch of Array.from(str)){
      if (ch === '\r') continue;
      tokens.push({ t: ch, w: serialFmtCharWidth(ch), esc: false });
    }
  };
  while ((m = re.exec(line)) !== null){
    if (m.index > last) addChars(line.slice(last, m.index));
    tokens.push({ t: m[0], w: 0, esc: true });
    last = m.index + m[0].length;
  }
  if (last < line.length) addChars(line.slice(last));
  return tokens;
}
function serialWrapAnsiLine(line, firstLimit, nextLimit, indent){
  const tokens = serialAnsiTokens(line);
  const pad = ' '.repeat(indent);
  let out = '', col = 0, limit = firstLimit, has = false, pending = '', word = null;
  const flushWord = ()=>{
    if (!word) return;
    const w = word;
    word = null;
    if (has && col + w.width > limit){
      out += '\r\n' + pad;
      col = indent; limit = nextLimit; has = true;
    }
    if (col + w.width <= limit){
      for (const p of w.parts) out += p.t;
      col += w.width; has = true;
      return;
    }
    let pre = '';
    for (const p of w.parts){
      if (p.esc){ pre += p.t; continue; }
      if (col + p.w > limit && has){
        out += pre; pre = '';
        out += '\r\n' + pad;
        col = indent; limit = nextLimit; has = true;
      }
      out += pre; pre = '';
      out += p.t; col += p.w; has = true;
    }
    if (pre) out += pre;
  };
  for (const tk of tokens){
    if (tk.esc){
      if (word) word.parts.push(tk); else pending += tk.t;
      continue;
    }
    if (tk.t === ' ' || tk.t === '\t'){
      flushWord();
      const sw = tk.t === '\t' ? 4 : 1;
      if (has && col + sw > limit){
        out += pending; pending = '';
        out += '\r\n' + pad;
        col = indent; limit = nextLimit; has = true;
        continue;
      }
      if (pending){ out += pending; pending = ''; }
      out += tk.t === '\t' ? '    ' : tk.t;
      col += sw; has = true;
      continue;
    }
    if (!word) word = { parts: [], width: 0 };
    if (pending){ word.parts.push({ t: pending, w: 0, esc: true }); pending = ''; }
    word.parts.push(tk);
    word.width += tk.w;
  }
  flushWord();
  out += pending;
  return out;
}
function serialPrettyLine(s, line, q){
  line = String(line == null ? '' : line).replace(/\r$/, '');
  if (!line) return '';
  const plain = stripTerminalAnsi(line);
  const noStamp = plain.replace(/^\s*\[\d{2}:\d{2}:\d{2}\.\d{3}\]\s?/, '');
  if (!/^\s*(\[\s*\d+(?:[.:]\d+)?\]|\d{2}[-:]\d{2}\s+\d{2}:\d{2}:\d{2}|[VDIWEFA]\/)/.test(noStamp)) return line;
  const cols = Math.max(40, Number(s && s.term && s.term.cols) || 120) - 1;
  const hasStamp = /^\s*\[\d{2}:\d{2}:\d{2}\.\d{3}\]/.test(plain);
  const indent = hasStamp ? 15 : 2;
  return serialWrapAnsiLine(line, cols, Math.max(20, cols - indent), indent);
}
function serialFlushPretty(s){
  if (!s) return;
  if (s.serialPrettyTimer){ clearTimeout(s.serialPrettyTimer); s.serialPrettyTimer = 0; }
  const rest = s.serialPrettyBuf || '';
  s.serialPrettyBuf = '';
  if (!rest || s.closed || !s.term) return;
  const q = serialUiCfg(s);
  serialWriteDisplay(s, serialPrettyLine(s, rest, q));
  scheduleSerialLogView(s);
}
function serialPrettyFeed(s, text, q){
  if (!text || !s || !s.term || q.hex) return text || '';
  s.serialPrettyBuf = (s.serialPrettyBuf || '') + text;
  let out = '', idx;
  while ((idx = s.serialPrettyBuf.indexOf('\n')) >= 0){
    const line = s.serialPrettyBuf.slice(0, idx);
    s.serialPrettyBuf = s.serialPrettyBuf.slice(idx + 1);
    out += serialPrettyLine(s, line, q) + '\r\n';
  }
  if (s.serialPrettyBuf.length > 8192){
    out += serialPrettyLine(s, s.serialPrettyBuf, q);
    s.serialPrettyBuf = '';
  }
  if (s.serialPrettyTimer){ clearTimeout(s.serialPrettyTimer); s.serialPrettyTimer = 0; }
  if (s.serialPrettyBuf) s.serialPrettyTimer = setTimeout(()=>serialFlushPretty(s), 55);
  return out;
}
function serialWriteDisplay(s, text){
  if (!text || !s || !s.term) return;
  if (s.serialPaused){
    if (!s.serialPauseBuf) s.serialPauseBuf = [];
    s.serialPauseBuf.push(text);
    return;
  }
  const follow = serialUiCfg(s).autoscroll !== false;
  try { s.term.write(text, follow ? ()=>serialFollowBottom(s) : undefined); } catch(e){}
  if (follow) serialFollowBottom(s);
}
function resetSerialPretty(s){
  if (!s) return;
  if (s.serialPrettyTimer){ clearTimeout(s.serialPrettyTimer); s.serialPrettyTimer = 0; }
  s.serialPrettyBuf = '';
}
function serialFollowBottom(s){
  if (!s || !s.term) return;
  if (serialUiCfg(s).autoscroll === false) return;
  termFollowLatest(s, true);
}
function serialQueueLog(s, text, dir){
  if (!s || !text) return;
  const q = s.serial || {};
  if (q.logEnabled === false) return;
  if (dir === 'RX' && q.logRx === false) return;
  if (dir === 'TX' && q.logTx === false) return;
  if (!s.ws || s.ws.readyState !== 1) return;
  const plain = stripTerminalAnsi(text).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');
  if (!plain) return;
  const bk = dir === 'TX' ? 'logPendingTx' : 'logPendingRx';
  const tk = dir === 'TX' ? 'logTimerTx' : 'logTimerRx';
  s[bk] = (s[bk] || '') + plain;
  if (s[tk]) return;
  s[tk] = setTimeout(()=>{
    s[tk] = 0;
    const body = s[bk] || '';
    s[bk] = '';
    if (!body || !s.ws || s.ws.readyState !== 1) return;
    try {
      wsSend(s, {t:'serial_log_text', dir, b:bytesToB64(new TextEncoder().encode(body))});
    } catch(e){}
  }, 120);
}
function serialAppendRx(s, b64){
  if (!s || !s.term) return;
  const bytes = b64ToBytes(b64 || '');
  if (!bytes.length) return;
  s.rx += bytes.length;
  s.lastRxAt = Date.now();
  const q = serialUiCfg(s);
  const plain = serialDecode(s, bytes);
  if (plain){
    const flat = plain.replace(/\x1b\[[0-9;?]*[A-Za-z]/g, '').replace(/\r/g, '').split('\n').map(x=>x.trim()).filter(Boolean);
    if (flat.length) s.serialLastLine = flat[flat.length - 1].slice(-240);
  }
  checkTriggers(s, plain);
  let text = plain;
  if (text && !q.hex){
    if (!s.serialHlState) s.serialHlState = {list:[]};
    text = hlRender(text, s.serialHlState);
  }
  if (text) text = serialStampText(s, text, q.timestamp !== false);
  if (text) serialQueueLog(s, text, 'RX');
  const out = text ? serialPrettyFeed(s, text, q) : '';
  if (s.serialPaused){
    if (out){
      if (!s.serialPauseBuf) s.serialPauseBuf = [];
      s.serialPauseBuf.push(out);
    }
    s.serialPauseBytes = (s.serialPauseBytes || 0) + bytes.length;
    if (s.serialPauseBytes > 4 * 1024 * 1024){
      try { s.term.write((s.serialPauseBuf || []).join('')); } catch(e){}
      s.serialPauseBuf = [];
      s.serialPauseBytes = 0;
    }
    scheduleSerialLogView(s);
    if (serialVisible(s)){ updateCounters(s); updateSerialBar(s); }
    return;
  }
  if (out) serialWriteDisplay(s, out);
  scheduleSerialLogView(s);
  if (serialVisible(s)){ updateCounters(s); updateSerialBar(s); }
}
function handleSerialMsg(s, m){
  if (!s || s.closed) return;
  if (m.t === 'hello') return;
  if (m.t === 'toast'){ toast(m.msg || '', m.kind || ''); return; }
  if (m.t === 'serial'){ serialAppendRx(s, m.b || ''); return; }
  if (m.t === 'serial_proto'){ onSerialProto(s, m); return; }
  if (m.t === 'serial_log'){
    if (m.logFile) s.logFile = m.logFile;
    if (m.logDir){ s.logDir = m.logDir; if (s.serial) s.serial.logDir = m.logDir; }
    if (s.serial){
      if (m.enabled !== undefined) s.serial.logEnabled = !!m.enabled;
      if (m.logRx !== undefined) s.serial.logRx = !!m.logRx;
      if (m.logTx !== undefined) s.serial.logTx = !!m.logTx;
      if (m.logHex !== undefined) s.serial.logHex = !!m.logHex;
    }
    updateSerialLogUI(s);
    return;
  }
  if (m.t === 'serial_lines'){
    const st = serialLineState(s);
    ['dtr','rts','cts','dsr','cd','ri'].forEach((k)=>{ if (m[k] !== undefined) st[k] = !!m[k]; });
    updateSerialLineUI(s);
    return;
  }
  if (m.t !== 'status') return;

  if (m.logFile) s.logFile = m.logFile;
  if (m.logDir && s.serial) s.serial.logDir = m.logDir;
  const st = m.state;
  if (st === 'connecting'){
    resetSerialPause(s);
    setMode(s, 'connecting', m.msg || '正在打开串口');
  } else if (st === 'live'){
    resetSerialPause(s);
    s.connectedAt = Date.now();
    s.lastRxAt = Date.now();
    s.liveOnce = true;
    s.everLive = true;
    s.sessionEnded = false;
    s.serialManualStop = false;
    const autoBack = !!s.serialAutoRetry;
    s.serialAutoRetry = false;
    cancelSerialReconnect(s);
    if (m.port){ s.host = m.port; if (s.serial) s.serial.port = m.port; }
    if (m.baud){ s.port = Number(m.baud); if (s.serial) s.serial.baud = Number(m.baud); }
    

    const clearOnOpen = !!s.serialClearOnLive;
    if (clearOnOpen && s.term){
      try { s.term.reset(); s.term.clear(); } catch(e){}
      s.serialLineStart = true;
      s.serialHlState = {list:[]};
      resetSerialPretty(s);
    }
    s.serialClearOnLive = false;
    setMode(s, 'live', m.msg || '串口已打开');
    try {
      s.term.write('\r\n\x1b[32m' + trUi('● 串口已打开') + ' ' + esc(s.host) + ' · ' + serialCfgText(s) + '\x1b[0m\r\n');
      if (autoBack) s.term.write('\x1b[32m' + trUi('● 串口已自动重新连接，继续接收输出') + '\x1b[0m\r\n');
    } catch(e){}
    s.serialLineStart = true;
    serialFollowBottom(s);
    if (autoBack) toast('串口已自动重连', 'ok');
    s.serialBanner = '● 串口已打开 ' + (s.host || '') + ' · ' + serialCfgText(s);
    if (clearOnOpen) serialClearLogRemote(s);
  } else if (st === 'error'){
    const msg = m.msg || '串口打开失败';
    resetSerialPause(s);
    const quiet = !!s.serialAutoRetry;
    setMode(s, 'error', msg);
    if (!quiet){
      toast(msg, 'err');
      try { s.term.write('\r\n\x1b[31m● ' + esc(trUi(msg)) + ' · ' + trUi('等待串口上线后自动重连…') + '\x1b[0m\r\n'); } catch(e){}
      s.serialLineStart = true;
    }
    scheduleSerialReconnect(s);
  } else if (st === 'closed'){
    resetSerialPause(s);
    setMode(s, 'idle', '串口已关闭');
    if (s.serialManualStop){
      s.serialManualStop = false;
      s.serialAutoRetry = false;
      cancelSerialReconnect(s);
    } else {
      scheduleSerialReconnect(s);
    }
  }
  updateSerialBar(s);
  if (s.pane) updateSerialPaneUI(s);
}
function serialSendBytes(s, bytes, shown, opts){
  if (!s || s.kind !== 'serial') return false;
  if (s.mode !== 'live' || !s.ws || s.ws.readyState !== 1){
    toast('请先打开串口', 'err');
    return false;
  }
  const sq = serialUiCfg(s);
  if (!bytes || !bytes.length){
    if (!sq || sq.eol === 'none') return true;
  }
  if (!wsSend(s, {t:'serial_input', b:bytesToB64(bytes)})){
    toast('串口连接未就绪', 'err');
    return false;
  }
  s.tx += bytes.length;
  if (!opts || opts.sync !== false) syncBroadcastBytes(s, bytes);
  const one = String(shown || '').replace(/[\r\n]+/g, ' ').trim();
  if (one) serialQueueLog(s, '[' + serialStamp() + '] ' + one + '\n', 'TX');
  if (sq.echo && shown !== false){
    const echoLine = '\x1b[2m› ' + one + '\x1b[0m\r\n';
    try { s.term.write(echoLine, ()=>serialFollowBottom(s)); } catch(e){}
    s.serialLineStart = true;
    serialFollowBottom(s);
  }
  if (serialVisible(s)){ updateCounters(s); updateSerialBar(s); }
  else updateSerialPaneUI(s);
  scheduleSerialLogView(s);
  return true;
}
function serialEolBytes(q){
  const eol = (q && q.eol) || 'crlf';
  if (eol === 'cr') return [13];
  if (eol === 'lf') return [10];
  if (eol === 'crlf') return [13, 10];
  return [];
}
function serialSendText(s, text, opts){
  opts = opts || {};
  if (!s || s.kind !== 'serial') return false;
  const q = serialUiCfg(s);
  const src = String(text == null ? '' : text);
  let bytes;
  if (q.hex){
    const clean = src.replace(/0x/gi, '').replace(/[^0-9a-fA-F]/g, '');
    if (clean.length % 2){ toast('HEX 字节个数必须为偶数', 'err'); return false; }
    bytes = new Uint8Array(clean.length / 2);
    for (let i=0;i<bytes.length;i++) bytes[i] = parseInt(clean.substr(i*2, 2), 16);
  } else {
    const body = new TextEncoder().encode(src);
    const eol = opts.appendEol === false ? [] : serialEolBytes(q);
    bytes = new Uint8Array(body.length + eol.length);
    bytes.set(body, 0);
    bytes.set(eol, body.length);
  }
  const shown = q.hex ? 'HEX ' + (src || '') : src;
  return serialSendBytes(s, bytes, shown, opts);
}

 
function serialTimedTarget(){
  if (active && active.kind === 'serial') return active;
  if (active && active.serialView && active.serialPane) return active.serialPane;
  return null;
}
function closeSerialTimedPop(){
  if (el.serialTimedPop) el.serialTimedPop.hidden = true;
}
function serialTimedLabel(s){
  if (!s || !s.serialTimed || !s.serialTimed.active) return '已停止';
  return '运行中 · ' + s.serialTimed.interval + 'ms';
}
function updateSerialTimedUI(s){
  s = s || serialTimedTarget();
  if (el.btnSerialTimed){
    const on = !!(s && s.serialTimed && s.serialTimed.active);
    el.btnSerialTimed.classList.toggle('on', on);

    el.btnSerialTimed.title = on ? '周期发送运行中，点击暂停' : '按固定间隔循环发送同一段内容';
  }
  if (el.serialTimedState){
    el.serialTimedState.textContent = serialTimedLabel(s);
    el.serialTimedState.classList.toggle('on', !!(s && s.serialTimed && s.serialTimed.active));
  }
  if (el.serialTimedStart) el.serialTimedStart.disabled = !!(s && s.serialTimed && s.serialTimed.active);
  if (el.serialTimedStop) el.serialTimedStop.disabled = !(s && s.serialTimed && s.serialTimed.active);
}
function stopSerialTimed(s, quiet){
  s = s || serialTimedTarget();
  if (!s || !s.serialTimed) return;
  if (s.serialTimed.timer){
    clearInterval(s.serialTimed.timer);
    s.serialTimed.timer = null;
  }
  const was = s.serialTimed.active;
  s.serialTimed.active = false;
  updateSerialTimedUI(s);
  if (was && !quiet) toast('周期发送已停止', 'ok');
}
function openSerialTimedPop(){
  const s = serialTimedTarget();
  if (!s){ toast('请先打开一个串口会话', 'err'); return; }
  if (!el.serialTimedPop) return;
  el.serialTimedPop.hidden = false;
  const cfg = s.serialTimed || {};
  if (el.serialTimedInterval) el.serialTimedInterval.value = String(cfg.interval || 1000);
  if (el.serialTimedText && document.activeElement !== el.serialTimedText){
    el.serialTimedText.value = cfg.text || '';
  }
  updateSerialTimedUI(s);
}
function startSerialTimed(){
  const s = serialTimedTarget();
  if (!s){ toast('请先打开一个串口会话', 'err'); return; }
  if (s.mode !== 'live'){ toast('串口尚未连接', 'err'); return; }
  const interval = parseInt(el.serialTimedInterval && el.serialTimedInterval.value, 10);
  const text = String((el.serialTimedText && el.serialTimedText.value) || '');
  if (!(interval >= 50 && interval <= 3600000)){ toast('间隔需在 50ms 到 3600000ms 之间', 'err'); return; }
  if (!text){ toast('请输入要循环发送的内容', 'err'); return; }
  stopSerialTimed(s, true);
  s.serialTimed = { interval, text, active:true, timer:null };
  const tick = ()=>{
    if (!s || s.closed || s.mode !== 'live'){
      stopSerialTimed(s, true);
      return;
    }
    serialSendText(s, text, {appendEol:true});
  };
  tick();
  s.serialTimed.timer = setInterval(tick, interval);
  updateSerialTimedUI(s);
  toast('周期发送已开始（' + interval + 'ms）', 'ok');
}
if (el.btnSerialTimed){
  el.btnSerialTimed.addEventListener('click', ()=>{
    if (!el.serialTimedPop || el.serialTimedPop.hidden) openSerialTimedPop();
    else closeSerialTimedPop();
  });
}
if (el.serialTimedStart) el.serialTimedStart.addEventListener('click', startSerialTimed);
if (el.serialTimedStop) el.serialTimedStop.addEventListener('click', ()=>stopSerialTimed(null, false));
if (el.btnSerialLine){
  el.btnSerialLine.addEventListener('click', ()=>{
    if (!el.serialLinePop) return;
    const show = el.serialLinePop.hidden;
    el.serialLinePop.hidden = !show;
    if (show && el.serialTimedPop) el.serialTimedPop.hidden = true;
    updateSerialLineUI(active);
  });
}
if (el.serialDtrToggle){
  el.serialDtrToggle.addEventListener('click', ()=>{
    const s = active;
    const st = serialLineState(s || {});
    const next = !st.dtr;
    if (!serialLineSend({dtr: next})) return;
    st.dtr = next;
    updateSerialLineUI(s);
  });
}
if (el.serialRtsToggle){
  el.serialRtsToggle.addEventListener('click', ()=>{
    const s = active;
    const st = serialLineState(s || {});
    const next = !st.rts;
    if (!serialLineSend({rts: next})) return;
    st.rts = next;
    updateSerialLineUI(s);
  });
}
if (el.serialBreakBtn){
  el.serialBreakBtn.addEventListener('click', ()=>{
    if (!serialLineSend({break: true})) return;
    el.serialBreakBtn.classList.add('on');
    setTimeout(()=>el.serialBreakBtn.classList.remove('on'), 220);
  });
}
document.addEventListener('pointerdown', (e)=>{
  if (!el.serialTimedPop || el.serialTimedPop.hidden) return;
  if (e.target.closest && e.target.closest('.serial-timed-wrap')) return;
  closeSerialTimedPop();
});
document.addEventListener('pointerdown', (e)=>{
  if (!el.serialLinePop || el.serialLinePop.hidden) return;
  if (e.target.closest && e.target.closest('.serial-line-wrap')) return;
  el.serialLinePop.hidden = true;
  updateSerialLineUI(active);
});
const btnSerialPauseEl = $('btnSerialPause');
if (btnSerialPauseEl) btnSerialPauseEl.addEventListener('click', ()=>{
  const s = active && active.kind === 'serial' ? active : null;
  if (s) toggleSerialPause(s);
});
const btnSerialPanePauseEl = $('btnSerialPanePause');
if (btnSerialPanePauseEl) btnSerialPanePauseEl.addEventListener('click', ()=>{
  const s = active && active.serialView && active.serialPane ? active.serialPane : null;
  if (s) toggleSerialPause(s);
});
function serialProtoTarget(){
  if (active && active.kind === 'serial') return active;
  if (active && active.serialView && active.serialPane) return active.serialPane;
  return null;
}
const SERIAL_PROTO_LABEL = { xmodem_send:'XMODEM 发送', xmodem_recv:'XMODEM 接收', ymodem_send:'YMODEM 发送', ymodem_recv:'YMODEM 接收', modbus:'Modbus RTU', modbus_rtu:'Modbus RTU' };
function serialProtoModeHint(){
  const modeEl = $('protoMode');
  if (!modeEl) return;
  const mode = modeEl.value;
  const fileRow = $('protoFileRow'), dirRow = $('protoDirRow'), mb = $('protoModbus');
  if (fileRow) fileRow.hidden = !(mode === 'xmodem_send' || mode === 'ymodem_send');
  if (dirRow) dirRow.hidden = !(mode === 'xmodem_recv' || mode === 'ymodem_recv');
  if (mb) mb.hidden = mode !== 'modbus';
}
function updateSerialProtoUI(s){
  const st = $('protoState');
  const p = s && s.serialProto;
  const running = !!(p && p.state === 'running');
  if (st){
    st.textContent = running ? '运行中' : p && p.state === 'done' ? '完成' : p && p.state === 'error' ? '失败' : p && p.state === 'canceled' ? '已取消' : '空闲';
    st.classList.toggle('on', running);
  }
  const btn = $('btnSerialProto');
  if (btn) btn.classList.toggle('on', running);
  const start = $('protoStart'), cancel = $('protoCancelBtn');
  if (start) start.disabled = running;
  if (cancel) cancel.disabled = !running;
  const res = $('protoResult');
  if (res){
    if (p && p.detail){ res.hidden = false; res.textContent = p.detail; }
    else { res.hidden = true; res.textContent = ''; }
  }
}
function onSerialProto(s, m){
  if (!s) return;
  const mode = m.mode || (s.serialProto && s.serialProto.mode) || '';
  const label = SERIAL_PROTO_LABEL[mode] || mode || '串口协议';
  const state = m.state || '';
  if (state === 'progress'){
    let detail = '';
    if (m.total != null && m.total > 0){
      const done = Number(m.done) || 0;
      detail = fmtBytes(Math.min(done, m.total)) + ' / ' + fmtBytes(m.total) + ' · ' + Math.round(Math.min(done, m.total) / m.total * 100) + '%';
    } else if (m.blocks != null){
      detail = '已传输 ' + m.blocks + ' 块' + (m.done != null ? ' · ' + fmtBytes(Number(m.done) || 0) : '');
    } else if (m.done != null){
      detail = fmtBytes(Number(m.done) || 0);
    }
    if (m.name) detail = m.name + (detail ? ' · ' + detail : '');
    if (m.files != null) detail = '已接收 ' + m.files + ' 个文件' + (detail ? ' · ' + detail : '');
    if (m.msg) detail = (detail ? detail + '\n' : '') + m.msg;
    if (m.request) detail += '\n请求: ' + m.request;
    s.serialProto = { state:'running', mode, detail, msg:m.msg || '' };
    updateSerialProtoUI(s);
    return;
  }
  if (state === 'done'){
    const lines = [label + ' 完成'];
    if (m.msg && m.msg !== '协议传输完成') lines.push(m.msg);
    if (m.name && m.file) lines.push('文件: ' + m.file + ' (' + m.name + ')');
    else if (m.file) lines.push('文件: ' + m.file);
    if (m.size != null) lines.push('大小: ' + fmtBytes(Number(m.size) || 0) + ' (' + m.size + ' 字节)');
    if (m.blocks != null) lines.push('块数: ' + m.blocks);
    if (m.dir) lines.push('目录: ' + m.dir);
    if (Array.isArray(m.files) && m.files.length) lines.push('文件:\n  ' + m.files.join('\n  '));
    if (m.count != null) lines.push('数量: ' + m.count);
    if (m.request) lines.push('请求: ' + m.request);
    if (m.response) lines.push('响应: ' + m.response);
    if (Array.isArray(m.registers) && m.registers.length) lines.push('寄存器: ' + m.registers.join(', '));
    if (Array.isArray(m.bits) && m.bits.length){
      const base = Number(m.address) || 0;
      lines.push('位: ' + m.bits.map((b, i)=>((base + i) + '=' + (b ? 1 : 0))).join(', '));
    }
    if (m.value != null) lines.push('值: ' + m.value + ' (0x' + Number(m.value).toString(16).toUpperCase() + ')');
    if (m.written != null) lines.push('写入: ' + m.written);
    s.serialProto = { state:'done', mode, detail:lines.join('\n'), msg:m.msg || '协议传输完成' };
    updateSerialProtoUI(s);
    toast(label + ' 完成', 'ok');
    return;
  }
  if (state === 'canceled'){
    s.serialProto = { state:'canceled', mode, detail:label + ' 已取消', msg:m.msg || '' };
    updateSerialProtoUI(s);
    toast(m.msg || '已取消协议操作', 'ok');
    return;
  }
  if (state === 'error'){
    s.serialProto = { state:'error', mode, detail:label + ' 失败\n' + (m.msg || '未知错误'), msg:m.msg || '' };
    updateSerialProtoUI(s);
    toast(m.msg || '协议操作失败', 'err');
  }
}
const btnSerialProtoEl = $('btnSerialProto');
if (btnSerialProtoEl) btnSerialProtoEl.addEventListener('click', ()=>{
  const pop = $('serialProtoPop');
  if (!pop) return;
  const show = pop.hidden;
  pop.hidden = !show;
  if (show){
    if (el.serialTimedPop) el.serialTimedPop.hidden = true;
    if (el.serialLinePop) el.serialLinePop.hidden = true;
    serialProtoModeHint();
    updateSerialProtoUI(serialProtoTarget());
  }
  btnSerialProtoEl.classList.toggle('on', !show || !!(serialProtoTarget() && serialProtoTarget().serialProto && serialProtoTarget().serialProto.state === 'running'));
});
const protoModeEl = $('protoMode');
if (protoModeEl) protoModeEl.addEventListener('change', serialProtoModeHint);
if ($('protoFilePick')) $('protoFilePick').addEventListener('click', async ()=>{
  const p = await pickLocalFile($('protoFile').value.trim());
  if (p) $('protoFile').value = p;
});
if ($('protoDirPick')) $('protoDirPick').addEventListener('click', ()=>pickFolderInto($('protoDir'), $('protoDirPick')));
if ($('protoStart')) $('protoStart').addEventListener('click', ()=>{
  const s = serialProtoTarget();
  if (!s || s.kind !== 'serial'){ toast('请先打开串口会话', 'err'); return; }
  if (s.mode !== 'live'){ toast('请先连接串口', 'err'); return; }
  const mode = ($('protoMode') && $('protoMode').value) || '';
  if (!mode) return;
  const payload = { t:'serial_proto', mode };
  if (mode === 'xmodem_send' || mode === 'ymodem_send'){
    const file = ($('protoFile').value || '').trim();
    if (!file){ toast('请选择要发送的文件', 'err'); $('protoFile').focus(); return; }
    payload.file = file;
  } else if (mode === 'xmodem_recv' || mode === 'ymodem_recv'){
    const dir = ($('protoDir').value || '').trim();
    if (dir) payload.dir = dir;
  } else if (mode === 'modbus'){
    payload.unit = parseInt($('protoUnit').value, 10) || 1;
    payload.function = $('protoFunc').value;
    payload.address = parseInt($('protoAddr').value, 10) || 0;
    payload.count = parseInt($('protoCount').value, 10) || 1;
    payload.timeout = parseInt($('protoTimeout').value, 10) || 800;
    payload.values = ($('protoValues').value || '').trim();
  }
  if (!wsSend(s, payload)){ toast('串口连接未就绪', 'err'); return; }
  s.serialProto = { state:'running', mode, detail:'正在执行 ' + (SERIAL_PROTO_LABEL[mode] || mode) + '…', msg:'' };
  updateSerialProtoUI(s);
});
if ($('protoCancelBtn')) $('protoCancelBtn').addEventListener('click', ()=>{
  const s = serialProtoTarget();
  if (!s || !wsSend(s, {t:'serial_proto_cancel'})){ toast('串口连接未就绪', 'err'); return; }
});
document.addEventListener('pointerdown', (e)=>{
  const pop = $('serialProtoPop');
  if (!pop || pop.hidden) return;
  if (e.target.closest && e.target.closest('#serialProtoWrap')) return;
  pop.hidden = true;
  updateSerialProtoUI(serialProtoTarget());
});
function allSerialSessions(){
  const arr = [];
  sessions.forEach(s=>{
    if (s.kind === 'serial') arr.push(s);
    if (s.serialPane) arr.push(s.serialPane);
  });
  return arr;
}
function serialSessionPort(s){
  return String((s && s.kind === 'serial' ? ((s.serial && s.serial.port) || s.host || '') : '')).trim().toUpperCase();
}
function serialMonSessionById(id){
  return allSerialSessions().find(x=>x && x.id === id) || null;
}
function serialMonitorRow(it, s){
  const port = String(it.port || it.name || '');
  const live = !!(s && s.mode === 'live');
  const cfg = s ? serialCfgText(s) : '';
  const meta = [it.product, it.vid && it.pid ? ('VID:PID ' + it.vid + ':' + it.pid) : '', cfg].filter(Boolean).join(' · ') || '串口设备';
  const state = live ? '已连接' : (s && s.mode === 'connecting' ? '连接中' : (s ? '已关闭' : '未打开'));
  const stats = s ? ('RX ' + fmtBytes(s.rx || 0) + ' · TX ' + fmtBytes(s.tx || 0)) : '';
  const last = s && s.serialLastLine ? s.serialLastLine : '—';
  let action = '';
  if (s && (live || s.mode === 'connecting')) action = `<button class="mini-btn" type="button" data-mon-focus="${esc(s.id)}">${s.pane ? '查看' : '切换'}</button>`;
  else action = `<button class="mini-btn" type="button" data-mon-open="${esc(port)}">打开</button>`;
  return `<div class="serial-mon-item${live ? ' on' : ''}" data-port="${esc(port)}">
    <div class="serial-mon-line"><span class="serial-mon-port">${esc(port || 'COM')}</span><span class="serial-mon-state${live ? ' on' : ''}">${esc(state)}</span><span class="serial-mon-meta" title="${esc(meta)}">${esc(meta)}</span>${action}</div>
    <div class="serial-mon-line"><span class="serial-mon-last" title="${esc(last)}">${esc(last)}</span><span class="serial-mon-meta" style="flex:0 0 auto">${esc(stats)}</span></div>
  </div>`;
}
async function refreshSerialMonitor(){
  const modal = $('serialMonitorModal'), listEl = $('serialMonList'), hint = $('serialMonHint');
  if (!modal || modal.hidden || !listEl) return;
  let j = {};
  try {
    const r = await fetch('/serial/ports', {cache:'no-store'});
    j = await r.json();
  } catch(e){}
  const items = Array.isArray(j.items) ? j.items : ((j.ports || []).map(p=>({port:p, name:p})));
  const ss = allSerialSessions();
  const liveCount = ss.filter(s=>s.mode === 'live').length;
  if (hint) hint.textContent = '本机串口 ' + items.length + ' 个 · 已打开会话 ' + liveCount + ' 个' + (j.logDir ? ' · 日志目录 ' + j.logDir : '');
  if (!items.length && !ss.length){ listEl.innerHTML = '<div class="ssh-fwd-empty">未发现本机串口</div>'; return; }
  const rows = [];
  const seen = new Set();
  items.forEach(it=>{
    const k = String(it.port || it.name || '').trim().toUpperCase();
    const s = ss.find(x=>x.mode === 'live' && serialSessionPort(x) === k) || ss.find(x=>serialSessionPort(x) === k) || null;
    if (s) seen.add(s.id);
    rows.push(serialMonitorRow(it, s));
  });
  ss.forEach(s=>{
    if (seen.has(s.id)) return;
    const k = serialSessionPort(s);
    if (k && items.some(it=>String(it.port || it.name || '').trim().toUpperCase() === k)) return;
    rows.push(serialMonitorRow({port:k || 'COM', name:k || 'COM'}, s));
  });
  listEl.innerHTML = rows.join('');
}
let serialMonTimer = 0;
function stopSerialMonitor(){
  if (serialMonTimer){ clearInterval(serialMonTimer); serialMonTimer = 0; }
}
function openSerialMonitor(){
  const modal = $('serialMonitorModal');
  if (!modal) return;
  popShow(modal);
  refreshSerialMonitor();
  stopSerialMonitor();
  serialMonTimer = setInterval(refreshSerialMonitor, 1200);
}
function closeSerialMonitor(){
  stopSerialMonitor();
  const modal = $('serialMonitorModal');
  if (modal) popHide(modal);
}
const btnSerialMonitorEl = $('btnSerialMonitor');
if (btnSerialMonitorEl) btnSerialMonitorEl.addEventListener('click', openSerialMonitor);
if ($('serialMonRefresh')) $('serialMonRefresh').addEventListener('click', refreshSerialMonitor);
if ($('serialMonClose')) $('serialMonClose').addEventListener('click', closeSerialMonitor);
if ($('serialMonitorX')) $('serialMonitorX').addEventListener('click', closeSerialMonitor);
if ($('serialMonitorModal')) $('serialMonitorModal').addEventListener('pointerdown', (e)=>{
  if (e.target === $('serialMonitorModal')) closeSerialMonitor();
});
if ($('serialMonList')) $('serialMonList').addEventListener('click', (e)=>{
  const focusBtn = e.target.closest('[data-mon-focus]');
  if (focusBtn){
    const s = serialMonSessionById(focusBtn.dataset.monFocus);
    if (!s) return;
    closeSerialMonitor();
    if (s.pane && s.owner){
      const owner = s.owner;
      activateSession(owner);
      if (!owner.serialView) toggleSerialView(owner, true);
    } else {
      activateSession(s);
    }
    return;
  }
  const openBtn = e.target.closest('[data-mon-open]');
  if (openBtn){
    const port = openBtn.dataset.monOpen || '';
    closeSerialMonitor();
    if (port) openSerialDiscovered(port);
  }
});
function serialSendFromBar(s){
  if (!s || s.kind !== 'serial') return;
  const v = el.cmdInput.value;
  const q = serialUiCfg(s);
  if (!v && !serialEolBytes(q).length){ el.cmdInput.focus(); return; }
  serialSendText(s, v, {appendEol:true});
  if (v){ pushCmdHistory(s, v); s.histPos = -1; }
  el.cmdInput.value = '';
  s.cmdDraft = '';
  hideTermPops();
  el.cmdInput.focus();
}
function serialOpenPayload(s){
  const q = s.serial || {};
  return {
    t:'serial_open',
    port:q.port || s.host,
    baud:Number(q.baud || s.port || 1500000),
    dataBits:Number(q.dataBits || 8),
    parity:q.parity || 'none',
    stop:q.stop || '1',
    flow:q.flow || 'none',
    logDir:q.logDir || '',
    logEnabled:q.logEnabled !== false,
    logRx:q.logRx !== false,
    logTx:q.logTx !== false,
    logHex:!!q.hex
  };
}
function serialSaveLast(q){
  try { localStorage.setItem('sshlink.serial.last', JSON.stringify(q)); } catch(e){}
}
function serialLoadLast(){
  try {
    const q = JSON.parse(localStorage.getItem('sshlink.serial.last') || 'null');
    if (q && q.port) return q;
  } catch(e){}
  return {port:'COM1', baud:1500000, dataBits:8, parity:'none', stop:'1',
    encoding:'utf-8', eol:'crlf', hex:false, timestamp:true, echo:false};
}
let serialEditing = null;
let serialAttachSsh = null;
let serialScanSeq = 0;
let serialPortItems = [];
let serialLeftSeq = 0;
function serialSortItems(items){
  const list = Array.isArray(items) ? items.slice() : [];
  const rank = it=>{
    const n = parseInt(String((it && it.port) || '').replace(/[^0-9]/g, ''), 10);
    if (!Number.isFinite(n)) return 1e12;
    return n === 1 ? 1e9 : n;
  };
  return list.sort((a,b)=>rank(a) - rank(b));
}
function renderSerialLeftPorts(s, items){
  if (!el.serialLeftList) return;
  items = serialSortItems(items);
  const cur = String((s && (s.host || (s.serial && s.serial.port))) || '').toUpperCase();
  el.serialLeftCount.textContent = items.length
    ? (uiLang === 'en' ? `${items.length} ${items.length === 1 ? 'port' : 'ports'}` : `${items.length} 个`)
    : '—';
  if (!items.length){
    el.serialLeftList.innerHTML = '<div class="serial-menu-empty">未发现串口</div>';
    return;
  }
  el.serialLeftList.innerHTML = items.map(it=>{
    const port = String(it.port || '');
    const name = String(it.name || '').replace(/\s*\(\s*COM\d+\s*\)\s*$/i, '').trim();
    const cls = port.toUpperCase() === cur ? ' cur' : '';
    return '<button type="button" class="serial-port-row-item' + cls + '" data-port="' + esc(port) + '">' +
      '<b>' + esc(port) + '</b>' +
      (name && name !== port ? '<span>' + esc(name) + '</span>' : '') +
      '</button>';
  }).join('');
}
function refreshSerialLeft(s){
  if (!s || s.kind !== 'serial' || !el.serialLeftList) return;
  const seq = ++serialLeftSeq;
  el.serialLeftHint.textContent = '正在扫描本机串口…';
  el.serialLeftHint.style.display = '';
  fetch('/serial/ports', {cache:'no-store'})
    .then(r=>r.json())
    .then(j=>{
      if (seq !== serialLeftSeq || !serialVisible(s) || s.kind !== 'serial') return;
      if (j && j.logDir && el.serialLogDir && !el.serialLogDir.value){
        el.serialLogDir.value = j.logDir;
        el.serialLogDir.title = j.logDir;
        if (s.serial && !s.serial.logDir) s.serial.logDir = j.logDir;
      }
      let items = [];
      if (Array.isArray(j && j.items)) items = j.items;
      else if (Array.isArray(j && j.ports)) items = j.ports.map(p=>({port:p, name:''}));
      renderSerialLeftPorts(s, items);
      el.serialLeftHint.textContent = items.length ? '' : '未发现串口，请检查设备连接或驱动。';
      el.serialLeftHint.style.display = items.length ? 'none' : '';
    })
    .catch(()=>{
      if (seq !== serialLeftSeq) return;
      el.serialLeftHint.textContent = '串口扫描失败，可在串口设置中手动输入。';
    });
}
function renderSerialPortMenu(items){
  serialPortItems = serialSortItems(items);
  serialPresence = new Set(serialPortItems.map(it=>serialPortKey(it.port)));
  serialPresenceKnown = true;
  applySerialPresence();
  if (!serialPortItems.length){
    el.serialPortMenu.innerHTML = '<div class="serial-menu-empty">未发现串口<br>可手动输入 COM 端口</div>';
    return;
  }
  const cur = el.serialPort.value.trim().toUpperCase();
  el.serialPortMenu.innerHTML = '<div class="hist-menu-head"><span>选择串口</span><span class="en">PORT</span></div><div class="hist-items">' + serialPortItems.map(it=>{
    const port = String(it.port || '');
    const name = String(it.name || '');
    const sel = port.toUpperCase() === cur;
    return '<div class="hist-row baud-row' + (sel ? ' sel' : '') + '" data-port="' + esc(port) + '" role="option" tabindex="0">' +
      '<span class="hist-dot' + (sel ? ' on' : '') + '"></span>' +
      '<span class="hist-main"><span class="hist-name">' + esc(port) + '</span>' +
      '<span class="hist-addr">' + esc(name && name !== port ? name : '串口设备') + '</span></span>' +
      '<span class="baud-check">✓</span></div>';
  }).join('') + '</div>';
}
function openSerialPortMenu(){
  if (!el.serialPortMenu.hidden) return;
  closeSerialBaudMenu();
  renderSerialPortMenu(serialPortItems);
  el.serialPortMenu.hidden = false;
  el.serialCombo.classList.add('open');
  el.serialPort.setAttribute('aria-expanded', 'true');
}
function closeSerialPortMenu(){
  el.serialPortMenu.hidden = true;
  el.serialCombo.classList.remove('open');
  el.serialPort.setAttribute('aria-expanded', 'false');
}
const SERIAL_BAUD_RATES = [1200, 2400, 4800, 9600, 19200, 38400, 57600, 115200, 128000, 230400, 256000, 460800, 921600, 1500000];
function baudMenuHtml(cur){
  const val = String(cur || '').trim();
  const rows = SERIAL_BAUD_RATES.map(b=>{
    const sel = String(b) === val;
    return '<div class="hist-row baud-row' + (sel ? ' sel' : '') + '" data-baud="' + b + '" role="option" tabindex="0">' +
      '<span class="hist-dot' + (sel ? ' on' : '') + '"></span>' +
      '<span class="hist-main"><span class="hist-name">' + b + '</span></span>' +
      '<span class="baud-check">✓</span></div>';
  }).join('');
  return '<div class="hist-menu-head"><span>波特率</span><span class="en">BAUD</span></div>' +
    '<div class="hist-items">' + rows + '</div>';
}
function scrollMenuToSelected(menu){
  const apply = ()=>{
    const row = menu && menu.querySelector('.baud-row.sel');
    if (!row) return;
    const rr = row.getBoundingClientRect();
    const mr = menu.getBoundingClientRect();
    const delta = rr.top - mr.top - Math.max(0, (menu.clientHeight - rr.height) / 2);
    menu.scrollTop = Math.max(0, menu.scrollTop + delta);
  };
  apply();
  requestAnimationFrame(apply);
}
function openSerialBaudMenu(){
  if (!el.serialBaudMenu.hidden) return;
  closeSerialPortMenu();
  el.serialBaudMenu.innerHTML = baudMenuHtml(el.serialBaud.value);
  el.serialBaudMenu.hidden = false;
  el.serialBaudCombo.classList.add('open');
  el.serialBaud.setAttribute('aria-expanded', 'true');
  scrollMenuToSelected(el.serialBaudMenu);
}
function closeSerialBaudMenu(){
  if (!el.serialBaudMenu) return;
  el.serialBaudMenu.hidden = true;
  el.serialBaudCombo.classList.remove('open');
  el.serialBaud.setAttribute('aria-expanded', 'false');
}
function fitComboMenuInCard(menu, anchor, card){
  if (!menu || !anchor) return;
  const box = card || menu.closest('.modal-card');
  if (!box) return;
  const boundary = box.closest('.modal') || document.documentElement;
  menu.style.top = '';
  menu.style.bottom = '';
  menu.style.left = '';
  menu.style.right = '';
  menu.style.maxHeight = '';
  menu.style.maxWidth = '';
  const br = boundary.getBoundingClientRect();
  const cardRect = box.getBoundingClientRect();
  const ar = anchor.getBoundingClientRect();
  const width = menu.offsetWidth || menu.getBoundingClientRect().width || 218;
  const height = menu.scrollHeight || menu.offsetHeight || 0;
  const cssMax = parseFloat(getComputedStyle(menu).maxHeight);
  const cap = Number.isFinite(cssMax) ? cssMax : 0;
  const gap = 4, edge = 10;
  const cardBelow = cardRect.bottom - ar.bottom - gap - edge;
  const cardAbove = ar.top - cardRect.top - gap - edge;
  const viewBelow = br.bottom - ar.bottom - gap - edge;
  const viewAbove = ar.top - br.top - gap - edge;
  let dropUp = false;
  let available = cardBelow;
  if (height > cardBelow){
    if (height <= cardAbove){
      dropUp = true;
      available = cardAbove;
    } else {
      dropUp = height > viewBelow && viewAbove > viewBelow;
      available = Math.max(96, dropUp ? viewAbove : viewBelow);
    }
  }
  const offset = Math.round(ar.height + gap) + 'px';
  menu.style.top = dropUp ? 'auto' : offset;
  menu.style.bottom = dropUp ? offset : 'auto';
  const maxAllowed = cap ? Math.min(available, cap) : available;
  if (height > available || (cap && height > cap))
    menu.style.maxHeight = Math.floor(Math.max(96, maxAllowed)) + 'px';
  if (width > br.width - edge * 2) menu.style.maxWidth = Math.floor(br.width - edge * 2) + 'px';
  if (ar.left + width > cardRect.right - edge || ar.left + width > br.right - edge){
    menu.style.left = 'auto';
    menu.style.right = '0px';
  }
}
const MODAL_SELECT_META = {
  asData:{title:'数据位', en:'DATA', desc:v=>v + ' 位'},
  serialData:{title:'数据位', en:'DATA', desc:v=>v + ' 位'},
  asParity:{title:'校验', en:'PARITY', desc:v=>({none:'无校验', odd:'奇校验', even:'偶校验', mark:'Mark 校验', space:'Space 校验'}[v] || v)},
  serialParity:{title:'校验', en:'PARITY', desc:v=>({none:'无校验', odd:'奇校验', even:'偶校验', mark:'Mark 校验', space:'Space 校验'}[v] || v)},
  asStop:{title:'停止位', en:'STOP', desc:v=>v + ' 位'},
  serialStop:{title:'停止位', en:'STOP', desc:v=>v + ' 位'},
  asFlow:{title:'流控', en:'FLOW', desc:v=>({none:'不启用流控', rts:'硬件 RTS/CTS 握手', xon:'软件 XON/XOFF 握手'}[v] || v)},
  serialFlow:{title:'流控', en:'FLOW', desc:v=>({none:'不启用流控', rts:'硬件 RTS/CTS 握手', xon:'软件 XON/XOFF 握手'}[v] || v)},
  asEncoding:{title:'编码', en:'ENCODING', desc:v=>({'utf-8':'Unicode 通用', gbk:'简体中文', ascii:'纯英文', latin1:'西欧字符'}[v] || '自定义编码')},
  serialEncoding:{title:'编码', en:'ENCODING', desc:v=>({'utf-8':'Unicode 通用', gbk:'简体中文', ascii:'纯英文', latin1:'西欧字符'}[v] || '自定义编码')},
  asEol:{title:'行尾', en:'EOL', desc:v=>({none:'不追加', cr:'\\r', lf:'\\n', crlf:'\\r\\n'}[v] || '')},
  serialEolModal:{title:'行尾', en:'EOL', desc:v=>({none:'不追加', cr:'\\r', lf:'\\n', crlf:'\\r\\n'}[v] || '')}
};
function enhanceModalSelect(sel){
  if (!sel || sel.dataset.comboEnhanced) return;
  const meta = MODAL_SELECT_META[sel.id];
  if (!meta) return;
  sel.dataset.comboEnhanced = '1';
  const wrap = document.createElement('div');
  wrap.className = 'serial-select-combo';
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'serial-select-btn';
  btn.setAttribute('aria-haspopup', 'menu');
  btn.setAttribute('aria-expanded', 'false');
  btn.innerHTML = '<span class="serial-select-label"></span>' +
    '<span class="host-caret" aria-hidden="true"><svg viewBox="0 0 12 12" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2"><path d="M2.2 4.1L6 7.9L9.8 4.1"/></svg></span>';
  const menu = document.createElement('div');
  menu.className = 'preset-menu host-menu serial-host-menu modal-select-menu';
  menu.hidden = true;
  menu.setAttribute('role', 'menu');
  sel.parentNode.insertBefore(wrap, sel);
  wrap.appendChild(sel);
  wrap.appendChild(btn);
  wrap.appendChild(menu);
  sel.style.display = 'none';
  sel.tabIndex = -1;
  const label = btn.querySelector('.serial-select-label');
  const sync = ()=>{
    const opt = sel.options[sel.selectedIndex];
    label.textContent = opt ? opt.textContent : '';
  };
  const close = ()=>{
    menu.hidden = true;
    wrap.classList.remove('open');
    btn.setAttribute('aria-expanded', 'false');
  };
  const render = ()=>{
    const cur = String(sel.value);
    menu.innerHTML = `<div class="hist-menu-head"><span>${meta.title}</span><span class="en">${meta.en}</span></div>` +
      `<div class="hist-items">` +
      Array.from(sel.options).map(opt=>{
        const v = String(opt.value), name = opt.textContent || v, selOn = v === cur;
        return `<div class="hist-row baud-row modal-sel-row${selOn ? ' sel' : ''}" data-val="${esc(v)}" role="option" tabindex="0" aria-selected="${selOn}">` +
          `<span class="hist-dot${selOn ? ' on' : ''}"></span>` +
          `<span class="hist-main"><span class="hist-name">${esc(name)}</span><span class="hist-addr">${esc(meta.desc(v))}</span></span>` +
          `<span class="baud-check">✓</span></div>`;
      }).join('') +
      `</div>`;
  };
  const open = ()=>{
    document.querySelectorAll('.serial-select-combo.open').forEach(w=>{ if (w !== wrap && w.__closeCombo) w.__closeCombo(); });
    render();
    menu.hidden = false;
    wrap.classList.add('open');
    btn.setAttribute('aria-expanded', 'true');
    fitComboMenuInCard(menu, btn, wrap.closest('.modal-card'));
  };
  btn.addEventListener('click', (e)=>{
    e.stopPropagation();
    if (menu.hidden) open(); else close();
  });
  menu.addEventListener('click', (e)=>{
    e.stopPropagation();
    const row = e.target.closest && e.target.closest('.modal-sel-row');
    if (!row) return;
    sel.value = row.dataset.val;
    sel.dispatchEvent(new Event('change', {bubbles:true}));
    sync();
    close();
  });
  menu.addEventListener('keydown', (e)=>{
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const row = e.target.closest && e.target.closest('.modal-sel-row');
    if (!row) return;
    e.preventDefault();
    sel.value = row.dataset.val;
    sel.dispatchEvent(new Event('change', {bubbles:true}));
    sync();
    close();
  });
  wrap.__closeCombo = close;
  sel.__syncCombo = sync;
  sync();
}
function enhanceModalSelects(){
  document.querySelectorAll('select.modal-input').forEach(enhanceModalSelect);
  document.addEventListener('pointerdown', (e)=>{
    document.querySelectorAll('.serial-select-combo.open').forEach(w=>{
      if (!w.contains(e.target) && w.__closeCombo) w.__closeCombo();
    });
  });
  let comboFitRaf = 0;
  window.addEventListener('resize', ()=>{
    cancelAnimationFrame(comboFitRaf);
    comboFitRaf = requestAnimationFrame(()=>{
      document.querySelectorAll('.serial-select-combo.open').forEach(w=>{
        const btn = w.querySelector('.serial-select-btn');
        const menu = w.querySelector('.modal-select-menu');
        if (btn && menu) fitComboMenuInCard(menu, btn, w.closest('.modal-card'));
      });
      if (el.asPortMenu && !el.asPortMenu.hidden)
        fitComboMenuInCard(el.asPortMenu, el.asPort, el.asPortCombo.closest('.modal-card'));
      if (el.asBaudMenu && !el.asBaudMenu.hidden){
        syncBaudMenuWidth();
        fitComboMenuInCard(el.asBaudMenu, el.asBaud, el.asBaudCombo.closest('.modal-card'));
        scrollMenuToSelected(el.asBaudMenu);
      }
    });
  });
}
function serialFillDialog(s){
  const q = s ? serialUiCfg(s) : (serialLoadLast() || {});
  el.serialTitle.textContent = s ? '串口设置' : (serialAttachSsh ? '在当前标签打开串口' : '连接串口');
  el.serialOk.textContent = s ? '应用并重连' : '打开串口';
  el.serialPort.value = q.port || (s && s.host) || '';
  el.serialBaud.value = String(s ? (q.baud || s.port || 1500000) : 1500000);
  el.serialData.value = String(q.dataBits || 8);
  el.serialParity.value = q.parity || 'none';
  el.serialStop.value = q.stop || '1';
  if (el.serialFlow) el.serialFlow.value = q.flow || 'none';
  el.serialEncoding.value = q.encoding || 'utf-8';
  el.serialEolModal.value = q.eol || 'crlf';
  el.serialOptHex.checked = !!q.hex;
  el.serialOptTs.checked = q.timestamp !== false;
  el.serialOptEcho.checked = !!q.echo;
}
function openSerialDialog(s, presetPort){
  serialEditing = (s && s.kind === 'serial') ? s : null;
  serialAttachSsh = null;
  if (s && s.kind === 'ssh'){
    serialAttachSsh = s;
    if (s.serialPane) serialEditing = s.serialPane;
  }
  serialFillDialog(serialEditing);
  if (presetPort) el.serialPort.value = presetPort;
  popShow(el.serialModal);
  refreshSerialPorts(el.serialPort.value);
  setTimeout(()=>{ el.serialPort.focus(); try { el.serialPort.select(); } catch(e){} }, 20);
}
function closeSerialDialog(){
  closeSerialPortMenu();
  closeSerialBaudMenu();
  popHide(el.serialModal);
  serialEditing = null;
}
function refreshSerialPorts(preserve){
  const seq = ++serialScanSeq;
  el.serialScanHint.textContent = '正在扫描本机串口…';
  fetch('/serial/ports', {cache:'no-store'})
    .then(r=>r.json())
    .then(j=>{
      if (seq !== serialScanSeq) return;
      if (j && j.logDir && el.serialLogDir && !el.serialLogDir.value){
        el.serialLogDir.value = j.logDir;
        el.serialLogDir.title = j.logDir;
        if (serialEditing && serialEditing.serial && !serialEditing.serial.logDir){
          serialEditing.serial.logDir = j.logDir;
        }
      }
      if (Array.isArray(j && j.items)){
        renderSerialPortMenu(j.items);
      } else {
        const ports = Array.isArray(j && j.ports) ? j.ports : [];
        renderSerialPortMenu(ports.map(p=>({port:p, name:''})));
      }
      if (!el.serialPort.value){
        const keep = preserve || (serialPortItems[0] && serialPortItems[0].port) || '';
        if (keep) el.serialPort.value = keep;
      } else if (!serialEditing){
        const cur = el.serialPort.value.trim().toUpperCase();
        const exists = serialPortItems.some(it => String(it.port || '').toUpperCase() === cur);
        if (!exists && serialPortItems[0]) el.serialPort.value = serialPortItems[0].port;
      }
      const names = serialPortItems.map(it=>it.port);
      el.serialScanHint.textContent = names.length
        ? ('发现 ' + names.length + ' 个串口：' + names.join('、'))
        : '未发现串口；请检查设备连接，或手动输入 COM 端口';
    })
    .catch(()=>{
      if (seq !== serialScanSeq) return;
      renderSerialPortMenu([]);
      el.serialScanHint.textContent = '串口扫描失败，可手动输入 COM 端口';
    });
}
function serialReadDialog(){
  const port = el.serialPort.value.trim().toUpperCase();
  const baud = parseInt(el.serialBaud.value, 10);
  const dataBits = parseInt(el.serialData.value, 10);
  if (!/^COM\d+$/i.test(port)){ toast('串口名称应类似 COM3', 'err'); el.serialPort.focus(); return null; }
  if (!(baud >= 1 && baud <= 10000000)){ toast('波特率无效', 'err'); el.serialBaud.focus(); return null; }
  const q = {
    port, baud, dataBits,
    parity:el.serialParity.value || 'none',
    stop:el.serialStop.value || '1',
    flow:el.serialFlow ? el.serialFlow.value || 'none' : 'none',
    encoding:el.serialEncoding.value || 'utf-8',
    eol:el.serialEolModal.value || 'crlf',
    hex:!!el.serialOptHex.checked,
    timestamp:!!el.serialOptTs.checked,
    echo:!!el.serialOptEcho.checked,
    autoscroll:true
  };
  serialSaveLast(q);
  return q;
}
function serialLogCfgFromUi(base){
  base = base || {};
  return {
    logDir:String((el.serialLogDir && el.serialLogDir.value.trim()) || base.logDir || ''),
    logEnabled:el.serialLogEnabled ? !!el.serialLogEnabled.checked : base.logEnabled !== false,
    logRx:el.serialLogRx ? !!el.serialLogRx.checked : base.logRx !== false,
    logTx:el.serialLogTx ? !!el.serialLogTx.checked : base.logTx !== false,
    logHex:!!base.hex
  };
}
function openSerialInOwner(owner, q){
  if (!owner || owner.kind !== 'ssh') return null;
  let pane = owner.serialPane;
  if (!pane) pane = createSerialPane(owner, q);
  pane.serial = Object.assign({}, q);
  pane.host = q.port;
  pane.port = q.baud;
  pane.logFile = '';
  pane.sessionEnded = false;
  pane.closed = false;
  pane.serialManualStop = false;
  pane.serialAutoRetry = false;
  cancelSerialReconnect(pane);
  if (pane.ws){
    try { wsSend(pane, {t:'disconnect'}); } catch(e){}
    const old = pane.ws;
    pane.ws = null;
    pane.wsReady = false;
    try { old.close(); } catch(e){}
  }
  owner.serialView = true;
  activateSession(owner);
  setMode(pane, 'connecting', '正在打开串口');
  openWS(pane, serialOpenPayload(pane));
  return pane;
}
function connectSerialFromDialog(){
  const q0 = serialReadDialog();
  if (!q0) return;
  const q = Object.assign(q0, serialLogCfgFromUi(serialEditing && serialEditing.serial));
  if (serialEditing && serialEditing.kind === 'serial' && !serialEditing.pane){
    const s = serialEditing;
    s.serial = Object.assign({}, s.serial || {}, q);
    s.host = q.port;
    s.port = q.baud;
    s.logFile = '';
    s.serialManualStop = false;
    s.serialAutoRetry = false;
    cancelSerialReconnect(s);
    if (s.ws){
      try { wsSend(s, {t:'disconnect'}); } catch(e){}
      const old = s.ws;
      s.ws = null;
      s.wsReady = false;
      try { old.close(); } catch(e){}
    }
    setMode(s, 'connecting', '正在打开串口');
    updateSerialBar(s);
    renderTabs();
    openWS(s, serialOpenPayload(s));
    closeSerialDialog();
    return;
  }
  const pane = (serialEditing && serialEditing.pane) ? serialEditing : null;
  const owner = (pane && pane.owner) || serialAttachSsh || (active && active.kind === 'ssh' ? active : null);
  if (!owner){
    toast('请先打开一个 SSH 会话，串口会直接显示在当前标签内', 'err');
    return;
  }
  openSerialInOwner(owner, q);
  closeSerialDialog();
}
function toggleSerialOption(key){
  const s = (active && active.kind === 'serial') ? active : (active && active.serialPane);
  if (!s) return;
  const cur = serialUiCfg(s);
  const next = !cur[key];
  s.serial = Object.assign({}, s.serial || {}, {[key]: next});
  updateSerialBar(s);
  serialSaveLast(s.serial);
}
function toggleSerialTopOption(key){
  const s = serialTargetForUi();
  if (!s) return;
  const cur = serialUiCfg(s);
  const current = key === 'timestamp' ? cur.timestamp !== false : !!cur[key];
  applySerialTopConfig(s, {[key]: !current});
}
function toggleSerialConnection(){
  const s = (active && active.kind === 'serial') ? active : (active && active.serialView && active.serialPane ? active.serialPane : null);
  if (!s) return;
  if (s.serialRestartTimer){ clearTimeout(s.serialRestartTimer); s.serialRestartTimer = null; }
  s.serialRestartSeq = (s.serialRestartSeq || 0) + 1;
  if (s.mode === 'live' || s.mode === 'connecting'){
    resetSerialPause(s);
    s.serialManualStop = true;
    s.serialAutoRetry = false;
    cancelSerialReconnect(s);
    if (s.ws){
      try { wsSend(s, {t:'disconnect'}); } catch(e){}
      const old = s.ws;
      s.ws = null;
      s.wsReady = false;
      try { old.close(); } catch(e){}
    }
    setMode(s, 'idle', '串口已关闭');
    try { s.term.write('\r\n\x1b[2m' + trUi('— 串口已关闭 —') + '\x1b[0m\r\n'); } catch(e){}
    s.serialLineStart = true;
    return;
  }
  s.sessionEnded = false;
  s.serialManualStop = false;
  cancelSerialReconnect(s);
  clearTermKeepPrompt(false);
  s.serialClearOnLive = true;
  setMode(s, 'connecting', '正在打开串口');
  openWS(s, serialOpenPayload(s));
}
 
function serialRestart(s, text){
  if (!s) return;
  s.serialManualStop = false;
  s.serialAutoRetry = false;
  cancelSerialReconnect(s);
  if (s.serialRestartTimer){ clearTimeout(s.serialRestartTimer); s.serialRestartTimer = null; }
  const seq = (s.serialRestartSeq || 0) + 1;
  s.serialRestartSeq = seq;
  if (s.ws){
    try { wsSend(s, {t:'disconnect'}); } catch(e){}
    const old = s.ws;
    s.ws = null;
    s.wsReady = false;
    s.connGen = (s.connGen || 0) + 1;
    old.onopen = null;
    old.onmessage = null;
    old.onerror = null;
    old.onclose = null;
    try { old.close(); } catch(e){}
  }
  setMode(s, 'connecting', text || '正在重新打开串口');
  s.serialRestartTimer = setTimeout(()=>{
    s.serialRestartTimer = null;
    if (s.closed || s.serialRestartSeq !== seq || s.mode !== 'connecting' || s.ws) return;
    openWS(s, serialOpenPayload(s));
  }, 120);
}
const SERIAL_TOP_DEFS = {
  baud:{title:'波特率', en:'BAUD'},
  frame:{title:'数据格式', en:'FRAME'},
  encoding:{title:'编码', en:'ENCODING'},
  eol:{title:'行尾', en:'EOL'}
};
const SERIAL_FRAME_PRESETS = [
  {v:'8N1', d:'8 数据位 · 无校验 · 1 停止位'},
  {v:'8N2', d:'8 数据位 · 无校验 · 2 停止位'},
  {v:'8E1', d:'8 数据位 · 偶校验 · 1 停止位'},
  {v:'8O1', d:'8 数据位 · 奇校验 · 1 停止位'},
  {v:'7E1', d:'7 数据位 · 偶校验 · 1 停止位'},
  {v:'7O1', d:'7 数据位 · 奇校验 · 1 停止位'},
  {v:'7N1', d:'7 数据位 · 无校验 · 1 停止位'},
  {v:'8M1', d:'8 数据位 · Mark 校验 · 1 停止位'},
  {v:'8S1', d:'8 数据位 · Space 校验 · 1 停止位'}
];
const SERIAL_ENCODING_PRESETS = [
  {v:'utf-8', n:'UTF-8', d:'Unicode 通用'},
  {v:'gbk', n:'GBK', d:'简体中文'},
  {v:'ascii', n:'ASCII', d:'纯英文'},
  {v:'latin1', n:'Latin-1', d:'西欧字符'}
];
const SERIAL_EOL_PRESETS = [
  {v:'crlf', n:'CRLF', d:'\\r\\n · Windows'},
  {v:'lf', n:'LF', d:'\\n · Linux / macOS'},
  {v:'cr', n:'CR', d:'\\r · 老式 Mac'},
  {v:'none', n:'无行尾', d:'不追加任何字符'}
];
function serialTopParts(kind){
  if (kind === 'baud') return [el.serialTopBaudCombo, el.serialTopBaudMenu, el.serialTopBaudInput, el.btnSerialTopBaudPick];
  if (kind === 'frame') return [el.serialTopFrameCombo, el.serialTopFrameMenu, el.serialTopFrameInput, el.btnSerialTopFramePick];
  if (kind === 'encoding') return [el.serialTopEncodingCombo, el.serialTopEncodingMenu, el.serialTopEncodingInput, el.btnSerialTopEncodingPick];
  return [el.serialTopEolCombo, el.serialTopEolMenu, el.serialTopEolInput, el.btnSerialTopEolPick];
}
function serialTopRow(kind, v, n, d, sel){
  return `<div class="hist-row baud-row${sel ? ' sel' : ''}" data-kind="${kind}" data-val="${esc(v)}" role="option" tabindex="0" aria-selected="${sel}">` +
    `<span class="hist-dot${sel ? ' on' : ''}"></span>` +
    `<span class="hist-main"><span class="hist-name">${esc(n)}</span>` +
    (d ? `<span class="hist-addr">${esc(d)}</span>` : '') +
    `</span><span class="baud-check">✓</span></div>`;
}
function renderSerialTopMenu(kind){
  const [combo, menu] = serialTopParts(kind);
  if (!menu) return;
  const s = serialTargetForUi();
  if (!s) return;
  const q = serialUiCfg(s);
  let cur = '', rows = '';
  if (kind === 'baud'){
    cur = String(q.baud || s.port || 1500000);
    const list = SERIAL_BAUD_RATES.slice();
    const n = parseInt(cur, 10);
    if (n && list.indexOf(n) < 0) list.push(n);
    list.sort((a, b)=>a - b);
    rows = list.map(b=>serialTopRow(kind, b, b, '', String(b) === cur)).join('');
  } else if (kind === 'frame'){
    cur = serialFrameText(q);
    rows = SERIAL_FRAME_PRESETS.map(it=>serialTopRow(kind, it.v, it.v, it.d, it.v === cur)).join('');
    if (!SERIAL_FRAME_PRESETS.some(it=>it.v === cur))
      rows += serialTopRow(kind, cur, cur, '当前手动值', true);
  } else if (kind === 'encoding'){
    cur = String(q.encoding || 'utf-8');
    rows = SERIAL_ENCODING_PRESETS.map(it=>serialTopRow(kind, it.v, it.n, it.d, it.v === cur.toLowerCase())).join('');
    if (!SERIAL_ENCODING_PRESETS.some(it=>it.v === cur.toLowerCase()))
      rows += serialTopRow(kind, cur, serialEncodingName({encoding:cur}), '当前手动值', true);
  } else {
    cur = String(q.eol || 'crlf');
    rows = SERIAL_EOL_PRESETS.map(it=>serialTopRow(kind, it.v, it.n, it.d, it.v === cur)).join('');
    if (!SERIAL_EOL_PRESETS.some(it=>it.v === cur))
      rows += serialTopRow(kind, cur, serialEolName({eol:cur}), '当前手动值', true);
  }
  const def = SERIAL_TOP_DEFS[kind];
  menu.innerHTML = `<div class="hist-menu-head"><span>${def.title}</span><span class="en">${def.en}</span></div>` +
    `<div class="hist-items">${rows}</div>`;
}
function closeSerialTopMenu(kind){
  const [combo, menu, input, pick] = serialTopParts(kind);
  if (!menu) return;
  menu.hidden = true;
  if (combo) combo.classList.remove('open');
  if (input) input.setAttribute('aria-expanded', 'false');
  if (pick) pick.setAttribute('aria-expanded', 'false');
}
function closeSerialTopMenus(except){
  ['baud','frame','encoding','eol'].forEach(k=>{ if (k !== except) closeSerialTopMenu(k); });
}
function openSerialTopMenu(kind){
  const [combo, menu, input, pick] = serialTopParts(kind);
  if (!menu || !menu.hidden) return;
  closeSerialTopMenus(kind);
  renderSerialTopMenu(kind);
  menu.hidden = false;
  if (combo) combo.classList.add('open');
  if (input) input.setAttribute('aria-expanded', 'true');
  if (pick) pick.setAttribute('aria-expanded', 'true');
  scrollMenuToSelected(menu);
}
function openSerialTopBaudMenu(){ openSerialTopMenu('baud'); }
function closeSerialTopBaudMenu(){ closeSerialTopMenu('baud'); }
function applySerialTopConfig(s, patch){
  if (!s || s.kind !== 'serial' || s.pane || !patch) return false;
  const before = s.serial || {};
  const next = Object.assign({}, before, patch);
  const nb = serialSnapshot(before);
  const nn = serialSnapshot(next);
  const changed = Object.keys(patch).some(k => String(nb[k]) !== String(nn[k]));
  if (!changed) return false;
  const restartKeys = ['port','baud','dataBits','parity','stop'];
  const needRestart = restartKeys.some(k => String(nb[k]) !== String(nn[k]));
  s.serial = next;
  s.host = next.port || s.host;
  s.port = Number(next.baud || s.port || 1500000);
  serialSaveLast(next);
  updateSerialBar(s);
  if (needRestart && (s.mode === 'live' || s.mode === 'connecting')){
    clearTermKeepPrompt(false);
    s.serialClearOnLive = true;
    serialRestart(s, '正在按新参数重连');
  }
  return true;
}
function applySerialTopChoice(kind, val){
  const s = serialTargetForUi();
  if (!s) return;
  let patch = null;
  if (kind === 'baud'){
    const n = parseInt(String(val), 10);
    if (!(n >= 1 && n <= 10000000)) return;
    patch = {baud:n};
    if (el.serialTopBaudInput) el.serialTopBaudInput.value = String(n);
  } else if (kind === 'frame'){
    const f = serialFrameParse(val);
    if (!f) return;
    patch = {dataBits:f.dataBits, parity:f.parity, stop:f.stop};
    if (el.serialTopFrameInput) el.serialTopFrameInput.value = serialFrameText(f);
  } else if (kind === 'encoding'){
    const enc = serialEncodingValue(val);
    if (!enc) return;
    patch = {encoding:enc};
    if (el.serialTopEncodingInput) el.serialTopEncodingInput.value = serialEncodingName({encoding:enc});
  } else {
    const eol = serialEolValue(val);
    if (!eol) return;
    patch = {eol:eol};
    if (el.serialTopEolInput) el.serialTopEolInput.value = serialEolName({eol:eol});
  }
  applySerialTopConfig(s, patch);
  updateSerialBar(s);
  closeSerialTopMenu(kind);
}
function applySerialTopBaud(baud){
  applySerialTopChoice('baud', baud);
}
function commitSerialTopInput(kind){
  const s = serialTargetForUi();
  const [, , input] = serialTopParts(kind);
  if (!s || !input) return false;
  const q = serialUiCfg(s);
  let patch = null;
  if (kind === 'baud'){
    const n = parseInt(String(input.value || '').trim(), 10);
    if (!(n >= 1 && n <= 10000000)){
      input.value = String(q.baud || s.port || 1500000);
      toast('波特率需为 1–10000000', 'err');
      return false;
    }
    patch = {baud:n};
    input.value = String(n);
  } else if (kind === 'frame'){
    const f = serialFrameParse(input.value);
    if (!f){
      input.value = serialFrameText(q);
      toast('数据格式示例：8N1、8E1、7O1', 'err');
      return false;
    }
    patch = {dataBits:f.dataBits, parity:f.parity, stop:f.stop};
    input.value = serialFrameText(f);
  } else if (kind === 'encoding'){
    const enc = serialEncodingValue(input.value);
    if (!enc){
      input.value = serialEncodingName(q);
      return false;
    }
    patch = {encoding:enc};
    input.value = serialEncodingName({encoding:enc});
  } else {
    const eol = serialEolValue(input.value);
    if (!eol){
      input.value = serialEolName(q);
      toast('行尾可填 CRLF、LF、CR 或“无行尾”', 'err');
      return false;
    }
    patch = {eol:eol};
    input.value = serialEolName({eol:eol});
  }
  applySerialTopConfig(s, patch);
  updateSerialBar(s);
  return true;
}
 
const SERIAL_RETRY_MS = 3000;
function cancelSerialReconnect(s){
  if (!s) return;
  if (s.serialRetryTimer){ clearTimeout(s.serialRetryTimer); s.serialRetryTimer = null; }
  s.serialRetryWaiting = false;
}
function scheduleSerialReconnect(s){
  if (!s || s.closed || s.serialManualStop) return;
  if (s.mode === 'live' || s.mode === 'connecting') return;
  if (s.serialRetryTimer) return;
  s.serialAutoRetry = true;
  s.serialRetryWaiting = true;
  const tick = async ()=>{
    s.serialRetryTimer = null;
    if (s.closed || s.serialManualStop || s.mode === 'live' || s.mode === 'connecting'){
      s.serialRetryWaiting = false; return;
    }
    let present = false;
    try {
      const r = await fetch('/serial/ports', {cache:'no-store'});
      const j = await r.json();
      const items = Array.isArray(j && j.items) ? j.items
        : (Array.isArray(j && j.ports) ? j.ports.map(p=>({port:p})) : []);
      const port = String(s.host || (s.serial && s.serial.port) || '').toUpperCase();
      present = items.some(it=>String((it && it.port) || '').toUpperCase() === port);
    } catch(e){}
    if (s.closed || s.serialManualStop || s.mode === 'live' || s.mode === 'connecting'){
      s.serialRetryWaiting = false; return;
    }
    if (present){
      s.serialRetryWaiting = false;
      setMode(s, 'connecting', '检测到 ' + (s.host || '串口') + '，正在自动重连');
      try { s.term.write('\r\n\x1b[32m' + trUi('● 检测到') + esc(s.host) + trUi('，正在自动重连…') + '\x1b[0m\r\n'); } catch(e){}
      openWS(s, serialOpenPayload(s));
      return;
    }
    s.serialRetryTimer = setTimeout(tick, SERIAL_RETRY_MS);
  };
  s.serialRetryTimer = setTimeout(tick, SERIAL_RETRY_MS);
}
function serialSendFromPane(pane, text){
  if (!pane || !pane.pane) return;
  const v = String(text == null ? el.serialPaneInput.value : text);
  const q = serialUiCfg(pane);
  if (!v && !serialEolBytes(q).length){ el.serialPaneInput.focus(); return; }
  if (!serialSendText(pane, v, {appendEol:true})) return;
  if (v){ pushCmdHistory(pane, v); pane.histPos = -1; pane.cmdDraft = ''; }
  el.serialPaneInput.value = '';
  el.serialPaneInput.focus();
}
function serialApplyLogCfg(patch){
  const p = serialTargetForUi();
  if (!p) return;
  p.serial = Object.assign({}, p.serial, patch || {});
  updateSerialLogUI(p);
  if (p.ws && p.ws.readyState === 1){
    wsSend(p, Object.assign({t:'serial_log_cfg'}, serialLogCfgFromUi(p.serial)));
  }
  serialSaveLast(p.serial);
}
function serialOpenLogFolder(){
  const p = serialTargetForUi();
  const dir = String((el.serialLogDir && el.serialLogDir.value.trim()) || (p && (p.logFile || p.serial.logDir)) || '');
  const folder = dir && /\.[a-z0-9]{1,6}$/i.test(dir) ? dir.replace(/[\\/][^\\/]+$/, '') : dir;
  fetch('/openfolder?path=' + encodeURIComponent(folder), {cache:'no-store'})
    .then(r=>r.json())
    .then(j=>{ if (!j || !j.ok) toast((j && j.msg) || '打开日志目录失败', 'err'); })
    .catch(()=> toast('打开日志目录失败', 'err'));
}

 
const RECONNECT_DELAY = 3000;
const RECONNECT_MAX = 15;
function termReconnectNotice(s, text){
  if (!s || !s.term) return;
  try { s.term.write('\r\n' + text + '\r\n'); } catch(e){}
}
function termShowDisconnected(s){
  if (!s || s.disconnectedNotified) return;
  s.disconnectedNotified = true;
  termReconnectNotice(s, '\x1b[33m\x1b[1m' + trUi('连接已断开') + '\x1b[0m');
  termReconnectNotice(s, '\x1b[2m' + trUi('3 秒后自动重新连接 ...') + '\x1b[0m');
}
function termShowRetrying(s){
  if (!s || s.retryingNotified) return;
  s.retryingNotified = true;
  termReconnectNotice(s, '\x1b[2m' + trUi('正在重连 ...') + '\x1b[0m');
}
function finishReconnect(s){
  if (!s) return;
  s.sessionEnded = true;
  if (!s.sessionEndedNotified){
    s.sessionEndedNotified = true;
    termReconnectNotice(s, '\x1b[33m\x1b[1m' + trUi('会话已结束') + '\x1b[0m');
    termReconnectNotice(s, '\x1b[32m' + trUi('按任意键重新连接') + '\x1b[0m');
  }
  setMode(s, 'error', '会话已结束');
}
function cancelReconnect(s){
  if (s && s.reconTimer){ clearTimeout(s.reconTimer); s.reconTimer = 0; }
}
function buildReconnectPayload(s){
  const payload = {t:'connect', host:s.host, port:s.port, user:s.user, pass:s.pass || '', key:s.keyPath || ''};
  if (s.proxy){
    const px = readProxyCfg();
    if (!proxyReady(px)) return null;
    payload.proxytype = px.type;
    payload.proxyhost = px.host;
    payload.proxyport = px.port;
    payload.proxyuser = px.user;
    payload.proxypass = px.pass;
  }
  const j = normalizeJump(s.jump);
  if (j){
    payload.jumphost = j.host;
    payload.jumpport = j.port;
    payload.jumpuser = j.user;
    payload.jumppass = j.pass;
    payload.jumpkey = j.key;
  }
  return payload;
}
function scheduleReconnect(s){
  if (!s || s.closed || !s.host || s.kind === 'serial' || s.kind === 'adb') return;
  if (s.manualDisconnect) return;    
  if (!s.liveOnce) return;
  if (s.mode === 'live') return;
  if (s.reconTimer) return;
  if ((s.reconCount || 0) >= RECONNECT_MAX){
    finishReconnect(s);
    return;
  }
   
  s.reconPending = true;
  termShowDisconnected(s);
  setModeText(s, `连接已断开 · ${((s.reconCount || 0) + 1)}/15 次重连将在 3 秒后开始`);
  s.reconTimer = setTimeout(()=>{
    s.reconTimer = 0;
    if (s.closed || s.mode === 'live') return;
    if ((s.reconCount || 0) >= RECONNECT_MAX){
      finishReconnect(s);
      return;
    }
    const payload = buildReconnectPayload(s);
    if (!payload){
      setMode(s, 'error', '自动重连失败：代理配置不完整');
      toast('自动重连失败：代理配置不完整', 'err');
      return;
    }
    s.reconCount = (s.reconCount || 0) + 1;
    s.reconPending = true;
    termShowRetrying(s);
    setMode(s, 'connecting', `自动重连 ${s.reconCount}/${RECONNECT_MAX}`);
    openWS(s, payload);
  }, RECONNECT_DELAY);
}
 
function retryLostSession(s){
  if (!s || s.closed || s.kind === 'serial' || s.kind === 'adb' || s.mode === 'live' || s.mode === 'connecting') return;
  cancelReconnect(s);
  const payload = buildReconnectPayload(s);
  if (!payload){
    s.sessionEnded = true;
    s.reconPending = true;
    setMode(s, 'error', '重新连接失败：代理配置不完整');
    termReconnectNotice(s, '\x1b[31m' + trUi('重新连接失败：代理配置不完整') + '\x1b[0m');
    return;
  }
  try { if (s.ws) s.ws.close(); } catch(e){}
  s.ws = null;
  s.wsReady = false;
  s.reconCount = 0;
  s.reconPending = true;
  s.manualRetry = true;
  s.sessionEnded = false;
  s.sessionEndedNotified = false;
  s.retryingNotified = false;
  s.disconnectedNotified = true;
  s.lastRxAt = Date.now();
  termShowRetrying(s);
  setMode(s, 'connecting', '正在建立新的 SSH 连接');
  openWS(s, payload);
}

 
const LIVE_SILENCE_MS = 12000;
const HEALTH_PROBE_MS = 10000;
const HEALTH_FAILS_MAX = 2;
function markSessionLost(s, reason){
  if (!s || s.closed || s.mode !== 'live') return;
  setMode(s, 'error', reason);
  if (s.presetIndex >= 0) setPresetStatus(s.presetIndex, false);
  abortSessionTransfers(s, '连接已断开');
  if (s === active) hideUploadBar();
  try { if (s.ws) s.ws.close(); } catch(e){}
  scheduleReconnect(s);
}
function probeSessionEndpoint(s){
  if (s.healthProbe || s.closed || s.mode !== 'live') return;
  const px = s.proxy ? readProxyCfg() : null;
  if (s.proxy && !proxyReady(px)) return;
  const gen = s.connGen || 0;
  const qsObj = { host:s.host, port:String(presetPort(s)) };
  if (s.proxy){
    Object.assign(qsObj, {
      proxytype:px.type, proxyhost:px.host, proxyport:String(px.port),
      proxyuser:px.user, proxypass:px.pass
    });
  }
  s.healthProbe = true;
  s.lastProbeAt = Date.now();
  const ac = new AbortController();
  const timer = setTimeout(()=>{ try { ac.abort(); } catch(e){} }, 12000);
  fetch('/probe?' + new URLSearchParams(qsObj).toString(), {cache:'no-store', signal:ac.signal})
    .then(r=>r.json())
    .then(j=>{
      if (s.connGen !== gen || s.closed || s.mode !== 'live') return;
      if (j && j.ok){ s.probeFails = 0; return; }
      s.probeFails = (s.probeFails || 0) + 1;
      if (s.probeFails >= HEALTH_FAILS_MAX)
        markSessionLost(s, '连接已断开：主机端口不可达');
    })
    .catch(()=>{
      if (s.connGen !== gen || s.closed || s.mode !== 'live') return;
      s.probeFails = (s.probeFails || 0) + 1;
      if (s.probeFails >= HEALTH_FAILS_MAX)
        markSessionLost(s, '连接已断开：主机端口不可达');
    })
    .finally(()=>{
      clearTimeout(timer);
      s.healthProbe = false;
    });
}
function checkSessionHealth(){
  const now = Date.now();
  sessions.forEach(s=>{
    if (s.closed || s.mode !== 'live') return;
    if (s.kind === 'serial'){
      if (!s.ws || s.ws.readyState !== 1){ setMode(s, 'error', '串口连接已断开'); }
      return;
    }
    if (s.kind === 'adb'){
      if (s.adbView === 'workspace') return;
      if (s.mode === 'live' && (!s.ws || s.ws.readyState !== 1)) setMode(s, 'error', 'ADB Shell 连接已断开');
      return;
    }
    if (now - (s.lastRxAt || now) > LIVE_SILENCE_MS){
      markSessionLost(s, '连接无响应，正在自动重连');
      return;
    }
    if (!s.healthProbe && now - (s.lastProbeAt || 0) >= HEALTH_PROBE_MS)
      probeSessionEndpoint(s);
  });
}
setInterval(checkSessionHealth, 4000);
document.addEventListener('visibilitychange', ()=>{
  if (!document.hidden){
    checkSessionHealth();
    refreshAdbSessionStates();
  }
});
window.addEventListener('online', ()=>{
  checkSessionHealth();
  refreshAdbSessionStates();
});




function updateLatency(s){
  const node = el.sessLatency;
  if (!node) return;
  const ms = s ? +s.latency : NaN;
  node.classList.remove('warn','bad');
  if (!s || s.mode !== 'live' || !isFinite(ms) || ms < 0){
    node.hidden = true;
    node.textContent = '';
    node.title = '';
    return;
  }
  node.hidden = false;
  node.textContent = ms <= 0 ? '<1ms' : (ms >= 1000 ? (ms / 1000).toFixed(1) + 's' : Math.round(ms) + 'ms');
  node.title = 'SSH 往返延迟 ' + (ms <= 0 ? '<1' : Math.round(ms)) + ' ms';
  node.classList.toggle('warn', ms >= 80 && ms < 200);
  node.classList.toggle('bad', ms >= 200);
}
function applyStatusDom(s){
  const state = s ? (s.mode === 'live' ? 'live' : s.mode) : 'idle';
  const text = s ? (s.statusText || ({live:'已连接', connecting:'连接中', error:'连接失败', idle:'未连接'}[state] || '—')) : '未连接';
  el.stDot.className = 'st-dot' + (state === 'live' ? ' live' : (state === 'error' ? ' err' : ''));
  el.stConn.textContent = text;
  if (el.liveDot) el.liveDot.classList.toggle('on', state === 'live');
  if (s){
    if (s.kind === 'adb'){
      el.stMeta.textContent = (s.adbView === 'workspace' ? 'ADB 设备 · ' : 'ADB Shell · ') + s.host + (s.adbModel ? ' · ' + s.adbModel : '');
    } else if (s.kind === 'serial'){
      el.stMeta.textContent = '串口 ' + s.host + ' · ' + serialCfgText(s);
    } else {
      el.stMeta.textContent = labelOf(s) + ' · ' + s.host + ':' + s.port;
    }
    updateCounters(s);
  } else {
    el.stMeta.textContent = '—'; el.stRx.textContent = '0 B'; el.stTx.textContent = '0 B';
  }
  updateLatency(s);
}
function updateButtons(){
  updateConnToggle(active);
}
function updateConnToggle(s){
  const st = !s ? 'idle' : (s.mode === 'live' ? 'live' : (s.mode === 'connecting' ? 'connecting' : (s.mode === 'error' ? 'error' : 'idle')));
  el.btnConnToggle.dataset.state = st;
  const label = el.btnConnToggle.querySelector('.btn-label');
  label.textContent = st === 'live' ? '断开' : (st === 'connecting' ? '连接中' : '连接');
  el.btnConnToggle.title = st === 'live' ? '断开当前会话' : (st === 'connecting' ? '正在连接，点击可取消' : '连接');
}
function updateCounters(s){
  if (!s) return;
  el.stRx.textContent = fmtBytes(s.rx);
  el.stTx.textContent = fmtBytes(s.tx);
}
function setModeText(s, text){ s.statusText = text; if (s === active) applyStatusDom(s); }



function duplicateSession(s){
  if (!s || s.kind === 'serial' || s.kind === 'adb' || s.mode !== 'live' || !s.host){
    toast('只有已连接的会话可以复制', 'err');
    return;
  }
  if (sessions.length >= 8){ toast('同时最多 8 个会话', 'err'); return; }
  const copy = newSession({
    host:s.host, port:s.port || 22, user:s.user, pass:s.pass || '',
    keyPath:s.keyPath || '', proxy:!!s.proxy, note:s.note || '', jump:s.jump || null
  });
   
  el.fHost.value = s.host;
  el.fPort.value = String(s.port || 22);
  el.fUser.value = s.user || 'root';
  el.fPass.value = s.pass || '';
  keyPath = s.keyPath || '';
  connectProxy = !!s.proxy;
  pendingSessionNote = s.note || '';
  pendingPresetIndex = s.presetIndex;
  syncConnectbar(copy);
  doConnect(copy);
}
function doConnect(target, opts){
  const temp = !!(opts && opts.temp);
  const host = el.fHost.value.trim();
  const port = parseInt(el.fPort.value, 10) || 22;
  const user = el.fUser.value.trim() || 'root';
  if (!host){ toast('请填写主机地址', 'err'); el.fHost.focus(); return; }

   
  if (!target && !temp && active && active.kind === 'ssh' && !active.closed && active.host &&
      (active.mode === 'idle' || active.mode === 'error') &&
      active.host === host && Number(active.port || 22) === port){
    target = active;
  }
  if (sessions.length >= 8 && !target){ toast('同时最多 8 个会话', 'err'); return; }

  const useProxy = connectProxy;
  const jump = normalizeJump(connectJump);
  const note = pendingSessionNote;
  const presetIdx = pendingPresetIndex;
  pendingSessionNote = '';
  pendingPresetIndex = -1;
  const px = useProxy ? readProxyCfg() : null;
  if (useProxy && !proxyReady(px)){
    toast('代理配置不完整，请先在「设置 → 代理」中填写服务器和端口', 'err');
    openSettings('proxy');
    return;
  }

  const keepTermHistory = !!(target && target.kind === 'ssh' && target.keepHistoryOnReconnect &&
    target.host === host && Number(target.port || 22) === port);
  let s = target || active;
  if (target){
     
    cancelReconnect(target);
    target.connGen = (target.connGen || 0) + 1;
    try { if (target.ws) target.ws.close(); } catch(e){}
    target.ws = null;
    target.wsReady = false;
    target.pending = null;
    target.host = host;
    target.port = port;
    target.user = user;
    target.pass = el.fPass.value;
    target.keyPath = keyPath;
    target.proxy = useProxy;
    target.jump = jump;
    target.presetIndex = presetIdx;
    target.note = note;
    target.label = target.user + '@' + target.host;
    target.keepOnFail = true;
    target.liveOnce = false;
    target.reconPending = false;
    target.sessionEnded = false;
    target.sessionEndedNotified = false;
    target.retryingNotified = false;
    target.disconnectedNotified = false;
    target.lastRxAt = Date.now();
    if (keepTermHistory && target.term){
      const stamp = new Date().toLocaleTimeString('zh-CN', {hour12:false});
      const label = ' 重新连接 ' + host + ':' + port + ' · ' + stamp + ' ';
      target.term.write('\r\n\x1b[90m' + '─'.repeat(26) + label + '─'.repeat(26) + '\x1b[0m\r\n');
    } else {
      try { if (target.term){ target.term.reset(); target.term.clear(); } } catch(e){}
    }
    target.keepHistoryOnReconnect = true;
    target.manualDisconnect = false;
  } else if (!temp && s && s.mode === 'idle' && !s.connectedAt && !s.host){
     
    s.host = host; s.port = port; s.user = user;
    s.pass = el.fPass.value; s.keyPath = keyPath;
    s.proxy = useProxy;
    s.jump = jump;
    s.presetIndex = presetIdx;
    s.liveOnce = false;
    s.label = s.user + '@' + s.host;
    s.note = note;
  } else {
    s = newSession({host, port, user, pass:el.fPass.value, keyPath:keyPath, proxy:useProxy, note, jump});
    s.presetIndex = presetIdx;
    s.liveOnce = false;
  }
  s.temp = temp;
  activateSession(s);
  setMode(s, 'connecting', '正在连接 ' + host + ':' + port);
  connOpen(host, port, user, s);
  const payload = {t:'connect', host, port, user, pass:el.fPass.value, key:keyPath};
  if (useProxy){
    payload.proxytype = px.type;
    payload.proxyhost = px.host;
    payload.proxyport = px.port;
    payload.proxyuser = px.user;
    payload.proxypass = px.pass;
  }
  if (jump){
    payload.jumphost = jump.host;
    payload.jumpport = jump.port;
    payload.jumpuser = jump.user;
    payload.jumppass = jump.pass;
    payload.jumpkey = jump.key;
  }
  openWS(s, payload);
  s.connectedAt = Date.now();
   
  if (!temp){
    savePreset({host, port, user, pass:el.fPass.value, key:keyPath,
      auth:(keyPath && !el.fPass.value) ? 'key' : 'password', proxy:useProxy, jump});
  }
}

 
function disconnectSessionKeepTab(s){
  if (!s || s.kind === 'serial' || s.closed) return;
  const ws = s.ws;
  cancelReconnect(s);
  s.sessionEnded = false;
  s.sessionEndedNotified = true;
  s.disconnectedNotified = true;
  s.retryingNotified = true;
  s.reconPending = false;
  s.reconCount = 0;
  s.liveOnce = false;       
  s.healthProbe = false;
  s.probeFails = 0;
  s.manualDisconnect = true;
  s.keepHistoryOnReconnect = true;
  s.lastDiscAt = Date.now();
  if (s.presetIndex >= 0) setPresetStatus(s.presetIndex, false);
  abortSessionTransfers(s, '会话已断开');
  if (s === active) hideUploadBar();
  

  s.connGen = (s.connGen || 0) + 1;
  s.ws = null;
  s.wsReady = false;
  if (ws){
    try { if (ws.readyState === 1) ws.send(JSON.stringify({t:'disconnect'})); } catch(e){}
    try { ws.close(); } catch(e){}
  }
  termReconnectNotice(s, '\x1b[2m' + trUi('── 已断开 · 标签已保留 ──') + '\x1b[0m');
  setMode(s, 'idle', '已断开 · 标签已保留');
  connClose();
  if (s === active) updateButtons();
}
 
function onConnToggle(){
  const s = active;
  if (s && s.kind === 'adb'){
    if (s.adbView === 'workspace') return;
    if (s.mode === 'live' || s.mode === 'connecting') disconnectAdbShell(s);
    else connectAdbShell(s);
    return;
  }
  

  if (s && Date.now() - (s.lastDiscAt || 0) < 450) return;
  if (s && s.mode === 'live'){
    disconnectSessionKeepTab(s);
    return;
  }
  if (s && s.mode === 'connecting'){
    closeSession(s);
    connClose();
    return;
  }
  if (s && s.host){
     
    if (Date.now() - (s.lastDiscAt || 0) < 450) return;
    connectProxy = !!s.proxy;
    pendingSessionNote = s.note || '';
     
    if (s.mode === 'idle'){ doConnect(s); return; }
  }
  doConnect();
}

 
let lastConn = null;
let testConnAbort = null;
let connTestMode = false;
let connStepsLog = [];
let connInlineOwner = null;
let connInlinePercent = 0;
let connInlineTimer = 0;
function connInlineSetProgress(pct, text){
  if (!el.connInline) return;
  const n = Math.max(0, Math.min(100, Math.round(Number(pct) || 0)));
  connInlinePercent = n;
  if (el.connInlineFill) el.connInlineFill.style.width = n + '%';
  if (el.connInlinePct) el.connInlinePct.textContent = n + '%';
  if (text && el.connInlineText) el.connInlineText.textContent = text;
}
function connInlineShow(s, host, port){
  connInlineOwner = s || null;
  if (connInlineTimer){ clearTimeout(connInlineTimer); connInlineTimer = 0; }
  if (!el.connInline) return;
  if (!s || s !== active){ el.connInline.hidden = true; return; }
  el.connInline.hidden = false;
  connInlineSetProgress(8, '正在连接 ' + host + ':' + port);
}
function connInlineHide(){
  if (connInlineTimer){ clearTimeout(connInlineTimer); connInlineTimer = 0; }
  if (el.connInline) el.connInline.hidden = true;
  connInlineOwner = null;
  connInlinePercent = 0;
}
function syncConnInlineVisibility(){
  if (!el.connInline) return;
  const show = !!connInlineOwner && connInlineOwner === active &&
    connInlineOwner.mode === 'connecting' && !connInlineOwner.closed;
  el.connInline.hidden = !show;
}
function connProgressForStep(text){
  const t = String(text || '');
  if (/开始连接/.test(t)) return 10;
  if (/验证|身份/.test(t)) return 84;
  if (/握手/.test(t)) return 66;
  if (/TCP|建立/.test(t)) return 38;
  if (/打开|会话/.test(t)) return 94;
  return Math.min(94, connInlinePercent + 12);
}
function appendConnStep(text, isErr){
  const d = document.createElement('div');
  d.className = 'conn-step' + (isErr ? ' err' : '');
  d.innerHTML = `<span class="dot"></span><span>${esc(text)}</span>`;
  el.connSteps.appendChild(d);
  el.connSteps.scrollTop = el.connSteps.scrollHeight;
}
function connOpen(host, port, user, s){
  lastConn = { host, port, user };
  connFailPresetIndex = -1;
  connFailSession = null;
  connStepsLog = [];
  el.connTitle.textContent = connTestMode ? '正在连接' : '正在连接';
  el.connSpin.title = '';
  el.connSpin.setAttribute('aria-label', '正在连接');
  el.connTarget.textContent = `${user}@${host}:${port}`;
  el.connSteps.innerHTML = '';
  el.connError.hidden = true;
  el.connErrText.textContent = '';
  el.connSpin.className = 'conn-spinner';
  el.connSpin.innerHTML = '';
  el.connCopy.hidden = true;
  el.connDismiss.textContent = '取消';
  if (connTestMode) popShow(el.connModal);
  else {
    popHide(el.connModal);
    connInlineShow(s, host, port);
  }
  connStep('开始连接 ' + host + ':' + port);
}
function connStep(text){
  connStepsLog.push(text);
  if (connTestMode && popIsOpen(el.connModal)) appendConnStep(text, false);
  if (!connTestMode && connInlineOwner && connInlineOwner === active && connInlineOwner.mode === 'connecting'){
    connInlineSetProgress(connProgressForStep(text), text);
  }
}
function connStepError(text){
  if (!popIsOpen(el.connModal)) return;
  appendConnStep(text, true);
}
function connSuccess(){
  if (connTestMode){
    if (!popIsOpen(el.connModal)) return;
    el.connTitle.textContent = '连接成功';
    el.connSpin.title = '';
    el.connSpin.setAttribute('aria-label', '连接成功');
    el.connSpin.className = 'conn-spinner ok';
    el.connSpin.innerHTML = '<svg class="okmark" viewBox="0 0 12 12" width="12" height="12"><path d="M2 6.5l2.6 2.6L10 3.4" stroke="currentColor" stroke-width="1.8" fill="none"/></svg>';
    setTimeout(()=>{ popHide(el.connModal); }, 900);
    return;
  }
  const owner = connInlineOwner;
  connInlineSetProgress(100, '连接成功');
  if (connInlineTimer) clearTimeout(connInlineTimer);
  connInlineTimer = setTimeout(()=>{
    connInlineTimer = 0;
    if (connInlineOwner === owner) connInlineHide();
  }, 650);
}
function connFail(msg, s){
  if (s && s.closed) return;
  connInlineHide();
  const wasOpen = popIsOpen(el.connModal);
  if (!wasOpen){
    popShow(el.connModal);
    el.connSteps.innerHTML = '';
    el.connError.hidden = true;
    el.connErrText.textContent = '';
    el.connSpin.className = 'conn-spinner err';
    el.connCopy.hidden = true;
    el.connDismiss.textContent = '关闭';
    const log = connStepsLog.slice();
    log.forEach(t=>appendConnStep(t, false));
  }
  el.connTitle.textContent = '连接失败';
  el.connSpin.className = 'conn-spinner err';
  el.connSpin.title = '';
  el.connSpin.setAttribute('aria-label', '连接失败');
  el.connError.hidden = false;
  el.connErrText.textContent = msg || '未知错误';
  el.connCopy.hidden = false;
  connFailPresetIndex = (s && !s.liveOnce && s.presetIndex >= 0 && presetList[s.presetIndex]) ? s.presetIndex : -1;
  connFailSession = s || null;
  el.connDismiss.textContent = connFailPresetIndex >= 0 ? '编辑会话' : '关闭';
  connStepError(msg || '连接失败');
  el.connTarget.textContent = `${lastConn ? lastConn.user + '@' + lastConn.host + ':' + lastConn.port : labelOf(s)}`;
}
function connClose(){
  if (testConnAbort){
    try { testConnAbort.abort(); } catch(e){}
    testConnAbort = null;
  }
  connTestMode = false;
  connFailPresetIndex = -1;
  connFailSession = null;
  el.connSpin.title = '';
  el.connSpin.setAttribute('aria-label', '连接状态');
  connInlineHide();
  popHide(el.connModal);
}
el.btnConnToggle.addEventListener('click', onConnToggle);
el.connX.addEventListener('click', ()=>{
  if (!connTestMode){
    const failed = connFailSession;
    const connecting = active && active.mode === 'connecting' ? active : null;
    connClose();
     
    if (failed && failed.mode === 'error' && !failed.everLive && !failed.keepOnFail && sessions.includes(failed)) closeSession(failed);
     
    else if (connecting && sessions.includes(connecting)) closeSession(connecting);
    return;
  }
  connClose();
});
el.connDismiss.addEventListener('click', ()=>{
  if (connTestMode){ connClose(); return; }
  if (connFailPresetIndex >= 0){
    const idx = connFailPresetIndex;
    const failed = connFailSession;
    connClose();
    if (failed) openSessionEditorFor(failed);
    else openSessionModal(idx);
    return;
  }
  const failed = connFailSession;
  const s = active;
  if (s && s.mode === 'connecting'){
    closeSession(s);
    connClose();
    return;
  }
  connClose();
  if (failed && failed.mode === 'error' && !failed.everLive && !failed.keepOnFail && sessions.includes(failed)) closeSession(failed);
});
el.connCopy.addEventListener('click', ()=>{
  const txt = el.connErrText.textContent || el.connTitle.textContent;
  navigator.clipboard.writeText(txt).then(()=> toast('错误信息已复制', 'ok'), ()=> toast('复制失败', 'err'));
});
el.fHost.addEventListener('input', ()=>{ connectProxy = false; pendingSessionNote = ''; });
[el.fHost, el.fPort, el.fUser, el.fPass].forEach(i=>{
  i.addEventListener('keydown', e=>{ if (e.key === 'Enter') doConnect(); });
});
el.btnNewSession.addEventListener('click', ()=>{
  openSessionModal(-1, true);
});
let keyPath = '';
function fileNameOf(path){
  const s = String(path || '');
  const i = Math.max(s.lastIndexOf('\\'), s.lastIndexOf('/'));
  return i >= 0 ? s.slice(i + 1) : s;
}
el.btnKey.addEventListener('click', async ()=>{
  const p = await pickLocalFile('');
  if (!p) return;
  keyPath = p;
  el.fPass.value = '';
  syncActiveSaveState();
  toast('已选择私钥：' + fileNameOf(p), 'ok');
});
el.fPort.addEventListener('input', syncActiveSaveState);
el.fUser.addEventListener('input', syncActiveSaveState);
el.fPass.addEventListener('input', syncActiveSaveState);
el.btnSaveSession.addEventListener('click', saveActiveCard);
function renderSshFwds(){
  const box = $('sshFwdList');
  if (!box) return;
  const s = active;
  if (!s || s.kind === 'serial'){
    box.innerHTML = '<div class="ssh-fwd-empty">当前没有 SSH 会话</div>';
    return;
  }
  const list = Object.values(s.fwds || {});
  if (!list.length){
    box.innerHTML = '<div class="ssh-fwd-empty">暂无转发规则</div>';
    return;
  }
  const label = (st)=> st === 'listening' ? '运行中' : st === 'error' ? '失败' : st === 'starting' ? '启动中' : st === 'stopping' ? '停止中' : '已停止';
  box.innerHTML = list.map((f)=>{
    const cls = f.state === 'listening' ? 'on' : f.state === 'error' ? 'err' : '';
    const tag = f.mode === 'remote' ? '远程 ' : f.mode === 'dynamic' ? 'SOCKS5 ' : '';
    const route = tag + (f.listen || '') + ' → ' + (f.target || '');
    return '<div class="ssh-fwd-item ' + cls + '">' +
      '<span class="ssh-fwd-route" title="' + esc(route) + '">' + esc(route) + '</span>' +
      '<span class="ssh-fwd-state">' + label(f.state) + '</span>' +
      '<span class="ssh-fwd-msg" title="' + esc(f.msg || '') + '">' + esc(f.msg || '') + '</span>' +
      '<button class="mini-btn" data-fwd-stop="' + esc(f.id) + '" type="button">停止</button>' +
      '</div>';
  }).join('');
}
function syncSshFwdMode(){
  const mode = ($('sshFwdMode') && $('sshFwdMode').value) || 'local';
  if ($('sshFwdLocalForm')) $('sshFwdLocalForm').hidden = mode !== 'local';
  if ($('sshFwdRemoteForm')) $('sshFwdRemoteForm').hidden = mode !== 'remote';
  if ($('sshFwdDynamicForm')) $('sshFwdDynamicForm').hidden = mode !== 'dynamic';
  if ($('sshFwdHint')){
    $('sshFwdHint').textContent = mode === 'remote'
      ? '在远程主机监听端口，把连入的流量转发回本机目标端口（等效 ssh -R）。'
      : mode === 'dynamic'
        ? '在本机监听 SOCKS5 代理端口，所有流量经当前 SSH 连接动态转发（等效 ssh -D）。'
        : '将本机 127.0.0.1:本地端口 的流量通过当前 SSH 连接转发到目标主机端口（等效 ssh -L）。';
  }
}
function openSshFwdModal(){
  const s = active;
  if (!s || s.kind === 'serial'){ toast('当前没有 SSH 会话', 'err'); return; }
  if (s.mode !== 'live'){ toast('请先连接 SSH 后再设置端口转发', 'err'); return; }
  $('sshFwdModal').hidden = false;
  syncSshFwdMode();
  renderSshFwds();
  setTimeout(()=>{
    const mode = ($('sshFwdMode') && $('sshFwdMode').value) || 'local';
    const inp = mode === 'remote' ? $('sshFwdRemotePort') : mode === 'dynamic' ? $('sshFwdDynamicPort') : $('sshFwdLocal');
    if (inp) inp.focus();
  }, 30);
}
function closeSshFwdModal(){ if ($('sshFwdModal')) $('sshFwdModal').hidden = true; }
function startSshFwd(){
  const s = active;
  if (!s || s.kind === 'serial' || s.mode !== 'live'){ toast('SSH 会话未连接', 'err'); return; }
  const mode = ($('sshFwdMode') && $('sshFwdMode').value) || 'local';
  let bindHost = '127.0.0.1', listenPort = 0, host = '127.0.0.1', targetPort = 0;
  if (mode === 'remote'){
    bindHost = ($('sshFwdRemoteBind').value || '').trim() || '127.0.0.1';
    listenPort = Number(($('sshFwdRemotePort').value || '').trim());
    host = ($('sshFwdRemoteTargetHost').value || '').trim() || '127.0.0.1';
    targetPort = Number(($('sshFwdRemoteTargetPort').value || '').trim());
    if (!Number.isInteger(listenPort) || listenPort < 1 || listenPort > 65535){ toast('请输入有效的远程监听端口', 'err'); $('sshFwdRemotePort').focus(); return; }
    if (!Number.isInteger(targetPort) || targetPort < 1 || targetPort > 65535){ toast('请输入有效的本机目标端口', 'err'); $('sshFwdRemoteTargetPort').focus(); return; }
  } else if (mode === 'dynamic'){
    listenPort = Number(($('sshFwdDynamicPort').value || '').trim());
    if (!Number.isInteger(listenPort) || listenPort < 1 || listenPort > 65535){ toast('请输入有效的 SOCKS5 端口', 'err'); $('sshFwdDynamicPort').focus(); return; }
  } else {
    listenPort = Number(($('sshFwdLocal').value || '').trim());
    host = ($('sshFwdHost').value || '').trim() || '127.0.0.1';
    targetPort = Number(($('sshFwdPort').value || '').trim());
    if (!Number.isInteger(listenPort) || listenPort < 1 || listenPort > 65535){ toast('请输入有效的本地端口', 'err'); $('sshFwdLocal').focus(); return; }
    if (!Number.isInteger(targetPort) || targetPort < 1 || targetPort > 65535){ toast('请输入有效的目标端口', 'err'); $('sshFwdPort').focus(); return; }
  }
  const id = 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  if (!s.fwds) s.fwds = {};
  const listenText = (mode === 'remote' ? bindHost : '127.0.0.1') + ':' + listenPort;
  const targetText = mode === 'dynamic' ? 'SOCKS5' : host + ':' + targetPort;
  s.fwds[id] = { id, state:'starting', mode, listen:listenText, target:targetText, msg:'正在启动…' };
  renderSshFwds();
  const payload = { t:'fwd_start', id, mode, bind_host: bindHost, listen_port: listenPort, target_host: host, target_port: targetPort };
  if (!wsSend(s, payload)) toast('连接已断开', 'err');
  if (mode === 'remote'){
    $('sshFwdRemotePort').value = '';
    $('sshFwdRemoteTargetPort').value = '';
  } else if (mode === 'dynamic'){
    $('sshFwdDynamicPort').value = '';
  } else {
    $('sshFwdLocal').value = '';
    $('sshFwdPort').value = '';
  }
}
function stopSshFwd(id){
  const s = active;
  if (!s || s.kind === 'serial') return;
  if (s.fwds && s.fwds[id]){
    s.fwds[id].state = 'stopping';
    s.fwds[id].msg = '正在停止…';
    renderSshFwds();
  }
  wsSend(s, { t:'fwd_stop', id });
}
if ($('btnSshFwd')) $('btnSshFwd').addEventListener('click', openSshFwdModal);
if ($('sshFwdX')) $('sshFwdX').addEventListener('click', closeSshFwdModal);
if ($('sshFwdStart')) $('sshFwdStart').addEventListener('click', startSshFwd);
if ($('sshFwdModal')) $('sshFwdModal').addEventListener('mousedown', (e)=>{ if (e.target === $('sshFwdModal')) closeSshFwdModal(); });
if ($('sshFwdList')) $('sshFwdList').addEventListener('click', (e)=>{
  const b = e.target.closest('[data-fwd-stop]');
  if (b) stopSshFwd(b.dataset.fwdStop);
});
if ($('sshFwdMode')) $('sshFwdMode').addEventListener('change', ()=>{
  syncSshFwdMode();
  const mode = $('sshFwdMode').value || 'local';
  const inp = mode === 'remote' ? $('sshFwdRemotePort') : mode === 'dynamic' ? $('sshFwdDynamicPort') : $('sshFwdLocal');
  if (inp) inp.focus();
});
['sshFwdLocal','sshFwdHost','sshFwdPort','sshFwdRemoteBind','sshFwdRemotePort','sshFwdRemoteTargetHost','sshFwdRemoteTargetPort','sshFwdDynamicPort'].forEach((id)=>{
  const inp = $(id);
  if (inp) inp.addEventListener('keydown', (e)=>{ if (e.key === 'Enter'){ e.preventDefault(); startSshFwd(); } });
});
document.addEventListener('keydown', (e)=>{
  if (e.key === 'Escape' && $('sshFwdModal') && !$('sshFwdModal').hidden) closeSshFwdModal();
});

 
const MAX_PRESETS = 30;
const CARD_SORT_KEY = 'sshlink.card.sort';
let presetList = [];
let sessEditIndex = -1;
let sessAutoConnect = false;
let sessMode = 'ssh';
let sessSerialEditId = null;
let connectProxy = false;
let connectJump = {host:'',port:22,user:'',pass:'',key:''};
let pendingSessionNote = '';
let pendingPresetIndex = -1;
let connFailPresetIndex = -1;
let sessEditSession = null;
let connFailSession = null;

 
const SCRIPTS_KEY = 'sshlink.scripts';
const CMDS_MIGRATED_KEY = 'sshlink.cmdsToScripts';
const MAX_SCRIPTS = 40;
let scriptList = [];
let scriptEditingId = '';
let scriptEditorAfter = null;
let scriptBackToManage = false;

function scriptUid(){
  return 'sc' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}
function normalizeScriptKind(content){
  const c = String(content || '').replace(/\r\n/g, '\n').replace(/\s+$/, '');
  return c.indexOf('\n') >= 0 ? 'script' : 'cmd';
}
function loadScripts(){
  let raw = [];
  try { raw = JSON.parse(localStorage.getItem(SCRIPTS_KEY) || '[]'); } catch(e){ raw = []; }
  scriptList = (Array.isArray(raw) ? raw : []).map(s=>{
    if (!s || typeof s !== 'object') return null;
    const content = String(s.content || '').replace(/\r\n/g, '\n').replace(/\s+$/, '');
    if (!content.trim()) return null;
    return {
      id: String(s.id || scriptUid()),
      name: String(s.name || '').trim(),
      content,
      kind: normalizeScriptKind(content),
      updatedAt: +s.updatedAt || 0
    };
  }).filter(Boolean).slice(0, MAX_SCRIPTS);
  return scriptList;
}
function saveScripts(list){
  scriptList = list.slice(0, MAX_SCRIPTS).map(s=>Object.assign({}, s, {kind: normalizeScriptKind(s.content)}));
  try { localStorage.setItem(SCRIPTS_KEY, JSON.stringify(scriptList)); } catch(e){}
}
function scriptById(id){
  if (!id) return null;
  if (!scriptList.length) loadScripts();
  return scriptList.find(s=>s.id === id) || null;
}
function scriptDisplayName(s){
  if (!s) return '';
  if (s.name) return s.name;
  const first = String(s.content || '').split('\n').map(x=>x.trim()).find(x=>x && !x.startsWith('#'));
  return (first || '未命名脚本').slice(0, 32);
}
function scriptLineCount(s){
  return String((s && s.content) || '').replace(/\r\n/g, '\n').replace(/\n+$/, '').split('\n').length;
}
function scriptKindLabel(s){
  return (s && s.kind === 'cmd') ? '命令' : '脚本';
}
 
function nextScriptName(){
  loadScripts();
  const used = new Set(scriptList.map(s=>scriptDisplayName(s)));
  let n = 1;
  while (used.has('脚本' + n)) n++;
  return '脚本' + n;
}
function scriptRunText(content){
  const c = String(content || '').replace(/\r\n/g, '\n').replace(/\s+$/, '');
  return c ? c + '\n' : '';
}
 
function migrateQuickCmds(){
  if (localStorage.getItem(CMDS_MIGRATED_KEY) === '1') return;
  let raw = [];
  try { raw = JSON.parse(localStorage.getItem('sshlink.cmds') || '[]'); } catch(e){ raw = []; }
  loadScripts();
  if (Array.isArray(raw) && raw.length && !scriptList.length){
    const migrated = raw.map(item=>{
      const cmd = String((item && item.cmd) || '').trim();
      if (!cmd) return null;
      const note = String((item && item.note) || '').trim();
      return {
        id: scriptUid(),
        name: note || cmd.split('\n')[0].slice(0, 32),
        content: cmd,
        kind: normalizeScriptKind(cmd),
        updatedAt: Date.now()
      };
    }).filter(Boolean);
    if (migrated.length) saveScripts(migrated);
  }
  try { localStorage.setItem(CMDS_MIGRATED_KEY, '1'); } catch(e){}
}

let scriptDefaultName = '';
let scriptEditorBase = null;
function markSaveButton(btn, dirty){
  if (!btn) return;
  btn.disabled = !dirty;
  btn.classList.toggle('is-dirty', !!dirty);
}
function scriptFormSnapshot(){
  return JSON.stringify({
    name: String(el.scriptName ? el.scriptName.value : '').trim(),
    body: String(el.scriptBody ? el.scriptBody.value : '').replace(/\r\n/g, '\n').replace(/\s+$/, '')
  });
}
function syncScriptSaveState(){
  if (!el.scriptOk || !scriptEditorBase) return;
  markSaveButton(el.scriptOk, scriptFormSnapshot() !== scriptEditorBase);
}
function openScriptEditor(id, after){
  loadScripts();
  scriptEditingId = id || '';
  const sc = scriptById(scriptEditingId);
  if (el.scriptModalTitle) el.scriptModalTitle.textContent = sc ? '编辑脚本' : '新建脚本';
  scriptDefaultName = sc ? sc.name : nextScriptName();
  if (el.scriptName){
    el.scriptName.value = sc ? sc.name : '';
    el.scriptName.placeholder = '留空则采用默认的脚本名称';
  }
  if (el.scriptBody) el.scriptBody.value = sc ? sc.content : '';
  scriptEditorBase = scriptFormSnapshot();
  syncScriptSaveState();
  scriptEditorAfter = typeof after === 'function' ? after : null;
  popShow(el.scriptModal);
  setTimeout(()=>{
    if (!el.scriptModal || el.scriptModal.hidden) return;
    try { (sc ? el.scriptBody : el.scriptName).focus(); } catch(e){}
  }, 180);
}
function closeScriptEditor(){
  popHide(el.scriptModal);
  scriptEditingId = '';
  scriptEditorAfter = null;
  if (scriptBackToManage){
    scriptBackToManage = false;
    manageMode = 'script';
    renderManageList();
    popShow(el.manageModal);
  }
}
function saveScriptEditor(){
  const body = String(el.scriptBody.value || '').replace(/\r\n/g, '\n').replace(/\s+$/, '');
  if (!body.trim()){ toast('请填写脚本内容', 'err'); el.scriptBody.focus(); return; }
  loadScripts();
  let name = String(el.scriptName.value || '').trim();
  if (!name) name = nextScriptName();
  let id = scriptEditingId;
  if (id){
    const i = scriptList.findIndex(x=>x.id === id);
    if (i >= 0) scriptList[i] = Object.assign({}, scriptList[i], {name, content: body, updatedAt: Date.now()});
    else id = '';
  }
  if (!id){
    id = scriptUid();
    scriptList.unshift({id, name, content: body, updatedAt: Date.now()});
  }
  saveScripts(scriptList);
  const after = scriptEditorAfter;
  closeScriptEditor();
  toast('脚本已保存', 'ok');
  renderManageScripts();
  renderQuickScripts();
  if (after) after(id);
}
function renderManageScripts(){
  if (!el.manageScriptList) return;
  loadScripts();
  if (el.manageScriptCount) el.manageScriptCount.textContent = String(scriptList.length);
  if (!scriptList.length){
    el.manageScriptList.innerHTML = '<div class="manage-empty">还没有预设脚本，点右上角「＋ 新建脚本」</div>';
    return;
  }
  el.manageScriptList.innerHTML = scriptList.map(s=>{
    const when = s.updatedAt ? new Date(s.updatedAt).toLocaleDateString('zh-CN') : '';
    return `<div class="manage-row script-row" data-sid="${esc(s.id)}">
      <span class="hist-main">
        <span class="hist-name">${esc(scriptDisplayName(s))}</span>
        <span class="hist-addr">${scriptKindLabel(s)} · ${scriptLineCount(s)} 行${when ? ' · ' + esc(when) : ''}</span>
      </span>
      <span class="manage-actions">
        <button class="manage-act" data-sact="run" data-sid="${esc(s.id)}" type="button">执行</button>
        <button class="manage-act" data-sact="edit" data-sid="${esc(s.id)}" type="button">编辑</button>
        <button class="manage-act del" data-sact="del" data-sid="${esc(s.id)}" type="button">删除</button>
      </span>
    </div>`;
  }).join('');
}
function runScriptOnSession(s, sc){
  if (!s || s.closed || s.kind === 'serial' || s.mode !== 'live' || !sc) return false;
  const text = scriptRunText(sc.content);
  if (!text) return false;
  wsSend(s, {t:'input', b:strToB64(text)});
  return true;
}
function runScriptNow(id){
  const sc = scriptById(id);
  if (!sc){ toast('脚本不存在', 'err'); return; }
  const s = active;
  if (!s || s.kind === 'serial' || s.mode !== 'live'){ toast('请先连接 SSH 会话', 'err'); return; }
  if (sc.kind === 'cmd' && typeof runCommand === 'function') runCommand(sc.content.replace(/\n/g, ' '), null);
  else if (runScriptOnSession(s, sc)) toast('已执行：' + scriptDisplayName(sc), 'ok');
}
 
function renderQuickScripts(){
  if (!el.qcList) return;
  loadScripts();
  if (!scriptList.length){
    el.qcList.innerHTML = '<div class="hist-empty">还没有预设，点右上角「＋ 添加」创建命令或脚本</div>';
    return;
  }
  el.qcList.innerHTML = scriptList.map((s, i)=>{
    const first = String(s.content || '').split('\n')[0].slice(0, 80);
    return `<div class="qc-chip" data-qsid="${esc(s.id)}" title="${esc(s.content)}">
      <span class="qc-idx">${String(i + 1).padStart(2, '0')}</span>
      <span class="qc-note">${esc(scriptDisplayName(s))}</span>
      <span class="qc-kind">${scriptKindLabel(s)}</span>
      <span class="qc-cmd">${esc(first)}</span>
      <span class="qc-actions"><button class="qc-icon qc-edit" type="button" data-qedit="${esc(s.id)}" title="编辑">&#9998;</button></span>
    </div>`;
  }).join('');
}
function bindQuickScripts(){
  if (!el.qcList || el.qcList.dataset.qsBound) return;
  el.qcList.dataset.qsBound = '1';
  el.qcList.addEventListener('click', (e)=>{
    const ed = e.target.closest('[data-qedit]');
    if (ed){
      const id = ed.getAttribute('data-qedit');
      hideTermPops();
      openScriptEditor(id);
      return;
    }
    const row = e.target.closest('[data-qsid]');
    if (!row) return;
    hideTermPops();
    runScriptNow(row.dataset.qsid);
  });
}function normalizeJump(j){
  if (!j) return null;
  const host = String(j.host || '').trim();
  if (!host) return null;
  return {
    host,
    port: Math.min(65535, Math.max(1, parseInt(j.port, 10) || 22)),
    user: String(j.user || '').trim(),
    pass: String(j.pass || ''),
    key: String(j.key || j.keyPath || '')
  };
}
function normalizePreset(p){
  if (!p || !p.host) return null;
  const host = String(p.host).trim();
  if (!host) return null;
  const port = Math.min(65535, Math.max(1, parseInt(p.port, 10) || 22));
  const pass = String(p.pass || '');
  const passEnc = String(p.passEnc || '');
  const key = String(p.key || p.keyPath || '');
  const note = String(p.note || '').trim() || host;
  return {
    host,
    port,
    user: String(p.user || '').trim(),
    note,
    pass,
    passEnc,
    passKeep: !!(passEnc && p.passKeep === true),
    key,
    auth: (p.auth === 'key' || (!pass && key)) ? 'key' : 'password',
    proxy: !!p.proxy,
    jump: normalizeJump(p.jump),
    remember: p.remember !== false,
    addedAt: +p.addedAt || 0,
    lastOpenedAt: +p.lastOpenedAt || 0
  };
}

 
const PASS_ENC_PREFIX = 'dpapi1:';
const passCryptCache = new Map();
function dpapiCall(path, key, value){
  try {
    const xhr = new XMLHttpRequest();
    xhr.open('GET', path + '?' + key + '=' + encodeURIComponent(String(value || '')), false);
    xhr.send(null);
    if (xhr.status !== 200) return null;
    return JSON.parse(xhr.responseText || '{}');
  } catch(e){ return null; }
}
function protectSavedPassword(plain){
  const text = String(plain || '');
  if (!text) return '';
  const ck = 'p:' + text;
  if (passCryptCache.has(ck)) return passCryptCache.get(ck);
  const j = dpapiCall('/protect', 'text', text);
  const enc = (j && j.ok && j.data) ? (PASS_ENC_PREFIX + j.data) : '';
  if (enc) passCryptCache.set(ck, enc);
  return enc;
}
function decryptSavedPassword(enc){
  const s = String(enc || '');
  if (!s) return '';
  if (!s.startsWith(PASS_ENC_PREFIX)) return s;  
  const ck = 'e:' + s;
  if (passCryptCache.has(ck)) return passCryptCache.get(ck);
  const j = dpapiCall('/unprotect', 'data', s.slice(PASS_ENC_PREFIX.length));
  const plain = (j && j.ok) ? String(j.text || '') : '';
  if (j && j.ok) {
    passCryptCache.set(ck, plain);
    if (plain) passCryptCache.set('p:' + plain, s);
  }
  return plain;
}
function presetToStored(p){
  const out = Object.assign({}, p);
  delete out.pass;
  delete out.passEnc;
  delete out.passKeep;
  if (p.remember !== false){
    if (p.pass){
      const enc = protectSavedPassword(p.pass);
      if (enc) out.passEnc = enc;  
    } else if (p.passKeep && p.passEnc){
       
      out.passEnc = p.passEnc;
    }
  }
  return out;
}
function writePresetsStorage(list){
  const safe = list.slice(0, MAX_PRESETS).map(presetToStored);
  localStorage.setItem('sshlink.presets', JSON.stringify(safe));
}



function loadPresets(){
  let raw = [];
  try { raw = JSON.parse(localStorage.getItem('sshlink.presets') || '[]'); } catch(e){ raw = []; }
  const seen = new Set();
  let legacyPlain = false;
  presetList = raw.map(p=>{
    if (!p || typeof p !== 'object') return null;
    let pass = '', passKeep = false;
    if (p.passEnc){
      pass = decryptSavedPassword(p.passEnc);
      passKeep = !pass;  
    } else if (p.pass) { pass = String(p.pass); legacyPlain = true; }
    return normalizePreset(Object.assign({}, p, { pass, passKeep }));
  }).filter(p=>{
    if (!p) return false;
    const k = (p.user || 'root') + '|' + p.host + '|' + p.port;
    if (seen.has(k)) return false;
    seen.add(k); return true;
  }).slice(0, MAX_PRESETS);
   
  if (legacyPlain) writePresetsStorage(presetList);
  renderPresetMenu();
  renderHistChips();
  renderSessionHome();
}

function presetAddress(p, withUser){
  const port = +p.port || 22;
  return (withUser ? (p.user || 'root') + '@' : '') + p.host + (port !== 22 ? ':' + port : '');
}
function presetFullAddress(p){
  return (p.user || 'root') + '@' + p.host + ':' + (+p.port || 22);
}
function presetLabel(p){
  return (p.note || '').trim() || presetAddress(p, true);
}

function adbHostMenuRowsHtml(){
  let hosts = [];
  let devs = [];
  try { hosts = (typeof window.__adbManageItems === 'function' ? window.__adbManageItems() : []) || []; } catch(e){}
  try { devs = (typeof window.__adbDeviceList === 'function' ? window.__adbDeviceList() : []) || []; } catch(e){}
  const map = new Map();
  devs.forEach((d)=>{ if (d && d.serial) map.set(d.serial, d); });
  const rows = [];
  hosts.forEach((h)=>{
    if (!h || !h.addr) return;
    const d = map.get(h.addr) || null;
    map.delete(h.addr);
    rows.push({ addr:h.addr, note:h.note || '', dev:d, managed:true });
  });
  map.forEach((d)=>{ rows.push({ addr:d.serial, note:'', dev:d, managed:false }); });
  rows.sort((a, b)=>{
    const ao = !!(a.dev && a.dev.state === 'device');
    const bo = !!(b.dev && b.dev.state === 'device');
    return ao === bo ? 0 : (ao ? -1 : 1);
  });
  const html = rows.map((r)=>{
    const online = !!(r.dev && r.dev.state === 'device');
    const title = String(r.note || '').trim() || (r.dev && r.dev.model) || r.addr;
    const tag = online ? (r.dev.usb ? 'USB' : 'ADB') : (r.dev && r.dev.state === 'unauthorized' ? '未授权' : '未连接');
    const attrs = online
      ? ` data-adb-serial="${esc(r.dev.serial)}" data-adb-model="${esc(r.dev.model || '')}"`
      : ` data-adb-addr="${esc(r.addr)}"`;
    return `<div class="hist-row hist-adb-row" data-adb-row ${attrs} role="button" tabindex="0" title="${online ? '打开 ' : '连接 '}${esc(r.addr)}">
      <span class="hist-dot ${online ? 'on' : ''}" title="${online ? '在线' : '未连接'}"></span>
      <span class="hist-main">
        <span class="hist-name">${esc(title)}</span>
        <span class="hist-addr">${esc(r.addr)} · ${esc(tag)}</span>
      </span>
      ${r.managed ? `<button class="hist-edit" data-adb-edit="${esc(r.addr)}" type="button" title="编辑「${esc(title)}」">编辑</button>` : ''}
    </div>`;
  }).join('');
  return {
    count: rows.length,
    html: html || '<div class="hist-empty">暂无 ADB 设备</div>'
  };
}
function handleAdbHostMenuClick(e, closeFn){
  const edit = e.target.closest('[data-adb-edit]');
  if (edit){
    e.stopPropagation();
    if (typeof closeFn === 'function') closeFn();
    if (typeof window.__adbEditHost === 'function') window.__adbEditHost(edit.dataset.adbEdit);
    return true;
  }
  const row = e.target.closest('[data-adb-row]');
  if (!row) return false;
  if (typeof closeFn === 'function') closeFn();
  if (row.dataset.adbSerial && typeof window.openAdbSession === 'function'){
    window.openAdbSession(row.dataset.adbSerial, row.dataset.adbModel || '');
  } else if (row.dataset.adbAddr && typeof window.__adbConnectHost === 'function'){
    window.__adbConnectHost(row.dataset.adbAddr, true);
  }
  return true;
}
function renderPresetMenu(){
  const host = el.fHost.value.trim(), user = el.fUser.value.trim(), port = +el.fPort.value || 22;
  const sortMode = readCardSort();
  const sshOrdered = orderedCards(presetList, sortMode);
  const sshRows = sshOrdered.map(({p, i})=>{
    const label = (p.note || '').trim() || p.host;
    const address = presetFullAddress(p);
    return `<div class="hist-row" data-i="${i}" role="button" tabindex="0" title="连接 ${esc(address)}">
      <span class="hist-dot${presetDotClass(p)}" data-ping="${i}" title="${esc(presetStatusTitle(p))}"></span>
      <span class="hist-main">
        <span class="hist-name">${esc(label)}</span>
        <span class="hist-addr">${esc(address)}</span>
      </span>
      <button class="hist-edit" data-edit="${i}" type="button" title="编辑「${esc(label)}」">编辑</button>
    </div>`;
  }).join('');
  const serials = loadSerialProfiles();
  const serialOrdered = orderedCards(serials, sortMode);
  const serialAuto = serialDiscoveredAuto(serials);
  const serialRows = serialOrdered.map(({p})=>`
    <div class="hist-row hist-serial-row" data-sid="${esc(p.id)}" role="button" tabindex="0" title="打开 ${esc(p.note || String(p.port || '').toUpperCase())}">
      <span class="hist-dot hist-serial-dot" data-serial-ping="${esc(p.port)}" title="正在检测串口状态"></span>
      <span class="hist-main">
        <span class="hist-name">${esc(p.note || String(p.port || '').toUpperCase())}</span>
        <span class="hist-addr">${esc(serialCardAddress(p))}</span>
      </span>
      <button class="hist-edit" data-serial-edit="${esc(p.id)}" type="button" title="编辑「${esc(p.note || p.port)}」">编辑</button>
    </div>`).join('') + serialAuto.map(it=>`
    <div class="hist-row hist-serial-row" data-auto-port="${esc(it.port)}" role="button" tabindex="0" title="打开 ${esc(it.port)} · 1500000">
      <span class="hist-dot hist-serial-dot on" data-serial-ping="${esc(it.port)}" title="串口在线 · ${esc(it.port)}"></span>
      <span class="hist-main">
        <span class="hist-name">${esc(it.port)}</span>
        <span class="hist-addr">${esc(it.port)} · 1500000</span>
      </span>
    </div>`).join('');
  if (!el.presetMenu) return;
  const adbCol = adbHostMenuRowsHtml();
  el.presetMenu.innerHTML =
    '<div class="hist-menu-head"><span>选择主机</span><span class="hist-menu-acts"><button class="hist-manage" type="button">管理</button><button class="hist-refresh" data-host-refresh type="button">刷新</button></span></div>' +
    '<div class="host-menu-cols">' +
      '<div class="host-menu-col" data-col="ssh">' +
        '<div class="host-menu-col-head"><span>SSH</span><span class="host-menu-col-count">' + presetList.length + '</span></div>' +
        '<div class="host-menu-col-list">' + (sshRows || '<div class="hist-empty">暂无 SSH 会话</div>') + '</div>' +
      '</div>' +
      '<div class="host-menu-col" data-col="serial">' +
        '<div class="host-menu-col-head"><span>串口</span><span class="host-menu-col-count">' + (serials.length + serialAuto.length) + '</span></div>' +
        '<div class="host-menu-col-list">' + (serialRows || '<div class="hist-empty">暂无串口配置</div>') + '</div>' +
      '</div>' +
      '<div class="host-menu-col" data-col="adb">' +
        '<div class="host-menu-col-head"><span>ADB</span><span class="host-menu-col-count">' + adbCol.count + '</span></div>' +
        '<div class="host-menu-col-list">' + adbCol.html + '</div>' +
      '</div>' +
    '</div>';
  applySerialPresence();
  refreshSerialPresence();
  refreshPresetStatuses();
}

 
function hostMenuSharedHtml(){
  const sortMode = readCardSort();
  const serials = loadSerialProfiles();
  const serialAuto = serialDiscoveredAuto(serials);
  const sshRows = orderedCards(presetList, sortMode).map(({p, i})=>{
    const label = (p.note || '').trim() || p.host;
    return `<div class="hist-row" data-host-i="${i}" role="button" tabindex="0" title="打开 ${esc(label)}">
      <span class="hist-dot${presetDotClass(p)}" data-ping="${i}" title="${esc(presetStatusTitle(p))}"></span>
      <span class="hist-main">
        <span class="hist-name">${esc(label)}</span>
        <span class="hist-addr">${esc(presetFullAddress(p))}</span>
      </span>
      <button class="hist-edit" data-host-edit="${i}" type="button" title="编辑「${esc(label)}」">编辑</button>
    </div>`;
  }).join('');
  const serialRows = orderedCards(serials, sortMode).map(({p})=>{
    const label = p.note || String(p.port || '').toUpperCase();
    return `<div class="hist-row" data-host-sid="${esc(p.id)}" role="button" tabindex="0" title="打开 ${esc(label)}">
      <span class="hist-dot" data-serial-ping="${esc(p.port)}" title="正在检测串口状态"></span>
      <span class="hist-main">
        <span class="hist-name">${esc(label)}</span>
        <span class="hist-addr">${esc(serialCardAddress(p))}</span>
      </span>
      <button class="hist-edit" data-host-serial-edit="${esc(p.id)}" type="button" title="编辑「${esc(label)}」">编辑</button>
    </div>`;
  }).join('') + serialAuto.map(it=>`
    <div class="hist-row" data-host-auto-port="${esc(it.port)}" role="button" tabindex="0" title="打开 ${esc(it.port)} · 1500000">
      <span class="hist-dot on" data-serial-ping="${esc(it.port)}" title="串口在线 · ${esc(it.port)}"></span>
      <span class="hist-main">
        <span class="hist-name">${esc(it.port)}</span>
        <span class="hist-addr">${esc(it.port)} · 1500000</span>
      </span>
    </div>`).join('');
  const adbCol = adbHostMenuRowsHtml();
  return '<div class="hist-menu-head"><span>选择主机</span><span class="hist-menu-acts"><button class="hist-manage" data-host-manage type="button">管理</button><button class="hist-refresh" data-host-refresh type="button">刷新</button></span></div>' +
    '<div class="host-menu-cols">' +
      '<div class="host-menu-col" data-col="ssh">' +
        '<div class="host-menu-col-head"><span>SSH</span><span class="host-menu-col-count">' + presetList.length + '</span></div>' +
        '<div class="host-menu-col-list">' + (sshRows || '<div class="hist-empty">暂无 SSH 会话</div>') + '</div>' +
      '</div>' +
      '<div class="host-menu-col" data-col="serial">' +
        '<div class="host-menu-col-head"><span>串口</span><span class="host-menu-col-count">' + (serials.length + serialAuto.length) + '</span></div>' +
        '<div class="host-menu-col-list">' + (serialRows || '<div class="hist-empty">暂无串口配置</div>') + '</div>' +
      '</div>' +
      '<div class="host-menu-col" data-col="adb">' +
        '<div class="host-menu-col-head"><span>ADB</span><span class="host-menu-col-count">' + adbCol.count + '</span></div>' +
        '<div class="host-menu-col-list">' + adbCol.html + '</div>' +
      '</div>' +
    '</div>';
}
function refreshHostMenu(menu, rerender){
  if (!menu || typeof rerender !== 'function') return;
  const btn = menu.querySelector('[data-host-refresh]');
  if (btn && btn.disabled) return;
  if (btn){ btn.disabled = true; btn.classList.add('is-busy'); }
  let adbP = null;
  try { adbP = (typeof window.__adbRefresh === 'function') ? window.__adbRefresh({ scan: true }) : null; } catch(e){ adbP = null; }
  let presetP = null;
  let serialP = null;
  try { presetP = refreshPresetStatuses(); } catch(e){ presetP = null; }
  try { serialP = refreshSerialPresence(); } catch(e){ serialP = null; }
  const delay = new Promise((resolve)=>setTimeout(resolve, 320));
  Promise.all([Promise.resolve(adbP).catch(()=>null), Promise.resolve(presetP).catch(()=>null), Promise.resolve(serialP).catch(()=>null), delay])
    .then(()=>{
      if (!menu.isConnected) return;
      try { rerender(); } catch(e){}
    });
}
function renderSerialHostMenu(){
  if (!el.serialHostMenu) return;
  el.serialHostMenu.innerHTML = hostMenuSharedHtml();
  applySerialPresence();
  refreshSerialPresence();
  refreshPresetStatuses();
}
function adbConnHostParts(){
  return {
    box: document.getElementById('adbConnHostBox'),
    btn: document.getElementById('adbConnHostPick'),
    menu: document.getElementById('adbConnHostMenu'),
    input: document.getElementById('adbConnSerial')
  };
}
function renderAdbConnHostMenu(){
  const p = adbConnHostParts();
  if (!p.menu) return;
  p.menu.innerHTML = hostMenuSharedHtml();
  applySerialPresence();
  refreshSerialPresence();
  refreshPresetStatuses();
}
function closeAdbConnHostMenu(){
  const p = adbConnHostParts();
  if (!p.menu) return;
  popHide(p.menu);
  if (p.box) p.box.classList.remove('open');
  if (p.btn) p.btn.setAttribute('aria-expanded', 'false');
}
function openAdbConnHostMenu(){
  const p = adbConnHostParts();
  if (!p.menu) return;
  loadPresets();
  renderAdbConnHostMenu();
  popShow(p.menu);
  if (p.box) p.box.classList.add('open');
  if (p.btn) p.btn.setAttribute('aria-expanded', 'true');
}
function toggleAdbConnHostMenu(){
  const p = adbConnHostParts();
  if (!p.menu) return;
  if (popIsOpen(p.menu)) closeAdbConnHostMenu(); else openAdbConnHostMenu();
}
function openSerialHostMenu(){
  if (!el.serialHostMenu || !el.serialHostMenu.hidden) return;
  renderSerialHostMenu();
  el.serialHostMenu.hidden = false;
  el.serialHostCombo.classList.add('open');
  el.btnSerialHostPick.setAttribute('aria-expanded', 'true');
}
function closeSerialHostMenu(){
  if (!el.serialHostMenu) return;
  el.serialHostMenu.hidden = true;
  el.serialHostCombo.classList.remove('open');
  el.btnSerialHostPick.setAttribute('aria-expanded', 'false');
}

 
const presetStatus = new Map();
const presetProbing = new Set();
function presetPort(p){
  const n = Number(p && p.port);
  return (n >= 1 && n <= 65535) ? Math.floor(n) : 22;
}
function presetStatusKey(p){
   
  return (p.user || 'root') + '@' + p.host + ':' + presetPort(p) + (p.proxy ? '|proxy' : '|direct');
}
function presetStatusTitle(p){
  const st = presetStatus.get(presetStatusKey(p));
  const addr = p.host + ':' + presetPort(p);
  return st === true ? 'VPS 在线 · ' + addr : (st === false ? 'VPS 离线 · ' + addr : '正在检测 VPS 状态');
}
function presetDotClass(p){
  const st = presetStatus.get(presetStatusKey(p));
  return st === true ? ' on' : (st === false ? ' off' : '');
}
function sortHostMenuRows(root){
  (root || document).querySelectorAll('.host-menu-col-list').forEach(list=>{
    const rows = Array.from(list.children).filter(node=>node.classList && node.classList.contains('hist-row'));
    if (rows.length < 2) return;
    rows.forEach((row, idx)=>{
      if (row.dataset.hostOrder === undefined) row.dataset.hostOrder = String(idx);
    });
    const online = [], offline = [];
    rows.forEach(row=>{
      const dot = row.querySelector('.hist-dot');
      (dot && dot.classList.contains('on') ? online : offline).push(row);
    });
    online.sort((a, b)=>(+a.dataset.hostOrder || 0) - (+b.dataset.hostOrder || 0));
    offline.sort((a, b)=>(+a.dataset.hostOrder || 0) - (+b.dataset.hostOrder || 0));
    const ordered = online.concat(offline);
    let changed = false;
    for (let i = 0; i < ordered.length; i++){
      if (list.children[i] !== ordered[i]){ changed = true; break; }
    }
    if (!changed) return;
    const frag = document.createDocumentFragment();
    ordered.forEach(row=>frag.appendChild(row));
    list.appendChild(frag);
  });
}
function applyPresetStatus(){
  if (el.sessionList) el.sessionList.querySelectorAll('.session-ping').forEach(dot=>{
    const p = presetList[+dot.dataset.ping];
    if (!p) return;
    const st = presetStatus.get(presetStatusKey(p));
    dot.classList.toggle('on', st === true);
    dot.classList.toggle('off', st === false);
    dot.title = st === true ? 'VPS 在线 · ' + p.host + ':' + presetPort(p) : (st === false ? 'VPS 离线 · ' + p.host + ':' + presetPort(p) : '正在检测 VPS 状态');
  });
   
  document.querySelectorAll('.hist-dot[data-ping]').forEach(dot=>{
    const p = presetList[+dot.dataset.ping];
    if (!p) return;
    const st = presetStatus.get(presetStatusKey(p));
    dot.classList.toggle('on', st === true);
    dot.classList.toggle('off', st === false);
    dot.title = presetStatusTitle(p);
  });
  sortHostMenuRows(document);
  applyOfflineVisibility();
}
function setPresetStatus(index, online){
  const p = presetList[index];
  if (!p) return;
  presetStatus.set(presetStatusKey(p), !!online);
  applyPresetStatus();
}
function invalidatePresetStatus(s){
  if (!s || s.presetIndex < 0) return;
  const p = presetList[s.presetIndex];
  if (!p) return;
  presetStatus.delete(presetStatusKey(p));
  applyPresetStatus();
  refreshPresetStatuses();
}
function refreshPresetStatuses(){
  if (!presetList.length) return Promise.resolve();
  const px = readProxyCfg();
  const entries = [];
  presetList.forEach((p)=>{
    const key = presetStatusKey(p);
    if (presetProbing.has(key)) return;
    if (p.proxy && !proxyReady(px)){
      presetStatus.set(key, false);
      return;
    }
    const item = { host:p.host, port:presetPort(p) };
    if (p.proxy){
      item.proxytype = px.type;
      item.proxyhost = px.host;
      item.proxyport = px.port;
      item.proxyuser = px.user;
      item.proxypass = px.pass;
    }
    presetProbing.add(key);
    entries.push({ key, item });
  });
  applyPresetStatus();
  if (!entries.length) return Promise.resolve();
  return fetch('/probe/batch', {
    method:'POST',
    headers:{'Content-Type':'application/json'},
    body:JSON.stringify({ items: entries.map(e=>e.item) })
  })
    .then(r=>r.json())
    .then(j=>{
      const results = Array.isArray(j && j.results) ? j.results : [];
      entries.forEach((e, i)=>{
        const res = results[i];
        presetStatus.set(e.key, !!(res && res.ok));
      });
    })
    .catch(()=>{ entries.forEach(e=>presetStatus.set(e.key, false)); })
    .finally(()=>{
      entries.forEach(e=>presetProbing.delete(e.key));
      applyPresetStatus();
    });
}
setInterval(()=>{ if (!document.hidden) refreshPresetStatuses(); }, 10000);

 
let serialPresence = new Set();
let serialPresenceKnown = false;
let serialPresenceBusy = false;
let serialDiscovered = [];
let serialDiscoveredSig = '';
function serialPortKey(port){ return String(port || '').trim().toUpperCase(); }
function serialOnlineItems(j){
  const raw = Array.isArray(j && j.items)
    ? j.items
    : (Array.isArray(j && j.ports) ? j.ports.map(port=>({port})) : []);
  const seen = new Set();
  const out = [];
  raw.forEach(it=>{
    if (!it || it.online === false || it.error) return;
    const key = serialPortKey(it.port);
    if (!key || seen.has(key)) return;
    seen.add(key);
    out.push({ port:key, name:String(it.name || key) });
  });
  return serialSortItems(out);
}
function serialDiscoveredAuto(serials){
  const saved = new Set((serials || loadSerialProfiles()).map(p=>serialPortKey(p.port)));
  return serialDiscovered.filter(it=>it && it.port && !saved.has(it.port));
}
function applySerialPresence(){
  document.querySelectorAll('[data-serial-ping]').forEach(dot=>{
    const key = serialPortKey(dot.dataset.serialPing);
    dot.classList.remove('on', 'off');
    if (!serialPresenceKnown){
      dot.title = '正在检测串口状态';
      return;
    }
    const online = !!key && serialPresence.has(key);
    dot.classList.toggle('on', online);
    dot.classList.toggle('off', !online);
    dot.title = online
      ? ('串口在线 · ' + key)
      : ('串口离线 · ' + key + '（本机未检测到该端口）');
  });
  sortHostMenuRows(document);
  applyOfflineVisibility();
}
function isSerialHomeActive(){
  if (document.hidden) return false;
  if (!document.body || !document.body.classList.contains('home-mode')) return false;
  return !!(el.sessionList && el.sessionList.offsetParent !== null);
}
function serialMenuActive(){
  return !!((el.presetMenu && popIsOpen(el.presetMenu)) || (el.serialHostMenu && popIsOpen(el.serialHostMenu)));
}
function refreshSerialPresence(){
  if (serialPresenceBusy) return Promise.resolve();
  serialPresenceBusy = true;
  return fetch('/serial/ports', {cache:'no-store'})
    .then(r=>r.json())
    .then(j=>{
      const items = serialOnlineItems(j);
      const sig = items.map(it=>it.port + ':' + it.name).join('|');
      const changed = sig !== serialDiscoveredSig;
      serialDiscovered = items;
      serialDiscoveredSig = sig;
      serialPresence = new Set(items.map(it=>it.port));
      serialPresenceKnown = true;
      applySerialPresence();
      if (changed){
        if (isSerialHomeActive()) paintSerialColumn();
        if (el.presetMenu && popIsOpen(el.presetMenu)) renderPresetMenu();
        if (el.serialHostMenu && popIsOpen(el.serialHostMenu)) renderSerialHostMenu();
      }
    })
    .catch(()=>{
      serialPresenceKnown = false;
      applySerialPresence();
    })
    .finally(()=>{ serialPresenceBusy = false; });
}
setInterval(()=>{
  if (document.hidden) return;
  if (isSerialHomeActive() || serialMenuActive()) refreshSerialPresence();
}, 3000);

 
function loadSerialProfiles(){
  try {
    if (!localStorage.getItem('sshlink.serial.tsDefault2')){
      const raw = JSON.parse(localStorage.getItem('sshlink.serial.profiles') || '[]');
      if (Array.isArray(raw)){
        raw.forEach(q=>{ if (q && q.port) q.timestamp = true; });
        localStorage.setItem('sshlink.serial.profiles', JSON.stringify(raw));
      }
      const last = JSON.parse(localStorage.getItem('sshlink.serial.last') || 'null');
      if (last && typeof last === 'object'){
        last.timestamp = true;
        localStorage.setItem('sshlink.serial.last', JSON.stringify(last));
      }
      localStorage.setItem('sshlink.serial.tsDefault', '1');
      localStorage.setItem('sshlink.serial.tsDefault2', '1');
    }
  } catch(e){}
  try {
    const arr = JSON.parse(localStorage.getItem('sshlink.serial.profiles') || '[]');
    if (Array.isArray(arr)) return arr.filter(q=>q && q.port).map(q=>Object.assign({}, q, {
      id:q.id || ('sp_' + Math.random().toString(36).slice(2,9)),
      note:serialNoteValue(q.note, q.port)
    }));
  } catch(e){}
  return [];
}
function saveSerialProfiles(list){
  try { localStorage.setItem('sshlink.serial.profiles', JSON.stringify(list || [])); } catch(e){}
}
function serialNoteValue(note){
  const t = String(note || '').trim();
  if (!t) return '';
   
  if (/^(?:串口\s*)?COM\d+$/i.test(t)) return '';
  return t;
}
function addSerialProfile(q, id){
  const list = loadSerialProfiles();
  const idx = id ? list.findIndex(x=>x.id === id) : -1;
  const old = idx >= 0 ? list[idx] : null;
  const p = Object.assign({}, old || {}, q, {
    id: id || (old && old.id) || ('sp_' + Date.now().toString(36) + Math.random().toString(36).slice(2,6)),
    note: serialNoteValue(q.note, q.port),
    addedAt: (old && old.addedAt) || (+q.addedAt || 0) || Date.now(),
    lastOpenedAt: (old && old.lastOpenedAt) || (+q.lastOpenedAt || 0)
  });
  if (idx >= 0) list[idx] = p; else list.push(p);
  saveSerialProfiles(list);
  renderPresetMenu();
  renderSessionHome();
  return p;
}
function deleteSerialProfile(id){
  saveSerialProfiles(loadSerialProfiles().filter(x=>x.id !== id));
  renderPresetMenu();
  renderSessionHome();
}
function serialCardAddress(p){
  return String(p.port || '') + ' · ' + String(p.baud || 1500000);
}
const OFFLINE_VIS_KEY = 'sshlink.session.hideOffline.cols';
const OFFLINE_VIS_LEGACY_KEY = 'sshlink.session.hideOffline';
const OFFLINE_COLS = ['ssh', 'serial', 'adb'];
const OFFLINE_EYE_OPEN = '<svg class="eye-open" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 12s3.6-6.2 9.5-6.2S21.5 12 21.5 12s-3.6 6.2-9.5 6.2S2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.7"/></svg>';
const OFFLINE_EYE_CLOSED = '<svg class="eye-closed" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.2 10.4c2.3 1.7 5.2 2.7 8.8 2.7s6.5-1 8.8-2.7"/><path d="M4.1 15.7l-1.4 2.2"/><path d="M8.3 17.2l-.7 2.6"/><path d="M12 17.7v2.7"/><path d="M15.7 17.2l.7 2.6"/><path d="M19.9 15.7l1.4 2.2"/></svg>';
let hideOfflineCols = { ssh:false, serial:false, adb:false };
try {
  const raw = JSON.parse(localStorage.getItem(OFFLINE_VIS_KEY) || 'null');
  if (raw && typeof raw === 'object'){
    OFFLINE_COLS.forEach(k=>{ hideOfflineCols[k] = !!raw[k]; });
  } else if (localStorage.getItem(OFFLINE_VIS_LEGACY_KEY) === '1'){
    OFFLINE_COLS.forEach(k=>{ hideOfflineCols[k] = true; });
  }
} catch(e){}
function offlineEyeHtml(col){
  return '<button class="session-eye-btn session-col-eye" data-offline-eye="' + esc(col) + '" type="button" title="隐藏离线设备" aria-label="隐藏离线设备" aria-pressed="true">' + OFFLINE_EYE_OPEN + OFFLINE_EYE_CLOSED + '</button>';
}
window.__offlineEyeHtml = offlineEyeHtml;
function toggleOfflineColumn(col){
  if (!OFFLINE_COLS.includes(col)) return;
  hideOfflineCols[col] = !hideOfflineCols[col];
  try {
    localStorage.setItem(OFFLINE_VIS_KEY, JSON.stringify(hideOfflineCols));
    localStorage.removeItem(OFFLINE_VIS_LEGACY_KEY);
  } catch(e){}
  applyOfflineVisibility();
}
function sessionCardIsOnline(card){
  const dot = card && card.querySelector('.session-ping');
  return !!(dot && dot.classList.contains('on'));
}
function sortSessionListCards(){
  if (!el.sessionList) return;
  el.sessionList.querySelectorAll('.session-col-list').forEach(list=>{
    const cards = [...list.querySelectorAll(':scope > .session-card')];
    if (cards.length < 2) return;
    const online = [], offline = [];
    cards.forEach(card=>{ (sessionCardIsOnline(card) ? online : offline).push(card); });
    const ordered = online.concat(offline);
    let changed = false;
    for (let i = 0; i < ordered.length; i++){
      if (cards[i] !== ordered[i]){ changed = true; break; }
    }
    if (!changed) return;
    const empty = list.querySelector(':scope > .offline-empty');
    const frag = document.createDocumentFragment();
    ordered.forEach(card=>frag.appendChild(card));
    list.appendChild(frag);
    if (empty) list.appendChild(empty);
  });
}
function applyOfflineVisibility(){
  if (!el.sessionList) return;
  sortSessionListCards();
  el.sessionList.querySelectorAll('.session-col').forEach(col=>{
    const colKey = col.dataset.col || '';
    const hideOffline = !!hideOfflineCols[colKey];
    const eye = col.querySelector('[data-offline-eye]');
    if (eye){
      eye.classList.toggle('is-offline-hidden', hideOffline);
      const label = hideOffline ? '显示离线设备' : '隐藏离线设备';
      eye.title = label;
      eye.setAttribute('aria-label', label);
      eye.setAttribute('aria-pressed', hideOffline ? 'false' : 'true');
    }
    const list = col.querySelector('.session-col-list');
    if (!list) return;
    const cards = [...list.querySelectorAll(':scope > .session-card')];
    let visible = 0;
    cards.forEach(card=>{
      const offline = !!card.querySelector('.session-ping.off');
      const hide = hideOffline && offline;
      card.classList.toggle('offline-hidden', hide);
      if (!hide) visible++;
    });
    const count = col.querySelector('.session-col-count');
    if (count) count.textContent = String(visible);
    let empty = list.querySelector(':scope > .offline-empty');
    if (!cards.length){
      if (empty) empty.remove();
      return;
    }
    if (!visible){
      if (!empty){
        empty = document.createElement('div');
        empty.className = 'session-col-empty offline-empty';
        empty.innerHTML = '暂无在线设备<br><span>点击右侧眼睛图标可显示离线设备</span>';
        list.appendChild(empty);
      }
      empty.hidden = false;
    } else if (empty){
      empty.remove();
    }
  });
  scheduleSessionDensity();
}
window.__applyOfflineVisibility = applyOfflineVisibility;

 
function readCardSort(){
  const v = localStorage.getItem(CARD_SORT_KEY);
  return (v === 'added' || v === 'opened') ? v : 'custom';
}
function orderedCards(list, mode){
  const arr = (list || []).map((p, i)=>({p, i}));
  if (mode === 'custom') return arr;
  const field = mode === 'opened' ? 'lastOpenedAt' : 'addedAt';
  arr.sort((a,b)=>{
    const av = +a.p[field] || 0, bv = +b.p[field] || 0;
    if (bv !== av) return bv - av;
    return a.i - b.i;
  });
  return arr;
}
function applyCardSortClass(mode){
  document.body.classList.toggle('card-sort-fixed', mode !== 'custom');
}
function setCardSort(mode){
  const m = (mode === 'added' || mode === 'opened') ? mode : 'custom';
  localStorage.setItem(CARD_SORT_KEY, m);
  applyCardSortClass(m);
  renderPresetMenu();
  renderSessionHome();
}

 
function serialColumnCardsHtml(serials, sortMode, dragTip){
  const saved = orderedCards(serials, sortMode).map(({p})=>`
    <div class="session-card serial-session-card" data-kind="serial" data-sid="${esc(p.id)}" title="单击卡片打开串口标签${dragTip}">
      <div class="session-card-headline">
        <div class="session-note" title="${esc(p.note || p.port)}">${esc(p.note || p.port)}</div>
        <span class="session-ping serial-ping" data-serial-ping="${esc(p.port)}" title="正在检测串口状态"></span>
      </div>
      <div class="session-card-meta">
        <div class="session-addr" title="${esc(serialCardAddress(p))}"><span class="session-addr-text">${esc(serialCardAddress(p))}</span><span class="session-auth on serial-tag">串口</span></div>
        <div class="session-actions">
          <button class="mini-btn" data-sact="connect" data-sid="${esc(p.id)}" type="button">连接</button>
          <button class="mini-btn" data-sact="edit" data-sid="${esc(p.id)}" type="button">编辑</button>
          <button class="mini-btn" data-sact="del" data-sid="${esc(p.id)}" type="button">删除</button>
        </div>
      </div>
    </div>`).join('');
  const autoItems = serialDiscoveredAuto(serials);
  const auto = autoItems.map(it=>{
    const port = it.port;
    return `
    <div class="session-card serial-session-card auto-serial-card" data-kind="serial" data-auto-port="${esc(port)}" title="单击打开 ${esc(port)} 串口 · 1500000">
      <div class="session-card-headline">
        <div class="session-note" title="${esc(port)}">${esc(port)}</div>
        <span class="session-ping serial-ping on" data-serial-ping="${esc(port)}" title="串口在线 · ${esc(port)}"></span>
      </div>
      <div class="session-card-meta">
        <div class="session-addr" title="${esc(port)} · 1500000"><span class="session-addr-text">${esc(port)} · 1500000</span><span class="session-auth on serial-tag">串口</span></div>
        <div class="session-actions">
          <button class="mini-btn" data-auto-sact="connect" data-auto-port="${esc(port)}" type="button">连接</button>
        </div>
      </div>
    </div>`;
  }).join('');
  return { html: saved + auto, count: serials.length + autoItems.length };
}
function renderSessionHome(){
  if (!el.sessionList) return;
  const serials = loadSerialProfiles();
  if (el.btnManageSessions) el.btnManageSessions.disabled = !presetList.length && !serials.length && !(window.__adbHasHosts && window.__adbHasHosts());
  const sortMode = readCardSort();
  applyCardSortClass(sortMode);
  const dragTip = sortMode === 'custom' ? ' · 按住拖动可调整排序' : '';
  const sshOrdered = orderedCards(presetList, sortMode);
  const sshHtml = sshOrdered.map(({p, i})=>{
    const authLabel = p.key ? '私钥' : (p.pass ? '密码' : '未设置');
    const authOn = !!(p.key || p.pass);
    return `
    <div class="session-card" data-kind="ssh" data-i="${i}" title="单击卡片连接${dragTip}">
      <div class="session-card-headline">
        <div class="session-note" title="${esc(p.note || '未备注')}">${esc(p.note || '未备注')}</div>
        <span class="session-ping" data-ping="${i}" title="正在检测 VPS 状态"></span>
      </div>
      <div class="session-card-meta">
        <div class="session-addr" title="${esc(presetFullAddress(p))}"><span class="session-addr-text"><span class="session-addr-user">${esc((p.user || 'root') + '@')}</span>${esc(presetAddress(p, false))}</span><span class="session-auth${authOn ? ' on' : ''}">${authLabel}</span>${p.proxy ? '<span class="session-auth on">代理</span>' : ''}</div>
        <div class="session-actions">
          <button class="mini-btn" data-act="connect" data-i="${i}" type="button">连接</button>
          <button class="mini-btn" data-act="edit" data-i="${i}" type="button">编辑</button>
          <button class="mini-btn" data-act="del" data-i="${i}" type="button">删除</button>
        </div>
      </div>
    </div>`;
  }).join('');
  const serialCards = serialColumnCardsHtml(serials, sortMode, dragTip);
  const emptySsh = '<div class="session-col-empty">暂无 SSH 会话<br><span>点击「添加会话」保存一台服务器</span></div>';
  const emptySerial = '<div class="session-col-empty">暂无串口会话<br><span>点击「添加会话」保存一个串口</span></div>';
  const prevDense = {ssh:false, serial:false};
  el.sessionList.querySelectorAll('.session-col-list').forEach(list=>{
    const col = list.closest('.session-col');
    if (col) prevDense[col.dataset.col] = list.classList.contains('dense');
  });
  el.sessionList.innerHTML =
    '<div class="session-col" data-col="ssh">' +
      '<div class="session-col-head"><span class="session-col-title">SSH</span><span class="session-col-count">' + presetList.length + '</span><span class="session-col-line"></span>' + offlineEyeHtml('ssh') + '</div>' +
      '<div class="session-col-list' + (prevDense.ssh ? ' dense' : '') + '">' + (sshHtml || emptySsh) + '</div>' +
    '</div>' +
    '<div class="session-col" data-col="serial">' +
      '<div class="session-col-head"><span class="session-col-title">串口</span><span class="session-col-count">' + serialCards.count + '</span><span class="session-col-line"></span>' + offlineEyeHtml('serial') + '</div>' +
      '<div class="session-col-list' + (prevDense.serial ? ' dense' : '') + '">' + (serialCards.html || emptySerial) + '</div>' +
    '</div>' +
    '<div class="session-col" data-col="adb">' + (window.__adbColumnHtml ? window.__adbColumnHtml() : '') + '</div>';
  bindSessionDrag();
  applyPresetStatus();
  applySerialPresence();
  refreshPresetStatuses();
  refreshSerialPresence();
  if (window.__adbAfterRender) window.__adbAfterRender();
  applyOfflineVisibility();
  scheduleSessionDensity();
}
function paintSerialColumn(){
  if (!el.sessionList) return;
  const col = el.sessionList.querySelector('.session-col[data-col="serial"]');
  if (!col) return;
  const list = col.querySelector('.session-col-list');
  if (!list) return;
  const serials = loadSerialProfiles();
  const sortMode = readCardSort();
  const dragTip = sortMode === 'custom' ? ' · 按住拖动可调整排序' : '';
  const cards = serialColumnCardsHtml(serials, sortMode, dragTip);
  const emptySerial = '<div class="session-col-empty">暂无串口会话<br><span>点击「添加会话」保存一个串口</span></div>';
  const oldTop = list.scrollTop;
  const dense = list.classList.contains('dense');
  const countEl = col.querySelector('.session-col-count');
  if (countEl) countEl.textContent = String(cards.count);
  list.innerHTML = cards.html || emptySerial;
  list.classList.toggle('dense', dense);
  list.scrollTop = oldTop;
  bindSessionDrag();
  applySerialPresence();
  scheduleSessionDensity();
}

let sessionDensityTimer = 0;
function measureSessionDensity(){
  if (!el.sessionList || !el.sessionList.offsetParent) return;
  el.sessionList.querySelectorAll('.session-col-list').forEach(list=>{
    const cards = [...list.querySelectorAll(':scope > .session-card')].filter(c=>!c.classList.contains('offline-hidden'));
    if (!list.clientWidth || !cards.length){
      list.classList.remove('dense');
      return;
    }
    list.classList.remove('dense');
     
    let total = 0;
    const st = getComputedStyle(list);
    const gap = parseFloat(st.rowGap) || 8;
    cards.forEach(c=>{ total += c.getBoundingClientRect().height + gap; });
    const avail = list.clientHeight - (parseFloat(st.paddingTop) || 0) - (parseFloat(st.paddingBottom) || 0);
    const need = (total > avail + 2) && list.clientWidth >= 230;
    list.classList.toggle('dense', need);
  });
}
function scheduleSessionDensity(){
  clearTimeout(sessionDensityTimer);
  sessionDensityTimer = setTimeout(()=>requestAnimationFrame(measureSessionDensity), 120);
}
if (el.sessionList && window.ResizeObserver){
  const densityObserver = new ResizeObserver(()=>scheduleSessionDensity());
  densityObserver.observe(el.sessionList);
}
window.addEventListener('resize', scheduleSessionDensity);
if (el.sessionList) el.sessionList.addEventListener('click', (e)=>{
  const eye = e.target.closest('[data-offline-eye]');
  if (!eye) return;
  e.stopPropagation();
  toggleOfflineColumn(eye.dataset.offlineEye || '');
});
applyOfflineVisibility();

let sessDrag = null;
let lastSessPress = { key:'', t:0 };
let sessPressMoved = false;
let lastSessConnect = { key:'', t:0 };
function sessionCards(kind){
  return [...el.sessionList.querySelectorAll('.session-card')].filter(c=>c.dataset.kind === kind && !c.classList.contains('auto-serial-card') && !c.classList.contains('offline-hidden'));
}
function allSessionSavedCards(kind){
  if (!el.sessionList) return [];
  return [...el.sessionList.querySelectorAll('.session-card')].filter(c=>c.dataset.kind === kind && !c.classList.contains('auto-serial-card'));
}
function sessCardPos(card){
  if (!card) return -1;
  const kind = card.dataset.kind;
  if (kind !== 'ssh' && kind !== 'serial') return -1;
  if (kind === 'serial' && card.dataset.autoPort) return -1;
  return allSessionSavedCards(kind).indexOf(card);
}
function bindSessionDrag(){
  el.sessionList.querySelectorAll('.session-card:not(.adb-session-card):not(.auto-serial-card)').forEach(card=>{
    card.addEventListener('pointerdown', onSessDragDown);
    card.addEventListener('pointerup', onSessPressUp);
  });
  el.sessionList.querySelectorAll('.session-card.auto-serial-card').forEach(card=>{
    card.addEventListener('pointerup', onSessPressUp);
  });
}
 
function onSessPressUp(e){
  if (e.button !== 0 || e.target.closest('button')) return;
  if (sessPressMoved){ sessPressMoved = false; return; }
  if (sessDrag && sessDrag.active) return;
  const card = e.currentTarget;
  if (!card || !el.sessionList.contains(card)) return;
  const kind = card.dataset.kind;
  const autoPort = card.dataset.autoPort || '';
  const key = kind === 'ssh' ? ('ssh:' + card.dataset.i) : (kind === 'serial' ? ('serial:' + (autoPort || card.dataset.sid)) : ('adb:' + (card.dataset.serial || card.dataset.host || '')));
  const now = Date.now();
   
  if (lastSessConnect.key === key && now - lastSessConnect.t < 400) return;
  lastSessConnect = { key, t: now };
  if (kind === 'adb'){
    if (window.__adbCardClick) window.__adbCardClick(card);
    return;
  }
  if (kind === 'ssh'){
    const p = presetList[+card.dataset.i];
    if (p) connectSavedSession(p, +card.dataset.i);
  } else if (kind === 'serial'){
    if (autoPort){ openSerialDiscovered(autoPort); return; }
    const p = loadSerialProfiles().find(x=>x.id === card.dataset.sid);
    if (p) openSerialProfile(p);
  }
}
function onSessDragDown(e){
  if (e.button !== 0 || e.target.closest('button')) return;
  const card = e.currentTarget;
  const kind = card && card.dataset.kind;
  if (!card || !el.sessionList.contains(card) || (kind !== 'ssh' && kind !== 'serial')) return;
  const key = kind === 'ssh' ? ('ssh:' + card.dataset.i) : ('serial:' + card.dataset.sid);
  sessPressMoved = false;
  lastSessPress = { key, t:Date.now() };
  if (readCardSort() !== 'custom') return;
  const fromPos = sessCardPos(card);
  if (fromPos < 0) return;
  e.preventDefault();
  if (sessDrag) onSessDragCancel();
  sessDrag = {
    kind, card, key, sid:card.dataset.sid || '',
    sx:e.clientX, sy:e.clientY, scrollEl:card.closest('.session-col-list'),
    online:sessionCardIsOnline(card),
    active:false, fromPos, targetPos:-1, after:false, pid:e.pointerId
  };
  try { card.setPointerCapture(e.pointerId); } catch(err){}
  card.addEventListener('lostpointercapture', onSessDragLost, {once:true});
  window.addEventListener('pointermove', onSessDragMove);
  window.addEventListener('pointerup', onSessDragUp, {capture:true, once:true});
  window.addEventListener('pointercancel', onSessDragCancel, {capture:true, once:true});
  window.addEventListener('blur', onSessDragCancel);
}
function onSessDragMove(e){
  if (!sessDrag || e.pointerId !== sessDrag.pid) return;
  const dx = e.clientX - sessDrag.sx, dy = e.clientY - sessDrag.sy;
  if (!sessDrag.active){
    if (Math.abs(dx) + Math.abs(dy) < 7) return;
    sessDrag.active = true;
    sessPressMoved = true;
    sessDrag.card.classList.add('dragging');
    sessDrag.ghost = makeSessDragGhost(sessDrag.card);
    document.body.classList.add('sess-dragging');
  }
  e.preventDefault();
  dragScrollTo(sessDrag.scrollEl, e.clientY);
  if (sessDrag.ghost)
    sessDrag.ghost.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(1.015)`;
  const cards = sessionCards(sessDrag.kind).filter(c=>sessionCardIsOnline(c) === sessDrag.online);
  let target = null;
  const ghostRect = sessDrag.ghost ? sessDrag.ghost.getBoundingClientRect() : null;
  if (ghostRect){
    let best = 0;
    cards.forEach(c=>{
      if (c === sessDrag.card) return;
      const r = c.getBoundingClientRect();
      const ox = Math.max(0, Math.min(ghostRect.right, r.right) - Math.max(ghostRect.left, r.left));
      const oy = Math.max(0, Math.min(ghostRect.bottom, r.bottom) - Math.max(ghostRect.top, r.top));
      const ratio = (ox * oy) / Math.max(1, Math.min(ghostRect.width * ghostRect.height, r.width * r.height));
      if (ratio >= 0.15 && ratio > best){
        best = ratio;
        target = c;
      }
    });
  }
  if (!target){
    const last = cards[cards.length - 1];
    if (last && last !== sessDrag.card && e.clientY > last.getBoundingClientRect().bottom){
      target = last;
    }
  }
  el.sessionList.querySelectorAll('.session-card.drop-before,.session-card.drop-after').forEach(c=>{
    if (c !== target) c.classList.remove('drop-before','drop-after');
  });
  if (!target){ sessDrag.targetPos = -1; return; }
  const targetPos = sessCardPos(target);
  if (target !== sessDrag.card && targetPos >= 0){
    const after = targetPos > sessDrag.fromPos;
    target.classList.toggle('drop-after', after);
    target.classList.toggle('drop-before', !after);
    sessDrag.targetPos = targetPos;
    sessDrag.after = after;
  } else {
    target.classList.remove('drop-before','drop-after');
    sessDrag.targetPos = -1;
  }
}
function makeSessDragGhost(card){
  const r = card.getBoundingClientRect();
  const g = card.cloneNode(true);
  g.classList.add('session-drag-ghost');
  g.classList.remove('dragging','drop-before','drop-after');
  if (card.closest('.session-col-list.dense')) g.classList.add('dense-card');
  g.removeAttribute('data-i');
  g.setAttribute('aria-hidden','true');
  g.style.width = r.width + 'px';
  g.style.height = r.height + 'px';
  g.style.left = r.left + 'px';
  g.style.top = r.top + 'px';
  g.querySelectorAll('button').forEach(b=>{ b.tabIndex = -1; b.disabled = true; });
  document.body.appendChild(g);
  return g;
}
function endSessDragVisual(){
  if (sessDrag && sessDrag.card) sessDrag.card.classList.remove('dragging');
  if (sessDrag && sessDrag.ghost) sessDrag.ghost.remove();
  if (sessDrag) sessDrag.ghost = null;
  document.body.classList.remove('sess-dragging');
  dragScrollStop();
  if (el.sessionList) el.sessionList.querySelectorAll('.session-card').forEach(c=>c.classList.remove('drop-before','drop-after'));
}
function onSessDragLost(e){
  if (sessDrag && e.pointerId === sessDrag.pid) onSessDragCancel();
}
function detachSessDragEvents(){
  window.removeEventListener('pointermove', onSessDragMove);
  window.removeEventListener('pointerup', onSessDragUp, true);
  window.removeEventListener('pointercancel', onSessDragCancel, true);
  window.removeEventListener('blur', onSessDragCancel);
}
function onSessDragUp(e){
  if (e && sessDrag && e.pointerId !== undefined && e.pointerId !== sessDrag.pid) return;
  detachSessDragEvents();
  if (!sessDrag) return;
  const drag = sessDrag;
  try { drag.card.releasePointerCapture(drag.pid); } catch(err){}
  endSessDragVisual();
  sessDrag = null;
  if (!drag.active || drag.targetPos < 0 || drag.targetPos === drag.fromPos) return;
  const cards = allSessionSavedCards(drag.kind);
  const fromPos = cards.indexOf(drag.card);
  if (fromPos < 0) return;
  let pos = drag.targetPos + (drag.after ? 1 : 0);
  if (pos === fromPos || pos === fromPos + 1) return;
  const movedCard = cards.splice(fromPos, 1)[0];
  if (fromPos < pos) pos--;
  pos = Math.max(0, Math.min(pos, cards.length));
  cards.splice(pos, 0, movedCard);
  if (drag.kind === 'serial'){
    const profiles = loadSerialProfiles();
    const byId = new Map(profiles.map(p=>[String(p.id), p]));
    const next = cards.map(c=>byId.get(String(c.dataset.sid))).filter(Boolean);
    if (next.length !== profiles.length) return;
    saveSerialProfiles(next);
    renderPresetMenu();
    renderSessionHome();
    return;
  }
  const next = cards.map(c=>presetList[+c.dataset.i]).filter(Boolean);
  if (next.length !== presetList.length) return;
  persistPresets(next);
}
function onSessDragCancel(){
  detachSessDragEvents();
  endSessDragVisual();
  sessDrag = null;
}
document.addEventListener('visibilitychange', ()=>{
  if (document.hidden && sessDrag) onSessDragCancel();
});

function fitHistChips(){}
function scheduleHistFit(){}
function renderHistChips(){
  if (!el.histItems) return;
  const total = presetList.length;
  if (el.histCount){
    el.histCount.hidden = total === 0;
    el.histCount.textContent = total > 99 ? '99+' : total;
  }
  if (el.btnSessionHistory) el.btnSessionHistory.title = '历史会话' + (total ? '（' + total + '）' : '');
  if (el.btnClearHist) el.btnClearHist.disabled = !total;
  if (!total){
    el.histItems.innerHTML = '<div class="hist-empty">还没有连接记录</div>';
    return;
  }
  el.histItems.innerHTML = presetList.map((p, i)=>{
    const label = (p.note || '').trim() || p.host;
    const address = presetFullAddress(p);
    return `<button class="hist-row" data-i="${i}" type="button" title="连接 ${esc(address)}">
      <span class="hist-dot${presetDotClass(p)}" data-ping="${i}" title="${esc(presetStatusTitle(p))}"></span>
      <span class="hist-main">
        <span class="hist-name">${esc(label)}</span>
        <span class="hist-addr">${esc(address)}</span>
      </span>
      <span class="hist-connect">连接</span>
      <span class="hist-del" data-del="${i}" title="删除该会话">删除</span>
    </button>`;
  }).join('');
}
function fillPreset(p){
  el.fHost.value = p.host;
  el.fPort.value = p.port || 22;
  el.fUser.value = p.user || '';
  el.fPass.value = p.pass || '';
  keyPath = p.key || '';
  connectProxy = !!p.proxy;
  connectJump = normalizeJump(p.jump) || {host:'',port:22,user:'',pass:'',key:''};
  loadPresets();
}
function persistPresets(list){
  writePresetsStorage(list);
  loadPresets();
}
function savePreset(raw){
  if (!raw || !raw.host) return;
  const list = presetList.slice();
  const idx = list.findIndex(x=>x.host === raw.host && (x.user||'root') === (raw.user||'root') &&
                                  (+x.port||22) === (+raw.port||22));
  const old = idx >= 0 ? list[idx] : null;
  const preserveOldCipher = !!(old && old.passEnc && !old.pass && !String(raw.pass || ''));
  const p = normalizePreset(Object.assign({}, old || {}, raw, {passKeep:preserveOldCipher}));
  if (!p) return;
  if (!p.addedAt) p.addedAt = Date.now();
   
  if (old) list[idx] = p;
  else list.unshift(p);
  persistPresets(list);
}
function saveActiveCard(){
  const s = active;
  if (!s || !s.host){ toast('当前没有可保存的会话', 'err'); return; }
  const port = parseInt(el.fPort.value, 10);
  if (!(port >= 1 && port <= 65535)){ toast('端口应为 1–65535', 'err'); el.fPort.focus(); return; }
  const user = el.fUser.value.trim() || 'root';
  const pass = el.fPass.value;
  const key = keyPath;
  let idx = s.presetIndex;
  let old = idx >= 0 ? presetList[idx] : null;
   
  if (!old || old.host !== s.host || (+old.port || 22) !== (+s.port || 22)){
    idx = presetList.findIndex(p=>p.host === s.host && (+p.port || 22) === (+s.port || 22));
    old = idx >= 0 ? presetList[idx] : null;
  }
  const preserveOldCipher = !!(old && old.passEnc && !old.pass && !pass);
  const p = normalizePreset(Object.assign({}, old || {}, {
    host:s.host, port, user, pass, key, passKeep:preserveOldCipher,
    auth:(key && !pass) ? 'key' : 'password',
    note:(s.note || (old && old.note) || ''),
    proxy:!!s.proxy,
    jump:normalizeJump(connectJump) || null,
    remember: old ? old.remember !== false : true
  }));
  if (!p){ toast('保存失败：会话信息不完整', 'err'); return; }
  if (!p.addedAt) p.addedAt = Date.now();
  const list = presetList.slice();
  if (idx >= 0){
    list[idx] = p;
  } else {
     
    list.unshift(p);
    idx = 0;
    sessions.forEach(x=>{ if (x !== s && x.presetIndex >= 0) x.presetIndex++; });
  }
  presetList = list;
  writePresetsStorage(list);
  s.presetIndex = idx;
  s.port = port;
  s.user = user;
  s.pass = pass;
  s.keyPath = key;
  s.label = user + '@' + s.host;
  s.note = p.note;
  renderPresetMenu();
  renderHistChips();
  renderSessionHome();
  invalidatePresetStatus(s);
  renderTabs();
  syncConnectbar(s);
  toast('会话卡片已更新', 'ok');
}
function upsertSession(p, editIndex){
  const list = presetList.slice();
  const old = editIndex >= 0 ? list[editIndex] : null;
  const preserveOldCipher = !!(old && old.passEnc && !old.pass && !String((p && p.pass) || ''));
  const np = normalizePreset(Object.assign({}, old || {}, p || {}, {passKeep:preserveOldCipher}));
  if (!np) return null;
  if (!np.addedAt) np.addedAt = Date.now();
  if (editIndex >= 0){
    if (!old) return null;
    list.splice(editIndex, 1);
     
    const dup = list.findIndex(x=>x.host === np.host && (x.user || 'root') === (np.user || 'root') && x.port === np.port);
    if (dup >= 0) list.splice(dup, 1);
    list.unshift(np);
  } else {
    const dup = list.findIndex(x=>x.host === np.host && (x.user || 'root') === (np.user || 'root') && x.port === np.port);
    if (dup >= 0) list.splice(dup, 1);
    list.unshift(np);
  }
  persistPresets(list);
  return np;
}



function retargetSessionTabs(oldP, newP){
  const out = {idle:0, live:0};
  if (!oldP || !newP) return out;
  if (oldP.host === newP.host && (+oldP.port || 22) === (+newP.port || 22) &&
      (oldP.user || 'root') === (newP.user || 'root')) return out;
  sessions.forEach(s=>{
    if (!s || s.kind !== 'ssh') return;
    if (s.host !== oldP.host || (+s.port || 22) !== (+oldP.port || 22) ||
        (s.user || 'root') !== (oldP.user || 'root')) return;
    if (s.mode === 'live' || s.mode === 'connecting'){ out.live++; return; }
    s.host = newP.host;
    s.port = newP.port;
    s.user = newP.user;
    s.note = newP.note || '';
    s.label = (newP.note || '').trim() || ((newP.user || 'root') + '@' + newP.host);
    out.idle++;
  });
  if (out.idle) renderTabs();
  return out;
}

function showPresetMenu(){
  if (!el.presetMenu) return;
  loadPresets();
  if (el.sessionHistoryMenu) popHide(el.sessionHistoryMenu);
  popShow(el.presetMenu);
  if (el.sshHostBox) el.sshHostBox.classList.add('open');
  if (el.btnHostPick) el.btnHostPick.setAttribute('aria-expanded', 'true');
}
function hidePresetMenu(){
  if (!el.presetMenu) return;
  popHide(el.presetMenu);
  if (el.sshHostBox) el.sshHostBox.classList.remove('open');
  if (el.btnHostPick) el.btnHostPick.setAttribute('aria-expanded', 'false');
}
function togglePresetMenu(){
  if (popIsOpen(el.presetMenu)) hidePresetMenu(); else showPresetMenu();
}
el.fHost.addEventListener('click', (e)=>{
  e.stopPropagation();
  togglePresetMenu();
});
if (el.btnHostPick) el.btnHostPick.addEventListener('click', (e)=>{
  e.stopPropagation();
  togglePresetMenu();
});
el.presetMenu.addEventListener('keydown', (e)=>{
  if (e.key !== 'Enter' && e.key !== ' ') return;
  if (e.target.closest('button')) return;
  const row = e.target.closest('.hist-row');
  if (!row) return;
  e.preventDefault();
  row.click();
});
el.presetMenu.addEventListener('click', (e)=>{
  e.stopPropagation();
  if (e.target.closest('.hist-manage')){
    hidePresetMenu();
    openManageSessions();
    return;
  }
  if (e.target.closest('[data-host-refresh]')){
    refreshHostMenu(el.presetMenu, renderPresetMenu);
    return;
  }
  if (handleAdbHostMenuClick(e, hidePresetMenu)) return;
  const edit = e.target.closest('.hist-edit');
  if (edit){
    e.stopPropagation();
    if (edit.dataset.serialEdit){
      const p = loadSerialProfiles().find(x=>x.id === edit.dataset.serialEdit);
      if (!p) return;
      hidePresetMenu();
      editSerialProfile(p);
      return;
    }
    const i = +edit.dataset.edit;
    const p = presetList[i];
    if (!p) return;
    hidePresetMenu();
    openSessionModal(i);
    return;
  }
  const row = e.target.closest('.hist-row');
  if (!row) return;
  if (row.dataset.autoPort){
    hidePresetMenu();
    openSerialDiscovered(row.dataset.autoPort);
    return;
  }
  if (row.dataset.sid){
    const p = loadSerialProfiles().find(x=>x.id === row.dataset.sid);
    hidePresetMenu();
    if (p) openSerialProfile(p);
    return;
  }
  const i = +(row.dataset.i ?? -1);
  if (i < 0) { hidePresetMenu(); el.fHost.focus(); return; }
  const p = presetList[i];
  if (!p) return;
  hidePresetMenu();
  connectSavedSession(p, i);
});
if (el.btnSessionHistory && el.sessionHistoryMenu){
  el.btnSessionHistory.addEventListener('click', (e)=>{
    e.stopPropagation();
    const open = popIsOpen(el.sessionHistoryMenu);
    if (open){
      popHide(el.sessionHistoryMenu);
      el.btnSessionHistory.classList.remove('open');
    } else {
      popShow(el.sessionHistoryMenu);
      el.btnSessionHistory.classList.add('open');
      if (el.presetMenu) hidePresetMenu();
    }
  });
}
if (el.histItems){
  el.histItems.addEventListener('click', (e)=>{
  const del = e.target.closest('.hist-del');
  if (del){
    e.stopPropagation();
    const i = +del.dataset.del;
    const p = presetList[i];
    if (!p) return;
    showConfirm({
      title:'删除会话',
      text:`确定删除「${p.note || presetFullAddress(p)}」？`,
      sub:'只会移除本机保存的会话记录，不会影响服务器上的任何数据。',
      okText:'删除会话',
      danger:true,
      hideX:true,
      onOk:()=>{
        const list = presetList.slice();
        list.splice(i, 1);
        persistPresets(list);
        toast('会话已删除', 'ok');
      }
    });
    return;
  }
  const row = e.target.closest('.hist-row');
  if (!row) return;
  const p = presetList[+row.dataset.i];
  popHide(el.sessionHistoryMenu);
  el.btnSessionHistory.classList.remove('open');
  if (p) connectSavedSession(p, +row.dataset.i);
  });
}
if (el.btnClearHist){
  el.btnClearHist.addEventListener('click', (e)=>{
    e.stopPropagation();
    if (!presetList.length) return;
    showConfirm({
      title:'清空历史会话',
      text:`确定清空全部 ${presetList.length} 个会话记录吗？`,
      sub:'清空后需重新添加会话和登录信息，此操作不可恢复。',
      okText:'清空',
      danger:true,
      hideX:true,
      onOk:()=>{
        persistPresets([]);
        popHide(el.sessionHistoryMenu);
        el.btnSessionHistory.classList.remove('open');
        toast('历史会话已清空', 'ok');
      }
    });
  });
}

 
function updateSessAuthUI(){
  const auth = el.sessAuth.value;
  const key = (el.sessKey.value || '').trim();
  if (el.sessKeyRow) el.sessKeyRow.hidden = auth !== 'key' || !key;
  if (el.sessKeyName){
    const name = key.split(/[\\/]/).pop() || key;
    el.sessKeyName.textContent = name;
    el.sessKeyName.title = key;
  }
  if (el.sessPass){
    el.sessPass.placeholder = auth === 'key' ? '已用私钥，输入密码可切换' : 'SSH 登录密码（可选）';
  }
}
function sessionToReturn(){
  if (active && active.mode === 'live') return active;
  const live = sessions.find(s=>s.mode === 'live');
  if (live) return live;
  if (active && active.host) return active;
  return sessions.find(s=>s.host) || null;
}
function presetIndexForSession(s){
  if (!s) return -1;
  if (s.presetIndex >= 0){
    const p = presetList[s.presetIndex];
    if (p && p.host === s.host && (+p.port || 22) === (+s.port || 22) &&
        (p.user || 'root') === (s.user || 'root')) return s.presetIndex;
  }
  const idx = presetList.findIndex(p=>
    p.host === s.host && (+p.port || 22) === (+s.port || 22) &&
    (p.user || 'root') === (s.user || 'root'));
  if (idx >= 0) s.presetIndex = idx;
  return idx;
}
let addSerialItems = [];
function renderAddSerialPorts(items){
  addSerialItems = serialSortItems(items);
  if (!el.asPortMenu) return;
  if (!addSerialItems.length){
    el.asPortMenu.innerHTML = '<div class="serial-menu-empty">未发现串口<br>请检查设备连接或驱动</div>';
    return;
  }
  const cur = String(el.asPort.value || '').trim().toUpperCase();
  el.asPortMenu.innerHTML = '<div class="hist-menu-head"><span>选择串口</span><span class="en">PORT</span></div><div class="hist-items">' + addSerialItems.map(it=>{
    const port = String(it.port || '');
    const name = String(it.name || '');
    const sel = port.toUpperCase() === cur;
    return '<div class="hist-row baud-row' + (sel ? ' sel' : '') + '" data-port="' + esc(port) + '" role="option" tabindex="0">' +
      '<span class="hist-dot' + (sel ? ' on' : '') + '"></span>' +
      '<span class="hist-main"><span class="hist-name">' + esc(port) + '</span>' +
      '<span class="hist-addr">' + esc(name && name !== port ? name : '串口设备') + '</span></span>' +
      '<span class="baud-check">✓</span></div>';
  }).join('') + '</div>';
}
function openAddSerialPortMenu(){
  if (!el.asPortMenu || !el.asPortMenu.hidden) return;
  closeAsBaudMenu();
  renderAddSerialPorts(addSerialItems);
  el.asPortMenu.hidden = false;
  el.asPortCombo.classList.add('open');
  el.asPort.setAttribute('aria-expanded', 'true');
  fitComboMenuInCard(el.asPortMenu, el.asPort, el.asPortCombo.closest('.modal-card'));
}
function closeAddSerialPortMenu(){
  if (!el.asPortMenu) return;
  el.asPortMenu.hidden = true;
  el.asPortCombo.classList.remove('open');
  el.asPort.setAttribute('aria-expanded', 'false');
}
function syncBaudMenuWidth(){
  if (!el.asBaudMenu || !el.asPortCombo) return;
  const w = el.asPortCombo.getBoundingClientRect().width;
  if (w > 60) el.asBaudMenu.style.width = Math.round(w) + 'px';
}
function openAsBaudMenu(){
  if (!el.asBaudMenu || !el.asBaudMenu.hidden) return;
  closeAddSerialPortMenu();
  el.asBaudMenu.innerHTML = baudMenuHtml(el.asBaud.value);
  el.asBaudMenu.hidden = false;
  el.asBaudCombo.classList.add('open');
  el.asBaud.setAttribute('aria-expanded', 'true');
  syncBaudMenuWidth();
  fitComboMenuInCard(el.asBaudMenu, el.asBaud, el.asBaudCombo.closest('.modal-card'));
  scrollMenuToSelected(el.asBaudMenu);
}
function closeAsBaudMenu(){
  if (!el.asBaudMenu) return;
  el.asBaudMenu.hidden = true;
  el.asBaudCombo.classList.remove('open');
  el.asBaud.setAttribute('aria-expanded', 'false');
}
function scanAddSerialPorts(){
  if (!el.asPortMenu) return;
  scanAddSerialPorts._seq = (scanAddSerialPorts._seq || 0) + 1;
  const seq = scanAddSerialPorts._seq;
  el.asPortMenu.innerHTML = '<div class="serial-menu-empty">正在扫描本机串口…</div>';
  fetch('/serial/ports', {cache:'no-store'})
    .then(r=>r.json())
    .then(j=>{
      if (seq !== scanAddSerialPorts._seq) return;
      const items = Array.isArray(j && j.items) ? j.items
        : (Array.isArray(j && j.ports) ? j.ports.map(p=>({port:p, name:''})) : []);
      renderAddSerialPorts(items);
      if (!el.asPort.value && addSerialItems[0]) el.asPort.value = addSerialItems[0].port;
      if (j && j.logDir && !el.serialLogDir.value){ el.serialLogDir.value = j.logDir; el.serialLogDir.title = j.logDir; }
    })
    .catch(()=>{ if (seq === scanAddSerialPorts._seq) renderAddSerialPorts([]); });
}
function fillAddSerialForm(q){
  q = q || serialLoadLast();
  el.asPort.value = q.port || '';
  el.asBaud.value = String(q.baud || 1500000);
  if (el.asNote) el.asNote.value = serialNoteValue(q.note, q.port);
  el.asData.value = String(q.dataBits || 8);
  el.asParity.value = q.parity || 'none';
  el.asStop.value = q.stop || '1';
  if (el.asFlow) el.asFlow.value = q.flow || 'none';
  el.asEncoding.value = q.encoding || 'utf-8';
  el.asEol.value = q.eol || 'crlf';
  el.asHex.checked = !!q.hex;
  el.asTs.checked = q.timestamp !== false;
  el.asEcho.checked = !!q.echo;
}
function readAddSerialForm(){
  const port = String(el.asPort.value || '').trim().toUpperCase();
  const baud = parseInt(el.asBaud.value, 10);
  const dataBits = parseInt(el.asData.value, 10);
  if (!/^COM\d+$/i.test(port)){ toast('串口名称应类似 COM3', 'err'); el.asPort.focus(); return null; }
  if (!(baud >= 1 && baud <= 10000000)){ toast('波特率无效', 'err'); el.asBaud.focus(); return null; }
  const last = serialLoadLast();
  return Object.assign({
    port, baud, dataBits,
    note: serialNoteValue(el.asNote && el.asNote.value, port),
    parity:el.asParity.value || 'none',
    stop:el.asStop.value || '1',
    flow:el.asFlow ? el.asFlow.value || 'none' : 'none',
    encoding:el.asEncoding.value || 'utf-8',
    eol:el.asEol.value || 'crlf',
    hex:!!el.asHex.checked,
    timestamp:!!el.asTs.checked,
    echo:!!el.asEcho.checked,
    autoscroll:true
  }, serialLogCfgFromUi(last));
}
function findSerialOwner(){
  if (active && active.kind === 'ssh') return active;
  return (sessions || []).find(s=>s && s.kind === 'ssh' && !s.closed) || null;
}
function openSerialTab(q, profileId, forceNew){
  const cfg = Object.assign({}, q);
  const existing = !forceNew && (sessions || []).find(s=>s && s.kind === 'serial' && !s.closed &&
    ((profileId && s.profileId === profileId) || (!profileId && s.host === cfg.port)));
  if (existing){
    activateSession(existing);
    if (existing.mode !== 'live' && existing.mode !== 'connecting'){
      existing.serial = Object.assign({}, existing.serial || {}, cfg);
      if (profileId || !existing.serialSaved) existing.serialSaved = serialSnapshot(existing.serial);
      existing.host = cfg.port;
      existing.port = cfg.baud;
      existing.profileId = profileId || existing.profileId || '';
      setMode(existing, 'connecting', '正在打开串口');
      openWS(existing, serialOpenPayload(existing));
    }
    return existing;
  }
  const s = newSession({
    kind:'serial', host:cfg.port, port:cfg.baud, user:'',
    label:'串口 ' + cfg.port, note:'', serial:cfg
  });
  s.serial = Object.assign({}, cfg);
  s.serialSaved = serialSnapshot(s.serial);
  s.profileId = profileId || '';
  s.temp = !!forceNew;
  activateSession(s);
  setMode(s, 'connecting', '正在打开串口');
  openWS(s, serialOpenPayload(s));
  return s;
}
function saveActiveSerialConfig(){
  const s = serialTargetForUi();
  if (!s) return;
  for (const k of ['baud','frame','encoding','eol']){
    if (!commitSerialTopInput(k)) return;
  }
  const q = Object.assign({}, s.serial || {});
  q.port = String(q.port || s.host || '').toUpperCase();
  if (!q.port) return;
  q.note = serialNoteValue(q.note, q.port);
  s.serial = q;
  s.host = q.port;
  s.port = q.baud;
  serialSaveLast(q);
  const pid = s.profileId || (active && active.kind === 'serial' ? active.profileId : '');
  if (pid && loadSerialProfiles().some(p=>p.id === pid)){
    addSerialProfile(q, pid);
  } else {
    const p = addSerialProfile(q);
    s.profileId = p.id;
  }
  s.temp = false;
  s.serialSaved = serialSnapshot(q);
  updateSerialBar(s);
  toast('串口配置已保存', 'ok');
  renderTabs();
  renderPresetMenu();
}
function openSerialProfile(p){
  if (!p) return;
  try {
    const list = loadSerialProfiles();
    const item = list.find(x=>x.id === p.id);
    if (item){
      item.lastOpenedAt = Date.now();
      saveSerialProfiles(list);
    }
  } catch(e){}
  openSerialTab(Object.assign({}, p), p.id);
}
function serialAutoConfig(port){
  const last = serialLoadLast();
  return Object.assign({}, last, {
    port:serialPortKey(port),
    baud:1500000,
    dataBits:8,
    parity:'none',
    stop:'1',
    flow:last.flow || 'none',
    encoding:last.encoding || 'utf-8',
    eol:last.eol || 'crlf',
    hex:!!last.hex,
    timestamp:last.timestamp !== false,
    echo:!!last.echo,
    autoscroll:true
  });
}
function openSerialDiscovered(port){
  const key = serialPortKey(port);
  if (!key) return;
  const cfg = serialAutoConfig(key);
  serialSaveLast(cfg);
  openSerialTab(cfg, '');
}
function editSerialProfile(p){
  if (!p) return;
  sessEditIndex = -1;
  sessAutoConnect = false;
  sessEditSession = null;
  sessSerialEditId = p.id;
  fillAddSerialForm(p);
  setSessMode('serial');
  popShow(el.sessModal);
}
function setSessMode(mode){
  sessMode = (mode === 'serial' || mode === 'adb') ? mode : 'ssh';
  document.querySelectorAll('.sess-mode-tabs .settings-tab').forEach(b=>{
    b.classList.toggle('active', b.dataset.sessmode === sessMode);
  });
  el.sessTitle.textContent = sessSerialEditId ? '编辑串口' :
    (sessEditIndex >= 0 ? '编辑会话' : (sessMode === 'serial' ? '添加串口' : (sessMode === 'adb' ? '添加 ADB 会话' : '添加会话')));
  if (el.sessTitle.firstChild) localizeTextNode(el.sessTitle.firstChild);
  el.sessPaneSsh.hidden = sessMode !== 'ssh';
  el.sessPaneSerial.hidden = sessMode !== 'serial';
  const paneAdb = document.getElementById('sessPaneAdb');
  if (paneAdb) paneAdb.hidden = sessMode !== 'adb';
  el.sessTest.hidden = sessMode !== 'ssh';
  if (el.sessTemp) el.sessTemp.hidden = false;
  el.sessSave.textContent = sessMode === 'adb' ? '保存并连接' : '保存配置';
  if (sessMode !== 'adb') closeAdbSessScanMenu();
  if (sessMode === 'serial') scanAddSerialPorts();
  if (sessMode === 'adb'){
    syncSessSaveState();
    setTimeout(()=>{
      if (!el.sessModal.hidden){
        const a = document.getElementById('adbSessIp');
        if (a && !a.value) try { a.focus(); } catch(e){}
      }
    }, 30);
  }
}
function openSessionEditorFor(s){
  if (!s) return;
  setSessMode('ssh');
  const idx = presetIndexForSession(s);
  connClose();
  if (idx >= 0){
    openSessionModal(idx);
    sessEditSession = s;
    return;
  }
   
  openSessionModal(-1);
  sessEditSession = s;
  el.sessTitle.textContent = '编辑会话';
  if (el.sessTitle.firstChild) localizeTextNode(el.sessTitle.firstChild);
  el.sessHost.value = s.host || '';
  el.sessPort.value = s.port || 22;
  el.sessUser.value = s.user || '';
  el.sessNote.value = s.note || '';
  el.sessAuth.value = (s.pass || !s.keyPath) ? 'password' : 'key';
  el.sessPass.value = s.pass || '';
  el.sessKey.value = s.keyPath || '';
  el.sessProxy.checked = !!s.proxy;
  el.sessRemember.checked = true;
  updateSessAuthUI();
}
let sessBase = null;
let adbSessScanRows = [];
let adbSessScanSeq = 0;
function adbSessScanParts(){
  return {
    ip:document.getElementById('adbSessIp'),
    port:document.getElementById('adbSessPort'),
    combo:document.getElementById('adbSessIpCombo'),
    btn:document.getElementById('btnAdbSessIpMenu'),
    menu:document.getElementById('adbSessIpMenu')
  };
}
function closeAdbSessScanMenu(){
  const p = adbSessScanParts();
  if (p.menu) p.menu.hidden = true;
  if (p.combo) p.combo.classList.remove('open');
  if (p.ip) p.ip.setAttribute('aria-expanded', 'false');
  if (p.btn) p.btn.setAttribute('aria-expanded', 'false');
}
function renderAdbSessScanMenu(){
  const p = adbSessScanParts();
  if (!p.menu) return;
  if (!adbSessScanRows.length){
    p.menu.innerHTML = '<div class="serial-menu-empty">暂无扫描结果，请点击「扫描」</div>';
    return;
  }
  const cur = readAdbSessAddr().addr;
  p.menu.innerHTML = '<div class="hist-menu-head"><span>扫描结果</span><span class="en">SCAN</span></div>' + adbSessScanRows.map((f, i)=>{
    const addr = String(f.addr || '');
    const sel = addr === cur;
    const ok = !!f.connected;
    return '<button class="serial-menu-item' + (sel ? ' sel' : '') + '" type="button" role="option" aria-selected="' + (sel ? 'true' : 'false') + '" data-adb-scan-i="' + i + '">' +
      '<b>' + esc(addr) + '</b><span' + (ok ? ' class="ok"' : '') + '>' + (ok ? '已连接' : '未响应') + '</span></button>';
  }).join('');
}
function openAdbSessScanMenu(){
  const p = adbSessScanParts();
  if (!p.menu || !p.menu.hidden) return;
  renderAdbSessScanMenu();
  p.menu.hidden = false;
  if (p.combo) p.combo.classList.add('open');
  if (p.ip) p.ip.setAttribute('aria-expanded', 'true');
  if (p.btn) p.btn.setAttribute('aria-expanded', 'true');
  if (p.combo) fitComboMenuInCard(p.menu, p.combo, p.combo.closest('.modal-card'));
}
function resetAdbSessScanResults(){
  adbSessScanSeq++;
  adbSessScanRows = [];
  closeAdbSessScanMenu();
  const p = adbSessScanParts();
  if (p.menu) p.menu.innerHTML = '';
}
function adbSessApplyAddr(addr){
  const raw = String(addr || '').trim();
  const i = raw.lastIndexOf(':');
  const ip = i >= 0 ? raw.slice(0, i) : raw;
  const port = i >= 0 ? raw.slice(i + 1) : '5555';
  const p = adbSessScanParts();
  if (p.ip) p.ip.value = ip;
  if (p.port) p.port.value = port || '5555';
  closeAdbSessScanMenu();
  syncSessSaveState();
}
function sessFormSnapshot(){
  return JSON.stringify({
    note: String(el.sessNote.value || ''),
    host: String(el.sessHost.value || '').trim(),
    port: String(el.sessPort.value || '').trim(),
    user: String(el.sessUser.value || '').trim(),
    auth: String(el.sessAuth.value || ''),
    pass: String(el.sessPass.value || ''),
    key: String(el.sessKey.value || ''),
    proxy: !!el.sessProxy.checked,
    remember: !!el.sessRemember.checked,
    serialNote: String(el.asNote.value || ''),
    serialPort: String(el.asPort.value || '').trim(),
    serialBaud: String(el.asBaud.value || '').trim(),
    serialData: String(el.asData.value || ''),
    serialParity: String(el.asParity.value || ''),
    serialStop: String(el.asStop.value || ''),
    serialFlow: String(el.asFlow.value || ''),
    serialEncoding: String(el.asEncoding.value || ''),
    serialEol: String(el.asEol.value || ''),
    serialHex: !!el.asHex.checked,
    serialTs: !!el.asTs.checked,
    serialEcho: !!el.asEcho.checked
  });
}
function readAdbSessAddr(){
  const ipEl = document.getElementById('adbSessIp');
  const portEl = document.getElementById('adbSessPort');
  let ip = String(ipEl ? ipEl.value : '').trim().replace(/\s+/g, '').replace(/^(adb:\/\/|tcp:\/\/)/i, '');
  let port = String(portEl ? portEl.value : '').trim();
  if (ip.includes(':')){
    const i = ip.lastIndexOf(':');
    const p2 = ip.slice(i + 1);
    if (/^\d+$/.test(p2) && (!port || port === '5555')) port = p2;
    ip = ip.slice(0, i);
  }
  ip = ip.replace(/^:+|:+$/g, '');
  port = port.replace(/\s+/g, '');
  if (!port) port = '5555';
  return { ip, port, addr: ip ? (ip + ':' + port) : '' };
}
function syncSessSaveState(){
  if (!el.sessSave || sessBase === null) return;
  if (sessMode === 'adb'){
    const a = document.getElementById('adbSessIp');
    markSaveButton(el.sessSave, !!(a && a.value.trim()));
    return;
  }
  markSaveButton(el.sessSave, sessFormSnapshot() !== sessBase);
}
function openSessionModal(index, autoConnect){
  sessEditIndex = (typeof index === 'number') ? index : -1;
  sessAutoConnect = !!autoConnect;
  sessEditSession = null;
  sessSerialEditId = null;
  el.sessTitle.textContent = '添加会话';
  setSessMode('ssh');
  const adbIpEl = document.getElementById('adbSessIp');
  const adbPortEl = document.getElementById('adbSessPort');
  const adbNoteEl = document.getElementById('adbSessNote');
  if (adbIpEl) adbIpEl.value = '';
  if (adbPortEl) adbPortEl.value = '5555';
  if (adbNoteEl) adbNoteEl.value = '';
  resetAdbSessScanResults();
  fillAddSerialForm(Object.assign({}, serialLoadLast(), {baud:1500000}));
  const p = sessEditIndex >= 0 ? presetList[sessEditIndex] : null;
  el.sessTitle.textContent = p ? '编辑会话' : '添加会话';
  

  const noteIsAuto = !!p && (p.note === p.host || p.note === presetAddress(p, true) ||
    p.note === p.host + ':' + (+p.port || 22));
  el.sessNote.value = p ? (noteIsAuto ? '' : (p.note || '')) : '';
  el.sessHost.value = p ? p.host : '';
  el.sessHost.readOnly = false;
  el.sessHost.title = 'IP 或域名，编辑会话时可以直接修改';
  el.sessPort.value = p ? (p.port || 22) : 22;
  el.sessUser.value = p ? (p.user || '') : '';
  el.sessAuth.value = p ? (p.auth || (p.key ? 'key' : 'password')) : 'password';
  setPassVisible(el.sessPassEye, el.sessPass, false);
  el.sessPass.value = p ? (p.pass || '') : '';
  el.sessKey.value = p ? (p.key || '') : '';
  el.sessProxy.checked = p ? !!p.proxy : false;
  el.sessRemember.checked = p ? (p.remember !== false) : true;
  updateSessAuthUI();
  sessBase = sessFormSnapshot();
  syncSessSaveState();
  popShow(el.sessModal);
   
  setTimeout(()=>{
    if (el.sessModal.hidden) return;
    if (document.activeElement && el.sessModal.contains(document.activeElement)) return;
    let target = el.sessHost;
    if (!p) target = el.sessNote;
    else if (!p.pass && !p.key && el.sessAuth.value === 'password') target = el.sessPass;
    try { target.focus({ preventScroll:true }); } catch(e){ target.focus(); }
  }, 190);
}
function closeSessionModal(){
  popHide(el.sessModal);
  closeAddSerialPortMenu();
  resetAdbSessScanResults();
  sessEditIndex = -1;
  sessAutoConnect = false;
  sessEditSession = null;
  sessSerialEditId = null;
   
  if (manageBackTo){
    manageBackTo = false;
    renderManageList();
    popShow(el.manageModal);
  }
}
function cancelSessionEditor(){
  const failed = sessEditSession;
  closeSessionModal();
   
  if (failed && !failed.everLive && sessions.includes(failed)) closeSession(failed);
}
el.sessKeyBrowse.addEventListener('click', async ()=>{
  const p = await pickLocalFile(el.sessKey.value.trim());
  if (p){
    el.sessKey.value = p;
    el.sessPass.value = '';
    el.sessAuth.value = 'key';
    updateSessAuthUI();
    syncSessSaveState();
  }
});
el.sessKeyClear.addEventListener('click', ()=>{
  el.sessKey.value = '';
  el.sessAuth.value = 'password';
  updateSessAuthUI();
  syncSessSaveState();
  el.sessPass.focus();
});
el.sessPass.addEventListener('input', ()=>{
  if (el.sessPass.value && el.sessAuth.value === 'key'){
    el.sessAuth.value = 'password';
    updateSessAuthUI();
  }
});
function openSerialForActive(){
  if (!active){
    const q = serialLoadLast();
    if (!q.port){ openSerialDialog(null); return; }
    openSerialTab(q, '');
    return;
  }
  if (active.kind === 'serial'){
    openSerialDialog(active);
    return;
  }
  if (active.kind === 'ssh'){
    if (active.serialPane) toggleSerialView(active, !active.serialView);
    else openSerialDialog(active);
    return;
  }
  toast('当前会话不支持串口', 'err');
}
el.btnAddSession.addEventListener('click', ()=> openSessionModal(-1));
if (el.btnSerial) el.btnSerial.addEventListener('click', openSerialForActive);
if (el.btnOpenSerial) el.btnOpenSerial.addEventListener('click', openSerialForActive);
el.serialX.addEventListener('click', closeSerialDialog);
el.serialCancel.addEventListener('click', closeSerialDialog);
if (el.ovFp) el.ovFp.addEventListener('click', ()=>{
  const s = active;
  if (!s || !s.fp){ toast('当前没有可复制的主机指纹', 'err'); return; }
  copyText(s.fp, '主机指纹已复制');
});el.serialModal.addEventListener('click', (e)=>{ if (e.target === el.serialModal) closeSerialDialog(); });
el.btnSerialPortMenu.addEventListener('click', (e)=>{
  e.stopPropagation();
  if (el.serialPortMenu.hidden) openSerialPortMenu(); else closeSerialPortMenu();
});
el.serialPort.addEventListener('click', (e)=>{ e.stopPropagation(); openSerialPortMenu(); });
el.serialPort.addEventListener('keydown', (e)=>{ if (e.key === 'Escape') closeSerialPortMenu(); });
el.btnSerialBaudMenu.addEventListener('click', (e)=>{
  e.stopPropagation();
  if (el.serialBaudMenu.hidden) openSerialBaudMenu(); else closeSerialBaudMenu();
});
el.serialBaud.addEventListener('click', (e)=>{
  e.stopPropagation();
  if (el.serialBaudMenu && !el.serialBaudMenu.hidden) closeSerialBaudMenu();
  else openSerialBaudMenu();
});
el.serialBaud.addEventListener('keydown', (e)=>{ if (e.key === 'Escape') closeSerialBaudMenu(); });
el.serialBaudMenu.addEventListener('click', (e)=>{
  const item = e.target.closest && e.target.closest('.hist-row[data-baud]');
  if (!item) return;
  el.serialBaud.value = item.dataset.baud || '';
  closeSerialBaudMenu();
  try { el.serialData.focus(); } catch(e){}
});
el.serialPortMenu.addEventListener('click', (e)=>{
  const item = e.target.closest && e.target.closest('.hist-row[data-port]');
  if (!item) return;
  el.serialPort.value = item.dataset.port || '';
  closeSerialPortMenu();
  try { el.serialBaud.focus(); } catch(e){}
});
document.addEventListener('click', (e)=>{
  if (el.serialCombo && !el.serialCombo.contains(e.target)) closeSerialPortMenu();
  if (el.serialBaudCombo && !el.serialBaudCombo.contains(e.target)) closeSerialBaudMenu();
});
el.serialOk.addEventListener('click', connectSerialFromDialog);
el.btnSerialRefresh.addEventListener('click', ()=>{
  refreshSerialPorts(el.serialPort.value.trim());
  openSerialPortMenu();
});
function serialTargetForUi(){
  if (active && active.kind === 'serial') return active;
  if (active && active.kind === 'ssh' && active.serialPane) return active.serialPane;
  return null;
}

 
const SERIAL_QUICK_KEY = 'sshlink.serialQuick';
const SERIAL_QUICK_DEFAULT = [
  { name: 'Ctrl+C 中断', data: '^C' },
  { name: 'Ctrl+D EOF', data: '^D' },
  { name: 'Ctrl+Z 挂起', data: '^Z' }
];
function serialQuickList(){
  try {
    const raw = JSON.parse(localStorage.getItem(SERIAL_QUICK_KEY) || 'null');
    if (Array.isArray(raw)){
      return raw.filter(it => it && typeof it.data === 'string')
        .map(it => ({ name: String(it.name || ''), data: it.data }));
    }
  } catch(e){}
  return SERIAL_QUICK_DEFAULT.map(it => Object.assign({}, it));
}
function serialQuickStore(list){
  try { localStorage.setItem(SERIAL_QUICK_KEY, JSON.stringify(list)); } catch(e){}
}
 
function serialCmdBytes(text){
  const src = String(text == null ? '' : text);
  const out = [];
  const pushStr = (str)=>{
    for (const b of new TextEncoder().encode(str)) out.push(b);
  };
  for (let i = 0; i < src.length; i++){
    const ch = src[i];
    if (ch === '\\'){
      const n = src[i+1];
      if ((n === 'x' || n === 'X') && /^[0-9a-fA-F]{2}$/.test(src.substr(i+2, 2))){
        out.push(parseInt(src.substr(i+2, 2), 16));
        i += 3;
        continue;
      }
      const map = { r: 13, n: 10, t: 9, e: 27, a: 7, b: 8, f: 12, v: 11, '0': 0, '\\': 92 };
      if (n && Object.prototype.hasOwnProperty.call(map, n)){
        out.push(map[n]);
        i += 1;
        continue;
      }
      pushStr(ch);
      continue;
    }
    if (ch === '^' && i + 1 < src.length){
      const c = src[i+1].toUpperCase();
      if (c === '?'){ out.push(127); i += 1; continue; }
      const code = c.charCodeAt(0);
      if (code >= 64 && code <= 95){ out.push(code - 64); i += 1; continue; }
    }
     
    if (ch >= '\ud800' && ch <= '\udbff' && i + 1 < src.length){
      pushStr(src.substr(i, 2));
      i += 1;
      continue;
    }
    pushStr(ch);
  }
  return new Uint8Array(out);
}
function serialQuickTip(){
  const list = serialQuickList();
  const first = list[0];
  if (!first) return '还没有预设命令，长按进入预设命令设置';
  const label = (first.name ? first.name + '（' + first.data + '）' : first.data);
  return '单击发送：' + label + '\n长按进入预设命令设置';
}
function updateSerialQuickTip(){
  if (el.btnSerialQuick) setOlTip(el.btnSerialQuick, serialQuickTip());
}
function runSerialQuick(){
  const list = serialQuickList();
  if (!list.length){ openSqModal(); return; }
  const p = serialTargetForUi();
  if (!p || p.mode !== 'live'){ toast('请先打开串口', 'err'); return; }
  serialSendBytes(p, serialCmdBytes(list[0].data), list[0].data);
}
let sqDraft = [];
let sqBase = null;
function sqSnapshot(){
  return JSON.stringify(sqDraft.map(it=>({
    name: String(it.name || '').trim(),
    data: String(it.data || '').trim()
  })));
}
function syncSqSaveState(){
  const btn = $('sqSave');
  if (!btn || sqBase === null) return;
  markSaveButton(btn, sqSnapshot() !== sqBase);
}
let sqDragIdx = -1;
function sqMove(from, to){
  if (from === to || from < 0 || to < 0 || from >= sqDraft.length || to >= sqDraft.length) return;
  const cur = sqDraft.splice(from, 1)[0];
  sqDraft.splice(to, 0, cur);
  sqRender();
}
function startSqDrag(e, row){
  if (e.button !== 0) return;
  if (e.target.closest('input,button,textarea,select')) return;
  e.preventDefault();
  const box = el.sqList;
  if (!box) return;
  row.classList.add('sq-dragging');
  document.body.classList.add('sq-sorting');
  const move = (ev)=> sqDragMoveTo(box, row, ev.clientY);
  const finish = ()=>{
    window.removeEventListener('pointermove', move, true);
    window.removeEventListener('pointerup', finish, true);
    window.removeEventListener('pointercancel', finish, true);
    row.classList.remove('sq-dragging');
    document.body.classList.remove('sq-sorting');
    const order = [...box.querySelectorAll('.sq-row')].map(r => r.__item).filter(Boolean);
    if (order.length === sqDraft.length) sqDraft = order;
    sqRender();
  };
  window.addEventListener('pointermove', move, true);
  window.addEventListener('pointerup', finish, true);
  window.addEventListener('pointercancel', finish, true);
}
function sqDragMoveTo(box, row, y){
  const rows = [...box.querySelectorAll('.sq-row')].filter(r => r !== row);
  for (const r of rows){
    const rc = r.getBoundingClientRect();
    if (y < rc.top + rc.height / 2){
      if (row.nextSibling !== r) box.insertBefore(row, r);
      return;
    }
  }
  if (box.lastElementChild !== row) box.appendChild(row);
}
function sqRender(){
  const box = el.sqList;
  if (!box) return;
  box.innerHTML = '';
  if (!sqDraft.length){
    const d = document.createElement('div');
    d.className = 'sq-empty';
    d.textContent = '还没有预设命令，点下方「添加」';
    box.appendChild(d);
    return;
  }
  sqDraft.forEach((it, i)=>{
    const row = document.createElement('div');
    row.className = 'sq-row';

     
    const grip = document.createElement('span');
    grip.className = 'sq-grip';
    grip.textContent = '⠿';
    grip.title = '按住拖动调整顺序';

    const name = document.createElement('input');
    name.className = 'sq-name';
    name.value = it.name || '';
    name.placeholder = '备注';
    name.addEventListener('input', ()=>{ it.name = name.value; syncSqSaveState(); });

    const cmd = document.createElement('input');
    cmd.className = 'sq-cmd';
    cmd.value = it.data || '';
    cmd.placeholder = '如 ^C 或 \\x03';
    cmd.addEventListener('input', ()=>{ it.data = cmd.value; syncSqSaveState(); });

    const ord = document.createElement('div');
    ord.className = 'sq-ord';
    const up = document.createElement('button');
    up.type = 'button'; up.className = 'sq-arrow'; up.textContent = '↑'; up.title = '上移';
    up.disabled = i === 0;
    up.addEventListener('click', ()=> sqMove(i, i - 1));
    const dn = document.createElement('button');
    dn.type = 'button'; dn.className = 'sq-arrow'; dn.textContent = '↓'; dn.title = '下移';
    dn.disabled = i === sqDraft.length - 1;
    dn.addEventListener('click', ()=> sqMove(i, i + 1));
    const del = document.createElement('button');
    del.type = 'button'; del.className = 'sq-del'; del.textContent = '✕'; del.title = '删除';
    del.addEventListener('click', ()=>{
      sqDraft.splice(i, 1);
      sqRender();
    });
    ord.appendChild(up); ord.appendChild(dn); ord.appendChild(del);

    row.__item = it;
    row.addEventListener('pointerdown', (e)=> startSqDrag(e, row));

    row.appendChild(grip);
    row.appendChild(name); row.appendChild(cmd); row.appendChild(ord);
    box.appendChild(row);
  });
  syncSqSaveState();
}
function openSqModal(){
  sqDraft = serialQuickList();
  sqBase = sqSnapshot();
  sqRender();
  updateSerialQuickTip();
  popShow(el.sqModal);
  setTimeout(()=>{ const f = el.sqList && el.sqList.querySelector('.sq-name'); if (f) f.focus(); }, 60);
}
function closeSqModal(){ popHide(el.sqModal); }
if (el.btnSerialQuick){
  el.btnSerialQuick.addEventListener('click', (e)=> e.preventDefault());
  let sqTimer = 0;
  let sqLong = false;
  el.btnSerialQuick.addEventListener('pointerdown', (e)=>{
    if (e.button !== 0) return;
    sqLong = false;
    if (sqTimer) clearTimeout(sqTimer);
    sqTimer = setTimeout(()=>{ sqTimer = 0; sqLong = true; openSqModal(); }, 550);
  });
  ['pointerup','pointerleave','pointercancel'].forEach(ev=>{
    el.btnSerialQuick.addEventListener(ev, ()=>{
      if (sqTimer){ clearTimeout(sqTimer); sqTimer = 0; }
      if (ev === 'pointerup' && !sqLong){ sqLong = true; runSerialQuick(); }
    });
  });
  el.btnSerialQuick.addEventListener('contextmenu', (e)=> e.preventDefault());
  el.btnSerialQuick.addEventListener('keydown', (e)=>{
    if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); runSerialQuick(); }
  });
  updateSerialQuickTip();
}
if (el.sqList){
  $('sqAdd').addEventListener('click', ()=>{
    sqDraft.push({ name: '', data: '' });
    sqRender();
    const rows = el.sqList.querySelectorAll('.sq-row');
    const last = rows[rows.length - 1];
    if (last){ const f = last.querySelector('.sq-name'); if (f) f.focus(); }
  });
  $('sqSave').addEventListener('click', ()=>{
    const rows = sqDraft
      .map(it => ({ name: String(it.name || '').replace(/^[ \t]+|[ \t]+$/g, ''),
                    data: String(it.data || '').replace(/^[ \t]+|[ \t]+$/g, '') }))
      .filter(it => it.data);
     
    const list = rows.map((it, i) => ({ name: it.name || ('快捷' + (i + 1)), data: it.data }));
    serialQuickStore(list);
    updateSerialQuickTip();
    closeSqModal();
    toast('预设命令已保存');
  });
  $('sqX').addEventListener('click', closeSqModal);
  el.sqModal.addEventListener('mousedown', (e)=>{ if (e.target === el.sqModal) closeSqModal(); });
  el.sqModal.querySelectorAll('.mini-btn').forEach(b=>{
    b.addEventListener('pointerdown', ()=>{
      b.classList.remove('sq-tap');
      void b.offsetWidth;
      b.classList.add('sq-tap');
    });
    b.addEventListener('animationend', ()=> b.classList.remove('sq-tap'));
  });
  window.addEventListener('keydown', (e)=>{
    if (!popIsOpen(el.sqModal)) return;
    if (e.key === 'Escape'){ e.preventDefault(); e.stopImmediatePropagation(); closeSqModal(); }
  }, true);
}
if (el.btnSerialLeftCfg) el.btnSerialLeftCfg.addEventListener('click', ()=>{
  if (active && serialTargetForUi()) openSerialDialog(active);
});
el.btnSerialLeftRefresh.addEventListener('click', ()=>{
  const p = serialTargetForUi();
  if (p) refreshSerialLeft(p);
});
function serialCfgFromTopbar(port, s){
  const base = Object.assign({}, serialUiCfg(s) || {});
  base.port = String(port || base.port || '').toUpperCase();
  if (!s || s.pane) return base;
  const baud = parseInt(String(el.serialTopBaudInput && el.serialTopBaudInput.value || '').replace(/[^\d]/g, ''), 10);
  if (baud) base.baud = baud;
  const frame = serialFrameParse(el.serialTopFrameInput && el.serialTopFrameInput.value);
  if (frame){ base.dataBits = frame.dataBits; base.parity = frame.parity; base.stop = frame.stop; }
  const encRaw = el.serialTopEncodingInput ? String(el.serialTopEncodingInput.value || '').trim() : '';
  if (encRaw){ const enc = serialEncodingValue(encRaw); if (enc) base.encoding = enc; }
  const eolRaw = el.serialTopEolInput ? String(el.serialTopEolInput.value || '').trim() : '';
  if (eolRaw){ const eol = serialEolValue(eolRaw); if (eol) base.eol = eol; }
  return base;
}
function switchSerialPortInTab(s, cfg){
  if (!s || !cfg) return;
  const port = String(cfg.port || '').toUpperCase();
  s.serial = Object.assign({}, s.serial || {}, cfg, {port});
  s.serial.note = serialNoteValue(s.serial.note, port);
  s.serialBanner = null;
  s.serialClearOnLive = true;
  s.host = port;
  s.port = cfg.baud;
  s.profileId = '';
  s.label = '串口 ' + port;
  if (s.term){ try { s.term.reset(); s.term.clear(); } catch(e){} }
  s.serialLineStart = true;
  s.serialHlState = {list:[]};
  resetSerialPretty(s);
  updateSerialBar(s);
  renderTabs();
  markSerialLeftCurrent(port);
  serialRestart(s, '正在打开 ' + port);
}
el.serialLeftList.addEventListener('click', (e)=>{
  const item = e.target.closest && e.target.closest('.serial-port-row-item');
  if (!item) return;
  const s = serialTargetForUi();
  if (!s) return;
  const port = String(item.dataset.port || '').toUpperCase();
  if (!port) return;
  if (String(s.host || '').toUpperCase() === port && s.mode === 'live'){
    activateSession(s);
    markSerialLeftCurrent(port);
    return;
  }
  const cfg = serialCfgFromTopbar(port, s);
  if (s.kind === 'serial' && !s.pane){
    switchSerialPortInTab(s, cfg);
  } else {
    openSerialTab(cfg, '');
  }
});
if (el.btnSerialInfoCfg) el.btnSerialInfoCfg.addEventListener('click', ()=>{
  if (active && serialTargetForUi()) openSerialDialog(active);
});
  if (el.btnSerialInfoConn) el.btnSerialInfoConn.addEventListener('click', toggleSerialConnection);
if (el.btnSerialCfg) el.btnSerialCfg.addEventListener('click', ()=>{
  if (active && serialTargetForUi()) openSerialDialog(active);
});
el.btnSerialConn.addEventListener('click', toggleSerialConnection);
['baud','frame','encoding','eol'].forEach(kind=>{
  const [combo, menu, input, pick] = serialTopParts(kind);
  if (!combo || !menu || !input || !pick) return;
  pick.addEventListener('click', (e)=>{
    e.stopPropagation();
    if (menu.hidden) openSerialTopMenu(kind); else closeSerialTopMenu(kind);
  });
  menu.addEventListener('click', (e)=>{
    e.stopPropagation();
    const row = e.target.closest && e.target.closest('.baud-row[data-kind="' + kind + '"]');
    if (!row) return;
    applySerialTopChoice(kind, row.dataset.val);
  });
  menu.addEventListener('keydown', (e)=>{
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const row = e.target.closest && e.target.closest('.baud-row[data-kind="' + kind + '"]');
    if (!row) return;
    e.preventDefault();
    applySerialTopChoice(kind, row.dataset.val);
  });
  input.addEventListener('click', (e)=>{
    e.stopPropagation();
    if (menu.hidden) openSerialTopMenu(kind); else closeSerialTopMenu(kind);
  });
  input.addEventListener('change', ()=> commitSerialTopInput(kind));
  input.addEventListener('keydown', (e)=>{
    if (e.key === 'Enter'){
      e.preventDefault();
      if (commitSerialTopInput(kind)) closeSerialTopMenu(kind);
    } else if (e.key === 'Escape'){
      const s = serialTargetForUi();
      const q = s ? serialUiCfg(s) : null;
      if (q){
        input.value = kind === 'baud' ? String(q.baud || 1500000)
          : kind === 'frame' ? serialFrameText(q)
          : kind === 'encoding' ? serialEncodingName(q)
          : serialEolName(q);
      }
      closeSerialTopMenu(kind);
      input.blur();
    }
  });
});
document.addEventListener('pointerdown', (e)=>{
  ['baud','frame','encoding','eol'].forEach(kind=>{
    const [combo, menu] = serialTopParts(kind);
    if (combo && menu && !menu.hidden && !combo.contains(e.target)) closeSerialTopMenu(kind);
  });
});
el.btnSerialHex.addEventListener('click', ()=> toggleSerialTopOption('hex'));
el.btnSerialTs.addEventListener('click', ()=> toggleSerialTopOption('timestamp'));
el.btnSerialEcho.addEventListener('click', ()=> toggleSerialTopOption('echo'));
el.btnSerialSave.addEventListener('click', ()=> saveActiveSerialConfig());
if (el.btnSerialNewSession) el.btnSerialNewSession.addEventListener('click', ()=>{
  openSessionModal(-1, true);
  setSessMode('serial');
  setTimeout(()=>{ if (el.asPort) el.asPort.focus(); }, 30);
});
el.btnSerialBack.addEventListener('click', ()=>{ if (active && active.kind === 'ssh') toggleSerialView(active, false); });
el.btnSerialHostPick.addEventListener('click', (e)=>{
  e.stopPropagation();
  if (el.serialHostMenu.hidden) openSerialHostMenu(); else closeSerialHostMenu();
});
el.serialHostMenu.addEventListener('click', (e)=>{
  e.stopPropagation();
  if (e.target.closest('[data-host-manage]')){
    closeSerialHostMenu();
    openManageSessions();
    return;
  }
  if (e.target.closest('[data-host-refresh]')){
    refreshHostMenu(el.serialHostMenu, renderSerialHostMenu);
    return;
  }
  if (handleAdbHostMenuClick(e, closeSerialHostMenu)) return;
  const edit = e.target.closest('.hist-edit');
  if (edit){
    e.stopPropagation();
    closeSerialHostMenu();
    if (edit.dataset.hostSerialEdit){
      const p = loadSerialProfiles().find(x=>x.id === edit.dataset.hostSerialEdit);
      if (p) editSerialProfile(p);
      return;
    }
    const i = +edit.dataset.hostEdit;
    if (Number.isFinite(i)) openSessionModal(i);
    return;
  }
  const row = e.target.closest('.hist-row');
  if (!row) return;
  closeSerialHostMenu();
  if (row.dataset.hostAutoPort){
    openSerialDiscovered(row.dataset.hostAutoPort);
    return;
  }
  if (row.dataset.hostSid){
    const p = loadSerialProfiles().find(x=>x.id === row.dataset.hostSid);
    if (p) openSerialProfile(p);
    return;
  }
  const i = +(row.dataset.hostI ?? -1);
  if (i < 0) return;
  const p = presetList[i];
  if (!p) return;
  const openSess = sessions.find(s=>s && s.kind === 'ssh' && !s.closed && s.presetIndex === i);
  if (openSess) activateSession(openSess);
  else connectSavedSession(p, i);
});
document.addEventListener('pointerdown', (e)=>{
  if (el.serialHostCombo && !el.serialHostCombo.contains(e.target)) closeSerialHostMenu();
});
el.btnSerialPaneSsh.addEventListener('click', ()=>{ if (active && active.kind === 'ssh') toggleSerialView(active, false); });
el.btnSerialPaneCfg.addEventListener('click', ()=>{ if (active && active.kind === 'ssh') openSerialDialog(active); });
el.btnSerialPaneConn.addEventListener('click', toggleSerialConnection);
el.serialPaneEol.addEventListener('change', ()=>{
  const p = serialTargetForUi();
  if (!p) return;
  p.serial = p.serial || {};
  p.serial.eol = el.serialPaneEol.value;
  serialSaveLast(p.serial);
  updateSerialBar(p);
});
el.btnSerialPaneHex.addEventListener('click', ()=> toggleSerialOption('hex'));
el.btnSerialPaneSend.addEventListener('click', ()=>{
  const p = serialTargetForUi();
  if (p) serialSendFromPane(p);
});
el.serialPaneInput.addEventListener('keydown', (e)=>{
  if (e.key === 'Enter' && !e.shiftKey){
    e.preventDefault();
    const p = serialTargetForUi();
    if (p) serialSendFromPane(p);
    return;
  }
  const p = serialTargetForUi();
  if (!p) return;
  if (e.key === 'ArrowUp'){
    if (!p.cmdHistory || !p.cmdHistory.length) return;
    e.preventDefault();
    p.histPos = Math.min(p.cmdHistory.length - 1, (p.histPos == null ? -1 : p.histPos) + 1);
    el.serialPaneInput.value = p.cmdHistory[p.histPos];
    el.serialPaneInput.setSelectionRange(el.serialPaneInput.value.length, el.serialPaneInput.value.length);
  } else if (e.key === 'ArrowDown'){
    e.preventDefault();
    if (!p.cmdHistory || p.histPos == null || p.histPos <= 0){
      p.histPos = -1;
      el.serialPaneInput.value = p.cmdDraft || '';
    } else {
      p.histPos--;
      el.serialPaneInput.value = p.cmdHistory[p.histPos];
    }
  }
});
if (el.serialPower) el.serialPower.addEventListener('change', ()=> toggleSerialConnection());
el.serialLogDir.addEventListener('change', ()=> serialApplyLogCfg({logDir:el.serialLogDir.value.trim()}));
el.serialLogDir.addEventListener('input', ()=>{ el.serialLogDir.title = el.serialLogDir.value; });
if (el.serialLogFile){
  el.serialLogFile.addEventListener('click', ()=>{
    const full = String(el.serialLogFile.dataset.path || '').trim();
    if (!full){ toast('还没有生成日志文件', 'err'); return; }
    copyText(full, '已复制日志路径');
  });
}


(()=>{
  const panel = document.querySelector('.panel-tree');
  const scroller = panel && panel.querySelector('.tree-scroll');
  const wrap = scroller && scroller.closest('.tree-wrap');
  const up = document.getElementById('treeScrollTop');
  const down = document.getElementById('treeScrollEnd');
  const thumb = document.getElementById('treeThumb');
  if (!panel || !scroller || !wrap) return;
  const PAD = 16, MAX_RATIO = 0.30, MIN_H = 26;
  let hover = false, timer = 0;
  const hasMore = ()=> scroller.scrollHeight > scroller.clientHeight + 1;
  const sync = ()=>{
    const more = hasMore();
    [up, down].forEach(b=>{ if (b) b.hidden = !more; });
    if (thumb) thumb.hidden = !more;
    if (!more){
      [up, down].forEach(b=>{ if (b) b.classList.remove('show'); });
      if (thumb) thumb.classList.remove('show');
      return;
    }
    if (!thumb) return;
    const trackH = Math.max(0, wrap.clientHeight - PAD * 2);
    const ratio = scroller.clientHeight / Math.max(1, scroller.scrollHeight);
    let h = Math.min(trackH, Math.max(MIN_H, trackH * Math.min(MAX_RATIO, ratio)));
    const maxTop = Math.max(0, trackH - h);
    const maxScroll = Math.max(0, scroller.scrollHeight - scroller.clientHeight);
    const top = PAD + (maxScroll ? scroller.scrollTop / maxScroll : 0) * maxTop;
    thumb.style.height = h + 'px';
    thumb.style.top = top + 'px';
  };
  const show = ()=>{
    clearTimeout(timer);
    scroller.classList.add('sb-visible');
    sync();
    const more = hasMore();
    [up, down].forEach(b=>{ if (b) b.classList.toggle('show', more); });
    if (thumb) thumb.classList.toggle('show', more);
  };
  const scheduleHide = ()=>{
    clearTimeout(timer);
    timer = setTimeout(()=>{
      if (hover) return;
      scroller.classList.remove('sb-visible');
      [up, down].forEach(b=>{ if (b) b.classList.remove('show'); });
      if (thumb) thumb.classList.remove('show');
    }, 2500);
  };
  if (up) up.addEventListener('click', ()=> scroller.scrollTo({top:0, behavior:'smooth'}));
  if (down) down.addEventListener('click', ()=> scroller.scrollTo({top:scroller.scrollHeight, behavior:'smooth'}));
  if (thumb){
    let drag = null;
    thumb.addEventListener('pointerdown', (e)=>{
      if (thumb.hidden) return;
      e.preventDefault();
      thumb.setPointerCapture(e.pointerId);
      thumb.classList.add('dragging');
      drag = {
        y:e.clientY,
        top:parseFloat(thumb.style.top) || PAD,
        maxTop:Math.max(1, (wrap.clientHeight - PAD * 2) - thumb.offsetHeight),
        maxScroll:Math.max(0, scroller.scrollHeight - scroller.clientHeight)
      };
    });
    thumb.addEventListener('pointermove', (e)=>{
      if (!drag) return;
      const top = Math.max(0, Math.min(drag.maxTop, drag.top + e.clientY - drag.y));
      scroller.scrollTop = (top / drag.maxTop) * drag.maxScroll;
    });
    const endDrag = ()=>{
      if (!drag) return;
      drag = null;
      thumb.classList.remove('dragging');
      scheduleHide();
    };
    thumb.addEventListener('pointerup', endDrag);
    thumb.addEventListener('pointercancel', endDrag);
  }
  panel.addEventListener('mouseenter', ()=>{ hover = true; show(); });
  panel.addEventListener('mouseleave', ()=>{ hover = false; scheduleHide(); });
  scroller.addEventListener('scroll', ()=>{ show(); if (!hover) scheduleHide(); }, { passive:true });
  const root = document.getElementById('treeRoot');
  if (root) new MutationObserver(()=>{ sync(); if (hover) show(); }).observe(root, {childList:true, subtree:true});
  window.addEventListener('resize', ()=>{ sync(); if (hover) show(); });
  sync();
})();
if (el.serialLogEnabled) el.serialLogEnabled.addEventListener('change', ()=> serialApplyLogCfg({logEnabled:!!el.serialLogEnabled.checked}));
if (el.serialLogRx) el.serialLogRx.addEventListener('change', ()=> serialApplyLogCfg({logRx:!!el.serialLogRx.checked}));
if (el.serialLogTx) el.serialLogTx.addEventListener('change', ()=> serialApplyLogCfg({logTx:!!el.serialLogTx.checked}));
if (el.serialLogHex) el.serialLogHex.addEventListener('change', ()=> serialApplyLogCfg({logHex:!!el.serialLogHex.checked}));
if (el.serialPaneTs) el.serialPaneTs.addEventListener('change', ()=>{
  const p = serialTargetForUi();
  if (!p) return;
  p.serial = p.serial || {};
  p.serial.timestamp = !!el.serialPaneTs.checked;
  serialSaveLast(p.serial);
  updateSerialPaneUI(p);
});
if (el.serialPaneEcho) el.serialPaneEcho.addEventListener('change', ()=>{
  const p = serialTargetForUi();
  if (!p) return;
  p.serial = p.serial || {};
  p.serial.echo = !!el.serialPaneEcho.checked;
  serialSaveLast(p.serial);
  updateSerialPaneUI(p);
});
if (el.btnSerialLogOpenDir) el.btnSerialLogOpenDir.addEventListener('click', serialOpenLogFolder);
el.btnSerialLogFolder.addEventListener('click', serialOpenLogFolder);
el.btnSerialLogPick.addEventListener('click', async ()=>{
  const dir = String((el.serialLogDir && el.serialLogDir.value.trim()) || '');
  try {
    const r = await fetch('/pickfolder?init=' + encodeURIComponent(dir), {cache:'no-store'});
    const j = await r.json();
    if (j && j.path){
      el.serialLogDir.value = j.path;
      el.serialLogDir.title = j.path;
      serialApplyLogCfg({logDir:j.path});
    }
  } catch(e){ toast('选择日志目录失败', 'err'); }
});
el.btnSerialLogClear.addEventListener('click', ()=>{
  const p = serialTargetForUi();
  if (!p) return;
  const live = p.ws && p.ws.readyState === 1;
  clearTermKeepPrompt();
  toast(live ? '已清空串口日志并清屏' : '串口未打开，已清屏；日志文件未改动', live ? 'ok' : 'err');
});
el.sessX.addEventListener('click', cancelSessionEditor);
document.querySelectorAll('.sess-mode-tabs .settings-tab').forEach(b=>{
  b.addEventListener('click', ()=> setSessMode(b.dataset.sessmode || 'ssh'));
});
el.asPort.addEventListener('click', ()=>{
  if (el.asPortMenu && !el.asPortMenu.hidden) closeAddSerialPortMenu();
  else openAddSerialPortMenu();
});
el.btnAsPortMenu.addEventListener('click', (e)=>{
  e.stopPropagation();
  if (el.asPortMenu && !el.asPortMenu.hidden) closeAddSerialPortMenu();
  else openAddSerialPortMenu();
});
el.btnAsBaudMenu.addEventListener('click', (e)=>{
  e.stopPropagation();
  if (el.asBaudMenu.hidden) openAsBaudMenu(); else closeAsBaudMenu();
});
el.asBaud.addEventListener('click', (e)=>{
  e.stopPropagation();
  if (el.asBaudMenu && !el.asBaudMenu.hidden) closeAsBaudMenu();
  else openAsBaudMenu();
});
el.asBaud.addEventListener('keydown', (e)=>{ if (e.key === 'Escape') closeAsBaudMenu(); });
el.asBaudMenu.addEventListener('click', (e)=>{
  const item = e.target.closest && e.target.closest('.hist-row[data-baud]');
  if (!item) return;
  el.asBaud.value = item.dataset.baud || '';
  closeAsBaudMenu();
});
el.asPortMenu.addEventListener('click', (e)=>{
  const item = e.target.closest && e.target.closest('.hist-row[data-port]');
  if (!item) return;
  el.asPort.value = item.dataset.port || '';
  closeAddSerialPortMenu();
});
el.asScan.addEventListener('click', scanAddSerialPorts);
document.addEventListener('pointerdown', (e)=>{
  if (el.asPortCombo && !el.asPortCombo.contains(e.target)) closeAddSerialPortMenu();
  if (el.asBaudCombo && !el.asBaudCombo.contains(e.target)) closeAsBaudMenu();
});
if (el.sessModal){
  el.sessModal.addEventListener('input', syncSessSaveState);
  el.sessModal.addEventListener('change', syncSessSaveState);
}
(function bindAdbSessFields(){
  const ipEl = document.getElementById('adbSessIp');
  const portEl = document.getElementById('adbSessPort');
  const scanEl = document.getElementById('adbSessScan');
  const menuEl = document.getElementById('adbSessIpMenu');
  const arrowEl = document.getElementById('btnAdbSessIpMenu');
  if (ipEl) ipEl.addEventListener('input', ()=>{
    closeAdbSessScanMenu();
    const raw = ipEl.value.trim();
    if (raw.includes(':')){
      const i = raw.lastIndexOf(':');
      const p = raw.slice(i + 1).trim();
      if (/^\d{1,5}$/.test(p)){
        ipEl.value = raw.slice(0, i).replace(/^:+|:+$/g, '');
        if (portEl && (!portEl.value.trim() || portEl.value.trim() === '5555')) portEl.value = p;
      }
    }
    syncSessSaveState();
  });
  if (ipEl) ipEl.addEventListener('click', ()=>{ closeAdbSessScanMenu(); });
  if (ipEl) ipEl.addEventListener('keydown', (e)=>{
    if (e.key === 'Enter'){ e.preventDefault(); if (portEl && !portEl.value.trim()) portEl.value = '5555'; el.sessSave.click(); }
  });
  if (portEl) portEl.addEventListener('blur', ()=>{
    if (!portEl.value.trim()) portEl.value = '5555';
  });
  if (portEl) portEl.addEventListener('keydown', (e)=>{
    if (e.key === 'Enter'){ e.preventDefault(); el.sessSave.click(); }
  });
  if (arrowEl) arrowEl.addEventListener('click', (e)=>{
    e.stopPropagation();
    if (!menuEl) return;
    if (menuEl.hidden) openAdbSessScanMenu(); else closeAdbSessScanMenu();
  });
  if (menuEl) menuEl.addEventListener('click', (e)=>{
    const item = e.target.closest('[data-adb-scan-i]');
    if (!item) return;
    const f = adbSessScanRows[+item.dataset.adbScanI];
    if (f) adbSessApplyAddr(f.addr);
  });
  document.addEventListener('pointerdown', (e)=>{
    const p = adbSessScanParts();
    if (p.menu && !p.menu.hidden && p.combo && !p.combo.contains(e.target)) closeAdbSessScanMenu();
  }, true);
  document.addEventListener('keydown', (e)=>{
    if (e.key !== 'Escape') return;
    const p = adbSessScanParts();
    if (p.menu && !p.menu.hidden){
      e.preventDefault();
      e.stopPropagation();
      closeAdbSessScanMenu();
    }
  }, true);
  window.addEventListener('resize', ()=>{
    const p = adbSessScanParts();
    if (p.menu && !p.menu.hidden && p.combo) fitComboMenuInCard(p.menu, p.combo, p.combo.closest('.modal-card'));
  });
  if (scanEl) scanEl.addEventListener('click', async ()=>{
    if (scanEl.disabled) return;
    const seq = ++adbSessScanSeq;
    scanEl.disabled = true;
    const oldTxt = scanEl.textContent;
    scanEl.textContent = '扫描中…';
    try {
      const scanPorts = [];
      const typedPort = portEl ? portEl.value.trim() : '';
      if (/^\d{1,5}$/.test(typedPort) && +typedPort >= 1 && +typedPort <= 65535) scanPorts.push(+typedPort);
      const known = (typeof window.__adbKnownPorts === 'function') ? window.__adbKnownPorts(scanPorts) : scanPorts;
      const r = await fetch('/adb/api', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'find', ports: known })
      }).then((x)=>x.json()).catch(()=>null);
      if (seq !== adbSessScanSeq) return;
      if (sessMode !== 'adb' || !el.sessModal || el.sessModal.hidden) return;
      if (!r || !r.ok){ toast((r && (r.error || r.msg)) || '扫描失败', 'err'); return; }
      const rows = Array.isArray(r.found) ? r.found.filter((x)=>x && x.addr) : [];
      adbSessScanRows = rows;
      if (!rows.length){
        closeAdbSessScanMenu();
        toast('扫描完成，发现 0 台设备', 'err');
        return;
      }
      const pick = rows.find((x)=>x.connected) || rows[0];
      adbSessApplyAddr(pick.addr);
      openAdbSessScanMenu();
      toast('扫描完成，发现 ' + rows.length + ' 台设备', 'ok');
    } catch(e){
      if (seq === adbSessScanSeq) toast('扫描失败', 'err');
    } finally {
      scanEl.disabled = false;
      scanEl.textContent = oldTxt || '扫描';
    }
  });
})();
el.sessSave.addEventListener('click', ()=>{
  if (sessMode === 'adb'){
    const ipEl = document.getElementById('adbSessIp');
    const portEl = document.getElementById('adbSessPort');
    const noteEl = document.getElementById('adbSessNote');
    const q = readAdbSessAddr();
    if (!q.ip){ toast('请输入 IP 地址，例如 192.168.2.72', 'err'); if (ipEl) ipEl.focus(); return; }
    if (!/^[A-Za-z0-9._-]+$/.test(q.ip)){ toast('IP 地址格式不正确', 'err'); if (ipEl) ipEl.focus(); return; }
    if (!/^\d{1,5}$/.test(q.port) || +q.port < 1 || +q.port > 65535){ toast('端口应为 1–65535', 'err'); if (portEl) portEl.focus(); return; }
    if (typeof window.__adbAddHost !== 'function'){ toast('ADB 模块未就绪', 'err'); return; }
    const res = window.__adbAddHost(q.addr, noteEl ? noteEl.value.trim() : '', true);
    if (!res || !res.ok){ toast((res && res.error) || '地址格式不正确', 'err'); if (ipEl) ipEl.focus(); return; }
    if (ipEl) ipEl.value = '';
    if (portEl) portEl.value = '5555';
    if (noteEl) noteEl.value = '';
    closeSessionModal();
    toast('ADB 会话已添加，正在连接…', 'ok');
    return;
  }
  if (sessMode === 'serial'){
    const q = readAddSerialForm();
    if (!q) return;
    const editingId = sessSerialEditId;
    const autoConnect = sessAutoConnect && !editingId;
    const saved = addSerialProfile(q, editingId);
    serialSaveLast(q);
    fillAddSerialForm(q);
    closeSessionModal();
    renderSessionHome();
    renderPresetMenu();
    if (autoConnect && saved){
      openSerialProfile(saved);
      toast('串口已添加，正在连接…', 'ok');
    } else {
      toast(editingId ? '串口配置已更新' : '串口已添加', 'ok');
    }
    return;
  }
  const host = el.sessHost.value.trim();
  const port = parseInt(el.sessPort.value, 10);
  const user = el.sessUser.value.trim();
  const note = el.sessNote.value.trim();
  const auth = el.sessAuth.value;
  const pass = auth === 'password' ? el.sessPass.value : '';
  const key = auth === 'key' ? el.sessKey.value.trim() : '';
  if (!host){ toast('请填写主机地址', 'err'); el.sessHost.focus(); return; }
  if (!(port >= 1 && port <= 65535)){ toast('端口应为 1–65535', 'err'); el.sessPort.focus(); return; }
  if (auth === 'key' && !key){ toast('请选择私钥文件', 'err'); el.sessKeyBrowse.focus(); return; }
  const editing = sessEditIndex;
  const original = editing >= 0 ? presetList[editing] : null;
  const p = normalizePreset({host, port, user, note, auth, pass, key, proxy:!!el.sessProxy.checked,
    remember:!!el.sessRemember.checked});
  if (!p){ toast('保存失败：会话信息不完整', 'err'); return; }
  if (original){
    p.addedAt = original.addedAt || Date.now();
    p.lastOpenedAt = +original.lastOpenedAt || 0;
  } else {
    p.addedAt = Date.now();
  }
   
  const retarget = original ? retargetSessionTabs(original, p) : null;
  const failed = (sessEditSession && sessions.includes(sessEditSession) &&
    sessionNeedsEdit(sessEditSession)) ? sessEditSession : null;
  const autoConnect = sessAutoConnect && editing < 0;
  if (autoConnect && p.proxy && !proxyReady(readProxyCfg())){
    toast('请先在「设置 → 代理」中填写代理服务器', 'err');
    return;
  }
  upsertSession(p, editing);
  closeSessionModal();
  const liveHint = (retarget && retarget.live) ? '；正在连接的会话重连后生效' : '';
  toast(autoConnect ? '会话已保存，正在连接…' :
    (failed ? '会话已更新，正在重连…' : (editing >= 0 ? ('会话已更新' + liveHint) : '会话已添加')), 'ok');
  if (autoConnect){
    pendingSessionNote = (p.note || '').trim();
    pendingPresetIndex = 0;
    fillPreset(p);
    doConnect();
  } else if (failed && editing >= 0){
     
    const saved = presetList[0] || p;
    connectSavedSession(saved, 0, failed);
  } else if (editing >= 0){
     
    const back = sessionToReturn();
    if (back){
      activateSession(back);
      el.termBoot.classList.add('hide');
    }
  }
});
 
if (el.sessTemp) el.sessTemp.addEventListener('click', ()=>{
  if (sessMode === 'adb'){
    const ipEl = document.getElementById('adbSessIp');
    const portEl = document.getElementById('adbSessPort');
    const q = readAdbSessAddr();
    if (!q.ip){ toast('请输入 IP 地址', 'err'); if (ipEl) ipEl.focus(); return; }
    if (!/^[A-Za-z0-9._-]+$/.test(q.ip)){ toast('IP 地址格式不正确', 'err'); if (ipEl) ipEl.focus(); return; }
    if (!/^\d{1,5}$/.test(q.port) || +q.port < 1 || +q.port > 65535){ toast('端口应为 1–65535', 'err'); if (portEl) portEl.focus(); return; }
    closeSessionModal();
    if (typeof window.__adbConnectHost === 'function') window.__adbConnectHost(q.addr, true);
    toast('游客访问：不保存该 ADB 设备', 'ok');
    return;
  }
  if (sessMode === 'serial'){
    const q = readAddSerialForm();
    if (!q) return;
    closeSessionModal();
    openSerialTab(Object.assign({}, q), '', true);
    toast('游客访问：不保存该串口配置', 'ok');
    return;
  }
  const host = el.sessHost.value.trim();
  const port = parseInt(el.sessPort.value, 10);
  const user = el.sessUser.value.trim();
  const note = el.sessNote.value.trim();
  const auth = el.sessAuth.value;
  const pass = auth === 'password' ? el.sessPass.value : '';
  const key = auth === 'key' ? el.sessKey.value.trim() : '';
  if (!host){ toast('请填写主机地址', 'err'); el.sessHost.focus(); return; }
  if (!(port >= 1 && port <= 65535)){ toast('端口应为 1–65535', 'err'); el.sessPort.focus(); return; }
  if (auth === 'key' && !key){ toast('请选择私钥文件', 'err'); el.sessKeyBrowse.focus(); return; }
  const p = normalizePreset({host, port, user, note, auth, pass, key, proxy:!!el.sessProxy.checked,
    remember:!!el.sessRemember.checked});
  if (!p){ toast('游客访问失败：会话信息不完整', 'err'); return; }
  if (p.proxy && !proxyReady(readProxyCfg())){
    toast('请先在「设置 → 代理」中填写代理服务器', 'err');
    return;
  }
  pendingSessionNote = (p.note || '').trim();
  pendingPresetIndex = -1;
  connectProxy = !!p.proxy;
  fillPreset(p);
  closeSessionModal();
  doConnect(null, {temp:true});
  toast('游客访问：关闭窗口后不保留该连接信息', 'ok');
});
 
function testConnStage(msg){
  const m = String(msg || '');
  if (/TCP|无法连接|超时|拒绝/.test(m) && !/握手|认证/.test(m)) return 0;
  if (/握手|协议|kex/i.test(m) && !/认证/.test(m)) return 1;
  return 2;
}
async function testSessionConnection(){
  const host = el.sessHost.value.trim();
  const port = parseInt(el.sessPort.value, 10);
  const user = el.sessUser.value.trim() || 'root';
  const auth = el.sessAuth.value;
  const pass = auth === 'password' ? el.sessPass.value : '';
  const key = auth === 'key' ? el.sessKey.value.trim() : '';
  if (!host){ toast('请填写主机地址', 'err'); el.sessHost.focus(); return; }
  if (!(port >= 1 && port <= 65535)){ toast('端口应为 1–65535', 'err'); el.sessPort.focus(); return; }
  if (auth === 'key' && !key){ toast('请选择私钥文件', 'err'); el.sessKeyBrowse.focus(); return; }
  const useProxy = !!el.sessProxy.checked;
  const px = useProxy ? readProxyCfg() : null;
  if (useProxy && !proxyReady(px)){
    toast('代理配置不完整，请先在「设置 → 代理」中填写服务器和端口', 'err');
    return;
  }
  const btn = el.sessTest;
  const label = btn.textContent;
  btn.disabled = true;
  btn.textContent = '测试中…';
  if (testConnAbort) { try { testConnAbort.abort(); } catch(e){} }
  testConnAbort = new AbortController();
  connTestMode = true;
  connOpen(host, port, user);
  el.connTitle.textContent = '测试连接';
  try {
    const qsObj = {host, port:String(port), user, pass, key};
    if (useProxy){
      Object.assign(qsObj, {
        proxytype: px.type, proxyhost: px.host, proxyport: String(px.port),
        proxyuser: px.user, proxypass: px.pass
      });
    }
    const qs = new URLSearchParams(qsObj);
    const r = await fetch('/testconn?' + qs.toString(), {cache:'no-store', signal:testConnAbort.signal});
    const j = await r.json();
    if (!connTestMode || !popIsOpen(el.connModal)) return;
    const ok = !!j.ok;
    const msg = j.msg || (ok ? '连接成功' : '连接失败');
    if (ok){
      connStep('TCP 已连通，正在进行 SSH 握手…');
      connStep('握手完成，正在验证身份…');
      connStep('身份验证通过');
      el.connTitle.textContent = '连接成功';
      el.connSpin.className = 'conn-spinner ok';
      el.connSpin.innerHTML = '<svg class="okmark" viewBox="0 0 12 12" width="12" height="12"><path d="M2 6.5l2.6 2.6L10 3.4" stroke="currentColor" stroke-width="1.8" fill="none"/></svg>';
      connStep(msg);
      el.connCopy.hidden = true;
      el.connDismiss.textContent = '关闭';
    } else {
      const stage = testConnStage(msg);
      if (stage >= 1) connStep('TCP 已连通，正在进行 SSH 握手…');
      if (stage >= 2) connStep('握手完成，正在验证身份…');
      connFail(msg);
      el.connTitle.textContent = '测试失败';
    }
  } catch(e) {
    if (e && e.name === 'AbortError') return;
    if (!connTestMode || !popIsOpen(el.connModal)) return;
    connFail('测试连接失败：' + e.message);
    el.connTitle.textContent = '测试失败';
  } finally {
    testConnAbort = null;
    btn.disabled = false;
    btn.textContent = label;
  }
}
el.sessTest.addEventListener('click', testSessionConnection);
el.sessNote.addEventListener('keydown', e=>{ if (e.key === 'Enter') el.sessHost.focus(); });
el.sessHost.addEventListener('keydown', e=>{ if (e.key === 'Enter') el.sessPort.focus(); });
el.sessPort.addEventListener('keydown', e=>{ if (e.key === 'Enter') el.sessUser.focus(); });
el.sessUser.addEventListener('keydown', e=>{ if (e.key === 'Enter') el.sessSave.click(); });

function connectSavedSession(p, index, target){
  pendingSessionNote = (p && p.note) || '';
  pendingPresetIndex = index;
  fillPreset(p);
  if (p.proxy && !proxyReady(readProxyCfg())){
    toast('这个会话已开启代理，但「设置 → 代理」还没有配置完成', 'err');
    return;
  }
  const current = (index >= 0 && presetList[index]) ? presetList[index] : presetList.find(x=>
    x.host === p.host && (x.user || 'root') === (p.user || 'root') && (+x.port || 22) === (+p.port || 22));
  if (current){
    current.lastOpenedAt = Date.now();
    try { writePresetsStorage(presetList); } catch(e){}
  }
  doConnect(target);
}
el.sessionList.addEventListener('click', (e)=>{
  const btn = e.target.closest('[data-act]');
  if (!btn) return;
  const p = presetList[+btn.dataset.i];
  if (!p) return;
  const act = btn.dataset.act;
  if (act === 'connect') connectSavedSession(p, +btn.dataset.i);
  else if (act === 'edit') openSessionModal(+btn.dataset.i);
  else if (act === 'del'){
    showConfirm({
      title:'删除会话',
      text:`确定删除「${p.note || presetFullAddress(p)}」？`,
      sub:'只会移除本机保存的会话记录，不会影响服务器上的任何数据。',
      okText:'删除会话',
      onOk:()=>{
        const list = presetList.slice();
        list.splice(+btn.dataset.i, 1);
        persistPresets(list);
        toast('会话已删除', 'ok');
      }
    });
  }
});

el.sessionList.addEventListener('click', (e)=>{
  const autoBtn = e.target.closest('[data-auto-sact]');
  if (autoBtn){
    if (autoBtn.dataset.autoSact === 'connect') openSerialDiscovered(autoBtn.dataset.autoPort || '');
    return;
  }
  const btn = e.target.closest('[data-sact]');
  if (!btn) return;
  const p = loadSerialProfiles().find(x=>x.id === btn.dataset.sid);
  if (!p) return;
  const act = btn.dataset.sact;
  if (act === 'connect') openSerialProfile(p);
  else if (act === 'edit') editSerialProfile(p);
  else if (act === 'del'){
    showConfirm({
      title:'删除串口配置',
      text:`确定删除「${p.note || String(p.port || '').toUpperCase()}」？`,
      sub:'只会移除本机保存的串口配置，不会影响串口设备。',
      okText:'删除配置',
      onOk:()=>{ deleteSerialProfile(p.id); toast('串口配置已删除', 'ok'); }
    });
  }
});

 
let manageSelected = new Set();
let manageMode = 'ssh';
let manageBackTo = false;
function manageItems(){
  if (manageMode === 'adb'){
    return (window.__adbManageItems ? window.__adbManageItems() : []).map(h=>({ key:'adb:' + h.addr, kind:'adb', addrid:h.addr, p:h, name:(h.note || '').trim() || h.addr, addr:h.addr }));
  }
  if (manageMode === 'serial'){
    return loadSerialProfiles().map(p=>({
      key:'serial:' + p.id, kind:'serial', id:p.id, p,
      name:(p.note || '').trim() || String(p.port || '').toUpperCase(),
      addr:serialCardAddress(p)
    }));
  }
  return presetList.map((p, i)=>({
    key:'ssh:' + i, kind:'ssh', i, p,
    name:(p.note || '').trim() || (p.host || ''),
    addr:presetFullAddress(p)
  }));
}
function syncManageTabs(){
  document.querySelectorAll('#manageModal [data-manage-mode]').forEach(b=>{
    b.classList.toggle('active', b.dataset.manageMode === manageMode);
  });
  if (el.manageSshCount) el.manageSshCount.textContent = String(presetList.length);
  if (el.manageSerialCount) el.manageSerialCount.textContent = String(loadSerialProfiles().length);
  const adbCountEl = document.getElementById('manageAdbCount');
  if (adbCountEl) adbCountEl.textContent = String(window.__adbHostsCount ? window.__adbHostsCount() : 0);
  loadScripts();
  if (el.manageScriptCount) el.manageScriptCount.textContent = String(scriptList.length);
}
function renderManageList(){
  if (!el.manageList) return;
  const scriptMode = manageMode === 'script';
  if (el.manageList) el.manageList.hidden = scriptMode;
  if (el.manageScriptList) el.manageScriptList.hidden = !scriptMode;
  if (el.manageScriptAdd) el.manageScriptAdd.hidden = !scriptMode;
  const allWrap = el.manageAll ? el.manageAll.closest('.manage-all') : null;
  if (allWrap) allWrap.hidden = scriptMode;
  if (el.manageCount) el.manageCount.hidden = scriptMode;
  if (el.manageDelete) el.manageDelete.hidden = scriptMode;
  if (scriptMode){ renderManageScripts(); syncManageTabs(); return; }
  const items = manageItems();
  const total = items.length;
  if (total){
    el.manageList.innerHTML = items.map(it=>{
      const checked = manageSelected.has(it.key);
      return `<div class="manage-row${checked ? ' selected' : ''}" data-key="${esc(it.key)}" title="单击编辑「${esc(it.name)}」">
        <span class="manage-pick"><input type="checkbox" class="manage-check" data-manage-key="${esc(it.key)}" ${checked ? 'checked' : ''} /></span>
        <span class="hist-main">
          <span class="hist-name">${esc(it.name)}</span>
          <span class="hist-addr">${esc(it.addr)}</span>
        </span>
        <span class="manage-actions"><button class="manage-act del" data-mact="del" data-mkey="${esc(it.key)}" type="button">删除</button></span>
      </div>`;
    }).join('');
  } else {
    el.manageList.innerHTML = '<div class="manage-empty">' +
      (manageMode === 'serial' ? '还没有保存的串口会话' : (manageMode === 'adb' ? '还没有保存的 ADB 地址' : '还没有保存的 SSH 会话')) + '</div>';
  }
  const n = manageSelected.size;
  const selectedInView = items.filter(it=>manageSelected.has(it.key)).length;
  if (el.manageAll){
    el.manageAll.disabled = !total;
    el.manageAll.checked = total > 0 && selectedInView === total;
    el.manageAll.indeterminate = selectedInView > 0 && selectedInView < total;
  }
  if (el.manageCount) el.manageCount.textContent = `已选 ${n} 项`;
  if (el.manageDelete) el.manageDelete.disabled = n === 0;
  syncManageTabs();
}
function openManageSessions(mode){
  manageSelected = new Set();
  if (mode === 'script') manageMode = 'script';
  else if (mode === 'adb') manageMode = 'adb';
  else if (active && (active.kind === 'serial' || active.serialView)) manageMode = 'serial';
  else manageMode = presetList.length ? 'ssh' : 'serial';
  renderManageList();
  popShow(el.manageModal);
}
function closeManageSessions(){
  popHide(el.manageModal);
  manageSelected.clear();
  manageBackTo = false;
}
el.btnManageSessions.addEventListener('click', openManageSessions);
if (el.manageCancel) el.manageCancel.addEventListener('click', closeManageSessions);
el.manageX.addEventListener('click', closeManageSessions);
el.manageModal.addEventListener('click', (e)=>{ if (e.target === el.manageModal) closeManageSessions(); });
document.querySelectorAll('#manageModal [data-manage-mode]').forEach(btn=>{
  btn.addEventListener('click', ()=>{
    const m = btn.dataset.manageMode;
    manageMode = (m === 'serial' || m === 'script' || m === 'adb') ? m : 'ssh';
    renderManageList();
  });
});
el.manageAll.addEventListener('change', ()=>{
  const items = manageItems();
  if (el.manageAll.checked) items.forEach(it=>manageSelected.add(it.key));
  else items.forEach(it=>manageSelected.delete(it.key));
  renderManageList();
});
el.manageList.addEventListener('click', (e)=>{
  const act = e.target.closest('[data-mact]');
  if (act){
    e.preventDefault();
    e.stopPropagation();
    const key = act.dataset.mkey || '';
    const item = manageItems().find(x=>x.key === key);
    if (!item) return;
    if (act.dataset.mact === 'edit'){
      closeManageSessions();
      if (item.kind === 'adb'){ if (window.__adbEditHost) window.__adbEditHost(item.addrid); }
      else if (item.kind === 'serial') editSerialProfile(item.p);
      else openSessionModal(item.i);
    } else if (act.dataset.mact === 'connect'){
      closeManageSessions();
      if (item.kind === 'adb'){ if (window.__adbConnectHost) window.__adbConnectHost(item.addrid, true); }
      else if (item.kind === 'serial') openSerialProfile(item.p);
      else connectSavedSession(item.p, item.i);
    } else if (act.dataset.mact === 'del'){
      if (item.kind === 'adb'){
        if (window.__adbDeleteHosts) window.__adbDeleteHosts([item.addrid]);
        manageSelected.delete(key);
        renderManageList();
        toast('ADB 地址已删除', 'ok');
        return;
      }
      const isSerial = item.kind === 'serial';
      showConfirm({
        title: isSerial ? '删除串口' : '删除会话',
        text:`确定删除「${item.name}」？`,
        sub: isSerial ? '只会移除本机保存的串口配置，不会影响设备。' : '只会移除本机保存的会话记录，不会影响服务器上的任何数据。',
        okText: isSerial ? '删除串口' : '删除会话',
        danger:true,
        hideX:true,
        onOk:()=>{
          if (isSerial){
            saveSerialProfiles(loadSerialProfiles().filter(x=>x.id !== item.id));
            renderPresetMenu();
            renderSessionHome();
            manageSelected.delete(key);
          } else {
            const list = presetList.slice();
            list.splice(item.i, 1);
            persistPresets(list);
            manageSelected.clear();
          }
          renderManageList();
          toast(isSerial ? '串口配置已删除' : '会话已删除', 'ok');
        }
      });
    }
    return;
  }
  if (e.target.closest('input')) return;
  const row = e.target.closest('.manage-row');
  if (!row) return;
  const key = row.dataset.key;
  const main = row.querySelector('.hist-main');
   
  if (main && e.clientX < main.getBoundingClientRect().left){
    if (manageSelected.has(key)) manageSelected.delete(key); else manageSelected.add(key);
    renderManageList();
    return;
  }
  const item = manageItems().find(x=>x.key === key);
  if (!item) return;
   
  if (item.kind === 'adb'){ popHide(el.manageModal); if (window.__adbEditHost) window.__adbEditHost(item.addrid); return; }
  manageBackTo = true;
  popHide(el.manageModal);
  if (item.kind === 'serial') editSerialProfile(item.p);
  else openSessionModal(item.i);
});
el.manageList.addEventListener('change', (e)=>{
  const cb = e.target.closest('[data-manage-key]');
  if (!cb) return;
  const key = cb.dataset.manageKey;
  if (cb.checked) manageSelected.add(key); else manageSelected.delete(key);
  renderManageList();
});
el.manageDelete.addEventListener('click', ()=>{
  const n = manageSelected.size;
  if (!n) return;
  const sshIndices = [];
  const serialIds = [];
  const adbAddrs = [];
  manageSelected.forEach(key=>{
    if (key.startsWith('ssh:')) sshIndices.push(+key.slice(4));
    else if (key.startsWith('serial:')) serialIds.push(key.slice(7));
    else if (key.startsWith('adb:')) adbAddrs.push(key.slice(4));
  });
  showConfirm({
    title:'删除会话',
    text:`确定删除选中的 ${n} 个？`,
    sub:'SSH 会话和串口配置都只会移除本机保存记录，不会影响远端数据。',
    okText:'删除所选',
    onOk:()=>{
      if (sshIndices.length){
        const idx = new Set(sshIndices);
        persistPresets(presetList.filter((_, i)=>!idx.has(i)));
      }
      if (serialIds.length){
        saveSerialProfiles(loadSerialProfiles().filter(p=>!serialIds.includes(p.id)));
        renderPresetMenu();
        renderSessionHome();
      }
      if (adbAddrs.length && window.__adbDeleteHosts) window.__adbDeleteHosts(adbAddrs);
      closeManageSessions();
      toast(`已删除 ${n} 个会话`, 'ok');
    }
  });
});

 
if (el.btnPresetScripts) el.btnPresetScripts.addEventListener('click', ()=>openManageSessions('script'));
if (el.manageScriptAdd) el.manageScriptAdd.addEventListener('click', ()=>{
  scriptBackToManage = true;
  popHide(el.manageModal);
  openScriptEditor('');
});
if (el.manageScriptList) el.manageScriptList.addEventListener('click', (e)=>{
  if (scriptDragMoved){ scriptDragMoved = false; return; }
  const btn = e.target.closest('[data-sact]');
  if (!btn){
    const row = e.target.closest('#manageScriptList .script-row');
    if (!row) return;
    scriptBackToManage = true;
    popHide(el.manageModal);
    openScriptEditor(row.dataset.sid || '');
    return;
  }
  e.preventDefault();
  e.stopPropagation();
  const id = btn.dataset.sid || '';
  const act = btn.dataset.sact;
  if (act === 'edit'){
    scriptBackToManage = true;
    popHide(el.manageModal);
    openScriptEditor(id);
    return;
  }
  if (act === 'run'){ closeManageSessions(); runScriptNow(id); return; }
  if (act !== 'del') return;
  const sc = scriptById(id);
  if (!sc) return;
  showConfirm({
    title:'删除脚本',
    text:`确定删除「${scriptDisplayName(sc)}」？`,
    sub:'只移除本机保存的预设，不影响远端服务器。',
    okText:'删除脚本',
    danger:true,
    hideX:true,
    onOk:()=>{
      loadScripts();
      saveScripts(scriptList.filter(x=>x.id !== id));
      renderManageScripts();
      toast('脚本已删除', 'ok');
    }
  });
});
if (el.scriptName) el.scriptName.addEventListener('input', syncScriptSaveState);
if (el.scriptBody) el.scriptBody.addEventListener('input', syncScriptSaveState);
if (el.scriptOk) el.scriptOk.addEventListener('click', saveScriptEditor);
if (el.scriptCancel) el.scriptCancel.addEventListener('click', closeScriptEditor);
if (el.scriptModalX) el.scriptModalX.addEventListener('click', closeScriptEditor);
if (el.scriptModal) el.scriptModal.addEventListener('click', (e)=>{ if (e.target === el.scriptModal) closeScriptEditor(); });
if (el.scriptBody) el.scriptBody.addEventListener('keydown', (e)=>{
  if (e.key === 'Escape') el.scriptBody.blur();
});

document.addEventListener('click', (e)=>{
  if (!e.target.closest('.f-host')) hidePresetMenu();
  if (!e.target.closest('.hist-area')){
    if (el.sessionHistoryMenu) popHide(el.sessionHistoryMenu);
    if (el.btnSessionHistory) el.btnSessionHistory.classList.remove('open');
  }
});
document.addEventListener('keydown', (e)=>{
  if (e.key === 'Escape'){
    if (el.scriptModal && popIsOpen(el.scriptModal)){ closeScriptEditor(); return; }    hidePresetMenu(); hideTermPops();
    if (popIsOpen(el.sessModal)) cancelSessionEditor(); else closeSessionModal();
    if (el.manageModal && popIsOpen(el.manageModal)) closeManageSessions();
    if (popIsOpen(el.confirmModal)) closeConfirm();
    if (popIsOpen(closeAppModal)) hideCloseApp();
  }
});

 
const HIST_SHOW_KEY = 'sshlink.showHistory';
function applyHistVisible(on){
  if (el.histArea) el.histArea.hidden = !on;
  if (el.histItems) el.histItems.hidden = false;
  if (el.chkHist) el.chkHist.checked = on;
  try { localStorage.setItem(HIST_SHOW_KEY, on ? '1' : '0'); } catch(e){}
}
if (el.chkHist){
  el.chkHist.checked = (localStorage.getItem(HIST_SHOW_KEY) !== '0');
  applyHistVisible(el.chkHist.checked);
}
window.addEventListener('resize', scheduleHistFit);
if (window.ResizeObserver && el.histItems){
  new ResizeObserver(scheduleHistFit).observe(el.histItems);
}



const DEFAULT_CMDS = [
  { cmd:'top', note:'查看实时进程与负载' },
  { cmd:'df -h', note:'查看磁盘空间使用率' },
  { cmd:'free -m', note:'查看内存使用量' },
  { cmd:'ls -la', note:'查看当前目录详情' },
  { cmd:'uptime', note:'查看运行时间与负载' },
  { cmd:'systemctl status nginx', note:'查看 Nginx 服务状态' },
  { cmd:'ps aux --sort=-%cpu | head', note:'查看 CPU 占用最高进程' },
  { cmd:'du -sh /* 2>/dev/null | sort -h', note:'查看各目录占用并排序' },
  { cmd:'netstat -tunlp', note:'查看监听端口与进程' },
  { cmd:'journalctl -xe -n 30', note:'查看最近系统日志' },
  { cmd:'dmesg -T | tail -n 50', note:'查看最近 50 条内核日志' }
];
const CMDS_MIGRATION_KEY = 'sshlink.cmds.migrated';
const CMDS_MIGRATION_VALUE = '2';
function normalizeCmdEntry(entry){
  if (typeof entry === 'string'){
    const cmd = entry.trim();
    return cmd ? { cmd, note:'' } : null;
  }
  if (entry && typeof entry === 'object'){
    const cmd = String(entry.cmd ?? entry.command ?? entry.v ?? '').trim();
    if (!cmd) return null;
    return { cmd, note:String(entry.note ?? entry.remark ?? '').trim() };
  }
  return null;
}
function loadCmdsRaw(){
  const defaultNotes = new Map(DEFAULT_CMDS.map(item=>[item.cmd, item.note]));
  const migrated = localStorage.getItem(CMDS_MIGRATION_KEY) === CMDS_MIGRATION_VALUE;
  try {
    const l = JSON.parse(localStorage.getItem('sshlink.cmds') || 'null');
    if (Array.isArray(l)){
      let list = l.map(normalizeCmdEntry).filter(Boolean).map(item=>({
        cmd: item.cmd,
        note: (!migrated && !item.note) ? (defaultNotes.get(item.cmd) || '') : item.note
      }));
      if (list.length){
        if (!migrated){
          const dmesg = DEFAULT_CMDS.find(item=>item.cmd.indexOf('dmesg') === 0);
          if (dmesg && !list.some(item=>item.cmd === dmesg.cmd)) list.push({ ...dmesg });
          persistCmds(list);
        }
        return list;
      }
    }
  } catch(e){}
  return DEFAULT_CMDS.map(item=>({ ...item }));
}
let quickManage = false;
let inlineMode = '';
let inlineIndex = -1;
function persistCmds(list){
  localStorage.setItem('sshlink.cmds', JSON.stringify(list));
  localStorage.setItem(CMDS_MIGRATION_KEY, CMDS_MIGRATION_VALUE);
}
const QC_EDIT_SVG = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';
const QC_DEL_SVG = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>';
function createCmdRow(item, idx){
  const note = item.note || '';
  const chip = document.createElement('div');
  chip.className = 'qc-chip' + (quickManage ? ' managing' : '');
  chip.innerHTML = `<span class="qc-idx">${String(idx+1).padStart(2,'0')}</span>` +
    `<span class="qc-note${note ? '' : ' empty'}">${note ? esc(note) : '—'}</span>` +
    `<span class="qc-cmd">${esc(item.cmd)}</span>` +
    `<span class="qc-actions"><button class="qc-icon qc-edit" type="button" title="编辑备注与命令">${QC_EDIT_SVG}</button>` +
    `<button class="qc-icon qc-del" type="button" title="删除">${QC_DEL_SVG}</button></span>`;
  setOlTip(chip, note ? `${item.cmd}\n${note}` : item.cmd);
  chip.addEventListener('click', (e)=>{
    if (e.target.closest('.qc-edit')){
      e.stopPropagation();
      startInlineEdit(idx);
      return;
    }
    if (e.target.closest('.qc-del')){
      e.stopPropagation();
      deleteCmd(idx);
      return;
    }
    if (inlineMode || quickManage) return;
    runCommand(item.cmd, chip);
    hideTermPops();
    if (el.cmdInput) el.cmdInput.value = '';
  });
  return chip;
}
function createCmdEditor(item, idx, isAdd){
  const chip = document.createElement('div');
  chip.className = 'qc-chip editing' + (isAdd ? ' adding' : '') + (quickManage ? ' managing' : '');
  chip.innerHTML = `<span class="qc-idx">${isAdd ? '新' : String(idx+1).padStart(2,'0')}</span>` +
    `<input class="qc-in qc-in-note" spellcheck="false" autocomplete="off" placeholder="备注（可选）" value="${esc(item.note || '')}" />` +
    `<input class="qc-in qc-in-cmd" spellcheck="false" autocomplete="off" placeholder="命令，例如：uptime" value="${esc(item.cmd || '')}" />` +
    `<span class="qc-actions"><button class="qc-icon qc-ok" type="button" title="保存">✓</button>` +
    `<button class="qc-icon qc-cancel" type="button" title="取消">✕</button></span>`;
  const save = ()=>saveInlineCmd(idx, isAdd, chip);
  chip.querySelector('.qc-ok').addEventListener('click', (e)=>{ e.stopPropagation(); save(); });
  chip.querySelector('.qc-cancel').addEventListener('click', (e)=>{ e.stopPropagation(); cancelInline(); });
  chip.querySelectorAll('.qc-in').forEach(inp=>{
    inp.addEventListener('keydown', (e)=>{
      if (e.key === 'Enter'){
        e.preventDefault(); e.stopPropagation(); save();
      } else if (e.key === 'Escape'){
        e.preventDefault(); e.stopPropagation(); cancelInline();
      }
    });
  });
  return chip;
}
function loadCmds(opts){
  renderQuickScripts();
}
function focusInlineCmd(){
  const input = el.qcList.querySelector('.qc-chip.editing .qc-in-cmd');
  if (!input) return;
  input.focus();
  input.setSelectionRange(input.value.length, input.value.length);
}
function startInlineEdit(idx){
  inlineMode = 'edit';
  inlineIndex = idx;
  loadCmds({ keepScroll:true, focus:true });
}
function startInlineAdd(){
  inlineMode = 'add';
  inlineIndex = -1;
  loadCmds({ keepScroll:true, scrollTop:true, focus:true });
}
function cancelInline(){
  if (!inlineMode) return;
  inlineMode = '';
  inlineIndex = -1;
  loadCmds({ keepScroll:true });
}
function saveInlineCmd(idx, isAdd, row){
  const cmdInput = row.querySelector('.qc-in-cmd');
  const noteInput = row.querySelector('.qc-in-note');
  const cmd = cmdInput.value.trim();
  if (!cmd){ cmdInput.focus(); return; }
  const note = noteInput.value.trim();
  const list = loadCmdsRaw();
  if (isAdd) list.unshift({ cmd, note });
  else if (idx >= 0 && idx < list.length) list[idx] = { cmd, note };
  else return;
  persistCmds(list);
  inlineMode = '';
  inlineIndex = -1;
  loadCmds({ keepScroll:true });
}
function deleteCmd(idx){
  inlineMode = '';
  inlineIndex = -1;
  const list = loadCmdsRaw().filter((_, i)=>i !== idx);
  persistCmds(list);
  loadCmds({ keepScroll:true });
}
function setQuickManage(on){
  quickManage = !!on;
  inlineMode = '';
  inlineIndex = -1;
  if (el.btnManageCmds){
    el.btnManageCmds.textContent = quickManage ? '完成' : '管理';
    el.btnManageCmds.classList.toggle('on', quickManage);
    el.btnManageCmds.title = quickManage ? '退出管理' : '管理快捷命令';
  }
  loadCmds({ keepScroll:true });
}
function pushCmdHistory(s, cmd){
  if (!s || !cmd) return;
  const v = cmd.trim();
  if (!v) return;
  if (s.cmdHistory[0] !== v) s.cmdHistory.unshift(v);
  if (s.cmdHistory.length > 80) s.cmdHistory.length = 80;
  s.histPos = -1;
}
function runCommand(cmd, chip){
  const flash = ()=>{ if (!chip) return; chip.classList.add('run'); setTimeout(()=>chip.classList.remove('run'), 900); };
  const s = active;
  if (!s){ toast('请先新建会话', 'err'); return; }
  if (s.kind === 'serial'){
    if (s.mode !== 'live'){ toast('请先打开串口', 'err'); return; }
    const line = String(cmd || '').replace(/\r?\n/g, ' ').trim();
    if (!line) return;
    pushCmdHistory(s, line);
    serialSendText(s, line, {appendEol:true});
    flash();
    return;
  }
  if (s.kind === 'adb'){
    if (s.mode !== 'live'){ toast('请先连接 ADB Shell', 'err'); return; }
    const line = String(cmd || '').replace(/\r?\n/g, ' ').trim();
    if (!line) return;
    pushCmdHistory(s, line);
    wsSend(s, {t:'in', d: line + '\n'});
    s.tx += line.length + 1;
    if (s === active) updateCounters(s);
    syncBroadcastText(s, line + '\n');
    flash();
    return;
  }
  if (s.mode !== 'live'){ toast('请先连接服务器', 'err'); return; }
  cmd = String(cmd || '').replace(/\r?\n/g, ' ').trim();
  if (!cmd) return;
  pushCmdHistory(s, cmd);
  wsSend(s, {t:'cmd', line:cmd});
  syncBroadcastText(s, cmd + '\r');
  flash();
  const m = /^cd\s+(\S+)/.exec(cmd);
  if (m && m[1].charAt(0) === '/') setTimeout(()=>{
    if (followTree) lsPath(s, m[1], {reveal:true});
    else revealTreePath(s, m[1]);
  }, 700);
}
function hideTermPops(){
  inlineMode = '';
  inlineIndex = -1;
  if (quickManage) setQuickManage(false);
  popHide(el.quickPop);
  popHide(el.histPop);
  el.btnQuick.classList.remove('on');
  el.btnHistory.classList.remove('on');
}
function showHistory(s){
  if (!s) return;
  inlineMode = '';
  inlineIndex = -1;
  if (quickManage) setQuickManage(false);
  popHide(el.quickPop);
  el.btnQuick.classList.remove('on');
  popShow(el.histPop);
  el.btnHistory.classList.add('on');
  el.histList.innerHTML = '';
  if (!s.cmdHistory.length){
    el.histList.innerHTML = '<div class="hist-empty">还没有历史命令</div>';
    return;
  }
  s.cmdHistory.forEach((cmd, i)=>{
    const chip = document.createElement('div');
    chip.className = 'qc-chip';
    chip.innerHTML = `<span class="qc-idx">${String(i+1).padStart(2,'0')}</span>` +
      `<span class="qc-cmd">${esc(cmd)}</span>`;
    setOlTip(chip, cmd);
    chip.addEventListener('click', ()=>{
      runCommand(cmd, chip);
      hideTermPops();
      if (el.cmdInput) el.cmdInput.value = '';
    });
    el.histList.appendChild(chip);
  });
}
function showQuick(){
  popHide(el.histPop);
  el.btnHistory.classList.remove('on');
  inlineMode = '';
  inlineIndex = -1;
  popShow(el.quickPop);
  el.btnQuick.classList.add('on');
  loadCmds();
}
el.btnHistory.addEventListener('click', (e)=>{ e.stopPropagation(); if (!popIsOpen(el.histPop)) showHistory(active); else hideTermPops(); });
el.btnQuick.addEventListener('click', (e)=>{ e.stopPropagation(); if (!popIsOpen(el.quickPop)) showQuick(); else hideTermPops(); });

el.btnClearHistory.addEventListener('click', ()=>{
  if (active){ active.cmdHistory = []; active.histPos = -1; showHistory(active); }
});
el.cmdInput.addEventListener('keydown', (e)=>{
  const s = active;
  if (e.key === 'Enter'){
    e.preventDefault();
    if (!s) return;
    if (s.kind === 'serial'){ serialSendFromBar(s); return; }
    const v = el.cmdInput.value.trim();
    if (!v) return;
    el.cmdInput.value = '';
    s.cmdDraft = '';
    runCommand(v);
    hideTermPops();
  } else if (e.key === 'ArrowUp' && s){
    if (!s.cmdHistory.length) return;
    e.preventDefault();
    s.histPos = Math.min(s.cmdHistory.length - 1, s.histPos + 1);
    el.cmdInput.value = s.cmdHistory[s.histPos];
    el.cmdInput.setSelectionRange(el.cmdInput.value.length, el.cmdInput.value.length);
  } else if (e.key === 'ArrowDown' && s){
    e.preventDefault();
    if (s.histPos <= 0){ s.histPos = -1; el.cmdInput.value = s.cmdDraft || ''; }
    else { s.histPos--; el.cmdInput.value = s.cmdHistory[s.histPos]; }
  } else if (e.key === 'Escape'){
    hideTermPops();
  }
});
el.cmdInput.addEventListener('focus', hideTermPops);
el.btnManageCmds.addEventListener('click', ()=>{
  hideTermPops();
  openManageSessions('script');
});
el.btnAddCmd.addEventListener('click', ()=>{
  hideTermPops();
  openScriptEditor('');
});
bindQuickScripts();
document.addEventListener('click', (e)=>{
  if (popIsOpen(el.quickPop) && !el.quickPop.contains(e.target) && !el.btnQuick.contains(e.target)) hideTermPops();
  if (popIsOpen(el.histPop) && !el.histPop.contains(e.target) && !el.btnHistory.contains(e.target)) hideTermPops();
});



function nodeIcon(name, type){
  if (type === 'd'){
    return {cls:'dir', ico:'<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M1.7 3.9h4.4l1.3 1.5h7v7.6H1.7z" fill="currentColor" fill-opacity=".2"/><path d="M1.7 3.9h4.4l1.3 1.5h7v7.6H1.7z" fill="none"/></svg>'};
  }
  return {cls:'file', ico:'<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M4.2 1.8h5.1l2.7 2.7v9.7H4.2z"/><path d="M9.2 1.9v2.8h2.8M6.2 8h4.2M6.2 10.4h4.2"/></svg>'};
}
function treeDepth(p){ return p === '/' ? 0 : (p.split('/').length - 1); }
function rememberTreeOpen(s, path, open){
  if (!open){
    s.treeOpen.forEach(p=>{
      if (p === path || p.startsWith(path + '/')) s.treeOpen.delete(p);
    });
  } else if (path !== '/') {
    s.treeOpen.add(path);
  }
}
function requestTreeChildren(s, path, kids){
  if (!s || !kids || kids.dataset.loaded === '1' || kids.dataset.loading === '1') return false;
  if (s.mode !== 'live' || !s.ws || s.ws.readyState !== 1) return false;
  kids.dataset.loading = '1';
  kids.innerHTML = '';
  if (!wsSend(s, {t:'tree', path})){
    kids.dataset.loading = '0';
    kids.innerHTML = '';
    return false;
  }
  return true;
}
function openTreeDir(s, path, row, kids){
  if (!s || !row || !kids) return;
  const arrow = row.querySelector('.arrow');
  if (arrow){ arrow.classList.remove('leaf'); arrow.classList.add('open'); }
  kids.hidden = false;
  rememberTreeOpen(s, path, true);
}
 
function revealTreePath(s, path){
  if (!s || s.kind === 'serial') return;
  let clean = String(path || '').trim();
  if (!clean) return;
  clean = clean === '/' ? '/' : clean.replace(/\/+$/, '');
  const root = containerOf(s);
  if (!root) return;
  s.treeReveal = clean;
  const parts = clean === '/' ? [] : clean.replace(/^\/+/, '').split('/').filter(Boolean);
  const chain = ['/'];
  for (let i = 0; i < parts.length; i++) chain.push('/' + parts.slice(0, i + 1).join('/'));

  for (let i = 0; i < chain.length; i++){
    const p = chain[i];
    if (p === '/'){
      if (root.dataset.loaded !== '1'){
        if (s.mode === 'live' && root.dataset.loading !== '1' && s.ws && s.ws.readyState === 1){
          root.dataset.loading = '1';
          wsSend(s, {t:'tree', path:'/'});
        }
        markTreePath(s, clean, {anchor:true, silent:true});
        return;
      }
      continue;
    }
    const row = root.querySelector(`.node-row[data-path="${CSS.escape(p)}"]`);
    if (!row){
      const parent = i === 1 ? '/' : chain[i - 1];
      let waiting = false;
      if (parent === '/'){
        if (root.dataset.loaded !== '1'){
          if (s.mode === 'live' && root.dataset.loading !== '1' && s.ws && s.ws.readyState === 1){
            root.dataset.loading = '1';
            wsSend(s, {t:'tree', path:'/'});
          }
          waiting = true;
        }
      } else {
        const prow = root.querySelector(`.node-row[data-path="${CSS.escape(parent)}"]`);
        const pkids = prow && prow.parentElement && prow.parentElement.querySelector(':scope > .node-children');
        if (pkids && pkids.dataset.loaded !== '1'){
          openTreeDir(s, parent, prow, pkids);
          requestTreeChildren(s, parent, pkids);
          waiting = true;
        }
      }
      if (!waiting) s.treeReveal = '';
      markTreePath(s, clean, {anchor:true, silent:true});
      return;
    }
    if (row.dataset.type !== 'd'){
      if (p === clean){ markTreePath(s, clean, {anchor:true, silent:true}); s.treeReveal = ''; }
      return;
    }
    const kids = row.parentElement && row.parentElement.querySelector(':scope > .node-children');
    if (!kids) return;
    openTreeDir(s, p, row, kids);
    if (kids.dataset.loaded !== '1'){
      requestTreeChildren(s, p, kids);
      markTreePath(s, clean, {anchor:true, silent:true});
      return;
    }
    if (p === clean){
      markTreePath(s, clean, {anchor:true, silent:true});
      s.treeReveal = '';
    }
  }
  markTreePath(s, clean, {anchor:true, silent:true});
  s.treeReveal = '';
}
function createNode(s, path, name, type, depth, meta){
  const wrap = document.createElement('div');
  wrap.className = 'node';
  const ic = nodeIcon(name, type);
  wrap.innerHTML =
    `<div class="node-row" style="padding-left:${4 + depth*13}px">
       <span class="arrow leaf">▸</span>
       <span class="node-ico ${ic.cls}">${ic.ico}</span>
       <span class="node-name">${esc(name)}</span>
     </div>
     <div class="node-children" hidden></div>`;
  const row = wrap.querySelector('.node-row');
  const arrow = wrap.querySelector('.arrow');
  const kids = wrap.querySelector('.node-children');
  kids.dataset.loaded = '0';
  row.dataset.path = path;
  row.dataset.name = name;
  row.dataset.type = type;
  row.dataset.size = (meta && meta.s) || 0;
  row.dataset.date = (meta && meta.m) || '';
  row.dataset.perm = (meta && meta.p) || '';

  row.addEventListener('click', ()=>{
    containerOf(s).querySelectorAll('.node-row.active').forEach(r=>r.classList.remove('active'));
    row.classList.add('active');
    s.treeActive = path;
    if (type === 'd' && followTree) lsPath(s, path, {manual:true});
  });

  row.addEventListener('dblclick', ()=>{
    if (type !== 'd') openEditor(s, path);
  });

  row.addEventListener('contextmenu', (e)=>{
    e.preventDefault();
    e.stopPropagation();
    containerOf(s).querySelectorAll('.node-row.active').forEach(r=>r.classList.remove('active'));
    row.classList.add('active');
    s.treeActive = path;
    showCtxMenu(e.clientX, e.clientY, s, row);
  });

  if (type === 'd'){
    row.title = path;
    arrow.classList.remove('leaf');
    row.addEventListener('click', ()=>{
      if (kids.dataset.loaded === '1'){
        const open = !arrow.classList.contains('open');
        arrow.classList.toggle('open', open);
        kids.hidden = !open;
        rememberTreeOpen(s, path, open);
        return;
      }
      arrow.classList.add('open');
      kids.hidden = false;
      rememberTreeOpen(s, path, true);
      requestTreeChildren(s, path, kids);
    });

     
    let dragDepth = 0;
    const canDrop = (e)=> !!(e.dataTransfer && Array.from(e.dataTransfer.types || []).includes('Files'));
    row.addEventListener('dragenter', (e)=>{
      if (!canDrop(e)) return;
      e.preventDefault(); e.stopPropagation();
      dragDepth++;
      row.classList.add('drop-target');
    });
    row.addEventListener('dragover', (e)=>{
      if (!canDrop(e)) return;
      e.preventDefault(); e.stopPropagation();
      e.dataTransfer.dropEffect = 'copy';
    });
    row.addEventListener('dragleave', (e)=>{
      if (!canDrop(e)) return;
      e.preventDefault(); e.stopPropagation();
      dragDepth = Math.max(0, dragDepth - 1);
      if (!dragDepth) row.classList.remove('drop-target');
    });
    row.addEventListener('drop', (e)=>{
      if (!canDrop(e)) return;
      e.preventDefault(); e.stopPropagation();
      dragDepth = 0;
      row.classList.remove('drop-target');
      if (e.dataTransfer.files && e.dataTransfer.files.length)
        uploadFiles(e.dataTransfer.files, path);
    });
  }
  else {
    row.title = '双击打开 ' + path;
  }
  wrap._kids = kids;
  return wrap;
}
function renderTree(s, path, items){
  const root = containerOf(s);
  let host = null;
  if (path === '/') host = root;
  else {
    root.querySelectorAll('.node-row').forEach(r=>{
      if (r.dataset.path === path) host = r.parentElement.querySelector('.node-children');
    });
  }
  if (!host) return;
  host.dataset.loaded = '1';
  host.dataset.loading = '0';
  const row = path === '/' ? null : root.querySelector(`.node-row[data-path="${CSS.escape(path)}"]`);
  if (row){
    row.querySelector('.arrow').classList.add('open');
    row.parentElement.querySelector('.node-children').hidden = false;
    s.treeOpen.add(path);
  }
  const dirs = items.filter(i=>i.y === 'd'), files = items.filter(i=>i.y !== 'd');
  const all = dirs.concat(files);
  const depth = path === '/' ? 0 : path.split('/').length - 1;
   
  const old = new Map();
  Array.from(host.children).forEach(ch=>{
    if (ch.classList && ch.classList.contains('node')){
      const r = ch.querySelector('.node-row');
      if (r) old.set(r.dataset.name, ch);
    }
  });
  let cursor = host.firstElementChild;
  all.forEach(it=>{
    const p = path === '/' ? '/' + it.n : path + '/' + it.n;
    const type = it.y === 'd' ? 'd' : 'f';
    let node = old.get(it.n);
    if (node && node.querySelector('.node-row').dataset.type !== type){
      host.removeChild(node); node = null;
    }
    if (node){
      old.delete(it.n);
      const nr = node.querySelector('.node-row');
      if (nr.dataset.path !== p) nr.dataset.path = p;
      if (nr.dataset.size !== String((it && it.s) || 0)) nr.dataset.size = (it && it.s) || 0;
      if (nr.dataset.date !== ((it && it.m) || '')) nr.dataset.date = (it && it.m) || '';
      if (nr.dataset.perm !== ((it && it.p) || '')) nr.dataset.perm = (it && it.p) || '';
      if (nr.style.paddingLeft !== `${4 + depth*13}px`) nr.style.paddingLeft = `${4 + depth*13}px`;
    } else {
      node = createNode(s, p, it.n, type, depth, it);
    }
    if (node !== cursor) host.insertBefore(node, cursor);
    else cursor = cursor.nextElementSibling;
  });
  Array.from(host.children).forEach(ch=>{
    if (ch.classList && ch.classList.contains('node')){
      const r = ch.querySelector('.node-row');
      if (r && !all.some(it=>it.n === r.dataset.name)) ch.remove();
    }
  });
  if (!all.length){
    const empty = host.querySelector('.tree-empty');
    if (!empty) host.innerHTML = '<div class="tree-empty">（空目录）</div>';
    else if (empty.textContent !== '（空目录）') empty.textContent = '（空目录）';
  } else {
    const empty = host.querySelector('.tree-empty');
    if (empty) empty.remove();
  }
  s.treeLoaded = true;
  s.treeFootText = 'SFTP · ' + path;
  if (s === active){
    if (el.treeEmpty.hidden !== true) el.treeEmpty.hidden = true;
    if (el.treeFoot.textContent !== s.treeFootText) el.treeFoot.textContent = s.treeFootText;
  }
  if (s.treeActive) markTreePath(s, s.treeActive);
  if (s.treeReveal) revealTreePath(s, s.treeReveal);
}
function clearTree(s, keepOpen){
  const root = containerOf(s);
  root.innerHTML = '';
  root.dataset.loaded = '0';
  root.dataset.loading = '0';
  s.treeLoaded = false;
  s.treeReveal = '';
  s.treeActive = '';
  if (!keepOpen) s.treeOpen.clear();
  if (s === active) el.treeEmpty.hidden = false;
  root.appendChild(createNode(s, '/', '/', 'd', 0));
}
function refreshTree(s){
  if (s.mode !== 'live') return;
  const open = Array.from(s.treeOpen).filter(p=>p !== '/').sort((a,b)=>treeDepth(a) - treeDepth(b));
   
  wsSend(s, {t:'tree', path:'/'});
  open.forEach(p=> wsSend(s, {t:'tree', path:p}));
}
function collapseTree(s){
  if (!s) return;
  clearTree(s);
  if (s.mode === 'live') wsSend(s, {t:'tree', path:'/'});
}
function markTreePath(s, path, opts){
  if (!s || !path) return;
   
  if (opts && opts.silent) return;
  const root = containerOf(s);
  if (!root) return;
  root.querySelectorAll('.node-row.active').forEach(r=>r.classList.remove('active'));
  const row = root.querySelector(`.node-row[data-path="${CSS.escape(path)}"]`);
  if (!row) return;
  s.treeActive = path;
  row.classList.add('active');
  if (opts && opts.anchor) anchorTreeRow(root, row);
}


function anchorTreeRow(root, row){
  const scroller = root.closest('.tree-scroll');
  if (!scroller) return;
  const sr = scroller.getBoundingClientRect();
  const rr = row.getBoundingClientRect();
  if (!rr.height) return;
  const wantTop = rr.height * 3;
  const offset = rr.top - sr.top;
  if (offset >= 0 && offset <= wantTop) return;
  const max = Math.max(0, scroller.scrollHeight - scroller.clientHeight);
  scroller.scrollTop = Math.max(0, Math.min(max, scroller.scrollTop + offset - wantTop));
}
function sizePathChip(text){
  if (!el.filePath) return;
  const n = Math.max(9, Math.min(48, String(text || '').length + 3));
  el.filePath.style.width = n + 'ch';
}
function setFilePathValue(path){
  if (!el.filePath) return;
  const v = String(path || '/');
  if (el.filePath.value !== v) el.filePath.value = v;
  sizePathChip(v);
}
function lsPath(s, path, opts){
  if (opts && opts.manual) s.cwdManual = true;
  if (s.cwd !== path){
    s.fileFilter = '';
    if (s === active) el.fileSearch.value = '';
  }
  s.cwd = path;
  if (s === active) setFilePathValue(path);
  if (opts && opts.reveal) revealTreePath(s, path);
  if (s.mode === 'live') wsSend(s, {t:'ls', path});
}
el.btnRefreshTree.addEventListener('click', ()=>{
  const s = active; if (!s) return;
  refreshTree(s);
});
el.btnCollapseTree.addEventListener('click', ()=>{
  const s = active; if (!s) return;
  collapseTree(s);
});
 
const TREE_HIDDEN_KEY = 'sshlink.treeHidden';
function setTreeHidden(on){
  const layout = document.querySelector('.layout');
  if (!layout) return;
  layout.classList.toggle('tree-hidden', !!on);
  try { localStorage.setItem(TREE_HIDDEN_KEY, on ? '1' : '0'); } catch(e){}
  setTimeout(()=>{ safeFit(active); }, 40);
}
(function initTreeHidden(){
  try { if (localStorage.getItem(TREE_HIDDEN_KEY) === '1') setTreeHidden(true); } catch(e){}
})();
const btnCollapseSideNode = document.getElementById('btnCollapseSide');
if (btnCollapseSideNode) btnCollapseSideNode.addEventListener('click', ()=> setTreeHidden(true));
const btnRestoreTreeNode = document.getElementById('btnRestoreTree');
if (btnRestoreTreeNode) btnRestoreTreeNode.addEventListener('click', ()=> setTreeHidden(false));
el.btnRefreshDir.addEventListener('click', ()=>{
  const s = active; if (!s){ toast('请先连接服务器', 'err'); return; }
  if (s.mode === 'live'){ lsPath(s, s.cwd); }
  else toast('请先连接服务器', 'err');
});
function updateFollowToggle(){
  const b = el.btnFollowTree;
  if (!b) return;
  b.classList.toggle('on', followTree);
  b.setAttribute('aria-pressed', followTree ? 'true' : 'false');
  b.title = followTree ? '当前目录跟随左侧目录（已开启）' : '当前目录跟随左侧目录（已关闭）';
}
function setFollowTree(on){
  followTree = !!on;
  try { localStorage.setItem(FOLLOW_TREE_KEY, followTree ? '1' : '0'); } catch(e){}
  updateFollowToggle();
  if (!followTree || !active) return;
   
  const root = containerOf(active);
  const row = root && active.treeActive
    ? root.querySelector(`.node-row[data-path="${CSS.escape(active.treeActive)}"]`) : null;
  if (row && row.dataset.type === 'd') lsPath(active, row.dataset.path, {manual:true});
}
if (el.btnFollowTree) el.btnFollowTree.addEventListener('click', ()=> setFollowTree(!followTree));
updateFollowToggle();
if (el.filePath){
  el.filePath.addEventListener('focus', ()=> el.filePath.select());
  el.filePath.addEventListener('input', ()=> sizePathChip(el.filePath.value));
  el.filePath.addEventListener('keydown', (e)=>{
    const s = active;
    if (e.key === 'Escape'){
      e.preventDefault();
      setFilePathValue(s ? s.cwd : '/');
      el.filePath.blur();
      return;
    }
    if (e.key !== 'Enter') return;
    e.preventDefault();
    if (!s){ setFilePathValue('/'); return; }
    const raw = el.filePath.value.trim();
    if (!raw){ setFilePathValue(s.cwd); return; }
    let p = resolveRemotePath(s, raw, s.cwd);
    if (!p && raw.charAt(0) !== '/') p = normalizeRemotePath((s.cwd || '/') + '/' + raw);
    if (!p){ setFilePathValue(s.cwd); return; }
    lsPath(s, p, {manual:true});
    el.filePath.blur();
  });
  el.filePath.addEventListener('blur', ()=>{
    const s = active;
    setFilePathValue(s ? s.cwd : '/');
  });
  sizePathChip(el.filePath.value || '/');
}
el.fileSearch.addEventListener('input', ()=>{
  const s = active;
  if (!s || !s.files){ el.fileSearch.value = ''; return; }
  s.fileFilter = el.fileSearch.value;
  drawFiles(s, s.files.path, s.files.items);
});
el.fileSearch.addEventListener('keydown', (e)=>{
  if (e.key === 'Escape'){
    el.fileSearch.value = '';
    const s = active;
    if (s && s.files){ s.fileFilter = ''; drawFiles(s, s.files.path, s.files.items); }
    el.fileSearch.blur();
  }
});
function goUpDir(){
  const s = active; if (!s || s.cwd === '/') return;
  const p = s.cwd.replace(/\/[^/]*$/, '') || '/';
  lsPath(s, p, {manual:true});
}



function makeFileRow(s, path, it){
  const tr = document.createElement('tr');
  tr.innerHTML = '<td class="c-check"><input type="checkbox" class="manage-check file-check" /></td><td class="c-name"></td><td class="c-size"></td><td class="c-date"></td><td class="c-perm"></td>';
  const cb = tr.querySelector('.file-check');
  cb.addEventListener('click', (e)=> e.stopPropagation());
  cb.addEventListener('change', ()=>{
    const p = tr.dataset.path || '';
    if (cb.checked){ if (s.fileSel) s.fileSel.add(p); tr.classList.add('checked'); }
    else { if (s.fileSel) s.fileSel.delete(p); tr.classList.remove('checked'); }
    updateFileSel();
  });
  tr.addEventListener('click', ()=>{
    el.fileBody.querySelectorAll('tr.sel').forEach(r=>r.classList.remove('sel'));
    tr.classList.add('sel');
  });
  tr.addEventListener('contextmenu', (e)=>{
    if (tr.dataset.name === '..') return;
    e.preventDefault(); e.stopPropagation();
    el.fileBody.querySelectorAll('tr.sel').forEach(r=>r.classList.remove('sel'));
    tr.classList.add('sel');
    showCtxMenu(e.clientX, e.clientY, s, tr);
  });
  tr.addEventListener('click', (e)=>{
    if (e.button !== 0 || tr.dataset.type !== 'd') return;
    if (tr.dataset.name === '..') goUpDir();
    else lsPath(s, joinPath(path, tr.dataset.name), {manual:true});
  });
  tr.addEventListener('dblclick', ()=>{
    if (tr.dataset.type === 'f') openEditor(s, tr.dataset.path);
  });
  updateFileRow(tr, path, it);
  return tr;
}

function updateFileRow(tr, path, it){
  const isDir = it.y === 'd';
  const oldType = tr.dataset.type;
  const cells = tr.children;
  if (cells.length !== 5) return;
  const nameHtml = (it.n === '..')
    ? '<span class="fi up" style="color:var(--text-faint)">↰</span>..'
    : (()=>{ const ic = nodeIcon(it.n, it.y); return `<span class="fi ${ic.cls}">${ic.ico}</span>${esc(it.n)}`; })();
  if (oldType !== (isDir ? 'd' : 'f')) cells[1].innerHTML = nameHtml;
  const sizeText = it.n === '..' ? '—' : (isDir ? '—' : fmtBytes(it.s));
  const dateText = it.m || '—';
  const permText = it.p || '—';
  if (cells[2].textContent !== sizeText) cells[2].textContent = sizeText;
  if (cells[3].textContent !== dateText) cells[3].textContent = dateText;
  if (cells[4].textContent !== permText) cells[4].textContent = permText;
  tr.classList.toggle('is-dir', isDir);
  tr.dataset.name = it.n;
  tr.dataset.type = isDir ? 'd' : 'f';
  tr.dataset.size = it.s || 0;
  tr.dataset.date = it.m || '';
  tr.dataset.perm = it.p || '';
  tr.dataset.path = (it.n === '..') ? '' : joinPath(path, it.n);
  tr.title = it.n === '..' ? '返回上级目录' : (isDir ? '单击进入目录' : '双击预览 / 编辑');
}

function syncRowCheck(tr, s, it){
  const cb = tr.querySelector('.file-check');
  if (!cb) return;
  const can = it.n !== '..';
  cb.disabled = !can;
  const on = can && !!(s.fileSel && tr.dataset.path && s.fileSel.has(tr.dataset.path));
  cb.checked = on;
  tr.classList.toggle('checked', on);
}
function updateFileSel(){
  if (!el.fileBody) return;
  const boxes = Array.from(el.fileBody.querySelectorAll('input.file-check')).filter(cb=>!cb.disabled);
  const n = boxes.filter(cb=>cb.checked).length;
  if (el.fileSelCount){
    el.fileSelCount.hidden = n === 0;
    el.fileSelCount.textContent = '已选 ' + n + ' 项';
  }
  if (el.fileSelAll){
    el.fileSelAll.disabled = boxes.length === 0;
    el.fileSelAll.checked = n > 0 && n === boxes.length;
    el.fileSelAll.indeterminate = n > 0 && n < boxes.length;
  }
}
el.fileSelAll.addEventListener('change', ()=>{
  const s = active;
  if (!s || !el.fileBody) return;
  const on = el.fileSelAll.checked;
  el.fileBody.querySelectorAll('input.file-check').forEach(cb=>{
    if (cb.disabled) return;
    const tr = cb.closest('tr');
    cb.checked = on;
    if (on){ if (s.fileSel) s.fileSel.add(tr.dataset.path); tr.classList.add('checked'); }
    else { if (s.fileSel) s.fileSel.delete(tr.dataset.path); tr.classList.remove('checked'); }
  });
  updateFileSel();
});

function drawFiles(s, path, items){
  const isRefresh = !!(s.files && s.files.path === path);
  s.files = { path, items };
  s.cwd = path;
  if (!isRefresh) s.fileSel.clear();
  if (s !== active) return;
  el.filePath.value = path;
  sizePathChip(path);
  if (el.fileSearch.value !== (s.fileFilter || '')) el.fileSearch.value = s.fileFilter || '';
  const body = el.fileBody;
  const oldScroll = isRefresh && el.fileScroll ? el.fileScroll.scrollTop : 0;
  const existing = new Map();
  if (isRefresh){
    Array.from(body.children).forEach(tr=>{
      if (tr.dataset.name) existing.set(tr.dataset.name, tr);
    });
  } else {
    body.replaceChildren();
  }

  const q = (s.fileFilter || '').trim().toLowerCase();
  const filtered = q
    ? items.filter(it => it.n !== '..' && it.n.toLowerCase().includes(q))
    : items;
  if (!filtered.length){
    body.replaceChildren();
    if (el.fileScroll) el.fileScroll.scrollTop = 0;
    el.fileEmpty.hidden = false;
    el.fileEmpty.textContent = q ? '没有匹配的文件或目录' : '尚未读取目录';
    el.fileFoot.textContent = q ? `0 项匹配 · ${items.length} 项总计` : '0 项';
    updateFileSel();
    return;
  }
  el.fileEmpty.hidden = true;
  let dirs = 0, files = 0, total = 0;
  filtered.forEach((it, i)=>{
    const isDir = it.y === 'd';
    if (it.n !== '..'){ if (isDir) dirs++; else { files++; total += (+it.s || 0); } }
    let tr = existing.get(it.n);
    if (tr){
      existing.delete(it.n);
      updateFileRow(tr, path, it);
    } else {
      tr = makeFileRow(s, path, it);
    }
    syncRowCheck(tr, s, it);
    const ref = body.children[i] || null;
    if (tr !== ref) body.insertBefore(tr, ref);
  });
  for (const tr of existing.values()) tr.remove();
  if (el.fileScroll) el.fileScroll.scrollTop = oldScroll;
  const en = uiLang === 'en';
  el.fileFoot.textContent = q
    ? (en ? `${filtered.length} / ${items.length} items · match “${q}”` : `${filtered.length} / ${items.length} 项 · 匹配“${q}”`)
    : (en ? `${filtered.length} items · ${dirs} dirs · ${files} files · ${fmtBytes(total)}` : `${filtered.length} 项 · ${dirs} 目录 · ${files} 文件 · ${fmtBytes(total)}`);
  syncActiveFileRow();
  updateFileSel();
}

function syncActiveFileRow(){
  if (!el.fileBody || !active) return;
  el.fileBody.querySelectorAll('tr').forEach(tr=>{
    const on = !!(activeDoc && activeDoc.sess === active && tr.dataset.path && tr.dataset.path === activeDoc.path);
    tr.classList.toggle('file-active', on);
  });
}
function clearFilesDom(){
  el.fileBody.innerHTML = '';
  el.filePath.value = '/';
  sizePathChip('/');
  el.fileEmpty.hidden = false;
  el.fileEmpty.textContent = '尚未读取目录';
  el.fileFoot.textContent = '0 项';
  if (el.fileSearch) el.fileSearch.value = '';
  updateFileSel();
}



const UP_CHUNK = 512 * 1024;
const XFER_LIMIT_CHUNK = 256 * 1024;
const XFER_RATE_KEY = 'sshlink.xfer.rate';
let xferPaceNext = 0;
function xferRate(){
  try {
    const v = Number(localStorage.getItem(XFER_RATE_KEY) || 0);
    return Number.isFinite(v) && v > 0 ? Math.round(v) : 0;
  } catch(e){ return 0; }
}
function xferRateLabel(v){
  if (!v) return '不限速';
  if (v >= 1024 * 1024) return (Math.round(v / (1024 * 1024) * 10) / 10) + ' MB/s';
  return Math.round(v / 1024) + ' KB/s';
}
async function xferPaceWait(bytes, tr, s){
  const rate = xferRate();
  if (!rate){ xferPaceNext = 0; return true; }
  const now = performance.now();
  const start = Math.max(now, xferPaceNext);
  xferPaceNext = start + bytes / rate * 1000;
  let wait = start - now;
  while (wait > 0){
    if (tr.canceled || tr.paused || s.closed) return false;
    const nap = Math.min(wait, 40);
    await new Promise(r=>setTimeout(r, nap));
    wait -= nap;
  }
  return !(tr.canceled || tr.paused || s.closed);
}
function initXferLimit(){
  const sel = $('xferLimit');
  if (!sel) return;
  let rate = xferRate();
  const hasOpt = Array.from(sel.options).some(o=>Number(o.value) === rate);
  if (!hasOpt){
    rate = 0;
    try { localStorage.setItem(XFER_RATE_KEY, '0'); } catch(e){}
  }
  sel.value = String(rate);
  sel.addEventListener('change', ()=>{
    const v = Math.max(0, Number(sel.value) || 0);
    try { localStorage.setItem(XFER_RATE_KEY, String(v)); } catch(e){}
    xferPaceNext = 0;
    sessions.forEach(s=>{
      if (s && s.kind === 'ssh' && s.mode === 'live') wsSend(s, {t:'setxferrate', rate:v});
    });
    toast(v ? ('SFTP 传输限速：' + xferRateLabel(v)) : 'SFTP 传输已取消限速', 'ok');
  });
}
initXferLimit();
let uploadConflictResolver = null;
let pendingUploadDir = null;

 
let xferPaintQueued = false;
let xferSeq = 0;

function sessTransfers(s){
  if (!s) return [];
  if (!s.transfers) s.transfers = [];
  return s.transfers;
}
function xferRunning(s, kind){
  return sessTransfers(s).filter(t=>t.status === 'running' && (!kind || t.type === kind)).length;
}
function fmtClock(ts){
  const d = new Date(ts || Date.now());
  const p = v=>String(v).padStart(2, '0');
  return `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}
function beginTransfer(s, type, name, path, size){
  const now = Date.now();
  const t = {
    id:'x' + (++xferSeq), type, name:name || baseName(path) || '未命名',
    path:path || '', toPath:'', tmpPath:'', size:size || 0, status:'running', pct:0,
    ts:now, dir:'', local:'', msg:'', bytes:0, speed:0, avgSpeed:0,
    files:0, dirs:0,
    startTs:now, bpTs:now, bpBytes:0, canceled:false,
    owner:s, resumable:false, paused:false, dest:'', destDir:'', srcFile:null, isDir:false, fileCount:0
  };
  const arr = sessTransfers(s);
  arr.unshift(t);
  if (arr.length > 60) arr.length = 60;
  renderTransferHistory();
  return t;
}
function updateTransfer(t, pct, bytes){
  if (!t || t.status !== 'running' || t.canceled) return;
  t.pct = Math.max(0, Math.min(100, Math.round(pct || 0)));
  if (typeof bytes === 'number'){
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
  renderTransferHistory();
}
function finishTransfer(t, ok, extra){
  if (!t) return;
  t.speed = 0;
  t.status = ok ? 'done' : 'fail';
  if (extra && extra.size) t.size = Number(extra.size) || t.size;
  if (ok){ t.pct = 100; if (t.size) t.bytes = Math.max(t.bytes || 0, t.size); }
  const dur = (Date.now() - (t.startTs || t.ts)) / 1000;
  if (ok && t.bytes && dur > 0.2) t.avgSpeed = t.bytes / dur;
  if (extra){
    if (extra.dir) t.dir = extra.dir;
    if (extra.local) t.local = extra.local;
    if (extra.msg) t.msg = extra.msg;
  }
  renderTransferHistory();
}
function finishDownloadByPath(s, path, ok, m){
  let t = null;
  if (m && m.id) t = sessTransfers(s).find(x=>x.type === 'download' && x.id === m.id);
  if (!t) t = sessTransfers(s).find(x=>x.type === 'download' && x.path === path && x.status === 'running');
  if (!t) return null;
  if (t.status === 'running'){
    finishTransfer(t, ok, {dir:m && m.dir, local:m && m.local, msg:m && m.msg, size:m && m.size});
    if (!ok && m){
      t.resumable = !!m.resumable || !!m.canceled;
      t.paused = !!(m.canceled || (m.msg && m.msg.indexOf('暂停') >= 0));
      renderTransferHistory();
    }
  } else if (!ok && m && m.canceled){
    t.resumable = true;
    t.paused = true;
    if (m.msg) t.msg = m.msg;
    renderTransferHistory();
  }
  return t;
}
 
function abortSessionTransfers(s, reason){
  if (!s) return 0;
  if (s.existsWaiters){
    for (const arr of s.existsWaiters.values()) arr.forEach(fn=>fn({ok:0, exists:0}));
    s.existsWaiters.clear();
  }
  if (s.statWaiters){
    for (const arr of s.statWaiters.values()) arr.forEach(fn=>fn({ok:0, exists:0, size:0}));
    s.statWaiters.clear();
  }
  if (s.promoteWaiters){
    for (const fn of s.promoteWaiters.values()) fn({ok:0, msg:'连接已断开'});
    s.promoteWaiters.clear();
  }
  if (s.putWaiters && s.putWaiters.length){
    const ws = s.putWaiters; s.putWaiters = [];
    ws.forEach(fn=>fn({ok:0, msg:reason || '已中断'}));
  }
  let n = 0;
  sessTransfers(s).forEach(t=>{
    if (t.status !== 'running') return;
    t.canceled = true;
    t.status = 'fail';
    t.msg = reason || '已中断';
    t.speed = 0;
    if (t.type === 'download' || t.type === 'upload') t.resumable = true;
    n++;
  });
  if (n) renderTransferHistory();
  return n;
}
 
function cancelTransfer(t){
  if (!t || t.status !== 'running') return;
  const s = t.owner || active;
  t.canceled = true;
  t.status = 'fail';
  t.msg = '已暂停，可点击继续';
  t.paused = true;
  t.resumable = true;
  t.speed = 0;
  if (s && s.mode === 'live' && !s.closed){
    wsSend(s, {t:'cancelxfer', id:t.id, kind:t.type, path:(t.type === 'upload' ? (t.tmpPath || t.path) : t.path)});
  }
  renderTransferHistory();
  toast(`已暂停${t.type === 'upload' ? '上传' : '下载'}：${t.name}（可点击继续）`, 'ok');
}
 
function hideUploadBar(){}
function xferLabel(type){
  return type === 'upload' ? '上传' : type === 'download' ? '下载'
       : type === 'backup' ? '备份' : type === 'restore' ? '还原'
       : type === 'duplicate' ? '副本' : type === 'copy' ? '复制'
       : type === 'edit' ? '编辑' : type === 'rename' ? '命名'
       : type === 'props' ? '属性' : '任务';
}
function renderTransferHistory(){
  if (xferPaintQueued) return;
  xferPaintQueued = true;
  requestAnimationFrame(()=>{ xferPaintQueued = false; paintTransferHistory(); });
}
function paintTransferHistory(){
  const s = active;
  const all = sessTransfers(s);
   
  if (el.transferDock){
    const hasTask = all.length > 0;
    el.transferDock.hidden = !hasTask;
    if (hasTask){
      const listH = Math.min(all.length, 6) * 29;
      el.transferDock.style.height = (31 + listH) + 'px';
    } else {
      el.transferDock.style.height = '';
    }
  }
  const running = all.filter(t=>t.status === 'running').length;
  if (el.xferRunning){
    el.xferRunning.hidden = !running;
    if (el.xferRunningText) el.xferRunningText.textContent = running;
  }
  const finished = all.filter(t=>t.status !== 'running').length;
  if (el.xferClear){
    el.xferClear.hidden = !finished;
    el.xferClear.disabled = !finished;
  }
  if (!el.xferList) return;
  if (!all.length){
    el.xferList.innerHTML = '';
    return;
  }
  el.xferList.innerHTML = all.map(t=>{
    const state = t.status === 'running'
      ? (t.size > 0 ? (t.pct || 0) + '%' : (t.files ? t.files + '项' : '…'))
      : t.status === 'done' ? (['edit','props','rename'].includes(t.type) ? '完成' : '100%')
      : (t.paused ? '已暂停' : (t.msg === '已终止' || t.msg === '已中断' || t.msg === '会话已关闭' ? t.msg : '失败'));
    const cls = t.status === 'running' ? 'running' : (t.status === 'done' ? 'done' : 'fail');
    const clickable = t.type === 'download' && t.status === 'done';
    const spd = t.status === 'running'
      ? (t.speed > 0 ? fmtSpeed(t.speed) : '—')
      : (t.status === 'done' && t.avgSpeed > 0 ? fmtSpeed(t.avgSpeed) : '—');
    const canKill = t.type === 'upload' || t.type === 'download';
    const kill = (t.status === 'running' && canKill)
      ? `<button type="button" class="xfer-row-kill" data-xfer-kill="${t.id}" title="暂停该任务">✕</button>` : '';
    const resume = (t.status === 'fail' && t.resumable && canKill)
      ? `<button type="button" class="xfer-row-resume" data-xfer-resume="${t.id}" title="从断点继续">继续</button>` : '';
    const showPath = (t.type === 'upload' || t.type === 'download') && t.path;
    return `<div class="xfer-row ${t.type} ${cls}${clickable ? ' clickable' : ''}" data-xfer-id="${t.id}" title="${esc(t.msg || t.path || t.name)}">
      <span class="xfer-type">${xferLabel(t.type)}</span>
      <span class="xfer-name">${esc(t.name)}</span>
      ${showPath ? `<span class="xfer-path" title="${esc(t.path)}">${esc(t.path)}</span>` : ''}
      <span class="xfer-speed">${esc(spd)}</span>
      <span class="xfer-pct">${esc(state)}</span>
      ${resume}${kill}
    </div>`;
  }).join('');
}
function latestDownloadDir(){
  const s = active;
  const done = sessTransfers(s).filter(t=>t.type === 'download' && t.status === 'done' && t.dir);
  if (done.length) return done[0].dir;
  return s ? computedDownloadDir(s) : '';
}
async function openLocalDir(dir){
  if (!dir){ toast('没有可打开的目录', 'err'); return; }
  try {
    const r = await fetch('/openfolder?path=' + encodeURIComponent(dir), {cache:'no-store'});
    const j = await r.json();
    if (!j.ok) toast('目录不存在：' + dir, 'err');
  } catch(e) {
    toast('打开目录失败', 'err');
  }
}
async function openDownloadFolder(){
  openLocalDir(latestDownloadDir());
}
if (el.xferList) el.xferList.addEventListener('click', (e)=>{
  const resume = e.target.closest('.xfer-row-resume');
  if (resume){
    e.stopPropagation();
    const t = sessTransfers(active).find(x=>x.id === resume.dataset.xferResume);
    if (t) resumeTransfer(t);
    return;
  }
  const kill = e.target.closest('.xfer-row-kill');
  if (!kill) return;
  e.stopPropagation();
  const t = sessTransfers(active).find(x=>x.id === kill.dataset.xferKill);
  if (t) cancelTransfer(t);
});
if (el.xferList) el.xferList.addEventListener('dblclick', (e)=>{
  const row = e.target.closest('.xfer-row.clickable');
  if (!row) return;
  e.stopPropagation();
  const t = sessTransfers(active).find(x=>x.id === row.dataset.xferId);
  if (t) openLocalDir(t.dir || latestDownloadDir());
});
if (el.xferClear) el.xferClear.addEventListener('click', (e)=>{
  e.stopPropagation();
  const s = active;
  if (!s) return;
  s.transfers = sessTransfers(s).filter(t=>t.status === 'running');
  renderTransferHistory();
});

function blobToB64(blob){
  return new Promise((res, rej)=>{
    const r = new FileReader();
    r.onload = ()=>{
      const s = String(r.result || '');
      res(s.slice(s.indexOf(',') + 1));
    };
    r.onerror = ()=> rej(r.error || new Error('读取失败'));
    r.readAsDataURL(blob);
  });
}
function joinPath(dir, name){
  if (!dir || dir === '/') return '/' + name;
  return dir.replace(/\/+$/,'') + '/' + name;
}
function baseName(p){ const a = String(p).split('/'); return a[a.length-1] || '/'; }
function dirName(p){
  const i = String(p).lastIndexOf('/');
  return i <= 0 ? '/' : p.slice(0, i);
}
function uploadStableTempPath(dir, name, size){
  const safe = String(name || 'file').replace(/[^\w.\-]/g, '_').slice(-80) || 'file';
  return joinPath(dir, `.onlylink-upload-${safe}-${Number(size) || 0}.part`);
}
function checkRemoteExists(s, path){
  return new Promise((res)=>{
    if (!s.existsWaiters) s.existsWaiters = new Map();
    const arr = s.existsWaiters.get(path) || [];
    arr.push(res);
    s.existsWaiters.set(path, arr);
    if (!wsSend(s, {t:'exists', path})){
      s.existsWaiters.delete(path);
      res({ok:0, exists:0});
    }
  });
}
function onExists(s, m){
  const arr = s.existsWaiters && s.existsWaiters.get(m.path);
  if (arr){
    s.existsWaiters.delete(m.path);
    arr.forEach(fn=>fn(m));
  }
}
function statRemote(s, path){
  return new Promise((res)=>{
    if (!s.statWaiters) s.statWaiters = new Map();
    const arr = s.statWaiters.get(path) || [];
    arr.push(res);
    s.statWaiters.set(path, arr);
    if (!wsSend(s, {t:'stat', path})){
      s.statWaiters.delete(path);
      res({ok:0, exists:0, size:0});
    }
  });
}
function onStat(s, m){
  const arr = s.statWaiters && s.statWaiters.get(m.path);
  if (arr){
    s.statWaiters.delete(m.path);
    arr.forEach(fn=>fn(m));
  }
}
function promoteRemote(s, from, to){
  return new Promise((res)=>{
    if (!s.promoteWaiters) s.promoteWaiters = new Map();
    s.promoteWaiters.set(from, res);
    if (!wsSend(s, {t:'promote', from, to})){
      s.promoteWaiters.delete(from);
      res({ok:0, msg:'连接已断开'});
    }
  });
}
function onPromoted(s, m){
  const w = s.promoteWaiters && s.promoteWaiters.get(m.from);
  if (w){ s.promoteWaiters.delete(m.from); w(m); }
}
function askUploadConflict(name, isDir){
  return new Promise((res)=>{
    uploadConflictResolver = res;
    if (el.upConflictText) el.upConflictText.textContent =
      isDir ? `目标位置已存在同名文件夹“${name}”` : `目标目录中已有同名文件“${name}”`;
    if (el.upConflictSub) el.upConflictSub.textContent = isDir
      ? '文件夹不能被同名文件覆盖，请选择跳过或取消上传。'
      : '覆盖会先上传到临时文件，完整传完后才会替换原文件。';
    if (el.upConflictOverwrite) el.upConflictOverwrite.style.display = isDir ? 'none' : '';
    if (el.upConflictModal) popShow(el.upConflictModal);
  });
}
function resolveUploadConflict(choice){
  const fn = uploadConflictResolver;
  uploadConflictResolver = null;
  if (el.upConflictModal) popHide(el.upConflictModal);
  if (fn) fn(choice);
}
[el.upConflictCancel, el.upConflictSkip, el.upConflictOverwrite].forEach((btn, i)=>{
  if (!btn) return;
  btn.addEventListener('click', ()=>{
    resolveUploadConflict(i === 0 ? 'cancel' : (i === 1 ? 'skip' : 'overwrite'));
  });
});
if (el.upConflictModal){
  el.upConflictModal.addEventListener('pointerdown', (e)=>{
    if (e.target === el.upConflictModal) resolveUploadConflict('cancel');
  });
}

async function uploadOneFile(s, f, dir, tr){
  const target = joinPath(dir, f.name);
  const tmp = uploadStableTempPath(dir, f.name, f.size || 0);
  tr.tmpPath = tmp;
  tr.path = target;
  tr.owner = s;
  tr.destDir = dir;
  tr.srcFile = f;
  tr.canceled = false;
  tr.paused = false;
  let offset = 0;
  if (f.size){
    const st = await statRemote(s, tmp);
    if (st && st.ok !== 0 && st.exists){
      const sz = Number(st.size) || 0;
      if (sz > 0 && sz <= f.size) offset = sz;
    }
  }
  if (offset > 0 && offset < f.size){
    tr.bytes = offset;
    tr.pct = Math.round(offset / f.size * 100);
    toast(`续传上传：${f.name} 从 ${fmtBytes(offset)} 继续`, 'ok');
  }
  let finalOk = false;
  if (!f.size){
    const r = await sendPutChunk(s, tmp, '', 1, 1);
    finalOk = !!(r && r.ok) && !tr.canceled && !s.closed;
  } else if (offset >= f.size){
    finalOk = !tr.canceled && !s.closed;
  } else {
    let off = offset, ok = true, acked = offset;
    const inflight = [];
    const chunk = xferRate() > 0 ? XFER_LIMIT_CHUNK : UP_CHUNK;
    let nextB64 = blobToB64(f.slice(off, Math.min(f.size, off + chunk)));
    while (off < f.size){
      if (tr.canceled || tr.paused || s.closed){ ok = false; break; }
      const end = Math.min(f.size, off + chunk);
      const b64 = await nextB64;
      if (tr.canceled || tr.paused || s.closed){ ok = false; break; }
      if (end < f.size)
        nextB64 = blobToB64(f.slice(end, Math.min(f.size, end + chunk)));
      if (!(await xferPaceWait(end - off, tr, s))){ ok = false; break; }
      inflight.push({ p: sendPutChunk(s, tmp, b64, off === 0, end >= f.size), n: end - off });
      off = end;
      const maxFlight = xferRate() > 0 ? 1 : 4;
      if (inflight.length >= maxFlight){
        const it = inflight.shift();
        const r = await it.p;
        if (tr.canceled || s.closed || !r || !r.ok){ ok = false; break; }
        acked += it.n;
        updateTransfer(tr, acked / f.size * 100, acked);
      }
    }
    while (ok && inflight.length){
      const it = inflight.shift();
      const r = await it.p;
      if (tr.canceled || s.closed || !r || !r.ok){ ok = false; break; }
      acked += it.n;
      updateTransfer(tr, acked / f.size * 100, acked);
    }
    if (!ok) await Promise.allSettled(inflight.map(x=>x.p));
    finalOk = ok && !tr.canceled && !s.closed;
  }
  if (finalOk){
    const pr = await promoteRemote(s, tmp, target);
    if (pr && pr.ok){
      finishTransfer(tr, true, {dir});
      return {done:true};
    }
    finishTransfer(tr, false, {msg:(pr && pr.msg) || '替换目标失败'});
    tr.resumable = false;
    wsSend(s, {t:'cancelxfer', id:tr.id, kind:'upload', path:tmp});
    return {failed:true};
  }
  if (tr.status === 'running'){
    finishTransfer(tr, false, {msg:s.closed ? '会话已断开' : '已暂停，可点击继续'});
  }
  if (tr.canceled || tr.paused){
    tr.resumable = true;
    tr.paused = true;
  } else {
    tr.resumable = true;
  }
  wsSend(s, {t:'cancelxfer', id:tr.id, kind:'upload', path:tmp});
  return {canceled:!!(tr.canceled || tr.paused), failed:true};
}
async function uploadFiles(list, targetDir){
  const s = active;
  const files = Array.from(list || []);
  if (!files.length) return;
  if (!s || s.mode !== 'live' || s.closed){ toast('请先连接服务器', 'err'); return; }
  const dir = targetDir || s.cwd;
  let done = 0, failed = 0, skipped = 0, canceled = false;

  for (let i=0;i<files.length;i++){
    if (s.closed || !sessions.includes(s) || s.mode !== 'live'){ canceled = true; break; }
    const f = files[i];
    const target = joinPath(dir, f.name);
    const ex = await checkRemoteExists(s, target);
    if (s.closed || !sessions.includes(s)){ canceled = true; break; }
    if (ex && ex.exists){
      const choice = await askUploadConflict(f.name, !!ex.dir);
      if (!sessions.includes(s) || s.closed){ canceled = true; break; }
      if (choice === 'cancel'){ canceled = true; break; }
      if (choice === 'skip' || ex.dir){ skipped++; continue; }
    }
    const tr = beginTransfer(s, 'upload', f.name, target, f.size || 0);
    tr.destDir = dir;
    tr.srcFile = f;
    const res = await uploadOneFile(s, f, dir, tr);
    if (res && res.done) done++;
    else if (res && res.canceled){ canceled = true; break; }
    else failed++;
    if (tr.canceled || s.closed){ canceled = true; break; }
  }

  if (s.closed || !sessions.includes(s)) return;

  const parts = [];
  if (done) parts.push(`已上传 ${done} 个`);
  if (skipped) parts.push(`跳过 ${skipped} 个`);
  if (failed) parts.push(`失败 ${failed} 个`);
  if (canceled) parts.push('已暂停上传');
  toast(parts.length ? parts.join('，') : '没有文件上传', failed ? 'err' : 'ok');

  if (s === active && s.mode === 'live'){
    if (dir === s.cwd) wsSend(s, {t:'ls', path:s.cwd});
    if (s.treeLoaded) wsSend(s, {t:'tree', path:dir});
  }
}
function resumeTransfer(t){
  if (!t || t.status === 'running' || !t.resumable) return;
  const s = t.owner || active;
  if (!s || !sessions.includes(s) || s.closed || s.mode !== 'live'){
    toast('请先重新连接会话后再继续', 'err');
    return;
  }
  if (t.type === 'download'){
    const dest = t.dest || t.dir || computedDownloadDir(s);
    t.status = 'running';
    t.canceled = false;
    t.paused = false;
    t.resumable = false;
    t.msg = '';
    t.speed = 0;
    t.bpTs = Date.now();
    t.bpBytes = t.bytes || 0;
    t.startTs = Date.now();
    if (!wsSend(s, {t:t.isDir ? 'savedir' : 'savefile', id:t.id, path:t.path, dest, rate:xferRate()})){
      finishTransfer(t, false, {msg:'连接已断开'});
      toast('连接已断开', 'err');
      return;
    }
    t.dest = dest;
    renderTransferHistory();
    toast('继续下载：' + t.name, 'ok');
    return;
  }
  if (t.type === 'upload'){
    if (!t.srcFile){ toast('原文件已失效，请重新选择该文件上传以继续断点续传', 'err'); return; }
    if (!t.destDir){ toast('缺少上传目录，无法继续', 'err'); return; }
    t.status = 'running';
    t.canceled = false;
    t.paused = false;
    t.resumable = false;
    t.msg = '';
    t.speed = 0;
    t.bpTs = Date.now();
    t.bpBytes = t.bytes || 0;
    t.startTs = Date.now();
    renderTransferHistory();
    toast('继续上传：' + t.name, 'ok');
    uploadOneFile(s, t.srcFile, t.destDir, t).then(res=>{
      if (!sessions.includes(s) || s.closed) return;
      if (res && res.done){
        toast('上传完成：' + t.name, 'ok');
        if (s === active && s.mode === 'live'){
          if (t.destDir === s.cwd) wsSend(s, {t:'ls', path:s.cwd});
          if (s.treeLoaded) wsSend(s, {t:'tree', path:t.destDir});
        }
      } else if (res && !res.canceled){
        toast('上传失败：' + t.name, 'err');
      }
    });
  }
}

function sendPutChunk(s, path, b64, first, last){
  return new Promise((res)=>{
    if (!s.putWaiters) s.putWaiters = [];
    s.putWaiters.push(res);
    const sent = wsSend(s, {t:'put', path, b64, first:first ? 1 : 0, last:last ? 1 : 0});
    if (!sent){
      const i = s.putWaiters.indexOf(res);
      if (i >= 0) s.putWaiters.splice(i, 1);
      res({ok:0, msg:'连接已断开'});
    }
  });
}
function onPutChunk(s, m){
  const w = (s.putWaiters && s.putWaiters.shift());
  if (w) w(m);
}

 
const DL_BASE_KEY = 'sshlink.dl.base';
const DL_BYIP_KEY = 'sshlink.dl.byIp';
const DL_BYTIME_KEY = 'sshlink.dl.byTime';
const DL_ASK_KEY = 'sshlink.dl.ask';
let localInfo = { userprofile:'', downloads:'' };
let dlAskCb = null;

function boolCfg(key, def){
  const v = localStorage.getItem(key);
  return v === null ? def : v === '1';
}
function normalizeWinPath(p){
  let s = String(p || '').trim();
  const unc = /^[\\\/]{2}/.test(s);
  s = s.replace(/[\\\/]+/g, '\\');
  if (unc && !s.startsWith('\\\\')) s = '\\' + s;
  return s;
}
function appendLocalPath(dir, name){
  if (!dir) return String(name || '');
  return /[\\\/]$/.test(dir) ? dir + name : dir + '\\' + name;
}
function readDlCfg(){
  return {
    base: normalizeWinPath(localStorage.getItem(DL_BASE_KEY) || ''),
    byIp: boolCfg(DL_BYIP_KEY, true),
    byTime: boolCfg(DL_BYTIME_KEY, true),
    ask: boolCfg(DL_ASK_KEY, false)
  };
}
function saveDlCfg(cfg){
  localStorage.setItem(DL_BASE_KEY, normalizeWinPath(cfg.base || ''));
  localStorage.setItem(DL_BYIP_KEY, cfg.byIp ? '1' : '0');
  localStorage.setItem(DL_BYTIME_KEY, cfg.byTime ? '1' : '0');
  localStorage.setItem(DL_ASK_KEY, cfg.ask ? '1' : '0');
}
const PROXY_KEY = 'sshlink.proxy';
function readProxyCfg(){
  let p = {};
  try { p = JSON.parse(localStorage.getItem(PROXY_KEY) || '{}') || {}; } catch(e){ p = {}; }
  const type = (p.type === 'http' || p.type === 'socks5') ? p.type : 'none';
  const cfg = {
    type,
    host: String(p.host || '').trim(),
    port: Math.max(0, Math.min(65535, parseInt(p.port, 10) || 0)),
    user: String(p.user || ''),
    pass: p.passEnc ? decryptSavedPassword(p.passEnc) : String(p.pass || '')
  };
  if (p.pass && !p.passEnc && cfg.pass) saveProxyCfg(cfg);  
  return cfg;
}
function saveProxyCfg(cfg){
  const enc = cfg.pass ? protectSavedPassword(String(cfg.pass)) : '';
  localStorage.setItem(PROXY_KEY, JSON.stringify({
    type: cfg.type || 'none',
    host: String(cfg.host || '').trim(),
    port: parseInt(cfg.port, 10) || 0,
    user: String(cfg.user || ''),
    passEnc: enc
  }));
}
function proxyReady(cfg){
  return !!cfg && cfg.type !== 'none' && !!cfg.host && cfg.port >= 1 && cfg.port <= 65535;
}
function timestampNow(d){
  d = d || new Date();
  const p = v=>String(v).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth()+1)}${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}
function safeFolderName(v){
  const s = String(v || 'remote').replace(/[\\/:*?"<>|]/g, '_').trim();
  return s || 'remote';
}
function resolveDlBase(){
  const cfg = readDlCfg();
  let base = cfg.base || localInfo.downloads || '%USERPROFILE%\\Downloads';
  base = normalizeWinPath(base);
  if (!/^[A-Za-z]:\\?$/.test(base)) base = base.replace(/[\\\/]+$/, '');
  return base || '%USERPROFILE%\\Downloads';
}
function computedDownloadDir(s, stamp){
  const cfg = readDlCfg();
  let dir = resolveDlBase();
  if (cfg.byIp) dir = appendLocalPath(dir, safeFolderName(s && s.host ? s.host : 'remote'));
  if (cfg.byTime) dir = appendLocalPath(dir, stamp || timestampNow());
  return dir;
}
function updateDlPreview(){
  if (!el.dlPreview) return;
  const cfg = {
    base: el.dlBase ? el.dlBase.value : readDlCfg().base,
    byIp: el.dlByIp ? el.dlByIp.checked : readDlCfg().byIp,
    byTime: el.dlByTime ? el.dlByTime.checked : readDlCfg().byTime
  };
  let dir = normalizeWinPath(cfg.base || localInfo.downloads || '%USERPROFILE%\\Downloads');
  if (!/^[A-Za-z]:\\?$/.test(dir)) dir = dir.replace(/[\\\/]+$/, '');
  if (cfg.byIp) dir = appendLocalPath(dir, safeFolderName(active && active.host ? active.host : 'remote'));
  if (cfg.byTime) dir = appendLocalPath(dir, timestampNow());
  el.dlPreview.textContent = appendLocalPath(dir, '文件名');
}
function loadLocalInfo(){
  fetch('/localinfo', {cache:'no-store'}).then(r=>r.json()).then(d=>{
    localInfo = { userprofile:d.userprofile || '', downloads:normalizeWinPath(d.downloads || '') };
    if (!localStorage.getItem(DL_BASE_KEY) && el.dlBase) el.dlBase.value = localInfo.downloads;
    updateDlPreview();
  }).catch(()=>{});
}
 
const SHORTCUT_STORE_KEY = 'sshlink.shortcuts';
const SHORTCUT_DEFS = [
  { id:'copy',        name:'复制选中内容',     def:'Ctrl+C',       desc:'终端有选区时复制；无选区时 Ctrl+C 仍发送到会话' },
  { id:'paste',       name:'粘贴剪贴板',       def:'Ctrl+V',       desc:'SSH / 串口终端都可用，右键同样直接粘贴' },
  { id:'copyAll',     name:'复制全部终端内容', def:'Ctrl+Shift+C', desc:'不受选区限制，复制当前终端缓冲区' },
  { id:'find',        name:'在终端中查找',     def:'Ctrl+F',       desc:'打开终端搜索栏，Enter 下一个、Shift+Enter 上一个' },
  { id:'selectAll',   name:'全选终端内容',     def:'Ctrl+Shift+A', desc:'选中当前终端缓冲区' },
  { id:'clear',       name:'清屏',             def:'Ctrl+Shift+L', desc:'SSH 发送清屏；串口清空本地显示' },
  { id:'newSession',  name:'新建会话',         def:'Ctrl+N',       desc:'打开 SSH / 串口新建窗口' },
  { id:'closeSession',name:'关闭当前会话',     def:'Ctrl+Shift+W', desc:'关闭当前标签，不影响已保存配置' },
  { id:'nextSession', name:'下一个会话',       def:'Ctrl+Tab',     desc:'按标签顺序切换会话' },
  { id:'prevSession', name:'上一个会话',       def:'Ctrl+Shift+Tab', desc:'按标签顺序切换会话' }
];
const SHORTCUT_DEFAULTS = Object.fromEntries(SHORTCUT_DEFS.map(d=>[d.id, d.def]));
let shortcutCaptureId = '';
let shortcuts = {};
function normalizeShortcutText(v){
  return String(v || '').trim().replace(/\s+/g, '');
}
function loadShortcuts(){
  const out = Object.assign({}, SHORTCUT_DEFAULTS);
  try {
    const raw = JSON.parse(localStorage.getItem(SHORTCUT_STORE_KEY) || '{}');
    if (raw && typeof raw === 'object'){
      SHORTCUT_DEFS.forEach(d=>{
        const v = normalizeShortcutText(raw[d.id]);
        if (v) out[d.id] = v;
      });
    }
  } catch(e){}
  return out;
}
function saveShortcuts(){
  try { localStorage.setItem(SHORTCUT_STORE_KEY, JSON.stringify(shortcuts)); } catch(e){}
}
function shortcutKeyName(key){
  if (key === ' ') return 'Space';
  if (key === 'Escape') return 'Esc';
  if (key === 'ArrowUp') return '↑';
  if (key === 'ArrowDown') return '↓';
  if (key === 'ArrowLeft') return '←';
  if (key === 'ArrowRight') return '→';
  if (key.length === 1) return key.toUpperCase();
  return key;
}
function comboFromEvent(e){
  if (!e || ['Control','Shift','Alt','Meta'].includes(e.key)) return '';
  const mods = [];
  if (e.ctrlKey) mods.push('Ctrl');
  if (e.altKey) mods.push('Alt');
  if (e.shiftKey) mods.push('Shift');
  if (e.metaKey) mods.push('Win');
  const key = shortcutKeyName(String(e.key || ''));
  if (!key) return '';
  return mods.length ? mods.join('+') + '+' + key : key;
}
function shortcutIsSafe(combo){
  return /^(Ctrl|Alt|Shift|Win)(\+|$)/.test(combo) || /^F([1-9]|1[0-2])$/.test(combo);
}
function shortcutConflict(id, combo){
  return SHORTCUT_DEFS.find(d=>d.id !== id && shortcuts[d.id] === combo) || null;
}
function renderShortcutSettings(){
  if (!el.shortcutList) return;
  el.shortcutList.innerHTML = '';
  SHORTCUT_DEFS.forEach(def=>{
    const row = document.createElement('div');
    row.className = 'shortcut-row';
    const name = document.createElement('div');
    name.className = 'shortcut-name';
    name.innerHTML = '<b>' + def.name + '</b><span>' + def.desc + '</span>';
    const input = document.createElement('input');
    input.className = 'shortcut-input';
    input.readOnly = true;
    input.spellcheck = false;
    input.autocomplete = 'off';
    input.value = shortcuts[def.id] || def.def;
    input.title = '点击后按下新的组合键';
    input.addEventListener('focus', ()=>{
      shortcutCaptureId = def.id;
      input.dataset.old = input.value;
      input.value = '按下组合键…';
      input.classList.add('capturing');
    });
    input.addEventListener('blur', ()=>{
      input.classList.remove('capturing');
      if (shortcutCaptureId === def.id) shortcutCaptureId = '';
      input.value = shortcuts[def.id] || def.def;
    });
    input.addEventListener('keydown', (e)=>{
      if (e.key === 'Escape'){
        e.preventDefault(); e.stopPropagation();
        input.value = shortcuts[def.id] || def.def;
        input.blur();
        return;
      }
      if (e.key === 'Backspace' || e.key === 'Delete'){
        e.preventDefault(); e.stopPropagation();
        shortcuts[def.id] = def.def;
        saveShortcuts();
        input.value = def.def;
        input.blur();
        toast('已恢复「' + def.name + '」默认快捷键', 'ok');
        return;
      }
      const combo = comboFromEvent(e);
      if (!combo) return;
      e.preventDefault(); e.stopPropagation();
      if (!shortcutIsSafe(combo)){
        toast('快捷键需包含 Ctrl / Alt / Shift，或使用 F1–F12', 'err');
        return;
      }
      const conflict = shortcutConflict(def.id, combo);
      if (conflict){
        toast('该组合已被「' + conflict.name + '」使用', 'err');
        return;
      }
      shortcuts[def.id] = combo;
      saveShortcuts();
      input.value = combo;
      input.blur();
      toast('已更新「' + def.name + '」：' + combo, 'ok');
    });
    row.appendChild(name);
    row.appendChild(input);
    el.shortcutList.appendChild(row);
  });
}
if (el.shortcutReset) el.shortcutReset.addEventListener('click', ()=>{
  shortcuts = Object.assign({}, SHORTCUT_DEFAULTS);
  saveShortcuts();
  renderShortcutSettings();
  toast('已恢复全部默认快捷键', 'ok');
});
shortcuts = loadShortcuts();
renderShortcutSettings();

 
let termFindState = { term:null, query:'', lines:[], hits:[], index:-1 };
function activeTermSession(){
  if (!active) return null;
  if (isInnerSerial(active) && active.serialPane) return active.serialPane;
  return active;
}
function termFindReset(term){
  termFindState.term = term || null;
  termFindState.query = '';
  termFindState.lines = [];
  termFindState.hits = [];
  termFindState.index = -1;
  if (el.termFindCount) el.termFindCount.textContent = '0/0';
}
function termFindCollect(term){
  const lines = [];
  try {
    const buf = term.buffer.active;
    for (let i = 0; i < buf.length; i++){
      const line = buf.getLine(i);
      lines.push(line ? line.translateToString(true) : '');
    }
  } catch(e){}
  return lines;
}
function termFindSearch(keepIndex){
  const s = activeTermSession();
  const term = s && s.term;
  if (!term || el.termFind.hidden) return;
  const q = String(el.termFindInput.value || '');
  termFindState.term = term;
  termFindState.query = q;
  termFindState.lines = q ? termFindCollect(term) : [];
  const needle = q.toLowerCase();
  termFindState.hits = needle
    ? termFindState.lines.map((line, i)=>line.toLowerCase().includes(needle) ? i : -1).filter(i=>i >= 0)
    : [];
  if (!keepIndex) termFindState.index = termFindState.hits.length ? 0 : -1;
  if (termFindState.index >= termFindState.hits.length) termFindState.index = termFindState.hits.length ? 0 : -1;
  if (el.termFindCount){
    el.termFindCount.textContent = termFindState.hits.length
      ? (Math.max(0, termFindState.index) + 1) + '/' + termFindState.hits.length
      : '0/0';
  }
  if (termFindState.index >= 0) termFindJump(0);
}
function termFindJump(step){
  const term = termFindState.term;
  if (!term || !termFindState.hits.length) return;
  const n = termFindState.hits.length;
  termFindState.index = (termFindState.index + step + n) % n;
  const line = termFindState.hits[termFindState.index];
  try {
    term.scrollToLine(line);
    term.select(0, line, Math.max(1, term.cols || 80));
  } catch(e){}
  if (el.termFindCount) el.termFindCount.textContent = (termFindState.index + 1) + '/' + n;
}
function openTermFind(){
  const s = activeTermSession();
  if (!s || !s.term){ toast('当前没有可查找的终端', 'err'); return; }
  el.termFind.hidden = false;
  if (!el.termFindInput.value) termFindReset(s.term);
  el.termFindInput.focus();
  el.termFindInput.select();
  if (el.termFindInput.value) termFindSearch(false);
}
function closeTermFind(){
  if (!el.termFind) return;
  const term = termFindState.term;
  el.termFind.hidden = true;
  el.termFindInput.value = '';
  termFindReset(null);
  try { if (term) term.clearSelection(); } catch(e){}
  const s = activeTermSession();
  if (s && s.term) { try { s.term.focus(); } catch(e){} }
}
if (el.termFindInput){
  el.termFindInput.addEventListener('input', ()=>termFindSearch(false));
  el.termFindInput.addEventListener('keydown', (e)=>{
    if (e.key === 'Enter'){ e.preventDefault(); termFindJump(e.shiftKey ? -1 : 1); }
    else if (e.key === 'Escape'){ e.preventDefault(); closeTermFind(); }
  });
  el.termFindPrev.addEventListener('click', ()=>termFindJump(-1));
  el.termFindNext.addEventListener('click', ()=>termFindJump(1));
  el.termFindClose.addEventListener('click', ()=>closeTermFind());
}

 
function shortcutTermOwner(target){
  if (!active || !target) return null;
  if (active.termEl && active.termEl.contains(target)) return active;
  if (isInnerSerial(active) && active.serialPane && active.serialPane.termEl &&
      active.serialPane.termEl.contains(target)) return active.serialPane;
  return null;
}
function shortcutTargetEditable(target){
  return !!(target && target.closest && target.closest('input,textarea,select,[contenteditable="true"]'));
}
function runShortcutAction(id, e, owner){
  const s = owner || active;
  if (!s) return false;
  if (id === 'copy'){
    const t = s.term;
    if (!t) return false;
    if (t.hasSelection && t.hasSelection()){
      copyTermContent(t, {mode:'selection'});
      return true;
    }
    return false;
  }
  if (id === 'paste'){
    if (!s.term) return false;
    pasteClipboardToTerm(s);
    return true;
  }
  if (id === 'copyAll'){
    copyTermContent(s.term, {mode:'auto'});
    return true;
  }
  if (id === 'find'){
    openTermFind();
    return true;
  }
  if (id === 'selectAll'){
    if (s.term) s.term.selectAll();
    return true;
  }
  if (id === 'clear'){
    if (!s.term) return false;
    if (s.kind === 'serial') { try { s.term.clear(); } catch(err){} }
    else onTermData(s, '\x0c');
    return true;
  }
  if (id === 'newSession'){
    openSessionModal(-1);
    return true;
  }
  if (id === 'closeSession'){
    closeSession(s);
    return true;
  }
  if (id === 'nextSession' || id === 'prevSession'){
    if (!sessions.length) return true;
    const idx = sessions.indexOf(active);
    const step = id === 'nextSession' ? 1 : -1;
    const next = sessions[(idx + step + sessions.length) % sessions.length];
    if (next) activateSession(next);
    return true;
  }
  return false;
}
document.addEventListener('keydown', (e)=>{
  if (shortcutCaptureId) return;
  if (e.defaultPrevented) return;
   
  if (document.querySelector('.modal:not([hidden])')) return;
  const target = e.target;
  const owner = shortcutTermOwner(target);
  const editable = shortcutTargetEditable(target);
  const combo = comboFromEvent(e);
  if (!combo) return;
   
  if (owner && owner.kind === 'serial' && owner.mode === 'live' &&
      e.ctrlKey && !e.altKey && !e.metaKey && !e.shiftKey &&
      String(e.key || '').toLowerCase() === 'c' &&
      !(owner.term && owner.term.hasSelection && owner.term.hasSelection())){
    e.preventDefault(); e.stopPropagation();
    onTermData(owner, '\x03');
    return;
  }
  const id = SHORTCUT_DEFS.find(d=>shortcuts[d.id] === combo)?.id;
  if (!id) return;
  if (owner){
    if (runShortcutAction(id, e, owner)){
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    if (id === 'copy') return;  
  }
   
  if (editable && !owner) return;
  if (runShortcutAction(id, e, active)){
    e.preventDefault();
    e.stopPropagation();
  }
}, true);
let settingsPane = 'system';
function switchSettingsPane(name){
  const panes = document.querySelectorAll('.settings-pane');
  const tabs = document.querySelectorAll('.settings-tab:not(.sess-mode-tab):not(.manage-tab)');
  if (!panes.length || !tabs.length) return;
  const has = [...panes].some(p=>p.dataset.pane === name);
  settingsPane = has ? name : 'system';
  panes.forEach(p=>{ p.hidden = p.dataset.pane !== settingsPane; p.classList.toggle('active', p.dataset.pane === settingsPane); });
  tabs.forEach(t=>t.classList.toggle('active', t.dataset.pane === settingsPane));
  const foot = document.getElementById('settingsFoot');
  if (foot) foot.hidden = settingsPane === 'backup' || settingsPane === 'about' || settingsPane === 'shortcuts';
  const body = document.querySelector('.settings-body');
  if (body) body.scrollTop = 0;
  if (settingsPane === 'api' && typeof apiLoadConfig === 'function'){
    apiLoadConfig().then(()=>{
      if (settingsPane === 'api'){
        settingsApiBase = settingsApiSnapshot();
        syncSettingsSaveState();
      }
    });
  }
}
document.querySelectorAll('.settings-tab:not(.sess-mode-tab):not(.manage-tab)').forEach(t=>{
  t.addEventListener('click', ()=> switchSettingsPane(t.dataset.pane));
});
function syncProxyTypeChoice(value, fillPort){
  const v = (value === 'http' || value === 'socks5') ? value : 'none';
  el.proxyType.value = v;
  document.querySelectorAll('input[name="proxyTypeChoice"]').forEach(r=>{ r.checked = r.value === v; });
  if (fillPort){
    const cur = parseInt(el.proxyPort.value, 10) || 0;
    if (!cur) el.proxyPort.value = v === 'socks5' ? 1080 : (v === 'http' ? 8080 : '');
  }
}
let settingsCoreBase = null;
let settingsApiBase = null;
function settingsCoreSnapshot(){
  const sortChoice = document.querySelector('input[name="cardSortChoice"]:checked');
  return JSON.stringify({
    base: normalizeWinPath(el.dlBase.value),
    byIp: !!el.dlByIp.checked,
    byTime: !!el.dlByTime.checked,
    ask: !!el.dlAskCfg.checked,
    proxyType: String(el.proxyType.value || ''),
    proxyHost: String(el.proxyHost.value || '').trim(),
    proxyPort: String(el.proxyPort.value || '').trim(),
    proxyUser: String(el.proxyUser.value || '').trim(),
    proxyPass: String(el.proxyPass.value || ''),
    hist: el.chkHist ? !!el.chkHist.checked : false,
    sort: sortChoice ? sortChoice.value : 'custom'
  });
}
function settingsApiSnapshot(){
  const box = document.querySelector('#dlModal .settings-pane[data-pane="api"]');
  if (!box) return '';
  return JSON.stringify(Array.from(box.querySelectorAll('input')).map(i=>({id:i.id, checked:!!i.checked})));
}
function syncSettingsSaveState(){
  if (!el.dlSave || settingsCoreBase === null) return;
  const dirty = settingsCoreSnapshot() !== settingsCoreBase ||
    (settingsPane === 'api' && settingsApiBase !== null && settingsApiSnapshot() !== settingsApiBase);
  markSaveButton(el.dlSave, dirty);
}
function openSettings(pane){
  syncTermFontSizeUI();
  const cfg = readDlCfg();
  const px = readProxyCfg();
  el.dlBase.value = normalizeWinPath(cfg.base || localInfo.downloads || '');
  el.dlByIp.checked = cfg.byIp;
  el.dlByTime.checked = cfg.byTime;
  el.dlAskCfg.checked = cfg.ask;
  syncProxyTypeChoice(px.type, false);
  el.proxyHost.value = px.host;
  el.proxyPort.value = px.port || '';
  el.proxyUser.value = px.user;
  setPassVisible(el.proxyPassEye, el.proxyPass, false);
  el.proxyPass.value = px.pass;
  if (el.chkHist) el.chkHist.checked = (localStorage.getItem(HIST_SHOW_KEY) !== '0');
  const sortMode = readCardSort();
  document.querySelectorAll('input[name="cardSortChoice"]').forEach(r=>{
    r.checked = (r.value === sortMode);
  });
  updateDlPreview();
  renderBackupStatus();
  syncThemeChoices();
  syncAccentUi();
  syncRadiusUi();
  syncDensityUi();
  syncTermCursorUi();
  syncLanguageUi();
  updateWallpaperUi();
  switchSettingsPane(pane || settingsPane);
  settingsCoreBase = settingsCoreSnapshot();
  settingsApiBase = null;
  syncSettingsSaveState();
  popShow(el.dlModal);
}
function closeDlSettings(){ popHide(el.dlModal); }
function closeDlAsk(){
  popHide(el.dlAskModal);
  dlAskCb = null;
}
function askDownloadDir(dir, filename, cb){
  el.dlAskName.textContent = filename;
  el.dlAskPath.value = dir || '';
  dlAskCb = cb;
  popShow(el.dlAskModal);
  setTimeout(()=>{ el.dlAskPath.focus(); try { el.dlAskPath.setSelectionRange(0, 0); el.dlAskPath.scrollLeft = 0; } catch(e){} }, 40);
}
el.btnSettings.addEventListener('click', ()=>openSettings());
el.dlModal.addEventListener('input', syncSettingsSaveState);
el.dlModal.addEventListener('change', syncSettingsSaveState);

async function clearLocalWebViewData(){
  try { localStorage.clear(); } catch(e){}
  try { sessionStorage.clear(); } catch(e){}
  try {
    if (window.indexedDB && indexedDB.databases){
      const dbs = await indexedDB.databases();
      await Promise.all(dbs.map(d=>new Promise(resolve=>{
        if (!d || !d.name){ resolve(); return; }
        const req = indexedDB.deleteDatabase(d.name);
        req.onsuccess = req.onerror = req.onblocked = ()=>resolve();
      })));
    }
  } catch(e){}
  try {
    if (window.caches){
      const keys = await caches.keys();
      await Promise.all(keys.map(k=>caches.delete(k)));
    }
  } catch(e){}
}
function resetWebViewData(){
  showConfirm({
    title:'初始化 ONLYLINK',
    text:'将清空本机保存的会话卡片、设置、密码校验和缓存，并重新加载界面。',
    sub:'此操作不可恢复，建议先在「备份」中导出备份。程序文件和日志不会被删除。',
    okText:'初始化',
    danger:true,
    onOk: async ()=>{
      let hostStarted = false;
      try {
        const r = await fetch('/win/reset-webview', {cache:'no-store'});
        const j = await r.json().catch(()=>({}));
        hostStarted = !!(j && j.ok);
      } catch(e){}
      if (hostStarted){
        toast('正在清空本地数据…');
        setTimeout(()=>{
          try { localStorage.clear(); sessionStorage.clear(); } catch(e){}
          location.reload();
        }, 2400);
        return;
      }
      await clearLocalWebViewData();
      location.reload();
    }
  });
}
if (el.btnResetWebView) el.btnResetWebView.addEventListener('click', resetWebViewData);
el.dlX.addEventListener('click', closeDlSettings);
async function pickLocalFile(init){
  try {
    const q = normalizeWinPath(init || '');
    const r = await fetch('/pickfile?init=' + encodeURIComponent(q), {cache:'no-store'});
    const j = await r.json();
    return j.path || '';
  } catch(e) {
    toast('打开文件选择框失败', 'err');
    return '';
  }
}
async function pickFolderInto(input, button){
  if (!input) return;
  const old = button.textContent;
  button.disabled = true;
  button.textContent = '选择中…';
  try {
    const init = normalizeWinPath(input.value || localInfo.downloads || '');
    const r = await fetch('/pickfolder?init=' + encodeURIComponent(init), {cache:'no-store'});
    const j = await r.json();
    if (j.path){
      input.value = normalizeWinPath(j.path);
      if (input === el.dlBase){ updateDlPreview(); syncSettingsSaveState(); }
    }
  } catch(e) {
    toast('打开文件夹选择框失败', 'err');
  } finally {
    button.disabled = false;
    button.textContent = old;
  }
}
el.dlBrowse.addEventListener('click', ()=>pickFolderInto(el.dlBase, el.dlBrowse));
el.dlAskBrowse.addEventListener('click', ()=>pickFolderInto(el.dlAskPath, el.dlAskBrowse));
el.dlReset.addEventListener('click', ()=>{
  el.dlBase.value = normalizeWinPath(localInfo.downloads || '');
  updateDlPreview();
  syncSettingsSaveState();
});
[el.dlBase, el.dlByIp, el.dlByTime].forEach(x=>{
  x.addEventListener('input', updateDlPreview);
  x.addEventListener('change', updateDlPreview);
});
el.dlBase.addEventListener('blur', ()=>{
  el.dlBase.value = normalizeWinPath(el.dlBase.value);
  updateDlPreview();
  syncSettingsSaveState();
});
el.dlSave.addEventListener('click', async ()=>{
  const base = normalizeWinPath(el.dlBase.value);
  if (base && !/^%[^%]+%/.test(base) && !/^[A-Za-z]:[\\/]/.test(base) && !/^\\\\/.test(base)){
    toast('请填写完整的本机路径，例如 C:\\Users\\你的用户名\\Downloads', 'err');
    el.dlBase.focus();
    return;
  }
  const ptype = el.proxyType.value;
  const phost = el.proxyHost.value.trim();
  const pport = parseInt(el.proxyPort.value, 10) || 0;
  if (ptype !== 'none'){
    if (!phost){ toast('请填写代理服务器地址', 'err'); el.proxyHost.focus(); return; }
    if (!(pport >= 1 && pport <= 65535)){ toast('代理端口应为 1–65535', 'err'); el.proxyPort.focus(); return; }
  }
  saveProxyCfg({ type:ptype, host:phost, port:pport,
    user:el.proxyUser.value.trim(), pass:el.proxyPass.value });
  saveDlCfg({ base, byIp:el.dlByIp.checked, byTime:el.dlByTime.checked, ask:el.dlAskCfg.checked });
  if (el.chkHist) applyHistVisible(el.chkHist.checked);
  const sortChoice = document.querySelector('input[name="cardSortChoice"]:checked');
  setCardSort(sortChoice ? sortChoice.value : 'custom');
  if (settingsPane === 'api' && typeof apiSaveConfig === 'function') await apiSaveConfig();
  closeDlSettings();
  updateDlPreview();
  toast('设置已保存', 'ok');
});
document.querySelectorAll('input[name="proxyTypeChoice"]').forEach(r=>{
  r.addEventListener('change', ()=>{ if (r.checked) syncProxyTypeChoice(r.value, true); });
});
async function testProxyForm(){
  const ptype = el.proxyType.value;
  const phost = el.proxyHost.value.trim();
  const pport = parseInt(el.proxyPort.value, 10) || 0;
  if (ptype === 'none'){ toast('当前未启用代理', 'err'); return; }
  if (!phost){ toast('请填写代理服务器地址', 'err'); el.proxyHost.focus(); return; }
  if (!(pport >= 1 && pport <= 65535)){ toast('代理端口应为 1–65535', 'err'); el.proxyPort.focus(); return; }
  const label = el.proxyTest.textContent;
  el.proxyTest.disabled = true;
  el.proxyTest.textContent = '测试中…';
  try {
    const qs = new URLSearchParams({
      type: ptype, host: phost, port: String(pport),
      user: el.proxyUser.value.trim(), pass: el.proxyPass.value
    });
    const r = await fetch('/testproxy?' + qs.toString(), {cache:'no-store'});
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const j = await r.json();
    toast(j.msg || (j.ok ? '代理已连通' : '代理连接失败'), j.ok ? 'ok' : 'err');
  } catch(e){
    toast('代理测试失败：' + (e && e.message ? e.message : '无法连接本机服务'), 'err');
  } finally {
    el.proxyTest.disabled = false;
    el.proxyTest.textContent = label;
  }
}
el.proxyTest.addEventListener('click', testProxyForm);
el.dlAskX.addEventListener('click', closeDlAsk);
el.dlAskCancel.addEventListener('click', closeDlAsk);
el.dlAskOk.addEventListener('click', ()=>{
  const cb = dlAskCb;
  const dir = el.dlAskPath.value.trim();
  closeDlAsk();
  if (cb) cb(dir);
});
el.dlAskPath.addEventListener('keydown', (e)=>{
  if (e.key === 'Enter'){ e.preventDefault(); el.dlAskOk.click(); }
});

function sendDownload(s, path, dest, isDir){
  const tr = beginTransfer(s, 'download', baseName(path), path, 0);
  tr.isDir = !!isDir;
  tr.dest = dest;
  tr.owner = s;
  if (!wsSend(s, {t:isDir ? 'savedir' : 'savefile', id:tr.id, path, dest, rate:xferRate()})){
    finishTransfer(tr, false, {msg:'连接已断开'});
    toast('连接已断开', 'err');
    return;
  }
}
function downloadPath(s, path, isDir){
  if (!s || s.mode !== 'live'){ toast('请先连接服务器', 'err'); return; }
  const cfg = readDlCfg();
  const dir = computedDownloadDir(s);
  if (cfg.ask){
    askDownloadDir(dir, baseName(path), (chosen)=>{
      sendDownload(s, path, chosen || dir, isDir);
    });
  } else {
    sendDownload(s, path, dir, isDir);
  }
}
function onDownload(s, m){
  finishDownloadByPath(s, m.path, !!m.ok, m);
  if (!m.ok){ toast(m.msg || '下载失败', 'err'); return; }
  if (m.trunc){ toast('文件超过 8MB，仅下载前 8MB：' + baseName(m.path), 'err'); }
  const bytes = b64ToBytes(m.b || '');
  const blob = new Blob([bytes], {type:'application/octet-stream'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = baseName(m.path || 'download.bin');
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=> URL.revokeObjectURL(url), 4000);
  if (!m.trunc) toast('已下载 ' + baseName(m.path) + ' · ' + fmtBytes(bytes.length), 'ok');
}

 
el.btnUpload.addEventListener('click', ()=>{
  if (!active || active.mode !== 'live'){ toast('请先连接服务器', 'err'); return; }
  pendingUploadDir = null;
  el.fileUp.click();
});
el.fileUp.addEventListener('change', ()=>{
  const dir = pendingUploadDir;
  pendingUploadDir = null;
  uploadFiles(el.fileUp.files, dir);
  el.fileUp.value = '';
});

(function bindDrop(){
  const sc = el.fileScroll;
  if (!sc) return;
  let depth = 0;
  sc.addEventListener('dragenter', (e)=>{
    e.preventDefault(); depth++; sc.classList.add('dragging');
  });
  sc.addEventListener('dragover', (e)=>{ e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; });
  sc.addEventListener('dragleave', (e)=>{
    e.preventDefault(); depth = Math.max(0, depth - 1);
    if (depth === 0) sc.classList.remove('dragging');
  });
  sc.addEventListener('drop', (e)=>{
    e.preventDefault(); depth = 0;
    sc.classList.remove('dragging');
    if (e.dataTransfer.files && e.dataTransfer.files.length) uploadFiles(e.dataTransfer.files);
  });
})();

 
(function bindFileScrollCaps(){
  const sc = el.fileScroll;
  const up = document.getElementById('fileScrollTop');
  const down = document.getElementById('fileScrollEnd');
  if (!sc || !up || !down) return;
  const sync = ()=>{
    const more = sc.scrollHeight > sc.clientHeight + 1;
    up.hidden = !more;
    down.hidden = !more;
  };
  up.addEventListener('click', ()=> sc.scrollTo({top:0, behavior:'smooth'}));
  down.addEventListener('click', ()=> sc.scrollTo({top:sc.scrollHeight, behavior:'smooth'}));
  sc.addEventListener('scroll', sync, {passive:true});
  if (el.fileBody) new MutationObserver(sync).observe(el.fileBody, {childList:true});
  window.addEventListener('resize', sync);
  sync();
})();

(function bindSshProcScrollCaps(){
  const panel = document.querySelector('.side-col > .panel-proc');
  const sc = panel && panel.querySelector('.proc-scroll');
  const body = document.getElementById('procBody');
  const up = document.getElementById('sshProcCapTop');
  const down = document.getElementById('sshProcCapEnd');
  if (!panel || !sc || !up || !down) return;
  const sync = ()=>{
    const more = sc.scrollHeight > sc.clientHeight + 1;
    if (up.hidden !== !more) up.hidden = !more;
    if (down.hidden !== !more) down.hidden = !more;
  };
  up.addEventListener('click', ()=> sc.scrollTo({top:0, behavior:'smooth'}));
  down.addEventListener('click', ()=> sc.scrollTo({top:sc.scrollHeight, behavior:'smooth'}));
  sc.addEventListener('scroll', sync, {passive:true});
  if (body) new MutationObserver(sync).observe(body, {childList:true, subtree:true});
  window.addEventListener('resize', sync);
  setInterval(sync, 500);
  sync();
})();



let ctxTarget = null;
let fileClip = null;

function hideCtxMenu(){ popHide(el.ctxMenu); }
function ctxItem(act, label, key, danger){
  return `<div class="ctx-item${danger ? ' danger' : ''}" data-act="${act}">${label}${key ? `<span class="k">${key}</span>` : ''}</div>`;
}
function showCtxMenu(x, y, s, tr){
  const isDir = tr.dataset.type === 'd';
  const path = tr.dataset.path;
  if (!path) return;
  ctxTarget = { sess:s, tr, path, isDir, isTree:tr.classList.contains('node-row') };
  let html = `<div class="ctx-title">${esc(baseName(path))}</div>`;
  html += ctxItem('refresh', '刷新');
  html += '<div class="ctx-sep"></div>';
  html += ctxItem('open', isDir ? '打开' : '编辑');
  html += '<div class="ctx-sep"></div>';
  html += ctxItem('download', '下载');
  if (isDir) html += ctxItem('upload', '上传');
  html += ctxItem('backup', '备份');
  if (/\.bak$/.test(path)) html += ctxItem('restore', '还原');
  html += '<div class="ctx-sep"></div>';
  html += ctxItem('copy', '复制');
  if (isDir && fileClip) html += ctxItem('paste', '粘贴');
  html += ctxItem('duplicate', '创建副本');
  html += ctxItem('rename', '重命名');
  if (isDir){
    html += '<div class="ctx-sep"></div>';
    html += ctxItem('mkdir', '新建目录');
    html += ctxItem('newFile', '新建文件');
  }
  html += '<div class="ctx-sep"></div>';
  html += ctxItem('copyPath', '复制路径');
  html += ctxItem('props', '属性');
  html += '<div class="ctx-sep"></div>';
  html += ctxItem('delete', '删除', '', true);
  el.ctxMenu.innerHTML = html;
  popShow(el.ctxMenu);
  const w = el.ctxMenu.offsetWidth, h = el.ctxMenu.offsetHeight;
  el.ctxMenu.style.left = Math.min(x, window.innerWidth - w - 8) + 'px';
  el.ctxMenu.style.top = Math.min(y, window.innerHeight - h - 8) + 'px';
}
el.ctxMenu.addEventListener('click', (e)=>{
  const it = e.target.closest('.ctx-item');
  if (!it) return;
  const act = it.dataset.act;
  const c = ctxTarget;
  hideCtxMenu();
  if (!c) return;
  if (c.term){
    if (act === 'termCopySel') copyTermContent(c.term, {mode:'selection', serial:c.serial});
    else if (act === 'termCopyAll') copyTermContent(c.term, {mode:'all', serial:c.serial});
    else if (act === 'termSelectAll'){
      try { c.term.selectAll(); c.term.focus(); } catch(e){}
    }
    return;
  }
  if (c.proc){
    if (act === 'copypid'){
      const pid = String(c.proc.pid);
      copyText(pid, '已复制 PID ' + pid);
    } else if (act === 'kill'){
      showConfirm({
        title:'终止进程',
        text:`PID ${c.proc.pid} 将被结束，是否继续？`,
        sub:c.proc.cmd || '',
        okText:'终止进程',
        onOk:()=>{
          wsSend(c.sess, {t:'kill', pid:c.proc.pid});
          toast('正在终止进程 ' + c.proc.pid + '…', 'ok');
        }
      });
    }
    return;
  }
  if (act === 'open'){
    if (c.isDir) lsPath(c.sess, c.path, {manual:true});
    else openEditor(c.sess, c.path);
  } else if (act === 'copyPath'){
    copyText(c.path, '已复制路径');
  } else if (act === 'download'){
    downloadPath(c.sess, c.path, c.isDir);
  } else if (act === 'backup'){
    doBackup(c.sess, c.path, c.isDir);
  } else if (act === 'restore'){
    doRestore(c.sess, c.path, c.isDir);
  } else if (act === 'duplicate'){
    doDuplicate(c.sess, c.path, c.isDir);
  } else if (act === 'rename'){
    openRename(c.sess, c.path);
  } else if (act === 'copy'){
    fileClip = { path:c.path, isDir:c.isDir };
    toast('已复制 ' + baseName(c.path) + '（在目标目录右键选择粘贴）', 'ok');
  } else if (act === 'paste'){
    doPaste(c.sess, c.isDir ? c.path : dirName(c.path));
  } else if (act === 'props'){
    openProps(c.sess, c.path, c.tr);
  } else if (act === 'delete'){
    showConfirm({
      title:'删除',
      text:`确定删除“${baseName(c.path)}”吗？`,
      sub:'删除后无法恢复。',
      okText:'删除',
      danger:true,
      hideX:true,
      onOk:()=>{
        if (!wsSend(c.sess, {t:'remove', path:c.path})) toast('连接已断开', 'err');
      }
    });
  } else if (act === 'mkdir'){
    const base = c.isDir ? c.path : dirName(c.path);
    openMkdir(c.sess, base, 'dir');
  } else if (act === 'newFile'){
    const base = c.isDir ? c.path : dirName(c.path);
    openMkdir(c.sess, base, 'file');
  } else if (act === 'upload'){
    pendingUploadDir = c.isDir ? c.path : dirName(c.path);
    if (el.fileUp) el.fileUp.click();
  } else if (act === 'refresh'){
    if (c.isTree) refreshTree(c.sess);
    else wsSend(c.sess, {t:'ls', path:c.sess.cwd});
  }
});
function showProcMenu(x, y, s, pid, cmd){
  ctxTarget = { sess:s, proc:{ pid, cmd } };
  let html = `<div class="ctx-title">PID ${pid}</div>`;
  html += ctxItem('copypid', '复制 PID');
  html += ctxItem('kill', '终止任务', '', true);
  el.ctxMenu.innerHTML = html;
  popShow(el.ctxMenu);
  const w = el.ctxMenu.offsetWidth, h = el.ctxMenu.offsetHeight;
  el.ctxMenu.style.left = Math.min(x, window.innerWidth - w - 8) + 'px';
  el.ctxMenu.style.top = Math.min(y, window.innerHeight - h - 8) + 'px';
}
el.procBody.addEventListener('contextmenu', (e)=>{
  const tr = e.target.closest('tr[data-pid]');
  if (!tr) return;
  const s = active;
  if (!s || s.mode !== 'live') return;
  e.preventDefault(); e.stopPropagation();
  showProcMenu(e.clientX, e.clientY, s, +tr.dataset.pid, tr.dataset.cmd || '');
});
el.procBody.addEventListener('dblclick', (e)=>{
  const td = e.target.closest('td');
  if (!td || !td.classList.contains('proc-pid')) return;
  const tr = td.closest('tr[data-pid]');
  if (!tr) return;
  const pid = tr.dataset.pid;
  copyText(pid, '已复制 PID ' + pid);
});
if (el.diskList){
  el.diskList.addEventListener('dblclick', (e)=>{
    const item = e.target.closest('.disk-item');
    if (!item || !item.dataset.path) return;
    copyText(item.dataset.path, '已复制路径');
  });
}
el.btnRefreshProc.addEventListener('click', ()=>{
  const s = active;
  if (!s || s.mode !== 'live'){ toast('请先连接服务器', 'err'); return; }
  el.btnRefreshProc.disabled = true;
  wsSend(s, {t:'refreshstats'});
  setTimeout(()=>{ el.btnRefreshProc.disabled = false; }, 1800);
});

document.addEventListener('mousedown', (e)=>{
  if (popIsOpen(el.ctxMenu) && !e.target.closest('#ctxMenu')) hideCtxMenu();
  if (!e.target.closest('.term-pop') && !e.target.closest('.term-cmdbar')) hideTermPops();
});
document.addEventListener('keydown', (e)=>{
  if (e.key === 'Escape'){
    hideCtxMenu();
    popHide(el.renameModal);
    popHide(el.mkdirModal);
    popHide(el.propModal);
    if (el.dlModal) popHide(el.dlModal);
    if (el.dlAskModal) popHide(el.dlAskModal);
    dlAskCb = null;
  }
});
window.addEventListener('blur', hideCtxMenu);

function knownExists(s, path){
  const dir = dirName(path), name = baseName(path);
  if (s.files && s.files.path === dir && s.files.items)
    return s.files.items.some(it=>it.n === name);
  let found = false;
  try {
    containerOf(s).querySelectorAll('.node-row[data-path]').forEach(r=>{
      if (r.dataset.path === path) found = true;
    });
  } catch(e){}
  return found;
}
function uniqueCopyInDir(s, dir, sourcePath, isDir){
  const base = baseName(sourcePath);
  let stem = base, ext = '';
  if (!isDir){
    const dot = base.lastIndexOf('.');
    if (dot > 0 && dot < base.length - 1){ stem = base.slice(0, dot); ext = base.slice(dot); }
  }
  let name = stem + ' - 副本' + ext;
  for (let i=2; i<99 && knownExists(s, joinPath(dir, name)); i++)
    name = `${stem} - 副本 (${i})${ext}`;
  return joinPath(dir, name);
}
function doBackup(s, path, isDir){
  const base = baseName(path), bak = path + '.bak';
  const exists = knownExists(s, bak);
  const run = ()=>{
    const t = beginTransfer(s, 'backup', base, path, 0);
    t.toPath = bak;
    if (!wsSend(s, {t:'copy', from:path, to:bak, mode:1})){
      finishTransfer(t, false, {msg:'连接已断开'});
      toast('连接已断开', 'err');
    }
  };
  if (!isDir && !exists){ run(); return; }
  showConfirm({
    title:'备份',
    text: isDir
      ? `“${base}”是目录，将递归复制其中所有文件，可能较慢。是否继续？`
      : `将 ${base} 复制为 ${base}.bak ？`,
    sub: exists ? `${base}.bak 已存在，将覆盖。` : '',
    okText:'备份',
    danger:false,
    hideX:true,
    onOk:run
  });
}
function doRestore(s, path, isDir){
  if (!/\.bak$/.test(path)) return;
  const target = path.slice(0, -4);
  if (!target || target === '/'){ toast('无法还原该路径', 'err'); return; }
  showConfirm({
    title:'还原',
    text:`会用 ${baseName(path)} 覆盖 ${baseName(target)}，是否继续？`,
    sub: isDir ? '目录还原会递归复制，可能较慢，且会覆盖同名文件。' : '',
    okText:'还原',
    danger:false,
    hideX:true,
    onOk:()=>{
      const t = beginTransfer(s, 'restore', baseName(target), path, 0);
      t.toPath = target;
      if (!wsSend(s, {t:'copy', from:path, to:target, mode:2})){
        finishTransfer(t, false, {msg:'连接已断开'});
        toast('连接已断开', 'err');
      }
    }
  });
}
function doDuplicate(s, path, isDir){
  const run = ()=>{
    const to = uniqueCopyInDir(s, dirName(path), path, isDir);
    const t = beginTransfer(s, 'duplicate', baseName(to), path, 0);
    t.toPath = to;
    if (!wsSend(s, {t:'copy', from:path, to, mode:3})){
      finishTransfer(t, false, {msg:'连接已断开'});
      toast('连接已断开', 'err');
    }
  };
  if (!isDir){ run(); return; }
  showConfirm({
    title:'创建副本',
    text:`“${baseName(path)}”是目录，将递归复制其中所有文件，可能较慢。是否继续？`,
    okText:'创建',
    danger:false,
    hideX:true,
    onOk:run
  });
}
function doPaste(s, dir){
  if (!fileClip) return;
  const clip = fileClip;
  const run = ()=>{
    let to = joinPath(dir, baseName(clip.path));
    if (to === clip.path || knownExists(s, to))
      to = uniqueCopyInDir(s, dir, clip.path, clip.isDir);
    const t = beginTransfer(s, 'copy', baseName(clip.path), clip.path, 0);
    t.toPath = to;
    if (!wsSend(s, {t:'copy', from:clip.path, to, mode:0}))
      finishTransfer(t, false, {msg:'连接已断开'});
  };
  if (!clip.isDir){ run(); return; }
  showConfirm({
    title:'粘贴',
    text:`目录“${baseName(clip.path)}”会递归复制其中所有文件，可能较慢。是否继续？`,
    okText:'粘贴',
    danger:false,
    hideX:true,
    onOk:run
  });
}

 
el.fileScroll.addEventListener('contextmenu', (e)=>{
  if (e.target.closest('tbody tr')) return;
  const s = active;
  if (!s || s.mode !== 'live') return;
  e.preventDefault();
  ctxTarget = { sess:s, path:s.cwd, isDir:true, tr:null };
  let html = `<div class="ctx-title">${esc(s.cwd)}</div>`;
  html += ctxItem('refresh', '刷新');
  html += '<div class="ctx-sep"></div>';
  html += ctxItem('upload', '上传');
  if (fileClip) html += ctxItem('paste', '粘贴');
  html += '<div class="ctx-sep"></div>';
  html += ctxItem('mkdir', '新建目录');
  html += ctxItem('newFile', '新建文件');
  html += '<div class="ctx-sep"></div>';
  html += ctxItem('copyPath', '复制路径');
  el.ctxMenu.innerHTML = html;
  popShow(el.ctxMenu);
  const w = el.ctxMenu.offsetWidth, h = el.ctxMenu.offsetHeight;
  el.ctxMenu.style.left = Math.min(e.clientX, window.innerWidth - w - 8) + 'px';
  el.ctxMenu.style.top = Math.min(e.clientY, window.innerHeight - h - 8) + 'px';
});



const ren = { sess:null, from:'' };
let renameBase = '';
function syncRenameOk(){
  const v = el.renameInput.value.trim();
  markSaveButton(el.renameOk, !!v && v !== renameBase);
}
function openRename(s, path){
  ren.sess = s; ren.from = path;
  el.renameFrom.textContent = path;
  renameBase = baseName(path);
  el.renameInput.value = renameBase;
  syncRenameOk();
  popShow(el.renameModal);
  setTimeout(()=>{ el.renameInput.focus(); el.renameInput.select(); }, 30);
}
function closeRename(){ popHide(el.renameModal); }
function doRename(){
  const name = el.renameInput.value.trim();
  if (!name){ toast('请输入新的名称', 'err'); return; }
  if (name === baseName(ren.from)){ closeRename(); return; }
  const to = joinPath(dirName(ren.from), name);
  const t = beginTransfer(ren.sess, 'rename', name, ren.from, 0);
  t.toPath = to;
  if (!wsSend(ren.sess, {t:'rename', from:ren.from, to})){
    finishTransfer(t, false, {msg:'连接已断开'});
    toast('连接已断开', 'err');
  }
  closeRename();
}
el.renameOk.addEventListener('click', doRename);
el.renameCancel.addEventListener('click', closeRename);
el.renameX.addEventListener('click', closeRename);
el.renameInput.addEventListener('keydown', (e)=>{ if (e.key === 'Enter' && !el.renameOk.disabled) doRename(); });
el.renameInput.addEventListener('input', syncRenameOk);

 
const mk = { sess:null, base:'', kind:'dir' };
let pendingNewFile = null;
function syncMkdirOk(){
  markSaveButton(el.mkdirOk, !!el.mkdirInput.value.trim());
}
function openMkdir(s, base, kind){
  mk.sess = s; mk.base = base || '/'; mk.kind = kind === 'file' ? 'file' : 'dir';
  const isFile = mk.kind === 'file';
  el.mkdirTitle.textContent = isFile ? '新建文件' : '新建目录';
  el.mkdirInput.placeholder = isFile ? '文件名（含扩展名）' : '目录名称';
  el.mkdirFrom.textContent = '位置：' + mk.base;
  el.mkdirInput.value = '';
  syncMkdirOk();
  popShow(el.mkdirModal);
  setTimeout(()=>{ el.mkdirInput.focus(); }, 30);
}
function closeMkdir(){ popHide(el.mkdirModal); }
function doMkdir(){
  const name = el.mkdirInput.value.trim();
  const isFile = mk.kind === 'file';
  if (!name){ toast(isFile ? '请输入文件名' : '请输入目录名称', 'err'); el.mkdirInput.focus(); return; }
  if (/[\/\\]/.test(name)){ toast('名称不能包含 / 或 \\', 'err'); el.mkdirInput.focus(); return; }
  const path = joinPath(mk.base, name);
  if (isFile){
    const sess = mk.sess;
    closeMkdir();
    checkRemoteExists(sess, path).then(ex=>{
      if (!ex || !ex.ok){ toast('无法检查该文件是否已存在', 'err'); return; }
      if (ex.exists){ toast('同名文件或目录已存在', 'err'); return; }
      pendingNewFile = { sess, path };
      if (!wsSend(sess, {t:'write', path, text:''})){
        pendingNewFile = null;
        toast('连接已断开', 'err');
      }
    });
    return;
  }
  if (!wsSend(mk.sess, {t:'mkdir', path})){ toast('连接已断开', 'err'); return; }
  closeMkdir();
}
el.mkdirOk.addEventListener('click', doMkdir);
el.mkdirCancel.addEventListener('click', closeMkdir);
el.mkdirX.addEventListener('click', closeMkdir);
el.mkdirInput.addEventListener('keydown', (e)=>{ if (e.key === 'Enter' && !el.mkdirOk.disabled) doMkdir(); });
el.mkdirInput.addEventListener('input', syncMkdirOk);

const prop = { sess:null, path:'', tr:null };
let propBaseMode = '';
function syncPropOkState(){
  const norm = permModeDigits(el.propMode.value);
  markSaveButton(el.propOk, !!norm && norm !== propBaseMode);
}
function openProps(s, path, tr){
  prop.sess = s; prop.path = path; prop.tr = tr;
  if (s){
    const t = beginTransfer(s, 'props', baseName(path), path, 0);
    finishTransfer(t, true, {msg:'已打开属性'});
  }
  el.propPath.textContent = path;
  el.propType.textContent = tr ? (tr.dataset.type === 'd' ? '目录' : '文件') : '—';
  el.propSize.textContent = tr ? (tr.dataset.type === 'd' ? '—' : fmtBytes(tr.dataset.size)) : '—';
  el.propDate.textContent = (tr && tr.dataset.date) || '—';
  el.propPerm.textContent = (tr && tr.dataset.perm) || '—';
  el.propMode.value = octalFromPerm(tr ? tr.dataset.perm : '');
  propBaseMode = permModeDigits(el.propMode.value);
  syncPermChecks(el.propMode.value);
  syncPropOkState();
  popShow(el.propModal);
}
function octalFromPerm(p){
  if (!p || p.length < 9) return '';
  if (p.length >= 10) p = p.slice(1);
  let n = '';
  for (let i=0;i<3;i++){
    const g = p.slice(i*3, i*3+3);
    n += (g[0]==='r'?4:0) + (g[1]==='w'?2:0) + (g[2]==='x'?1:0);
  }
  return '0' + n;
}
function permModeDigits(v){
  v = String(v || '').trim();
  if (!/^[0-7]{3,4}$/.test(v)) return '';
  return v.length === 3 ? '0' + v : v;
}
function syncPermChecks(mode){
  if (!el.permQuick) return;
  const digits = permModeDigits(mode);
  const inputs = el.permQuick.querySelectorAll('input[data-who]');
  if (!digits){ inputs.forEach(i=>{ i.checked = false; }); return; }
  ['u','g','o'].forEach((who, idx)=>{
    const n = Number(digits[idx + 1]);
    el.permQuick.querySelectorAll(`input[data-who="${who}"]`).forEach(inp=>{
      inp.checked = (n & Number(inp.dataset.bit)) !== 0;
    });
  });
}
function modeFromPermChecks(){
  const current = permModeDigits(el.propMode.value);
  let digits = '';
  ['u','g','o'].forEach(who=>{
    let n = 0;
    el.permQuick.querySelectorAll(`input[data-who="${who}"]`).forEach(inp=>{
      if (inp.checked) n |= Number(inp.dataset.bit);
    });
    digits += n;
  });
  return (current ? current[0] : '0') + digits;
}
if (el.permQuick){
  el.permQuick.addEventListener('change', ()=>{ el.propMode.value = modeFromPermChecks(); syncPropOkState(); });
}
if (el.propMode){
  el.propMode.addEventListener('input', ()=>{ syncPermChecks(el.propMode.value); syncPropOkState(); });
}
function closeProps(){ popHide(el.propModal); }
el.propOk.addEventListener('click', ()=>{
  const v = el.propMode.value.trim();
  if (!/^[0-7]{3,4}$/.test(v)){ toast('请输入 3~4 位八进制权限，如 0755', 'err'); return; }
  wsSend(prop.sess, {t:'chmod', path:prop.path, mode:parseInt(v, 8)});
  closeProps();
});
el.propCancel.addEventListener('click', closeProps);
el.propX.addEventListener('click', closeProps);



(function bindSplitter(){
  const sp = el.splitter;
  if (!sp) return;
  let dragging = false;
  sp.addEventListener('mousedown', (e)=>{
    if (el.editPanel.hidden) return;
    if (dragging) return;
    dragging = true; sp.classList.add('active');
    beginPanelResize();
    e.preventDefault();
    document.body.style.cursor = 'col-resize';
  });
  window.addEventListener('mousemove', (e)=>{
    if (!dragging) return;
    const host = el.editPanel.parentElement.getBoundingClientRect();
    const total = host.width;
    let w = host.right - e.clientX - 6;
    w = Math.max(260, Math.min(total - 320, w));
    el.editPanel.style.width = w + 'px';
    el.editPanel.style.flex = '0 0 ' + w + 'px';
  });
  window.addEventListener('mouseup', ()=>{
    if (!dragging) return;
    dragging = false; sp.classList.remove('active');
    document.body.style.cursor = '';
    endPanelResize();
  });
})();

 
(function bindTreeSplitter(){
  const sp = el.treeSplitter;
  if (!sp) return;
  const layout = document.querySelector('.layout');
  const tree = document.querySelector('.panel-tree');
  if (!layout || !tree) return;
  const MIN = 228, MAX = 440, DEFAULT_RATIO = 0.1855;
  let dragging = false, lastW = null, baseLeft = 0, targetW = null, raf = 0;
  try { localStorage.removeItem('sshlink.treeWidth'); } catch(e){}
  const clampW = (w)=>Math.max(MIN, Math.min(MAX, w));
  const layoutW = ()=>Math.max(1, layout.clientWidth);
  const widthRatio = ()=>clampW(lastW == null ? layoutW() * DEFAULT_RATIO : lastW) / layoutW();
  let ratio = 0;
  try { ratio = +localStorage.getItem('sshlink.colRatio'); } catch(e){}
  if (!(ratio >= 0.10 && ratio <= 0.40)){
    let old = 0;
    try { old = +localStorage.getItem('sshlink.colWidth'); } catch(e){}
    ratio = (old >= MIN && old <= MAX && Math.abs(old - 322) > 1) ? old / layoutW() : DEFAULT_RATIO;
  }
  try { localStorage.setItem('sshlink.colRatio', String(ratio)); localStorage.removeItem('sshlink.colWidth'); } catch(e){}
  const apply = (w)=>{
    w = clampW(w);
    if (lastW != null && Math.abs(w - lastW) < 0.05) return;
    lastW = w;
    const v = (Math.round(w * 10) / 10) + 'px';
    layout.style.setProperty('--tree-w', v);
    layout.style.setProperty('--right-w', v);
    if (document.body.classList.contains('resizing-cols')) scheduleTermFit();
  };
  const settle = ()=>{
    if (dragging || targetW != null || raf) return;
    if (lastW != null){
      const rw = Math.round(clampW(lastW));
      apply(rw);
      ratio = clampW(rw) / layoutW();
      try { localStorage.setItem('sshlink.colRatio', String(ratio)); localStorage.removeItem('sshlink.colWidth'); } catch(e){}
    }
    document.body.classList.remove('resizing-cols');
    endPanelResize();
  };
  const step = ()=>{
    raf = 0;
    if (targetW == null) return;
    const target = clampW(targetW);
    if (lastW == null){
      apply(target);
      targetW = null;
      if (!dragging) settle();
      return;
    }
    const diff = target - lastW;
    if (Math.abs(diff) <= 0.6){
      targetW = null;
      apply(target);
      if (!dragging) settle();
      return;
    }
    const k = dragging ? 0.5 : 0.55;
    apply(lastW + diff * k);
    raf = requestAnimationFrame(step);
  };
  const kick = ()=>{ if (!raf) raf = requestAnimationFrame(step); };
  const savedRatio = ratio;
  if (savedRatio >= 0.10 && savedRatio <= 0.40){ apply(Math.round(clampW(layoutW() * savedRatio))); scheduleTermFit(); }
  window.addEventListener('resize', ()=>{
    if (dragging || targetW != null || raf) return;
    apply(Math.round(clampW(layoutW() * ratio)));
    scheduleTermFit();
  });
  sp.addEventListener('mousedown', (e)=>{
    if (dragging || e.button !== 0) return;
    dragging = true; sp.classList.add('active');
    document.body.classList.add('resizing-cols');
    baseLeft = tree.getBoundingClientRect().left;
    if (lastW == null) lastW = clampW(tree.getBoundingClientRect().width);
    beginPanelResize();
    e.preventDefault();
    document.body.style.cursor = 'col-resize';
  });
  window.addEventListener('mousemove', (e)=>{
    if (!dragging) return;
    targetW = clampW(e.clientX - baseLeft);
    kick();
  });
  const finish = ()=>{
    if (!dragging) return;
    dragging = false; sp.classList.remove('active');
    document.body.style.cursor = '';
    if (targetW != null) kick();
    else settle();
  };
  window.addEventListener('mouseup', finish);
  window.addEventListener('blur', finish);
})();

 
(function bindFileSplitter(){
  const sp = el.fileSplitter;
  const dock = document.querySelector('.bottom-dock');
  const center = document.querySelector('.center-col');
  if (!sp || !dock || !center) return;
  const MIN = 150;
  let preferred = null;
  let dragging = false, startY = 0, startH = 0;
  let maxH = MIN, resizeRaf = 0;
  const measure = ()=>{ maxH = Math.max(MIN, center.clientHeight - 250); };
  const paint = ()=>{
    if (preferred == null) return;
    const h = Math.max(MIN, Math.min(maxH, preferred));
    dock.style.height = Math.round(h) + 'px';
    

    if (!dragging) scheduleTermFit();
  };
  const apply = ()=>{
    if (resizeRaf) return;
    resizeRaf = requestAnimationFrame(()=>{
      resizeRaf = 0;
      paint();
    });
  };
  const saved = +localStorage.getItem('sshlink.fileDockHeight');
  const dockVer = localStorage.getItem('sshlink.fileDockVer');
  if (dockVer !== '2'){
     
    localStorage.removeItem('sshlink.fileDockHeight');
    localStorage.setItem('sshlink.fileDockVer', '2');
  } else if (saved >= MIN){
    preferred = saved;
    measure();
    apply();
  }
  window.addEventListener('resize', ()=>{
    measure();
    apply();
  });
  sp.addEventListener('mousedown', (e)=>{
    if (dragging) return;
    measure();
    dragging = true; sp.classList.add('active');
    startY = e.clientY; startH = dock.getBoundingClientRect().height;
    beginPanelResize();
    e.preventDefault();
    document.body.style.cursor = 'row-resize';
  });
  window.addEventListener('mousemove', (e)=>{
    if (!dragging) return;
     
    preferred = startH + (startY - e.clientY);
    apply();
  });
  window.addEventListener('mouseup', ()=>{
    if (!dragging) return;
    dragging = false; sp.classList.remove('active');
    document.body.style.cursor = '';
    if (preferred != null) localStorage.setItem('sshlink.fileDockHeight', String(Math.round(preferred)));
    if (resizeRaf) { cancelAnimationFrame(resizeRaf); resizeRaf = 0; }
    paint();
    endPanelResize();
  });
})();



function winPost(p){ fetch(p, {method:'POST'}).catch(()=>{}); }

 
document.addEventListener('selectstart', (e)=>{
  if (e.target.closest && e.target.closest('input,textarea,select,.xterm,.term-host')) return;
  e.preventDefault();
});
document.addEventListener('dragstart', (e)=>{
  if (e.dataTransfer && Array.from(e.dataTransfer.types || []).includes('Files')) return;
  e.preventDefault();
});

 
document.querySelectorAll('.win-resize').forEach((h)=>{
  h.addEventListener('mousedown', (e)=>{
    if (e.button !== 0) return;
    e.preventDefault(); e.stopPropagation();
    winPost('/win/resize/' + h.dataset.resize);
  });
});
el.winMin.addEventListener('click', ()=> winPost('/win/min'));
el.winMax.addEventListener('click', ()=> winPost('/win/max'));
el.winClose.addEventListener('click', ()=> winPost('/win/tray'));
el.titlebar.addEventListener('dblclick', (e)=>{
  if (e.target.closest('.win-btn') || e.target.closest('.theme-btn')) return;
  winPost('/win/max');
});
el.titlebar.addEventListener('mousedown', (e)=>{
  if (e.button !== 0) return;
  if (e.target.closest('.win-btn') || e.target.closest('.theme-btn')) return;
  winPost('/win/drag');
});



const openDocs = [];
var activeDoc = null;
let saveAskResolve = null;
let editCM = null;
let editFullscreen = false;
let cmSuppress = false;

function resetEditorSplit(){
  if (!el.editPanel || el.editPanel.hidden) return;
  const host = el.editPanel.parentElement;
  if (!host) return;
  const total = host.clientWidth;
  if (!total) return;
  const even = Math.max(260, Math.min(total - 320, Math.floor((total - 22) / 2)));
  el.editPanel.style.width = even + 'px';
  el.editPanel.style.flex = '0 0 ' + even + 'px';
}
function setEditFullscreen(on){
  on = !!on && !el.editPanel.hidden;
  if (editFullscreen === on && el.editPanel.classList.contains('fullscreen') === on) return;
  editFullscreen = on;
  el.editPanel.classList.toggle('fullscreen', on);
  const center = el.editPanel.closest('.center-col');
  if (center) center.classList.toggle('edit-fullscreen', on);
  if (el.btnEditFull){
    el.btnEditFull.classList.toggle('active', on);
    el.btnEditFull.textContent = on ? '还原' : '全屏';
    el.btnEditFull.title = on ? '退出全屏（Esc）' : '全屏编辑（Esc 退出）';
    el.btnEditFull.setAttribute('aria-pressed', on ? 'true' : 'false');
  }
  el.splitter.hidden = el.editPanel.hidden || on;
  requestAnimationFrame(()=>{ if (editCM) editCM.refresh(); });
}

function cmModeForPath(path){
  const base = (path.split('/').pop() || '').toLowerCase();
  const ext = (path.split('.').pop() || '').toLowerCase();
  if (['profile','bashrc','zshrc','bash_profile','bash_logout','inputrc','vimrc','dockerfile'].indexOf(base) >= 0) return 'shell';
  if (['sh','bash','zsh','conf','ini','properties','env','profile'].indexOf(ext) >= 0) return 'shell';
  if (ext === 'py') return 'python';
  if (['js','jsx','ts','tsx','json'].indexOf(ext) >= 0) return 'javascript';
  if (['c','h','cpp','cc','cxx','hpp','hxx','cs','java','go','rs','php'].indexOf(ext) >= 0) return 'clike';
  if (ext === 'css') return 'css';
  if (['html','htm','xml','svg','vue'].indexOf(ext) >= 0) return 'xml';
  if (['yml','yaml'].indexOf(ext) >= 0) return 'yaml';
  if (['md','markdown'].indexOf(ext) >= 0) return 'markdown';
  return null;
}
function editorText(){
  return editCM ? editCM.getValue() : el.editArea.value;
}
function setEditorText(text){
  cmSuppress = true;
  if (editCM) editCM.setValue(text || '');
  else el.editArea.value = text || '';
  cmSuppress = false;
}
function editorChanged(){
  if (cmSuppress) return;
  const d = activeDoc;
  if (!d) return;
  d.content = editorText();
  d.dirty = d.content !== d.original;
  d.meta = `${d.content ? d.content.split('\n').length : 0} 行 · ${d.sizeText || fmtBytes(d.size)}`;
  d.foot = d.dirty ? '有未保存的修改' : 'Ctrl+S 保存 · 关闭前会提示未保存的修改';
  updateDocStatus(d);
  refreshEditTabs();
}
if (window.CodeMirror){
  editCM = CodeMirror.fromTextArea(el.editArea, {
    mode:'shell', theme:'github-dark', lineNumbers:true, lineWrapping:true,
    tabSize:4, indentUnit:4, viewportMargin:20,
    placeholder:'双击文件列表中的文件以预览',
    extraKeys:{ 'Ctrl-S':()=>{ saveDoc(activeDoc); }, 'Cmd-S':()=>{ saveDoc(activeDoc); } }
  });
  editCM.on('change', editorChanged);
} else {
  el.editArea.addEventListener('input', editorChanged);
  el.editArea.addEventListener('keydown', (e)=>{
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's'){
      e.preventDefault();
      saveDoc(activeDoc);
    }
  });
}

function docKey(s, path){ return (s && s.id ? s.id : '?') + '|' + path; }
function findDoc(s, path){
  return openDocs.find(d => d.sess === s && d.path === path) || null;
}
function refreshEditTabs(){
  el.editTabs.innerHTML = '';
  openDocs.forEach(d=>{
    const tab = document.createElement('div');
    tab.className = 'edit-tab' + (d === activeDoc ? ' active' : '');
    tab.title = d.path + (d.dirty ? ' · 有未保存修改' : '');
    if (d.dirty){
      const dot = document.createElement('span'); dot.className = 'dirty-dot'; tab.appendChild(dot);
    }
    const name = document.createElement('span'); name.className = 'edit-tab-name';
    name.textContent = d.name;
    tab.appendChild(name);
    const x = document.createElement('span'); x.className = 'tab-x'; x.textContent = '✕';
    x.title = '关闭' + d.name;
    tab.appendChild(x);
    tab.addEventListener('click', ()=> activateDoc(d));
    x.addEventListener('click', (e)=>{ e.stopPropagation(); closeDoc(d); });
    tab.addEventListener('mousedown', (e)=>{ if (e.button === 1) e.preventDefault(); });
    tab.addEventListener('auxclick', (e)=>{ if (e.button === 1){ e.preventDefault(); closeDoc(d); } });
    el.editTabs.appendChild(tab);
  });
  if (activeDoc){
    const at = Array.from(el.editTabs.children).find(t => t.classList.contains('active'));
    if (at) at.scrollIntoView({block:'nearest', inline:'nearest'});
  }
}
function updateDocStatus(d){
  if (d !== activeDoc) return;
  el.editMeta.textContent = d.meta || '—';
  el.editFoot.textContent = d.foot || '—';
  markSaveButton(el.btnEditSave, !!d.dirty && !d.bin && !d.trunc && !d.saving && !!d.loaded);
}
function renderActiveDoc(){
  const d = activeDoc;
  if (!d) return;
  el.editPanel.hidden = false;
  el.splitter.hidden = false;
  el.editName.textContent = '会话 ' + ((d.sess && d.sess.no) ? d.sess.no : '?');
  el.editName.title = d.path;
  if (editCM){
    cmSuppress = true;
    if (editCM.getValue() !== d.content) editCM.setValue(d.content);
    cmSuppress = false;
    editCM.setOption('mode', cmModeForPath(d.path));
    editCM.setOption('readOnly', d.readOnly ? 'nocursor' : false);
    editCM.setOption('placeholder', d.placeholder || '');
  } else {
    el.editArea.value = d.content;
    el.editArea.readOnly = d.readOnly;
    el.editArea.placeholder = d.placeholder || '';
  }
  updateDocStatus(d);
  refreshEditTabs();
  requestAnimationFrame(()=>{
    if (editCM){ editCM.refresh(); editCM.scrollTo(0, d.scrollTop || 0); }
    else { el.editArea.scrollTop = d.scrollTop || 0; }
  });
}
function activateDoc(d){
  if (!d || !openDocs.includes(d)) return;
  if (activeDoc && activeDoc !== d){
    activeDoc.scrollTop = editCM ? editCM.getScrollInfo().top : el.editArea.scrollTop;
  }
  activeDoc = d;
  renderActiveDoc();
  syncActiveFileRow();
}
function hideEditorPanel(){
  setEditFullscreen(false);
  activeDoc = null;
  syncActiveFileRow();
  el.editPanel.hidden = true;
  el.splitter.hidden = true;
  el.editPanel.style.width = '';
  el.editPanel.style.flex = '';
  el.editArea.value = '';
  el.editArea.placeholder = '双击文件列表中的文件以预览';
  el.editName.textContent = '—';
  el.editMeta.textContent = '—';
  el.editFoot.textContent = '双击文件行可预览 / 编辑';
  if (editCM){
    cmSuppress = true;
    editCM.setValue('');
    cmSuppress = false;
    editCM.setOption('readOnly', 'nocursor');
    editCM.setOption('placeholder', '双击文件列表中的文件以预览');
  }
  refreshEditTabs();
}
function openEditor(s, path){
  if (!s || !path) return;
  let d = findDoc(s, path);
  if (d){ activateDoc(d); return; }
  if (openDocs.length >= 8){ toast('最多同时打开 8 个文件，请先关闭标签', 'err'); return; }
  const wasHidden = el.editPanel.hidden;
  d = {
    key:docKey(s, path), path, name: path.split('/').pop() || path, sess:s,
    content:'', original:'', dirty:false, bin:false, trunc:false,
    readOnly:true, loading:true, loaded:false, size:0, sizeText:'',
    meta:'正在读取…', foot:'—', placeholder:'读取中…', scrollTop:0,
    saving:false, saveResolve:null, savePromise:null, saveTimer:0
  };
  openDocs.push(d);
  el.editPanel.hidden = false;
  el.splitter.hidden = false;
  activateDoc(d);
  if (wasHidden) resetEditorSplit();
  if (s.mode !== 'live'){
    d.loading = false; d.loaded = true; d.readOnly = true;
    d.placeholder = '未连接，无法读取';
    d.meta = '未连接，无法读取';
    d.foot = '不可读取';
    renderActiveDoc();
    refreshEditTabs();
    return;
  }
  const t = beginTransfer(s, 'edit', d.name, path, 0);
  d.taskId = t.id;
  if (!wsSend(s, {t:'read', path})) finishTransfer(t, false, {msg:'连接已断开'});
}
function onFileContent(s, m){
  const d = findDoc(s, m.path);
  if (!d) return;
  d.loading = false; d.loaded = true;
  if (d.taskId){
    const t = sessTransfers(s).find(x=>x.id === d.taskId);
    if (t) finishTransfer(t, !!m.ok, {msg:m.ok ? '已打开' : (m.err || '读取失败')});
    d.taskId = '';
  }
  if (!m.ok){
    d.readOnly = true; d.placeholder = '无法读取该文件';
    d.meta = m.err || '读取失败';
    d.foot = '读取失败';
    if (d === activeDoc) renderActiveDoc();
    refreshEditTabs();
    return;
  }
  const len = +(m.len || 0);
  d.size = len;
  d.sizeText = fmtBytes(len);
  if (m.bin){
    d.bin = true; d.content = ''; d.original = ''; d.dirty = false; d.readOnly = true; d.trunc = false;
    d.placeholder = '二进制文件，不做文本预览';
    d.meta = '二进制 · ' + d.sizeText;
    d.foot = '不可编辑';
    if (d === activeDoc) renderActiveDoc();
    refreshEditTabs();
    return;
  }
  const txt = bytesToText(b64ToBytes(m.b || ''));
  d.content = txt; d.original = txt; d.dirty = false;
  d.bin = false; d.trunc = !!m.trunc;
  d.readOnly = d.trunc;
  d.placeholder = d.trunc ? '文件超过 1MB，已截断，仅可查看' : '';
  const lines = txt ? txt.split('\n').length : 0;
  d.meta = `${lines} 行 · ${d.sizeText}` + (m.trunc ? ' · 超过 1MB 已截断' : '');
  d.foot = 'Ctrl+S 保存 · 关闭前会提示未保存的修改';
  d.scrollTop = 0;
  if (d === activeDoc) renderActiveDoc();
  refreshEditTabs();
}
function onSaved(s, m){
  if (pendingNewFile && pendingNewFile.sess === s && pendingNewFile.path === m.path){
    const p = pendingNewFile;
    pendingNewFile = null;
    if (m.ok){
      openEditor(s, p.path);
      if (s === active && s.mode === 'live') wsSend(s, {t:'ls', path:s.cwd});
      if (s.treeLoaded) refreshTree(s);
      toast('已创建并打开 ' + baseName(p.path), 'ok');
    } else {
      toast(m.err || '新建文件失败', 'err');
    }
    return;
  }
  const d = findDoc(s, m.path);
  if (!d) return;
  d.saving = false;
  if (d.saveTimer){ clearTimeout(d.saveTimer); d.saveTimer = 0; }
  if (m.ok){
    d.original = d.content; d.dirty = false;
    d.size = +(m.size || 0); d.sizeText = fmtBytes(d.size);
    d.meta = `${d.content ? d.content.split('\n').length : 0} 行 · ${d.sizeText}`;
    d.foot = '已保存 · ' + d.sizeText;
    toast('已保存 ' + (m.path || d.path), 'ok');
    if (s === active && s.mode === 'live') wsSend(s, {t:'ls', path:s.cwd});
  } else {
    d.foot = '保存失败' + (m.err ? ' · ' + m.err : '');
    toast(m.err || '保存失败', 'err');
  }
  const resolve = d.saveResolve;
  d.saveResolve = null; d.savePromise = null;
  if (d === activeDoc){ updateDocStatus(d); refreshEditTabs(); }
  if (resolve) resolve(!!m.ok);
}
function saveDoc(d){
  if (!d) return Promise.resolve(false);
  if (d.bin){ toast('二进制文件不可保存', 'err'); return Promise.resolve(false); }
  if (d.trunc){ toast('文件超过 1MB，已截断，暂不支持保存', 'err'); return Promise.resolve(false); }
  if (!d.dirty) return Promise.resolve(true);
  if (d.saving && d.savePromise) return d.savePromise;
  if (!d.sess || d.sess.mode !== 'live'){ toast('请先连接服务器', 'err'); return Promise.resolve(false); }
  d.saving = true;
  d.foot = '正在保存…';
  updateDocStatus(d);
  refreshEditTabs();
  const p = new Promise(resolve=>{
    d.saveResolve = resolve;
    d.saveTimer = setTimeout(()=>{
      if (d.saveResolve === resolve){
        d.saveResolve = null; d.savePromise = null; d.saving = false;
        d.foot = '保存超时';
        if (d === activeDoc){ updateDocStatus(d); refreshEditTabs(); }
        toast('保存超时，请重试', 'err');
        resolve(false);
      }
    }, 10000);
    wsSend(d.sess, {t:'write', path:d.path, text:d.content});
  });
  d.savePromise = p;
  return p;
}
function askSaveDoc(d){
  if (saveAskResolve) saveAskResolve('cancel');
  el.saveAskText.textContent = `“${d.name}” 已修改，是否保存？`;
  popShow(el.saveAskModal);
  setTimeout(()=>{ try { el.saveAskSave.focus(); } catch(e){} }, 30);
  return new Promise(resolve=>{ saveAskResolve = resolve; });
}
function finishSaveAsk(choice){
  if (!saveAskResolve) return;
  const resolve = saveAskResolve;
  saveAskResolve = null;
  popHide(el.saveAskModal);
  resolve(choice);
}
async function closeDoc(d){
  if (!d) return;
  if (d.saving){ toast('文件正在保存，请稍候', 'err'); return; }
  if (d.dirty){
    const choice = await askSaveDoc(d);
    if (choice === 'cancel') return;
    if (choice === 'save'){
      const ok = await saveDoc(d);
      if (!ok) return;
    }
  }
  const i = openDocs.indexOf(d);
  if (i < 0) return;
  openDocs.splice(i, 1);
  if (activeDoc === d){
    activeDoc = null;
    const next = openDocs[Math.min(i, openDocs.length - 1)] || null;
    if (next) activateDoc(next);
    else hideEditorPanel();
  } else {
    refreshEditTabs();
  }
}
function closeEditor(){
  if (openDocs.some(d=>d.saving)){ toast('文件正在保存，请稍候', 'err'); return; }
  openDocs.length = 0;
  hideEditorPanel();
}
el.btnEditSave.addEventListener('click', ()=>{ saveDoc(activeDoc); });
el.btnEditClose.addEventListener('click', ()=>{ closeDoc(activeDoc); });
el.btnEditFull.addEventListener('click', ()=> setEditFullscreen(!editFullscreen));
document.addEventListener('keydown', (e)=>{
  if (e.key === 'Escape' && editFullscreen) setEditFullscreen(false);
});
el.saveAskSave.addEventListener('click', ()=> finishSaveAsk('save'));
el.saveAskDiscard.addEventListener('click', ()=> finishSaveAsk('discard'));
el.saveAskCancel.addEventListener('click', ()=> finishSaveAsk('cancel'));
el.saveAskModal.addEventListener('click', (e)=>{ if (e.target === el.saveAskModal) finishSaveAsk('cancel'); });
document.addEventListener('keydown', (e)=>{
  if (!popIsOpen(el.saveAskModal)) return;
  if (e.key === 'Escape'){ e.preventDefault(); finishSaveAsk('cancel'); }
  else if (e.key === 'Enter'){ e.preventDefault(); finishSaveAsk('save'); }
});



function drawSpark(s){
  const svg = el.cpuSpark;
  const W = 100, H = 28;
  const hist = s ? s.spark : [];
  if (!hist.length){ svg.innerHTML = ''; return; }
  const step = W / (SPARK_LEN - 1);
  let pts = [];
  for (let i=0;i<hist.length;i++){
    const x = i*step, y = H - (hist[i]/100)*H*0.92 - 1;
    pts.push(x.toFixed(1) + ',' + y.toFixed(1));
  }
  const last = pts[pts.length-1].split(',');
  const area = `M0,${H} L${pts.join(' L')} L${last[0]},${H} Z`;
  svg.innerHTML =
    `<path d="${area}" fill="rgba(91,141,255,.13)"></path>` +
    `<polyline points="${pts.join(' ')}" fill="none" stroke="#5b8dff" stroke-width="1.4" vector-effect="non-scaling-stroke" stroke-linejoin="round"></polyline>`;
}
let lastNetIp4 = [], lastNetIp6 = [], lastIfaces = [], selectedIface = '', netMenuOpen = false;
function ifaceBase(name){ return String(name || '').split('@')[0]; }
function ifaceSame(a, b){ return !!a && !!b && ifaceBase(a) === ifaceBase(b); }


function ifaceIps(st, item){
  const s = st || {};
  let ip4 = item && Array.isArray(item.ipv4) ? item.ipv4 : [];
  let ip6 = item && Array.isArray(item.ipv6) ? item.ipv6 : [];
  const glob4 = Array.isArray(s.ipv4) ? s.ipv4 : [];
  const glob6 = Array.isArray(s.ipv6) ? s.ipv6 : [];
  const ifs = Array.isArray(s.ifaces) ? s.ifaces : [];
  const anyPerIfaceIp = ifs.some(it =>
    (Array.isArray(it.ipv4) && it.ipv4.length) || (Array.isArray(it.ipv6) && it.ipv6.length));
  const canUseGlobal = ifs.length <= 1
    || (s.iface && item && ifaceSame(item.name, s.iface))
    || (!s.iface && item && ifs[0] && item.name === ifs[0].name)
    || !anyPerIfaceIp;
  if (canUseGlobal){
    if (!ip4.length) ip4 = glob4;
    if (!ip6.length) ip6 = glob6;
  }
  return { ip4, ip6 };
}
function showNetIpTip(anchorEl){
  if (!el.netIpTip || !el.netIfaceRow) return;
  let rows = '';
  if (lastNetIp4.length)
    rows += `<div class="ip-row"><span class="ip-k">IPv4</span><span class="ip-v">${esc(lastNetIp4.join('  ·  '))}</span></div>`;
  if (lastNetIp6.length)
    rows += `<div class="ip-row"><span class="ip-k">IPv6</span><span class="ip-v">${esc(lastNetIp6.join('  ·  '))}</span></div>`;
  if (!rows)
    rows = '<div class="ip-row"><span class="ip-k">IP</span><span class="ip-v">未获取到地址</span></div>';
  el.netIpTip.innerHTML = rows;
  el.netIpTip.hidden = false;
  const r = anchorEl ? anchorEl.getBoundingClientRect() : el.netIfaceRow.getBoundingClientRect();
  const tw = el.netIpTip.offsetWidth || 220;
  const th = el.netIpTip.offsetHeight || 48;
  let left, top;
  if (anchorEl){
    left = Math.max(8, Math.floor(r.left - tw - 8));
    top = Math.max(8, Math.min(window.innerHeight - th - 8, Math.floor(r.top + (r.height - th) / 2)));
  } else {
    left = Math.min(window.innerWidth - tw - 8, Math.max(8, r.left));
    top = r.bottom + 6;
    if (top + th > window.innerHeight - 8) top = Math.max(8, r.top - th - 6);
  }
  el.netIpTip.style.left = left + 'px';
  el.netIpTip.style.top = top + 'px';
}
function hideNetIpTip(){
  if (el.netIpTip) el.netIpTip.hidden = true;
}
function hideIfaceMenu(){
  netMenuOpen = false;
  if (el.netIfaceMenu) el.netIfaceMenu.hidden = true;
  hideNetIpTip();
  const eye = document.getElementById('netEye');
  if (eye){ eye.classList.remove('on'); eye.setAttribute('aria-pressed', 'false'); eye.title = '显示其他网络接口'; }
}
function renderIfaceMenu(){
  if (!el.netIfaceMenu) return;
  const list = lastIfaces.length ? lastIfaces : [];
  if (!list.length){
    el.netIfaceMenu.innerHTML = '<div class="iface-empty">未发现其他网络接口</div>';
  } else {
    el.netIfaceMenu.innerHTML = list.map(it=>{
      const name = String(it.name || '—');
      const on = ifaceSame(name, selectedIface);
      const ips = (()=>{ const r = ifaceIps(active && active.lastStats, it); return [...r.ip4, ...r.ip6]; })();
      const ipText = ips.join(' · ');
      return `<button class="iface-item${on ? ' active' : ''}" type="button" data-iface="${esc(name)}" title="${esc(ipText || '未获取到 IP')}">
        <span class="iface-name">${esc(name)}</span>
        <span class="iface-meta"><b>↑ ${fmtSpeed(it.tx)}</b><b>↓ ${fmtSpeed(it.rx)}</b></span>
      </button>`;
    }).join('');
    el.netIfaceMenu.querySelectorAll('.iface-item').forEach(btn=>{
      btn.addEventListener('mouseenter', ()=>{
        const it = lastIfaces.find(x=>x.name === btn.dataset.iface) || lastIfaces.find(x=>ifaceSame(x.name, btn.dataset.iface));
        if (!it) return;
        const ip = ifaceIps(active && active.lastStats, it);
        lastNetIp4 = ip.ip4;
        lastNetIp6 = ip.ip6;
        showNetIpTip(btn);
      });
      btn.addEventListener('mouseleave', ()=>{
        hideNetIpTip();
        const cur = lastIfaces.find(x=>x.name === selectedIface) || lastIfaces.find(x=>ifaceSame(x.name, selectedIface));
        if (cur){
          const ip = ifaceIps(active && active.lastStats, cur);
          lastNetIp4 = ip.ip4;
          lastNetIp6 = ip.ip6;
        }
      });
    });
  }
  el.netIfaceMenu.hidden = false;
  netMenuOpen = true;
  const eye = document.getElementById('netEye');
  const b = eye ? eye.getBoundingClientRect() : el.netIfaceRow.getBoundingClientRect();
  const mw = el.netIfaceMenu.offsetWidth || 250;
  const mh = el.netIfaceMenu.offsetHeight || 100;
  let left = Math.min(window.innerWidth - mw - 8, Math.max(8, b.right - mw));
  let top = b.bottom + 6;
  if (top + mh > window.innerHeight - 8) top = Math.max(8, b.top - mh - 6);
  el.netIfaceMenu.style.left = left + 'px';
  el.netIfaceMenu.style.top = top + 'px';
  if (eye){ eye.classList.add('on'); eye.setAttribute('aria-pressed', 'true'); eye.title = '收起网络接口列表'; }
}
function applyNet(s){
  const st = s.lastStats || {};
  lastIfaces = Array.isArray(st.ifaces) ? st.ifaces : [];
  if (selectedIface && !lastIfaces.some(x=>ifaceSame(x.name, selectedIface))) selectedIface = '';
  if (!selectedIface) selectedIface = (lastIfaces[0] && lastIfaces[0].name) || st.iface || '';
  const item = lastIfaces.find(x=>x.name === selectedIface) || lastIfaces.find(x=>ifaceSame(x.name, selectedIface));
  el.netIface.textContent = selectedIface || '—';
  el.netRx.textContent = fmtSpeed(item ? item.rx : (st.net ? st.net.rx : 0));
  el.netTx.textContent = fmtSpeed(item ? item.tx : (st.net ? st.net.tx : 0));
  const ips = ifaceIps(st, item);
  lastNetIp4 = ips.ip4;
  lastNetIp6 = ips.ip6;
}
if (el.netIfaceRow){
  el.netIfaceRow.addEventListener('mouseenter', ()=>showNetIpTip());
  el.netIfaceRow.addEventListener('mouseleave', hideNetIpTip);
  el.netIfaceRow.addEventListener('click', ()=>{
    if (el.netIpTip && el.netIpTip.hidden) showNetIpTip(); else hideNetIpTip();
  });
  window.addEventListener('scroll', hideNetIpTip, true);
  const eye = document.getElementById('netEye');
  if (eye) eye.addEventListener('click', (e)=>{
    e.stopPropagation();
    hideNetIpTip();
    if (netMenuOpen) hideIfaceMenu(); else renderIfaceMenu();
  });
  if (el.netIfaceMenu){
    el.netIfaceMenu.addEventListener('click', (e)=>{
      e.stopPropagation();
      const b = e.target.closest('.iface-item');
      if (!b) return;
      selectedIface = b.dataset.iface || '';
      hideIfaceMenu();
      if (active) applyNet(active);
    });
  }
  document.addEventListener('click', (e)=>{
    if (!netMenuOpen) return;
    if (el.netIfaceMenu && el.netIfaceMenu.contains(e.target)) return;
    const eye = document.getElementById('netEye');
    if (eye && eye.contains(e.target)) return;
    hideIfaceMenu();
  });
}
function renderStats(s, d){
  s.lastStats = d;
  if (d && d.lat !== undefined){
    s.latency = +d.lat;
    if (s === active) updateLatency(s);
  }
  const net = d.net || { rx:0, tx:0 };
  const now = Date.now();
  if (s.net.last > 0){
    const dt = Math.min(10, (now - s.net.last) / 1000);
    s.net.rxSum += (+net.rx || 0) * dt;
    s.net.txSum += (+net.tx || 0) * dt;
  }
  s.net.last = now;
  s.net.rx = +net.rx || 0; s.net.tx = +net.tx || 0;
  s.net.max = Math.max(s.net.max * 0.96, s.net.rx, s.net.tx, 32768);
  if (s === active) applyStats(s, d);
}
function sortProcs(list){
  const key = procSortKey;
  const dir = procSortDir === 'asc' ? 1 : -1;
  return list.slice().sort((a, b)=>{
    const av = key === 'cpu' ? (+a.cpu || 0) : (+a.mem || 0);
    const bv = key === 'cpu' ? (+b.cpu || 0) : (+b.mem || 0);
    if (av !== bv) return (av - bv) * dir;
    return (+a.pid || 0) - (+b.pid || 0);
  });
}
function fitProcColumns(procs){
  const host = document.querySelector('.side-col > .panel-proc') || document.querySelector('.panel-proc');
  if (!host) return;
  const seqChars = Math.max(1, String(procs.length || 0).length);
  const pidChars = Math.max(5, ...procs.map(p=>String(p.pid || '').length));
  const cpuChars = Math.max(4, ...procs.map(p=>(+p.cpu || 0).toFixed(1).length));
  const memChars = Math.max(4, ...procs.map(p=>(+p.mem || 0).toFixed(1).length));
  host.style.setProperty('--proc-seq-w', `calc(${seqChars}ch + 22px)`);
  host.style.setProperty('--proc-pid-w', `calc(${pidChars}ch + 22px)`);
  host.style.setProperty('--proc-cpu-w', `calc(${cpuChars}ch + 22px)`);
  host.style.setProperty('--proc-mem-w', `calc(${memChars}ch + 22px)`);
}
function updateProcSortUI(){
  const cpu = document.getElementById('procSortCpu');
  const mem = document.getElementById('procSortMem');
  if (cpu){
    cpu.textContent = procSortKey === 'cpu' ? (procSortDir === 'asc' ? '▲' : '▼') : '▼';
    cpu.classList.toggle('on', procSortKey === 'cpu');
  }
  if (mem){
    mem.textContent = procSortKey === 'mem' ? (procSortDir === 'asc' ? '▲' : '▼') : '▼';
    mem.classList.toggle('on', procSortKey === 'mem');
  }
}
let procSortKey = 'cpu', procSortDir = 'desc';
function setStatBadge(node, pct){
  if (!node) return;
  node.classList.remove('warn','crit');
  if (pct >= 88){ node.textContent = '偏高'; node.classList.add('crit'); }
  else if (pct >= 72){ node.textContent = '较高'; node.classList.add('warn'); }
  else node.textContent = '正常';
}

let coreExpanded = false, lastPerCore = [];
function renderCoreUsage(list){
  lastPerCore = list || [];
  if (!el.coreSection) return;
  if (el.cpuCoresLabel && lastPerCore.length) el.cpuCoresLabel.textContent = `${lastPerCore.length} 核`;
  if (!lastPerCore.length){
    el.coreSection.hidden = true;
    el.coreList.innerHTML = '';
    el.coreRange.textContent = '—';
    return;
  }
  let maxI = 0, minI = 0, maxV = lastPerCore[0], minV = lastPerCore[0];
  for (let i = 1; i < lastPerCore.length; i++){
    if (lastPerCore[i] > maxV){ maxV = lastPerCore[i]; maxI = i; }
    if (lastPerCore[i] < minV){ minV = lastPerCore[i]; minI = i; }
  }
  el.coreRange.textContent = `max C${maxI} ${Math.round(maxV)}% · min C${minI} ${Math.round(minV)}%`;
  if (!coreExpanded){
    el.coreSection.hidden = true;
    el.coreList.innerHTML = '';
    if (el.cpuCoresBtn){
      el.cpuCoresBtn.classList.remove('open');
      el.cpuCoresBtn.title = '展开每核心使用率';
    }
    return;
  }
  let html = '';
  for (let i = 0; i < lastPerCore.length; i++){
    const p = Math.max(0, Math.min(100, Number(lastPerCore[i]) || 0));
    html += `<div class="core-row"><span class="core-name">${i}</span><span class="core-bar"><i style="width:${p}%"></i></span><span class="core-pct">${Math.round(p)}%</span></div>`;
  }
  el.coreList.innerHTML = html;
  el.coreSection.hidden = false;
  if (el.cpuCoresBtn){
    el.cpuCoresBtn.classList.add('open');
    el.cpuCoresBtn.title = '收起每核心使用率';
  }
}
if (el.cpuCoresBtn){
  el.cpuCoresBtn.addEventListener('click', ()=>{
    if (!lastPerCore.length) return;
    coreExpanded = !coreExpanded;
    renderCoreUsage(lastPerCore);
  });
}

function applyStats(s, d){
  if (!d){ resetStatsDom(); return; }
  if (d.os){
    el.ovOs.textContent = d.os;
    el.ovOs.title = [d.os, d.kernel].filter(Boolean).join(' · ');
  } else if (d.kernel){
    el.ovOs.textContent = d.kernel;
  }
  if (d.host) el.ovHost.textContent = d.host;
  el.ovArch.textContent = d.arch || '—';
  el.ovKernel.textContent = d.kernel || '—';
  if (d.uptime != null){ el.ovUptime.dataset.sec = d.uptime; el.ovUptime.textContent = fmtUptime(d.uptime); }
  if (d.iface) el.netIface.textContent = d.iface;
  lastNetIp4 = d.ipv4 || [];
  lastNetIp6 = d.ipv6 || [];

  const cpu = d.cpu || {};
  const pct = Math.max(0, Math.min(100, +cpu.pct || 0));
  el.cpuPct.textContent = Math.round(pct);
  el.cpuRate.textContent = pct.toFixed(1) + '%';
  el.cpuRingFill.setAttribute('stroke-dasharray', `${(pct * .75).toFixed(2)} ${(100 - pct * .75).toFixed(2)}`);
  el.cpuBar.style.width = Math.min(100, Math.max(0.6, pct)) + '%';
  const uc = cpu.user != null ? Number(cpu.user).toFixed(0) : '—';
  const sc = cpu.sys != null ? Number(cpu.sys).toFixed(0) : '—';
  const wa = cpu.iowait != null ? Number(cpu.iowait).toFixed(0) : '—';
  el.cpuInfo.textContent = `user ${uc}% · sys ${sc}% · iowait ${wa}%`;
  if (d.cores) el.cpuCoresLabel.textContent = `${d.cores} 核`;
  renderCoreUsage(d.perCore || []);

  const mem = d.mem || {};
  const total = +mem.total || 0, used = +mem.used || 0, cache = +mem.cache || 0;
  const mp = total ? (used/total*100) : 0;
  el.memPct.textContent = Math.round(mp);
  el.memRamPct.textContent = mp.toFixed(1) + '%';
  el.memRingFill.setAttribute('stroke-dasharray', `${(mp * .75).toFixed(2)} ${(100 - mp * .75).toFixed(2)}`);
  el.memUsed.style.width = (total ? used/total*100 : 0) + '%';
  el.memCache.style.width = (total ? Math.min(cache, total-used)/total*100 : 0) + '%';
  el.memText.textContent = `${fmtBytes(used, true)} / ${fmtBytes(total, true)}`;
  const swapTotal = +mem.swapTotal || 0, swapUsed = +mem.swapUsed || 0;
  const sp = swapTotal ? (swapUsed / swapTotal * 100) : 0;
  el.swapPct.textContent = Math.round(sp) + '%';
  el.swapUsed.style.width = (swapTotal ? sp : 0) + '%';
  el.swapText.textContent = swapTotal
    ? `${fmtBytes(swapUsed, true)} / ${fmtBytes(swapTotal, true)}`
    : '无';

  applyNet(s);

  const disks = d.disks || [];
  if (disks.length){
    el.diskList.innerHTML = disks.map(x=>{
      const p = Math.max(0, Math.min(100, +x.pct || 0));
      const cls = p > 88 ? 'crit' : (p > 72 ? 'warn' : '');
      return `<div class="disk-item" data-path="${esc(x.mnt || x.fs || '')}" title="双击复制路径">
        <div class="disk-top"><span class="disk-mnt">${esc(x.mnt || x.fs || '?')}</span><span class="disk-pct ${cls}">${p}%</span></div>
        <div class="disk-bar"><div class="disk-fill ${cls}" style="width:${p || 1}%"></div></div>
        <div class="disk-use">${fmtBytes(x.used, true)} / ${fmtBytes(x.size, true)}</div>
      </div>`;
    }).join('');
  } else {
    el.diskList.innerHTML = '<div class="disk-empty">—</div>';
  }

  const procs = sortProcs(d.procs || []);
  fitProcColumns(procs);
  el.procCount.textContent = procs.length + (d.procTotal ? ' / ' + d.procTotal : '');
  if (procs.length){
    el.procEmpty.hidden = true;
    el.procBody.innerHTML = procs.map((p, idx)=>{
      const c = +p.cpu || 0;
      return `<tr data-pid="${p.pid}" data-cmd="${esc(p.cmd)}" title="双击 PID 复制；右键终止进程">
        <td class="c-seq">${idx + 1}</td>
        <td class="proc-pid" title="双击复制 PID ${p.pid}">${p.pid}</td>
        <td class="c-cpu ${c > 60 ? 'hot' : ''}">${c.toFixed(1)}</td>
        <td class="c-mem">${(Number(p.mem) || 0).toFixed(1)}</td>
        <td class="cmd" title="${esc(p.cmd)}">${esc(p.cmd)}</td>
      </tr>`;
    }).join('');
  } else {
    el.procBody.innerHTML = '';
    el.procEmpty.hidden = false;
  }
  updateCounters(s);
}
document.querySelectorAll('.proc-sort').forEach(th=>{
  th.addEventListener('click', ()=>{
    const key = th.dataset.sort === 'mem' ? 'mem' : 'cpu';
    if (procSortKey === key) procSortDir = procSortDir === 'asc' ? 'desc' : 'asc';
    else { procSortKey = key; procSortDir = 'desc'; }
    updateProcSortUI();
    if (active && active.lastStats) applyStats(active, active.lastStats);
  });
});
updateProcSortUI();

 
function initSideTabs(){
  const tabs = Array.from(document.querySelectorAll('.side-tab'));
  const panes = {
    perf: document.getElementById('tabPerf'),
    proc: document.getElementById('tabProc'),
    disk: document.getElementById('tabDisk')
  };
  function activate(name){
    if (!panes[name]) return;
    tabs.forEach(t=>{
      const on = t.dataset.sideTab === name;
      t.classList.toggle('active', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    Object.keys(panes).forEach(k=>{ panes[k].hidden = k !== name; });
  }
  tabs.forEach(t=>{
    t.addEventListener('mouseenter', ()=>activate(t.dataset.sideTab));
    t.addEventListener('click', ()=>activate(t.dataset.sideTab));
    t.addEventListener('focus', ()=>activate(t.dataset.sideTab));
  });
  activate('perf');
}

 
function initGaugeTicks(){
  document.querySelectorAll('[data-gauge-ticks]').forEach(g=>{
    let html = '';
    for (let i=0;i<=8;i++){
      const a = Math.PI - i * Math.PI / 8;
      const ca = Math.cos(a), sa = Math.sin(a);
      const r2 = i % 2 === 0 ? 32.5 : 34;
      html += `<line x1="${(50+38*ca).toFixed(2)}" y1="${(52-38*sa).toFixed(2)}" x2="${(50+r2*ca).toFixed(2)}" y2="${(52-r2*sa).toFixed(2)}"></line>`;
    }
    g.innerHTML = html;
  });
}

function resetStatsDom(){
  ['ovHost','ovOs','ovArch','ovKernel','ovUptime','ovFp'].forEach(k=>{ if(el[k]){ el[k].textContent = '—'; el[k].title = ''; } });
  if (el.ovFp) el.ovFp.classList.remove('has-fp', 'changed');
  el.cpuPct.textContent = '0'; el.cpuRate.textContent = '0.0%'; el.cpuBar.style.width = '0%'; el.cpuInfo.textContent = '—';
  el.cpuRingFill.setAttribute('stroke-dasharray', '0 100');
  el.cpuCoresLabel.textContent = '— 核'; el.cpuCoresBtn.classList.remove('open');
  lastPerCore = []; coreExpanded = false;
  el.coreSection.hidden = true; el.coreList.innerHTML = ''; el.coreRange.textContent = '—';
  el.memPct.textContent = '0'; el.memRamPct.textContent = '0.0%';
  el.memRingFill.setAttribute('stroke-dasharray', '0 100');
  el.memUsed.style.width = '0%'; el.memCache.style.width = '0%';
  el.memText.textContent = '—';
  el.swapPct.textContent = '0%'; el.swapUsed.style.width = '0%'; el.swapText.textContent = '—';
  el.diskList.innerHTML = '<div class="disk-empty">—</div>';
  el.procBody.innerHTML = ''; el.procEmpty.hidden = false; el.procCount.textContent = '0';
  el.netRx.textContent = '0 B/s'; el.netTx.textContent = '0 B/s'; el.netIface.textContent = '—';
  lastNetIp4 = []; lastNetIp6 = []; lastIfaces = []; selectedIface = ''; hideIfaceMenu(); hideNetIpTip();
}



function serialClearLogRemote(p){
  if (!p) return;
  if (p.ws && p.ws.readyState === 1){
    wsSend(p, {t:'serial_log_clear'});
    return;
  }
  const q = p.serial || {};
  const port = String(q.port || p.host || '');
  if (!port) return;
  fetch('/serial/log/clear?port=' + encodeURIComponent(port) +
        '&dir=' + encodeURIComponent(q.logDir || ''), {cache:'no-store'}).catch(()=>{});
}
 
function clearTermKeepPrompt(keepBanner){
  const sp = active && active.kind === 'ssh' && active.serialView ? active.serialPane : null;
  const target = sp || (active && active.kind === 'serial' ? active : null);
  const t = sp ? sp.term : (active && active.term);
  if (!t) return;
  let keep = '';
  try {
    const buf = t.buffer.active;
    const line = buf.getLine(buf.baseY + buf.cursorY);
    if (line && buf.cursorX > 0){
      keep = line.translateToString(false, 0, buf.cursorX);
    }
  } catch(e){}
  t.reset();
  try { t.clear(); } catch(e){}
  if (target) target.serialLineStart = true;
  if (target) target.serialHlState = {list:[]};
  if (target) resetSerialPretty(target);
  if (keepBanner !== false && target && target.serialBanner) t.write('\x1b[32m' + target.serialBanner + '\x1b[0m\r\n');
  if (keep) t.write('\x1b[0m' + keep);
  serialClearLogRemote(serialTargetForUi());
  const logTarget = serialTargetForUi();
  if (logTarget) updateSerialLogView(logTarget, true);
}
el.btnClear.addEventListener('click', ()=>{ hideTermCopyFab(); clearTermKeepPrompt(); });
if (el.btnCopyAll){
  el.btnCopyAll.title = '复制选中内容；未选中时复制全部（Ctrl+C）';
  el.btnCopyAll.addEventListener('click', ()=>{
    const tv = currentTermView();
    if (!tv.term){ toast('当前没有可复制的会话', 'err'); return; }
    copyTermContent(tv.term, {mode:'auto', serial:tv.serial});
  });
}
window.addEventListener('resize', scheduleTermFit);


if (window.ResizeObserver && el.termHost){
  new ResizeObserver(()=>{
    if (termRemoteHold > 0) return;
    scheduleTermFit();
  }).observe(el.termHost);
}
requestAnimationFrame(()=>scheduleTermFit());
enhanceModalSelects();

 
document.addEventListener('contextmenu', (e)=>{ e.preventDefault(); }, true);
document.addEventListener('keydown', (e)=>{
  const key = (e.key || '').toLowerCase();
  if (e.key === 'F5' || ((e.ctrlKey || e.metaKey) && (key === 'r' || key === 'f5'))){
    e.preventDefault();
    e.stopPropagation();
  }
}, true);

function tickClock(){
  const d = new Date();
  const p = v=>String(v).padStart(2, '0');
  el.stClock.textContent =
    `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}
setInterval(tickClock, 1000); tickClock();

loadLocalInfo();
migrateQuickCmds();
loadCmds();
loadPresets();
showEmptyState();
initVault();

 
const ctrl = { ws:null };
function connectCtrl(){
  const ws = new WebSocket(wsUrl());
  ctrl.ws = ws;
  ws.onclose = ()=>{ ctrl.ws = null; setTimeout(connectCtrl, 2500); };
  ws.onerror = ()=>{};
  ws.onmessage = (ev)=>{
    let m; try { m = JSON.parse(ev.data); } catch(e){ return; }
    if (m.t === 'hello') updateConnToggle(active);
  };
}
let ctrlBooted = false;
function bootCtrl(){
  if (ctrlBooted) return;
  ctrlBooted = true;
  connectCtrl();
}
const scheduleCtrl = ()=>{
  const start = ()=>{ if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(bootCtrl, { timeout: 1500 }); else setTimeout(bootCtrl, 300); };
  if (window.__onlylinkOnReady) window.__onlylinkOnReady(start, 120);
  else setTimeout(start, 300);
};
scheduleCtrl();


 
const apiBridge = { cfg:null, busy:false, busyAt:0, lastTry:0, snapBusy:false, snapAt:0, adbAt:0 };

function apiEl(id){ return document.getElementById(id); }

 
function apiFetch(url, opts, ms){
  const ctrl = new AbortController();
  const timer = setTimeout(()=>{ try{ ctrl.abort(); }catch(e){} }, ms || 3000);
  const o = Object.assign({}, opts || {}, { signal: ctrl.signal });
  return fetch(url, o).finally(()=>clearTimeout(timer));
}
let apiPublishTimer = 0;
function apiStartPublishTimer(){
  if (apiPublishTimer) return;
  apiPublishTimer = setInterval(apiPublish, 1200);
}
function apiStopPublishTimer(){
  if (apiPublishTimer){ clearInterval(apiPublishTimer); apiPublishTimer = 0; }
}


async function apiLoadConfig(){
  try{
    const r = await apiFetch('/uiapi/config', { cache:'no-store' });
    const j = await r.json();
    if (j && j.config){
      apiBridge.cfg = j.config;
      apiRenderPane();
      if (j.config.enabled) apiStartPublishTimer();
      else apiStopPublishTimer();
    }
  }catch(e){}
}

function apiRenderPane(){
  const c = apiBridge.cfg; if (!c) return;
  const setTxt = (id, v)=>{ const n = apiEl(id); if (n) n.textContent = (v === undefined || v === null || v === '') ? '—' : v; };
  const setChk = (id, v)=>{ const n = apiEl(id); if (n) n.checked = !!v; };
  setChk('apiEnabled', c.enabled);
  setChk('apiPermView', c.view);
  setChk('apiPermControl', c.control);
  setChk('apiPermReconnect', c.reconnect);
  setChk('apiPermCommand', c.command);
  setChk('apiPermCreate', c.create);
  setChk('apiPermOpen', c.open);
  setChk('apiPermDelete', c.delete);
  setChk('apiPermResetPass', c.resetPassword);
  setChk('apiPermSerialView', c.serialView);
  setChk('apiPermSerialControl', c.serialControl);
  setChk('apiPermSerialReconnect', c.serialReconnect);
  setChk('apiPermSerialCommand', c.serialCommand);
  setChk('apiPermSerialClearLog', c.serialClearLog);
  setChk('apiPermSerialCreate', c.serialCreate);
  setChk('apiPermSerialOpen', c.serialOpen);
  setChk('apiPermSerialDelete', c.serialDelete);
  setChk('apiPermAdbView', c.adbView);
  setChk('apiPermAdbControl', c.adbControl);
  setChk('apiPermAdbReconnect', c.adbReconnect);
  setChk('apiPermAdbShell', c.adbShell);
  setChk('apiPermAdbApp', c.adbApp);
  setChk('apiPermAdbFile', c.adbFile);
  setChk('apiPermAdbProcess', c.adbProcess);
  setChk('apiPermAdbInput', c.adbInput);
  setChk('apiPermAdbScreenshot', c.adbScreenshot);
  setChk('apiPermAdbReboot', c.adbReboot);
  setChk('apiPermAdbBackup', c.adbBackup);
  setChk('apiPermAdbScreen', c.adbScreen);
  setChk('apiPermAdbRecord', c.adbRecord);
  setChk('apiPermAdbCreate', c.adbCreate);
  setChk('apiPermAdbOpen', c.adbOpen);
  setChk('apiPermAdbDelete', c.adbDelete);
  setTxt('apiBase', c.base);
  setTxt('apiToken', c.token);
  const mcp = c.mcp || (c.base || '').replace(/\/api$/, '/mcp');
  setTxt('apiMcp', mcp);
  let ep = c.endpointPath || '';
  ep = ep.replace(/^.*(?=\\ONLYLINK\\api-endpoint\.json$)/i, '%LOCALAPPDATA%');
  setTxt('apiEndpointPath', ep);
  const off = !c.enabled;
  const sshOff = off || !c.view;
  const serialOff = off || !c.serialView;
  const adbOff = off || !c.adbView;
  const setDisabled = (ids, disabled)=>{
    ids.forEach(id=>{ const n = apiEl(id); if (n) n.disabled = disabled; });
  };
  setDisabled(['apiPermView','apiPermSerialView','apiPermAdbView'], off);
  setDisabled(['apiPermControl','apiPermReconnect','apiPermCommand','apiPermCreate','apiPermOpen','apiPermDelete'], sshOff);
  setDisabled(['apiPermResetPass'], off);
  setDisabled(['apiPermSerialControl','apiPermSerialReconnect','apiPermSerialCommand','apiPermSerialClearLog','apiPermSerialCreate','apiPermSerialOpen','apiPermSerialDelete'], serialOff);
  setDisabled(['apiPermAdbControl','apiPermAdbReconnect','apiPermAdbShell','apiPermAdbApp','apiPermAdbFile','apiPermAdbProcess','apiPermAdbInput','apiPermAdbScreenshot','apiPermAdbReboot','apiPermAdbBackup','apiPermAdbScreen','apiPermAdbRecord','apiPermAdbCreate','apiPermAdbOpen','apiPermAdbDelete'], adbOff);
  if (typeof apiRefreshBrief === 'function') apiRefreshBrief();
}

async function apiSaveConfig(){
  const on = !!(apiEl('apiEnabled') && apiEl('apiEnabled').checked);
  const view = !!(apiEl('apiPermView') && apiEl('apiPermView').checked);
  const serialView = !!(apiEl('apiPermSerialView') && apiEl('apiPermSerialView').checked);
  const adbView = !!(apiEl('apiPermAdbView') && apiEl('apiPermAdbView').checked);
  const chk = (id, gate) => gate && !!(apiEl(id) && apiEl(id).checked);
  const control = chk('apiPermControl', view);
  const reconnect = chk('apiPermReconnect', view);
  const command = chk('apiPermCommand', view);
  const create = chk('apiPermCreate', view);
  const open = chk('apiPermOpen', view);
  const del = chk('apiPermDelete', view);
  const resetPassword = !!(apiEl('apiPermResetPass') && apiEl('apiPermResetPass').checked);
  const serialControl = chk('apiPermSerialControl', serialView);
  const serialReconnect = chk('apiPermSerialReconnect', serialView);
  const serialCommand = chk('apiPermSerialCommand', serialView);
  const serialClearLog = chk('apiPermSerialClearLog', serialView);
  const serialCreate = chk('apiPermSerialCreate', serialView);
  const serialOpen = chk('apiPermSerialOpen', serialView);
  const serialDelete = chk('apiPermSerialDelete', serialView);
  const adbControl = chk('apiPermAdbControl', adbView);
  const adbReconnect = chk('apiPermAdbReconnect', adbView);
  const adbShell = chk('apiPermAdbShell', adbView);
  const adbApp = chk('apiPermAdbApp', adbView);
  const adbFile = chk('apiPermAdbFile', adbView);
  const adbProcess = chk('apiPermAdbProcess', adbView);
  const adbInput = chk('apiPermAdbInput', adbView);
  const adbScreenshot = chk('apiPermAdbScreenshot', adbView);
  const adbReboot = chk('apiPermAdbReboot', adbView);
  const adbBackup = chk('apiPermAdbBackup', adbView);
  const adbScreen = chk('apiPermAdbScreen', adbView);
  const adbRecord = chk('apiPermAdbRecord', adbView);
  const adbCreate = chk('apiPermAdbCreate', adbView);
  const adbOpen = chk('apiPermAdbOpen', adbView);
  const adbDelete = chk('apiPermAdbDelete', adbView);
  const payload = { enabled:on, view:view, control:control, reconnect:reconnect, command:command,
                    create:create, open:open, delete:del, resetPassword:resetPassword,
                    serialView:serialView, serialControl:serialControl, serialReconnect:serialReconnect,
                    serialCommand:serialCommand,
                    serialClearLog:serialClearLog,
                    serialCreate:serialCreate, serialOpen:serialOpen, serialDelete:serialDelete,
                    adbView:adbView, adbControl:adbControl, adbReconnect:adbReconnect,
                    adbShell:adbShell, adbApp:adbApp, adbFile:adbFile, adbProcess:adbProcess,
                    adbInput:adbInput, adbScreenshot:adbScreenshot, adbReboot:adbReboot,
                    adbBackup:adbBackup, adbScreen:adbScreen, adbRecord:adbRecord,
                    adbCreate:adbCreate, adbOpen:adbOpen, adbDelete:adbDelete };
  try{
    const r = await apiFetch('/uiapi/config', {
      method:'POST', headers:{ 'Content-Type':'application/json' }, body: JSON.stringify(payload)
    });
    const j = await r.json();
    if (j && j.config){
      apiBridge.cfg = j.config;
      apiRenderPane();
      if (on){ apiStartPublishTimer(); apiPublish(); }
      else apiStopPublishTimer();
    }
  }catch(e){}
}

function apiTail(s){
  try{
    const buf = s && s.term && s.term.buffer && s.term.buffer.active;
    if (!buf) return '';
    const end = buf.baseY + buf.cursorY;
    const start = Math.max(0, end - 79);
    const lines = [];
    for (let i = start; i <= end; i++){
      const L = buf.getLine(i);
      if (L) lines.push(L.translateToString(true));
    }
    while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
    return lines.join('\n');
  }catch(e){ return ''; }
}

function apiSessionInfo(s){
  const o = {
    no: s.no, kind: s.kind, note: s.note || '', state: s.mode || 'idle',
    host: s.kind === 'adb' ? (s.adbSerial || s.host || '') : (s.host || ''),
    port: s.kind === 'adb' ? 0 : (s.port || 0), user: s.user || '',
    cols: s.cols || 0, rows: s.rows || 0,
    rx: s.rx || 0, tx: s.tx || 0,
    serial: null, tail: apiTail(s)
  };
  if (s.kind === 'serial' || s.serial){
    const q = s.serial || {};
    o.serial = { port: q.port || '', baud: q.baud || 0, hex: !!q.hex, timestamp: q.timestamp !== false, echo: !!q.echo };
  }
  if (s.kind === 'adb'){
    o.adb = { serial: o.host, view: s.adbView || '', model: s.adbModel || '' };
  }
  return o;
}

 
function apiCards(){
  const out = [];
  (presetList || []).forEach((p, i)=>{
    out.push({ kind:'ssh', index:i, id:'ssh:' + i, name:p.note || p.host,
               host:p.host, port:+p.port || 22, user:p.user || 'root' });
  });
  (loadSerialProfiles() || []).forEach((p, i)=>{
    out.push({ kind:'serial', index:'s' + i, id:p.id, name:p.note || p.port,
               com:p.port, baud:+p.baud || 1500000 });
  });
  let adbState = null;
  try{ adbState = (typeof window.__adbApiState === 'function') ? window.__adbApiState() : null; }catch(e){ adbState = null; }
  if (adbState){
    const seen = new Set();
    const devs = Array.isArray(adbState.devices) ? adbState.devices : [];
    (adbState.hosts || []).forEach((h)=>{
      const addr = String(h && h.addr || '').trim();
      if (!addr || seen.has(addr)) return;
      seen.add(addr);
      const d = devs.find(x => x.serial === addr);
      const online = !!(d && d.state === 'device');
      out.push({ kind:'adb', index:'adb:' + addr, id:'adb:' + addr,
                 name:h.note || (d && d.model) || addr, addr:addr, note:h.note || '',
                 saved:true, online:online, serial:online ? addr : '', state:d ? d.state : 'offline',
                 model:(d && d.model) || '', usb:!!(d && d.usb) });
    });
    devs.forEach((d)=>{
      const serial = String(d && d.serial || '').trim();
      if (!serial || seen.has(serial)) return;
      const online = d.state === 'device';
      if (!online && String(d.state || '').toLowerCase() === 'offline') return;
      seen.add(serial);
      out.push({ kind:'adb', index:'adb:' + serial, id:'adb:' + serial,
                 name:d.model || serial, addr:serial, note:'', saved:false,
                 online:online, serial:online ? serial : '', state:d.state || '',
                 model:d.model || '', usb:!!d.usb });
    });
  }
  return out;
}

function apiAdbAddrFromAction(a){
  let t = String(a && (a.host || a.addr) || '').trim();
  if (!t){
    t = String(a && (a.text || a.card) || '').trim();
    if (t.startsWith('adb:')) t = t.slice(4);
  }
  return t.trim();
}

function apiSnapshot(){
  const cfg = apiBridge.cfg;
  const c = cfg || {};
  const allowSsh = !cfg || c.view !== false;
  const allowSerial = !cfg || c.serialView !== false;
  const allowAdb = !cfg || c.adbView !== false;
  const allowKind = (k)=> k === 'serial' ? allowSerial : (k === 'adb' ? allowAdb : allowSsh);
  const all = (sessions || []).filter(s => s && !s.closed);
  const list = all.filter(s => allowKind(s.kind)).map(apiSessionInfo);
  const kinds = all.map(s => ({ no: s.no, kind: s.kind === 'serial' ? 'serial' : (s.kind === 'adb' ? 'adb' : 'ssh') }));
  const activeAllowed = active && !active.closed && allowKind(active.kind);
  const act = activeAllowed ? active.no : 0;
  const sm = document.body.classList.contains('serial-mode') ? 'serial' : (document.body.classList.contains('adb-mode') ? 'adb' : 'ssh');
  let ports = [];
  if (allowSerial){
    try{
      ports = (serialPortItems || []).map(p => ({ port: p.port || p.name || String(p), note: p.note || '' }));
    }catch(e){ ports = []; }
  }
  let adbInfo = { hosts: [], devices: [], discovered: [] };
  if (allowAdb){
    try{
      if (typeof window.__adbApiState === 'function') adbInfo = window.__adbApiState() || adbInfo;
    }catch(e){ adbInfo = { hosts: [], devices: [], discovered: [] }; }
  }
  const cards = apiCards().filter(card => card.kind === 'serial' ? allowSerial : (card.kind === 'adb' ? allowAdb : allowSsh));
  return {
    t:'state', app:'ONLYLINK', api:'1.0', ts: Date.now(),
    mode: sm, active: act,
    counts: {
      total: list.length,
      ssh: list.filter(x => x.kind !== 'serial' && x.kind !== 'adb').length,
      serial: list.filter(x => x.kind === 'serial').length,
      adb: list.filter(x => x.kind === 'adb').length
    },
    sessions: list,
    cards: cards,
    serialPorts: ports,
    adb: adbInfo,
    sessionKinds: kinds
  };
}

function apiSerialDisconnect(s){
  s.serialManualStop = true;
  s.serialAutoRetry = false;
  try { cancelSerialReconnect(s); } catch(e){}
  if (s.ws){
    try { wsSend(s, { t:'disconnect' }); } catch(e){}
    const old = s.ws;
    s.ws = null; s.wsReady = false;
    try { old.close(); } catch(e){}
  }
  setMode(s, 'idle', '串口已关闭');
}

async function apiRunAction(a){
  let ok = false, message = '';
  try{
    const act = a.action;
    const hintKind = String(a.kind || '').trim().toLowerCase();
    const cardKey = String(a.text || a.card || '').trim();
    const adbDirect = !a.session && (hintKind === 'adb' || cardKey.startsWith('adb:'));
    if (act === 'create'){
      const kind = String(a.kind || (a.com ? 'serial' : 'ssh')).toLowerCase();
      const cfg = apiBridge.cfg || {};
      const allowed = kind === 'serial' ? cfg.serialCreate : (kind === 'adb' ? cfg.adbCreate : cfg.create);
      if (!allowed){
        message = '权限不足：需要开启「' + (kind === 'serial' ? '串口新建会话' : (kind === 'adb' ? 'ADB 新建会话' : 'SSH 新建会话')) + '」';
      } else if (kind === 'serial'){
        const com = String(a.com || '').trim().toUpperCase();
        if (!/^COM\d+$/.test(com)) message = '串口号应为 COM1 这类格式';
        else {
          const old = (loadSerialProfiles() || []).find(x => String(x.port || '').toUpperCase() === com);
          const p = addSerialProfile({ port:com, baud:+a.baud || 1500000, note:String(a.name || '').trim() },
                                     old ? old.id : null);
          ok = true; message = (old ? '已更新串口卡片 ' : '已创建串口卡片 ') + (p.note || com);
        }
      } else if (kind === 'adb'){
        if (typeof window.__adbAddHost !== 'function'){
          message = 'ADB 模块尚未就绪';
        } else {
          const addr = String(a.host || a.addr || '').trim();
          const note = String(a.name || '').trim();
          const r = window.__adbAddHost(addr, note, false);
          if (r && r.ok){ ok = true; message = '已创建 ADB 设备 ' + (note || r.addr || addr); }
          else message = (r && r.error) || 'ADB 地址格式不正确，请使用 IP:端口';
        }
      } else {
        const host = String(a.host || '').trim();
        if (!host) message = '缺少 host';
        else {
          savePreset({ host, port:+a.port || 22, user:String(a.user || '').trim() || 'root',
                       note:String(a.name || '').trim() });
          ok = true; message = '已创建卡片 ' + (String(a.name || '').trim() || host);
        }
      }
    } else if (act === 'setpass'){
      const key = String(a.text || a.card || '');
      const card = apiCards().find(c => c.kind === 'ssh' && (String(c.index) === key || c.id === key));
      const cfg = apiBridge.cfg || {};
      if (!cfg.resetPassword){
        message = '权限不足：需要开启「重置密码」';
      } else if (!card){
        message = '卡片不存在：' + key;
      } else {
        const newPass = String(a.password || '');
        if (!newPass){ message = '缺少 password（只接受新密码）'; }
        else {
          const p = presetList[card.index];
          if (!p) message = '卡片不存在';
          else {
            p.pass = newPass;
            p.passKeep = false;
            p.remember = true;
            persistPresets(presetList.slice());
            ok = true;
            message = '已重置密码（不会返回旧密码）';
          }
        }
      }
    } else if (act === 'clearlog'){
      const key = String(a.text || a.card || '');
      const card = apiCards().find(c => c.kind === 'serial' && (String(c.index) === key || c.id === key));
      const cfg = apiBridge.cfg || {};
      if (!cfg.serialClearLog){
        message = '权限不足：需要开启「串口清空日志」';
      } else if (!card){
        message = '串口会话不存在：' + key;
      } else {
        const p = loadSerialProfiles().find(x => x.id === card.id);
        if (!p) message = '串口会话不存在';
        else {
          const sess = (sessions || []).find(x => x && !x.closed && x.kind === 'serial' && x.profileId === p.id);
          serialClearLogRemote(sess || p);
          if (sess && sess.term){ try { sess.term.clear(); } catch(e){} }
          ok = true;
          message = '已清空串口日志';
        }
      }
    } else if ((act === 'disconnect' || act === 'reconnect') && adbDirect){
      const cfg = apiBridge.cfg || {};
      const addr = apiAdbAddrFromAction(a);
      const allowed = act === 'disconnect' ? cfg.adbControl : cfg.adbReconnect;
      if (!allowed){
        message = '权限不足：需要开启「ADB ' + (act === 'disconnect' ? '断开连接' : '连接设备') + '」';
      } else if (!addr){
        message = '缺少 ADB 设备地址';
      } else if (act === 'disconnect'){
        if (typeof window.__adbApiDisconnect !== 'function') message = 'ADB 模块尚未就绪';
        else {
          const r = await window.__adbApiDisconnect(addr);
          if (r && r.ok){ ok = true; message = r.msg || ('已断开 ' + addr); }
          else message = (r && r.error) || '断开失败';
        }
      } else {
        if (typeof window.__adbApiConnect !== 'function') message = 'ADB 模块尚未就绪';
        else {
          const r = await window.__adbApiConnect(addr, false);
          if (r && r.ok){ ok = true; message = r.msg || ('已连接 ' + addr); }
          else message = (r && r.error) || '连接失败';
        }
      }
    } else if (act === 'open' || act === 'delete'){
      const key = String(a.text || '');
      const card = apiCards().find(c => String(c.index) === key || c.id === key);
      if (!card) message = '卡片不存在：' + key;
      else {
        const cfg = apiBridge.cfg || {};
        if (card.kind === 'adb'){
          const allowed = act === 'open' ? cfg.adbOpen : cfg.adbDelete;
          if (!allowed){
            message = '权限不足：需要开启「ADB ' + (act === 'open' ? '打开会话' : '删除会话') + '」';
          } else if (act === 'open'){
            if (card.online && card.serial && typeof window.openAdbSession === 'function'){
              window.openAdbSession(card.serial, card.model);
              ok = true; message = '正在打开 ADB 设备 ' + (card.name || card.addr);
            } else if (typeof window.__adbApiConnect === 'function'){
              const r = await window.__adbApiConnect(card.addr, true);
              if (r && r.ok){ ok = true; message = '正在连接并打开 ADB 设备 ' + (card.addr || card.name); }
              else message = (r && r.error) || '连接失败';
            } else message = 'ADB 模块尚未就绪';
          } else if (!card.saved){
            message = '未保存的 ADB 设备无需删除';
          } else if (typeof window.__adbDeleteHosts === 'function'){
            window.__adbDeleteHosts([card.addr]);
            ok = true; message = '已删除 ' + (card.name || card.addr);
          } else message = 'ADB 模块尚未就绪';
        } else {
          const serial = card.kind === 'serial';
          const allowed = serial
            ? (act === 'open' ? cfg.serialOpen : cfg.serialDelete)
            : (act === 'open' ? cfg.open : cfg.delete);
          if (!allowed){
            message = '权限不足：需要开启「' + (serial ? '串口' : 'SSH') + (act === 'open' ? '打开会话' : '删除会话') + '」';
          } else if (serial){
            const p = (loadSerialProfiles() || []).find(x => x.id === card.id);
            if (!p) message = '串口卡片不存在';
            else if (act === 'open'){ openSerialProfile(p); ok = true; message = '正在打开 ' + (p.note || p.port); }
            else { deleteSerialProfile(p.id); ok = true; message = '已删除 ' + (p.note || p.port); }
          } else {
            const p = presetList[card.index];
            if (!p) message = '卡片不存在';
            else if (act === 'open'){ connectSavedSession(p, card.index); ok = true; message = '正在连接 ' + (p.note || p.host); }
            else {
              const list = presetList.slice();
              list.splice(card.index, 1);
              persistPresets(list);
              ok = true; message = '已删除 ' + (p.note || p.host);
            }
          }
        }
      }
    } else {
      const s = (sessions || []).find(x => x && !x.closed && x.no === a.session);
      if (!s){
        message = '会话不存在';
      } else {
        const cfg = apiBridge.cfg || {};
        const kindKey = s.kind === 'serial' ? 'serial' : (s.kind === 'adb' ? 'adb' : 'ssh');
        const kindName = kindKey === 'serial' ? '串口' : (kindKey === 'adb' ? 'ADB' : 'SSH');
        const kindView = kindKey === 'serial' ? (cfg.serialView !== false) : (kindKey === 'adb' ? (cfg.adbView !== false) : (cfg.view !== false));
        if (act === 'send'){
          const allowed = kindView && (kindKey === 'serial' ? cfg.serialCommand : (kindKey === 'adb' ? cfg.adbShell : cfg.command));
          if (!allowed){
            message = '权限不足：需要开启「' + (kindKey === 'serial' ? '串口发送指令' : (kindKey === 'adb' ? 'ADB Shell 命令' : 'SSH 发送命令')) + '」';
          } else if (kindKey === 'adb' && s.adbView !== 'shell'){
            message = 'ADB 设备会话不支持发送命令，请使用 ADB Shell 会话';
          } else if (s.mode !== 'live') message = kindKey === 'adb' ? 'ADB Shell 未连接' : '会话未连接';
          else {
            let text = a.text || '';
            if (!text){ message = '缺少 text'; }
            else {
              if (!/[\r\n]$/.test(text)) text += '\r';
              onTermData(s, text);
              ok = true; message = kindKey === 'serial' ? '串口指令已发送' : (kindKey === 'adb' ? 'ADB 命令已发送' : '已发送');
            }
          }
        } else if (act === 'reconnect'){
          const allowed = kindView && (kindKey === 'serial' ? cfg.serialReconnect : (kindKey === 'adb' ? cfg.adbReconnect : cfg.reconnect));
          if (!allowed){
            message = '权限不足：需要开启「' + (kindKey === 'serial' ? '串口重新连接' : (kindKey === 'adb' ? 'ADB 连接设备' : 'SSH 重新连接')) + '」';
          } else {
            try {
              if (kindKey === 'serial'){
                if (s.mode === 'live') apiSerialDisconnect(s);
                cancelSerialReconnect(s);
                s.serialManualStop = false;
                s.serialAutoRetry = true;
                openWS(s, serialOpenPayload(s));
              } else if (kindKey === 'adb'){
                if (s.adbView !== 'shell'){ message = 'ADB 设备会话请改用设备地址执行 reconnect'; }
                else {
                  try { if (s.ws) s.ws.close(); } catch(e){}
                  s.ws = null; s.wsReady = false;
                  s.adbManual = false;
                  connectAdbShell(s);
                }
              } else {
                if (s.mode === 'live') disconnectSessionKeepTab(s);
                cancelReconnect(s);
                s.manualDisconnect = false;
                s.liveOnce = true;
                s.sessionEnded = false;
                s.manualRetry = true;
                retryLostSession(s);
              }
              if (!message){
                ok = true;
                message = kindKey === 'serial' ? '正在重新打开串口' : (kindKey === 'adb' ? '正在重新连接 ADB Shell' : '正在重新连接 SSH');
              }
            } catch(e){
              message = '重新连接失败：' + String((e && e.message) || e);
            }
          }
        } else if (act === 'disconnect'){
          const allowed = kindView && (kindKey === 'serial' ? cfg.serialControl : (kindKey === 'adb' ? cfg.adbControl : cfg.control));
          if (!allowed){
            message = '权限不足：需要开启「' + (kindKey === 'serial' ? '串口关闭' : (kindKey === 'adb' ? 'ADB 断开连接' : 'SSH 断开连接')) + '」';
          } else if (kindKey === 'adb' && s.adbView !== 'shell'){
            message = 'ADB 设备会话请改用设备地址执行 disconnect';
          } else if (s.mode !== 'live'){ message = '会话未连接'; }
          else if (kindKey === 'serial'){ apiSerialDisconnect(s); ok = true; message = '串口已关闭'; }
          else if (kindKey === 'adb'){ disconnectAdbShell(s); ok = true; message = 'ADB Shell 已断开'; }
          else { disconnectSessionKeepTab(s); ok = true; message = '已断开'; }
        } else {
          message = '不支持的动作';
        }
      }
    }
  }catch(e){ message = String((e && e.message) || e); }

  const c = apiBridge.cfg;
  if (!c || !c.token) return;
  try{
    await apiFetch('/api/action/result', {
      method:'POST',
      headers:{ 'Content-Type':'application/json', 'X-Api-Token':c.token },
      body: JSON.stringify({ id: a.id, ok: ok, message: message })
    }, 8000);
  }catch(e){}
}

async function apiPublish(){
  const now = Date.now();
  if (!apiBridge.cfg){
     
    if (now - apiBridge.lastTry > 1000){ apiBridge.lastTry = now; apiLoadConfig(); }
    return;
  }
  const c = apiBridge.cfg;
  if (!c.enabled) return;

  if (c.adbView !== false && now - apiBridge.adbAt > 3000){
    apiBridge.adbAt = now;
    try { if (typeof window.__adbApiPoll === 'function') window.__adbApiPoll(); } catch(e){}
  }

  if (!apiBridge.snapBusy){
    apiBridge.snapBusy = true;
    apiBridge.snapAt = now;
    apiFetch('/api/snapshot', {
      method:'POST',
      headers:{ 'Content-Type':'application/json', 'X-Api-Token': c.token || '' },
      body: JSON.stringify(apiSnapshot())
    }, 8000).catch(()=>{}).finally(()=>{ apiBridge.snapBusy = false; });
  }

  if (apiBridge.busy){
    if (now - apiBridge.busyAt < 12000) return;
    apiBridge.busy = false;    
  }
  apiBridge.busy = true;
  apiBridge.busyAt = now;
  try{
     
    const r = await apiFetch('/api/action', { headers:{ 'X-Api-Token': c.token || '' } }, 3000);
    const j = await r.json();
    if (j && Array.isArray(j.actions)){
      for (const a of j.actions) await apiRunAction(a);
    }
  }catch(e){}
  finally{ apiBridge.busy = false; }
}

function apiCopyText(text){
  if (!text) return toast('暂无可复制内容', 'err');
  const done = ()=>toast('已复制', 'ok');
  const legacy = ()=>{
    try{
      const ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.top = '-1000px'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.focus(); ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      if (ok) done(); else toast('复制失败，请手动选中复制', 'err');
    }catch(e){ toast('复制失败，请手动选中复制', 'err'); }
  };
  if (navigator.clipboard && navigator.clipboard.writeText){
    navigator.clipboard.writeText(text).then(done).catch(legacy);
    return;
  }
  legacy();
}

 
function apiMcpConfigText(){
  const c = apiBridge.cfg || {};
  const port = (c.base || '').replace(/^.*:(\d+)\/api$/, '$1');
  const url = c.mcp || ('http://127.0.0.1:' + (port || '端口') + '/mcp');
  return JSON.stringify({
    mcpServers: {
      'ssh-link': { type:'http', url: url, headers: { 'X-Api-Token': c.token || '' } }
    }
  }, null, 2);
}

 
function apiBriefText(){
  const c = apiBridge.cfg || {};
  const base = c.base || 'http://127.0.0.1:（端口）/api';
  const mcp = c.mcp || base.replace(/\/api$/, '/mcp');
  const token = c.token || '（未生成，请在设置 → API 中重置令牌）';
  const flag = v => v ? '开' : '关';
  const L = [];
  L.push('ONLYLINK 本地 API 接入信息');
  L.push('');
  L.push('接口地址：' + base);
  L.push('MCP 地址：' + mcp);
  L.push('访问令牌：' + token);
  L.push('鉴权方式：请求头 X-Api-Token: ' + token + '，或在地址后加 ?token=' + token);
  L.push('端点文件：%LOCALAPPDATA%\\ONLYLINK\\api-endpoint.json（端口变化时以该文件为准）');
  L.push('当前权限（SSH）：查看信息（' + flag(c.view) + '）、发送命令（' + flag(c.command) + '）、断开连接（' + flag(c.control) +
         '）、重新连接（' + flag(c.reconnect) + '）、新建会话（' + flag(c.create) + '）、打开会话（' + flag(c.open) +
         '）、删除会话（' + flag(c.delete) + '）、重置密码（' + flag(c.resetPassword) + '）');
  L.push('当前权限（串口）：查看信息（' + flag(c.serialView) + '）、发送指令（' + flag(c.serialCommand) + '）、清空日志（' + flag(c.serialClearLog) +
         '）、关闭串口（' + flag(c.serialControl) + '）、重新连接（' + flag(c.serialReconnect) + '）、新建会话（' + flag(c.serialCreate) +
         '）、打开会话（' + flag(c.serialOpen) + '）、删除会话（' + flag(c.serialDelete) + '）');
  L.push('当前权限（ADB）：查看信息（' + flag(c.adbView) + '）、断开连接（' + flag(c.adbControl) +
         '）、连接设备（' + flag(c.adbReconnect) + '）、新建会话（' + flag(c.adbCreate) + '）、打开会话（' + flag(c.adbOpen) +
         '）、删除会话（' + flag(c.adbDelete) + '）');
  L.push('ADB 操作权限：Shell 命令（' + flag(c.adbShell) + '）、应用管理（' + flag(c.adbApp) + '）、文件管理（' + flag(c.adbFile) +
         '）、进程管理（' + flag(c.adbProcess) + '）、按键输入（' + flag(c.adbInput) + '）、截图（' + flag(c.adbScreenshot) +
         '）、重启关机（' + flag(c.adbReboot) + '）、分区备份（' + flag(c.adbBackup) + '）、投屏控制（' + flag(c.adbScreen) +
         '）、录屏（' + flag(c.adbRecord) + '）');
  L.push('运行要求：ONLYLINK 保持运行；接口只监听本机 127.0.0.1，界面每秒上报状态，读到的是当前屏幕内容。');
  L.push('');
  L.push('接口一览：');
  L.push('GET  /api/health            存活检查，返回是否启用与端口（无需令牌）');
  L.push('GET  /api/state             完整状态：模式、会话列表、串口端口、ADB 设备、cards 卡片列表（按已授权类型过滤）');
  L.push('GET  /api/sessions          会话列表：no / kind / note / host / port / user / state / rx / tx');
  L.push('GET  /api/serial            串口状态与本机端口（需要串口查看信息权限）');
  L.push('GET  /api/adb               已保存 ADB 设备、在线设备与发现结果（需要 ADB 查看信息权限）');
  L.push('GET  /api/adb/actions       ADB 完整操作列表、参数说明与所需权限（需要 ADB 查看信息权限）');
  L.push('POST /api/adb/exec          同步执行完整 ADB 操作，JSON 请求体与 /adb/api 一致：');
  L.push('  Shell 命令 {"action":"shell","serial":"192.168.1.5:5555","cmd":"pm list packages"}');
  L.push('  禁用应用 {"action":"app","op":"freeze","serial":"192.168.1.5:5555","pkg":"com.example.app"}');
  L.push('  启用应用 {"action":"app","op":"unfreeze","serial":"192.168.1.5:5555","pkg":"com.example.app"}');
  L.push('  应用操作 op=install|uninstall|open|clear|force-stop|export；应用列表 {"action":"apps","serial":"..."} 默认快速返回，加 "meta":true 加载名称与版本（首次较慢）');
  L.push('  文件操作 {"action":"file","op":"push|pull|mkdir|remove|rename|touch|chmod","serial":"...",...}；列目录 {"action":"ls","serial":"...","path":"/sdcard"}');
  L.push('  设备信息 {"action":"info","serial":"..."}；进程 {"action":"processes","serial":"..."}；输入 {"action":"input","serial":"...","cmd":"input keyevent 3"}');
  L.push('  截图 {"action":"screenshot","serial":"..."} 返回 PNG base64；重启 {"action":"reboot","serial":"...","mode":"normal|recovery|bootloader|poweroff"}');
  L.push('  其他：wm_size / foreground / appinfo / appperms / appcomps / appperm / processes / kill / procinfo / shot_save / partitions / backup_start / backup_job / backup_cancel / restore_start / app_data_backup / app_data_restore / jobs / apk_sign / apk_keygen / apk_analyze / fastboot / edl_scan / scrcpy_* / link_test / record_* / logcat_*，详见 GET /api/adb/actions');
  L.push('  权限：查看类需要 ADB 查看信息；shell 需要 Shell 命令，app/appperm/apk_sign/apk_keygen 需要应用管理，file 需要文件管理，kill 需要进程管理，input 需要按键输入，screenshot/shot_save 需要截图，reboot 需要重启关机，backup_start/backup_job/backup_cancel/restore_start/app_data_backup/app_data_restore 需要分区备份/还原，scrcpy_* 需要投屏控制，record_* 需要录屏；connect 需要连接设备，disconnect 需要断开连接。apk_sign / apk_keygen 为本机操作，无需设备在线');
  L.push('GET  /api/terminal?no=1     指定 SSH / 串口 / ADB Shell 会话的最近 80 行终端文本，把 no 换成会话编号');
  L.push('GET  /api/action            待执行动作与最近回执（recent）');
  L.push('POST /api/action            发送动作，JSON 请求体，需要对应类型权限：');
  L.push('  SSH 发命令 {"action":"send","session":1,"text":"ls"}');
  L.push('  串口发指令 {"action":"send","session":2,"text":"AT+RST\\r\\n"}');
  L.push('  ADB 发命令 {"action":"send","session":3,"text":"pm list packages"}');
  L.push('  断开连接 {"action":"disconnect","session":1}');
  L.push('  ADB 断开设备 {"action":"disconnect","kind":"adb","addr":"192.168.1.5:5555"}');
  L.push('  ADB 连接设备 {"action":"reconnect","kind":"adb","addr":"192.168.1.5:5555"}');
  L.push('  新建会话 {"action":"create","kind":"ssh","host":"10.0.0.5","port":22,"user":"root","name":"测试机"}');
  L.push('  串口会话 {"action":"create","kind":"serial","com":"COM3","baud":1500000,"name":"调试口"}');
  L.push('  ADB 设备 {"action":"create","kind":"adb","addr":"192.168.1.5:5555","name":"测试机"}');
  L.push('  打开会话 {"action":"open","card":"0"}      card 填 cards[].index（SSH）或 cards[].id（串口 / ADB）');
  L.push('  删除会话 {"action":"delete","card":"0"}');
  L.push('  清空串口日志 {"action":"clearlog","card":"sp_xxx"}');
  L.push('  重置密码 {"action":"setpass","card":"0","password":"新密码"}');
  L.push('');
  L.push('MCP（推荐）：在 AI 客户端的 MCP 设置里添加 Streamable HTTP 服务器，URL 填 ' + mcp + '，请求头 X-Api-Token: ' + token);
  L.push('可用工具：onlylink_state / onlylink_adb / onlylink_adb_exec / onlylink_adb_shell / onlylink_terminal / onlylink_send（SSH / 串口 / ADB Shell）/ onlylink_disconnect / onlylink_reconnect / onlylink_create_card / onlylink_open_card / onlylink_delete_card / onlylink_clear_serial_log / onlylink_reset_password');
  L.push('配置片段：');
  L.push(apiMcpConfigText());
  L.push('');
  L.push('调用示例：');
  L.push('curl -H "X-Api-Token: ' + token + '" ' + base + '/state');
  L.push('');
  L.push('给 AI 的提示：');
  L.push('1. 先请求 /api/state（或调用 onlylink_state）了解当前会话，sessions[].no 是会话编号，sessions[].kind 是 ssh / serial / adb，tail 是终端片段；adb 字段包含 ADB 在线设备与已保存地址。');
  L.push('2. 需要更完整的输出时请求 /api/terminal?no=编号，一次最多返回 80 行；串口与 ADB Shell 会话同样适用。');
  L.push('3. SSH 动作看「发送命令 / 断开连接 / 重新连接 / 新建会话 / 打开会话 / 删除会话 / 重置密码」；串口动作看「发送指令 / 清空日志 / 关闭串口 / 重新连接 / 新建会话 / 打开会话 / 删除会话」；ADB 动作看「断开连接 / 连接设备 / 新建会话 / 打开会话 / 删除会话」与「Shell 命令 / 应用管理 / 文件管理 / 进程管理 / 按键输入 / 截图 / 重启关机 / 分区备份 / 投屏控制 / 录屏」，三组权限互不替代；ADB 完整操作使用 POST /api/adb/exec 或 onlylink_adb_exec / onlylink_adb_shell。');
  L.push('4. 能用 MCP 就优先用 MCP，onlylink_send 会自动识别会话类型，onlylink_adb 可直接查看 ADB 设备，onlylink_adb_shell 可直接执行 ADB Shell 命令，onlylink_adb_exec 可完成应用管理、文件、进程、截图、重启、投屏、录屏等全部 ADB 操作；执行结果会在返回文本里直接给出。');
  return L.join('\n');
}

function apiRefreshBrief(){
  const c = apiBridge.cfg;
  const n = apiEl('apiMcp');
  if (n && c && c.mcp) n.textContent = c.mcp;
}

(function initApiBridge(){
  const bindClick = (id, fn)=>{ const n = apiEl(id); if (n) n.addEventListener('click', fn); };
  bindClick('apiCopyBase', ()=> apiCopyText(apiBridge.cfg && apiBridge.cfg.base));
  bindClick('apiCopyToken', ()=> apiCopyText(apiBridge.cfg && apiBridge.cfg.token));
  bindClick('apiCopyAll', ()=> apiCopyText(apiBriefText()));
  bindClick('apiCopyMcpUrl', ()=> apiCopyText((apiBridge.cfg && (apiBridge.cfg.mcp || (apiBridge.cfg.base || '').replace(/\/api$/, '/mcp'))) || ''));
  bindClick('apiCopyMcpConfig', ()=> apiCopyText(apiMcpConfigText()));
  bindClick('apiRotate', async ()=>{
    try{
      const r = await apiFetch('/uiapi/config', {
        method:'POST', headers:{ 'Content-Type':'application/json' }, body: JSON.stringify({ rotate:true })
      });
      const j = await r.json();
      if (j && j.config){ apiBridge.cfg = j.config; apiRenderPane(); toast('令牌已重置', 'ok'); }
    }catch(e){}
  });
  const bindPermGroup = (viewId, childIds)=>{
    const view = apiEl(viewId);
    if (!view) return;
    view.addEventListener('change', ()=>{
      const off = !view.checked;
      childIds.forEach(id=>{
        const n = apiEl(id); if (n){ n.disabled = off; if (off) n.checked = false; }
      });
    });
  };
  bindPermGroup('apiPermView',
    ['apiPermCommand','apiPermControl','apiPermReconnect','apiPermCreate','apiPermOpen','apiPermDelete']);  bindPermGroup('apiPermSerialView',
    ['apiPermSerialCommand','apiPermSerialClearLog','apiPermSerialControl','apiPermSerialReconnect','apiPermSerialCreate','apiPermSerialOpen','apiPermSerialDelete']);
  bindPermGroup('apiPermAdbView',
    ['apiPermAdbShell','apiPermAdbApp','apiPermAdbFile','apiPermAdbProcess','apiPermAdbInput','apiPermAdbScreenshot','apiPermAdbReboot','apiPermAdbBackup','apiPermAdbScreen','apiPermAdbRecord','apiPermAdbControl','apiPermAdbReconnect','apiPermAdbCreate','apiPermAdbOpen','apiPermAdbDelete']);
  let apiBooted = false;
  function bootApiBridge(){
    if (apiBooted) return;
    apiBooted = true;
    apiLoadConfig();
  }
  window.__apiBridgeBoot = bootApiBridge;
  const scheduleApi = ()=>{
    const start = ()=>{
      const run = ()=>bootApiBridge();
      if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(run, { timeout: 2500 });
      else setTimeout(run, 1000);
    };
    if (window.__onlylinkOnReady) window.__onlylinkOnReady(start, 250);
    else setTimeout(start, 800);
  };
  scheduleApi();
})();



(function bindAutoScrollbars(){
  const SEL = [
    '.table-scroll','.settings-body','.manage-list','.session-list','.modal-body',
    '.proc-scroll','.quick-list','.hist-items','.preset-menu','.serial-port-menu',
    '.xfer-list','.help-pre','.serial-info-card','.xterm-viewport','#tabPerf',
    '.editor-body','.file-editor-body','.serial-pane-term'
  ].join(',');
  const timers = new WeakMap();
  let hoverScroll = null;
  const scrollable = el => !!el && el.scrollHeight > el.clientHeight + 1;
  const flash = el => {
    if (!el || !scrollable(el)) return;
    el.classList.add('is-scrolling');
    clearTimeout(timers.get(el));
    timers.set(el, setTimeout(()=>el.classList.remove('is-scrolling'), 1300));
  };
  const bind = el => {
    if (!el || el.nodeType !== 1) return;
    

    if (el.classList && el.classList.contains('tree-scroll')) return;
    const cs = getComputedStyle(el);
    if (!/(auto|scroll)/.test(cs.overflowY)) return;
    el.classList.add('scroll-autohide');
    if (el.dataset.scrollAutoBound) return;
    el.dataset.scrollAutoBound = '1';
    el.addEventListener('pointerenter', ()=>flash(el), {passive:true});
  };
  document.querySelectorAll(SEL).forEach(bind);
  const mo = new MutationObserver(records=>{
    for (const r of records){
      for (const n of r.addedNodes){
        if (n.nodeType !== 1) continue;
        if (n.matches && n.matches(SEL)) bind(n);
        if (n.querySelectorAll) n.querySelectorAll(SEL).forEach(bind);
      }
    }
  });
  mo.observe(document.body, {childList:true, subtree:true});
  document.addEventListener('scroll', e=>{
    const el = e.target;
    if (!(el instanceof Element)) return;
    if (!el.classList.contains('scroll-autohide')) bind(el);
    flash(el);
  }, true);
  document.addEventListener('pointerover', e=>{
    const el = e.target && e.target.closest && e.target.closest('.scroll-autohide');
    if (el){ hoverScroll = el; flash(el); }
  }, true);
  document.addEventListener('focusin', e=>{
    const el = e.target && e.target.closest && e.target.closest('.scroll-autohide');
    if (el){ hoverScroll = el; flash(el); }
  }, true);
  document.addEventListener('keydown', e=>{
    if (e.key !== 'Home' && e.key !== 'End') return;
    if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
    const t = e.target;
    if (t && t.closest && t.closest('input,textarea,select,[contenteditable],.xterm, .CodeMirror')) return;
    let sc = t && t.closest && t.closest('.scroll-autohide');
    if (!sc || !scrollable(sc)) sc = hoverScroll;
    if (!sc || !scrollable(sc)) return;
    e.preventDefault();
    sc.scrollTo({top: e.key === 'Home' ? 0 : sc.scrollHeight, behavior:'smooth'});
    flash(sc);
  }, true);
})();

 
let scriptDragState = null, scriptDragMoved = false;

 
let dragScrollState = null;
function dragScrollTick(){
  const st = dragScrollState;
  if (!st){ return; }
  const c = st.container;
  const max = c ? (c.scrollHeight - c.clientHeight) : 0;
  if (c && max > 0){
    const r = c.getBoundingClientRect();
    const edge = 64;
    let want = 0;
    if (st.y < r.top + edge) want = -Math.min(1, (r.top + edge - st.y) / edge);
    else if (st.y > r.bottom - edge) want = Math.min(1, (st.y - (r.bottom - edge)) / edge);
    st.vel += (want - st.vel) * 0.22;
    if (Math.abs(st.vel) > 0.004){
      const step = st.vel * 15;
      const next = Math.max(0, Math.min(max, c.scrollTop + step));
      if (next !== c.scrollTop){
        c.scrollTop = next;
        if (typeof st.onFrame === 'function') st.onFrame();
      }
    } else {
      st.vel = 0;
    }
  }
  st.raf = requestAnimationFrame(dragScrollTick);
}
function dragScrollTo(container, clientY, onFrame){
  if (!container) return;
  if (!dragScrollState || dragScrollState.container !== container){
    dragScrollStop();
    dragScrollState = { container, y:clientY, vel:0, raf:0, onFrame:onFrame || null };
    dragScrollState.raf = requestAnimationFrame(dragScrollTick);
  } else {
    dragScrollState.y = clientY;
    if (onFrame) dragScrollState.onFrame = onFrame;
  }
}
function dragScrollStop(){
  if (dragScrollState){
    cancelAnimationFrame(dragScrollState.raf);
    dragScrollState = null;
  }
}

function makeScriptDragGhost(row){
  const r = row.getBoundingClientRect();
  const g = row.cloneNode(true);
  g.classList.add('session-drag-ghost','script-drag-ghost');
  g.classList.remove('dragging','drop-before','drop-after');
  g.removeAttribute('data-sid');
  g.setAttribute('aria-hidden','true');
  g.style.width = r.width + 'px';
  g.style.height = r.height + 'px';
  g.style.left = r.left + 'px';
  g.style.top = r.top + 'px';
  g.querySelectorAll('button').forEach(b=>{ b.tabIndex = -1; b.disabled = true; });
  document.body.appendChild(g);
  return g;
}

function scriptRows(list){ return Array.from(list.querySelectorAll('.manage-row.script-row')); }

function updateScriptDropTarget(){
  const d = scriptDragState;
  if (!d || !d.ghost) return;
  const ghostRect = d.ghost.getBoundingClientRect();
  if (!ghostRect) return;
  const rows = scriptRows(d.list);
  let target = null, best = 0;
  rows.forEach(r=>{
    if (r === d.row) return;
    const b = r.getBoundingClientRect();
    const ox = Math.max(0, Math.min(ghostRect.right, b.right) - Math.max(ghostRect.left, b.left));
    const oy = Math.max(0, Math.min(ghostRect.bottom, b.bottom) - Math.max(ghostRect.top, b.top));
    const ratio = (ox * oy) / Math.max(1, Math.min(ghostRect.width * ghostRect.height, b.width * b.height));
    if (ratio >= 0.15 && ratio > best){ best = ratio; target = r; }
  });
  rows.forEach(r=>{
    if (r !== target) r.classList.remove('drop-before','drop-after');
  });
  if (!target){ d.targetPos = -1; return; }
  const targetPos = rows.indexOf(target);
  if (targetPos < 0){ d.targetPos = -1; return; }
  const after = targetPos > d.fromPos;
  target.classList.toggle('drop-after', after);
  target.classList.toggle('drop-before', !after);
  d.targetPos = targetPos;
  d.after = after;
}

function bindScriptDragSort(){
  const list = el.manageScriptList;
  if (!list || list.dataset.sortBound) return;
  list.dataset.sortBound = '1';
  list.addEventListener('pointerdown', (e)=>{
    if (e.button !== 0) return;
    if (e.target.closest('button')) return;
    const row = e.target.closest('.manage-row.script-row');
    if (!row) return;
    e.preventDefault();
    const rows = scriptRows(list);
    scriptDragState = {
      row, list, x:e.clientX, y:e.clientY, moved:false,
      fromPos:rows.indexOf(row), targetPos:-1, after:false, ghost:null
    };
    try { row.setPointerCapture(e.pointerId); } catch(err){}
  });
  document.addEventListener('pointermove', (e)=>{
    const d = scriptDragState;
    if (!d) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (!d.moved){
      if (Math.abs(dx) + Math.abs(dy) < 7) return;
      d.moved = true;
      d.row.classList.add('dragging');
      d.ghost = makeScriptDragGhost(d.row);
      document.body.classList.add('sess-dragging');
    }
    e.preventDefault();
    if (d.ghost) d.ghost.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(1.015)`;
    dragScrollTo(d.list, e.clientY, updateScriptDropTarget);
    updateScriptDropTarget();
  });
  const finish = ()=>{
    const d = scriptDragState;
    if (!d) return;
    scriptDragState = null;
    const wasActive = d.moved;
    if (d.ghost) d.ghost.remove();
    d.row.classList.remove('dragging');
    d.list.querySelectorAll('.drop-before,.drop-after').forEach(r=>r.classList.remove('drop-before','drop-after'));
    document.body.classList.remove('sess-dragging');
    dragScrollStop();
    if (!wasActive) return;
    scriptDragMoved = true;
    setTimeout(()=>{ scriptDragMoved = false; }, 350);
    if (d.targetPos < 0 || d.targetPos === d.fromPos) return;
    let pos = d.targetPos + (d.after ? 1 : 0);
    if (pos === d.fromPos || pos === d.fromPos + 1) return;
    loadScripts();
    const list = scriptList.slice();
    const moved = list.splice(d.fromPos, 1)[0];
    if (!moved) return;
    if (d.fromPos < pos) pos--;
    pos = Math.max(0, Math.min(pos, list.length));
    list.splice(pos, 0, moved);
    saveScripts(list);
    renderManageScripts();
    renderQuickScripts();
  };
  document.addEventListener('pointerup', finish);
  window.addEventListener('pointerup', finish, true);
  document.addEventListener('pointercancel', finish);
  window.addEventListener('blur', finish);
  document.addEventListener('visibilitychange', ()=>{ if (document.hidden) finish(); });
}
if (el.manageScriptList) bindScriptDragSort();
const APP_VERSION = '12.0.0';
const UPDATE_CACHE_KEY = 'sshlink.update.cache';
const UPDATE_PROMPT_KEY = 'sshlink.update.prompted';
const REPO_URL = 'https://github.com/Onlyoooooo/onlylink';
let updState = null;
let updBusy = false;
let updRestarting = false;
let updPhase = 'idle';
let updProgTimer = null;

function verLabel(v){
  const raw = String(v || '').trim().replace(/^[vV]/, '');
  const p = raw.split('.');
  if (p.length >= 3 && p[2] === '0') p.pop();
  return 'V' + (p.join('.') || '0');
}
function verNewer(a, b){
  const x = String(a || '').trim().replace(/^[vV]/, '').split(/[^0-9]+/).filter(Boolean).map(Number);
  const y = String(b || '').trim().replace(/^[vV]/, '').split(/[^0-9]+/).filter(Boolean).map(Number);
  if (!x.length || !y.length) return false;
  for (let i = 0; i < 3; i++){
    const m = x[i] || 0, n = y[i] || 0;
    if (m !== n) return m > n;
  }
  return false;
}
function applyVersionLabels(){
  const label = verLabel(APP_VERSION);
  const b = $('brandVersion'), a = $('aboutVersion');
  if (b) b.textContent = label;
  if (a) a.textContent = label;
  document.title = 'ONLYLINK ' + label;
}
function loadUpdateCache(){
  try {
    const x = JSON.parse(localStorage.getItem(UPDATE_CACHE_KEY) || 'null');
    if (x && x.available && x.latest) return x;
  } catch(e){}
  return null;
}
function saveUpdateCache(x){
  try { localStorage.setItem(UPDATE_CACHE_KEY, JSON.stringify(x)); } catch(e){}
}
function clearUpdateCache(){
  try { localStorage.removeItem(UPDATE_CACHE_KEY); } catch(e){}
}
function setUpdateDot(on){
  const v = $('brandVersion');
  if (v){
    v.classList.toggle('has-update', !!on);
    v.title = on ? '发现新版本' : '';
  }
}
function paintUpdatePanel(){
  const btn = $('btnUpdateCheck');
  if (!btn) return;
  const available = !!(updState && updState.available);
  btn.classList.toggle('is-dirty', available);
  if (updBusy){
    btn.disabled = true;
    if (updRestarting) btn.textContent = '正在重启…';
    else if (updPhase === 'downloading') btn.textContent = '下载中…';
    else if (updPhase === 'ready') btn.textContent = '重启更新';
    else btn.textContent = '检测中…';
    return;
  }
  btn.disabled = false;
  if (updPhase === 'ready'){
    btn.textContent = '重启更新';
  } else if (available){
    btn.textContent = updState.hasAsset ? '下载更新' : '前往下载';
  } else {
    btn.textContent = '版本更新';
  }
}
function fmtBytes(n){
  n = Number(n) || 0;
  if (n >= 1048576) return (n / 1048576).toFixed(2) + ' MB';
  if (n >= 1024) return (n / 1024).toFixed(1) + ' KB';
  return Math.round(n) + ' B';
}
function fmtSpeed(n){
  n = Number(n) || 0;
  if (n >= 1048576) return (n / 1048576).toFixed(2) + ' MB/s';
  if (n >= 1024) return (n / 1024).toFixed(1) + ' KB/s';
  return Math.round(n) + ' B/s';
}
function paintUpdateProgress(p){
  const box = $('updateProg');
  if (!box) return;
  const total = Number(p && p.total) || 0;
  const got = Number(p && p.downloaded) || 0;
  const pct = total > 0 ? Math.max(0, Math.min(100, got / total * 100)) : 0;
  box.hidden = false;
  const bar = $('updateBar');
  if (bar) bar.style.width = pct.toFixed(1) + '%';
  const pc = $('updatePct');
  if (pc) pc.textContent = total > 0 ? Math.round(pct) + '%' : '下载中';
  const sp = $('updateSpeed');
  if (sp){
    const left = total > 0 ? fmtBytes(got) + ' / ' + fmtBytes(total) + ' · ' : '';
    sp.textContent = left + fmtSpeed(p && p.speed);
  }
}
function stopUpdateProgressPoll(){
  if (updProgTimer){
    clearInterval(updProgTimer);
    updProgTimer = null;
  }
}
function startUpdateProgressPoll(){
  stopUpdateProgressPoll();
  const tick = async ()=>{
    try {
      const r = await fetch('/update/progress', {cache:'no-store'});
      const p = await r.json();
      if (p && p.ok && p.state === 'downloading') paintUpdateProgress(p);
    } catch(e){}
  };
  tick();
  updProgTimer = setInterval(tick, 300);
}
async function updateRequest(path, timeout){
  const ctl = new AbortController();
  const timer = setTimeout(()=>ctl.abort(), timeout);
  try {
    const r = await fetch(path, {
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({proxy:readProxyCfg()}),
      cache:'no-store',
      signal:ctl.signal
    });
    return await r.json();
  } finally {
    clearTimeout(timer);
  }
}
function openExternal(url){
  if (!/^https?:\/\//i.test(String(url || ''))) return;
  fetch('/openurl?url=' + encodeURIComponent(url), {cache:'no-store'}).catch(()=>{});
}
function showUpdatePrompt(info){
  const m = $('updateModal');
  if (!m) return;
  const t = $('updateTitle');
  if (t) t.textContent = '发现新版本';
  $('updateFrom').textContent = verLabel(info.current || APP_VERSION);
  $('updateTo').textContent = verLabel(info.latest);
  const pr = $('updateProg');
  if (pr) pr.hidden = true;
  const ms = $('updateMsg');
  if (ms) ms.hidden = true;
  $('updateGo').textContent = '立即下载';
  $('updateGo').disabled = false;
  m.hidden = false;
  setTimeout(()=>{ try { $('updateGo').focus(); } catch(e){} }, 30);
}
function showUpdateReady(){
  const m = $('updateModal');
  if (!m) return;
  updPhase = 'ready';
  const t = $('updateTitle');
  if (t) t.textContent = '更新已就绪';
  const pr = $('updateProg');
  if (pr) pr.hidden = true;
  const ms = $('updateMsg');
  if (ms) ms.hidden = false;
  const go = $('updateGo');
  if (go){
    go.disabled = false;
    go.textContent = '重启更新';
  }
  m.hidden = false;
  setUpdateDot(true);
  paintUpdatePanel();
  setTimeout(()=>{ try { $('updateGo').focus(); } catch(e){} }, 30);
}
function hideUpdatePrompt(){
  const m = $('updateModal');
  if (m) m.hidden = true;
}
async function checkUpdates(){
  if (updBusy || updRestarting) return;
  updBusy = true;
  paintUpdatePanel();
  try {
    const r = await updateRequest('/update/check', 22000);
    if (!r || !r.ok) return;
    if (r.skipped) return;
    const info = r.info || {};
    if (typeof info.has_asset === 'boolean') info.hasAsset = info.has_asset;
    if (info.available){
      updState = info;
      saveUpdateCache(info);
      setUpdateDot(true);
      paintUpdatePanel();
      const seen = localStorage.getItem(UPDATE_PROMPT_KEY) || '';
      if (String(info.latest) !== seen){
        try { localStorage.setItem(UPDATE_PROMPT_KEY, String(info.latest)); } catch(e){}
        showUpdatePrompt(info);
      }
    } else {
      updState = { current: info.current || APP_VERSION, available: false };
      clearUpdateCache();
      setUpdateDot(false);
      paintUpdatePanel();
    }
  } catch(e){
  } finally {
    updBusy = false;
    paintUpdatePanel();
  }
}
async function installUpdate(){
  if (updBusy || updRestarting) return;
  if (updPhase === 'ready'){
    restartUpdate();
    return;
  }
  if (updState && updState.available && updState.hasAsset === false){
    openExternal((updState && updState.release_url) || REPO_URL);
    hideUpdatePrompt();
    return;
  }
  updBusy = true;
  updPhase = 'downloading';
  paintUpdatePanel();
  const go = $('updateGo');
  if (go){ go.disabled = true; go.textContent = '下载中…'; }
  const msg = $('updateMsg');
  if (msg) msg.hidden = true;
  paintUpdateProgress({ total: 0, downloaded: 0, speed: 0 });
  startUpdateProgressPoll();
  try {
    const r = await updateRequest('/update/install', 300000);
    stopUpdateProgressPoll();
    if (!r || !r.ok){
      updPhase = 'idle';
      const pr = $('updateProg');
      if (pr) pr.hidden = true;
      if (go){ go.disabled = false; go.textContent = '立即下载'; }
      toast(r && r.error ? '更新失败：' + r.error : '更新失败', 'err');
      return;
    }
    showUpdateReady();
    toast('下载完成，请重启更新', 'ok');
  } catch(e){
    stopUpdateProgressPoll();
    if (!updRestarting){
      updPhase = 'idle';
      const pr = $('updateProg');
      if (pr) pr.hidden = true;
      if (go){ go.disabled = false; go.textContent = '立即下载'; }
      toast('下载失败', 'err');
    }
  } finally {
    if (!updRestarting){
      updBusy = false;
      paintUpdatePanel();
    }
  }
}
async function restartUpdate(){
  if (updBusy || updRestarting) return;
  updBusy = true;
  updRestarting = true;
  paintUpdatePanel();
  const go = $('updateGo');
  try {
    const r = await updateRequest('/update/restart', 20000);
    if (!r || !r.ok){
      updRestarting = false;
      updBusy = false;
      if (go) go.textContent = '重启更新';
      paintUpdatePanel();
      toast(r && r.error ? '重启失败：' + r.error : '重启失败', 'err');
      return;
    }
    hideUpdatePrompt();
    clearUpdateCache();
    setUpdateDot(false);
    toast('正在重启更新', 'ok');
  } catch(e){
    updRestarting = false;
    updBusy = false;
    if (go) go.textContent = '重启更新';
    paintUpdatePanel();
    toast('重启失败', 'err');
  }
}
function bootUpdate(){
  applyVersionLabels();
  const cached = loadUpdateCache();
  if (cached && verNewer(cached.latest, APP_VERSION)){
    updState = cached;
    setUpdateDot(true);
  } else {
    clearUpdateCache();
    setUpdateDot(false);
  }
  paintUpdatePanel();
  setTimeout(()=>checkUpdates(), 4000);
}
if ($('btnUpdateCheck')) $('btnUpdateCheck').addEventListener('click', ()=>{
  if (updBusy || updRestarting) return;
  if (updState && updState.available) installUpdate();
  else checkUpdates();
});
if ($('updateGo')) $('updateGo').addEventListener('click', installUpdate);
if ($('updateX')) $('updateX').addEventListener('click', hideUpdatePrompt);
if ($('aboutRepo')) $('aboutRepo').addEventListener('click', (e)=>{
  e.preventDefault();
  openExternal($('aboutRepo').getAttribute('href') || REPO_URL);
});
function emptyJump(){ return {host:'',port:22,user:'',pass:'',key:''}; }
let jumpKeyPath = '';
function jumpModalOpen(){
  const j = normalizeJump(connectJump) || normalizeJump(active && active.jump) || emptyJump();
  if ($('jumpHost')) $('jumpHost').value = j.host || '';
  if ($('jumpPort')) $('jumpPort').value = String(j.port || 22);
  if ($('jumpUser')) $('jumpUser').value = j.user || '';
  if ($('jumpPass')) $('jumpPass').value = j.pass || '';
  if ($('jumpKey')) $('jumpKey').value = j.key || '';
  jumpKeyPath = j.key || '';
  const modal = $('sshJumpModal');
  if (modal) popShow(modal);
}
function jumpModalClose(){
  const modal = $('sshJumpModal');
  if (modal) popHide(modal);
}
function jumpApplyEmpty(){
  connectJump = emptyJump();
  const jump = null;
  if (active && active.kind === 'ssh'){
    active.jump = null;
    syncConnectbar(active);
  }
  jumpModalClose();
  toast('已清除跳板机配置', 'ok');
}
if ($('btnSshJump')) $('btnSshJump').addEventListener('click', jumpModalOpen);
if ($('jumpClose')) $('jumpClose').addEventListener('click', jumpModalClose);
if ($('jumpX')) $('jumpX').addEventListener('click', jumpModalClose);
if ($('sshJumpModal')) $('sshJumpModal').addEventListener('pointerdown', (e)=>{
  if (e.target === $('sshJumpModal')) jumpModalClose();
});
if ($('jumpKeyPick')) $('jumpKeyPick').addEventListener('click', async ()=>{
  const p = await pickLocalFile(($('jumpKey') && $('jumpKey').value.trim()) || jumpKeyPath);
  if (p){ if ($('jumpKey')) $('jumpKey').value = p; jumpKeyPath = p; }
});
if ($('jumpClear')) $('jumpClear').addEventListener('click', jumpApplyEmpty);
if ($('jumpSave')) $('jumpSave').addEventListener('click', ()=>{
  const host = ($('jumpHost').value || '').trim();
  if (!host){ jumpApplyEmpty(); return; }
  const port = parseInt($('jumpPort').value, 10) || 22;
  if (!(port >= 1 && port <= 65535)){ toast('跳板机端口应为 1–65535', 'err'); $('jumpPort').focus(); return; }
  const jump = normalizeJump({
    host,
    port,
    user: ($('jumpUser').value || '').trim() || 'root',
    pass: $('jumpPass').value || '',
    key: ($('jumpKey').value || '').trim()
  });
  connectJump = jump || emptyJump();
  if (active && active.kind === 'ssh'){
    active.jump = jump;
    syncConnectbar(active);
  }
  jumpModalClose();
  toast('跳板机配置已保存，重新连接后生效', 'ok');
});

let syncInputIds = new Set();
const SYNC_TARGETS_KEY = 'onlylink.syncTargets';
try {
  const arr = JSON.parse(localStorage.getItem(SYNC_TARGETS_KEY) || '[]');
  if (Array.isArray(arr)) arr.forEach(x=>{ if (typeof x === 'string' && x) syncInputIds.add(x); });
} catch(e){}
function syncSaveTargets(){
  try { localStorage.setItem(SYNC_TARGETS_KEY, JSON.stringify(Array.from(syncInputIds))); } catch(e){}
}
function syncUpdateButton(){
  const btn = $('btnSyncInput');
  if (!btn) return;
  const srcKind = active && active.kind;
  let n = 0;
  if (srcKind){
    syncInputIds.forEach(id=>{
      const t = sessions.find(s=>s && s.id === id && !s.closed && s.mode === 'live');
      if (t && t !== active && t.kind === srcKind) n++;
    });
  }
  btn.classList.toggle('on', n > 0);
  btn.title = n > 0 ? ('多会话同步输入（已选 ' + n + ' 个同类目标）') : '多会话同步输入';
}
function syncKindText(s){
  if (s.kind === 'ssh') return 'SSH';
  if (s.kind === 'serial') return 'COM';
  if (s.kind === 'adb') return 'ADB';
  return String(s.kind || '').toUpperCase();
}
function syncEligible(s){
  if (!s || s.closed || s.mode !== 'live') return false;
  if (s.kind === 'ssh' || s.kind === 'serial') return !!(s.ws && s.ws.readyState === WebSocket.OPEN);
  if (s.kind === 'adb'){
    if (s.adbView === 'shell') return !!(s.ws && s.ws.readyState === WebSocket.OPEN);
    if (s.adbView === 'workspace') return true;
  }
  return false;
}
function syncKindClass(s){
  if (s.kind === 'ssh') return 'ssh';
  if (s.kind === 'serial') return 'com';
  if (s.kind === 'adb') return 'adb';
  return 'other';
}
function syncTermLabel(s){
  if (s.kind === 'serial'){
    const dev = String(s.host || '').trim();
    const baud = String(s.port || '').trim();
    const note = s.note && s.note.trim() ? s.note.trim() : '';
    let base = note || s.label || dev || '串口';
    if (dev && base.toUpperCase().indexOf(dev.toUpperCase()) < 0) base += ' · ' + dev;
    if (baud && base.indexOf(baud) < 0) base += ' · ' + baud;
    return base;
  }
  if (s.kind === 'adb'){
    const nm = s.adbModel && String(s.adbModel).trim() ? String(s.adbModel).trim() : '';
    const addr = String(s.adbSerial || s.host || '').trim();
    if (nm && addr) return nm + ' · ' + addr;
    return nm || addr || s.label || 'ADB';
  }
  const nm = s.note && s.note.trim() ? s.note.trim() : (s.label || s.host || '');
  return nm + (s.host && !String(nm).includes(s.host) ? ' · ' + s.host : '');
}
function renderSyncInputList(){
  const listEl = $('syncInputList');
  if (!listEl) return;
  const src = active;
  const srcKind = src && src.kind;
  const items = srcKind ? sessions.filter(s=>s !== src && !s.closed && s.mode === 'live' && s.kind === srcKind && (s.kind === 'ssh' || s.kind === 'serial' || (s.kind === 'adb' && (s.adbView === 'shell' || s.adbView === 'workspace')))) : [];
  syncInputIds.forEach(id=>{
    const t = sessions.find(s=>s && s.id === id);
    if (!t || t === src || t.closed || t.mode !== 'live' || !srcKind || t.kind !== srcKind) syncInputIds.delete(id);
  });
  syncSaveTargets();
  if (!items.length){
    const kindName = srcKind === 'serial' ? '串口' : (srcKind === 'adb' ? 'ADB' : (srcKind === 'ssh' ? 'SSH' : ''));
    listEl.innerHTML = '<div class="ssh-fwd-empty">当前没有其他在线的' + esc(kindName) + '会话。</div>';
    return;
  }
  listEl.innerHTML = items.map(s=>{
    const checked = syncInputIds.has(s.id) ? ' checked' : '';
    const online = syncEligible(s);
    const cls = syncKindClass(s);
    const label = syncTermLabel(s);
    const tabNo = s.no !== undefined && s.no !== null && s.no !== '' ? String(s.no) : '';
    const tabHue = typeof s.tabHue === 'number' ? s.tabHue : 152;
    const tabTone = s.tabTone ? 1 : 0;
    const noStyle = `--tab-hue:${tabHue};--tab-sat:${72 + tabTone * 2}%;--tab-l:${37 + tabTone * 2}%`;
    const tip = online ? label : (label + '（未连接，输入不会发送）');
    return `<label class="sync-item sync-item-${cls}${online ? '' : ' offline'}"><input type="checkbox" data-sync-id="${esc(s.id)}"${checked} /><span class="sync-no" style="${noStyle}">${esc(tabNo)}</span><span class="sync-kind ${cls}">${esc(syncKindText(s))}</span><span class="sync-host" title="${esc(tip)}">${esc(label)}</span></label>`;
  }).join('');
}
function syncModalOpen(){
  renderSyncInputList();
  syncUpdateButton();
  const modal = $('syncInputModal');
  if (modal) popShow(modal);
}
function syncModalClose(){
  const modal = $('syncInputModal');
  if (modal) popHide(modal);
}
if ($('btnSyncInput')) $('btnSyncInput').addEventListener('click', syncModalOpen);
if ($('syncInputClose')) $('syncInputClose').addEventListener('click', syncModalClose);
if ($('syncInputX')) $('syncInputX').addEventListener('click', syncModalClose);
if ($('syncInputModal')) $('syncInputModal').addEventListener('pointerdown', (e)=>{
  if (e.target === $('syncInputModal')) syncModalClose();
});
if ($('syncInputClear')) $('syncInputClear').addEventListener('click', ()=>{
  syncInputIds.clear();
  syncSaveTargets();
  renderSyncInputList();
  syncUpdateButton();
  toast('已清空同步输入目标', 'ok');
});
if ($('syncInputApply')) $('syncInputApply').addEventListener('click', ()=>{
  const listEl = $('syncInputList');
  const next = new Set();
  if (listEl){
    listEl.querySelectorAll('input[data-sync-id]').forEach(cb=>{ if (cb.checked) next.add(cb.dataset.syncId); });
  }
  syncInputIds = next;
  syncSaveTargets();
  syncUpdateButton();
  syncModalClose();
  toast(syncInputIds.size ? ('同步输入已启用，共 ' + syncInputIds.size + ' 个目标') : '同步输入未选择目标', 'ok');
});
function syncSendAdbTarget(t, text){
  if (!t || t.kind !== 'adb') return;
  if (t.adbView === 'workspace'){
    try {
      if (typeof window.__adbWorkspaceSyncInput === 'function') window.__adbWorkspaceSyncInput(t.adbSerial || t.host, text);
    } catch(e){}
    return;
  }
  wsSend(t, {t:'in', d:text});
}
function syncBroadcastText(source, text){
  if (!text || !syncInputIds.size || !source) return;
  for (const t of sessions){
    if (t === source || t.kind !== source.kind || !syncInputIds.has(t.id) || !syncEligible(t)) continue;
    if (t.kind === 'ssh') wsSend(t, {t:'input', b:strToB64(text)});
    else if (t.kind === 'serial') wsSend(t, {t:'serial_input', b:bytesToB64(new TextEncoder().encode(text))});
    else if (t.kind === 'adb') syncSendAdbTarget(t, text);
  }
}
function syncBroadcastBytes(source, bytes){
  if (!bytes || !bytes.length || !syncInputIds.size || !source) return;
  const text = new TextDecoder().decode(bytes);
  for (const t of sessions){
    if (t === source || t.kind !== source.kind || !syncInputIds.has(t.id) || !syncEligible(t)) continue;
    if (t.kind === 'ssh') wsSend(t, {t:'input', b:strToB64(text)});
    else if (t.kind === 'serial') wsSend(t, {t:'serial_input', b:bytesToB64(bytes)});
    else if (t.kind === 'adb') syncSendAdbTarget(t, text);
  }
}
window.__adbShellSyncInput = function(serial, text){
  if (!text || !syncInputIds.size) return;
  const key = String(serial || '').trim();
  if (!key) return;
  const src = sessions.find(s=>s && s.kind === 'adb' && !s.closed && (s.adbView === 'workspace' || s.adbView === 'shell') && (String(s.adbSerial || '') === key || String(s.host || '') === key));
  if (!src || !syncInputIds.has(src.id)) return;
  syncBroadcastText(src, text);
};

const TRIGGER_KEY = 'onlylink.triggers';
let triggerRules = [];
function loadTriggers(){
  try {
    const arr = JSON.parse(localStorage.getItem(TRIGGER_KEY) || '[]');
    triggerRules = Array.isArray(arr) ? arr.filter(r=>r && r.id && r.match).map(r=>({
      id:String(r.id),
      name:String(r.name || r.match).slice(0, 60),
      match:String(r.match),
      regex:!!r.regex,
      kind:r.kind || 'any',
      send:String(r.send || ''),
      enter:r.enter !== false,
      enabled:r.enabled !== false
    })) : [];
  } catch(e){ triggerRules = []; }
}
function saveTriggers(){
  try { localStorage.setItem(TRIGGER_KEY, JSON.stringify(triggerRules)); } catch(e){}
}
function triggerUpdateButton(){
  const btn = $('btnTrigger');
  if (!btn) return;
  const n = triggerRules.filter(r=>r.enabled).length;
  btn.classList.toggle('on', n > 0);
  btn.title = n > 0 ? ('终端输出触发器（' + n + ' 条启用）') : '终端输出触发器';
}
function triggerRender(){
  const listEl = $('triggerList');
  if (!listEl) return;
  if (!triggerRules.length){
    listEl.innerHTML = '<div class="ssh-fwd-empty">暂无触发器规则。添加后，匹配到会话输出会自动发送指定内容。</div>';
  } else {
    listEl.innerHTML = triggerRules.map(r=>{
      const kindTxt = r.kind === 'any' ? '全部' : (r.kind === 'ssh' ? 'SSH' : r.kind === 'serial' ? '串口' : 'ADB');
      const desc = '[' + kindTxt + '] ' + (r.regex ? '正则 ' : '包含 ') + r.match + ' → ' + (r.send ? ('发送 ' + r.send) : '不发送') + (r.enter ? ' + 回车' : '');
      return `<div class="ssh-fwd-item trigger-item" data-trig-id="${esc(r.id)}">
        <input type="checkbox" data-trig-act="toggle" data-trig-id="${esc(r.id)}"${r.enabled ? ' checked' : ''} title="启用 / 停用" />
        <div class="trigger-main"><div class="trigger-name">${esc(r.name || r.match)}</div><div class="trigger-desc" title="${esc(desc)}">${esc(desc)}</div></div>
        <button class="mini-btn danger" type="button" data-trig-act="del" data-trig-id="${esc(r.id)}">删除</button>
      </div>`;
    }).join('');
  }
  triggerUpdateButton();
}
function triggerSendCommand(s, payload, enter){
  if (!s || !payload && payload !== '') return false;
  if (s.kind === 'ssh'){
    const d = payload + (enter ? '\r' : '');
    if (!wsSend(s, {t:'input', b:strToB64(d)})) return false;
    s.tx += d.length;
    return true;
  }
  if (s.kind === 'serial'){
    return serialSendText(s, payload, {appendEol:enter !== false, sync:false});
  }
  if (s.kind === 'adb' && s.adbView === 'shell'){
    const d = payload + (enter ? '\n' : '');
    if (!wsSend(s, {t:'in', d})) return false;
    s.tx += d.length;
    return true;
  }
  return false;
}
function triggerRuleMatch(rule, text){
  const m = rule.match || '';
  if (!m) return false;
  if (rule.regex){
    try { return new RegExp(m).test(text); } catch(e){ return false; }
  }
  return text.indexOf(m) >= 0;
}
function checkTriggers(s, text){
  if (!s || !text || !triggerRules.length) return;
  if (s.mode !== 'live') return;
  if (s.kind === 'adb' && s.adbView !== 'shell') return;
  const kind = s.kind === 'ssh' ? 'ssh' : s.kind === 'serial' ? 'serial' : 'adb';
  const buf = (s.trigTail || '') + text;
  let matchedAny = false;
  const now = Date.now();
  for (const r of triggerRules){
    if (!r.enabled) continue;
    if (r.kind && r.kind !== 'any' && r.kind !== kind) continue;
    if (!triggerRuleMatch(r, buf)) continue;
    if (!s.trigLast) s.trigLast = {};
    if (now - (s.trigLast[r.id] || 0) < 1000) continue;
    s.trigLast[r.id] = now;
    if (r.send){
      if (triggerSendCommand(s, r.send, r.enter !== false)){
        matchedAny = true;
        toast('触发器「' + (r.name || r.match) + '」已触发', 'ok');
      }
    } else {
      matchedAny = true;
    }
  }
  s.trigTail = matchedAny ? '' : buf.slice(-512);
}
function triggerModalOpen(){
  triggerRender();
  const modal = $('triggerModal');
  if (modal) popShow(modal);
}
function triggerModalClose(){
  const modal = $('triggerModal');
  if (modal) popHide(modal);
}
if ($('btnTrigger')) $('btnTrigger').addEventListener('click', triggerModalOpen);
if ($('triggerClose')) $('triggerClose').addEventListener('click', triggerModalClose);
if ($('triggerX')) $('triggerX').addEventListener('click', triggerModalClose);
if ($('triggerModal')) $('triggerModal').addEventListener('pointerdown', (e)=>{
  if (e.target === $('triggerModal')) triggerModalClose();
});
if ($('triggerAdd')) $('triggerAdd').addEventListener('click', ()=>{
  const match = ($('triggerMatch').value || '').trim();
  const send = $('triggerSend').value || '';
  const regex = !!($('triggerRegex') && $('triggerRegex').checked);
  if (!match){ toast('请填写要匹配的文本', 'err'); $('triggerMatch').focus(); return; }
  if (!send){ toast('请填写匹配后自动发送的内容', 'err'); $('triggerSend').focus(); return; }
  if (regex){
    try { new RegExp(match); } catch(e){ toast('正则表达式无效：' + e.message, 'err'); $('triggerMatch').focus(); return; }
  }
  const name = ($('triggerName').value || '').trim() || match.slice(0, 30);
  triggerRules.unshift({
    id:'tr' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    name,
    match,
    regex,
    kind:($('triggerKind') && $('triggerKind').value) || 'any',
    send,
    enter:!!($('triggerEnter') && $('triggerEnter').checked),
    enabled:true
  });
  saveTriggers();
  triggerRender();
  $('triggerName').value = '';
  $('triggerMatch').value = '';
  $('triggerSend').value = '';
  toast('触发器已添加', 'ok');
});
if ($('triggerList')){
  $('triggerList').addEventListener('change', (e)=>{
    const cb = e.target.closest('input[data-trig-act="toggle"]');
    if (!cb) return;
    const r = triggerRules.find(x=>x.id === cb.dataset.trigId);
    if (!r) return;
    r.enabled = cb.checked;
    saveTriggers();
    triggerRender();
  });
  $('triggerList').addEventListener('click', (e)=>{
    const btn = e.target.closest('[data-trig-act="del"]');
    if (!btn) return;
    const id = btn.dataset.trigId;
    triggerRules = triggerRules.filter(x=>x.id !== id);
    saveTriggers();
    triggerRender();
    toast('触发器已删除', 'ok');
  });
}

const WF_KEY = 'onlylink.workflow.v2';
const WF_LEGACY_KEY = 'onlylink.workflow';
const WF_ZONES = {
  ssh: {
    label:'SSH', en:'SSH',
    hint:'SSH 分区：只向选中的 SSH 终端会话发送命令，与串口、ADB 工作流互不混用。',
    kinds:['ssh_cmd']
  },
  serial: {
    label:'串口 COM', en:'SERIAL',
    hint:'串口分区：只向选中的串口会话发送指令，按各会话当前的行尾设置自动结尾，与 SSH、ADB 工作流互不混用。',
    kinds:['serial_cmd']
  },
  adb: {
    label:'ADB', en:'ADB',
    hint:'ADB 分区：只对选中的 ADB 设备执行设备动作（Shell 命令、装 APK、改分辨率、截图、导出日志），与 SSH / 串口命令互不混用。',
    kinds:['adb_shell','install','resolution','screenshot','log']
  }
};
const WF_KINDS = {
  ssh_cmd: { zone:'ssh', label:'SSH 命令', ph:'要发送到 SSH 终端的命令' },
  serial_cmd: { zone:'serial', label:'串口指令', ph:'要发送到串口的指令（按当前行尾自动结尾）' },
  adb_shell: { zone:'adb', label:'ADB Shell', ph:'在设备上执行的 Shell 命令，如 pm list packages' },
  install: { zone:'adb', label:'安装 APK', ph:'本机 APK 文件路径' },
  resolution: { zone:'adb', label:'修改分辨率', ph:'例如 1080x1920@320' },
  screenshot: { zone:'adb', label:'ADB 截图', ph:'保存目录，留空使用默认目录' },
  log: { zone:'adb', label:'导出 Logcat', ph:'保存目录，留空使用默认目录' }
};
let wfActiveZone = 'ssh';
let wfRunning = false;
let wfStopFlag = false;
function wfDefaultStep(zone){
  const kind = zone === 'ssh' ? 'ssh_cmd' : (zone === 'serial' ? 'serial_cmd' : 'adb_shell');
  return { kind, arg:'', wait: zone === 'adb' ? 1200 : 500 };
}
function wfNewZone(zone){
  return { steps:[wfDefaultStep(zone)], targets:[] };
}
function wfNewState(){
  return { ssh:wfNewZone('ssh'), serial:wfNewZone('serial'), adb:wfNewZone('adb') };
}
let wfState = wfNewState();
function wfZoneState(zone){
  if (!wfState[zone]) wfState[zone] = wfNewZone(zone);
  return wfState[zone];
}
function wfSanitizeStep(zone, x){
  const allowed = WF_ZONES[zone].kinds;
  let kind = x && WF_KINDS[x.kind] && WF_KINDS[x.kind].zone === zone ? x.kind : allowed[0];
  if (!allowed.includes(kind)) kind = allowed[0];
  const arg = x && x.arg != null ? String(x.arg) : String((x && x.cmd) || '');
  const wait = Math.max(0, Math.min(600000, parseInt(x && x.wait, 10) || 0));
  const out = { kind, arg, wait };
  if (kind === 'install'){
    let apkMode = x && (x.apkMode === 'dir' || x.apkMode === 'files') ? x.apkMode : '';
    let apkFiles = x && Array.isArray(x.apkFiles)
      ? x.apkFiles.map(p=>String(p || '').trim()).filter(Boolean).slice(0, 500)
      : [];
    if (apkMode === 'files' && apkFiles.length < 2){ apkMode = ''; apkFiles = []; }
    if (!apkMode && arg.indexOf('\n') >= 0){
      const lines = arg.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
      if (lines.length > 1){ apkMode = 'files'; apkFiles = lines.slice(0, 500); }
    }
    if (apkMode === 'dir'){
      out.apkMode = 'dir';
      out.apkFiles = apkFiles;
    } else if (apkMode === 'files'){
      out.apkMode = 'files';
      out.apkFiles = apkFiles;
    }
  }
  return out;
}
function loadWorkflow(){
  let loaded = null, legacy = null;
  try { loaded = JSON.parse(localStorage.getItem(WF_KEY) || 'null'); } catch(e){ loaded = null; }
  try { legacy = JSON.parse(localStorage.getItem(WF_LEGACY_KEY) || 'null'); } catch(e){ legacy = null; }
  const st = wfNewState();
  if (loaded && typeof loaded === 'object' && loaded.zones && typeof loaded.zones === 'object'){
    Object.keys(WF_ZONES).forEach(z=>{
      const src = loaded.zones[z] || {};
      const steps = Array.isArray(src.steps) ? src.steps.slice(0, 50).map(x=>wfSanitizeStep(z, x)) : [];
      st[z].steps = steps.length ? steps : [wfDefaultStep(z)];
      st[z].targets = Array.isArray(src.targets) ? src.targets.map(String).slice(0, 100) : [];
    });
  } else if (Array.isArray(legacy) && legacy.length){
    const ssh = [], adb = [];
    legacy.forEach(x=>{
      const k = x && x.kind;
      const arg = x && x.arg != null ? String(x.arg) : String((x && x.cmd) || '');
      const wait = Math.max(0, Math.min(600000, parseInt(x && x.wait, 10) || 0));
      if (k === 'cmd') ssh.push({ kind:'ssh_cmd', arg, wait });
      else if (WF_KINDS[k] && WF_KINDS[k].zone === 'adb') adb.push({ kind:k, arg, wait: wait || 1200 });
    });
    if (ssh.length) st.ssh.steps = ssh.slice(0, 50);
    if (adb.length) st.adb.steps = adb.slice(0, 50);
  }
  wfState = st;
}
function saveWorkflow(){
  const out = { version:2, zones:{} };
  Object.keys(WF_ZONES).forEach(z=>{
    const zone = wfZoneState(z);
    out.zones[z] = {
      steps: (zone.steps || []).map(st=>{
        const s = wfSanitizeStep(z, st);
        const o = { kind:s.kind, arg:String(s.arg || ''), wait:s.wait };
        if (s.kind === 'install' && s.apkMode){
          o.apkMode = s.apkMode;
          o.apkFiles = Array.isArray(s.apkFiles) ? s.apkFiles.slice(0, 500) : [];
        }
        return o;
      }),
      targets: Array.from(new Set(zone.targets || []))
    };
  });
  try { localStorage.setItem(WF_KEY, JSON.stringify(out)); } catch(e){}
}
function wfLogLine(text){
  const log = $('wfLog');
  if (!log) return;
  const line = document.createElement('div');
  line.textContent = text;
  log.appendChild(line);
  while (log.children.length > 300) log.removeChild(log.firstChild);
  log.scrollTop = log.scrollHeight;
}
function wfZoneSessionMatch(zone, s){
  if (!s || s.closed) return false;
  if (zone === 'ssh') return s.kind === 'ssh';
  if (zone === 'serial') return s.kind === 'serial';
  if (zone === 'adb') return s.kind === 'adb';
  return false;
}
function wfZoneTargetEligible(zone, s){
  if (!wfZoneSessionMatch(zone, s)) return false;
  if (zone === 'adb'){
    return s.mode === 'live' && !s.adbOffline;
  }
  return s.mode === 'live';
}
function wfZoneTargets(zone){
  return sessions.filter(s=>wfZoneTargetEligible(zone, s));
}
function wfRenderTabs(){
  const tabs = $('wfTabs');
  if (tabs){
    tabs.querySelectorAll('[data-wf-zone]').forEach(btn=>{
      const z = btn.dataset.wfZone;
      const on = z === wfActiveZone;
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-selected', on ? 'true' : 'false');
    });
  }
  ['ssh','serial','adb'].forEach(z=>{
    const id = z === 'ssh' ? 'wfTabSshCount' : (z === 'serial' ? 'wfTabSerialCount' : 'wfTabAdbCount');
    const n = $(id);
    if (!n) return;
    const online = wfZoneTargets(z);
    const zs = wfZoneState(z);
    const picked = online.filter(s=>zs.targets.includes(s.id)).length;
    n.textContent = picked + '/' + online.length;
  });
  const hint = $('wfZoneHint');
  if (hint) hint.textContent = WF_ZONES[wfActiveZone].hint;
  const presets = $('wfPresets');
  if (presets) presets.hidden = wfActiveZone !== 'adb';
}
function renderWorkflowTargets(){
  const wrap = $('wfTargets');
  if (!wrap) return;
  const zone = wfActiveZone;
  const zs = wfZoneState(zone);
  const items = wfZoneTargets(zone);
  const ids = new Set(items.map(s=>s.id));
  const kept = zs.targets.filter(id=>ids.has(id));
  if (kept.length !== zs.targets.length){ zs.targets = kept; saveWorkflow(); }
  if (!items.length){
    const what = zone === 'ssh' ? '在线 SSH 会话' : (zone === 'serial' ? '在线串口会话' : '在线 ADB 设备');
    wrap.innerHTML = '<div class="ssh-fwd-empty" style="grid-column:1/-1">当前分区暂无' + what + '</div>';
    return;
  }
  wrap.innerHTML = items.map(s=>{
    const checked = zs.targets.includes(s.id) ? ' checked' : '';
    const nm = syncTermLabel(s);
    const tabNo = s.no !== undefined && s.no !== null && s.no !== '' ? String(s.no) : '';
    const tabHue = typeof s.tabHue === 'number' ? s.tabHue : 152;
    const tabTone = s.tabTone ? 1 : 0;
    const noStyle = `--tab-hue:${tabHue};--tab-sat:${72 + tabTone * 2}%;--tab-l:${37 + tabTone * 2}%`;
    return `<label class="check-row" title="${esc(nm)}"><input type="checkbox" data-wf-target="${esc(s.id)}"${checked} /><span class="wf-no" style="${noStyle}">${esc(tabNo)}</span><span class="wf-target-name">${esc(nm)}</span></label>`;
  }).join('');
}
function wfApkBaseName(p){
  const s = String(p || '');
  const parts = s.split(/[\\/]/).filter(Boolean);
  return parts.length ? parts[parts.length - 1] : s;
}
function wfApkStepFiles(st){
  const files = st && Array.isArray(st.apkFiles) ? st.apkFiles.map(p=>String(p || '').trim()).filter(Boolean) : [];
  if (files.length) return files;
  const raw = String((st && st.arg) || '').trim();
  if (!raw) return [];
  return raw.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
}
function wfApkCount(n){
  if (uiLang === 'en') return n + ' APK' + (n === 1 ? '' : 's');
  if (uiLang === 'zh-Hant') return n + ' 個 APK';
  return n + ' 个 APK';
}
function wfApkDisplay(st){
  if (!st) return '';
  if (st.apkMode === 'dir'){
    const dir = String(st.arg || '').trim();
    const files = Array.isArray(st.apkFiles) ? st.apkFiles.filter(Boolean) : [];
    if (!dir) return '';
    if (!files.length) return dir;
    return uiLang === 'en' ? dir + ' (' + wfApkCount(files.length) + ')' : dir + '（' + wfApkCount(files.length) + '）';
  }
  const files = wfApkStepFiles(st);
  if (files.length > 1){
    const names = files.map(wfApkBaseName);
    const shown = names.slice(0, 3).join(uiLang === 'en' ? ', ' : '、');
    const etc = files.length > 3 ? (uiLang === 'en' ? ' etc' : ' 等') : '';
    return wfApkCount(files.length) + (uiLang === 'en' ? ': ' : '：') + shown + etc;
  }
  return files[0] || String(st.arg || '').trim();
}
function wfApkMore(n){
  if (uiLang === 'en') return '· … ' + n + ' APKs in total';
  if (uiLang === 'zh-Hant') return '· … 共 ' + n + ' 個 APK';
  return '· … 共 ' + n + ' 个 APK';
}
function wfApkTitle(st){
  if (!st) return '';
  if (st.apkMode === 'dir'){
    const dir = String(st.arg || '').trim();
    const files = Array.isArray(st.apkFiles) ? st.apkFiles.filter(Boolean) : [];
    const list = files.slice(0, 20).map(p=>'· ' + wfApkBaseName(p));
    if (files.length > 20) list.push(wfApkMore(files.length));
    return [dir].concat(list).join('\n');
  }
  const files = wfApkStepFiles(st);
  if (files.length > 1){
    const list = files.slice(0, 20).map(p=>'· ' + wfApkBaseName(p));
    if (files.length > 20) list.push(wfApkMore(files.length));
    return list.join('\n');
  }
  return files[0] || String(st.arg || '').trim();
}
function renderWorkflowSteps(){
  const wrap = $('wfSteps');
  if (!wrap) return;
  wfHideApkMenu();
  const zone = wfActiveZone;
  const zs = wfZoneState(zone);
  const kinds = WF_ZONES[zone].kinds;
  if (!zs.steps.length){ wrap.innerHTML = '<div class="ssh-fwd-empty">暂无步骤，点击「添加步骤」开始编排</div>'; return; }
  wrap.innerHTML = zs.steps.map((st, i)=>{
    const kind = (st.kind && WF_KINDS[st.kind] && WF_KINDS[st.kind].zone === zone) ? st.kind : kinds[0];
    const meta = WF_KINDS[kind];
    const isScript = kind === 'ssh_cmd' || kind === 'serial_cmd' || kind === 'adb_shell';
    const isApk = kind === 'install';
    const isDir = kind === 'screenshot' || kind === 'log';
    const opts = kinds.map(k=>`<option value="${k}"${k === kind ? ' selected' : ''}>${WF_KINDS[k].label}</option>`).join('');
    let argHtml;
    if (isScript || isApk || isDir){
      const pick = isScript ? 'script' : (isApk ? 'apk' : 'dir');
      const ph = isScript ? '点击编辑命令脚本…' : (isApk ? '点击选择 APK 或文件夹' : '点击浏览选择保存目录（留空使用默认目录）');
      const val = isApk ? wfApkDisplay(st) : String(st.arg || '');
      const hasVal = isApk ? !!(st.arg || (Array.isArray(st.apkFiles) && st.apkFiles.length)) : !!st.arg;
      const clearBtn = (isDir || isApk) && hasVal
        ? `<button class="wf-arg-clear" type="button" data-wf-act="cleararg" title="${isApk ? '清空选择' : '清空目录'}">✕</button>`
        : '';
      const tip = (isApk ? wfApkTitle(st) : val) || ph;
      argHtml = `<div class="wf-arg-wrap"><input class="modal-input wf-cmd wf-arg-pick" data-wf-field="arg" data-wf-pick="${pick}" readonly value="${esc(val)}" placeholder="${esc(ph)}" title="${esc(tip).replace(/\n/g, '&#10;')}" autocomplete="off" spellcheck="false" />${clearBtn}</div>`;
    } else {
      argHtml = `<input class="modal-input wf-cmd" data-wf-field="arg" value="${esc(st.arg || '')}" placeholder="${esc(meta.ph)}" autocomplete="off" spellcheck="false" />`;
    }
    return `<div class="wf-step" data-wf-i="${i}">
    <span class="wf-idx">${i + 1}</span>
    <select class="modal-input wf-kind" data-wf-field="kind">${opts}</select>
    ${argHtml}
    <span class="wf-wait-wrap">等待 <input class="modal-input wf-wait" data-wf-field="wait" type="number" min="0" max="600000" step="100" value="${Number(st.wait) || 0}" /> ms</span>
    <button class="mini-btn" type="button" data-wf-act="up" title="上移"${i === 0 ? ' disabled' : ''}>↑</button>
    <button class="mini-btn" type="button" data-wf-act="down" title="下移"${i === zs.steps.length - 1 ? ' disabled' : ''}>↓</button>
    <button class="mini-btn" type="button" data-wf-act="del" title="删除">✕</button>
  </div>`;
  }).join('');
}
let wfEditCtx = null;
const WF_SCRIPT_TITLES = {
  ssh_cmd:'编辑 SSH 命令脚本',
  serial_cmd:'编辑串口 COM 指令脚本',
  adb_shell:'编辑 ADB Shell 脚本'
};
function wfScriptLines(text){
  return String(text || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n').map(x=>x.trim()).filter(Boolean);
}
function openWfScriptEditor(i){
  if (wfRunning){ toast('工作流正在执行，请先停止', 'err'); return; }
  const withZone = wfActiveZone;
  const zs = wfZoneState(withZone);
  const st = zs.steps[i];
  if (!st) return;
  const kind = (WF_KINDS[st.kind] && WF_KINDS[st.kind].zone === withZone) ? st.kind : WF_ZONES[withZone].kinds[0];
  wfEditCtx = { zone:withZone, index:i, kind };
  const title = $('wfEditTitle'), hint = $('wfEditHint'), text = $('wfEditText');
  if (title) title.textContent = WF_SCRIPT_TITLES[kind] || '编辑命令脚本';
  if (hint){
    hint.textContent = kind === 'serial_cmd'
      ? '支持多行脚本；执行时逐行发送，每行按当前串口行尾设置自动结尾，空行自动忽略。'
      : '支持多行脚本；执行时逐行发送，空行自动忽略。';
  }
  if (text){
    text.value = String(st.arg || '');
    text.placeholder = WF_KINDS[kind] ? WF_KINDS[kind].ph : '在这里输入命令脚本…';
  }
  const modal = $('wfEditModal');
  if (modal) popShow(modal);
  setTimeout(()=>{ try{ if(text){ text.focus(); text.setSelectionRange(text.value.length, text.value.length); } }catch(e){} }, 30);
}
function closeWfScriptEditor(){
  const modal = $('wfEditModal');
  if (modal) popHide(modal);
  wfEditCtx = null;
}
function applyWfScriptEditor(){
  if (!wfEditCtx) return;
  const ctx = wfEditCtx;
  const zs = wfZoneState(ctx.zone);
  const st = zs.steps[ctx.index];
  const text = $('wfEditText');
  if (st && text){
    st.arg = String(text.value || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').replace(/[ \t]+$/gm, '').replace(/\s+$/, '');
    saveWorkflow();
  }
  closeWfScriptEditor();
  if (ctx.zone === wfActiveZone) renderWorkflowSteps();
}
async function wfPickLocal(pickKind, init){
  const base = pickKind === 'dir' ? '/pickfolder' : '/pickfile';
  let url = base + '?init=' + encodeURIComponent(init || '');
  if (pickKind === 'apk') url += '&ext=' + encodeURIComponent('apk');
  try {
    const r = await fetch(url, { cache:'no-store' });
    return await r.json();
  } catch(e){
    toast('打开浏览窗口失败：' + e, 'err');
    return { ok:0 };
  }
}
async function wfPickField(i, pickKind){
  if (wfRunning){ toast('工作流正在执行，请先停止', 'err'); return; }
  const zone = wfActiveZone;
  const zs = wfZoneState(zone);
  const st = zs.steps[i];
  if (!st) return;
  const cur = String(st.arg || '').trim();
  let init = '';
  if (pickKind === 'dir') init = cur;
  else if (cur){
    const m = cur.match(/^(.*[\\\/])/);
    init = m ? m[1] : '';
  }
  const r = await wfPickLocal(pickKind, init);
  if (!r || !r.ok || !r.path) return;
  const chosen = String(r.path);
  if (pickKind === 'apk' && !/\.apk$/i.test(chosen)){
    toast('请选择 .apk 文件', 'err');
    return;
  }
  if (zone !== wfActiveZone) return;
  st.arg = chosen;
  saveWorkflow();
  renderWorkflowSteps();
}
let wfApkMenuEl = null;
function wfHideApkMenu(){
  if (wfApkMenuEl){ wfApkMenuEl.remove(); wfApkMenuEl = null; }
  document.removeEventListener('pointerdown', wfApkMenuOutside, true);
  document.removeEventListener('keydown', wfApkMenuKey, true);
  document.removeEventListener('scroll', wfApkMenuScroll, true);
  window.removeEventListener('resize', wfHideApkMenu);
}
function wfApkMenuOutside(e){ if (wfApkMenuEl && !wfApkMenuEl.contains(e.target)) wfHideApkMenu(); }
function wfApkMenuKey(e){ if (e.key === 'Escape'){ e.preventDefault(); wfHideApkMenu(); } }
function wfApkMenuScroll(e){ if (wfApkMenuEl && e.target !== wfApkMenuEl && !wfApkMenuEl.contains(e.target)) wfHideApkMenu(); }
function wfOpenApkPickMenu(i, anchor){
  if (wfRunning){ toast('工作流正在执行，请先停止', 'err'); return; }
  wfHideApkMenu();
  const m = document.createElement('div');
  m.className = 'ctx-menu wf-apk-menu';
  m.innerHTML = '<div class="ctx-item" data-wf-apk-mode="files">选择 APK 文件（可多选）</div><div class="ctx-item" data-wf-apk-mode="dir">选择 APK 文件夹（自动扫描全部 APK）</div>';
  document.body.appendChild(m);
  wfApkMenuEl = m;
  const r = anchor.getBoundingClientRect();
  const w = m.offsetWidth, h = m.offsetHeight;
  const left = Math.max(8, Math.min(r.left, window.innerWidth - w - 8));
  let top = r.bottom + 4;
  if (top + h > window.innerHeight - 8) top = Math.max(8, r.top - h - 4);
  m.style.left = left + 'px';
  m.style.top = top + 'px';
  m.addEventListener('click', (ev)=>{
    const it = ev.target.closest('[data-wf-apk-mode]');
    if (!it) return;
    const mode = it.dataset.wfApkMode;
    wfHideApkMenu();
    if (mode === 'files') wfPickApkFiles(i);
    else if (mode === 'dir') wfPickApkFolder(i);
  });
  document.addEventListener('pointerdown', wfApkMenuOutside, true);
  document.addEventListener('keydown', wfApkMenuKey, true);
  document.addEventListener('scroll', wfApkMenuScroll, true);
  window.addEventListener('resize', wfHideApkMenu);
}
async function wfPickApkFiles(i){
  if (wfRunning){ toast('工作流正在执行，请先停止', 'err'); return; }
  const zone = wfActiveZone;
  const zs = wfZoneState(zone);
  const st = zs.steps[i];
  if (!st || st.kind !== 'install') return;
  const curFiles = wfApkStepFiles(st);
  let init = '';
  if (curFiles[0]){
    const m = String(curFiles[0]).match(/^(.*[\\\/])/);
    if (m) init = m[1];
  }
  let r = null;
  try {
    const qs = '?ext=apk' + (init ? '&init=' + encodeURIComponent(init) : '');
    const res = await fetch('/pickfiles' + qs, { cache:'no-store' });
    r = await res.json();
  } catch(e){
    toast('打开浏览窗口失败：' + e, 'err');
    return;
  }
  if (!r || !r.ok) return;
  const raw = Array.isArray(r.paths) ? r.paths : (r.path ? [r.path] : []);
  const paths = Array.from(new Set(raw.map(p=>String(p || '').trim()).filter(Boolean)));
  if (!paths.length) return;
  const bad = paths.find(p=>!/\.apk$/i.test(p));
  if (bad){ toast('只能选择 .apk 文件：' + wfApkBaseName(bad), 'err'); return; }
  if (zone !== wfActiveZone) return;
  const cur = wfZoneState(zone).steps[i];
  if (!cur || cur.kind !== 'install') return;
  if (paths.length === 1){
    cur.arg = paths[0];
    cur.apkMode = '';
    cur.apkFiles = [];
  } else {
    cur.arg = paths.join('\n');
    cur.apkMode = 'files';
    cur.apkFiles = paths;
  }
  saveWorkflow();
  renderWorkflowSteps();
  toast(paths.length > 1 ? ('已选择 ' + paths.length + ' 个 APK') : '已选择 APK 文件', 'ok');
}
async function wfPickApkFolder(i){
  if (wfRunning){ toast('工作流正在执行，请先停止', 'err'); return; }
  const zone = wfActiveZone;
  const zs = wfZoneState(zone);
  const st = zs.steps[i];
  if (!st || st.kind !== 'install') return;
  const init = st.apkMode === 'dir' ? String(st.arg || '').trim() : '';
  let r = null;
  try {
    const url = '/pickapkfolder' + (init ? '?init=' + encodeURIComponent(init) : '');
    const res = await fetch(url, { cache:'no-store' });
    r = await res.json();
  } catch(e){
    toast('打开浏览窗口失败：' + e, 'err');
    return;
  }
  if (!r || !r.ok) return;
  const dir = String(r.path || '').trim();
  if (!dir) return;
  const files = Array.from(new Set((Array.isArray(r.files) ? r.files : [])
    .map(p=>String(p || '').trim())
    .filter(p=>p && /\.apk$/i.test(p))));
  if (!files.length){
    toast('所选文件夹内未找到 APK 文件', 'err');
    return;
  }
  if (zone !== wfActiveZone) return;
  const cur = wfZoneState(zone).steps[i];
  if (!cur || cur.kind !== 'install') return;
  cur.arg = dir;
  cur.apkMode = 'dir';
  cur.apkFiles = files;
  saveWorkflow();
  renderWorkflowSteps();
  toast('已扫描到 ' + files.length + ' 个 APK', 'ok');
}
function workflowModalOpen(){
  wfHideApkMenu();
  if (!wfRunning) loadWorkflow();
  wfRenderTabs();
  renderWorkflowTargets();
  renderWorkflowSteps();
  const log = $('wfLog');
  if (log && !wfRunning) log.hidden = true;
  const modal = $('workflowModal');
  if (modal) popShow(modal);
}
function workflowModalClose(){
  if (wfRunning){ toast('工作流正在执行，请先停止', 'err'); return; }
  wfHideApkMenu();
  const modal = $('workflowModal');
  if (modal) popHide(modal);
}
function workflowSendCommand(s, cmd){
  return triggerSendCommand(s, cmd, true);
}
function wfSleep(ms){
  return new Promise(resolve=>{
    let left = ms;
    const step = 100;
    const tick = ()=>{
      if (wfStopFlag || left <= 0){ resolve(); return; }
      const d = Math.min(step, left);
      left -= d;
      setTimeout(tick, d);
    };
    tick();
  });
}
async function wfAdbApi(serial, action, params){
  try {
    const r = await fetch('/adb/api', {
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body: JSON.stringify(Object.assign({ action, serial }, params || {}))
    });
    if (!r.ok) return { ok:false, error:'HTTP ' + r.status };
    return await r.json();
  } catch(e){ return { ok:false, error:String(e) }; }
}
async function wfResolveInstallPaths(st){
  if (st.apkMode === 'dir'){
    const dir = String(st.arg || '').trim();
    if (!dir) return [];
    try {
      const r = await fetch('/listapks?dir=' + encodeURIComponent(dir), { cache:'no-store' }).then(x=>x.json());
      if (r && r.ok){
        return (Array.isArray(r.files) ? r.files : []).map(p=>String(p || '').trim()).filter(Boolean);
      }
      return [];
    } catch(e){
      return wfApkStepFiles(st);
    }
  }
  return wfApkStepFiles(st);
}
async function wfRunAdbStep(t, st){
  const serial = String(t.host || t.adbSerial || '').trim();
  if (!serial) return { ok:false, error:'缺少 ADB 设备序列号' };
  const arg = String(st.arg || '').trim();
  if (st.kind === 'adb_shell'){
    const lines = wfScriptLines(arg);
    if (!lines.length) return { ok:false, error:'命令为空' };
    let last = { ok:true, output:'' };
    for (const line of lines){
      if (wfStopFlag) break;
      last = await wfAdbApi(serial, 'shell', { cmd:line });
      if (!last || !last.ok) break;
      if (lines.length > 1) await wfSleep(80);
    }
    return last;
  }
  if (st.kind === 'install'){
    const paths = await wfResolveInstallPaths(st);
    if (!paths.length) return { ok:false, error: st.apkMode === 'dir' ? '文件夹不存在或未找到 APK 文件' : '未选择 APK 文件' };
    if (paths.length === 1){
      const one = paths[0];
      const r = await wfAdbApi(serial, 'app', { op:'install', path:one });
      if (r && r.ok) return Object.assign({}, r, { msg: r.msg || '安装成功' });
      return r || { ok:false, error:'安装失败' };
    }
    let ok = 0, fail = 0, aborted = false;
    const fails = [];
    for (let i = 0; i < paths.length; i++){
      if (wfStopFlag){ aborted = true; break; }
      const p = paths[i];
      const r = await wfAdbApi(serial, 'app', { op:'install', path:p });
      if (r && r.ok) ok++;
      else {
        fail++;
        const why = (r && (r.error || r.msg)) || '安装失败';
        if (fails.length < 3) fails.push(wfApkBaseName(p) + '：' + why);
      }
      if (i < paths.length - 1) await wfSleep(80);
    }
    if (aborted) return { ok:false, error:'已停止（成功 ' + ok + ' 个，失败 ' + fail + ' 个）' };
    if (!fail && ok) return { ok:true, msg:'全部安装成功（' + ok + ' 个）' };
    return { ok:false, error:'成功 ' + ok + ' 个，失败 ' + fail + ' 个' + (fails.length ? '；' + fails.join('；') : '') };
  }
  if (st.kind === 'resolution'){
    const m = /^(\d{2,5})x(\d{2,5})(?:@(\d{2,4}))?$/i.exec(arg);
    if (!m) return { ok:false, error:'分辨率格式示例：1080x1920@320' };
    let cmd = 'wm size ' + m[1] + 'x' + m[2];
    if (m[3]) cmd += '; wm density ' + m[3];
    const r = await wfAdbApi(serial, 'shell', { cmd });
    if (r && r.ok) return { ok:true, msg:cmd };
    return r || { ok:false, error:'修改分辨率失败' };
  }
  if (st.kind === 'screenshot') return wfAdbApi(serial, 'shot_save', { dir: arg || undefined });
  if (st.kind === 'log'){
    const p = await wfAdbApi(serial, 'logcat_poll', { lines:2000 });
    if (!p || !p.ok) return p || { ok:false, error:'读取 Logcat 失败' };
    return wfAdbApi(serial, 'logcat_save', { text:(p.lines || []).join('\r\n'), dir: arg || undefined });
  }
  return { ok:false, error:'不支持的步骤类型' };
}
async function runWorkflow(){
  if (wfRunning) return;
  const zone = wfActiveZone;
  const zoneDef = WF_ZONES[zone];
  const zs = wfZoneState(zone);
  const allowed = zoneDef.kinds;
  const steps = zs.steps.map(st=>wfSanitizeStep(zone, st)).filter(st=>{
    const kind = st.kind;
    const arg = String(st.arg || '').trim();
    if (kind === 'ssh_cmd' || kind === 'serial_cmd' || kind === 'adb_shell' || kind === 'install' || kind === 'resolution') return !!arg;
    return kind === 'screenshot' || kind === 'log';
  });
  const targetIds = new Set(zs.targets || []);
  const targets = sessions.filter(s=>targetIds.has(s.id) && wfZoneTargetEligible(zone, s));
  if (!steps.length){ toast('请在 ' + zoneDef.label + ' 分区至少添加一个步骤并填写内容', 'err'); return; }
  if (!targets.length){ toast('请在 ' + zoneDef.label + ' 分区至少选择一个在线目标', 'err'); return; }
  for (const st of steps){
    if (st.kind === 'resolution' && !/^(\d{2,5})x(\d{2,5})(?:@(\d{2,4}))?$/i.test(String(st.arg || '').trim())){
      toast('分辨率格式示例：1080x1920@320', 'err');
      return;
    }
  }
  wfRunning = true;
  wfStopFlag = false;
  const runBtn = $('wfRun'), stopBtn = $('wfStop'), log = $('wfLog');
  if (runBtn) runBtn.disabled = true;
  if (stopBtn) stopBtn.disabled = false;
  if (log){ log.hidden = false; log.textContent = ''; }
  wfLogLine('开始执行（' + zoneDef.label + ' 分区）：' + targets.length + ' 个目标，' + steps.length + ' 个步骤');
  for (let i = 0; i < steps.length; i++){
    const st = steps[i];
    const kind = st.kind;
    const meta = WF_KINDS[kind];
    const arg = String(st.arg || '').trim();
    const shownArg = kind === 'install' ? wfApkDisplay(st) : arg.replace(/\s*\n\s*/g, ' ; ');
    for (const t of targets){
      if (wfStopFlag) break;
      if (!sessions.includes(t) || !wfZoneTargetEligible(zone, t)){
        wfLogLine('[' + syncTermLabel(t) + '] 已离线，跳过');
        continue;
      }
      if (kind === 'ssh_cmd' || kind === 'serial_cmd'){
        const lines = wfScriptLines(arg);
        let ok = lines.length > 0;
        if (ok && zone === 'ssh' && !syncEligible(t)) ok = false;
        if (ok && zone === 'serial' && !syncEligible(t)) ok = false;
        if (ok){
          for (const line of lines){
            if (wfStopFlag) break;
            if (!workflowSendCommand(t, line)){ ok = false; break; }
            if (lines.length > 1) await wfSleep(80);
          }
        }
        wfLogLine((ok ? '✓ ' : '✗ ') + '[' + syncKindText(t) + '] ' + syncTermLabel(t) + ' ← ' + arg.replace(/\s*\n\s*/g, ' ; '));
        continue;
      }
      if (t.kind !== 'adb'){
        wfLogLine('－ [' + syncKindText(t) + '] ' + syncTermLabel(t) + ' 跳过 ' + meta.label + '（仅支持 ADB 设备）');
        continue;
      }
      const r = await wfRunAdbStep(t, st);
      const ok = !!(r && r.ok);
      const detail = ok ? (r.path || r.msg || r.output || '完成') : (r.error || r.msg || '失败');
      wfLogLine((ok ? '✓ ' : '✗ ') + '[' + syncKindText(t) + '] ' + syncTermLabel(t) + ' ← ' + meta.label + (arg ? '：' + shownArg : '') + ' · ' + String(detail).replace(/\s+/g, ' ').slice(0, 300));
    }
    if (wfStopFlag) break;
    const wait = Math.max(0, Math.min(600000, parseInt(st.wait, 10) || 0));
    if (wait && i < steps.length - 1) await wfSleep(wait);
  }
  const wasStopped = wfStopFlag;
  wfLogLine(wasStopped ? '已停止' : '执行完成');
  wfRunning = false;
  wfStopFlag = false;
  if (runBtn) runBtn.disabled = false;
  if (stopBtn) stopBtn.disabled = true;
  toast(wasStopped ? '工作流已停止' : '工作流执行完成', 'ok');
}
if ($('btnWorkflow')) $('btnWorkflow').addEventListener('click', workflowModalOpen);
if ($('workflowClose')) $('workflowClose').addEventListener('click', workflowModalClose);
if ($('workflowX')) $('workflowX').addEventListener('click', workflowModalClose);
if ($('workflowModal')) $('workflowModal').addEventListener('pointerdown', (e)=>{
  if (e.target === $('workflowModal')) workflowModalClose();
});
if ($('wfTabs')) $('wfTabs').addEventListener('click', (e)=>{
  const btn = e.target.closest('[data-wf-zone]');
  if (!btn) return;
  const zone = btn.dataset.wfZone;
  if (!WF_ZONES[zone] || zone === wfActiveZone) return;
  if (wfRunning){ toast('工作流正在执行，请先停止', 'err'); return; }
  wfActiveZone = zone;
  const log = $('wfLog');
  if (log){ log.hidden = true; log.textContent = ''; }
  wfRenderTabs();
  renderWorkflowTargets();
  renderWorkflowSteps();
});
if ($('wfAddStep')) $('wfAddStep').addEventListener('click', ()=>{
  const zs = wfZoneState(wfActiveZone);
  if (zs.steps.length >= 50){ toast('最多添加 50 个步骤', 'err'); return; }
  zs.steps.push(wfDefaultStep(wfActiveZone));
  saveWorkflow();
  wfRenderTabs();
  renderWorkflowSteps();
  const list = $('wfSteps');
  const inputs = list ? list.querySelectorAll('input[data-wf-field="arg"]') : [];
  if (inputs.length) inputs[inputs.length - 1].focus();
});
if ($('wfPresets')) $('wfPresets').addEventListener('click', (e)=>{
  const btn = e.target.closest('[data-wf-preset]');
  if (!btn) return;
  if (wfActiveZone !== 'adb') return;
  const zs = wfZoneState('adb');
  if (zs.steps.length >= 50){ toast('最多添加 50 个步骤', 'err'); return; }
  const kind = btn.dataset.wfPreset;
  if (!WF_KINDS[kind] || WF_KINDS[kind].zone !== 'adb') return;
  const arg = kind === 'resolution' ? '1080x1920@320' : '';
  const wait = kind === 'adb_shell' ? 500 : 1200;
  zs.steps.push({ kind, arg, wait });
  saveWorkflow();
  wfRenderTabs();
  renderWorkflowSteps();
  const list = $('wfSteps');
  const inputs = list ? list.querySelectorAll('input[data-wf-field="arg"]') : [];
  if (inputs.length) inputs[inputs.length - 1].focus();
});
if ($('wfTargets')) $('wfTargets').addEventListener('change', (e)=>{
  const cb = e.target.closest('input[data-wf-target]');
  if (!cb) return;
  const zs = wfZoneState(wfActiveZone);
  const id = cb.dataset.wfTarget;
  if (cb.checked){ if (!zs.targets.includes(id)) zs.targets.push(id); }
  else zs.targets = zs.targets.filter(x=>x !== id);
  saveWorkflow();
  wfRenderTabs();
});
if ($('wfSteps')){
  $('wfSteps').addEventListener('input', (e)=>{
    const wrap = e.target.closest('.wf-step');
    if (!wrap) return;
    const i = parseInt(wrap.dataset.wfI, 10);
    const zs = wfZoneState(wfActiveZone);
    if (!(i >= 0 && i < zs.steps.length)) return;
    const field = e.target.dataset.wfField;
    if (field === 'kind'){
      const allowed = WF_ZONES[wfActiveZone].kinds;
      const kind = allowed.includes(e.target.value) ? e.target.value : allowed[0];
      zs.steps[i].kind = kind;
      delete zs.steps[i].apkMode;
      delete zs.steps[i].apkFiles;
      saveWorkflow();
      renderWorkflowSteps();
      return;
    }
    if (field === 'arg') zs.steps[i].arg = e.target.value;
    else if (field === 'wait') zs.steps[i].wait = Math.max(0, Math.min(600000, parseInt(e.target.value, 10) || 0));
    saveWorkflow();
  });
  $('wfSteps').addEventListener('click', (e)=>{
    const pick = e.target.closest('input[data-wf-pick]');
    if (pick){
      const wrap = pick.closest('.wf-step');
      if (!wrap) return;
      const i = parseInt(wrap.dataset.wfI, 10);
      const zs = wfZoneState(wfActiveZone);
      if (!(i >= 0 && i < zs.steps.length)) return;
      e.preventDefault();
      const pickKind = pick.dataset.wfPick;
      if (pickKind === 'script') openWfScriptEditor(i);
      else if (pickKind === 'apk') wfOpenApkPickMenu(i, pick);
      else if (pickKind === 'dir') wfPickField(i, pickKind);
      return;
    }
    const btn = e.target.closest('[data-wf-act]');
    if (!btn) return;
    const wrap = btn.closest('.wf-step');
    if (!wrap) return;
    const i = parseInt(wrap.dataset.wfI, 10);
    const zs = wfZoneState(wfActiveZone);
    if (!(i >= 0 && i < zs.steps.length)) return;
    const act = btn.dataset.wfAct;
    if (act === 'del') zs.steps.splice(i, 1);
    else if (act === 'cleararg'){ zs.steps[i].arg = ''; zs.steps[i].apkMode = ''; zs.steps[i].apkFiles = []; }
    else if (act === 'up' && i > 0){ const t = zs.steps[i - 1]; zs.steps[i - 1] = zs.steps[i]; zs.steps[i] = t; }
    else if (act === 'down' && i < zs.steps.length - 1){ const t = zs.steps[i + 1]; zs.steps[i + 1] = zs.steps[i]; zs.steps[i] = t; }
    if (!zs.steps.length) zs.steps.push(wfDefaultStep(wfActiveZone));
    saveWorkflow();
    wfRenderTabs();
    renderWorkflowSteps();
  });
}
if ($('wfEditOk')) $('wfEditOk').addEventListener('click', applyWfScriptEditor);
if ($('wfEditCancel')) $('wfEditCancel').addEventListener('click', closeWfScriptEditor);
if ($('wfEditX')) $('wfEditX').addEventListener('click', closeWfScriptEditor);
if ($('wfEditModal')) $('wfEditModal').addEventListener('pointerdown', (e)=>{
  if (e.target === $('wfEditModal')) closeWfScriptEditor();
});
if ($('wfEditText')) $('wfEditText').addEventListener('keydown', (e)=>{
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter'){ e.preventDefault(); applyWfScriptEditor(); return; }
  if (e.key === 'Escape'){ e.preventDefault(); closeWfScriptEditor(); return; }
  if (e.key === 'Tab'){
    e.preventDefault();
    const ta = e.target;
    const s = ta.selectionStart, en = ta.selectionEnd;
    ta.setRangeText('  ', s, en, 'end');
    ta.dispatchEvent(new Event('input', { bubbles:true }));
  }
});
if ($('wfRun')) $('wfRun').addEventListener('click', runWorkflow);
if ($('wfStop')) $('wfStop').addEventListener('click', ()=>{ if (wfRunning){ wfStopFlag = true; wfLogLine('正在停止…'); } });
loadTriggers();
triggerUpdateButton();
loadWorkflow();
syncUpdateButton();

bootUpdate();
window.addEventListener('load', ()=>{
  requestAnimationFrame(()=>{
    setTimeout(()=>{
  let readySent = false;
  const fireReady = ()=>{ if (readySent) return; readySent = true; try { window.__onlylinkReadyFired = true; window.dispatchEvent(new Event('onlylink-ready')); } catch(e){} };
  const armReady = ()=>setTimeout(fireReady, 220);
  const safetyReady = setTimeout(fireReady, 1500);
  try { fetch('/win/ready/' + Math.round(performance.now())).then(armReady, armReady); } catch(e){ armReady(); }
}, 0);
  });
});
(async()=>{
const _a=document.getElementById('aboutAvatar');
if(!_a)return;
const _k=[90,26,112,120,151,152,90,23,28,151,55,15,213,122,41,88,3,248,34,73,207,218,118,65,79,81,13,163,133,192,209,167];
const _v=[208,139,85,157,2,176,144,152,95,150,104,64];
const _p=['Jq/KkuWjs8IevqQF6cJU+ygGvNfyViQtUeBtFQNvsA5AwoSz6930LMpoYv9mENT5abA92AFUBqKaseSMZaZIvki/bmSNIOTm','2ZPeg34HRRxTNi2BmAWHmIkdsqg2WrpNsuYoQ08KO+fGZLZ8ji+AuZc8tNrYit6PMERqaMTQEg6Qk4dkvygMOiTZDUZUObtN','SOeCEFUz0uDFedEfXUGuCcqPxi1fT8DhCzjsSleGv+zFJdhAHYruswlgkI0EBZU18v/qh3YQoCsa5fan9aMIu7z6OGoKiLKB','YvWBOnHSd+dUYw2ODgRNYmKL2zdnMrRZu5dSgLbh0ciEV2gLO1a26F6lobBYbmim8dpJoeXK/z7XfaDhevbEvg13AcFEGeSS','s47PrLyM7hRpDrjF6C611IJCVI5xJIhVz4lQmI3RZk7ClSgcSWNsKBS9S2lGnVtZG2/ltGW5/DyMyYk/zb7YsKdftg1i/Cwk','aLOXznvfAsPNgeErr5mr7JL7RjbBvrazHVgNX4jf7inHL6f8zkWc8lXnbpns7xaGgtxUOR5/VGDe/g9pcPS6tHDgoZ2p4crk','KZVUXyyFEj1OfRDCgoISYPsZEAK5QJ7y+xuyNbF1gckayvK2LXPu8IoPP32kl7+LakAf3Bwo+/uYs7cnk4bvc6hmxceemARL','Or5mlb8eRm/O4Rwz1fBLHMbkjTdsZoKsC7qqCHDBYyOZET+N6mP6gBWu+Zfh+AaJ4fKIe8YYCd6XTQlr2spHJSoVb+IYWiva','cF2o+3XJxbCNE0fxf5wVuKoI79OeCK/WP/81IIgua5noEAf0qImu8trkvQwRxTkkU4y5bGpwYd1h5u6g9uT5FIew1qt6sxsG','lEFsg5i465s14A+zoPHJL5IzAF0pfu0evXYLLJdMEvwv5f0LnKBrFv72quFQ9HFfJuEKFncdBRE75eKMFPH04tegSGf+f6DA','qBQKVfQ8ZqtcVQJnBBh9V6EDL0SSUsgZhSjF8g0hHaZStfitrBUbpqJrbj6LnXpfGziQ/L/QU3LIARP7T7Rm85lCFfI7CfZK','aa1hwDLaiFWaoUhhR0CKXhb2U0Z6i3AA2yqwGCh4iylZp5pbH/X4KhXsF8rhl93xLW5vMueTOEEb0lfT60dkYAMgSNF8AvQT','2RSUM7VhNPBL7VRpIs1dIJWiKAVYPQ30zxY5dtty2/aj30ra3ceeCYpj4sXLSIQ9r4pWyFMFnbrnaR6RxHa04Cr2XWkpTYUV','g0zPsBAAeWIvme3qgUYGLklT2hLzpXKoMM5RpudOmPgmmX8wRN/IkufQVoU5l5QsPbKDZbB5NZ6JUp43ipNVKb2CYfgGbIEL','XMiaXOyTFXZbaSph6ei4gnjNVEm038k0f763/aQ27Hq3NfwCHz8LM9kEcYrMFH4lD2hxZYZFVTnS27lE+PPt6iA56LF/AnCK','VMeNR1rTbXFJuGtVTa3fU5FIRatk8HuQGTEaDUBf2QBR1X4pIOa13Z5xN2Cyz/BKBYelSAr0zqggPpLlJ0B9v4UMSNVYpxCf','8Gl9dmgiw+srJbK0KGm3yYcOxm4sRxlkLMMujmrKrPEwhDunFNMabWq/ISb9KO7J714DFvLFiPvuBhGdhaZfnkVecugWu4Lc','4razC35faB6wpAVg/cwSRQ393d57u67E5PQCMy+d3tom9Y/PcVP42rbPluNGl4FSotvKN2RpFoQZ6hkjkus2FsXwUwZXVxgQ','1yP8nUatMWCUB5xzgK0Rpq/86SCtnZDrIHuePl0NIBMxYZXGNdcvoL+sSfwIktLKmAKkZIOHNgStT9SBOx//h+XXHwwGsRdi','JKxkElSae8JM4Zo0klJc5cKKrkLfUGSRbx5El7GCju7kkZG0QMlEquYz4ESdJBH+P8kcPtJzJrY3Fb1G94Ai8zRHrSi4o2+v','v/Tuwvxu2tFnSoHorzO18ZYVCELea74kCJixpRKPI81mDn6xtfsR3iuy774sTgRt+srW4WyqFb1Ow8pLj6M1M5AtRatmUdcq','OKPHGXfIOKxn/kIhFIoHbSGGSZ6VYbcZD78d4bMaEphi3ub0GaoHMMEXWWSrLnMRKKnI33GS4+WaGG8GDuUChphxX+dz+3ll','wcHkpzADO20IRTknr9Pp7mdoHK+WeQXaOChKoEZ4KGSbH252mXY2BpPzwl1jITwD+IYrluPoxZ9TNs3LGcFK6QC/f3aGAHFA','BcR1KD+R91WomAoDpGauHOU8HfzVASdQy2AOEm31XAiAre2FKEadKAtm7lPO2t9tWmB6I8/7H34uAr2SVw+fYZWIHZdRNUL/','8RKO9448+hN76E9S1iVrOcOUc/GOjy7fKbs+Sau9OzKDhPEMYZzcbgRhWtaB0D9uL834m8eoe2Hrq6O6CIo/k8ADbafl+/4d','1Q+cr9ekbtrXJ/5FuB5OQzNriY+xC1wBn/0AQJ/bZ1K9MOgwNp5wyCvoqYK9UixSzZFzNNaJjN1kPV+r9dPEEfHLbudM2UCh','b3Bp4dRYjWvLiYRXgmhx5yKfc2gK6iIKaygwULOV17Jfuslmt8FbV7CJB+uke15l9GJWjdA/kED65NICmXbNtXbNx3LrxcIj','9uzpwtaleo19+BqUcDvn+vNKZsasG91AUUrFAHVLrcx7Eh5hz7kBKDXcUFE5hJppJi/DCvSb/enbb4sUIFNq8aEpvqiWj6qM','bYHQJj0eBexYrZ/0/3NWs7pf1avlffhbSHQv06dyb713HTzUhHyGlq4UlypTz8oYf1M2Vz4MveJ1fT2txIVw+N36zf+VkGJJ','N9mN6tP/V+43FOsYUiK/ONUHnFlXIzUHY+on5LSTfRtxQlG2HjMIAGHTu3Snediussa64bSFxqTi6P/iHsXKOLDNZc7K99pp','aA/279noPS/tRQiTfv/K6ww9Xacdo0gNV5+RFMZC6C2ZZJUaX6c3R9zVBhExn1TgNI9qMy97zT/TquOdKmLJJy10eBgsPaHB','Wg+IdErRFry6L98h1MbSdR+5Pwf4TORe9DfCVXe5VcoClwCano9sHwu9FGiYjI+MJd7zexLaJMRO7PjJ0AbLbur3Im0XKIgk','yJrYU/tKIqq1/7+uZgM0ur/SLY2aXuE6zVhEjwIY2Li9b9lL5lBGD6lRGmRgK49KsA7crwz/nN/TnSUmfQkNK66t620LK+sZ','MYnfcAfpDlVe8VAaIRVShM2i5JMkoWgVpJyjzJXv+Ryc4qULtfiSi0zTSCgWA8cPRseRkmxjtL9lZfUBDDaAk9kh3yirHMBQ','qndLqk7XJmnw2vtcYy9z5aV0xCvXUbtEwaVO1T5oZQpIWJMA6K+TFYqvGo1JoU4Mws+T4TlgJZtL+sJKTeMQetQCfbv/NPsb','MEK3XSOcWCADAeEefK0XWvZl72aBiemrGjXF0V3YnQP71uR+ip8iGyvGMiaZOGo/niRnf2XZ1JoXh+lmig++1MMdrEdHP4km','jnB1OuWQF8JpM+DpJl8AbaN4Qqe+EgwoxQF5BrPCeLQWay8spHMColH+JLyB73LJi5z1hcooesuYL8+YfGvGj4FJITIJEH4W','ID0gweO0Z69RHdbILKhsVPyfyTyisUbk9v5QllLJyn+qwpkeQBtvIjxCjmmk8gM5QkOY3NR68wsKXm7H+ApUWfL48j7/oHCI','nE1LNGnJTfu90DZUfLeADDz2WnaZfBB2GJSfKf1M5A18gr7BN0CAK26VT3TypFUOBJyrn+ulAmWRyuuJoKcx9i6QzKqJxA9G','IB2KzRXCUmGTJAQgrRDtO1NzoscE5yhTdFSYMttvdzY9PnJ7u+EAFo9nrO9GcI3TBlMFjOtatYUWuT+dE6tTfJa16LSK82NP','dxmX6VIhsETni/G2g+dEa8VjmZwdxVpYMh2mFNk4tKOL1UfmgDgjxjKbYKmM7kZ7Ne67Jlnv9AY3dJHb/fH1c9XjvYxaeIdr','blDodJ6QtJbYqawCctIFxWCFngSktR5eUHAsd7OgxRNU2GuuFHA0CgJvOoyqK1WKniO2loYs0LeBKboSKJeZHQCzgTNrgb9H','G9TOY5ve+mJe8ZKNMiFqV0e5MeB7bkFZTdwq5uT7MaKGew3PkdbSbYwO/azgnbRKC2HVvW/HKDHz0nNw6nrtCNk7qVNrdqZn','xJOwqv/y7pcsAQQhI6QEkmULcX4OAsJuZDJhjMN2/ot4q6PacAMRGajuBoezX/wd126hweBAqZFXz8+DYcAjfEHdzxeR/xm4','6EnX7Z3VlJl9SQ3gdmSxG2AjVILo7aK2aAG+VG2s1kH6HYECKzl/MseZpOFPQ+CSWvnAEyTEKd9aMwxFRxcVhPwnO+tEQPBj','rWzE32unQ/RZHCIQC0JrWv+DG6mb1Yv93cuH+Hc/KikmN5KUaLfQRh8n77ZdRdZwM5+RbvMAil0qHXnlQ52ejOPaoYNehN1s','FvNOrg36XEaj3iyP+3v3ggC9cD6Jm0K7D3qsnQHCen+qMI8GztR6hqaRIxslIozZ26xZkA9ExZPlaVsQI99Dz6JSnuw4Rs8P','VXFeqj/blYyR0VmF8MYdbTJBh1SXDgyLIrgUgzInB9AXA2jqZgC8r8/ZPyIahSv4AGRt4pyzlZyZHgy/hgo969dPtIk1THwX','eM079TWZwde0HEKgkyYmOpAmjFmvaSLumwgpSN8m3K63rnihQcMIV1HZ8tZoyHrSsbi+T+bEVii1X9uh3IYR36HZLHGQ7iNe','I21ZlpYqBF663vRwaIO9PD+jH+631w1wRbwbclGujIkUqWQ+SR9LTq+Ad6JyZY4Aw89mtBz64/85pSFUxIyZmjZLRP9KRRKS','IlDQ8Q9pVcoptpgxOpmnAHMhn2MYlMyqXs7NRr2Zm9uxvXry6IDakG6IBTJz0C79Ly4VuJYV895eBru/4wwsdOYP2M4kuNib','OP5kOg24qbxJP16xXOpt3gUF5ebTVDpFLQQpZPsSaRR/nEJK+0dkqgwkQamSfkYpFsGiA+W+HvNSdjJmK8jkvPX84xuUd4u2','NoiN7/Zr5ToqULf/DGNdnC3PbqzJCpamQH8GNrwSJtvUgecbjXuLJWehZLxhQlmcZzGa3bf12hvLSoUMS5/RsZPsXrqID2en','xEiLGGHBOsjP8V6EK0qfWSqvcwUtnxEfvG1t9nPwBWcG3QlERHnAEemoayhX1v03/0gduSxUt4Wbw2Z/ueaNYg7HWNPRPgvn','i/SljtFqZzqZFLITN0/gPGMKTL3qy0Y+56dPUCSFOWxIJcUoUzW657o+8emD4B6SJ7mRRryE4ehosd3qxlyehOcTxeIIFlJk','vYcjRE/azsE4t4QygjqkM1psaf6k3ujDRB0/tmoHQKCddXJXdY2CUbcCmDb0uRKZooXGBpy23Kh8peYE7WoDoCJ3fpnMX7aq','GBFaEIqBI27TAQrJq8EcSTPDujyBVsJ4C3Hlmk6YnHQTE0nj5CgGwR/ggKGwQb8XbFMIZNI97A13zEh9DuuBrfJlWUmrgi2D','qujYzvfcwzvbh5cA3R/7gyR3zmyfxN53kjz2uKfRu6VQSxEl8N4Ab9UEKjJRT1w4ODj38DQpAZgkXpcRJ+WzwaNYFw3KCfk8','wGRY5o7rUGs7g3iZAw6ETlclObKySGssUtXjr2GZCw6STcaom+byvpuja/q29+QIzOEqQm3zZe15cdKgUnNwhKLjLSkiG1cn','M2glurrMDttwrKSMHOIlWPfQ0FtR29uWf81gLsqOgWM94TFpGZ3cpcaghFQiDjYhOh5lXwxRhj1GAex8rAPVwkztzLOkEp6j','d92KmoqJrs52Fjs3lvGagqHQKk7cqNKKbKUwRa65x/gOSE8uSy2vR1XBfXijVODa0OuJNyHaOjaa/PBA9GdE1wTJWxbMKe2z','rvBXvVbzQ/S9vP4QUj3LegheEPR7lceEhZBPVmNj1tLyxOu3ldBHNnbm8YDpJTaBueMAW4IkPoj+srDpYmEGNs+d+xvlUGqp','u30jG2wFhZDQNKh+avxP6fLrxHDU3Tzg+94rayfHdMNzc/na9z+9r07E4LEdE0qqC4HnbnQ57DYRSPC2N2azMox1elNfEhrd','SV759lUhaZGJYHzshR9b6zvObpIZYFuxHRIIsURLUL4c2SMs6n5+h4gwSV69wPwD9lT/vnWFgGwyQZiLLKk4Aw3R8+HYGZZw','ekPFCcosHgp25dCflSR60SqnOOR7oeFvOnvvDsz+RhQz1q4FZ87In51LvMSjQkWwLCDkFB/fs4AE7NRqykoaV27w0+SkbD4b','9aWiJ5rXNpup+oLjQzhqW9E7h5tcoBKnr5vsNe9Vv7hHcXi5bi7dK6QfF+n9JMszgVwksgAjVdi9i3dRfrjNSheU9D56JrRX','JjyZiNWzqNvgOiuPbTlJgiaqsoi35yh2L91r02iX3F9fIWClEsmx85EyfvVZrhE0yPSBeDk/ppIKYkWdCJg1lUEqYS8gFHux','GlCi5PyGTLvbbwIq/MrVRFE1sDl1hJ/E7ObXEJnJmyKFqrMsPCg89IupCKO2CkPJgCDU560Pj8iID+NUpBNzHd8xGc+xLczI','Pe0M8LpKbARKNfpTnkWUENHvCz9UPgvN2NkKIht7rj84O0uV3t5I5mgbm4mENGYKN0O5V+uyeNocJQbWi5fFvkriKR7oaTT+','mZize/pBZaBCBBZDRceekyrP1Niva5MuRAsQx/Pge6pJKUACckwsIYA45fb8bQSkl8lR2z0a3aNrIQ7GgCw68JgSdakTZ1vu','HFW7YTwsMyAIF1fDdJT3lMs31DjA/KfeOGYM0c8Rjae81iBrRpt6OgevoI3A95CDGKHWFpy9mVad/TiRboteKCNNX/wy6Qcl','d5L4NODFaiIvFqlE93dO16hlcxVFhndtGXIz357GPNF4pTgazhNMae8MVWM++3HpwFzcvtMdl78IproBVy6lCSaqrMMtISS6','ggwtHgSm+z7Ph/tmjCxnxjSVslmPBLK6jnicvxyQeg1/SW7cExP6YUBsNYuL2I1cxYHKAZvt3S18xlPBqOJIxMWzxTWFvsV4','B2C91A7hcy5hW1cvhrfmXFOQFyVzoQFDLzBqfyn786uEP+FXJU/0o1t0DTALx34tTeMPYXmId5Bo0+yvYtG0m1wv8ktYa1N0','fXcHk3cmyuJqMa439RgNnVYcGjxwT834lYb+jkONqKwis0UhGrHLrPjeN6HAJxmoYnd6rWoDgKHl739y2hs+F6NJkfWrxQ+2','W6T9qJ0R0c6AVSZcD+jNCBCAbkgRQ1ytCfIRoy8yv/bnESYFh605gGm+bdKTgxxPFYC9UkMKl6T+1FLXgsVl/o/RO5ZYgzhn','R3QAwGJoJxe37MgXKXPhmpXUyT3wpmGT9bmauNtt7aEnTVIvnr6Utyg59nG6dtfqguTGXQdI+BG/i53Rb0ecGis0FeADJITX','FJtCgFsgzH+No+UTgsfI8ddFeCNvl2RHTFGKejTPwQnjD6nGcBjpCdVVWqKL1EDsrINUe2ZUAf0f9LDfYs7H1wJ+Fsk7h9Z2','/iEVkDKl/8gqZiBcngrrITKdTeaxXtqdvsWnQXdn+qzkklANnO2jm59vrfMF5H7LF+jvqTi8bpK4hFaezFlmOa7UY5yoGcad','CjGP1vTaApzJaLWm+bskNxd+tiZXnQb4EIEFmJLS96PxkSuRaouK1eL/AdkZAXf3deMjSTlVp+aKTDVqKOGudk7Aq4pMsskC','dA1Sk3CwrsIcwKvSk7GgYOCTjM8aTymtPfjRdaIkOuN4+k3Y9AR3JDY0mPUIYidTx9zNqM/I/spN+NEFRgt+TnafRqDc+uAS','HSf0vlpJTVrcpKZzoz+7LquYsvxi0uhDmSgjWnlHo7AwvcpEDA+hu47nTHM4epyxunxQyMY+LST55xhair4xYuU2uYjUtbGe','khNQ8kuuwKJ3vAk1K9CNztA4J22BkvaUEfXc82K9flYfDggftdmGiUrMdf5iJo80NXKtswcUqPNuDhfJqwr0D9zLiWXAmA7y','YupbZd6OT/xhH06NaC9SvgRBaNSqr/nHgl8gE1kcQFuPZfjGKw8sQDAJgRTtDS0ZNa/k4lnzjrFBBI82nCfsPL4cQD2obJlM','KIaT/asZyRWpDOF1VTp9DB/mU4nOt8nflVMExB6bC3c71voTwRqzjHeYfZQSGk98NiguIDQIbT0fngBWdnIa35im1VvVFAlk','bfeiMd7z1h3Yq088PYt0athpQ4hbH3GXreMVTUXh1TSVsG7u4DQYFr5f5YJksGfe6awC/aAqzpRuPwzOr8ZLUBaH1fbMh8ST','x825UyygqayZ1eHE9cDDtT70gtPlE3AgMregjDs/ArlktgSs4SCQB1ZS//lMcKLO9Pj/voDB5zOuMx18Z6Mnsr8iLTfgd8Oc','70bQDFBREF+qYGWwdxWRsFrcQ/930VT3n34V6lhM5jPNh3hhqj3aQrBIlRSiGsuWv+/gP0MPyOxujZ8AZAa90fJtDAbVcYYu','gr3mqgCi90GOHtfmW9V2aWUO0Pzhv/jKbobRL3ZJKt/Q+mrRF48A42FYW8R3GkF/xFMuNJzsxPJmHCCba+Tw30/4e9z/prDD','LlwVPXfNOT2HqWXcmuJpxOqq3tTakT93KoQtrrwNktcs3hyha47JdPnkPwX0in90r2ckSFkp+tIc+mCFnU+/UIpyzp8/fFSe','nOcxGtKf8c2wb9URuyJi/EftZV5k04S4vqRDZ9tLXCUNI/uzUs5/PYTUABHNQlhttueJ4UTcm/2v/b01wMgflCc7/67bj7vA','0x6JOYGWOwGOWr9VfngfZAqPlQ8K5GqqrkLLlQAzpCfugM24gZab9ezm6lTwQRqTtgOB21jP47Ad6oGWqhNrNrjJ4meZ0Qa6','tSjqWRSe+bOwAnsUBTzLJiFynchlLPkFdQ3R90XzbjT/du7IqZchLVSWvzXTPh/ylmZk301RJX/dvfUPPgqttEDlYD15OP0m','J9MGT/pIomay0iiI0q+VtaKULM0cPJbV8PCMRCMZKrqoqCI7QHAVLCOjqVYmcFQ9Ac1WDuvMDwROz1oC3y95BvYLeXNAUCY6','BEnBbQ5Ig4oqwIlnSPhjLZ8koza4HM0FpGhyUcImNiuIEETPwQd7J2RePFIDqp7oUo9VsdRkf+yQr5MC6ZwgU6zXv/M7ONmB','jg8mMBwIwCrwFCBMYqlA23NyJgWNF9OzjR5KJvQ958GAxN0rwWhrSm82Jf9jfSf6tbhQnb//GoIwLlXfCwQmv0fbPO74AAqS','HTcwc5G5YYETeMdfwZGAXFx+gpGo3kivBfir5IQyHQku6XJZUX5B0Z0vys73Y2Sc4ZmAzzL1rZgYWedPEz24WqpgpoSuF1P3','990If98Kedyf+U6vt+cTRLh37zg5DPJrHmgz4aH4v25iybVJWxUwtM2PVtM6vlcc2vPqerkG5f/jzUShP7ZjKo+Zg7G2OH+Z','skRp97RpqIGhZEiFsZkOOV9DZOHMvPbtIE3/btaJqL3s548BMQhLg4EQsMPwhUKYp6PzkTdGyRNnlZFly4+xYLqo7zVsO+lr','h6KJonxkaGAtrWNow7DRvZSM21D+WD87Cvx0eK7sGn+BlnFSyWk/OXPl/KGdMhxBbSg3NuX4qn76W93BQ92XdRtCLl44UKHs','75uMPstT1qkRD82kzndWVUT3d+15EWz+Lxo3aitOoj25o2tJQTjlOPrwMncrSMkdCpd2JVeXk+OFOWxeZTy2kCVmozBWyigQ','Qx/KduAJTNzErTlxn5uZ0h4QCb5RpU3mScUvfx4oMhs9g+1IWofpoDPisbXT60VOgYDQxXdKs9stnzo2taYXxVY2rulduMtE','pTNj5G5R/r8ztIj0ZubWPBKQLguLYNrXKztzzcNO4FOXLL4nkMDfh4OEXHBtI0rk1VkBzHNXf/H+46QUUp0mCmNG34Xob7z3','0McCzftYstBtQRfNZg1F1uBHz1O9Pkta2ZV67Z4wWMf4Oj6v/HgSJGqghdWRoumpZ0qyabEqxWN5/Ab6KtRrwo57MfwlWsZy','Iw674Gp6aa1lriYfgEGQjeueTHke8CDKu5P/YlSSnw7UYYXNWq2wLo5uE9RUWY0MvLAh7W9WYSNpdYfCcZFYmc5qXZenJ4f8','kOhvkftYtT7Ld2zCrriF9iB4Jlm6D5lHWTcmmKj+9Yim0PAWh5EoyXB56hO49c+q+tDym8xEjhF/8tYxl66E/Us1uBR4KCRC','6Tp6UqwRYVfeUkBudL9YlqQG0qKyKnG9lW7vTn5doQKlznYKTVXGngAy2jVMSLCdf5zQyW/Oz9qAh/6+QUgUzktCM1G1u3HI','hADpyQd5wVkLlD/s2V/RLaGSSYVnT8+oJChvvVeAkt1n2wuTb7pG5Tqe6ZdxaSFTNgYAv1z8sDQaa2H24kitTZB0NukJjyjM','xK3XuJK0Y9aYzxDKn7wg9TMNmjUoKL5QeCJ8JDye27OjxqgPVqw7cYRCJ4/EsFSCyIvgjN0VGpPfG0NpSO9QiLaSZANrHxHI','pYrn07sgsNwAa8O9BF5nGMv+s0I1kkmfxotxX3gdKpk1uoDfj4KgI9OjhZ+Hg9OFr5hXhG3k5dF/eBxIL+TQc3FkYFtDRsXp','i2SY4xuK/dXIEuNUkMbYDW5zb8N9v3FEB+DgwayWbZQOKI6BRoHtH0SKdSFfTN0AyFU5CKKqb/dKu1ejk9XkQuWWtUYyulk0','KMmq5+m+VUmcOTBaD7GN4azGp5rvx8ZCHMEtpqF0wUT3juVml8VphrslmPsc4WHCRalIpSMzJZx8KHd7lAsV9IGxwxY2jeaV','cPlmtNS6IGJfHUv00SXWD0H3EqT/yZw1idgd7Os6q3K8SbKSPyO67745XYFkQn5qos5NkNQ5vI37vKFQ2DdfwQndLoqnqosP','SwWaYY9lk+NiDvDSwQm1f9u6NtnNb7TkbgO6XrxuJlJCFcckIOdVA2fFwsoZFdPfp5droGCvpIgk2Mc3B39kmPyvSfZQhuvW','BwDvr4OxInmkHZT0Kbq4Hi/6HbQdCy8rVrgOxL522UPR7C28QXM/5i7M7b9qeuBkRnll0b9etqZFqK6cE8TrDC2DNu0ssueU','5QhPa4f6YYPPN6WUUkXWDGxsn+yxz6EoeOkv6MU2t0n12DJG+5ENs7P/dbsxO5W6aIoIP8tkYaf3PmbHwCXOou+IcJoj5k8K','4s+Ig5NLFA7R/aYGHWXg13x32SjITY03+DYXMyjS/w1YrPzFPKOpFSo/7LK5uT1C3U6SInrkDZ5dJqzfrjxEOXS0natu+0HY','nhmH1qiQgMs8GVcVZhE48rDABHp6NVQAxql1TMJ0ubP2F5M+VM1j4rcdxPw7nqrXnmQDGiSuXx7rW03PhV5A7royLKUIxqJM','9nb45se8RSLagvDYDg+5V+q1RFbKxj4b6RWi+vTYUapqtUkSttcMkaawIxmKgllkODmkZrZ7Cea5OMi1DOvp6UY42f4yiwTg','Tsr7rZAPK8oYxkrzFZRbAMklW5DbVrXHNvifYlVr02icTn0BBe7u+jKLLUcM2RDdjdiuzDNdGm15wy2A37U5aapdfGXIGzwg','LXY7vBDsiKtXPOF07NqagqMgiuwryTjXb7QO5rV1ob02xJc2cHdi+3p/j4g8mdhGJ1J+CzPaW7Nz3/9vvKYnV55Gjk4uwpPn','buDFvPmW047eGzkg1KqFxe+D7sqspVpn+8VpJTPGcUYy+s3/2PqfB74nNMDm/uQguawJjy9z5x1dfWCipBQsRj1YGnqUv/U3','rgoqnOqohxS+7CLX0cN9HWP0HRxhrEjLXVVTB7CFIqzrcHNhicgTEa4LVsnh6LR4Y4fdreDFkUmZgkRPYZLh8f3QRUZIPYUt','BO00B5gdXX7C4xTQNVV+fqm4UBFpx9bZHZOfJChnQDV1t4OqpvMgs8Lao2DDHR3RTA/rq+/W0xRoXe1IsQrOT50UUf/DC0J3','VsSEqJqA9NrMQ8zUOML5rUe+YN1TBHXlOFosUkQL/mszGT+KvmoAQmSX9p1fgiOzzemIiWcfYnW7z907zmrB+Yqaj5yAeGkV','AnB/TKmBnvnILZk8QySG20+0EDPT8O/GqEk9mgF2NT2TkBjhGJcBgECVIISf/h4qORhnW6hoP4DBBkLQPlM18H6ToJa+g/o0','ahv7lgm1fM4cV8ZZI7IyQs8BboI7PKR4kQFCeMKuI1Y9oyLxDqCUKAgDUImi6DQeTTFpDtjVbOXMXMlw1XxruT+IlJmCXZfg','/75nzOX851j2sXWNa9lCLSKRwVYTS9LVcWqSZxf5Qkl/92kwYNmVBAaCo5VAkjEYpYX2h4wdwWy5uRbUvspOMvU3xNJXbonw','8yD52mmJTagvUrJDAMzp05t1KCFM/l/+1FqmQ2kJCGsGx9hyXhrHgJJ8BLzquhifs0Dhqsr3Qz4EkAv3HLVz1oJDtYoEBth0','kUW1gYq7QoNZnEzwnh4dyGvF0hPGk44GVA18Mqv3lJmrJBR+BnDnUSOHKOdHL+8pJ7CtL+QmrjfLAxoWAxdQ4GS+iUxyLpTX','wS8Hyp4dl2B5Cw5R3TFSTKu6TAtbqTqe5bwzg/9XIyxe8N1pvL4INnvXdJd+p361zGueXVgUq8aO7DlNmXEr1ck8ZJJDvgWC','oLbULPzroAKENW1oUUq0H4+aq9/5fgV3B/tPVWRuKl8pTzFuawKjc6964rVPK6YxbXGgjPEovft2yjVb+HbusltlAjEk+rg4','dBuQR4U629V09IegPHQDXigimZvIz6oViLcbMszNSq2XtJYpM7CZ2xqgzl66dytvj+YzQ9+Fswkv+OIHxipcgCmO3GivQNIT','7lIGJzhTAWRTQ4J88kqlS0WoDKsQLVUxMPb2YecJLjJMJ8SHEVw/91MdYe7UGcaVwvLNAxmxxg47+htyJNlkpTa/nyXuHciS','Gx/mlUlujmijBF2f22HyGKPoxt+nXqQlpQij9n3tixwWcXnoGR/nJiRdIoaW3VsdPNt9zWt6E2SY2iiszWYbeJkEsyrW7RT/','JSujreO1YiWkTBbiHcvJXzMT6G0cHWDjO4ZL6Jp7BZq6/6PblodhMJxIi0mNqMIpN/C+ZHM2+vD6fDpBcaPzb9uCR3qwpvv7','r6sfjQemge5dXiBIgGGRRQBQTu5URac/uJYfRbfM/Y9xgG3RZ5BDLZMamI3R6+xm4h+30gu0oxKP5nxUjAhkbvQGt4QSZol1','xudZCguRaEuzYSiyvyJnKWi/C2Hxb5AkZXCG5Tz2YqjvFI9l0UTd8fR4Dj8HBmeL/jh6K6+OCCr2J91i71KGt8LE/28GKvEZ','QXUUIHloGW6aN2TWsLn6FRnNE2druOu1yedQoKgSbdKQPp2eGIf9Bt8SDUUHGDOxVJSUX73Ea0HFSNX+L8wky8jY8h75IXEO','HljTA891+l82NcF2Pvcd8bsW/5M6fEAHez2f3Z9D3mHKC3ATkFf528geaM1P3Jp6TN1vb0cCk3STZi4sMV4SSr35rGe8x/8D','UXz/OqIUvUmfFwilYr9QfN6d+q5fYcTEhiSBqiAePT+8tWPxSZvdLnUBqwgeoD/a4xdc8mFhVhs4Uk6C4q7yeXFi1g2+btU1','2Cp0rfn0ahvKFdz0+WMEVNKu2Bj0fAfwKnQ2Ux19j+n+3tvdCOZ5dVn3WehN77a31GfL7Ju8j+Mq1Z2KDDzpdK6dnU97pJtq','kEfX1GMHhRV1ff8apl+YG2m43Xgb+yx8I/qaw5PfkPes14/JZ3rdFdekbb4Kjh5Dlg0qh6W56dXtqSr8rb1eD6+LMrbnBfUS','4YPvTcVYo4iu4eMxBnZXKa5bTPMKV17qCsYgt1U0v28CNGuJ17/+E6CcRhkwC6ICuxYbKcwLqCJ4cgOnIZSWKLdXrtFUpBdK','G6Re+cVl/9SHbf61TeLAYgevWzOTd+Z5nUMTloFNEwKQ94jTahqV/s9xYSMfilwzemRlPGxHb9NqviL5rBdvspYcUBXrOMN9','tXLy/1yQq+nHhMnD5fpO8HR3/D70M8zjc6m3Dcs+CrgUbXNIPze+YnKrj/yB8f/e2rVg96isnClvR0twLvE0qEoZ3FNvTCyc','sU76uAGRvB/TMSPV/bYAYrVayN+IdqNBW0sJWCohrgogMCNLYTKJ8OUZTCjmeX7sFAOQrQyDc8c9Nz55rREMkBP10y/jBMun','tr1fvC5hMK1ygylIKcU3kf0HM9NACdIUShR6PVVusY6cWDi2BlR7LdKgMZT/ADgz46L9NmRKWm67TnYgmcd+/MW/9jiMkaXn','49k/unUFmiEtxXfROko5rynpin5DEsoivAgVvRROzKEHJHz1DspSxElwGSElhj3JGUiXx254S4xd1UQZO6CMZL+BGMClqOVk','QfeWkx7o4AECgjWkLQjWLraHCfFnDMvUD/eIsTGaU0KgM4oFptl0HKptHi63MuRecn1pIZfbpzsdhcXpP9CzmDefGnJnBcH/','cAsaNwyyk25kzCw7z4iYdqxHL8457zYtK1eNtBVOcSR+109PBfJmNciv+sd5f4POCaQa0hyuP6+PP6gHRzxkCZzZAOQgFtYh','v9UgiKQohdcSuzR5iBJpDfhNbFedvYx7rtlZrSYEZkox7zJSurc4SAGrXHoD2g8drUUeC+Mt6OYIrnnsNnQwVkdM3Svlf8wS','gJcUYgid3mOUrfCGkCVjk5EWhfX1ifA8ATIAa5gS3oWmmh4FBRMarhn6UA/1uMh4oWwaRi+6YIoRNbpah80G5hMq5lMSFBb2','3wDGTRwfkwJzO7BZCbeeVYOINFxxd9XaOfRYWHZ5Sp91m0AjO053mrSwMdRSDy4OT3v9zuBdWzQ2opNcn1d6c9gW4rpPboXd','VTXmKPMrrNmM9fBm2ViLcuz8+cWyoquieOqnPv8cx1rnoOWyIvpLzz48MSYU1JnvjljbM6fl4OCMIUnv7MLJW1d4wiCYn0z8','peZEnFMiAOApeMeGRZabhYQdNbuq1aJ3VVX0eaYBEKdyJc8sP+74QpHOGhWe7HArQvzwVu7YGxzFTt2b0Lm5r2Iaa9Ag/aeY','z9CD17SWIIqf4RIK7Md3vSDLQl9gL2Yjsm1vjSYq+fsK1zO2BJBMMIsXif/yh4jYU2bsKngkrcjt8WZEVIiLzuBEG6TZyNtV','nxcasLDcUAH6AdVVYiA5OoGlnqRkLzcv20qyUN8IbI9fWK1BtbLFHq9mh7u3P09RDWRDoeejFCEEXpiYNtVJyO/LOvuxKpM7','1D8pJHPz8nsWWva0vEyuMwFYR+1bNHglqVmw5yKO8vZtQqxgMLEAj1URSurcODHTzBwb13J7nZSoDVXenmQR/gGGYVcIZQqm','aCiai6+X92twvdFtqGdg43DIdkDW7WLiXlqQT7AGPW++evMiIZs7Jqe8TTW8TGKpiw1X229qAUU43lgXERnw4s19J40RucmI','dYbcLT01jaWyImNZrcOHdSx15zl5C4Dx0/wCUSGrfnYO0X4B259SWUTI4WVJrKf8IORNW1SLBKhpqrOaV6Fw5wJu6cs/+LEy','Op6lnFV4yWoUufVopYRqfXCQgyqmgkbJ1t6/OvLUav120MxI1kiTktrXMvHUbNQJ43o/cLt1iAxtY5Dw8ig9LY8EP4pEb3T2','Qdvfw1p+QdibJk5gZfj/Zupu4pRLPUVGTkrhTLd/A31vXoL7Ratnz6yIiYGnoGAbZZ0VxvFUeT+dl9Kpk8CHjR9QLK1lzUnR','dI31jHoakMG1LcRGiobh/i/nL1ArxjhLPwqV5KNBoIENXtOxLx5X3VO6s63R5uoFRop/lDAGqmYkX20+4ykbeBuJFhBZigfG','2m6lxdEeO4tOVtchUUMMlWPL8ss5ZkmWBqEtU20z34JCKjHai0D6MyjTcxS/SmXIBN8EaHaHSZHl71g9DQXP0FVZ13pC3JaJ','Eof0qhMJU2BghOtKziyTuJLONBDwg0oduVqmXimxqnp2LnSJwbtXasSfIOgmoyMyn+j2NuSGjsNJqQTx8alnaohhFDe053vD','gKNUEbi/tCfWF1xdu0+VUrSdP+/VHygNi+bhBbjIONBc0X3xs1p72bD1hK3N5wifZ2tY0HtOJRjBlmN4WQG/Gi5X9qq7AkVO','wfDo5BNzivXKB6eXa4veRH7sqVQY/+28OxkxOwPAT+DpMxNGwFssb1mx3v5l43F9WQON2McVsjnZZsj+yG1HAYNL0DdhRjTy','IKUsuZThilmrgrRTTPsaalAyiimIIfj3KNJLu4DFWyTkY0gR5WmTVgzGYihKTKJFVABKKueRI781ruN18i5l+tghHk82Ucny','3V2W7B39ae31NhZSwSHxGDi8eSplEjRrW9mNnuaWyQn4hMSiyVToz/Y5S2/3WEFb5w9Cj0yJrFJKtCX6+9P6T3ER4QZAVOON','goVOxgPX4MML78Fw2Y0ZelZqNMeW8Jz6FoBz9LNWSXgd2hdv8t+al9yTsCGTGJxgIKgem4oqHy8pyaK0aMQqZyA1uEKpPo6P','DxOyuw5XPraEuhr94C9SkBXOuuRUCQwlJpunZllG1DQPL66rrlY7Blpgb8dK2GxCV2g8IfmJKvWSYHJV9eJc5PKMIJSd8z7k','Yd3U2z1E8WL/SvUZPLJhy5Le5ViOT6yQHTW1bf9d5eXLjZaA7UhWkUwOIpzSYMiHrd/koWb0XKthFSiryauwQ6icdBst3Ikm','pIrNVDIjYd6MPgLcUnNeFY8N1k90ZhHPwblSfF0A9SQCgB+pQY9XhP/BZNvLzvRDhIBOdDWM/55u4q/oHBnhZCXPwxHT40vq','If+0KhWxw3eVw0xm0WjH26iQbeKWwVOcX0G0SITF2xjUZWVp8mqMvlealkVZ7BhvGMznDPkwdg8iEjm8lfZJG0i8YzZFzpr/','F8nymi76krWz/LSQv9d68okU5W/vG5BIfnENvZTTCiGL7/q/x8QUgn9s90ARyR3t8IAaXshNV7nzY3VTk0pccKUH+1wHSjxf','wpjsfEWt9+9GnggcIUtLSwwoJ9Ds4ppLeBaLRNPwpT/Yjf706QC3OU+ijyqRZgMGgYCLQ6yuDJ5CtBPCuGyu7mojbiaQ549G','8j3HEtpUWjptjQiWJQhvZ8BrC9aRDfPOQAJCdysJ76gAdAoQ7CCLWfxXDp0KUgcyGiiCY4lfKZGhdh2JMRp+KWocOy7vkEtB','FU//XXTHpI8KThX/1W8HjyOeZc/6v45TiF6Yl50J0NsqP3hNE4m1e1TlFQ8GBVoctbu946AYwO9ZqQnAkCO88vg6I7dyJxfQ','FsjBqLz075ECPtbcjVTaR1Ajkx3FYgMexs3YiHPVF2Zu4hBMxAVwBnsm6RaRjbBeTK4SY2Mw87g1rWn/+TYrLHugZnhM84eS','siFoitphnx6im1+FKRc8lI80n0EJPbOOxAjIIfYFtX5ZbfoVq2CBdlr8o1IZQcn5VuJ6IwSMl2XiKMQ0J5VtAg2QfMC4U3MS','YXaJOGW3D0ROlYqDGw1TwydkIy4Ququ2gCje5P/lyGz846fx6wRsx+12yvIWFTIkiu21GYCJad8aNo1lGenM6l8qXMIkNQg4','zLPySigY4BnO60Ta9Sz9CMKvMF2t9KATq5ymomIpf5fBhRE9ZMF47F5S/igOpiJPncipHp9BCsIuW+tHLmwCEFozexPgSb3s','cWcJlgG/TjGVXPdj9htn7H5AYK5rG7+jeyqm6F4SaLgLDz9GOqzZR/p2kt/yjvgCwqk8A2Jk+4ZxrCOXzi1Hwng2xaHrvDFF','k3Q+S1QGq6Xse5IScVMd5+NRT5UD3A+RarwyLU9YnyaJORHh+4hAkyEwDsiRTgDVYgnm3fwSe9UgwIGH6TmQMf8QKyShX4Af','/XEtMb/ZCg266k6HjojjZMQEvj/Ehf9bUzfryiQdWaGLfjHZH63CSx2qP9B6CZ1DCT6fxx6uIYoeJnXuRs5P57lw5YI3du+x','YpyKG5FsSk4KK8YRhIO97mkLoxj+9sHdhae2UsTDT6nw2MgTDKvTkivjZ7bXsJzY8FCSaz67SAxTv6oGFguLhuFvcS8gpYSh','sNRduHJeZywg6wzYOFEg6TFKTMxDkt/2/PLi3hVZs/jj5dqrLNxkjFGk05OH/Qr2eC7Fq57z2ZRH0TSq2oBtpXUBP0utJuq+','/id5qpgX6Cr+c73XGRiyIbNM+NVOgm1q3Z6VI1tlucL6NO8h6cyBYcgnkeZVeT8FrgTaDKaQu1QcH/cuTIA1tfiLIgvKebK6','vFx/eqho3FMx/88NLqdkifp932UWgZ1ixcJAGTwg+twPyTLbbSj8lj3kUO53PPe4nwJl7ZTd8xg2Aeq/wmCThEj31unHXMUM','wk0bjf/zpd0sY7on7A7Ns+nzKwXP5G61ME/Ts3gR3wr/EJUsZF3m2hKzbHkcFxhXALpXZamGxxJmZU+DRS0CSEohtns0YAHf','v/FGDNr01wArum5OWtxHqr9a7s2bWY5tnxRZh48n4DQ9XYc4PoS2LqkEd0Jw8Tu/zDmdzCZzNbPN0xEWMJGVJqk8RimUcmxF','WalyePqMIkOyPOvGS1xWuHVGbQj3GwyjyPUNdAqMlJgNhJS7bW6Hajgus4foMCFYtT39QdSPbhX66EM7C9tfLr908VRZLCKo','RbamOyoV5zaPH3GlLeU29V+4+Y+Gn3HZh9EZBNQ+GEMGxzbtxU/6UHxqvvzK1xQeg9oisN0UtX85z0WlPQHjlfVi9SRw1EBz','eRq+Vu851EmPPJuKd4IaaLCjGFuucySu3ByQG2n+bQRapPePhJBehJ2yITwhKPmBGN84a5MXQYq6/gus4wuXerLIfEePqm6l','2xxSqMnCncpZaQS1XZ43gfj75307SMuQw6i0E0F1ckkb0ZOftZPcjHHRGmPH/ark12qLK/GN1i5cdldX4NL7WjQmWEFa8CBT','QEVK1z2usg0LbJ9EIaKke1Mu1DKVR1Rqf/K2Z1lN1jw+/Gh8xEAccMltShC3HRilq09BqdnHzDYUR652xjN/UXjS7a+DUPFX','tx9jGImLDl00um8qQxkD5Osjjap6lO4ujnIzve1yD/oVxYEEPin/Su6WfRSdqYB8uUajgjSasoxDmW1QE9ODaNwblqSCcd7L','8PBLfi3+A4gQq9lwKBZblGuTcMT8kLc+Tq5lNS5MgSFcmCcc6TpUqMiDcu+PRXPD1lgSNNEFC06cGlRa3zI8FULoPr+GqdEf','OuWC32S4X1PEIKyBa8hcvkDMKg1xVOE6ztlTh8eB43/Ky19YOEyi/QhygNLMnFS4VzSZRZYa05vTMXoz5Wo6C/SeoDER+gUe','ZJAqxr3n8V9IEBNmtDbus7ue6yUDiiPuLCxXX0tW0G3Lrp8JtpEU0DlznoJDcqDbDxvq3YgiZtTz360z4Ep3dpwGhV46geVV','LPaCzq+Os/vCF+Am5dFxYf6dWBSq0XlabFlma2IBnEKOJpSE2hPKgDcYfJ3lKOiH64OGUES5vFY3J8BVmUa0ipmId5DBHNAn','B6KWDpMA6E6eJ/hjfF5+n1cKlgkEWBxCoy+UuMhRrwYJGWBJIpwzT0wcafEguQ7USUsOFepuChwwbyArvA5987GN7QLI8BGj','q2sXowGNidQ0mZqls98DrU5dR0LGzZP0Un48gZHhg+0Y7ZxAVHG9djGIfKOUI2D+NhhzeUIfdQ7a5BEDHobJWrpfrmjDI6TB','j5hAQNW7iXGSy3rKDA/yGQ1tfl09j87Mff13qEJWEuzUtm+zbpgDllyAqAE9tA95yssee535JQseS+USbHfDZG2PsN7wtJic','FNVKq38brTSoHmcXbMSWKJAJqvZwzr6CmByzJk2+uKvC/55K56pFk6OSsMY7foDrCtcGfFyoomz0OfoCp2y6r6/0ZHuJrKwR','BSOfD+A/uJWlJlhQ0fdJ/5LA1+Sde2g7UguxiNq4jGDDdBG3YmGb9zpUHxcWypU8kt9ePcomQIL9xOGke0d9GZFercD83VUB','hucbb3VYc+4Oj17mWDFp2weMjX3b4tzcGldOQhbG7yg3EwbNblmkbnJdFbzVY6mFOiB8IUK/FMWt3L74fwsKfQL419AGq6ST','xyc9ChNB3kKYKjp1ZC11zCZ6m5r0mUS9Pronl4SmQsF/rArL9NAxzJmKCmOR8qTfV5RnsoAOnrHgvuoifzXaKGpZk3iFBKJM','3egXFOVD1/8w9x3AlrLGTFzZMZamXuqCWuWUhQpH9acwXQopjsdj/udZniOQhQ0K9U/IoXn1gn08WWEi1XuKGE3gFWRv1uQt','WSOIDbAkO1P8z8Lbrro2MSrPIsMTQHBwyIH1yE9KzzWvFUKpvjmAqH46NbqXFraV/w4xyihymf5koqyji4BJEOf6R2ffakk8','8IDZeP4CC/cpCzSRa5+1Ml9Ix2/BiW+gq8dwWdBTbYiP0gafTLo9ZtUAScNFP+EzxJc/ygDshJYg3fNh6EYOpP6kvi1dsVxw','opZWW20N7eSwHIJ0ET8V5WqvBupcbu+blKhns86jcmHoXa++sCZ32v0/0gEhIbom0P4li3x0ZUSvlzR6NdKrYt3M06bdLCjJ','oJ6qM2ftyGNLcmKij5IrYq5Sl3Pj4ehxoYdDTLtWZTP5WBx4gh7FtexQrIrC1eY9r+w/iCIBWdDRoeDiF7Ztj8/mTk88Nli/','2iwE4ap6fLD3YZGaZDpHqz/spfgoyGHuojxaMER6iwTsAfb2OW91N3h6l7og270R+j1B9btmST2x5FZJ63C3XLtkSCrSqW1U','FA1B0ykTtnfLz1nICFpI1Mmfp655YmzZWFt8xPzr/1RVOIKapgdket8gtvMn+bxQvw8cNiAv0ed+/nC7tbittoWWVBViBm8r','CUYVN19AozKn008y5yDvD/LLDd8xI9JtQ6M/eBOgRidazV9amCyC9aHDawL0u+Hgh6faVbno3RkICuj7IrVLUlJJb+Lk4QYM','88uURq91Seflgb/YoKnNpFzK54oJPq6CtjABwYqSDahf4Yb7iAQiLSVV+rS6vxUZEf3q8A8QIqxyrEI+HISQ0rcQIMlSKFvb','094zsyLvD/33h9iiboi9oS9xs1l8PfHp8F9uhnNJgiYdlJYtXbhwRRL4tcNJbpS6IKlzbaAWDsVA1NGWgtXTXNPKa5jQ+HUt','2h3qJdUHOSQc8F0LVwnLDMHoYChINIW2BBWXG2XG1EAEbT77Yc1JCdYaVv4DBFB/4Xo6SMDcLn4Yr5VxjxhtifMpi9b1/vEq','7AyJP9Vcnvylem9pHqlcyLj/gjwbS8doJAlv2mHyzNF8zvk='];
try{
const _r=Uint8Array.from(_k,_n=>_n^90);
const _i=Uint8Array.from(_v,_n=>_n^55);
const _c=Uint8Array.from(atob(_p.join('')),_n=>_n.charCodeAt(0));
const _x=await crypto.subtle.importKey('raw',_r,{name:'AES-GCM'},false,['decrypt']);
const _b=await crypto.subtle.decrypt({name:'AES-GCM',iv:_i,tagLength:128},_x,_c);
const _u=URL.createObjectURL(new Blob([_b],{type:'image/jpeg'}));
_a.src=_u;_a.hidden=false;
}catch(_e){_a.hidden=true}
})();
