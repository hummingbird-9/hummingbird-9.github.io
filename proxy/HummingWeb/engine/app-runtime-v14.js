(() => {
'use strict';
const $ = id => document.getElementById(id);
const appRoot=document.getElementById('hummingProxyApp');
const directIntegrated=Boolean(appRoot);
const defaults = {engine:'google',transport:'libcurl',relayMode:'workers',relayFallback:true,adblock:true,tor:false,bookmarksVisible:true,scramjetVersion:'2-stable',autoFallback:true,newTabBackground:'',newTabUseSiteColors:true,newTabStyle:'gradient',newTabPreset:'',newTabColorA:'#26384d',newTabColorB:'#0b121d',newTabAccent:'#8ab4f8',newTabDim:16,tabLayout:'top',pathSearch:false,proxyOnly:false,historyEnabled:false,lightweight:false};
const read = (key, fallback) => {try {return JSON.parse(localStorage.getItem(key)) ?? fallback;} catch {return fallback;}};
const settings = {...defaults,...read('hummingproxy-settings',{})};
// Remove legacy appearance overrides: the parent website now owns the shared theme.
for(const key of ['chromeMode','theme','colorA','colorB','accent','pageBackground','wallpaperDim','rounding','font','buttonColor','buttonTextColor','buttonSize','buttonStyle','buttonHover','customTabTitle','customFavicon','motion'])delete settings[key];
if(!['top','left','right','bottom'].includes(settings.tabLayout))settings.tabLayout='top';
if (!['google','duckduckgo','brave','yandex'].includes(settings.engine)) settings.engine='google';
if (!['1','2','2-stable','static'].includes(settings.scramjetVersion)) settings.scramjetVersion='2';
if (settings.scramjetVersion==='static') settings.scramjetVersion='2-stable';
if (!['libcurl','epoxy'].includes(settings.transport)) settings.transport='libcurl';
if (!['auto','workers','anura','mercury'].includes(settings.relayMode)) settings.relayMode='workers';
if (typeof settings.relayFallback !== 'boolean') settings.relayFallback=true;
if (typeof settings.lightweight !== 'boolean') settings.lightweight=false;
if (typeof settings.newTabUseSiteColors !== 'boolean') settings.newTabUseSiteColors=true;
if (!['gradient','solid','image'].includes(settings.newTabStyle)) settings.newTabStyle='gradient';
if (!['midnight','ocean','forest','sunset','slate','violet'].includes(settings.newTabPreset)) settings.newTabPreset='';
const validHex = value => typeof value==='string' && /^#[0-9a-f]{6}$/i.test(value);
if (!validHex(settings.newTabColorA)) settings.newTabColorA='#26384d';
if (!validHex(settings.newTabColorB)) settings.newTabColorB='#0b121d';
if (!validHex(settings.newTabAccent)) settings.newTabAccent='#8ab4f8';
settings.newTabDim=Math.max(0,Math.min(90,Number.isFinite(Number(settings.newTabDim))?Number(settings.newTabDim):16));
const persist = () => {try {localStorage.setItem('hummingproxy-settings',JSON.stringify(settings));} catch {}};
const transparentNewTabMigrationKey='hummingproxy-transparent-newtab-v1';
if(!read(transparentNewTabMigrationKey,false)){
  if(settings.newTabDim===62)settings.newTabDim=16;
  try{localStorage.setItem(transparentNewTabMigrationKey,'true');}catch{}
  persist();
}
const adblockDefaultMigrationKey='hummingproxy-adblock-default-v1';
if(!read(adblockDefaultMigrationKey,false)){
  settings.adblock=true;
  try{localStorage.setItem(adblockDefaultMigrationKey,'true');}catch{}
  persist();
}
const APP_BASE = (() => {
  const raw=document.querySelector('meta[name="app-base"]')?.content?.trim();
  if(!raw)return '';
  try {const path=new URL(raw,location.href).pathname;return path==='/'?'':path.replace(/\/+$/,'');}
  catch{return '';}
})();
const appPath = path => APP_BASE + (String(path).startsWith('/')?String(path):'/'+String(path));
const runtimeAsset = path => {
  const requested = new URL(path, location.origin);
  const assetPath = requested.pathname;
  const aliases = {
    '/proxy/HummingEngine/v2-scram/scramjet.js':'/proxy/scramjet-runtime/v2/scramjet.js',
    '/proxy/HummingEngine/v2-controller/controller.api.js':'/proxy/scramjet-runtime/v2/controller/controller.api.js',
    '/proxy/HummingEngine/v2-controller/controller.inject.js':'/proxy/scramjet-runtime/v2/controller/controller.inject.js',
    '/proxy/HummingEngine/v2-controller/controller.sw.js':'/proxy/scramjet-runtime/v2/controller/controller.sw.js',
    '/proxy/HummingEngine/v2-utils/scramjet-utils.js':'/proxy/scramjet-runtime/v2/utils/scramjet-utils.js',
    '/proxy/HummingEngine/v2-libcurl/index.mjs':'/proxy/scramjet-runtime/v2/libcurl/index.mjs',
    '/proxy/HummingEngine/v2-epoxy/index.mjs':'/proxy/scramjet-runtime/v2/epoxy/index.mjs',
    '/proxy/HummingEngine/v2-stable-scram/scramjet.js':'/proxy/scramjet-runtime/v2-stable/scramjet.js',
    '/proxy/HummingEngine/v2-stable-scram/scramjet.wasm':'/proxy/scramjet-runtime/v2-stable/scramjet.wasm',
    '/proxy/HummingEngine/v2-stable-controller/controller.api.js':'/proxy/scramjet-runtime/v2-stable/controller/controller.api.js',
    '/proxy/HummingEngine/v2-stable-controller/controller.inject.js':'/proxy/scramjet-runtime/v2-stable/controller/controller.inject.js',
    '/proxy/HummingEngine/v2-stable-controller/controller.sw.js':'/proxy/scramjet-runtime/v2-stable/controller/controller.sw.js',
    '/proxy/HummingEngine/v2-stable-utils/scramjet-utils.js':'/proxy/scramjet-runtime/v2-stable/utils/scramjet-utils.js',
    '/proxy/HummingEngine/v2-stable-libcurl/index.mjs':'/proxy/scramjet-runtime/v2-stable/libcurl/index.mjs',
    '/proxy/HummingEngine/v2-stable-epoxy/index.mjs':'/proxy/scramjet-runtime/v2-stable/epoxy/index.mjs',
    '/proxy/HummingEngine/baremux/index.mjs':'/proxy/scramjet-runtime/v1/baremux/index.mjs',
    '/proxy/HummingEngine/baremux/worker.js':'/proxy/scramjet-runtime/v1/baremux/worker.js',
    '/proxy/HummingEngine/libcurl/index.mjs':'/proxy/scramjet-runtime/v1/libcurl/index.mjs',
    '/proxy/HummingEngine/epoxy/index.mjs':'/proxy/scramjet-runtime/v1/epoxy/index.mjs',
    '/proxy/HummingEngine/v2-scram/scramjet.wasm':'/proxy/scramjet-runtime/v2/scramjet.wasm',
    '/proxy/HummingEngine/scram/scramjet.all.js':'/proxy/scramjet-runtime/v1/scramjet.all.js',
    '/proxy/HummingEngine/scram/scramjet.sync.js':'/proxy/scramjet-runtime/v1/scramjet.sync.js',
    '/proxy/HummingEngine/scram/scramjet.wasm.wasm':'/proxy/scramjet-runtime/v1/scramjet.wasm.wasm'
  };
  const url = new URL(aliases[assetPath] || assetPath, location.origin);
  // Keep service worker registration URLs stable across releases so a deploy
  // does not replace the active worker and drop the proxy connection.
  const swScript = /(?:^|\/)(?:sw-v1-runtime|sw-v2-runtime|sw-v2-stable-runtime|sw)\.js$/.test(assetPath);
  if (!swScript) url.searchParams.set('humming-runtime', '20261220-browser-upgrade-v31');
  return url.href;
};
const launchParams = new URLSearchParams(location.search);
const launchQuery = launchParams.get('q');
const launchOpen = launchParams.get('open');
const searchPresentation = Boolean((launchQuery&&launchQuery.trim())||(launchOpen&&launchOpen.trim())||launchParams.has('popup'));
const hummingOSHostMode=launchParams.has('hummingos-host');
const isPagesHost = document.querySelector('meta[name="app-host"]')?.content === 'github-pages';
// Keep Google as the default; visitors can still choose another search provider.
// Restore installations affected by the temporary DuckDuckGo-default migration once.
const pagesGoogleDefaultMigrationKey='hummingproxy-pages-google-default-v1';
if(isPagesHost&&!read(pagesGoogleDefaultMigrationKey,false)){
  settings.engine='google';
  try{localStorage.setItem(pagesGoogleDefaultMigrationKey,'true');}catch{}
  persist();
}
// Move existing Pages installs to libcurl once; later manual transport choices remain saved.
const pagesLibcurlDefaultMigrationKey='hummingproxy-pages-libcurl-default-v1';
if(isPagesHost&&!read(pagesLibcurlDefaultMigrationKey,false)){
  settings.transport='libcurl';
  try{localStorage.setItem(pagesLibcurlDefaultMigrationKey,'true');}catch{}
  persist();
}
// Move existing Pages installs to the Cloudflare Worker pool once; later manual relay choices remain saved.
const pagesWorkerPoolDefaultMigrationKey='hummingproxy-pages-worker-pool-default-v1';
if(isPagesHost&&!read(pagesWorkerPoolDefaultMigrationKey,false)){
  settings.relayMode='workers';
  try{localStorage.setItem(pagesWorkerPoolDefaultMigrationKey,'true');}catch{}
  persist();
}
if(isPagesHost&&!read('hummingproxy-pages-scramjet2-default',false)){
  settings.scramjetVersion='2';
  try{localStorage.setItem('hummingproxy-pages-scramjet2-default','true');}catch{}
  persist();
}
if(isPagesHost&&!read('hummingproxy-pages-scramjet2-default-v2',false)){
  settings.scramjetVersion='2';
  try{localStorage.setItem('hummingproxy-pages-scramjet2-default-v2','true');}catch{}
  persist();
}
if(isPagesHost&&!read('hummingproxy-pages-scramjet21-stable-default-v1',false)){
  settings.scramjetVersion='2-stable';
  try{localStorage.setItem('hummingproxy-pages-scramjet21-stable-default-v1','true');}catch{}
  persist();
}
const proxyOnlyMode = () => settings.proxyOnly===true || searchPresentation;
const lightweightMode = () => settings.lightweight===true;
(appRoot||document.documentElement).classList.toggle('proxy-only',proxyOnlyMode());
const saveData = () => {try {localStorage.setItem('hummingproxy-bookmarks',JSON.stringify(bookmarks));if(!hummingOSHostMode)localStorage.setItem('hummingproxy-tabs',JSON.stringify(tabs.map(t=>({id:t.id,url:t.url,title:t.title,icon:t.icon,history:settings.historyEnabled?t.history.slice(-25):[],index:settings.historyEnabled?t.index:-1}))));} catch {}};
let bookmarks=read('hummingproxy-bookmarks',[]).filter(x=>x && typeof x.url==='string').slice(0,60);
let tabs=[], current=null, scramjet=null, mux=null, v2Controller=null, activeServiceWorker=null, ready=false, torEndpoint='', activeTransport='', loadTimeout=0, booting=false, pendingSearch=null;
let storedTabs=read('hummingproxy-tabs',[]);
let recentlyClosedTabs=read('hummingproxy-recently-closed-tabs-v1',[]).filter(tab=>tab&&typeof tab.url==='string').slice(-20);
let seq=0;
let hostedExtensions=[],extensionRuntimeBlockRules=new Map(),extensionRuntimeCss=new Map();
const extensionDocStates=new WeakMap();
let tabWidthReleaseTimer=0;
let fallbackV2=false, fallbackV2Stable=false, fallbackV1=false, fallbackStatic=false, fallbackReason='', runtimeEngine='', storageRepair='not attempted', setupFailed='';
const DEFAULT_WORKER_RELAY='wss://hummingproxy-wisp-router.humming6ird-9.workers.dev/';
let staticWisp=DEFAULT_WORKER_RELAY;
let staticWispProtocol=2;
let staticWispLoadPromise=null;
const WORKER_RELAY_COOLDOWN_MS=60000;
const WORKER_SLOW_HANDSHAKE_MS=1800;
const REQUEST_HEADERS_TIMEOUT_MS=8000;
const WORKER_RELAY_STORAGE_KEY='hummingproxy-worker-relay-v1';
let configuredStaticWisp=DEFAULT_WORKER_RELAY;
let configuredStaticWispProtocol=2;
let configuredWorkerRelays=[DEFAULT_WORKER_RELAY];
let workerRelayCooldownUntil=new Map();
let relayProbeAt=0,relayProbeUrl='',relayProbeOk=true;
// Public Wisp relays used when the Cloudflare Worker pool cannot connect or
// cannot reach a site. Anura is tried first.
// Anura measured the fastest real traffic among the public relays.
const EXTERNAL_WISP_RELAYS=[
  {name:'anura',url:'wss://anura.pro/'},
  {name:'mercury',url:'wss://wisp.mercurywork.shop/'},
  {name:'freewisp',url:'wss://wisp.freewisp.org/'},
  {name:'tinf0il',url:'wss://tinf0il.site/wisp/'},
  {name:'gointospace',url:'wss://gointospace.app/wisp/'}
];
const EXTERNAL_WISP_URLS=EXTERNAL_WISP_RELAYS.map(item=>item.url);
const WORKER_BLOCKED_HOSTS_KEY='hummingproxy-worker-blocked-hosts-v1';
const WORKER_BLOCK_REASON=/SSL connect error|error code 35|tls handshake|handshake failure|unreachable/i;
// Wisp/WebSocket failures happen when a relay drops the connection (for example
// while a tab is asleep) or when the browser cannot reopen the relay WebSocket.
const RELAY_CONNECTION_FAILURE=/MuxTaskEnded|WebSocketConnectFailed|websocket did not open|Wisp WebSocket failed|wisp multiplexor|Wisp server closed|Wisp.*(?:ended|closed|connect)|WebSocket/i;
const TAB_RETURN_TRANSPORT_REFRESH_MS=20000;
let workerBlockedHosts=(()=>{try{const saved=JSON.parse(localStorage.getItem(WORKER_BLOCKED_HOSTS_KEY)||'[]');return Array.isArray(saved)?saved.filter(host=>typeof host==='string'&&host).slice(-40):[];}catch{return [];}})();
function externalRelayName(url){return EXTERNAL_WISP_RELAYS.find(item=>item.url===url)?.name||'anura';}
function isWorkerBlockedHost(value){
  try{
    const host=new URL(value).hostname.toLowerCase();
    return workerBlockedHosts.some(blocked=>host===blocked||host.endsWith('.'+blocked)||blocked.endsWith('.'+host));
  }catch{return false;}
}
function rememberWorkerBlockedHost(value){
  try{
    const host=new URL(value).hostname.toLowerCase();
    if(!host||workerBlockedHosts.includes(host))return false;
    workerBlockedHosts.push(host);
    if(workerBlockedHosts.length>40)workerBlockedHosts=workerBlockedHosts.slice(-40);
    try{localStorage.setItem(WORKER_BLOCKED_HOSTS_KEY,JSON.stringify(workerBlockedHosts));}catch{}
    logDiagnostic('worker-blocked host saved',host);
    return true;
  }catch{return false;}
}
function syncAdblockWithServiceWorker(){
  try{
    activeServiceWorker?.postMessage({
      type:'HUMMINGPROXY_ADBLOCK',
      enabled:settings.adblock!==false
    });
    activeServiceWorker?.postMessage({
      type:'HUMMINGPROXY_BLOCK_RULES',
      rules:hostedExtensions.flatMap(ext=>ext&&ext.enabled!==false&&Array.isArray(ext.block)?ext.block:[])
    });
  }catch{}
}
const safeImage = value => {try {if(!value)return '';const u=new URL(value);return ['https:','http:'].includes(u.protocol)?u.href:'';}catch{return '';}};
function readDirectSiteAppearance(){
  if(!directIntegrated)return null;
  try{
    const body=document.body;
    const bodyStyle=getComputedStyle(body);
    const rootStyle=getComputedStyle(document.documentElement);
    const image=bodyStyle.backgroundImage;
    const pageBackground=image&&image!=='none'?image:(bodyStyle.backgroundColor||'transparent');
    const declaredBackground=bodyStyle.getPropertyValue('--page-bg').trim();
    const baseMatch=declaredBackground.match(/#[0-9a-f]{3,8}/i);
    const baseColor=bodyStyle.getPropertyValue('--liquid-base').trim()||baseMatch?.[0]||'#30363b';
    const backgroundStyle=['gradient','flat','liquid','image'].find(style=>body.classList.contains('background-style-'+style))||'gradient';
    const background=['classic','forest','midnight','slate','sunrise','ocean','charcoal','lavender','sand','paper','plain','custom'].find(name=>body.classList.contains('background-'+name))||'charcoal';
    return {
      baseColor,
      accent:rootStyle.getPropertyValue('--accent').trim()||bodyStyle.getPropertyValue('--accent').trim()||'#A1FCA7',
      background,
      backgroundStyle,
      pageBackground,
      backgroundSize:bodyStyle.backgroundSize||(backgroundStyle==='gradient'?'320% 320%':'cover'),
      backgroundPosition:bodyStyle.backgroundPosition||(backgroundStyle==='gradient'?'0% 48%':'center center'),
      backgroundRepeat:bodyStyle.backgroundRepeat||'no-repeat'
    };
  }catch{return null;}
}
function syncDirectSiteAppearance(){
  if(!directIntegrated)return;
  const appearance=readDirectSiteAppearance();
  if(!appearance)return;
  const root=appRoot;
  root.dataset.appearanceSource='website';
  root.dataset.siteBackgroundStyle=appearance.backgroundStyle;
  root.dataset.siteBackgroundMotion='off';
  root.style.setProperty('--site-theme-base',appearance.baseColor);
  root.style.setProperty('--site-page-background',appearance.pageBackground);
  root.style.setProperty('--site-page-background-size',appearance.backgroundSize);
  root.style.setProperty('--site-page-background-position',appearance.backgroundPosition);
  root.style.setProperty('--site-page-background-repeat',appearance.backgroundRepeat);
  root.style.setProperty('--color-a',appearance.baseColor);
  root.style.setProperty('--color-b',appearance.baseColor);
  root.style.setProperty('--accent',appearance.accent);
  root.style.setProperty('--button-color',appearance.accent);
  root.style.setProperty('--button-text','#ffffff');
}
function releaseHeldTabWidths(){
  if(tabWidthReleaseTimer){clearTimeout(tabWidthReleaseTimer);tabWidthReleaseTimer=0;}
  const host=$('tabStrip');
  if(!host)return;
  host.querySelectorAll(':scope > .tab[data-width-held="true"]').forEach(item=>{
    item.removeAttribute('data-width-held');
    item.style.removeProperty('--held-tab-width');
  });
}
function holdTabWidthsAfterClose(closingId){
  const host=$('tabStrip');
  if(!host||settings.tabLayout!=='top')return;
  if(tabWidthReleaseTimer){clearTimeout(tabWidthReleaseTimer);tabWidthReleaseTimer=0;}
  const survivors=[...host.querySelectorAll(':scope > .tab[data-tab-id]')]
    .filter(item=>Number(item.dataset.tabId)!==closingId&&!item.classList.contains('is-closing'));
  if(!survivors.length)return;
  survivors.forEach(item=>{
    const width=item.getBoundingClientRect().width;
    if(width>0){
      item.style.setProperty('--held-tab-width',width+'px');
      item.setAttribute('data-width-held','true');
    }
  });
  // Keep the next tab's close button under the pointer while repeated closes happen.
  // Once the short hold expires, the surviving tabs smoothly share the freed space.
  tabWidthReleaseTimer=setTimeout(releaseHeldTabWidths,150);
}
function applyTabLayout(){
  if(!directIntegrated)return;
  const layout=['top','left','right','bottom'].includes(settings.tabLayout)?settings.tabLayout:'top';
  if(layout!=='top')releaseHeldTabWidths();
  const browser=$('browser');
  if(browser)browser.dataset.tabLayout=layout;
  const control=$('tabLayout');
  if(control&&control.value!==layout)control.value=layout;
}
function applyAppearance(){
  const root=appRoot||document.documentElement;
  root.classList.toggle('proxy-only',proxyOnlyMode());
  if(!directIntegrated){
    document.title=searchPresentation?'Google':'HummingProxy';
    let favicon=document.querySelector('link[data-custom-favicon]');
    if(!favicon){favicon=document.createElement('link');favicon.rel='icon';favicon.setAttribute('data-custom-favicon','');document.head.append(favicon);}
    favicon.href=searchPresentation?'https://www.google.com/favicon.ico':appPath('/favicon.ico');
  }
  const useSiteColors=settings.newTabUseSiteColors!==false;
  const backgroundUrl=!useSiteColors?safeImage(settings.newTabBackground):'';
  root.style.setProperty('--tab-image',backgroundUrl?`url("${backgroundUrl.replaceAll('"','%22')}")`:'none');
  root.style.setProperty('--newtab-color-a',settings.newTabColorA);
  root.style.setProperty('--newtab-color-b',settings.newTabColorB);
  root.style.setProperty('--newtab-accent',settings.newTabAccent);
  root.style.setProperty('--newtab-dim',String(settings.newTabDim/100));
  root.style.setProperty('--newtab-transparency',String(1-(settings.newTabDim/100)));
  root.dataset.newTabStyle=settings.newTabStyle;
  root.classList.toggle('hummingproxy-custom-new-tab',!useSiteColors);
  root.classList.toggle('no-motion',document.body?.classList.contains('reduced-motion')===true);
  const newTab=$('emptyTab');
  if(newTab){
    newTab.dataset.appearance=settings.newTabStyle;
    newTab.style.setProperty('--newtab-color-a',settings.newTabColorA);
    newTab.style.setProperty('--newtab-color-b',settings.newTabColorB);
    newTab.style.setProperty('--newtab-accent',settings.newTabAccent);
  }
  const preview=appRoot?.querySelector('.customize-preview');
  if(preview){
    preview.style.backgroundImage=
      'linear-gradient(rgba(1,5,12,.10),rgba(1,5,12,.12)),'+
      (backgroundUrl?root.style.getPropertyValue('--tab-image')+',':'')+
      'linear-gradient(135deg,color-mix(in srgb,'+settings.newTabColorA+' 38%,transparent),color-mix(in srgb,'+settings.newTabColorB+' 38%,transparent))';
    preview.style.borderColor=settings.newTabAccent;
  }
  applyTabLayout();
  syncDirectSiteAppearance();
}
function syncAppearanceControls(){
  const values={
    newTabBackground:settings.newTabBackground,
    newTabStyle:settings.newTabStyle,
    newTabColorA:settings.newTabColorA,
    newTabColorB:settings.newTabColorB,
    newTabAccent:settings.newTabAccent,
    newTabDim:settings.newTabDim,
    tabLayout:settings.tabLayout
  };
  Object.entries(values).forEach(([id,value])=>{const control=$(id);if(control)control.value=String(value);});
  const siteColors=$('newTabUseSiteColors');
  if(siteColors)siteColors.checked=settings.newTabUseSiteColors!==false;
  const customControls=$('newTabCustomAppearance');
  if(customControls)customControls.hidden=settings.newTabUseSiteColors!==false;
  const dimValue=$('newTabDimValue');
  if(dimValue)dimValue.textContent=`${settings.newTabDim}%`;
  document.querySelectorAll('[data-newtab-preset]').forEach(button=>{
    button.setAttribute('aria-pressed',String(button.dataset.newtabPreset===settings.newTabPreset));
  });
}

function installChromeLiteBrowserSkin(){
  if(document.getElementById('hummingproxyChromeLiteSkin'))return;
  const style=document.createElement('style');
  style.id='hummingproxyChromeLiteSkin';
  style.textContent=`
    #hummingProxyApp .search-bar:focus,
    #hummingProxyApp .browser-form input:focus,
    #hummingProxyApp .empty-tab-form input:focus,
    #hummingProxyApp .settings-panel input:focus,
    #hummingProxyApp .settings-panel select:focus {
      outline:none!important;
      border-color:var(--accent)!important;
      box-shadow:0 0 0 3px color-mix(in srgb,var(--accent) 24%,transparent)!important;
    }
    #hummingProxyApp .search-bar:focus,
    #hummingProxyApp .browser-form input:focus,
    #hummingProxyApp .empty-tab-form input:focus {
      background:rgba(255,255,255,.12)!important;
    }
    #hummingProxyApp .browser {
      background:${directIntegrated?'transparent':'rgba(20,23,30,.97)'}!important;
      border:1px solid rgba(255,255,255,.13)!important;
      border-radius:12px!important;
      box-shadow:${directIntegrated?'none':'0 12px 32px rgba(0,0,0,.24)'}!important;
    }
    body.web-page #hummingProxyApp .browser {
      background:transparent!important;
      border-color:transparent!important;
      box-shadow:none!important;
    }
    body.web-page #hummingProxyApp .browser-workspace,
    body.web-page #hummingProxyApp .iframe-sandbox-container {
      background:transparent!important;
    }
    body.web-page #hummingProxyApp .iframe-sandbox-container iframe {
      background:transparent!important;
    }
    #hummingProxyApp.hummingproxy-embedded #home.home.hidden {
      display:none!important;
      pointer-events:none!important;
    }
    #hummingProxyApp.hummingproxy-embedded #home.home:not(.hidden) {
      display:flex!important;
    }
    #hummingProxyApp .tabs-header {
      display:flex;
      align-items:flex-end;
      gap:7px;
      min-height:43px;
      padding:6px 8px 0;
      background:rgba(18,21,28,.98)!important;
      border-bottom:1px solid rgba(255,255,255,.08);
    }
    #hummingProxyApp .tab-strip {
      display:flex;
      align-items:flex-end;
      gap:4px;
      min-width:0;
      overflow-x:auto;
      overflow-y:hidden;
      scrollbar-width:thin;
      flex:1 1 auto;
    }
    #hummingProxyApp .tab {
      position:relative;
      flex:0 1 205px;
      min-width:112px;
      max-width:230px;
      height:36px;
      overflow:hidden;
      background:transparent!important;
      border:1px solid transparent!important;
      border-radius:8px!important;
      transition:background-color .14s ease,border-color .14s ease,transform .14s ease;
    }
    #hummingProxyApp .tab:hover,
    #hummingProxyApp .tab.active:hover {
      background:rgba(255,255,255,.085)!important;
      border-color:rgba(255,255,255,.11)!important;
      transform:translateY(-1px);
    }
    #hummingProxyApp .tab.active {
      background:rgba(255,255,255,.055)!important;
      border-color:rgba(225,233,244,.24)!important;
      border-bottom-color:rgba(225,233,244,.24)!important;
      box-shadow:inset 0 -2px 0 rgba(225,233,244,.58)!important;
    }
    #hummingProxyApp .tab.active::after {display:none!important;}
    #hummingProxyApp #tabStrip > .tab + .tab {
      border-left:1px solid rgba(225,233,244,.18)!important;
    }
    #hummingProxyApp .tab .tab-pick {
      display:flex;
      align-items:center;
      gap:7px;
      width:100%;
      min-width:0;
      height:35px;
      padding:0 7px;
      color:#eef0f5!important;
      font-size:12px;
      text-align:left;
      text-shadow:none!important;
      background:transparent!important;
      border:0!important;
      box-shadow:none!important;
      transform:none!important;
    }
    #hummingProxyApp .tab .tab-close {
      display:grid;
      place-items:center;
      flex:0 0 24px;
      width:24px;
      height:24px;
      min-width:24px;
      margin:4px 5px 4px 0;
      padding:0;
      color:rgba(245,247,252,.76)!important;
      background:transparent!important;
      border:0!important;
      border-radius:6px!important;
      box-shadow:none!important;
      transform:none!important;
      transition:background-color .12s ease,color .12s ease;
    }
    #hummingProxyApp .tab .tab-close:hover {
      color:#fff!important;
      background:rgba(255,255,255,.15)!important;
    }
    #hummingProxyApp .tab {
      display:flex!important;
      align-items:center!important;
      padding-right:2px!important;
    }
    #hummingProxyApp .tab .tab-pick {
      flex:1 1 0!important;
      width:auto!important;
      max-width:100%!important;
      min-width:0!important;
      background:transparent!important;
    }
    #hummingProxyApp .tab:hover .tab-pick,
    #hummingProxyApp .tab:hover .tab-close {
      transform:none!important;
    }
    #hummingProxyApp .tab:hover .tab-pick {
      background:transparent!important;
    }
    #hummingProxyApp .tab .tab-close {
      flex:0 0 25px!important;
      width:25px!important;
      min-width:25px!important;
      margin:0 2px 0 0!important;
    }
    #hummingProxyApp .tab-site-icon {color:rgba(229,236,246,.82)!important}
    .tab-hover-preview {
      position:fixed;
      z-index:10050;
      display:grid;
      grid-template-columns:1fr;
      gap:9px;
      padding:9px;
      color:#f2f4f8;
      background:rgba(27,30,38,.985);
      border:1px solid rgba(220,230,245,.2);
      border-radius:10px;
      box-shadow:0 12px 36px rgba(0,0,0,.42);
      pointer-events:none;
      text-align:left;
      backdrop-filter:blur(14px);
      -webkit-backdrop-filter:blur(14px);
      opacity:0;
      visibility:hidden;
      transform:translateY(-4px) scale(.985);
      transition:opacity 130ms ease,transform 130ms ease,visibility 130ms linear;
      will-change:opacity,transform;
    }
    .tab-hover-preview.is-visible {
      opacity:1;
      visibility:visible;
      transform:translateY(0) scale(1);
    }
    .tab-hover-preview-visual {
      position:relative;
      display:block;
      width:100%;
      height:116px;
      overflow:hidden;
      color:#dce3ee;
      background:linear-gradient(145deg,#252d3a,#141922);
      border:1px solid rgba(255,255,255,.08);
      border-radius:6px;
      font-size:14px;
      font-weight:600;
      text-align:center;
    }
    .tab-hover-preview-visual-text {display:grid;place-items:center;width:100%;height:100%;padding:16px;overflow:hidden;text-overflow:ellipsis}
    .tab-hover-preview-image {display:block;width:100%;height:100%;object-fit:cover}
    .tab-hover-preview-snapshot {
      position:absolute;
      top:0;
      left:0;
      display:block;
      width:1280px;
      height:510px;
      border:0;
      background:#fff;
      transform-origin:top left;
      pointer-events:none;
    }
    .tab-hover-preview-details {display:grid;grid-template-columns:1fr;gap:3px;min-width:0}
    .tab-hover-preview-title {overflow:hidden;color:#f5f6f9;font-size:12px;font-weight:650;white-space:nowrap;text-overflow:ellipsis}
    .tab-hover-preview-url {overflow:hidden;color:rgba(222,229,240,.6);font-size:10px;white-space:nowrap;text-overflow:ellipsis}
    .tab-hover-preview-description {display:-webkit-box;margin:3px 0 0;overflow:hidden;color:rgba(235,239,247,.78);font-size:10px;line-height:1.4;-webkit-line-clamp:2;-webkit-box-orient:vertical}
    #hummingProxyApp .tabs-header #newTab {
      display:grid;
      place-items:center;
      flex:0 0 32px;
      width:32px;
      height:30px;
      min-width:32px;
      margin:0 0 4px;
      padding:0;
      color:#eef0f5!important;
      background:rgba(255,255,255,.07)!important;
      border:1px solid rgba(255,255,255,.1)!important;
      border-radius:7px!important;
      box-shadow:none!important;
      transform:none!important;
      transition:background-color .12s ease,border-color .12s ease;
    }
    #hummingProxyApp .tabs-header #newTab:hover {
      background:color-mix(in srgb,var(--accent) 17%,rgba(255,255,255,.06))!important;
      border-color:color-mix(in srgb,var(--accent) 45%,transparent)!important;
    }
    #hummingProxyApp .viewport-navbar {
      display:flex;
      align-items:center;
      gap:7px;
      padding:8px 10px;
      background:rgba(27,30,38,.98)!important;
      border-bottom:1px solid rgba(255,255,255,.08);
    }
    #hummingProxyApp .viewport-controls {display:flex;align-items:center;gap:3px}
    #hummingProxyApp .viewport-controls button,
    #hummingProxyApp .viewport-navbar>button,
    #hummingProxyApp .browser-form button {
      display:inline-flex;
      align-items:center;
      justify-content:center;
      min-width:34px;
      height:34px;
      min-height:34px;
      margin:0;
      padding:0 10px;
      color:#e9ecf2!important;
      font-size:13px;
      background:transparent!important;
      border:1px solid transparent!important;
      border-radius:8px!important;
      box-shadow:none!important;
      text-shadow:none!important;
      transform:none!important;
      transition:background-color .12s ease,border-color .12s ease,color .12s ease;
    }
    #hummingProxyApp .viewport-controls button:hover,
    #hummingProxyApp .viewport-navbar>button:hover,
    #hummingProxyApp .browser-form button:hover {
      background:rgba(255,255,255,.09)!important;
      border-color:rgba(255,255,255,.11)!important;
    }
    #hummingProxyApp .viewport-controls button:disabled {opacity:.35}
    #hummingProxyApp .browser-form {
      display:flex;
      align-items:center;
      flex:1 1 auto;
      gap:6px;
      min-width:80px;
    }
    #hummingProxyApp .browser-form input {
      width:100%;
      height:36px;
      min-height:36px;
      padding:0 15px;
      color:#f4f5f8!important;
      background:rgba(255,255,255,.075)!important;
      border:1px solid rgba(255,255,255,.13)!important;
      border-radius:18px!important;
      font-size:13px;
      transition:border-color .12s ease,box-shadow .12s ease,background-color .12s ease;
    }
    #hummingProxyApp .bookmark-bar {
      min-height:35px;
      padding:4px 12px;
      color:#cbd0da;
      background:rgba(23,27,35,.98)!important;
      border-bottom:1px solid rgba(255,255,255,.08)!important;
    }
    #hummingProxyApp .bookmark-heading {color:rgba(235,239,247,.62)!important}
    #hummingProxyApp .bookmark-items .bookmark-link {
      padding:5px 9px;
      color:#e4e7ee!important;
      background:rgba(255,255,255,.055)!important;
      border:1px solid rgba(255,255,255,.07)!important;
      border-radius:6px!important;
      box-shadow:none!important;
      transition:background-color .12s ease,border-color .12s ease;
    }
    #hummingProxyApp .bookmark-items .bookmark-link:hover {
      background:rgba(255,255,255,.11)!important;
      border-color:color-mix(in srgb,var(--accent) 32%,transparent)!important;
    }
    #hummingProxyApp .empty-tab {
      background-color:${directIntegrated?'transparent':'#11151d'}!important;
      background-image:${directIntegrated?'none':'linear-gradient(rgba(9,12,18,.18),rgba(9,12,18,.18)),var(--tab-image),linear-gradient(135deg,var(--color-a),var(--color-b))'}!important;
    }
    #hummingProxyApp .empty-tab-form input {
      min-height:42px;
      color:#fff!important;
      background:rgba(255,255,255,.09)!important;
      border:1px solid color-mix(in srgb,var(--accent) 55%,rgba(255,255,255,.18))!important;
      border-radius:9px!important;
    }
    #hummingProxyApp .empty-tab-form button {
      min-width:92px;
      min-height:42px;
      margin:0;
      padding:0 16px;
      color:#fff!important;
      background:color-mix(in srgb,var(--accent) 24%,rgba(255,255,255,.08))!important;
      border:1px solid color-mix(in srgb,var(--accent) 44%,transparent)!important;
      border-radius:8px!important;
      box-shadow:none!important;
      transform:none!important;
    }
    #hummingProxyApp .iframe-sandbox-container iframe:not(.hidden) {
      animation:hp-tab-view-in .13s ease-out both;
    }
    #hummingProxyApp .load-progress {
      width:min(420px,82%);
      height:4px;
      border:0;
      border-radius:99px;
      overflow:hidden;
      background:rgba(255,255,255,.16);
      color:var(--accent);
    }
    #hummingProxyApp .load-progress::-webkit-progress-bar {background:rgba(255,255,255,.16)}
    #hummingProxyApp .load-progress::-webkit-progress-value {background:var(--accent);transition:width .18s ease}
    #hummingProxyApp .load-progress::-moz-progress-bar {background:var(--accent)}
    #hummingProxyApp .settings-panel:not(.hidden) {
      position:fixed!important;
      inset:50% auto auto 50%!important;
      z-index:10002!important;
      width:min(640px,calc(100vw - 28px))!important;
      max-height:min(82dvh,calc(100dvh - 28px))!important;
      overflow:auto!important;
      padding:20px!important;
      color:#f1f3f8!important;
      text-align:left!important;
      background:rgba(25,29,38,.975)!important;
      border:1px solid color-mix(in srgb,var(--accent) 42%,rgba(255,255,255,.16))!important;
      border-radius:14px!important;
      box-shadow:0 24px 72px rgba(0,0,0,.48)!important;
      backdrop-filter:blur(13px) saturate(125%);
      -webkit-backdrop-filter:blur(13px) saturate(125%);
      transform:translate(-50%,-50%)!important;
      animation:hp-settings-in .15s ease-out both;
      overscroll-behavior:contain;
    }
    #hummingProxyApp .settings-panel.customize-panel:not(.hidden) {
      position:fixed!important;
      inset:82px 0 0 auto!important;
      z-index:12000!important;
      width:min(390px,94vw)!important;
      height:calc(100dvh - 82px)!important;
      max-height:none!important;
      margin:0!important;
      padding:0!important;
      overflow-x:hidden!important;
      overflow-y:auto!important;
      border:1px solid rgba(255,255,255,.12)!important;
      border-right:0!important;
      border-bottom:0!important;
      border-radius:14px 0 0 0!important;
      background:rgba(25,29,36,.96)!important;
      box-shadow:-16px 0 48px rgba(0,0,0,.34)!important;
      transform:none!important;
      animation:none!important;
      overscroll-behavior:contain;
    }
    #hummingProxyApp .settings-panel.customize-panel:not(.hidden) .settings-head {
      position:sticky!important;
      top:0!important;
      z-index:4!important;
      margin:0!important;
      padding:18px 20px 15px!important;
      background:rgba(33,36,43,.985)!important;
      border-bottom:1px solid rgba(255,255,255,.09)!important;
    }
    @media(max-width:600px) {
      #hummingProxyApp .settings-panel.customize-panel:not(.hidden) {
        inset:82px 0 0 auto!important;
        width:min(100vw,420px)!important;
        height:calc(100dvh - 82px)!important;
        border-radius:14px 0 0 0!important;
      }
    }
    #hummingProxyApp .settings-head {
      position:sticky;
      top:-20px;
      z-index:2;
      display:flex;
      align-items:center;
      justify-content:space-between;
      gap:12px;
      margin:-20px -20px 12px!important;
      padding:15px 20px 13px!important;
      background:rgba(25,29,38,.985);
      border-bottom:1px solid rgba(255,255,255,.09);
    }
    #hummingProxyApp .settings-head h2 {font-size:19px;font-weight:650;color:#f7f8fb}
    #hummingProxyApp .settings-head button {
      min-width:32px;
      width:32px;
      height:32px;
      padding:0;
      color:#edf0f5!important;
      background:rgba(255,255,255,.07)!important;
      border:1px solid rgba(255,255,255,.1)!important;
      border-radius:8px!important;
      box-shadow:none!important;
    }
    #hummingProxyApp .settings-panel .field {
      gap:7px;
      margin:13px 0;
      color:#e7eaf1;
      font-size:13px;
    }
    #hummingProxyApp .settings-panel .field input,
    #hummingProxyApp .settings-panel .field select {
      width:100%;
      min-width:0;
      min-height:38px;
      padding:8px 10px;
      color:#f2f4f8!important;
      background:rgba(255,255,255,.065)!important;
      border:1px solid rgba(255,255,255,.14)!important;
      border-radius:8px!important;
      font:inherit;
    }
    #hummingProxyApp .settings-panel .field select option {
      color:#171a20;
      background:#f5f6f8;
    }
    #hummingProxyApp .settings-panel .toggle {
      gap:14px;
      padding:12px 0;
      color:#edf0f5;
      border-top:1px solid rgba(255,255,255,.09);
    }
    #hummingProxyApp .settings-panel .toggle small,
    #hummingProxyApp .settings-panel .settings-note {
      color:rgba(225,230,240,.62)!important;
      font-size:11px;
      line-height:1.45;
    }
    #hummingProxyApp .settings-panel input[type="checkbox"],
    #hummingProxyApp .settings-panel input[type="range"] {
      accent-color:var(--accent)!important;
    }
    #hummingProxyApp .settings-panel button {
      min-height:34px;
      margin:4px 4px 4px 0;
      padding:7px 11px;
      color:#eef1f6;
      background:rgba(255,255,255,.075);
      border:1px solid rgba(255,255,255,.12);
      border-radius:8px;
      box-shadow:none;
      font-size:12px;
      transform:none;
      transition:background-color .12s ease,border-color .12s ease;
    }
    #hummingProxyApp .settings-panel button:hover {
      background:color-mix(in srgb,var(--accent) 16%,rgba(255,255,255,.08));
      border-color:color-mix(in srgb,var(--accent) 38%,transparent);
    }
    #hummingProxyApp:has(#settings:not(.hidden))::after {
      content:'';
      position:fixed;
      inset:0;
      z-index:10001;
      background:rgba(5,7,12,.48);
      backdrop-filter:blur(2px);
      -webkit-backdrop-filter:blur(2px);
      pointer-events:auto;
    }
    #hummingProxyApp.no-motion .tab,
    #hummingProxyApp.no-motion .tab .tab-close,
    #hummingProxyApp.no-motion .settings-panel,
    #hummingProxyApp.no-motion .iframe-sandbox-container iframe,
    #hummingProxyApp.no-motion .load-progress::-webkit-progress-value,
    #hummingProxyApp.no-motion .load-progress::-moz-progress-bar {
      animation:none!important;
      transition:none!important;
    }
    #hummingProxyApp.hb-low-power-ui .settings-panel,
    #hummingProxyApp.hb-low-power-ui .browser {
      backdrop-filter:none!important;
      -webkit-backdrop-filter:none!important;
      box-shadow:none!important;
    }
    #hummingProxyApp.hb-low-power-ui:has(#settings:not(.hidden))::after {
      backdrop-filter:none;
      -webkit-backdrop-filter:none;
    }
    @keyframes hp-settings-in {
      from {opacity:0;transform:translate(-50%,-48%) scale(.985)}
      to {opacity:1;transform:translate(-50%,-50%) scale(1)}
    }
    @keyframes hp-tab-view-in {
      from {opacity:.92;transform:translateY(3px)}
      to {opacity:1;transform:translateY(0)}
    }
    @media(max-width:690px) {
      #hummingProxyApp .settings-panel:not(.hidden) {
        width:calc(100vw - 18px)!important;
        max-height:calc(100dvh - 18px)!important;
        padding:14px!important;
      }
      #hummingProxyApp .settings-head {top:-14px;margin:-14px -14px 10px!important;padding:12px 14px!important}
      #hummingProxyApp .viewport-navbar {flex-wrap:wrap}
      #hummingProxyApp .browser-form {order:2;flex-basis:100%}
      #hummingProxyApp .tab {flex-basis:140px;min-width:92px}
    }
    @media(prefers-reduced-motion:reduce) {
      #hummingProxyApp .tab,
      #hummingProxyApp .settings-panel,
      #hummingProxyApp .iframe-sandbox-container iframe,
      #hummingProxyApp .load-progress::-webkit-progress-value {
        animation:none!important;
        transition:none!important;
      }
    }
  `;
  document.head.append(style);
}

applyAppearance();
installChromeLiteBrowserSkin();
if(directIntegrated){
  window.addEventListener('hummingbird-settings-updated',syncDirectSiteAppearance);
  // The site applies saved theme preferences after this script can initialize.
  // Track its theme variables so HummingWeb never gets stuck on its old mint default.
  const siteThemeObserver=new MutationObserver(()=>syncDirectSiteAppearance());
  siteThemeObserver.observe(document.documentElement,{attributes:true,attributeFilter:['style']});
  if(document.body)siteThemeObserver.observe(document.body,{attributes:true,attributeFilter:['style','class']});
  syncDirectSiteAppearance();
}
const diagnosticEvents=[];
const logDiagnostic=(kind,detail='')=>{diagnosticEvents.push({time:new Date().toISOString(),kind,detail:String(detail).slice(0,250)});if(diagnosticEvents.length>35)diagnosticEvents.shift();};
window.addEventListener('error',event=>logDiagnostic('page error',event.message||'unknown'));
window.addEventListener('unhandledrejection',event=>logDiagnostic('unhandled rejection',event.reason?.message||String(event.reason)));

const isHomeVisible=()=>!$('home').classList.contains('hidden');
const status = v => $('status').textContent=v;
function showRecovery(reason){
  const panel=$('recoveryHelp');if(!panel)return;
  $('recoveryReason').textContent=String(reason||'A page or connection failed.').slice(0,300);
  panel.classList.remove('hidden');
}
function hideRecovery(){if($('recoveryHelp'))$('recoveryHelp').classList.add('hidden');}

const loading = (on, detail='') => {
  clearTimeout(loadTimeout);
  $('loader').classList.toggle('hidden',!on);
  $('loadProgress').classList.toggle('active',on);
  if(!on){$('loadProgress').value=0;return;}
  setLoadPhase(5,detail||'Starting…');
  // No reliable byte-level progress event exists for proxied iframe navigations.
  // Hold at the last known stage rather than showing a fake looping spinner.
  loadTimeout=setTimeout(()=>{
    setLoadPhase(85,'The site is taking longer than usual to respond…');
    status('Still waiting for the site response. The page can continue loading in the background.');
    loadTimeout=setTimeout(()=>{
      const pending=currentTab();
      if(pending?.busy){
        loading(false);
        status('The site is still loading. Its page can finish in the background.');
      }
    },18000);
  },12000);
};
function setLoadDetail(detail){if(!$('loader').classList.contains('hidden'))$('loadDetail').textContent=String(detail||'').split(/\r?\n/).filter(Boolean).slice(-1)[0]||'';}
function setLoadPhase(percent,detail=''){
  if($('loader').classList.contains('hidden'))return;
  $('loadProgress').value=Math.max(0,Math.min(100,Number(percent)||0));
  if(detail)setLoadDetail(detail);
}
const searchUrls = {google:q=>`https://www.google.com/search?igu=1&q=${encodeURIComponent(q)}`,duckduckgo:q=>`https://duckduckgo.com/?q=${encodeURIComponent(q)}`,brave:q=>`https://search.brave.com/search?q=${encodeURIComponent(q)}`,yandex:q=>`https://yandex.com/search/?text=${encodeURIComponent(q)}`};
function iframeEntryBase(pathname=location.pathname){
  // The integrated page is its own search entry point.
  if(directIntegrated)return pathname;
  const searchMatch=pathname.match(/^(.*)\/search\/?$/i);
  if(searchMatch)return searchMatch[1]||'';
  if(window.top!==window)return pathname==='/'?'':pathname.replace(/\/+$/,'');
  // Also allow a custom HTML entry filename when the app is opened directly.
  return /\.html?$/i.test(pathname)?pathname.replace(/\/+$/,''):'';
}
function searchRoutePath(){if(directIntegrated)return location.pathname;const base=iframeEntryBase();return base?base+'/search':appPath('/search');}
function isSearchEntryPath(pathname=location.pathname){return /(?:^|\/)search\/?$/i.test(pathname);}
function updateCustomSearchUrl(){
  const target=directIntegrated?location.origin+location.pathname+'?q=%s':location.origin+appPath('/search?q=%s');
  const input=$('customSearchUrl');if(input)input.value=target;
  const iframeInput=$('iframeSearchUrl');if(iframeInput)iframeInput.value=directIntegrated?target:location.origin+searchRoutePath()+'?q=%s';
}
function resolveUrl(input) {
  const v=input.trim();
  if(!v)return '';
  if(/^https?:\/\//i.test(v)){const u=new URL(v);if(!['http:','https:'].includes(u.protocol))throw Error('Unsupported address');return u.href;}
  if(/^(localhost|(?:\d{1,3}\.){3}\d{1,3})(?::\d+)?(?:\/.*)?$/i.test(v))throw Error('Local addresses are not supported');
  if(/^[^\s/]+\.[a-z]{2,}(?::\d+)?(?:[/?#]\S*)?$/i.test(v))return new URL('https://'+v).href;
  return searchUrls[settings.engine](v);
}
function selectedStaticWisp(){
  return staticWisp;
}
function route(){const url=settings.tor?torEndpoint:(isPagesHost?selectedStaticWisp():`${location.protocol==='https:'?'wss:':'ws:'}//${location.host}${appPath('/wisp/')}`);return {name:settings.transport,url};}
async function initializeTransportInstance(transport,label,timeout=15000){
  if(typeof transport.init==='function'){
    let timer=0;
    try{
      await Promise.race([
        Promise.resolve().then(()=>transport.init()),
        new Promise((_,reject)=>{
          timer=setTimeout(()=>reject(Error(label+' transport initialization timed out after '+Math.round(timeout/1000)+' seconds')),timeout);
        })
      ]);
    }finally{clearTimeout(timer);}
  }
  if(typeof transport.ready==='boolean'&&!transport.ready)throw Error(label+' transport did not become ready');
  return transport;
}
function wrapTransportRequestForFailover(transport){
  if(!transport||typeof transport.request!=='function'||transport.__hummingRelayRetry)return transport;
  const originalRequest=transport.request.bind(transport);
  transport.request=async function(remote,method,body,headers,signal){
    let timeoutTimer=0,timedOut=false,callerAborted=false,rejectStop=null;
    const controller=new AbortController();
    const stopPromise=new Promise((_,reject)=>{rejectStop=reject;});
    const timeoutMessage='Relay response timed out after '+Math.round(REQUEST_HEADERS_TIMEOUT_MS/1000)+'s';
    const abortFromCaller=()=>{
      callerAborted=true;try{controller.abort();}catch{}
      try{rejectStop(Object.assign(new Error('Request aborted'),{name:'AbortError'}));}catch{}
    };
    const cleanup=()=>{clearTimeout(timeoutTimer);try{signal?.removeEventListener('abort',abortFromCaller);}catch{}};
    if(signal){if(signal.aborted)abortFromCaller();else signal.addEventListener('abort',abortFromCaller,{once:true});}
    // A stuck relay stream must not hold a page for 30 seconds. Limit the wait
    // for response headers, then rebuild or switch the relay and retry once.
    // Epoxy ignores AbortSignal, so the wait is also rejected directly by the timer.
    timeoutTimer=setTimeout(()=>{
      timedOut=true;try{controller.abort();}catch{}
      try{rejectStop(Object.assign(new Error(timeoutMessage),{name:'TimeoutError'}));}catch{}
    },REQUEST_HEADERS_TIMEOUT_MS);
    if(callerAborted||timedOut){
      cleanup();
      throw Object.assign(new Error(callerAborted?'Request aborted':timeoutMessage),{name:callerAborted?'AbortError':'TimeoutError'});
    }
    const requestPromise=Promise.resolve().then(()=>originalRequest(remote,method,body,headers,controller.signal));
    requestPromise.catch(()=>{});
    try{return await Promise.race([requestPromise,stopPromise]);}
    catch(error){
      const message=timedOut?timeoutMessage:String(error?.message||error);
      if(callerAborted||transport.__hummingRelayRetryUsed)throw error;
      let remoteUrl='';
      try{remoteUrl=new URL(remote?.href||remote).href;}catch{remoteUrl=String(remote||'');}
      const blockedHostFailure=WORKER_BLOCK_REASON.test(message);
      const relayConnectionFailure=RELAY_CONNECTION_FAILURE.test(message);
      if(!isPagesHost||settings.tor||!(timedOut||blockedHostFailure||relayConnectionFailure))throw error;
      try{
        logDiagnostic('transport relay retry',remoteUrl+' — '+message);
        const kind=blockedHostFailure?'blocked':relayConnectionFailure?'relay':'timeout';
        const recovered=await recoverTransportRequestFailure(kind,remoteUrl);
        const next=v2Controller?.transport;
        if(recovered&&next&&next!==transport&&typeof next.request==='function'){
          next.__hummingRelayRetryUsed=true;
          return await next.request(remote,method,body,headers,signal);
        }
      }catch(retryError){logDiagnostic('transport relay retry failed',retryError?.message||retryError);}
      throw error;
    }finally{cleanup();}
  };
  transport.__hummingRelayRetry=true;
  return transport;
}
async function createV2Transport(name,url,stable){
  const root=stable
    ?(name==='libcurl'?'/v2-stable-libcurl':'/v2-stable-epoxy')
    :(name==='libcurl'?'/v2-libcurl':'/v2-epoxy');
  const {default:Transport}=await import(runtimeAsset(appPath(root+'/index.mjs')));
  const transportOptions={wisp:url,logger:(type,text)=>{if(type==='error')logDiagnostic('transport error',String(text));else if(type==='warn')logDiagnostic('transport warning',String(text));}};
  // Set the Wisp protocol explicitly for the configured HummingProxy relay.
  // Epoxy's Wisp v2 handshake requests a random WebSocket subprotocol. Anura
  // and the HummingProxy Worker echo it; Mercury, FreeWISP and the other public
  // relays do not, so the browser rejects that handshake. Use Wisp v1 on them.
  if(name==='epoxy'&&isPagesHost&&url===staticWisp){
    const relayEchoesWispV2=isWorkerRelay(url)||url===EXTERNAL_WISP_RELAYS[0].url;
    const epoxyWispProtocol=staticWispProtocol===2&&relayEchoesWispV2?2:1;
    transportOptions.wisp_v2=epoxyWispProtocol===2;
    logDiagnostic('Epoxy Wisp protocol','Using Wisp v'+epoxyWispProtocol+' for the selected relay');
  }
  return wrapTransportRequestForFailover(await initializeTransportInstance(new Transport(transportOptions),name));
}
async function selectV2Transport(name,url,stable){
  try{
    return {transport:await createV2Transport(name,url,stable),name};
  }catch(error){
    const alternative=name==='libcurl'?'epoxy':'libcurl';
    const reason=String(error?.message||error);
    logDiagnostic(name+' transport initialization failed',reason+'; trying '+alternative);
    try{
      const transport=await createV2Transport(alternative,url,stable);
      settings.transport=alternative;
      persist();
      if($('transport'))$('transport').value=alternative;
      status(name+' unavailable · '+alternative+' fallback ready');
      return {transport,name:alternative};
    }catch(fallbackError){
      throw new Error(name+' transport failed: '+reason+'. '+alternative+' fallback failed: '+String(fallbackError?.message||fallbackError));
    }
  }
}
async function switchTransport(){
  if(settings.tor&&!torEndpoint)throw Error('Tor is not available on this server');
  const {name,url}=runtimeEngine==='static'&&!settings.tor?{name:settings.transport,url:staticWisp}:route();
  const key=name+'|'+url;
  if(activeTransport===key)return;
  status('Connecting…');
  if(runtimeEngine==='2'||runtimeEngine==='2-stable'){
    if(!v2Controller)throw Error('Scramjet 2 is not initialized');
    const stable=runtimeEngine==='2-stable';
    const selected=await selectV2Transport(name,url,stable);
    v2Controller.setTransport(selected.transport);
    activeTransport=selected.name+'|'+url;
    if(isPagesHost&&!settings.tor)console.info('[HummingProxy] Active relay',url,'·',selected.name+' transport');
    status(settings.tor?'Tor route selected':selected.name+' ready');
    return;
  }
  if(runtimeEngine==='static'){
    try {
      await mux.setTransport(appPath('/static/transport/'+name+'.mjs'),[{wisp:url}]);
    } catch(error) {
      logDiagnostic('static transport error',error.message||error);
      if(name!=='libcurl') {
        await mux.setTransport(appPath('/static/transport/libcurl.mjs'),[{wisp:url}]);
        status('Static Scramjet: libcurl fallback connected');
      } else throw error;
    }
  }else if(name==='libcurl')await mux.setTransport(runtimeAsset(appPath('/libcurl/index.mjs')),[{websocket:url}]);
  else await mux.setTransport(runtimeAsset(appPath('/epoxy/index.mjs')),[{wisp:url}]);
  activeTransport=key;
  status(settings.tor?'Tor route selected':name+' ready');
}
let transportRebuildPromise=null;
function rebuildActiveTransport(){
  if(transportRebuildPromise)return transportRebuildPromise;
  transportRebuildPromise=(async()=>{
    try{
      activeTransport='';
      await switchTransport();
      logDiagnostic('transport rebuilt',route().name+' · '+route().url);
      return true;
    }catch(error){
      logDiagnostic('transport rebuild failed',error?.message||error);
      return false;
    }
  })();
  transportRebuildPromise.then(()=>{transportRebuildPromise=null;},()=>{transportRebuildPromise=null;});
  return transportRebuildPromise;
}
async function recoverTransportRequestFailure(kind,remoteUrl){
  const canSwitchRelay=settings.relayFallback!==false;
  if(kind==='blocked'){
    if(canSwitchRelay&&await recoverWispRelayForBlockedHost(staticWisp,remoteUrl))return true;
    return rebuildActiveTransport();
  }
  if(kind==='timeout'&&isWorkerRelay(staticWisp)&&canSwitchRelay){
    if(await recoverWispRelayForBlockedHost(staticWisp,remoteUrl))return true;
  }
  const measured=await measureStaticWispRelay(staticWisp,2200);
  relayProbeAt=Date.now();relayProbeUrl=staticWisp;relayProbeOk=Boolean(measured);
  if(measured)return rebuildActiveTransport();
  logDiagnostic('Wisp relay unreachable','transport retry · '+staticWisp);
  if(canSwitchRelay&&await recoverWispRelayAfterDisconnect(staticWisp))return true;
  return rebuildActiveTransport();
}
function currentTab(){return tabs.find(t=>t.id===current);}
function recordTabHistory(tab,url){
  if(!tab||!url||tab.history[tab.index]===url)return;
  const next=tab.history.slice(0,tab.index+1);
  next.push(url);
  if(next.length>25)next.splice(0,next.length-25);
  tab.history=next;
  tab.index=next.length-1;
}
function shortTitle(url){try{return new URL(url).hostname.replace(/^www\./,'');}catch{return 'New tab';}}
let suppressGalaxyClickId=null;
let suppressGalaxyClickUntil=0;
function makeGalaxyTabCorner(side){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('class','bottom-'+side);
  svg.setAttribute('viewBox','0 0 15 15');
  svg.setAttribute('aria-hidden','true');
  const path=document.createElementNS('http://www.w3.org/2000/svg','path');
  path.setAttribute('d','M0 0V15H15A15 15 0 0 1 0 0Z');
  svg.append(path);
  return svg;
}
function beginGalaxyTabDrag(event,item){
  if(event.button!==0||event.target.closest('.tab-close'))return;
  const tabId=Number(item.dataset.tabId);
  if(!Number.isInteger(tabId))return;
  const pointerId=event.pointerId,startX=event.clientX;
  let dragging=false,finished=false;
  const move=moveEvent=>{
    if(moveEvent.pointerId!==pointerId)return;
    if(!dragging&&Math.abs(moveEvent.clientX-startX)<4)return;
    moveEvent.preventDefault();
    const host=$('tabStrip');
    if(!host)return;
    let movingNode=host.querySelector('.tab[data-tab-id="'+tabId+'"]');
    if(!movingNode)return;
    if(!dragging){dragging=true;activate(tabId);movingNode=host.querySelector('.tab[data-tab-id="'+tabId+'"]')||movingNode;movingNode.classList.add('is-dragging');}
    const nodes=[...host.querySelectorAll(':scope > .tab[data-tab-id]')];
    const fromIndex=tabs.findIndex(tab=>tab.id===tabId);
    if(fromIndex<0)return;
    let toIndex=nodes.findIndex(node=>node!==movingNode&&moveEvent.clientX<node.getBoundingClientRect().left+node.getBoundingClientRect().width/2);
    if(toIndex<0)toIndex=nodes.length;
    if(toIndex>fromIndex)toIndex--;
    toIndex=Math.max(0,Math.min(toIndex,tabs.length-1));
    if(toIndex!==fromIndex){
      const [movingTab]=tabs.splice(fromIndex,1);
      tabs.splice(toIndex,0,movingTab);
      drawTabs();
      movingNode=host.querySelector('.tab[data-tab-id="'+tabId+'"]');
      movingNode?.classList.add('is-dragging');
    }
  };
  const finish=finishEvent=>{
    if(finished||(finishEvent?.pointerId!==undefined&&finishEvent.pointerId!==pointerId))return;
    finished=true;
    document.removeEventListener('pointermove',move);
    document.removeEventListener('pointerup',finish);
    document.removeEventListener('pointercancel',finish);
    $('tabStrip')?.querySelector('.tab[data-tab-id="'+tabId+'"]')?.classList.remove('is-dragging');
    if(dragging){suppressGalaxyClickId=tabId;suppressGalaxyClickUntil=Date.now()+350;saveData();}
  };
  document.addEventListener('pointermove',move,{passive:false});
  document.addEventListener('pointerup',finish);
  document.addEventListener('pointercancel',finish);
}
function makeTab(data={}){
  const tab={id:++seq,key:typeof data.key==='string'?data.key:'',url:typeof data.url==='string'?data.url:'',title:data.title||shortTitle(data.url||''),icon:typeof data.icon==='string'?(popupDestination(data.icon,data.url||location.href)||''):'',history:Array.isArray(data.history)?data.history.slice(-25):[],index:Number.isInteger(data.index)?data.index:-1,scrollMemory:{},hostHistoryMode:'push',pendingScrollRestore:null,frame:null,busy:false,muted:data.muted===true,audioContexts:null};
  tabs.push(tab);return tab;
}
function drawTabs(){
  const host=$('tabStrip');
  const newTabButton=$('newTab');
  if(!host)return;
  host.dataset.tabCount=String(tabs.length);
  const syncTabDensity=()=>{
    const stripWidth=host.clientWidth;
    if(!stripWidth)return;
    const addWidth=newTabButton?.offsetWidth||34;
    const gaps=Math.max(0,tabs.length)*2;
    const perTab=Math.max(0,stripWidth-addWidth-gaps-8)/Math.max(1,tabs.length);
    const density=perTab<=34?'icons':perTab<=125?'compact':'normal';
    if(host.dataset.tabDensity!==density)host.dataset.tabDensity=density;
  };
  syncTabDensity();
  if(!host._tabDensityObserver&&typeof ResizeObserver!=='undefined'){
    host._tabDensityObserver=new ResizeObserver(syncTabDensity);
    host._tabDensityObserver.observe(host);
  }
  const existing=new Map([...host.querySelectorAll(':scope > .tab[data-tab-id]')].map(node=>[Number(node.dataset.tabId),node]));
  tabs.forEach((tab,index)=>{
    let item=existing.get(tab.id);
    if(!item){
      item=document.createElement('div');item.className='tab';item.dataset.tabId=String(tab.id);
      const pick=document.createElement('button');pick.type='button';pick.className='tab-pick';
      const icon=document.createElement('span');icon.className='tab-site-icon';
      const caption=document.createElement('span');caption.className='tab-caption';
      pick.append(icon,caption);pick.onclick=event=>{event.preventDefault();event.stopPropagation();const id=Number(item.dataset.tabId);if(suppressGalaxyClickId===id&&Date.now()<suppressGalaxyClickUntil){suppressGalaxyClickId=null;return;}activate(id);};
      const close=document.createElement('button');close.type='button';close.className='tab-close';close.title='Close tab';
      const closeMark=document.createElement('span');closeMark.className='tab-close-mark';closeMark.setAttribute('aria-hidden','true');closeMark.textContent='×';
      close.append(closeMark);close.onclick=event=>{event.preventDefault();event.stopPropagation();closeTab(Number(item.dataset.tabId));};
      const pill=document.createElement('div');pill.className='galaxy-pill';pill.append(pick,close);
      item.append(pill,makeGalaxyTabCorner('left'),makeGalaxyTabCorner('right'));
      item._pick=pick;item._icon=icon;item._caption=caption;item._close=close;item._pill=pill;
      item.addEventListener('pointerdown',event=>beginGalaxyTabDrag(event,item));

    }
    existing.delete(tab.id);
    item.dataset.tabId=String(tab.id);
    item.classList.toggle('active',tab.id===current);
    item._pick.title=[tab.title||'New tab',tab.url].filter(Boolean).join('\n');
    item._caption.textContent=tab.title||'New tab';
    item._close.setAttribute('aria-label','Close '+(tab.title||'tab'));
    const fallbackIconUrl='https://upload.wikimedia.org/wikipedia/commons/7/74/Globe_icon_2014-06-26_22-09.png?utm_source=commons.wikimedia.org&utm_campaign=index&utm_content=original';
    const iconUrl=tab.icon||fallbackIconUrl;
    const currentImage=item._icon.querySelector('img');
    if(!currentImage||currentImage.dataset.iconSource!==iconUrl){
      const renderIcon=(source,isFallback=false)=>{
        const image=document.createElement('img');
        image.alt='';
        image.referrerPolicy='no-referrer';
        image.dataset.iconSource=source;
        image.onerror=()=>{
          if(!isFallback){
            renderIcon(fallbackIconUrl,true);
            return;
          }
          image.remove();
          if(!item._icon.childNodes.length)item._icon.textContent='▣';
        };
        item._icon.replaceChildren(image);
        image.src=source;
      };
      renderIcon(iconUrl,iconUrl===fallbackIconUrl);
    }
    const target=host.children[index];
    if(target!==item)host.insertBefore(item,target||newTabButton||null);
  });
  for(const stale of existing.values()){
    if(stale.classList.contains('is-closing'))continue;
    stale.classList.add('is-closing');
    stale._closeRemovalTimer=setTimeout(()=>{
      stale.remove();
      delete stale._closeRemovalTimer;
    },300);
  }
  if(newTabButton){host.append(newTabButton);newTabButton.disabled=false;}
}
function drawBookmarks(){
  $('bookmarkBar').classList.toggle('hidden',!settings.bookmarksVisible||bookmarks.length===0);
  $('showBookmarks').checked=settings.bookmarksVisible;
  const bar=$('bookmarkItems');bar.replaceChildren();
  bookmarks.forEach((mark,i)=>{
    const button=document.createElement('button');button.type='button';button.className='bookmark-link';button.textContent=mark.title||shortTitle(mark.url);button.title=mark.url;button.onclick=()=>navigate(mark.url);
    button.oncontextmenu=e=>{e.preventDefault();if(confirm('Remove this bookmark?')){bookmarks.splice(i,1);saveData();drawBookmarks();}};
    bar.append(button);
  });
  const bookmarkToggle=$('bookmarkToggle');
  const isBookmarked=bookmarks.some(b=>b.url===currentTab()?.url);
  bookmarkToggle.dataset.bookmarked=String(isBookmarked);
  bookmarkToggle.setAttribute('aria-pressed',String(isBookmarked));
  bookmarkToggle.title=isBookmarked?'Remove bookmark':'Bookmark this page';
}
let hostTabStateSignature='';
function notifyHostTabState(){
  if(!hummingOSHostMode||window.parent===window)return;
  const t=currentTab();if(!t)return;
  const payload={type:'humming-proxy-tab-state',key:t.key||'',url:t.url||'',title:t.title||'',icon:t.icon||'',busy:Boolean(t.busy),history:t.hostHistoryMode==='replace'?'replace':'push'};
  const signature=payload.key+'|'+payload.url+'|'+payload.title+'|'+payload.icon+'|'+payload.busy+'|'+payload.history;
  if(signature===hostTabStateSignature)return;
  hostTabStateSignature=signature;
  try{window.parent.postMessage(payload,'*');}catch{}
}
function updateUI(){
  const t=currentTab();$('browserAddress').value=t?.url||'';
  notifyHostTabState();
  $('back').disabled=!t||t.index<=0;
  $('forward').disabled=!t||t.index>=t.history.length-1;
  drawTabs();drawBookmarks();
}
function trimFrames(){
  const maxLive=hummingOSHostMode?8:3;
  const live=tabs.filter(t=>t.frame?.frame?.isConnected);
  if(live.length<=maxLive)return;
  for(const tab of live){
    if(tab.id===current)continue;
    dropFrame(tab);
    if(tabs.filter(t=>t.frame?.frame?.isConnected).length<=maxLive)break;
  }
}
function activate(id){
  const tab=tabs.find(t=>t.id===id);if(!tab)return;
  current=id;
  if(tab.frame?.frame&&!tab.frame.frame.isConnected)$('frameHost').append(tab.frame.frame);
  tabs.forEach(t=>{if(t.frame){t.frame.frame.classList.toggle('hidden',t.id!==id);t.frame.frame.style.pointerEvents=t.id===id?'auto':'none';}});
  $('home').classList.add('hidden');$('home').style.setProperty('display','none','important');$('home').style.setProperty('display','none','important');$('browser').classList.remove('hidden');
  $('homeBtnTop')?.closest('.top-button-container')?.classList.add('hidden');
  $('emptyTab').classList.toggle('hidden',!!(tab.url||tab.frame));
  updateUI();saveData();
  if(tab.url&&!tab.frame&&ready)navigate(tab.url,false);
  trimFrames();
}
function createTab(url=''){
  releaseHeldTabWidths();
  $('tabStrip')?.removeAttribute('data-expanded-after-close');
  const tab=makeTab();activate(tab.id);if(url)navigate(url);else $('emptyTabAddress').focus();
  return tab;
}
function closeTab(id){
  const idx=tabs.findIndex(tab=>tab.id===id);
  if(idx<0)return;
  rememberClosedTab(tabs[idx]);
  if(settings.tabLayout==='top')$('tabStrip')?.setAttribute('data-expanded-after-close','true');
  holdTabWidthsAfterClose(id);
  const [tab]=tabs.splice(idx,1);
  if(tab.metadataObserver){tab.metadataObserver.disconnect();tab.metadataObserver=null;}
  releaseTabAudio(tab);
  if(tab.frame){dropFrame(tab);tab.frame=null;}
  if(tabs.length===0){
    current=null;
    home();
    updateUI();
    saveData();
    return;
  }
  if(id===current){
    const next=tabs[Math.min(idx,tabs.length-1)];
    current=next.id;
    activate(current);
  }else{
    updateUI();
    saveData();
  }
}
function saveRecentlyClosedTabs(){if(hummingOSHostMode)return;try{localStorage.setItem('hummingproxy-recently-closed-tabs-v1',JSON.stringify(recentlyClosedTabs.slice(-20)));}catch{}}
function rememberClosedTab(tab){
  if(!tab)return;
  recentlyClosedTabs.push({url:tab.url||'',title:tab.title||'New tab',icon:tab.icon||'',history:settings.historyEnabled?tab.history.slice(-25):[],index:settings.historyEnabled?tab.index:-1});
  if(recentlyClosedTabs.length>20)recentlyClosedTabs.shift();
  saveRecentlyClosedTabs();
}
function restoreRecentlyClosedTab(){
  const saved=recentlyClosedTabs.pop();
  if(!saved){status('No recently closed tab to restore.');return false;}
  saveRecentlyClosedTabs();
  const tab=makeTab(saved);current=tab.id;activate(tab.id);
  status('Restored '+(tab.title||shortTitle(tab.url)));
  return true;
}
function handleHummingProxyShortcut(event){
  if(event.defaultPrevented||event.isComposing)return;
  const key=String(event.key||'').toLowerCase();
  const modified=event.ctrlKey||event.metaKey;
  if(event.altKey&&(key==='arrowleft'||key==='arrowright')){
    event.preventDefault();event.stopPropagation();event.stopImmediatePropagation();
    const button=$(key==='arrowleft'?'back':'forward');button?.click();return;
  }
  if(!modified&&key!=='f5'&&key!=='f12')return;
  if(key==='t'){
    event.preventDefault();event.stopPropagation();event.stopImmediatePropagation();
    if(event.shiftKey)restoreRecentlyClosedTab();else createTab();
    return;
  }
  if(key==='w'){
    event.preventDefault();event.stopPropagation();event.stopImmediatePropagation();
    const tab=currentTab();if(tab)closeTab(tab.id);return;
  }
  if(key==='l'){
    event.preventDefault();event.stopPropagation();event.stopImmediatePropagation();
    const field=$('browserAddress');field?.focus({preventScroll:true});field?.select();return;
  }
  if(key==='r'||key==='f5'){
    event.preventDefault();event.stopPropagation();event.stopImmediatePropagation();
    $('reload')?.click();return;
  }
  if(key==='tab'){
    event.preventDefault();event.stopPropagation();event.stopImmediatePropagation();
    const picks=[...document.querySelectorAll('#tabStrip .tab .tab-pick')];
    if(picks.length){const currentIndex=picks.findIndex(button=>button.closest('.tab')?.classList.contains('active'));const step=event.shiftKey?-1:1;picks[(currentIndex+step+picks.length)%picks.length].click();}
    return;
  }
  if(!modified&&key!=='f12')return;
  const blocked=new Set(['n','p','s','h','j','d','o','u','f','g','e','i','+','=','-','0']);
  if(blocked.has(key)||key==='f12'){
    event.preventDefault();event.stopPropagation();event.stopImmediatePropagation();return;
  }
}

if(appRoot)appRoot.addEventListener('keydown',handleHummingProxyShortcut,true);
function installProxyFrameShortcuts(tab){
  try{applyTabMute(tab);}catch{}
  try{
    const doc=tab?.frame?.frame?.contentDocument;
    if(!doc||doc.__hummingProxyShortcuts)return;
    doc.__hummingProxyShortcuts=true;
    doc.addEventListener('keydown',handleHummingProxyShortcut,true);
  }catch{}
}
const hummingMutedMedia=new WeakMap();
function muteMediaForTab(tab,el){
  if(!el||el.nodeType!==1)return;
  if(tab?.muted){
    if(!hummingMutedMedia.has(el))hummingMutedMedia.set(el,el.muted===true);
    if(!el.muted){try{el.muted=true;}catch{}}
  }else if(hummingMutedMedia.has(el)){
    const previous=hummingMutedMedia.get(el);hummingMutedMedia.delete(el);
    try{el.muted=Boolean(previous);}catch{}
  }
}
function setAudioContextsMuted(tab,muted){
  if(!tab?.audioContexts)return;
  for(const ctx of [...tab.audioContexts]){
    try{
      if(ctx.state==='closed'){tab.audioContexts.delete(ctx);continue;}
      if(muted){
        if(ctx.state==='running'){ctx.__hummingMuteSuspended=true;const pending=ctx.suspend();if(pending?.catch)pending.catch(()=>{});}
      }else if(ctx.__hummingMuteSuspended){
        delete ctx.__hummingMuteSuspended;
        if(ctx.state==='suspended'){const pending=ctx.resume();if(pending?.catch)pending.catch(()=>{});}
      }
    }catch{}
  }
}
function wrapTabAudioContext(tab,win){
  if(!win)return;
  try{
    if(win.__hummingMuteAudioContext)return;
    const Native=win.AudioContext||win.webkitAudioContext;
    if(typeof Native!=='function')return;
    win.__hummingMuteAudioContext=true;
    function HummingMutedAudioContext(...args){
      const ctx=new Native(...args);
      if(!tab.audioContexts)tab.audioContexts=new Set();
      tab.audioContexts.add(ctx);
      const enforce=()=>{
        try{
          if(ctx.state==='closed'){tab.audioContexts?.delete(ctx);return;}
          if(tab.muted&&ctx.state==='running'){ctx.__hummingMuteSuspended=true;const pending=ctx.suspend();if(pending?.catch)pending.catch(()=>{});}
        }catch{}
      };
      try{ctx.addEventListener?.('statechange',enforce);}catch{}
      enforce();
      return ctx;
    }
    HummingMutedAudioContext.prototype=Native.prototype;
    try{Object.setPrototypeOf(HummingMutedAudioContext,Native);}catch{}
    try{win.AudioContext=HummingMutedAudioContext;}catch{}
    try{win.webkitAudioContext=HummingMutedAudioContext;}catch{}
  }catch{}
}
function installTabAudioGuard(tab,doc){
  if(!doc||!doc.documentElement||doc.__hummingMuteGuard)return;
  try{
    doc.__hummingMuteGuard=true;
    const onMediaEvent=event=>{
      if(!tab?.muted)return;
      const el=event.target;
      if(el&&(el.tagName==='AUDIO'||el.tagName==='VIDEO'))muteMediaForTab(tab,el);
    };
    doc.addEventListener('play',onMediaEvent,true);
    doc.addEventListener('volumechange',onMediaEvent,true);
    wrapTabAudioContext(tab,doc.defaultView);
    const Observer=doc.defaultView?.MutationObserver||MutationObserver;
    const observer=new Observer(()=>{try{refreshTabAudio(tab);}catch{}});
    observer.observe(doc.documentElement,{childList:true,subtree:true});
    doc.__hummingMuteObserver=observer;
  }catch{}
}
function refreshTabAudio(tab){
  const root=tab?.frame?.frame?.contentDocument;
  if(!root)return;
  const seen=new Set();
  const walk=doc=>{
    if(!doc||seen.has(doc)||!doc.documentElement)return;
    seen.add(doc);
    installTabAudioGuard(tab,doc);
    try{doc.querySelectorAll('audio,video').forEach(el=>muteMediaForTab(tab,el));}catch{}
    let frames=[];
    try{frames=[...doc.querySelectorAll('iframe,frame')];}catch{}
    for(const frame of frames){
      let child=null;
      try{child=frame.contentDocument;}catch{}
      if(child&&child.documentElement)walk(child);
      if(!frame.__hummingMuteLoad){
        frame.__hummingMuteLoad=true;
        try{frame.addEventListener('load',()=>{try{refreshTabAudio(tab);}catch{}});}catch{}
      }
    }
  };
  walk(root);
}
function applyTabMute(tab){
  if(!tab||!tab.frame?.frame)return false;
  try{refreshTabAudio(tab);}catch{}
  try{setAudioContextsMuted(tab,tab.muted===true);}catch{}
  return true;
}
function releaseTabAudio(tab){
  if(!tab)return;
  try{
    if(tab.audioContexts){for(const ctx of [...tab.audioContexts]){try{ctx.close?.();}catch{}}tab.audioContexts.clear();}
  }catch{}
}
function ads(tab){
  if(!settings.adblock||!tab?.frame)return;
  try{
    const doc=tab.frame.frame.contentDocument;
    if(!doc||doc.getElementById('humming-cosmetic-filter'))return;
    const style=doc.createElement('style');style.id='humming-cosmetic-filter';style.textContent='[id="google_ads_iframe"],[data-ad-slot],.adsbygoogle,[id^="div-gpt-ad"]{display:none!important}';doc.head?.append(style);
  }catch{}
}
function refreshTabMetadata(tab){
  if(!tab?.frame?.frame)return;
  let doc;
  try{doc=tab.frame.frame.contentDocument||tab.frame.frame.contentWindow?.document;}catch{return;}
  if(!doc)return;
  let changed=false;
  try{
    const raw=(doc.title||'').trim().slice(0,110);
    if(raw && !/^\{[\s\S]*\}$/.test(raw) && raw!==tab.title){tab.title=raw;changed=true;}
    const link=doc.querySelector('link[rel~="icon"],link[rel="shortcut icon"],link[rel~="apple-touch-icon"]');
    const rawIcon=link?.getAttribute('href')||link?.href||'';
    // A proxied empty data URL (for example example.com's data:, icon) is not a real icon.
    const usableRawIcon=rawIcon&&!/\/data:(?:,|;|$)/i.test(rawIcon)?rawIcon:'';
    let next='';
    const pageUrl=popupDestination(tab.url,location.href)||tab.url||doc.baseURI;
    if(usableRawIcon){
      // Resolve relative icons against the original destination, not Scramjet's
      // rewritten frame URL. Unwrap absolute proxy URLs when Scramjet rewrites them.
      if(/^(data:image\/|blob:)/i.test(usableRawIcon))next=usableRawIcon;
      else{
        const resolved=new URL(usableRawIcon,pageUrl).href;
        next=popupDestination(resolved,doc.baseURI)||resolved;
      }
      if(/^data:(?!image\/)/i.test(next))next='';
    }
    // Only try the conventional root favicon when the page declares no icon.
    if(!usableRawIcon&&pageUrl){
      try{next=new URL('/favicon.ico',pageUrl).href;}catch{}
    }
    // Do not erase a previously found working icon just because a page temporarily
    // removes/rebuilds its <link rel="icon"> during navigation.
    if(next&&next!==tab.icon){tab.icon=next;changed=true;}
  }catch(e){logDiagnostic('metadata error',e.message||e);}
  if(changed){if(tab.id===current)updateUI();else drawTabs();saveData();}
}
function monitorTabMetadata(tab){
  refreshTabMetadata(tab);
  try{
    const doc=tab.frame.frame.contentDocument;
    if(!doc)return;
    if(tab.metadataObserver)tab.metadataObserver.disconnect();
    const isMetadataNode=node=>{
      if(!node||node.nodeType!==1)return false;
      if(node.tagName==='TITLE')return true;
      if(node.tagName==='LINK'&&/(^|\s)(icon|shortcut icon)(\s|$)/i.test(node.rel||''))return true;
      return Boolean(node.querySelector?.('title,link[rel~="icon"],link[rel="shortcut icon"]'));
    };
    const observer=new MutationObserver(records=>{
      const relevant=records.some(record=>{
        if(record.type==='characterData')return record.target?.parentElement?.tagName==='TITLE';
        if(record.type==='attributes')return isMetadataNode(record.target);
        if(record.type==='childList')return [...record.addedNodes,...record.removedNodes].some(isMetadataNode);
        return false;
      });
      if(relevant)refreshTabMetadata(tab);
    });
    observer.observe(doc.head||doc.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['href','rel']});
    tab.metadataObserver=observer;
  }catch{}
}
function dropFrame(tab){
  tab.metadataObserver?.disconnect();tab.metadataObserver=null;
  // Keep the Scramjet Frame object and its registered route. Only detach the
  // iframe element to pause its document; reattach the same frame on tab return.
  if(tab.frame?.frame?.isConnected)tab.frame.frame.remove();
}
async function inspectScramjetDatabase(){
  storageRepair='checking $scramjet without modifying it';
  if(!('indexedDB' in window)){storageRepair='IndexedDB unavailable';return;}
  await new Promise(resolve=>{
    let done=false,request;
    const finish=value=>{if(done)return;done=true;clearTimeout(timer);storageRepair=value;logDiagnostic('storage inspection',value);resolve();};
    const timer=setTimeout(()=>finish('inspection blocked or unavailable after 3 seconds'),3000);
    try{
      request=indexedDB.open('__scramjet_controller');
      request.onsuccess=()=>{const db=request.result;const stores=[...db.objectStoreNames];const version=db.version;db.close();finish('database version '+version+'; stores: '+(stores.join(', ')||'(none)'));};
      request.onerror=()=>finish('inspection error: '+(request.error?.message||'unknown'));
      request.onblocked=()=>logDiagnostic('storage inspection blocked','existing database connection');
    }catch(error){finish('inspection unavailable: '+(error.message||error));}
  });
}

function popupDestination(value,base){
  try{
    const destination=new URL(String(value||''),base||location.href);
    if(!['http:','https:'].includes(destination.protocol))return '';
    if(destination.origin===location.origin){
      const pathname=destination.pathname;
      for(const prefix of [appPath('/static/scramjet/'),appPath('/v2/p/'),appPath('/v2-stable/p/'),appPath('/service/')]){
        if(pathname.startsWith(prefix)){
          const rest=pathname.slice(prefix.length).replace(/^\/+/, '');
          const match=rest.match(/(https?%3A%2F%2F.+)$/i);
          if(match){
            let original='';
            try{original=decodeURIComponent(match[1]);}catch{original='';}
            if(/^https?:\/\//i.test(original)){
              const resolved=new URL(original);
              for(const [key,val] of destination.searchParams){
                if(key.startsWith('$'))continue;
                if(!resolved.searchParams.has(key))resolved.searchParams.set(key,val);
              }
              if(destination.hash)resolved.hash=destination.hash;
              return resolved.href;
            }
          }
        }
      }
    }
    return destination.href;
  }catch{return '';}
}
function sameDocumentLink(destination,current){
  try{
    const next=new URL(destination),cur=current?new URL(current):null;
    return Boolean(cur&&next.origin===cur.origin&&next.pathname===cur.pathname&&next.search===cur.search);
  }catch{return false;}
}
function googleRedirectDestination(value){
  try{
    const url=new URL(String(value||''));
    if(!/(^|\.)google\.com$/i.test(url.hostname))return '';
    const direct=url.searchParams.get('q')||url.searchParams.get('url')||'';
    if(/^https?:\/\//i.test(direct))return direct;
  }catch{}
  return '';
}
function isGoogleGoto(value,base){
  try{
    const url=new URL(String(value||''),base||location.href);
    return /(^|\.)google\.com$/i.test(url.hostname)&&/^\/goto\/?$/i.test(url.pathname)&&Boolean(url.searchParams.get('url'));
  }catch{return false;}
}
function responseLocation(response){
  let location=response?.headers?.get?.('location')||'';
  if(location)return location;
  const raw=response?.rawHeaders;
  if(Array.isArray(raw)){
    for(const entry of raw){
      if(Array.isArray(entry)&&String(entry[0]||'').toLowerCase()==='location')return String(entry[1]||'');
      if(typeof entry==='string'){
        const match=entry.match(/^location\s*:\s*(.+)$/i);
        if(match)return match[1].trim();
      }
    }
  }
  return '';
}
async function resolveGoogleGoto(frameWindow,gotoUrl){
  if(typeof frameWindow?.fetch!=='function')throw Error('Google result frame does not support fetch');
  // GET is required here: Google may answer HEAD without a Location header.
  // Keep the redirect manual so the real destination remains in Location.
  const response=await frameWindow.fetch(gotoUrl,{
    method:'GET',
    redirect:'manual',
    credentials:'include',
    cache:'no-store'
  });
  const location=responseLocation(response);
  if(location){
    const target=new URL(location,gotoUrl);
    if(['http:','https:'].includes(target.protocol)&&!isGoogleGoto(target.href))return target.href;
  }
  // Some transport builds follow a redirect even when manual mode was requested.
  // In that case, the final response URL is still useful.
  if(response.redirected&&response.url){
    const finalUrl=popupDestination(response.url,gotoUrl);
    if(finalUrl&&/^https?:/i.test(finalUrl)&&!isGoogleGoto(finalUrl))return finalUrl;
  }
  // Browsers hide the Location header of a manual redirect behind an opaque
  // response. Follow the redirect with a GET instead: the final response URL
  // and body still show the real destination and whether the worker relay
  // could not reach it.
  const followGoto=()=>frameWindow.fetch(gotoUrl,{method:'GET',redirect:'follow',credentials:'include',cache:'no-store'});
  const finalGotoTarget=async(followed,rememberHost=false)=>{
    const finalUrl=popupDestination(followed?.url||'',gotoUrl);
    if(!finalUrl||!['http:','https:'].includes(new URL(finalUrl).protocol)||isGoogleGoto(finalUrl))return '';
    if(rememberHost)rememberWorkerBlockedHost(finalUrl);
    const failed=/SSL connect error|error code \d+|tls handshake|handshake failure|unreachable/i;
    let blocked=false,blockedBody='';
    if(followed.status>=500||!followed.ok){
      try{blockedBody=(await followed.clone().text()).slice(0,600);}catch{}
      blocked=/Internal Service Worker Error/i.test(blockedBody)||failed.test(blockedBody);
    }
    if(blocked){
      if(isWorkerRelay(staticWisp))logDiagnostic('Google /goto target blocked on worker relay',finalUrl);
      try{await recoverWispRelayForBlockedHost(staticWisp,finalUrl);}catch(error){logDiagnostic('Google /goto relay fallback failed',error?.message||error);}
    }
    return finalUrl;
  };
  try{
    const followed=await followGoto();
    const target=await finalGotoTarget(followed);
    if(target){logDiagnostic('Google /goto followed',target);return target;}
  }catch(followError){
    const message=String(followError?.message||followError);
    logDiagnostic('Google /goto follow failed',message);
    if(WORKER_BLOCK_REASON.test(message)){
      try{
        if(await recoverWispRelayForBlockedHost(staticWisp)){
          const target=await finalGotoTarget(await followGoto(),true);
          if(target){logDiagnostic('Google /goto followed after relay fallback',target);return target;}
        }
      }catch(retryError){logDiagnostic('Google /goto follow retry failed',retryError?.message||retryError);}
    }
  }
  logDiagnostic('Google /goto response',JSON.stringify({
    status:response.status||0,
    type:response.type||'unknown',
    redirected:response.redirected===true,
    hasLocation:Boolean(location),
    url:response.url||''
  }));
  throw Error('Google /goto returned HTTP '+(response.status||'opaque')+' without a usable Location header');
}
async function followGoogleGoto(tab,frameWindow,gotoUrl){
  try{
    if(tab.id===current)status('Resolving Google result…');
    const target=await resolveGoogleGoto(frameWindow,gotoUrl);
    logDiagnostic('Google /goto resolved',target);
    if(tab.id!==current)return;
    activate(tab.id);
    void navigate(target,false,0,{history:'push'});
  }catch(error){
    logDiagnostic('Google /goto resolution failed',error?.message||error);
    if(tab.id!==current)return;
    status('Google did not provide a redirect destination; trying the original result link.');
    activate(tab.id);
    void navigate(gotoUrl,false,0,{history:'push'});
  }
}
function hummingWebTabHost(){
  try{return typeof window.parent?.HummingWebOpenTab==='function'?window.parent:null;}catch{return null;}
}
function hummingWebParent(){
  try{
    const parent=window.parent;
    if(!parent||parent===window)return null;
    const doc=parent.document;
    if(doc&&doc.getElementById('tabsContainer')&&doc.getElementById('newTabBtn')&&doc.getElementById('omniboxInput'))return parent;
  }catch{}
  return null;
}
function openProxyPopup(value,base){
  const destination=popupDestination(value,base||location.href);
  const host=hummingWebTabHost();
  if(host){
    try{
      const handle=host.HummingWebOpenTab(destination||'');
      if(handle)return handle;
    }catch{}
  }
  const parent=hummingWebParent();
  if(parent){
    try{
      const pdoc=parent.document;
      const setUrl=url=>{
        const text=String(url==null?'':url).trim();
        if(!text)return;
        const input=pdoc.getElementById('omniboxInput');
        if(!input)return;
        input.value=text;
        input.dispatchEvent(new parent.Event('input',{bubbles:true}));
        input.dispatchEvent(new parent.KeyboardEvent('keydown',{key:'Enter',code:'Enter',keyCode:13,which:13,bubbles:true,cancelable:true}));
      };
      pdoc.getElementById('newTabBtn')?.click();
      setUrl(destination);
      const locationFacade={};
      Object.defineProperties(locationFacade,{
        href:{get:()=>destination||'',set:setUrl},
        assign:{value:setUrl},
        replace:{value:setUrl},
        reload:{value:()=>{}}
      });
      const handle={focus(){},close(){},postMessage(){}};
      Object.defineProperty(handle,'location',{get:()=>locationFacade,set:setUrl});
      return handle;
    }catch{}
  }
  if(proxyOnlyMode()){
    const target=appPath('/')+(destination?'?open='+encodeURIComponent(destination):'?popup=1');
    const popup=window.open(target,'_blank');
    if(popup){try{popup.opener=null;}catch{};return popup;}
    if(destination){status('Pop-up blocked; opening the link in this page instead.');void navigate(destination);}
    return null;
  }
  const tab=createTab(destination||'');
  if(!tab)return null;
  const locationFacade={};
  const go=value=>{
    const next=popupDestination(value,tab.url||base||location.href);
    if(next){activate(tab.id);void navigate(next,false);}
  };
  Object.defineProperties(locationFacade,{
    href:{get:()=>tab.url||'',set:go},
    assign:{value:go},
    replace:{value:go},
    reload:{value:()=>{if(tab.url){activate(tab.id);void navigate(tab.url,false);}}}
  });
  const handle={focus(){activate(tab.id);},close(){closeTab(tab.id);},postMessage(){}};
  Object.defineProperty(handle,'location',{get:()=>locationFacade,set:go});
  return handle;
}
async function saveProxiedDownload(tab,frameWindow,source,requestedName){
  const fallbackName=decodeURIComponent((String(source).split('/').pop()||'download').split('?')[0])||'download';
  if(tab?.id===current)status('Downloading '+(requestedName||fallbackName)+'…');
  try{
    if(typeof frameWindow?.fetch!=='function')throw Error('Page fetch is not available');
    const response=await frameWindow.fetch(source,{credentials:'include'});
    if(!response||!response.ok)throw Error('HTTP '+(response?.status||'request failed'));
    const blob=await response.blob();
    let name=requestedName||'';
    try{
      const disposition=response.headers?.get?.('content-disposition')||'';
      const match=disposition.match(/filename\*?=(?:UTF-8''|")?([^";]+)/i);
      if(match){const parsed=decodeURIComponent(match[1].replace(/"/g,'').trim());if(parsed)name=parsed;}
    }catch{}
    if(!name||/^(download|untitled)$/i.test(name))name=fallbackName;
    if(window.parent&&typeof window.parent.HummingWebDownloadBlob==='function'){
      window.parent.HummingWebDownloadBlob(name,blob,source);
    }else{
      const blobUrl=URL.createObjectURL(blob);
      const link=document.createElement('a');link.href=blobUrl;link.download=name;document.body.appendChild(link);link.click();link.remove();
      setTimeout(()=>URL.revokeObjectURL(blobUrl),15000);
    }
    if(tab?.id===current)status('Downloaded '+name);
  }catch(error){
    const message=String(error?.message||error);
    logDiagnostic('download failed',message+' · '+source);
    if(tab?.id===current)status('Download failed: '+message.slice(0,130));
  }
}
function installPopupHandling(tab){
  const frameWindow=tab.frame?.frame?.contentWindow;
  const doc=tab.frame?.frame?.contentDocument;
  if(!frameWindow||!doc?.documentElement)return;
  if(doc.documentElement.dataset.hummingPopupHook==='1')return;
  doc.documentElement.dataset.hummingPopupHook='1';
  const handleLink=event=>{
    if(event.defaultPrevented)return;
    if(event.type==='click'&&event.button!==0)return;
    if(event.type==='auxclick'&&event.button!==1)return;
    const path=typeof event.composedPath==='function'?event.composedPath():[];
    const anchor=path.find(node=>node?.tagName==='A'&&node.href)||event.target?.closest?.('a[href]');
    if(!anchor)return;
    if(anchor.hasAttribute('download')){
      event.preventDefault();
      event.stopImmediatePropagation();
      let source='',name='';
      try{
        source=popupDestination(anchor.href,doc.baseURI)||anchor.href;
        const fallback=decodeURIComponent((String(source).split('/').pop()||'download').split('?')[0]);
        name=anchor.getAttribute('download')||anchor.textContent.trim()||fallback||'download';
      }catch{}
      if(source)void saveProxiedDownload(tab,frameWindow,source,name);
      return;
    }
    const rawHref=anchor.getAttribute('href')||'';
    if(!rawHref||rawHref.startsWith('#')||/^\s*javascript:/i.test(rawHref))return;
    const target=(anchor.getAttribute('target')||doc.querySelector('base[target]')?.getAttribute('target')||'').toLowerCase();
    const wantsNewContext=(target&&target!=='_self')||event.ctrlKey||event.metaKey||event.shiftKey||event.type==='auxclick';
    const destination=popupDestination(anchor.href,doc.baseURI);
    if(!destination)return;
    if(isGoogleGoto(destination,doc.baseURI)){
      event.preventDefault();
      event.stopImmediatePropagation();
      if(wantsNewContext){
        void (async()=>{
          let target=destination;
          try{target=await resolveGoogleGoto(frameWindow,destination);}
          catch(error){logDiagnostic('Google /goto resolution failed',error?.message||error);}
          openProxyPopup(target,doc.baseURI);
        })();
      }else{
        void followGoogleGoto(tab,frameWindow,destination);
      }
      return;
    }
    const googleTarget=googleRedirectDestination(destination);
    if(!googleTarget&&sameDocumentLink(destination,tab.url))return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if(wantsNewContext){
      openProxyPopup(googleTarget||destination,doc.baseURI);
      return;
    }
    activate(tab.id);
    void navigate(googleTarget||destination,true);
  };
  frameWindow.addEventListener('click',handleLink,true);
  frameWindow.addEventListener('auxclick',handleLink,true);
  const routedOpen=url=>openProxyPopup(url==null?'':String(url),doc.baseURI);
  try{Object.defineProperty(frameWindow,'open',{configurable:true,writable:true,value:routedOpen});}
  catch{try{frameWindow.open=routedOpen;}catch{}}
}
function handleFrameUrlChange(tab,value){
  let url='';
  try{
    const candidate=value?.href||value||'';
    const destination=new URL(String(candidate),location.href);
    if(!['http:','https:'].includes(destination.protocol))return;
    url=destination.href;
  }catch{return;}
  if(!tab||tab.url===url)return;
  tab.url=url;
  tab.title=shortTitle(url);
  tab.icon='';
  // A URL change while the tab is still loading is a redirect: replace the
  // current history entry instead of adding the intermediate address.
  tab.hostHistoryMode=tab.busy?'replace':'push';
  recordTabHistory(tab,url);
  if(current===tab.id)updateUI();
  saveData();
  ads(tab);
  try{applyHummingExtensions(tab);notifyExtensionNavigate(tab,url,tab.title);}catch(error){logDiagnostic('extension navigate error',error?.message||error);}
}
function ensureFrame(tab){
  if(tab.frame){
    tab.frame.frame.dataset.hummingProxyTabId=String(tab.id);
    if(!tab.frame.frame.isConnected)$('frameHost').append(tab.frame.frame);
    tab.frame.frame.classList.toggle('hidden',tab.id!==current);
    return Promise.resolve();
  }
  if(runtimeEngine==='2'||runtimeEngine==='2-stable'){
    const plugins=[];
    const utils=window.$scramjetUtils;
    const HttpCachePlugin=utils?.HttpCachePlugin;
    if(typeof HttpCachePlugin==='function')plugins.push(new HttpCachePlugin());
    else logDiagnostic('HTTP cache unavailable','Scramjet Utils did not expose HttpCachePlugin');
    const UrlWatcherPlugin=utils?.UrlWatcherPlugin;
    if(typeof UrlWatcherPlugin==='function'){
      try{plugins.push(new UrlWatcherPlugin(url=>handleFrameUrlChange(tab,url)));}
      catch(error){logDiagnostic('URL watcher unavailable',error?.message||error);}
    }else logDiagnostic('URL watcher unavailable','Scramjet Utils did not expose UrlWatcherPlugin');
    const ManagedPlugin=utils?.ManagedPlugin;
    if(typeof ManagedPlugin==='function'){
      class SkipViewTransitionsPlugin extends ManagedPlugin {
        constructor(){super('hummingproxy-skip-view-transitions',[]);}
        install(frame){
          super.install(frame);
          this.tap(frame.hooks.init.post,context=>{
            try{
              if(typeof context.client?.Proxy!=='function')return;
              context.client.Proxy("Document.prototype.startViewTransition",{
                apply(ctx){
                  const callback=ctx.args[0];
                  let resolveUpdate,rejectUpdate;
                  const update=new Promise((resolve,reject)=>{resolveUpdate=resolve;rejectUpdate=reject;});
                  update.catch(()=>{});
                  queueMicrotask(()=>{
                    try{resolveUpdate(typeof callback==='function'?callback():undefined);}
                    catch(error){rejectUpdate(error);}
                  });
                  ctx.return({
                    ready:Promise.resolve(),
                    updateCallbackDone:update,
                    finished:update.then(()=>undefined,()=>undefined),
                    skipTransition(){},
                    types:{add(){},delete(){},clear(){},has(){return false;},forEach(){},get size(){return 0;}}
                  });
                }
              });
            }catch(error){logDiagnostic('view-transition workaround',error?.message||error);}
          });
        }
      }
      plugins.push(new SkipViewTransitionsPlugin());
      logDiagnostic('view-transition workaround','Enabled for proxied documents');

      class RemoveIntegrityPlugin extends ManagedPlugin {
        constructor(){super('hummingproxy-remove-integrity',[]);}
        install(frame){
          super.install(frame);
          this.tap(frame.hooks.init.post,context=>{
            try{
              const client=context.client;
              if(typeof client?.Proxy!=='function')return;
              const isIntegrity=name=>String(name||'').toLowerCase()==='integrity';
              client.Proxy("Element.prototype.setAttribute",{
                apply(ctx){if(isIntegrity(ctx.args[0]))ctx.return(undefined);}
              });
              client.Proxy("Element.prototype.setAttributeNS",{
                apply(ctx){if(isIntegrity(ctx.args[1]))ctx.return(undefined);}
              });
              if(typeof client.Trap==='function'){
                client.Trap(["HTMLScriptElement.prototype.integrity","HTMLLinkElement.prototype.integrity"],{
                  get:()=>"",
                  set:()=>{}
                });
              }
            }catch(error){logDiagnostic('integrity workaround',error?.message||error);}
          });
        }
      }
      plugins.push(new RemoveIntegrityPlugin());
      logDiagnostic('integrity workaround','Strips SRI attributes that the proxy would invalidate');

      class FirstDocumentRevealPlugin extends ManagedPlugin {
        constructor(){super('hummingproxy-first-document-reveal',[]);}
        install(frame){
          super.install(frame);
          this.tap(frame.hooks.init.post,context=>{
            if(!context.isTopLevel||!tab.busy||tab.documentReady)return;
            tab.documentReady=true;
            const documentWaitMs=tab.requestSentAt?Math.round(performance.now()-tab.requestSentAt):null;
            tab.lastDocumentWaitMs=documentWaitMs;
            clearTimeout(tab.firstDocumentFallback);
            logDiagnostic('first document ready',documentWaitMs===null?tab.url:`${tab.url} — ${(documentWaitMs/1000).toFixed(2)}s after request dispatch`);
            tab.frame?.frame.classList.remove('frame-pending');
            try{installProxyFrameShortcuts(tab);installPopupHandling(tab);monitorTabMetadata(tab);applyHummingExtensions(tab);if(tab.pendingScrollRestore)applyPendingTabScroll(tab);}catch(error){logDiagnostic('early frame setup',error?.message||error);}
            if(current===tab.id){
              loading(false);
              status('Page is visible; remaining resources may still be loading.');
            }
          });
        }
      }
      plugins.push(new FirstDocumentRevealPlugin());
    }else logDiagnostic('early document reveal unavailable','Scramjet Utils ManagedPlugin was not available');
    const raw=v2Controller.createFrame(undefined,{plugins});
    tab.frame={frame:raw.element,go:url=>raw.go(url)};
  }else tab.frame=scramjet.createFrame();
  tab.frame.frame.title='HummingProxy: '+tab.title;
  tab.frame.frame.dataset.hummingProxyTabId=String(tab.id);
  tab.frame.frame.setAttribute('allow','fullscreen; autoplay; clipboard-read; clipboard-write');
  tab.frame.frame.classList.toggle('hidden',tab.id!==current);
  tab.frame.frame.classList.add('frame-pending');
  $('frameHost').append(tab.frame.frame);
  // Wait for the iframe's initial about:blank load before marking a navigation busy.
  // Otherwise that bootstrap event can be mistaken for the proxied site's load and
  // hide the loader while the frame is still blank.
  let bootstrapLoadSettled=false;
  let releaseBootstrapLoad;
  const bootstrapReady=new Promise(resolve=>{releaseBootstrapLoad=resolve;});
  const bootstrapLoadTimer=setTimeout(()=>{
    if(bootstrapLoadSettled)return;
    bootstrapLoadSettled=true;
    logDiagnostic('iframe bootstrap wait','No initial iframe load event within 300ms; continuing without blocking navigation');
    releaseBootstrapLoad();
  },300);
  tab.frame.bootstrapReady=bootstrapReady;
  tab.frame.frame.addEventListener('load',()=>{
    installProxyFrameShortcuts(tab);
    installPopupHandling(tab);
    monitorTabMetadata(tab);
    if(!bootstrapLoadSettled){
      bootstrapLoadSettled=true;
      clearTimeout(bootstrapLoadTimer);
      logDiagnostic('iframe bootstrap load','Ignored the initial blank iframe document before starting navigation');
      releaseBootstrapLoad();
      return;
    }
    try{applyHummingExtensions(tab);}catch(error){logDiagnostic('extension apply error',error?.message||error);}
    if(tab.pendingScrollRestore){applyPendingTabScroll(tab);tab.pendingScrollRestore=null;}
    const wasBusy=Boolean(tab.busy);
    if(wasBusy){tab.busy=false;tab.pendingNavigationUrl='';clearTimeout(tab.firstDocumentFallback);}
    let responseStatus=0;
    try{const navEntry=tab.frame?.frame?.contentWindow?.performance?.getEntriesByType?.('navigation')?.[0];responseStatus=Number(navEntry?.responseStatus)||0;}catch{}
    let bodyMarkup='';
    try{bodyMarkup=(tab.frame?.frame?.contentDocument?.body?.innerHTML||'').trim();}catch{}
    let bodyText='';
    try{bodyText=(tab.frame?.frame?.contentDocument?.body?.innerText||'').trim();}catch{}
    const errorDocumentText=bodyText.length>0&&bodyText.length<800&&/^(Internal Service Worker Error|Error:|TypeError:)/i.test(bodyText)&&/Internal Service Worker Error|SSL connect|error code \d|tls handshake|Wisp|relay|Failed to fetch/i.test(bodyText);
    const failedResponse=responseStatus>=500||errorDocumentText;
    const emptyDocument=bodyMarkup.length<30;
    const blockedHostFailure=failedResponse&&WORKER_BLOCK_REASON.test(bodyText.slice(0,600));
    if((failedResponse||emptyDocument)&&isPagesHost&&!settings.tor&&settings.relayFallback!==false&&(tab.relayRecoveries||0)<2){
      const failedUrl=tab.url,navId=tab.navigationId;
      void (async()=>{
        let shouldRecover=failedResponse;
        if(!shouldRecover){try{shouldRecover=!(await probeStaticWispRelay(staticWisp,1800));}catch{}}
        if(!shouldRecover||!failedUrl||tab.url!==failedUrl||tab.navigationId!==navId)return;
        if(blockedHostFailure)rememberWorkerBlockedHost(failedUrl);
        logDiagnostic(blockedHostFailure?'blocked host relay recovery':'blank page relay recovery',(failedResponse?'HTTP '+(responseStatus||'error'):'empty document')+' · '+failedUrl);
        try{
          const recovered=blockedHostFailure?await recoverWispRelayForBlockedHost(staticWisp,failedUrl):await recoverWispRelayAfterDisconnect(staticWisp);
          if(recovered){
            if(tab.id!==current||tab.url!==failedUrl||tab.navigationId!==navId)return;
            tab.relayRecoveries=(tab.relayRecoveries||0)+1;
            tab.busy=false;tab.pendingNavigationUrl='';clearTimeout(tab.firstDocumentFallback);
            await navigate(failedUrl,false,1,{force:true});
          }
        }catch(error){logDiagnostic('blank page relay recovery failed',error?.message||error);}
      })();
    }
    if(!wasBusy){logDiagnostic('iframe idle load',tab.url);return;}
    const frameLoadMs=tab.navigationStartedAt?Math.round(performance.now()-tab.navigationStartedAt):null;
    const responseWaitMs=tab.requestSentAt?Math.round(performance.now()-tab.requestSentAt):null;
    tab.lastFrameLoadMs=frameLoadMs;
    tab.lastResponseWaitMs=responseWaitMs;
    logDiagnostic('iframe load',tab.url);
    if(frameLoadMs!==null)logDiagnostic('navigation timing',`first document ${Number.isFinite(tab.lastDocumentWaitMs)?(tab.lastDocumentWaitMs/1000).toFixed(2)+'s':'not reported'}; full iframe load ${(frameLoadMs/1000).toFixed(2)}s; ${responseWaitMs===null?'request timing unavailable':(responseWaitMs/1000).toFixed(2)+'s after request dispatch'}`);
    setLoadPhase(100,'Page document loaded; finalizing display…');
    requestAnimationFrame(()=>{
      tab.frame?.frame.classList.remove('frame-pending');
      if(current===tab.id){status('Page fully loaded');clearTimeout(loadTimeout);loadTimeout=setTimeout(()=>loading(false),220);}
    });
    ads(tab);
  });
  tab.frame.frame.addEventListener('error',()=>{logDiagnostic('iframe error',tab.url);showRecovery('The embedded page could not load.');});
  tab.frame.addEventListener?.('urlchange',e=>handleFrameUrlChange(tab,e.url||tab.frame.url));
  return bootstrapReady;
}
function isWorkerRelay(url){return configuredWorkerRelays.includes(url);}
function rememberWorkerRelay(url){try{if(isWorkerRelay(url))localStorage.setItem(WORKER_RELAY_STORAGE_KEY,url);}catch{}}
function preferredWorkerRelay(ranked){
  if(!ranked.length)return null;
  const now=Date.now();
  const fresh=ranked.filter(item=>(workerRelayCooldownUntil.get(item.url)||0)<=now);
  const pool=fresh.length?fresh:ranked;
  const best=pool[0];
  let saved='';
  try{saved=localStorage.getItem(WORKER_RELAY_STORAGE_KEY)||'';}catch{}
  const savedEntry=pool.find(item=>item.url===saved);
  if(savedEntry&&(savedEntry.ms<=WORKER_SLOW_HANDSHAKE_MS||savedEntry.ms<=best.ms*1.5))return savedEntry;
  return best;
}
let relayRecoveryPromise=null;
function recoverWispRelayAfterDisconnect(previousUrl){
  if(relayRecoveryPromise)return relayRecoveryPromise;
  relayRecoveryPromise=(async()=>{
    if(!isPagesHost||settings.tor||settings.relayFallback===false)return false;
    if(isWorkerRelay(previousUrl))workerRelayCooldownUntil.set(previousUrl,Date.now()+WORKER_RELAY_COOLDOWN_MS);
    status('Proxy relay disconnected — trying another relay…');
    let selected='',picked='';
    const external=EXTERNAL_WISP_URLS.filter(url=>url!==previousUrl);
    if(external.length){
      selected=await probeStaticWispRelays(external,2600);
      if(selected)picked=externalRelayName(selected);
    }
    if(!selected){
      const workerCandidates=configuredWorkerRelays.filter(url=>url!==previousUrl);
      if(workerCandidates.length){
        const now=Date.now();
        const fresh=workerCandidates.filter(url=>(workerRelayCooldownUntil.get(url)||0)<=now);
        const ranked=await rankWorkerRelays(fresh.length?fresh:workerCandidates,2200);
        if(ranked.length){
          selected=ranked[0].url;picked='workers';
          logDiagnostic('Wisp worker relay failover',previousUrl+' → '+selected+' ('+ranked[0].ms+' ms)');
        }
      }
    }
    if(!selected)return false;
    staticWisp=selected;
    staticWispProtocol=picked==='workers'?configuredStaticWispProtocol:2;
    staticWispLoadPromise=Promise.resolve(selected);
    if(picked==='workers')rememberWorkerRelay(selected);
    // Keep the saved relay preference so a temporary outage does not replace it.
    window.HummingProxyActiveRelay={mode:isWorkerRelay(staticWisp)?'workers':picked,url:staticWisp,protocol:staticWispProtocol};
    if(hummingSuggestionTab){try{if(hummingSuggestionTab.frame)dropFrame(hummingSuggestionTab);}catch{}hummingSuggestionTab=null;}
    activeTransport='';relayProbeAt=Date.now();relayProbeUrl=staticWisp;relayProbeOk=true;await switchTransport();
    logDiagnostic('Wisp relay failover',previousUrl+' → '+selected);
    return true;
  })();
  relayRecoveryPromise.then(()=>{relayRecoveryPromise=null;},()=>{relayRecoveryPromise=null;});
  return relayRecoveryPromise;
}
let blockedHostRecoveryPromise=null;
function recoverWispRelayForBlockedHost(previousUrl,failedUrl){
  if(failedUrl)rememberWorkerBlockedHost(failedUrl);
  if(blockedHostRecoveryPromise)return blockedHostRecoveryPromise;
  blockedHostRecoveryPromise=(async()=>{
    if(!isPagesHost||settings.tor||settings.relayFallback===false)return false;
    if(!EXTERNAL_WISP_URLS.some(url=>url!==previousUrl))return false;
    status('This site cannot load through the current relay — trying another relay…');
    const external=EXTERNAL_WISP_URLS.filter(url=>url!==previousUrl);
    const selected=await probeStaticWispRelays(external,2600);
    if(!selected)return false;
    const picked=externalRelayName(selected);
    staticWisp=selected;
    staticWispProtocol=2;
    staticWispLoadPromise=Promise.resolve(selected);
    window.HummingProxyActiveRelay={mode:picked,url:staticWisp,protocol:staticWispProtocol};
    if(hummingSuggestionTab){try{if(hummingSuggestionTab.frame)dropFrame(hummingSuggestionTab);}catch{}hummingSuggestionTab=null;}
    activeTransport='';relayProbeAt=Date.now();relayProbeUrl=staticWisp;relayProbeOk=true;await switchTransport();
    logDiagnostic('Wisp relay host fallback',previousUrl+' → '+selected);
    return true;
  })();
  blockedHostRecoveryPromise.then(()=>{blockedHostRecoveryPromise=null;},()=>{blockedHostRecoveryPromise=null;});
  return blockedHostRecoveryPromise;
}
function relayMatchesPreferredMode(url){
  const mode=settings.relayMode;
  if(mode==='workers')return isWorkerRelay(url);
  if(mode==='anura'||mode==='mercury')return url===EXTERNAL_WISP_RELAYS.find(item=>item.name===mode)?.url;
  return true;
}
let preferredRelayRetryPromise=null,preferredRelayRetryAt=0;
function retryPreferredRelay(reason=''){
  if(!isPagesHost||settings.tor||settings.relayFallback===false||!ready)return Promise.resolve(false);
  const mode=settings.relayMode;
  if(!['anura','mercury','workers'].includes(mode)||relayMatchesPreferredMode(staticWisp))return Promise.resolve(false);
  if(preferredRelayRetryPromise)return preferredRelayRetryPromise;
  const now=Date.now();
  if(reason!=='tab return'&&now-preferredRelayRetryAt<15000)return Promise.resolve(false);
  preferredRelayRetryAt=now;
  preferredRelayRetryPromise=(async()=>{
    let selected='',picked='';
    if(mode==='workers'){
      const ranked=await rankWorkerRelays(configuredWorkerRelays,2200);
      if(ranked.length){selected=preferredWorkerRelay(ranked).url;picked='workers';}
    }else{
      const target=EXTERNAL_WISP_RELAYS.find(item=>item.name===mode);
      if(target&&await verifyStaticWispRelay(target.url,3200)){selected=target.url;picked=mode;}
    }
    if(!selected)return false;
    const previous=staticWisp;
    staticWisp=selected;
    staticWispProtocol=picked==='workers'?configuredStaticWispProtocol:2;
    staticWispLoadPromise=Promise.resolve(selected);
    if(picked==='workers')rememberWorkerRelay(selected);
    window.HummingProxyActiveRelay={mode:picked,url:staticWisp,protocol:staticWispProtocol};
    activeTransport='';relayProbeAt=Date.now();relayProbeUrl=staticWisp;relayProbeOk=true;
    await switchTransport();
    logDiagnostic('Wisp preferred relay restored',previous+' → '+selected);
    return true;
  })();
  preferredRelayRetryPromise.then(()=>{preferredRelayRetryPromise=null;},()=>{preferredRelayRetryPromise=null;});
  return preferredRelayRetryPromise;
}
async function ensureStaticRelayReachable(reason=''){
  if(!isPagesHost||settings.tor||settings.relayFallback===false)return true;
  try{if(await retryPreferredRelay('navigation'))return true;}catch(error){logDiagnostic('preferred relay retry failed',error?.message||error);}
  const now=Date.now();
  if(!reason&&relayProbeUrl===staticWisp&&now-relayProbeAt<2500&&relayProbeOk)return true;
  const measured=await measureStaticWispRelay(staticWisp,2000);
  const ok=Boolean(measured);
  relayProbeAt=now;relayProbeUrl=staticWisp;relayProbeOk=ok;
  if(ok){
    if(isWorkerRelay(staticWisp)&&measured.ms>=WORKER_SLOW_HANDSHAKE_MS&&configuredWorkerRelays.some(url=>url!==staticWisp)){
      logDiagnostic('Wisp relay slow','Handshake took '+measured.ms+' ms on '+staticWisp+'; checking the other worker relays');
      try{
        const recovered=await recoverWispRelayAfterDisconnect(staticWisp);
        if(recovered){relayProbeAt=Date.now();relayProbeUrl=staticWisp;relayProbeOk=true;return true;}
      }catch(error){logDiagnostic('Wisp relay failover failed',error?.message||error);}
    }
    return true;
  }
  logDiagnostic('Wisp relay unreachable',(reason?reason+' · ':'')+staticWisp);
  try{
    const recovered=await recoverWispRelayAfterDisconnect(staticWisp);
    if(recovered){relayProbeAt=Date.now();relayProbeUrl=staticWisp;relayProbeOk=true;return true;}
  }catch(error){logDiagnostic('Wisp relay failover failed',error?.message||error);}
  return false;
}
let pageHiddenAt=0;
async function refreshRelayAfterTabReturn(hiddenFor){
  if(!isPagesHost||settings.tor||!ready)return;
  logDiagnostic('tab returned',Math.round(hiddenFor/1000)+'s hidden; refreshing relay connection');
  try{
    if(await retryPreferredRelay('tab return'))return;
    const measured=await measureStaticWispRelay(staticWisp,2500);
    relayProbeAt=Date.now();relayProbeUrl=staticWisp;relayProbeOk=Boolean(measured);
    if(measured){await rebuildActiveTransport();return;}
    logDiagnostic('Wisp relay unreachable','tab returned · '+staticWisp);
    if(settings.relayFallback!==false&&await recoverWispRelayAfterDisconnect(staticWisp))return;
    await rebuildActiveTransport();
  }catch(error){logDiagnostic('tab return relay refresh failed',error?.message||error);}
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){pageHiddenAt=Date.now();return;}
  const hiddenFor=pageHiddenAt?Date.now()-pageHiddenAt:0;
  pageHiddenAt=0;
  if(hiddenFor>=TAB_RETURN_TRANSPORT_REFRESH_MS)void refreshRelayAfterTabReturn(hiddenFor);
});
async function navigate(input,push=true,relayRetry=0,options={}){
  const force=Boolean(options&&options.force);
  const fromHost=Boolean(options&&options.fromHost);
  const historyMode=options&&options.history==='push'?'push':options&&options.history==='replace'?'replace':fromHost?'replace':push?'push':'replace';
  let url;
  try{url=resolveUrl(input);if(!url)return;}catch(e){status(e.message);showRecovery(e.message);return;}
  const blockedExtension=extensionBlockedBy(url);
  if(blockedExtension){status('Blocked by '+blockedExtension.name+'.');return;}
  try{
    if(new URL(url).origin===location.origin){
      logDiagnostic('navigation blocked','Same-origin address cannot be proxied: '+url);
      status('HummingOS cannot open its own address inside the proxied browser.');
      showRecovery('HummingOS cannot load its own address inside the proxied browser. Open that address in a normal browser tab.');
      return;
    }
  }catch{}
  if(lightweightMode()){
    if(proxyOnlyMode()){$('home').classList.add('hidden');$('home').style.setProperty('display','none','important');$('browser').classList.remove('hidden');}
    let tab=currentTab();if(!tab||(isHomeVisible()&&!proxyOnlyMode())){tab=makeTab();current=tab.id;}
    const requestNow=performance.now();
    if(!force&&tab.busy&&tab.url===url){
      const busyFor=requestNow-(tab.navigationStartedAt||requestNow);
      if(busyFor<30000)return;
      tab.busy=false;clearTimeout(tab.firstDocumentFallback);
    }
    clearTimeout(tab.firstDocumentFallback);
    hideRecovery();loading(true,'Lightweight mode · loading directly…');setLoadPhase(35,'Direct connection · no proxy');
    rememberTabScroll(tab);
    const scrollTarget=(options&&options.restoreScroll&&tab.scrollMemory&&tab.scrollMemory[url])?{x:tab.scrollMemory[url].x,y:tab.scrollMemory[url].y}:null;
    if(tab.frame&&tab.frame.direct!==true){dropFrame(tab);tab.frame=null;}
    let iframe=tab.frame?.frame||null;
    if(!iframe){
      iframe=document.createElement('iframe');
      iframe.className='direct-browser-frame';
      iframe.title='HummingWeb: '+shortTitle(url);
      iframe.setAttribute('allow','fullscreen; autoplay; clipboard-read; clipboard-write');
      tab.frame={frame:iframe,direct:true,go:async target=>{iframe.src=target;}};
    }
    iframe.dataset.hummingProxyTabId=String(tab.id);
    tabs.forEach(t=>{if(t.frame){t.frame.frame.classList.toggle('hidden',t.id!==tab.id);t.frame.frame.style.pointerEvents=t.id===tab.id?'auto':'none';}});
    tab.url=url;tab.title=shortTitle(url);tab.icon='';tab.hostHistoryMode=historyMode;tab.busy=true;tab.pendingScrollRestore=scrollTarget;tab.navigationStartedAt=performance.now();tab.requestSentAt=performance.now();tab.documentReady=false;
    iframe.classList.add('frame-pending');
    const navigationId=tab.navigationId=(tab.navigationId||0)+1;
    if(push){recordTabHistory(tab,url);tab.relayRecoveries=0;}
    if(settings.pathSearch){history.replaceState(null,'',searchRoutePath()+'?q='+encodeURIComponent(input.trim()));}
    $('home').classList.add('hidden');$('home').style.setProperty('display','none','important');$('browser').classList.remove('hidden');$('emptyTab').classList.add('hidden');updateUI();saveData();
    logDiagnostic('navigate direct',url);setLoadPhase(68,'Loading '+new URL(url).hostname+' directly…');
    const finish=(failed=false)=>{
      if(tab.navigationId!==navigationId)return;
      tab.busy=false;tab.documentReady=!failed;clearTimeout(tab.firstDocumentFallback);
      iframe.classList.remove('frame-pending');
      if(current===tab.id){
        if(failed){
          clearTimeout(loadTimeout);loading(false);
          status('Lightweight mode could not load this page directly.');
          showRecovery('Lightweight mode loads pages directly without the proxy. Some sites block direct embedding in iframes. Turn off Lightweight mode to use the proxy.');
        }else{
          setLoadPhase(100,'Page loaded directly');
          status('Lightweight mode · loaded directly without proxy');
          clearTimeout(loadTimeout);loadTimeout=setTimeout(()=>loading(false),180);
        }
      }
      updateUI();saveData();
    };
    iframe.addEventListener('load',()=>finish(false),{once:true});
    iframe.addEventListener('error',()=>finish(true),{once:true});
    tab.firstDocumentFallback=setTimeout(()=>{
      if(tab.navigationId!==navigationId||tab.documentReady)return;
      iframe.classList.remove('frame-pending');
      if(current===tab.id){loading(false);status('Lightweight mode · the page is taking a long time.');}
    },10000);
    iframe.src=url;
    if(!iframe.isConnected)$('frameHost').append(iframe);
    trimFrames();
    return;
  }
  if(!ready){
    pendingSearch={input:url,push};$('address').value=input;
    $('home').classList.add('hidden');$('home').style.setProperty('display','none','important');$('browser').classList.remove('hidden');$('emptyTab').classList.add('hidden');
    $('homeBtnTop')?.closest('.top-button-container')?.classList.add('hidden');
    updateUI();
    if(setupFailed){status('Proxy not ready: '+setupFailed);showRecovery('The selected engine failed to start: '+setupFailed+' Try another Scramjet version in Settings or reload.');return;}
    status('Preparing '+(runtimeEngine==='static'?'Static Scramjet':'Scramjet '+(runtimeEngine||settings.scramjetVersion))+' — your search will open when ready…');return;
  }
  if(proxyOnlyMode()){$('home').classList.add('hidden');$('home').style.setProperty('display','none','important');$('browser').classList.remove('hidden');}
  let tab=currentTab();if(!tab||(isHomeVisible()&&!proxyOnlyMode())){tab=makeTab();current=tab.id;}
  const requestNow=performance.now();
  if(!force&&tab.busy&&tab.url===url){
    const busyFor=requestNow-(tab.navigationStartedAt||tab.pendingNavigationAt||requestNow);
    if(busyFor<30000)return;
    logDiagnostic('stalled navigation retry',url+' — retrying after '+Math.round(busyFor/1000)+'s');
    tab.busy=false;
    tab.pendingNavigationUrl='';
    clearTimeout(tab.firstDocumentFallback);
  }
  if(!force&&tab.pendingNavigationUrl===url&&requestNow-tab.pendingNavigationAt<1800)return;
  tab.pendingNavigationUrl=url;tab.pendingNavigationAt=requestNow;
  hideRecovery();loading(true,'Resolving address…');setLoadPhase(12,'Resolving address…');
  try{
    setLoadPhase(27,'Connecting proxy transport…');
    if(isPagesHost&&!settings.tor&&relayRetry===0){
      if(settings.relayFallback!==false&&isWorkerRelay(staticWisp)&&isWorkerBlockedHost(url)){
        logDiagnostic('remembered worker-blocked host',url);
        try{await recoverWispRelayForBlockedHost(staticWisp,url);}catch(error){logDiagnostic('blocked host relay switch failed',error?.message||error);}
      }
      await ensureStaticRelayReachable();
    }
    rememberTabScroll(tab);
    const scrollTarget=(options&&options.restoreScroll&&tab.scrollMemory&&tab.scrollMemory[url])?{x:tab.scrollMemory[url].x,y:tab.scrollMemory[url].y}:null;
    if(tab.frame?.direct){dropFrame(tab);tab.frame=null;}
    await switchTransport();setLoadPhase(43,'Preparing browser frame…');await ensureFrame(tab);
    tab.url=url;tab.title=shortTitle(url);tab.icon='';tab.hostHistoryMode=historyMode;tab.busy=true;tab.pendingScrollRestore=scrollTarget;tab.navigationStartedAt=performance.now();tab.requestSentAt=0;tab.documentReady=false;clearTimeout(tab.firstDocumentFallback);tab.frame.frame.classList.add('frame-pending');
    const navigationId=tab.navigationId=(tab.navigationId||0)+1;
    tab.firstDocumentFallback=setTimeout(()=>{
      if(tab.navigationId!==navigationId||tab.documentReady)return;
      tab.frame?.frame.classList.remove('frame-pending');
      logDiagnostic('slow first-document fallback','Revealed the frame after 8 seconds; the destination document has not signalled init.post yet');
      if(current===tab.id){loading(false);status('Still waiting for the page response; it will appear when received.');}
      if(isPagesHost&&!settings.tor&&settings.relayFallback!==false&&isWorkerRelay(staticWisp)&&(tab.relayRecoveries||0)<2&&tab.url===url&&tab.navigationId===navigationId){
        void (async()=>{
          try{
            if(!await recoverWispRelayAfterDisconnect(staticWisp))return;
            if(tab.id!==current||tab.url!==url||tab.navigationId!==navigationId)return;
            tab.relayRecoveries=(tab.relayRecoveries||0)+1;
            tab.busy=false;tab.pendingNavigationUrl='';clearTimeout(tab.firstDocumentFallback);
            loading(true,'Trying another relay…');
            await navigate(url,false,1,{force:true});
          }catch(error){logDiagnostic('slow page relay recovery failed',error?.message||error);}
        })();
      }
    },8000);
    if(push){recordTabHistory(tab,url);tab.relayRecoveries=0;}
    if(settings.pathSearch){history.replaceState(null,'',searchRoutePath()+'?q='+encodeURIComponent(input.trim()));}
    $('home').classList.add('hidden');$('home').style.setProperty('display','none','important');$('browser').classList.remove('hidden');$('emptyTab').classList.add('hidden');updateUI();saveData();
    logDiagnostic('navigate',url);setLoadPhase(68,'Request sent to '+new URL(url).hostname+'; waiting for response…');
    tab.requestSentAt=performance.now();
    await tab.frame.go(url);
    trimFrames();
  }catch(e){
    const message=String(e?.message||e);logDiagnostic('navigation error',message);
    if(relayRetry===0&&/MuxTaskEnded|Wisp.*(?:ended|closed|connect)|WebSocket/i.test(message)){
      try{
        if(await recoverWispRelayAfterDisconnect(staticWisp)){
          tab.busy=false;tab.pendingNavigationUrl='';clearTimeout(tab.firstDocumentFallback);
          logDiagnostic('retrying interrupted navigation',url);
          await navigate(url,false,1,{force:true});return;
        }
      }catch(recoveryError){logDiagnostic('Wisp relay failover failed',recoveryError?.message||recoveryError);}
    }
    loading(false);tab.busy=false;tab.pendingNavigationUrl='';
    status('Navigation failed: '+message.slice(0,130));
    showRecovery('Navigation failed: '+message+' Try reloading the proxy or switching engines.');
  }
}
let hummingSuggestionTab=null;
let hummingSuggestionContextPromise=null;
async function getOrCreateProxiedAutocompleteWindow(){
  const loaded=getProxiedAutocompleteWindow();
  if(loaded)return loaded;
  const existing=hummingSuggestionTab?.frame?.frame;
  if(existing?.isConnected){
    try{
      const page=existing.contentWindow,doc=existing.contentDocument;
      if(page&&doc?.documentElement&&doc.readyState!=='loading'&&page.location.origin===location.origin)return page;
    }catch{}
  }
  if(!ready||!runtimeEngine)return null;
  if(hummingSuggestionContextPromise)return hummingSuggestionContextPromise;
  const tab=hummingSuggestionTab||{
    id:-2147483000,title:'HummingProxy suggestions',url:'https://example.com/',icon:'',
    history:[],index:-1,frame:null,busy:false,documentReady:false
  };
  hummingSuggestionTab=tab;
  hummingSuggestionContextPromise=(async()=>{
    try{
      tab.url='https://example.com/';
      tab.title='HummingProxy suggestions';
      tab.busy=true;tab.documentReady=false;tab.requestSentAt=performance.now();tab.navigationStartedAt=performance.now();
      await ensureFrame(tab);
      const frame=tab.frame?.frame;
      if(!frame)throw Error('Scramjet could not create the suggestion context');
      frame.classList.add('hidden');
      frame.hidden=true;
      frame.style.setProperty('display','none','important');
      frame.style.pointerEvents='none';
      frame.setAttribute('aria-hidden','true');
      frame.dataset.hummingProxySuggestion='true';
      await tab.frame.go(tab.url);
      const deadline=performance.now()+9000;
      while(performance.now()<deadline){
        try{
          const page=frame.contentWindow,doc=frame.contentDocument;
          if(page&&doc?.documentElement&&doc.readyState!=='loading'&&page.location.origin===location.origin&&typeof page.fetch==='function'){
            logDiagnostic('proxied autocomplete context ready','Created a hidden Scramjet page for search suggestions.');
            return page;
          }
        }catch{}
        await new Promise(resolve=>setTimeout(resolve,80));
      }
      throw Error('The hidden Scramjet suggestion page did not become ready');
    }catch(error){
      logDiagnostic('proxied autocomplete context failed',error?.message||String(error));
      if(tab.frame)dropFrame(tab);
      tab.frame=null;
      hummingSuggestionTab=null;
      return null;
    }finally{hummingSuggestionContextPromise=null;}
  })();
  return hummingSuggestionContextPromise;
}
window.HummingProxySuggest = async value => {
  const query=String(value||'').trim();
  if(lightweightMode())return [];
  if(query.length<2||settings.engine!=='google')return [];
  const page=await getOrCreateProxiedAutocompleteWindow();
  if(!page){
    logDiagnostic('proxied autocomplete unavailable','No loaded Scramjet page context; no direct network request was made.');
    return [];
  }
  const requestId=++hummingSuggestionSequence;
  const endpoint=new URL('https://suggestqueries.google.com/complete/search');
  endpoint.searchParams.set('client','firefox');
  endpoint.searchParams.set('hl','en');
  endpoint.searchParams.set('oe','UTF-8');
  endpoint.searchParams.set('q',query);
  const Controller=page.AbortController;
  const controller=typeof Controller==='function'?new Controller():null;
  const options={method:'GET',cache:'no-store',credentials:'omit'};
  if(controller)options.signal=controller.signal;
  let timer=0;
  try{
    const request=page.fetch(endpoint.href,options);
    const timeout=new Promise((_,reject)=>{
      timer=setTimeout(()=>{
        try{controller?.abort();}catch{}
        reject(Error('Proxied autocomplete request timed out'));
      },4500);
    });
    const response=await Promise.race([request,timeout]);
    if(!response.ok)throw Error('Proxy returned HTTP '+response.status);
    const payload=await response.json();
    const suggestions=Array.isArray(payload)&&Array.isArray(payload[1])?payload[1]:[];
    return suggestions.filter(item=>typeof item==='string'&&item.trim()).slice(0,8);
  }catch(error){
    const message=String(error?.message||String(error));
    logDiagnostic('proxied autocomplete failed','request '+requestId+': '+message);
    if(isPagesHost&&!settings.tor&&settings.relayFallback!==false&&/WebSocket|HTTP 5\d\d|timed out|error code|connect|closed|ended/i.test(message))void ensureStaticRelayReachable('autocomplete failed');
    return [];
  }finally{clearTimeout(timer);}
};
function extensionStyleId(id){return 'humming-ext-style-'+String(id).replace(/[^a-z0-9_-]/gi,'_');}
function extensionStyleIdRuntime(id){return 'humming-ext-runtime-'+String(id).replace(/[^a-z0-9_-]/gi,'_');}
function extensionPatternMatches(pattern,url){
  try{
    const href=new URL(url).href;
    const text=String(pattern||'').trim();
    if(!text)return false;
    if(text==='<all_urls>'||text==='*://*/*')return /^https?:/i.test(href);
    let source='^';
    for(let i=0;i<text.length;i++){
      const ch=text[i];
      if(ch==='*'){
        if(text[i+1]==='.'){source+='(?:[^/]*\\.)?';i++;}
        else source+='.*';
      }else if('.+?^${}()|[]\\'.includes(ch)){source+='\\'+ch;}
      else source+=ch;
    }
    return new RegExp(source+'$','i').test(href);
  }catch{return false;}
}
function extensionUrlMatches(ext,url){
  const patterns=Array.isArray(ext.matches)&&ext.matches.length?ext.matches:['*://*/*'];
  return patterns.some(pattern=>extensionPatternMatches(pattern,url));
}
function extensionBlockedBy(url){
  const address=String(url||'').toLowerCase();
  for(const ext of hostedExtensions){
    if(!ext||ext.enabled===false)continue;
    const rules=[...(Array.isArray(ext.block)?ext.block:[]),...(extensionRuntimeBlockRules.get(ext.id)||[])];
    if(rules.some(rule=>rule&&address.includes(String(rule).toLowerCase())))return ext;
  }
  return null;
}
function extensionLog(ext,text){
  const message=String(text==null?'':text).slice(0,300);
  logDiagnostic('extension '+(ext.name||ext.id),message);
  try{window.parent?.postMessage({type:'humming-extension-log',id:ext.id,name:ext.name||'Extension',text:message},'*');}catch{}
}
function syncExtensionBlockRulesToWorker(){
  try{activeServiceWorker?.postMessage({type:'HUMMINGPROXY_BLOCK_RULES',rules:hostedExtensions.flatMap(ext=>ext&&ext.enabled!==false&&Array.isArray(ext.block)?ext.block:[])});}catch{}
}
function applyRuntimeExtensionCss(ext,doc){
  if(!doc)return;
  const css=extensionRuntimeCss.get(ext.id)||'';
  const styleId=extensionStyleIdRuntime(ext.id);
  let style=doc.getElementById(styleId);
  if(!css){if(style)style.remove();return;}
  if(!style){style=doc.createElement('style');style.id=styleId;style.setAttribute('data-humming-extension-runtime',ext.id);(doc.head||doc.documentElement).append(style);}
  if(style.textContent!==css)style.textContent=css;
}
function createExtensionApi(ext,tab,doc,win,state){
  const storageKey='hummingExtStorage:'+ext.id;
  const readStore=()=>{try{return JSON.parse(localStorage.getItem(storageKey)||'{}')||{};}catch{return {};}};
  const writeStore=value=>{try{localStorage.setItem(storageKey,JSON.stringify(value));}catch{}};
  const addRuntimeCss=css=>{
    extensionRuntimeCss.set(ext.id,((extensionRuntimeCss.get(ext.id)||'')+'\n'+css).slice(0,200000));
    applyRuntimeExtensionCss(ext,doc);
    try{window.parent?.HummingWebExtensionCss?.(ext.id,css);}catch{}
  };
  return Object.freeze({
    id:ext.id,
    name:ext.name,
    block:text=>{
      const rule=String(text==null?'':text).trim();
      if(!rule||rule.length>500)return false;
      const rules=extensionRuntimeBlockRules.get(ext.id)||[];
      if(!rules.includes(rule.toLowerCase()))rules.push(rule.toLowerCase());
      extensionRuntimeBlockRules.set(ext.id,rules.slice(0,100));
      try{window.parent?.HummingWebExtensionBlock?.(ext.id,rule);}catch{}
      syncExtensionBlockRulesToWorker();
      return true;
    },
    css:text=>{const value=String(text==null?'':text);if(value)addRuntimeCss(value);},
    hide:selector=>{const value=String(selector==null?'':selector).trim();if(value)addRuntimeCss(value+'{display:none!important}');},
    log:text=>extensionLog(ext,text),
    onNavigate:fn=>{if(typeof fn==='function')state.listeners.add({id:ext.id,name:ext.name,fn});},
    storage:Object.freeze({
      get:key=>readStore()[String(key)],
      set:(key,value)=>{const store=readStore();store[String(key)]=value;writeStore(store);},
      remove:key=>{const store=readStore();delete store[String(key)];writeStore(store);}
    }),
    tabs:Object.freeze({
      open:url=>{const target=popupDestination(String(url==null?'':url),tab.url||location.href);if(!target)return false;const host=hummingWebTabHost();if(host){try{return Boolean(host.HummingWebOpenTab(target));}catch{}}return false;},
      current:()=>({url:tab.url||'',title:tab.title||''})
    }),
    fetch:(url,options)=>typeof win.fetch==='function'?win.fetch(url,options):Promise.reject(Error('Page fetch is not available'))
  });
}
function runExtensionContentScript(ext,tab,doc,win,state){
  let started=false;
  const start=()=>{
    if(started)return;
    if(!doc.body&&doc.readyState==='loading')return;
    started=true;
    const api=createExtensionApi(ext,tab,doc,win,state);
    try{
      const runner=new Function('humming','__hummingExtWindow','with(__hummingExtWindow){return (function(humming){'+ext.js+'\n}).call(__hummingExtWindow, humming);}');
      const result=runner(api,win);
      if(result&&typeof result.then==='function')result.catch(error=>extensionLog(ext,'error: '+(error?.message||error)));
    }catch(error){extensionLog(ext,'error: '+(error?.message||error));}
  };
  // Content scripts run at document-idle in Chrome-style extensions, so wait for the page body.
  if(doc.readyState==='loading'||!doc.body){
    try{doc.addEventListener('DOMContentLoaded',start,{once:true});}catch{}
    const poll=()=>{if(started)return;if(doc.body||doc.readyState!=='loading')start();else if(typeof win.setTimeout==='function')win.setTimeout(poll,120);};
    if(typeof win.setTimeout==='function')win.setTimeout(poll,120);
  }else start();
}
function applyHummingExtensions(tab){
  const frame=tab?.frame?.frame;
  if(!frame||!frame.isConnected)return;
  let doc=null,win=null;
  try{doc=frame.contentDocument;win=frame.contentWindow;}catch{return;}
  if(!doc||!doc.documentElement||!win)return;
  if(doc.URL==='about:blank'&&/^https?:/i.test(tab.url||''))return;
  const url=tab.url||'';
  let state=extensionDocStates.get(doc);
  if(!state){state={listeners:new Set(),ran:new Set()};extensionDocStates.set(doc,state);}
  const activeIds=new Set();
  for(const ext of hostedExtensions){
    if(!ext||ext.enabled===false)continue;
    if(!extensionUrlMatches(ext,url))continue;
    activeIds.add(ext.id);
    const css=typeof ext.css==='string'?ext.css:'';
    const styleId=extensionStyleId(ext.id);
    let style=doc.getElementById(styleId);
    if(css){
      if(!style){style=doc.createElement('style');style.id=styleId;style.setAttribute('data-humming-extension',ext.id);(doc.head||doc.documentElement).append(style);}
      if(style.textContent!==css)style.textContent=css;
    }else if(style){style.remove();}
    applyRuntimeExtensionCss(ext,doc);
    const runKey=ext.id+'|'+(tab.navigationId||0);
    tab._extensionRuns=tab._extensionRuns||{};
    if(ext.js&&!tab._extensionRuns[runKey]){
      tab._extensionRuns[runKey]=true;
      state.ran.add(ext.id);
      runExtensionContentScript(ext,tab,doc,win,state);
    }
  }
  for(const node of [...doc.querySelectorAll('style[data-humming-extension]')]){
    if(!activeIds.has(node.getAttribute('data-humming-extension')))node.remove();
  }
  for(const node of [...doc.querySelectorAll('style[data-humming-extension-runtime]')]){
    if(!activeIds.has(node.getAttribute('data-humming-extension-runtime')))node.remove();
  }
}
function notifyExtensionNavigate(tab,url,title){
  const frame=tab?.frame?.frame;
  let doc=null;
  try{doc=frame?.contentDocument||null;}catch{}
  const state=doc&&extensionDocStates.get(doc);
  if(!state)return;
  for(const entry of [...state.listeners]){
    if(!hostedExtensions.some(ext=>ext.id===entry.id&&ext.enabled!==false))continue;
    try{
      const result=entry.fn({url,title});
      if(result&&typeof result.then==='function')result.catch(error=>extensionLog(entry,'error: '+(error?.message||error)));
    }catch(error){extensionLog(entry,'error: '+(error?.message||error));}
  }
}
function rememberTabScroll(tab){
  if(!tab||!tab.url||!tab.frame?.frame||!tab.frame.frame.isConnected)return;
  try{
    const win=tab.frame.frame.contentWindow,doc=tab.frame.frame.contentDocument;
    const x=Number(win.scrollX)||Number(doc?.scrollingElement?.scrollLeft)||0;
    const y=Number(win.scrollY)||Number(doc?.scrollingElement?.scrollTop)||0;
    tab.scrollMemory=tab.scrollMemory||{};
    tab.scrollMemory[tab.url]={x,y};
    const keys=Object.keys(tab.scrollMemory);
    if(keys.length>30)delete tab.scrollMemory[keys[0]];
  }catch{}
}
function applyPendingTabScroll(tab){
  const target=tab?.pendingScrollRestore;
  if(!target)return;
  const run=()=>{
    try{
      const win=tab.frame?.frame?.contentWindow,doc=tab.frame?.frame?.contentDocument;
      if(win&&typeof win.scrollTo==='function')win.scrollTo(target.x,target.y);
      if(doc?.scrollingElement){doc.scrollingElement.scrollLeft=target.x;doc.scrollingElement.scrollTop=target.y;}
    }catch{}
  };
  run();requestAnimationFrame(run);setTimeout(run,200);
}
window.HummingProxySetExtensions = list => {
  const source=Array.isArray(list)?list:[];
  hostedExtensions=source.filter(ext=>ext&&typeof ext.id==='string').map(ext=>({
    id:ext.id,
    name:typeof ext.name==='string'?ext.name:ext.id,
    enabled:ext.enabled!==false,
    matches:Array.isArray(ext.matches)&&ext.matches.length?ext.matches.filter(p=>typeof p==='string'):['*://*/*'],
    css:typeof ext.css==='string'?ext.css:'',
    js:typeof ext.js==='string'?ext.js:'',
    block:Array.isArray(ext.block)?ext.block.filter(rule=>typeof rule==='string'):[]
  }));
  for(const tab of tabs)applyHummingExtensions(tab);
  syncExtensionBlockRulesToWorker();
  return true;
};
window.HummingProxyTabPreview = tabKey => {
  const tab=keyedTab(String(tabKey||''));
  if(!tab)return null;
  let text='';
  const frame=tab.frame?.frame;
  if(frame&&frame.isConnected){
    try{const doc=frame.contentDocument;if(doc&&doc.body)text=(doc.body.innerText||'').replace(/\s+/g,' ').trim().slice(0,420);}catch{}
  }
  return {url:tab.url||'',title:tab.title||'',icon:tab.icon||'',busy:Boolean(tab.busy),text};
};
function keyedTab(key){return key?tabs.find(tab=>tab.key===key)||null:null;}
function keyedTabInfo(tab){
  if(!tab)return null;
  const frame=tab.frame?.frame||null;
  let nodes=0,resourceBytes=0,connected=false;
  if(frame){
    connected=Boolean(frame.isConnected);
    try{
      const doc=frame.contentDocument;
      if(doc&&doc.documentElement){nodes=doc.getElementsByTagName('*').length;}
      const perf=frame.contentWindow&&frame.contentWindow.performance;
      if(perf&&typeof perf.getEntriesByType==='function'){
        resourceBytes=perf.getEntriesByType('resource').reduce((sum,entry)=>sum+(Number(entry.transferSize)||Number(entry.decodedBodySize)||Number(entry.encodedBodySize)||0),0);
      }
    }catch{}
  }
  const estimatedMB=connected?Math.max(12,Math.round(10+nodes*0.012+(resourceBytes/1048576)*0.9)):6;
  return {id:tab.id,key:tab.key,url:tab.url,title:tab.title,connected,busy:Boolean(tab.busy),nodes,resourceBytes,estimatedMB};
}
function closeKeyedTab(tab){
  if(!tab)return false;
  const index=tabs.indexOf(tab);
  if(index<0)return false;
  if(tab.metadataObserver){tab.metadataObserver.disconnect();tab.metadataObserver=null;}
  releaseTabAudio(tab);
  if(tab.frame){try{tab.frame.frame?.remove();}catch{}tab.frame=null;}
  tabs.splice(index,1);
  if(current===tab.id){
    current=null;
    const next=tabs[Math.max(0,Math.min(index,tabs.length-1))];
    if(next)activate(next.id);
    else{updateUI();saveData();}
  }else{updateUI();saveData();}
  return true;
}
window.HummingProxyNavigate = (value,options={}) => {
  const query=String(value||'').trim();
  if(!query)return false;
  const key=options&&options.tabKey!=null?String(options.tabKey):'';
  const force=Boolean(options&&options.force);
  if(key){
    let tab=keyedTab(key);
    if(!tab){tab=makeTab();tab.key=key;}
    if(current!==tab.id)activate(tab.id);
    if(force){tab.busy=false;tab.pendingNavigationUrl='';clearTimeout(tab.firstDocumentFallback);}
    void navigate(query,true,0,{force,fromHost:true,restoreScroll:Boolean(options&&options.restoreScroll)});
    return true;
  }
  void navigate(query);
  return true;
};
async function attachFilesToGoogleAI(tab,files,query){
  const target='https://www.google.com/';
  const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  status('Opening Google AI Mode…');
  let doc=null,win=null;
  try{doc=tab.frame?.frame?.contentDocument;win=tab.frame?.frame?.contentWindow;}catch{}
  let ready=Boolean(tab.url===target&&doc&&win&&doc.querySelector('textarea[name="q"]')&&doc.querySelector('input[type="file"]'));
  if(!ready){
    await navigate(target,true,0,{force:true});
    const deadline=performance.now()+25000;
    while(performance.now()<deadline){
      try{
        doc=tab.frame?.frame?.contentDocument;win=tab.frame?.frame?.contentWindow;
        if(doc&&win&&doc.querySelector('textarea[name="q"]')&&doc.querySelector('input[type="file"]')){ready=true;break;}
      }catch{}
      await sleep(150);
    }
  }
  if(!ready){
    status('Google did not open');
    if(query)await navigate(`https://www.google.com/search?udm=50&q=${encodeURIComponent(query)}`,true,0,{force:true});
    return false;
  }
  try{
    const FileCtor=win.File||File,DataTransferCtor=win.DataTransfer||DataTransfer;
    const transfer=new DataTransferCtor();
    for(const file of files){
      let item=file;
      try{item=new FileCtor([file],file.name,{type:file.type||'',lastModified:Number(file.lastModified)||Date.now()});}catch{}
      transfer.items.add(item);
    }
    const input=doc.querySelector('input[type="file"]');
    input.files=transfer.files;
    input.dispatchEvent(new win.Event('change',{bubbles:true}));
  }catch(error){
    logDiagnostic('Google AI attachment error',error?.message||error);
    status('Could not add files to Google AI Mode');
    if(query)await navigate(`https://www.google.com/search?udm=50&q=${encodeURIComponent(query)}`,true,0,{force:true});
    return false;
  }
  const acceptDeadline=performance.now()+25000;
  let accepted=false,rejected='';
  while(performance.now()<acceptDeadline){
    if(tab.frame?.frame?.contentDocument!==doc)break;
    try{
      const text=doc.body?.innerText||'';
      if(/(?:^|\n)\s*(?:\d+\s+)?(?:images?|files?|attachments?)\s+(?:has been\s+|have been\s+)?added\b/i.test(text)){accepted=true;break;}
      if(/\b(?:not supported|couldn'?t upload|could not upload|upload failed|file is too large|limit exceeded)\b/i.test(text)){rejected='Google did not accept the file';break;}
    }catch{}
    await sleep(200);
  }
  if(!accepted){
    status(rejected||'Could not add files to Google AI Mode');
    if(rejected&&query)await navigate(`https://www.google.com/search?udm=50&q=${encodeURIComponent(query)}`,true,0,{force:true});
    return false;
  }
  await sleep(650);
  try{
    const textarea=doc.querySelector('textarea[name="q"]');
    if(query&&textarea){
      const setter=Object.getOwnPropertyDescriptor(win.HTMLTextAreaElement.prototype,'value')?.set;
      if(setter)setter.call(textarea,query);else textarea.value=query;
      textarea.dispatchEvent(new win.Event('input',{bubbles:true,composed:true}));
      textarea.focus();
      await sleep(700);
      textarea.dispatchEvent(new win.KeyboardEvent('keydown',{key:'Enter',code:'Enter',keyCode:13,which:13,bubbles:true,cancelable:true,composed:true}));
      status('Asking Google AI Mode…');
    }else{
      textarea?.focus();
      status('Files added. Type a question for Google AI Mode.');
    }
  }catch(error){logDiagnostic('Google AI submit error',error?.message||error);}
  return true;
}
window.HummingProxyAskGoogleAI = (files,query,options={}) => {
  const list=Array.from(files||[]).filter(file=>file&&typeof file.name==='string');
  if(!list.length)return false;
  const key=options&&options.tabKey!=null?String(options.tabKey):'';
  let tab=key?keyedTab(key):currentTab();
  if(!tab){tab=makeTab({key:key||''});if(key)tab.key=key;}
  if(current!==tab.id)activate(tab.id);
  void attachFilesToGoogleAI(tab,list,String(query||'').trim());
  return true;
};
window.HummingProxyActivate = tabKey => {
  const tab=keyedTab(String(tabKey||''));
  if(!tab)return false;
  if(current!==tab.id)activate(tab.id);
  return true;
};
window.HummingProxyTabInfo = tabKey => keyedTabInfo(keyedTab(String(tabKey||'')));
window.HummingProxyCloseTab = tabKey => closeKeyedTab(keyedTab(String(tabKey||'')));
window.HummingProxySetTabMuted = (tabKey, muted) => {
  const tab=keyedTab(String(tabKey||''));
  if(!tab)return false;
  tab.muted=muted===true;
  applyTabMute(tab);
  return tab.muted;
};
window.HummingProxySetRelayFallback = value => {
  settings.relayFallback=value!==false;
  persist();
  staticWispLoadPromise=null;
  return settings.relayFallback;
};
window.HummingProxySetLightweight = value => {
  settings.lightweight=value===true;
  persist();
  return settings.lightweight;
};
if(window.__HummingProxyPendingSearch){
  const queued=String(window.__HummingProxyPendingSearch);
  window.__HummingProxyPendingSearch='';
  window.HummingProxyNavigate(queued);
}
async function refreshTor(){
  // GitHub Pages is static and has no /api/config endpoint; avoid a noisy 404.
  if(isPagesHost){
    torEndpoint='';
    if(settings.tor){settings.tor=false;activeTransport='';persist();}
    $('tor').disabled=true;
    $('tor').checked=false;
    $('torNote').textContent='Tor requires the optional server backend and is unavailable on GitHub Pages.';
    return;
  }
  try{
    const response=await fetch(appPath('/api/config'),{cache:'no-store'});if(!response.ok)throw Error('Backend unavailable');
    const c=await response.json();torEndpoint=c.torAvailable?(c.torWispUrl==='__LOCAL_TOR__'?`${location.protocol==='https:'?'wss:':'ws:'}//${location.host}/tor-wisp/`:c.torWispUrl):'';
    $('tor').disabled=!torEndpoint;
    if(!torEndpoint&&settings.tor){settings.tor=false;activeTransport='';persist();}
    $('tor').checked=settings.tor;
    $('torNote').textContent=torEndpoint?'Tor exit verified by backend. Extra startup time is normal.':(c.torStarting?'Tor is starting; try again shortly.':'Tor unavailable. Docker deployment required.');
  }catch{$('tor').disabled=true;$('torNote').textContent=isPagesHost?'Tor requires the optional server backend and is unavailable on GitHub Pages.':'Cannot check Tor status';}
}
function waitForWorker(registration,timeout=18000){
  return new Promise((resolve,reject)=>{
    // A newer worker may be installing while the previous one is still active
    // (for example right after an update). Wait for the installing worker so
    // the controller does not connect to a worker that is about to be replaced.
    const candidate=()=>registration.installing||registration.waiting||registration.active;
    const current=candidate();
    if(current&&current.state==='activated'&&!registration.installing&&!registration.waiting){resolve(current);return;}
    let settled=false;
    const finish=(error,worker)=>{if(settled)return;settled=true;clearTimeout(timer);registration.removeEventListener('updatefound',inspect);if(error)reject(error);else resolve(worker);};
    const inspect=()=>{
      const worker=candidate();
      if(!worker)return;
      if(worker.state==='activated'){finish(null,worker);return;}
      if(worker.state==='redundant'){finish(Error('Service worker became redundant. Reload this page.'));return;}
      worker.addEventListener('statechange',inspect,{once:true});
    };
    const timer=setTimeout(()=>finish(Error('Service worker activation timed out. Check DevTools for a service worker script error.')),timeout);
    registration.addEventListener('updatefound',inspect);
    inspect();
  });
}
async function init(){
  if(booting)return;booting=true;
  $('engine').value=settings.engine;$('transport').value=settings.transport;if($('relayMode'))$('relayMode').value=settings.relayMode;$('adblock').checked=settings.adblock;syncAppearanceControls();
  $('pathSearch').checked=settings.pathSearch===true;$('proxyOnly').checked=settings.proxyOnly===true;$('historyEnabled').checked=settings.historyEnabled===true;updateCustomSearchUrl();
  drawBookmarks();
  if(isPagesHost){
    settings.tor=false;
    $('scramjetVersion').value=settings.scramjetVersion;
    $('scramjetVersion').disabled=false;
    $('scramjetVersion').title='GitHub Pages runs the bundled Scramjet 2 runtime by default. Stable Scramjet 1.1.0 remains available as a fallback.';
    const legacyOption=$('scramjetVersion').querySelector('option[value="static"]');
    if(legacyOption)legacyOption.hidden=true;
    persist();
  }else $('scramjetVersion').value=settings.scramjetVersion;
  $('autoFallback').checked=settings.autoFallback!==false;
  if(!tabs.length){current=makeTab().id;updateUI();}
  $('go').disabled=false;
  if(window.top!==window){logDiagnostic('embedded mode','iframe storage may be restricted');$('embeddedNotice').classList.remove('hidden');}
  if(lightweightMode()){
    ready=true;setupFailed='';activeTransport='lightweight';
    status('Lightweight mode · direct internet, no proxy');
    $('go').disabled=false;
    updateUI();
    if(!currentTab()?.url||proxyOnlyMode())home();else loading(false);
    return;
  }
  await refreshTor();
  try{
    if(!('serviceWorker'in navigator))throw Error('Service workers unavailable in this browser');
    if(settings.scramjetVersion==='static'){
      await initializeStatic();
    }else{
      const primary=settings.scramjetVersion;
      const fallbackOrder=primary==='2'?['2-stable','1']:primary==='2-stable'?['2','1']:['2','2-stable'];
      const candidates=[primary,...(settings.autoFallback===false?[]:fallbackOrder)];
      let initialized=false;
      let lastFailure='';
      for(let attempt=0;attempt<candidates.length;attempt++){
        const candidate=candidates[attempt];
        if(attempt>0){
          runtimeEngine='';activeTransport='';scramjet=null;mux=null;v2Controller=null;
          try{
            window.$scramjetController=undefined;
            window.$scramjet=undefined;
            window.$scramjetUtils=undefined;
          }catch{}
          if(candidate==='2'||candidate==='2-stable')await inspectScramjetDatabase();
          status('Scramjet '+scramjetEngineLabel(primary)+' failed; trying '+scramjetEngineLabel(candidate)+' fallback…');
        }
        try{
          if(candidate==='1')await initializeV1();
          else await initializeV2(candidate);
          if(attempt>0){
            if(candidate==='1')fallbackV1=true;
            else if(candidate==='2-stable')fallbackV2Stable=true;
            else if(candidate==='2')fallbackV2=true;
          }
          initialized=true;
          break;
        }catch(engineError){
          const message=String(engineError?.message||engineError);
          lastFailure=message;
          runtimeEngine='';activeTransport='';scramjet=null;mux=null;v2Controller=null;
          if(attempt===0){
            fallbackReason=message;
            logDiagnostic('Scramjet '+scramjetEngineLabel(primary)+' setup failed',message);
          }else{
            logDiagnostic('Scramjet '+scramjetEngineLabel(candidate)+' fallback failed',message);
          }
        }
      }
      if(!initialized){
        throw Error('Scramjet '+scramjetEngineLabel(primary)+' failed: '+lastFailure+
          (settings.autoFallback===false?' (automatic fallback is disabled)':' All configured fallbacks failed.'));
      }
    }
    await switchTransport();
    setupFailed='';
    ready=true;
    const fallbackLabel=fallbackV2Stable?'Scramjet 2.1.0 fallback':fallbackV2?'Scramjet 2 alpha fallback':fallbackV1?'Scramjet 1 fallback':'';
    const activeEngineLabel=runtimeEngine==='static'?'Static Scramjet':'Scramjet '+scramjetEngineLabel(runtimeEngine);
    logDiagnostic('initialized',fallbackLabel||activeEngineLabel);
    status(fallbackLabel?'Ready · '+fallbackLabel:'Ready · '+activeEngineLabel);
    $('go').disabled=false;
    const valid=!searchPresentation&&!hummingOSHostMode&&Array.isArray(storedTabs)?storedTabs.filter(t=>t&&typeof t.url==='string'):[];
    if(valid.length){tabs=[];valid.forEach(t=>makeTab(t));current=tabs[0].id;}
    updateUI();
    const params=new URLSearchParams(location.search);
    const pathname=location.pathname;
    const isSearchRoute=isSearchEntryPath(pathname);
    const isEmbedded=window.top!==window;
    const iframeBase=iframeEntryBase(pathname);
    const query=params.get('q');
    const openTarget=params.get('open');
    if(openTarget){
      const destination=popupDestination(openTarget,location.href);
      history.replaceState(null,'',(directIntegrated?location.pathname:appPath('/'))+location.hash);
      if(destination)pendingSearch={input:destination,push:true};
    }else if(query!==null&&query.trim()&&(isSearchRoute||isEmbedded||iframeBase||settings.pathSearch||searchPresentation)){
      const cleanPath=iframeBase||appPath('/');
      history.replaceState(null,'',cleanPath+location.hash);
      pendingSearch={input:query,push:true};
    }
    if(pendingSearch){const target=pendingSearch;pendingSearch=null;await navigate(target.input,target.push);}
    else home();
  }catch(e){
    setupFailed=String(e.message||e);
    if(pendingSearch||searchPresentation){
      $('home').classList.add('hidden');$('home').style.setProperty('display','none','important');$('browser').classList.remove('hidden');$('emptyTab').classList.add('hidden');
      $('homeBtnTop')?.closest('.top-button-container')?.classList.add('hidden');
    }
    logDiagnostic('setup error',e.message||e);console.error('HummingProxy setup',e);status('Setup failed — open Diagnostics or try Scramjet 1');
    showRecovery(e.message||String(e));$('setupError').textContent='Proxy setup failed: '+(e.message||String(e))+(String(e.message||'').includes('object stores')?' Scramjet 1 database has missing stores. Scramjet 2 may work on this device.':'');$('setupError').classList.remove('hidden');$('repairProxy')?.classList.remove('hidden');$('go').disabled=false;
  }
}
function isMissingStore(error){return /object store|NotFoundError|transaction.*IDBDatabase/i.test(String(error?.message||error));}
function scramjetEngineLabel(version){
  return version==='2'?'2.0.67-alpha.2':version==='2-stable'?'2.1.0':version==='1'?'1.1.0':'Static Scramjet';
}
async function initializeV2(variant='2'){
  const stable=variant==='2-stable';
  const roots=stable?{
    scram:'/v2-stable-scram',
    controller:'/v2-stable-controller',
    utils:'/v2-stable-utils',
    libcurl:'/v2-stable-libcurl',
    epoxy:'/v2-stable-epoxy',
    worker:'/sw-v2-stable-runtime.js',
    scope:'/v2-stable/',
    prefix:'/v2-stable/p/'
  }:{
    scram:'/v2-scram',
    controller:'/v2-controller',
    utils:'/v2-utils',
    libcurl:'/v2-libcurl',
    epoxy:'/v2-epoxy',
    worker:'/sw-v2-runtime.js',
    scope:'/v2/',
    prefix:'/v2/p/'
  };
  status(stable?'Loading stable Scramjet 2.1.0…':'Loading Scramjet 2.0.67-alpha.2…');
  if(isPagesHost&&!settings.tor)await loadStaticWisp();
  for(const src of [
    appPath(roots.scram+'/scramjet.js'),
    appPath(roots.controller+'/controller.api.js'),
    appPath(roots.utils+'/scramjet-utils.js')
  ]){
    await new Promise((resolve,reject)=>{
      const tag=document.createElement('script');
      const asset=runtimeAsset(src);
      tag.src=asset;
      tag.onload=resolve;
      tag.onerror=()=>reject(Error('Could not load '+asset));
      document.head.append(tag);
    });
  }
  const registration=await navigator.serviceWorker.register(
    runtimeAsset(appPath(roots.worker)),
    {scope:appPath(roots.scope),updateViaCache:'none'}
  );
  const activatedWorker=await waitForWorker(registration);
  activeServiceWorker=activatedWorker;
  syncAdblockWithServiceWorker();
  const initialRoute=route();
  if(settings.tor&&!torEndpoint)throw Error('Tor is unavailable');
  const initialTransport=await selectV2Transport(initialRoute.name,initialRoute.url,stable);
  v2Controller=new window.$scramjetController.Controller({
    serviceworker:activatedWorker,
    transport:initialTransport.transport,
    config:{
      prefix:appPath(roots.prefix),
      scramjetPath:runtimeAsset(appPath(roots.scram+'/scramjet.js')),
      wasmPath:runtimeAsset(appPath(roots.scram+'/scramjet.wasm')),
      injectPath:runtimeAsset(appPath(roots.controller+'/controller.inject.js'))
    },
    scramjetConfig:{files:{wasm:runtimeAsset(appPath(roots.scram+'/scramjet.wasm'))}}
  });
  await v2Controller.wait();
  activeTransport=initialTransport.name+'|'+initialRoute.url;
  runtimeEngine=variant;
  const keepV2WorkerAlive=()=>{try{if(v2Controller&&registration.active)v2Controller.serviceWorkerController=registration.active;registration.active?.postMessage('keepalive');}catch{}};
  setInterval(keepV2WorkerAlive,15000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)keepV2WorkerAlive();});
  setInterval(()=>{if(ready&&!relayMatchesPreferredMode(staticWisp))void retryPreferredRelay('background').catch(error=>logDiagnostic('preferred relay retry failed',error?.message||error));},20000);
}

function measureStaticWispRelay(url,timeout=2200){
  return new Promise(resolve=>{
    let settled=false,socket=null,timer=0;
    const started=performance.now();
    const finish=opened=>{
      if(settled)return;
      settled=true;
      clearTimeout(timer);
      if(socket&&socket.readyState!==WebSocket.CLOSED){
        try{socket.close(opened?1000:1001,opened?'Wisp relay probe complete':'Wisp relay probe failed');}catch{}
      }
      resolve(opened?{url,ms:Math.max(0,Math.round(performance.now()-started))}:null);
    };
    timer=setTimeout(()=>finish(false),timeout);
    try{
      socket=new WebSocket(url);
      socket.binaryType='arraybuffer';
      // A relay is only ready after it sends its first Wisp control frame on
      // stream 0. Some servers accept the socket and close it without relaying.
      socket.addEventListener('message',event=>{
        try{
          const bytes=new Uint8Array(event.data);
          if(bytes.length>=5&&(bytes[0]===3||bytes[0]===5)&&bytes[1]===0&&bytes[2]===0&&bytes[3]===0&&bytes[4]===0)finish(true);
        }catch{}
      });
      socket.addEventListener('error',()=>finish(false),{once:true});
      socket.addEventListener('close',()=>finish(false),{once:true});
    }catch{finish(false);}
  });
}
function probeStaticWispRelay(url,timeout=2200){
  return measureStaticWispRelay(url,timeout).then(result=>result?result.url:'');
}
function wispProbeFrame(kind,stream,payload){
  const out=new Uint8Array(5+payload.length);
  out[0]=kind;out[1]=stream&255;out[2]=(stream>>8)&255;out[3]=(stream>>16)&255;out[4]=(stream>>24)&255;
  out.set(payload,5);
  return out;
}
// Confirm that the relay can carry real traffic: open a TCP stream to an HTTP
// test host and wait for response bytes. A relay that only completes the
// WebSocket handshake fails this check.
function verifyStaticWispRelay(url,timeout=3200){
  return new Promise(resolve=>{
    let settled=false,socket=null,timer=0,sockReady=false,sent=false;
    const started=performance.now();
    const finish=opened=>{
      if(settled)return;
      settled=true;
      clearTimeout(timer);
      if(socket&&socket.readyState===WebSocket.OPEN){try{socket.send(wispProbeFrame(4,1,new Uint8Array([2])));}catch{}}
      if(socket&&socket.readyState!==WebSocket.CLOSED){
        try{socket.close(opened?1000:1001,opened?'Wisp relay probe complete':'Wisp relay probe failed');}catch{}
      }
      resolve(opened?{url,ms:Math.max(0,Math.round(performance.now()-started))}:null);
    };
    timer=setTimeout(()=>finish(false),timeout);
    try{
      socket=new WebSocket(url);
      socket.binaryType='arraybuffer';
      socket.addEventListener('message',event=>{
        try{
          const bytes=new Uint8Array(event.data);
          if(bytes.length<5)return;
          const kind=bytes[0];
          const stream=(bytes[1]|(bytes[2]<<8)|(bytes[3]<<16)|(bytes[4]<<24))>>>0;
          if(!sockReady&&(kind===3||kind===5)&&stream===0){
            sockReady=true;
            const host='example.com';
            const body=new Uint8Array(3+host.length);
            body[0]=1;body[1]=80;body[2]=0;
            for(let i=0;i<host.length;i++)body[3+i]=host.charCodeAt(i);
            socket.send(wispProbeFrame(1,1,body));
            if(!sent){sent=true;socket.send(wispProbeFrame(2,1,new TextEncoder().encode('GET / HTTP/1.0\r\nHost: example.com\r\n\r\n')));}
            return;
          }
          if(stream===1&&kind===2&&bytes.length>5)finish(true);
          else if(kind===4)finish(false);
        }catch{finish(false);}
      });
      socket.addEventListener('error',()=>finish(false),{once:true});
      socket.addEventListener('close',()=>finish(false),{once:true});
    }catch{finish(false);}
  });
}
async function rankWorkerRelays(candidates,timeout=2200){
  const urls=[...new Set((candidates||configuredWorkerRelays).filter(Boolean))];
  const now=Date.now();
  const results=await Promise.all(urls.map(async url=>{
    const result=await measureStaticWispRelay(url,timeout);
    if(result)workerRelayCooldownUntil.delete(url);
    else workerRelayCooldownUntil.set(url,now+WORKER_RELAY_COOLDOWN_MS);
    return result;
  }));
  return results.filter(Boolean).sort((a,b)=>a.ms-b.ms);
}
async function probeStaticWispRelays(candidates,timeout=2600){
  for(const url of [...new Set(candidates.filter(Boolean))]){
    const result=await verifyStaticWispRelay(url,timeout);
    if(result)return result.url;
  }
  return '';
}
async function checkWispPoolHealth(endpoint,timeout=1800){
  let healthUrl;
  try{
    healthUrl=new URL(endpoint);
    healthUrl.protocol=healthUrl.protocol==='wss:'?'https:':'http:';
    healthUrl.pathname='/health';
    healthUrl.search='';
    healthUrl.hash='';
  }catch{return false;}
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),timeout);
  try{
    const response=await fetch(healthUrl.href,{method:'GET',cache:'no-store',mode:'cors',signal:controller.signal});
    if(!response.ok)return false;
    const data=await response.json();
    return data?.ready===true&&Number(data?.relays)>=1;
  }catch{return false;}
  finally{clearTimeout(timer);}
}

async function loadStaticWisp(){
  if(staticWispLoadPromise)return staticWispLoadPromise;
  staticWispLoadPromise=(async()=>{
    let configuredWorkers=[DEFAULT_WORKER_RELAY];
    let configuredProtocol=2;
    let poolEnabled=true;
    try{
      const response=await fetch(appPath('/static/wisp.txt'),{cache:'no-store'});
      if(response.ok){
        const configText=await response.text();
        const matches=[...configText.matchAll(/^WISP URL(?:\s+\d+)?:\s*(wss:\/\/\S+)/gim)].map(match=>match[1].endsWith('/')?match[1]:match[1]+'/');
        if(matches.length)configuredWorkers=[...new Set(matches)];
        const protocol=configText.match(/^WISP PROTOCOL:\s*([12])\s*$/im);
        if(protocol)configuredProtocol=Number(protocol[1]);
        const enabled=configText.match(/^WISP POOL ENABLED:\s*(true|false)\s*$/im);
        if(enabled)poolEnabled=enabled[1].toLowerCase()==='true';
      }
    }catch(error){
      logDiagnostic('Wisp relay config unavailable',error?.message||error);
    }
    configuredWorkerRelays=configuredWorkers.length?configuredWorkers:[DEFAULT_WORKER_RELAY];
    configuredStaticWisp=configuredWorkerRelays[0];
    configuredStaticWispProtocol=configuredProtocol;
    const mode=['auto','workers','anura','mercury'].includes(settings.relayMode)?settings.relayMode:'workers';
    const fallback=settings.relayFallback!==false;
    const externalOptions=EXTERNAL_WISP_RELAYS.map(item=>({name:item.name,url:item.url,protocol:2}));
    const anuraOption=externalOptions.find(item=>item.name==='anura');
    const mercuryOption=externalOptions.find(item=>item.name==='mercury');
    if(mode==='auto'){
      // Cloudflare Worker relays can complete a WebSocket handshake quickly yet
      // fail to open TCP/TLS streams to some sites. Test real traffic on public
      // relays first (anura.pro first) and use the Worker pool only as a fallback.
      status('Checking Wisp relays…');
      const verifiedPublic=await probeStaticWispRelays(EXTERNAL_WISP_URLS,2600);
      if(verifiedPublic){
        staticWisp=verifiedPublic;
        staticWispProtocol=2;
        staticWispLoadPromise=Promise.resolve(verifiedPublic);
        window.HummingProxyActiveRelay={mode:externalRelayName(verifiedPublic),url:staticWisp,protocol:2};
        logDiagnostic('Wisp public relay selected',verifiedPublic+' (verified traffic)');
        return;
      }
      logDiagnostic('Wisp public relays unavailable','No public relay passed the traffic check; checking the Cloudflare Worker pool');
    }
    status(mode==='workers'?'Checking Cloudflare Worker relays…':'Checking selected Wisp relay…');

    let workerPoolRanked=[];
    if((mode==='auto'&&poolEnabled)||mode==='workers'){
      workerPoolRanked=await rankWorkerRelays(configuredWorkerRelays,2600);
    }
    if(mode==='auto'&&poolEnabled&&workerPoolRanked.length){
      const picked=preferredWorkerRelay(workerPoolRanked);
      staticWisp=picked.url;
      staticWispProtocol=configuredProtocol;
      rememberWorkerRelay(picked.url);
      window.HummingProxyActiveRelay={mode:'workers',url:staticWisp,protocol:staticWispProtocol};
      logDiagnostic('Wisp relay pool ready',workerPoolRanked.map(item=>item.url+' '+item.ms+' ms').join(' · ')+' · selected '+staticWisp+' (Wisp v'+configuredProtocol+')');
      return;
    }
    if(mode==='auto'){
      logDiagnostic(poolEnabled?'Wisp relay pool unavailable':'Wisp relay pool disabled',
        poolEnabled?'Using direct Wisp fallback while the Cloudflare relays are unavailable':'Using direct Wisp fallback until the Cloudflare relays are deployed');
    }

    if(mode==='workers'){
      if(workerPoolRanked.length){
        const picked=preferredWorkerRelay(workerPoolRanked);
        staticWisp=picked.url;
        staticWispProtocol=configuredProtocol;
        rememberWorkerRelay(picked.url);
        window.HummingProxyActiveRelay={mode:'workers',url:staticWisp,protocol:staticWispProtocol};
        logDiagnostic('Wisp relay selected',staticWisp+' ('+picked.ms+' ms, Wisp v'+staticWispProtocol+')');
        return;
      }
      if(!fallback){
        staticWisp=configuredWorkerRelays[0];
        staticWispProtocol=configuredProtocol;
        rememberWorkerRelay(staticWisp);
        window.HummingProxyActiveRelay={mode:'workers',url:staticWisp,protocol:staticWispProtocol};
        logDiagnostic('Wisp relay check inconclusive','No Cloudflare Worker relay completed a WebSocket handshake; proceeding with '+staticWisp);
        return;
      }
    }

    // Probe one external relay at a time so a successful connection is not
    // accompanied by errors from a socket that was opened only to race it.
    let candidates;
    if(mode==='workers'||mode==='auto')candidates=externalOptions;
    else if(mode==='anura')candidates=fallback?[anuraOption,...externalOptions.filter(item=>item!==anuraOption)]:[anuraOption];
    else if(mode==='mercury')candidates=fallback?[mercuryOption,...externalOptions.filter(item=>item!==mercuryOption)]:[mercuryOption];
    else candidates=externalOptions;
    let selected=null;
    if(mode==='auto'){
      // Public relays were already probed above; avoid another full timeout cycle.
      selected=externalOptions[0];
    }else{
      for(const candidate of candidates){
        if(await verifyStaticWispRelay(candidate.url,3200)){selected=candidate;break;}
      }
    }
    if(selected){
      staticWisp=selected.url;
      staticWispProtocol=selected.protocol;
      if(mode==='auto')logDiagnostic('Wisp relay check inconclusive','No relay passed the traffic check; proceeding with '+staticWisp);
      else logDiagnostic('Wisp relay selected',selected.url+' (Wisp v'+staticWispProtocol+')');
    }else{
      selected=candidates[0];
      staticWisp=selected.url;
      staticWispProtocol=selected.protocol;
      logDiagnostic('Wisp relay check inconclusive','No direct Wisp relay completed a WebSocket handshake; proceeding with '+staticWisp);
    }
    if(['workers','anura','mercury'].includes(mode)&&fallback&&selected.name!==mode){
      // Keep the saved relay preference so a temporary outage does not replace it.
      logDiagnostic('Wisp relay fallback',mode+' relay did not connect; using '+selected.name+' for this session');
      status('Relay switched to '+selected.name+' because the '+mode+' relay did not connect');
    }
    window.HummingProxyActiveRelay={mode:isWorkerRelay(staticWisp)?'workers':externalRelayName(staticWisp),url:staticWisp,protocol:staticWispProtocol};
  })();
  return staticWispLoadPromise;
}
async function initializeStatic(){
  status('Loading Static Scramjet…');
  await loadStaticWisp();
  await import(runtimeAsset(appPath('/static/scramjet-engine/scramjet.js')));
  if(!window.$scramjetLoadController)throw Error('Static Scramjet library unavailable');
  const {ScramjetController}=window.$scramjetLoadController();
  scramjet=new ScramjetController({
    prefix:appPath('/static/scramjet/'),
    files:{wasm:runtimeAsset(appPath('/static/scramjet-engine/scramjet.wasm')),all:runtimeAsset(appPath('/static/scramjet-engine/scramjet-all.js')),sync:runtimeAsset(appPath('/static/scramjet-engine/scramjet-sync.js'))}
  });
  status('Initializing Static Scramjet storage…');
  await scramjet.init();
  status('Registering Static Scramjet worker…');
  const registration=await navigator.serviceWorker.register(runtimeAsset(appPath('/static/sw.js')),{scope:appPath('/static/'),updateViaCache:'none'});
  await waitForWorker(registration);
  if(!window._0zzl94?._ak44v7){
    await new Promise((resolve,reject)=>{
      const tag=document.createElement('script');tag.src=runtimeAsset(appPath('/static/bare-mux/bare-mux.js'));
      tag.onload=resolve;tag.onerror=()=>reject(Error('Static BareMux library failed to load'));document.head.append(tag);
    });
  }
  if(!window._0zzl94?._ak44v7)throw Error('Static BareMux API unavailable');
  mux=new window._0zzl94._ak44v7(appPath('/static/bare-mux/bare-mux-worker.js'));
  runtimeEngine='static';
}
async function initializeV1(){
      if(isPagesHost&&!settings.tor)await loadStaticWisp();
      if(!window.$scramjetLoadController){
        await new Promise((resolve,reject)=>{
          const tag=document.createElement('script');
          tag.src=runtimeAsset(appPath('/scram/scramjet.all.js'));
          tag.onload=resolve;
          tag.onerror=()=>reject(Error('Could not load '+tag.src));
          document.head.append(tag);
        });
      }
      if(!window.$scramjetLoadController)throw Error('Scramjet library unavailable');
      const {ScramjetController}=window.$scramjetLoadController();
      scramjet=new ScramjetController({prefix:appPath('/service/'),files:{wasm:runtimeAsset(appPath('/scram/scramjet.wasm.wasm')),all:runtimeAsset(appPath('/scram/scramjet.all.js')),sync:runtimeAsset(appPath('/scram/scramjet.sync.js'))}});
      status('Initializing Scramjet storage…');
      await scramjet.init();
      status('Registering service worker…');
      const registration=await navigator.serviceWorker.register(runtimeAsset(appPath('/sw-v1-runtime.js')),{scope:appPath('/'),updateViaCache:'none'});
      await waitForWorker(registration);
      const {BareMuxConnection}=window.BareMux||await import(runtimeAsset(appPath('/baremux/index.mjs')));
      mux=new BareMuxConnection(runtimeAsset(appPath('/baremux/worker.js')));
      runtimeEngine='1';
}
async function diagnosticsText(){
  const t=currentTab(),f=t?.frame?.frame;
  const rect=f?.getBoundingClientRect();
  let workers=[];
  try{workers=(await navigator.serviceWorker.getRegistrations()).map(r=>({scope:r.scope,active:r.active?.state||'none',waiting:r.waiting?.state||'none'}));}catch(e){workers=['unavailable: '+e.message];}
  const workerPath=runtimeEngine==='2-stable'?appPath('/v2-stable/'):runtimeEngine==='2'?appPath('/v2/'):runtimeEngine==='static'?appPath('/static/'):'/';
  const workerScope=new URL(workerPath,location.origin).href;
  const engineWorker=workers.find(w=>w.scope===workerScope);
  const pageUrl=String(t?.url||'');
  let pageNote='No destination-page diagnosis is available. An iframe load event alone does not prove successful rendering.';
  if(/google\.com\/sorry|\/sorry\/index|recaptcha/i.test(pageUrl))pageNote='Google returned a verification/challenge page. That is a destination-site response, not by itself evidence of a Scramjet startup failure.';
  else if(runtimeEngine&&ready)pageNote='Scramjet runtime initialized. A destination may still show its own block, challenge, or unsupported-page response.';
  else if(!runtimeEngine)pageNote='No Scramjet runtime completed initialization.';
  const frameNote=!f?'No frame has been created.':(!f.isConnected?'Frame is detached.':((f.classList.contains('hidden')||(rect&&rect.width===0&&rect.height===0))?'Frame is hidden or has zero layout size; this can be expected when its tab is inactive or the New Tab overlay is displayed.':'Frame is attached with a non-zero layout size.'));
  const lines=[
    'HummingProxy diagnostics',
    'Time: '+new Date().toISOString(),
    'Browser: '+navigator.userAgent,
    'Origin: '+location.origin,
    'Proxy-only mode: '+Boolean(proxyOnlyMode()),
    'Custom search URL: '+location.origin+appPath('/search?q=%s'),
    'Embedded: '+(window.top!==window),
    'Direct HummingWeb mount: '+directIntegrated,
    'Secure context: '+window.isSecureContext,
    'Preferred engine: '+(settings.scramjetVersion==='static'?'Static Scramjet':'Scramjet '+scramjetEngineLabel(settings.scramjetVersion)),
    'Active engine: '+(runtimeEngine==='static'?'Static Scramjet':runtimeEngine?'Scramjet '+scramjetEngineLabel(runtimeEngine):'none'),
    'Engine initialized: '+Boolean(runtimeEngine),
    'Fallback used: '+(fallbackV2Stable?'yes — Scramjet 2.1.0':fallbackV2?'yes — Scramjet 2.0.67-alpha.2':fallbackV1?'yes — Scramjet 1.1.0':fallbackStatic?'yes — Static Scramjet':'no'),
    'Fallback reason: '+(fallbackReason||'none'),
    'Engine controller: '+((runtimeEngine==='2'||runtimeEngine==='2-stable')?(v2Controller?'Scramjet 2 controller ready':'Scramjet 2 controller missing'):runtimeEngine==='static'?(scramjet?'Static Scramjet controller created':'Static controller missing'):(runtimeEngine==='1'?(scramjet?'Scramjet 1 controller created':'Scramjet 1 controller missing'):'none')),
    'Engine service worker: '+(engineWorker?engineWorker.active:'not registered for '+workerPath),
    'Storage policy hint: '+(window.top!==window?'Third-party iframe; browser storage partitioning or denial possible':'Top-level page'),
    'Storage repair: '+storageRepair,
    'Transport: '+settings.transport,
    'Active transport configured: '+Boolean(activeTransport),
    'Tor selected: '+settings.tor,
    'Page: '+(pageUrl||'none'),
    'Page assessment: '+pageNote,
    'Frame present: '+Boolean(f),
    'Frame attached: '+Boolean(f?.isConnected),
    'Frame hidden: '+Boolean(f?.classList.contains('hidden')),
    'Frame dimensions: '+(rect?Math.round(rect.width)+'x'+Math.round(rect.height):'none'),
    'Frame src: '+(f?.getAttribute('src')||'none'),
    'Frame loading: '+Boolean(t?.busy),
    'Time to first proxied document: '+(Number.isFinite(t?.lastDocumentWaitMs)?(t.lastDocumentWaitMs/1000).toFixed(2)+'s':'not measured yet'),
    'Time to full iframe load: '+(Number.isFinite(t?.lastFrameLoadMs)?(t.lastFrameLoadMs/1000).toFixed(2)+'s':'not measured yet'),
    'Time from request dispatch to full iframe load: '+(Number.isFinite(t?.lastResponseWaitMs)?(t.lastResponseWaitMs/1000).toFixed(2)+'s':'not measured yet'),
    'Device hints: '+(navigator.hardwareConcurrency||'unknown')+' logical CPU cores; '+(navigator.deviceMemory? navigator.deviceMemory+' GB reported RAM':'RAM estimate unavailable'),
    'Frame presentation: '+frameNote,
    'Top-level service worker controller: '+(navigator.serviceWorker.controller?.scriptURL||'none'),
    'Registrations: '+JSON.stringify(workers),
    'Events: '+JSON.stringify(diagnosticEvents,null,2)
  ];
  return lines.join('\n');
}
async function refreshDiagnostics(){ $('diagnosticsOutput').textContent=await diagnosticsText(); }
if($('diagnosticsBtn'))$('diagnosticsBtn').onclick=()=>{$('diagnosticsPanel').classList.toggle('hidden');if(!$('diagnosticsPanel').classList.contains('hidden'))void refreshDiagnostics();};
if($('closeDiagnostics'))$('closeDiagnostics').onclick=()=>$('diagnosticsPanel').classList.add('hidden');
if($('refreshDiagnostics'))$('refreshDiagnostics').onclick=()=>void refreshDiagnostics();
if($('copyDiagnostics'))$('copyDiagnostics').onclick=async()=>{const content=await diagnosticsText();try{await navigator.clipboard.writeText(content);status('Diagnostics copied');}catch{const area=document.createElement('textarea');area.value=content;document.body.append(area);area.select();document.execCommand('copy');area.remove();status('Diagnostics copy attempted');}};
if($('recoveryDismiss'))$('recoveryDismiss').onclick=hideRecovery;
if($('recoveryRetry'))$('recoveryRetry').onclick=()=>location.reload();

let hummingSuggestionSequence=0;
function getProxiedAutocompleteWindow(){
  // Search suggestions must travel through an already initialized Scramjet frame.
  // Never fall back to the page's native fetch or a direct script request.
  const candidates=[currentTab(),...tabs].filter(Boolean);
  for(const tab of candidates){
    const frame=tab.frame?.frame;
    if(!frame?.isConnected||!/^https?:\/\//i.test(tab.url||''))continue;
    try{
      const page=frame.contentWindow;
      const doc=frame.contentDocument;
      if(!page||!doc?.documentElement||doc.readyState==='loading'||typeof page.fetch!=='function')continue;
      if(page.location.origin!==location.origin)continue;
      return page;
    }catch{}
  }
  return null;
}
function installGoogleSearchSuggestions(){
  if(window.__hummingSearchSuggestionsInstalled)return;
  window.__hummingSearchSuggestionsInstalled=true;
  const style=document.createElement('style');
  style.id='hummingGoogleSearchSuggestions';
  style.textContent=[
    "#hummingProxyApp .hp-autocomplete-wrap{position:relative;z-index:210;flex:1 1 auto;min-width:0;width:100%}",
    "#hummingProxyApp #home .search-container{position:relative;z-index:210;overflow:visible!important}",
    "#hummingProxyApp #home{overflow:visible!important}",
    "#hummingProxyApp #searchForm>.hp-autocomplete-wrap{flex:1 1 auto;width:auto;min-width:0}",
    "#hummingProxyApp #browserForm .hp-autocomplete-wrap{flex:1 1 auto;width:auto}",
    "#hummingProxyApp .empty-tab-form>.hp-autocomplete-wrap{flex:1 1 auto;width:auto}",
    "#hummingProxyApp .hp-autocomplete-wrap>.hp-suggestions{display:none;position:absolute;z-index:15000;left:0;right:0;top:calc(100% + 6px);max-height:min(340px,52vh);overflow-y:auto;overscroll-behavior:contain;padding:6px;color:#e8eaed;background:rgba(31,33,39,.985);border:1px solid rgba(255,255,255,.13);border-radius:12px;box-shadow:0 12px 34px rgba(0,0,0,.42);text-align:left;backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px)}",
    "#hummingProxyApp .hp-autocomplete-wrap[data-suggestions-open=true]>.hp-suggestions{display:block}",
    "#hummingProxyApp .hp-suggestion{display:flex!important;align-items:center!important;gap:12px!important;width:100%!important;min-width:0!important;min-height:38px!important;height:auto!important;margin:0!important;padding:8px 11px!important;text-align:left!important;color:#e8eaed!important;background:transparent!important;border:0!important;border-radius:7px!important;box-shadow:none!important;font:400 14px/1.35 Arial,sans-serif!important;text-shadow:none!important;transform:none!important;cursor:pointer!important}",
    "#hummingProxyApp .hp-suggestion:hover,#hummingProxyApp .hp-suggestion[aria-selected=true]{background:rgba(255,255,255,.105)!important}",
    "#hummingProxyApp .hp-suggestion-icon{display:grid;place-items:center;flex:0 0 18px;width:18px;height:18px;color:rgba(232,234,237,.62);font:400 18px/18px Arial,sans-serif}",
    "#hummingProxyApp .hp-suggestion-label{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    "#hummingProxyApp .hp-suggestions::-webkit-scrollbar{width:6px}",
    "#hummingProxyApp .hp-suggestions::-webkit-scrollbar-thumb{background:rgba(255,255,255,.2);border-radius:8px}",
    "@media(prefers-reduced-motion:reduce){#hummingProxyApp .hp-suggestion{transition:none!important}}"
  ].join("");
  document.head.append(style);

  const inputs=['address','browserAddress','emptyTabAddress'].map(id=>$(id)).filter(Boolean);
  const hideAll=()=>inputs.forEach(input=>input._hpAutocomplete?.hide());
  inputs.forEach(input=>{
    if(input.dataset.hpAutocomplete==='true')return;
    input.dataset.hpAutocomplete='true';
    const wrapper=document.createElement('div');
    wrapper.className='hp-autocomplete-wrap';
    input.parentNode.insertBefore(wrapper,input);
    wrapper.append(input);
    const panel=document.createElement('div');
    panel.className='hp-suggestions';
    panel.id='hpSuggestions-'+input.id;
    panel.setAttribute('role','listbox');
    panel.setAttribute('aria-label','Google search suggestions');
    wrapper.append(panel);
    input.setAttribute('aria-autocomplete','list');
    input.setAttribute('aria-controls',panel.id);
    input.setAttribute('aria-expanded','false');

    let suggestions=[],activeIndex=-1,debounceTimer=0,activeRequest=null,latestQuery='';
    let missingProxyFrameLogged=false;
    const paintActive=()=>{
      const rows=panel.querySelectorAll('.hp-suggestion');
      rows.forEach((row,index)=>{
        const selected=index===activeIndex;
        row.setAttribute('aria-selected',String(selected));
        if(selected)input.setAttribute('aria-activedescendant',row.id);
      });
      if(activeIndex<0)input.removeAttribute('aria-activedescendant');
    };
    const close=()=>{
      wrapper.dataset.suggestionsOpen='false';
      input.setAttribute('aria-expanded','false');
      input.removeAttribute('aria-activedescendant');
      activeIndex=-1;
      paintActive();
    };
    const cancelRequest=()=>{
      if(!activeRequest)return;
      const request=activeRequest;
      activeRequest=null;
      clearTimeout(request.timeout);
      try{request.controller?.abort();}catch{}
    };
    const finishRequest=(request,items)=>{
      if(activeRequest!==request)return;
      activeRequest=null;
      clearTimeout(request.timeout);
      if(input.value.trim()!==request.query||document.activeElement!==input)return;
      suggestions=Array.isArray(items)?items.filter(value=>typeof value==='string'&&value.trim()).slice(0,8):[];
      logDiagnostic('Proxied Google autocomplete response',request.query+': '+suggestions.length+' suggestions');
      activeIndex=-1;
      render();
    };
    const render=()=>{
      panel.replaceChildren();
      suggestions.forEach((value,index)=>{
        const row=document.createElement('button');
        row.type='button';
        row.className='hp-suggestion';
        row.id=panel.id+'-'+index;
        row.setAttribute('role','option');
        row.setAttribute('aria-selected','false');
        const icon=document.createElement('span');
        icon.className='hp-suggestion-icon';
        icon.textContent='⌕';
        const label=document.createElement('span');
        label.className='hp-suggestion-label';
        label.textContent=value;
        row.append(icon,label);
        row.addEventListener('pointerdown',event=>event.preventDefault());
        row.addEventListener('click',()=>choose(value));
        panel.append(row);
      });
      wrapper.dataset.suggestionsOpen=String(suggestions.length>0);
      input.setAttribute('aria-expanded',String(suggestions.length>0));
      paintActive();
    };
    const choose=value=>{
      input.value=value;
      close();
      suggestions=[];
      if(input.form?.requestSubmit)input.form.requestSubmit();
      else if(input.id==='address')submitHomeSearch();
      else void navigate(value);
    };
    const fetchSuggestions=query=>{
      cancelRequest();
      const page=getProxiedAutocompleteWindow();
      if(!page){
        suggestions=[];
        close();
        panel.replaceChildren();
        if(!missingProxyFrameLogged){
          logDiagnostic('autocomplete skipped','No loaded Scramjet frame was available; no direct network request was made.');
          missingProxyFrameLogged=true;
        }
        return;
      }
      missingProxyFrameLogged=false;
      const endpoint=new URL('https://suggestqueries.google.com/complete/search');
      endpoint.searchParams.set('client','firefox');
      endpoint.searchParams.set('hl','en');
      endpoint.searchParams.set('oe','UTF-8');
      endpoint.searchParams.set('q',query);
      const Controller=page.AbortController;
      const controller=typeof Controller==='function'?new Controller():null;
      const request={query,controller,timeout:0};
      activeRequest=request;
      request.timeout=setTimeout(()=>{
        try{controller?.abort();}catch{}
        finishRequest(request,[]);
      },3500);
      const options={method:'GET',cache:'no-store',credentials:'omit'};
      if(controller)options.signal=controller.signal;
      // This fetch is invoked in the Scramjet-controlled page realm, so its
      // request is rewritten through HummingProxy and the configured Wisp relay.
      Promise.resolve().then(()=>page.fetch(endpoint.href,options)).then(async response=>{
        if(!response.ok)throw Error('Proxy returned HTTP '+response.status);
        const payload=await response.json();
        const items=Array.isArray(payload)&&Array.isArray(payload[1])?payload[1]:[];
        finishRequest(request,items);
      }).catch(error=>{
        if(activeRequest!==request)return;
        logDiagnostic('Proxied Google autocomplete error',error?.message||String(error));
        finishRequest(request,[]);
      });
    };
    const looksLikeAddress=value=>/^(?:https?:\/\/|ftp:\/\/|www\.)/i.test(value)||/^[^\s/]+\.[a-z]{2,}(?::\d+)?(?:\/|$)/i.test(value);
    const requestFor=value=>{
      clearTimeout(debounceTimer);
      latestQuery=value;
      cancelRequest();
      if(settings.engine!=='google'||value.length<2||looksLikeAddress(value)){
        suggestions=[];close();panel.replaceChildren();return;
      }
      debounceTimer=setTimeout(()=>fetchSuggestions(value),220);
    };
    input.addEventListener('input',()=>requestFor(input.value.trim()));
    input.addEventListener('focus',()=>{
      if(suggestions.length&&input.value.trim()===latestQuery)render();
    });
    input.addEventListener('keydown',event=>{
      if(wrapper.dataset.suggestionsOpen!=='true')return;
      if(event.key==='ArrowDown'||event.key==='ArrowUp'){
        event.preventDefault();
        const count=suggestions.length;
        if(!count)return;
        activeIndex=event.key==='ArrowDown'?(activeIndex+1)%count:(activeIndex<=0?count-1:activeIndex-1);
        paintActive();
      }else if(event.key==='Enter'&&activeIndex>=0){
        event.preventDefault();
        event.stopPropagation();
        choose(suggestions[activeIndex]);
      }else if(event.key==='Escape'){
        event.preventDefault();
        close();
      }
    });
    input.form?.addEventListener('submit',close);
    input._hpAutocomplete={hide:close};
    document.addEventListener('pointerdown',event=>{
      if(!wrapper.contains(event.target))close();
    });
  });
  if($('engine'))$('engine').addEventListener('change',hideAll);
}

function submitHomeSearch(){
  const input=$('address');
  const query=String(input?.value||'').trim();
  if(!query){status('Enter a search or website address.');input?.focus();return;}
  logDiagnostic('home search submitted',query);
  void navigate(query);
}
// The early HTML guard owns home-form submission so it can intercept Enter
// before the runtime has finished initializing. The input key handler below
// still supports Enter directly once the app is running.
if($('browserForm'))$('browserForm').onsubmit=e=>{e.preventDefault();void navigate($('browserAddress').value);};

if($('emptyTabForm'))$('emptyTabForm').onsubmit=e=>{e.preventDefault();void navigate($('emptyTabAddress').value);};
installGoogleSearchSuggestions();
// Native form submission is handled once by the submit listeners above. Avoid
// synthesizing another request from keydown when Enter also submits the form.
let settingsFocusReturn=null;
function setSettingsVisible(visible){
  const panel=$('settings');
  if(!panel)return;
  const open=visible===true;
  const wasOpen=!panel.classList.contains('hidden');
  if(open&&!wasOpen)settingsFocusReturn=document.activeElement;
  panel.classList.toggle('hidden',!open);
  panel.setAttribute('role','region');
  panel.removeAttribute('aria-modal');
  panel.setAttribute('aria-label','Customize HummingProxy');
  for(const id of ['settingsBtn','browserSettings']){
    const button=$(id);
    if(button)button.setAttribute('aria-expanded',String(open));
  }
  if(open){
    updateCustomSearchUrl();
    void refreshTor();
    $('closeSettings')?.focus({preventScroll:true});
  }else if(wasOpen){
    const target=settingsFocusReturn;
    settingsFocusReturn=null;
    if(target instanceof HTMLElement&&target.isConnected)target.focus({preventScroll:true});
  }
}
function toggleSettings(){setSettingsVisible($('settings')?.classList.contains('hidden'));}
if($('customizeHummingProxy'))$('customizeHummingProxy').onclick=()=>setSettingsVisible(true);
if($('settingsBtn'))$('settingsBtn').onclick=toggleSettings;
if($('copySearchUrl'))$('copySearchUrl').onclick=async()=>{updateCustomSearchUrl();const value=$('customSearchUrl').value;try{await navigator.clipboard.writeText(value);status('Custom search URL copied');}catch{const field=$('customSearchUrl');field.focus();field.select();try{document.execCommand('copy');status('Custom search URL copied');}catch{status('Select and copy the search URL manually');}}};
if($('copyIframeSearchUrl'))$('copyIframeSearchUrl').onclick=async()=>{updateCustomSearchUrl();const value=$('iframeSearchUrl').value;try{await navigator.clipboard.writeText(value);status('Iframe search URL copied');}catch{const field=$('iframeSearchUrl');field.focus();field.select();try{document.execCommand('copy');status('Iframe search URL copied');}catch{status('Select and copy the iframe search URL manually');}}};
if($('browserSettings'))$('browserSettings').onclick=toggleSettings;
if($('closeSettings'))$('closeSettings').onclick=()=>setSettingsVisible(false);
(appRoot||document).addEventListener('keydown',event=>{
  if(event.key==='Escape'&&!$('settings')?.classList.contains('hidden')){
    event.preventDefault();
    setSettingsVisible(false);
  }
});
document.addEventListener('pointerdown',event=>{
  const panel=$('settings');
  if(!panel||panel.classList.contains('hidden'))return;
  if(event.target===appRoot)setSettingsVisible(false);
});

if($('clearSiteData'))$('clearSiteData').onclick=async()=>{
  if(!confirm('Clear ALL HummingProxy data for '+location.origin+'? This removes saved tabs, bookmarks, settings, customizations, cached files, and Scramjet cookies for sites opened in the proxy. You will be signed out of Google and other sites inside HummingProxy. This cannot be undone.'))return;
  const button=$('clearSiteData'), output=$('clearSiteDataStatus');
  button.disabled=true;output.textContent='Closing proxy connections and clearing site data…';
  const issues=[];
  try{
    for(const tab of tabs)if(tab.frame)dropFrame(tab);
    if(hummingSuggestionTab?.frame)dropFrame(hummingSuggestionTab);
    hummingSuggestionTab=null;
    if('serviceWorker' in navigator){
      const registrations=await navigator.serviceWorker.getRegistrations();
      for(const registration of registrations){try{await registration.unregister();}catch(error){issues.push('Worker: '+error.message);}}
    }
    if('caches' in window){for(const key of await caches.keys()){try{await caches.delete(key);}catch(error){issues.push('Cache: '+error.message);}}}
    if('indexedDB' in window){
      let names=['$scramjet'];
      if(typeof indexedDB.databases==='function'){
        try{names=[...new Set([...names,...(await indexedDB.databases()).map(db=>db.name).filter(Boolean)])];}catch(error){issues.push('Database listing: '+error.message);}
      }
      for(const name of names){
        const outcome=await new Promise(resolve=>{
          let settled=false;
          const finish=message=>{if(settled)return;settled=true;clearTimeout(timeout);resolve(message);};
          const timeout=setTimeout(()=>finish('Database '+name+' deletion timed out; close other HummingProxy tabs and retry.'),4500);
          try{
            const request=indexedDB.deleteDatabase(name);
            request.onsuccess=()=>finish('');
            request.onerror=()=>finish('Database '+name+': '+(request.error?.message||'unknown error'));
            request.onblocked=()=>finish('Database '+name+' is blocked by another open tab or worker.');
          }catch(error){finish('Database '+name+': '+error.message);}
        });
        if(outcome)issues.push(outcome);
      }
    }
    if(issues.length){output.textContent='Not fully cleared: '+issues.join(' ')+' Close other HummingProxy tabs and retry.';return;}
    try{localStorage.clear();}catch(error){issues.push('Local storage: '+error.message);}
    try{sessionStorage.clear();}catch(error){issues.push('Session storage: '+error.message);}
    if(issues.length){output.textContent=issues.join(' ');return;}
    output.textContent='Site data cleared. Reloading…';
    location.replace(location.pathname+'?reset='+Date.now());
  }catch(error){output.textContent='Could not clear data: '+(error.message||error);}
  finally{button.disabled=false;}
};

if($('engine'))$('engine').onchange=e=>{settings.engine=e.target.value;persist();};
if($('pathSearch'))$('pathSearch').onchange=e=>{settings.pathSearch=e.target.checked;persist();};
if($('proxyOnly'))$('proxyOnly').onchange=e=>{
  settings.proxyOnly=e.target.checked;persist();applyAppearance();
  if(proxyOnlyMode()){$('home').classList.add('hidden');$('home').style.setProperty('display','none','important');$('browser').classList.remove('hidden');$('emptyTab').classList.add('hidden');}
  else if(!proxyOnlyMode()&&!currentTab()?.url&&!currentTab()?.frame){$('browser').classList.add('hidden');$('home').classList.remove('hidden');}
};
if($('historyEnabled'))$('historyEnabled').onchange=e=>{if(e.target.checked&&!confirm('Save HummingProxy in-app browsing history on this device? Visited URLs may be stored locally. Back and Forward will still work during this session when this is off. This does not control network or server-side logs.')){e.target.checked=false;return;}settings.historyEnabled=e.target.checked;persist();saveData();updateUI();};
if($('customTabTitle'))$('customTabTitle').oninput=e=>{settings.customTabTitle=e.target.value.slice(0,80);persist();applyAppearance();};
if($('customFavicon'))$('customFavicon').onchange=e=>{settings.customFavicon=safeImage(e.target.value);e.target.value=settings.customFavicon;persist();applyAppearance();};
if($('autoFallback'))$('autoFallback').onchange=e=>{settings.autoFallback=e.target.checked;persist();};
if($('adblock'))$('adblock').onchange=e=>{settings.adblock=e.target.checked;persist();tabs.forEach(ads);syncAdblockWithServiceWorker();};
if($('showBookmarks'))$('showBookmarks').onchange=e=>{settings.bookmarksVisible=e.target.checked;persist();drawBookmarks();};
if($('tabLayout'))$('tabLayout').onchange=e=>{settings.tabLayout=['top','left','right','bottom'].includes(e.target.value)?e.target.value:'top';persist();applyTabLayout();};
const newTabAppearanceBindings={
  newTabUseSiteColors:'newTabUseSiteColors',
  newTabStyle:'newTabStyle',
  newTabColorA:'newTabColorA',
  newTabColorB:'newTabColorB',
  newTabAccent:'newTabAccent',
  newTabDim:'newTabDim',
  newTabBackground:'newTabBackground'
};
Object.entries(newTabAppearanceBindings).forEach(([id,key])=>{
  const control=$(id);if(!control)return;
  const update=()=>{
    let value=control.type==='checkbox'?control.checked:control.value;
    if(key==='newTabBackground')value=safeImage(value);
    if(key==='newTabDim')value=Math.max(0,Math.min(90,Number(value)||0));
    if(['newTabColorA','newTabColorB','newTabAccent'].includes(key)&&!validHex(value))return;
    settings[key]=value;
    if(key!=='newTabUseSiteColors'){
      settings.newTabUseSiteColors=false;
      settings.newTabPreset='';
    }
    persist();syncAppearanceControls();applyAppearance();
    if(key==='newTabDim'&&$('newTabDimValue'))$('newTabDimValue').textContent=`${value}%`;
    document.querySelectorAll('[data-newtab-preset]').forEach(button=>button.setAttribute('aria-pressed','false'));
  };
  control.addEventListener(control.type==='range'||control.type==='color'?'input':'change',update);
});
const NEW_TAB_PRESETS={
  midnight:{a:'#293951',b:'#07101e',accent:'#8ab4f8'},
  ocean:{a:'#17516c',b:'#071b35',accent:'#69c8e7'},
  forest:{a:'#2e604a',b:'#091d18',accent:'#8bd6a5'},
  sunset:{a:'#a5574c',b:'#21172d',accent:'#f0b38b'},
  slate:{a:'#68758b',b:'#171d29',accent:'#b4c1d5'},
  violet:{a:'#604c91',b:'#17122b',accent:'#c3a5ff'}
};
document.querySelectorAll('[data-newtab-preset]').forEach(button=>{
  button.onclick=()=>{
    const preset=NEW_TAB_PRESETS[button.dataset.newtabPreset];if(!preset)return;
    settings.newTabUseSiteColors=false;settings.newTabStyle='gradient';
    settings.newTabColorA=preset.a;settings.newTabColorB=preset.b;settings.newTabAccent=preset.accent;
    settings.newTabPreset=button.dataset.newtabPreset;
    persist();syncAppearanceControls();applyAppearance();
  };
});
async function changeRoute(key,value){
  if(key==='relayMode'&&!['auto','workers','anura','mercury'].includes(value))value='workers';
  const old=settings[key];settings[key]=value;persist();
  try{
    if(ready){
      if(key==='relayMode'&&isPagesHost&&!settings.tor){
        staticWispLoadPromise=null;
        await loadStaticWisp();
      }
      await switchTransport();
      const t=currentTab();
      if(t?.url&&!isHomeVisible()){
        if(t.frame)dropFrame(t);
        t.busy=false;
        t.pendingNavigationUrl='';
        await navigate(t.url,false);
      }
    }
  }catch(e){
    settings[key]=old;persist();
    $('transport').value=settings.transport;
    if($('relayMode'))$('relayMode').value=settings.relayMode;
    $('tor').checked=settings.tor;
    activeTransport='';alert(e.message);
  }
}
if($('scramjetVersion'))$('scramjetVersion').onchange=e=>{
  const next=e.target.value;
  if(next===settings.scramjetVersion)return;
  if(isPagesHost&&next==='static'){e.target.value=settings.scramjetVersion;return;}
  settings.scramjetVersion=next;persist();location.reload();
};
if($('transport'))$('transport').onchange=e=>changeRoute('transport',e.target.value);
if($('relayMode'))$('relayMode').onchange=e=>changeRoute('relayMode',e.target.value);
if($('tor'))$('tor').onchange=e=>changeRoute('tor',e.target.checked);
function home(){
  loading(false);
  $('settings').classList.add('hidden');
  $('diagnosticsPanel').classList.add('hidden');
  hideRecovery();
  $('homeBtnTop')?.closest('.top-button-container')?.classList.toggle('hidden',proxyOnlyMode());
  for(const tab of tabs)if(tab.frame?.frame){tab.frame.frame.classList.add('hidden');tab.frame.frame.style.pointerEvents='none';}
  if(proxyOnlyMode()){
    $('home').classList.add('hidden');$('home').style.setProperty('display','none','important');
    $('home').style.setProperty('display','none','important');
    $('browser').classList.remove('hidden');
    $('emptyTab').classList.add('hidden');
  }else{
    $('browser').classList.add('hidden');
    $('home').classList.remove('hidden');
    $('home').style.removeProperty('display');
    $('home').style.pointerEvents='auto';
  }
  $('address').disabled=false;
  $('go').disabled=false;
}
function isolateProxyTabControlClicks(event){
  const target=event.target instanceof Element?event.target.closest('#newTab,.tab-pick,.tab-close'):null;
  if(!target||!appRoot?.contains(target))return;
  event.preventDefault();
  event.stopImmediatePropagation();
  if(target.id==='newTab'){createTab();return;}
  const item=target.closest('.tab[data-tab-id]');
  const id=Number(item?.dataset.tabId);
  if(!Number.isInteger(id))return;
  if(target.classList.contains('tab-pick'))activate(id);
  else if(target.classList.contains('tab-close'))closeTab(id);
}
// Run before document-level navigation handlers; these controls belong to the proxy.
window.addEventListener('click',isolateProxyTabControlClicks,true);

if($('homeBtnTop'))if($('homeBtnTop'))$('homeBtnTop').onclick=home;
if($('homeBtn'))if($('homeBtn'))$('homeBtn').onclick=home;
if($('newTab'))$('newTab').onclick=event=>{event.preventDefault();event.stopPropagation();createTab();};
if($('minimizeBrowserWindow'))$('minimizeBrowserWindow').onclick=()=>{saveData();home();};
if($('closeBrowserWindow'))$('closeBrowserWindow').onclick=()=>{
  for(const tab of tabs){
    if(tab.metadataObserver){tab.metadataObserver.disconnect();tab.metadataObserver=null;}
    if(tab.frame){dropFrame(tab);tab.frame=null;}
  }
  tabs.length=0;
  current=null;
  setSettingsVisible(false);
  home();
  updateUI();
  saveData();
};
if($('openTabs'))$('openTabs').onclick=()=>{
  if(!tabs.length){createTab();return;}
  activate(current&&tabs.some(tab=>tab.id===current)?current:tabs[0].id);
};
if($('bookmarkToggle'))$('bookmarkToggle').onclick=()=>{
  const t=currentTab();if(!t?.url)return;
  const idx=bookmarks.findIndex(b=>b.url===t.url);
  if(idx>=0)bookmarks.splice(idx,1);else if(bookmarks.length<60)bookmarks.push({url:t.url,title:t.title});
  saveData();drawBookmarks();
};
if($('reload'))$('reload').onclick=()=>{const t=currentTab();if(t?.url)navigate(t.url,false);};
if($('back'))$('back').onclick=()=>{const t=currentTab();if(t&&t.index>0)navigate(t.history[--t.index],false);};
if($('forward'))$('forward').onclick=()=>{const t=currentTab();if(t&&t.index<t.history.length-1)navigate(t.history[++t.index],false);};
function updateFullscreen(){
  const app=$('hummingProxyApp'), browser=$('browser');
  const appFull=Boolean(app&&document.fullscreenElement===app);
  const browserFull=Boolean(browser&&document.fullscreenElement===browser);
  const webButton=$('webFullscreenBtn'), expandButton=$('expand');
  if(webButton){
    webButton.textContent=appFull?'⤢':'⛶';
    webButton.title=appFull?'Exit fullscreen':'Fullscreen';
    webButton.setAttribute('aria-label',webButton.title);
  }
  if(expandButton){
    expandButton.textContent=browserFull?'⤢':'⛶';
    expandButton.title=browserFull?'Exit fullscreen':'Fullscreen';
    expandButton.setAttribute('aria-label',expandButton.title);
  }
}
const webFullscreenButton=$('webFullscreenBtn');
if(webFullscreenButton) webFullscreenButton.onclick=async()=>{
  const app=$('hummingProxyApp');
  if(!app)return;
  try{
    if(document.fullscreenElement)await document.exitFullscreen();
    else await app.requestFullscreen();
  }catch(error){status('Fullscreen unavailable: '+error.message);}
};
const expandButton=$('expand');
if(expandButton) expandButton.onclick=async()=>{
  const browser=$('browser');
  if(!browser)return;
  try{
    if(document.fullscreenElement)await document.exitFullscreen();
    else await browser.requestFullscreen();
  }catch(error){status('Fullscreen unavailable: '+error.message);}
};
document.addEventListener('fullscreenchange',updateFullscreen);
if($('cancelLoad'))$('cancelLoad').onclick=()=>loading(false);
$('brandLogo').addEventListener('error',()=>{$('brandLogo').classList.add('hidden');$('logoFallback').classList.remove('hidden');});
if($('brandLogo').complete&&!$('brandLogo').naturalWidth){$('brandLogo').classList.add('hidden');$('logoFallback').classList.remove('hidden');}
init();
})();
