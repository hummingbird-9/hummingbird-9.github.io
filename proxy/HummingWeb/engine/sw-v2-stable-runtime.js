const scramjetControllerUrl = new URL('./v2-stable-controller/controller.sw.js', self.location.href);
scramjetControllerUrl.searchParams.set('humming-runtime', '20261220-uncontrolled-client-revive-v2');
importScripts(scramjetControllerUrl.href);
const proxyPrefix=new URL('p/',self.registration.scope).pathname;

// Filter ads and trackers before Wisp.
let hummingAdblockEnabled = true;
let hummingAdblockExplicitlySet = false;
let hummingAdblockLoadPromise = null;
const hummingAdblockCacheName = 'hummingproxy-runtime-settings-v1';
const hummingAdblockCacheKey = new URL('__hummingproxy_adblock_state__', self.registration.scope).href;
const hummingBlockRulesCacheKey = new URL('__hummingproxy_block_rules__', self.registration.scope).href;
let hummingExtraBlockRules = [];
let hummingExtraBlockRulesLoaded = false;
let hummingExtraBlockRulesLoadPromise = null;
async function hummingGetExtraBlockRules(){
  if(!hummingExtraBlockRulesLoadPromise){
    hummingExtraBlockRulesLoadPromise=(async()=>{
      try{
        if(!hummingExtraBlockRulesLoaded){
          const cache=await caches.open(hummingAdblockCacheName);
          const saved=await cache.match(hummingBlockRulesCacheKey);
          if(saved&&!hummingExtraBlockRules.length){
            const parsed=JSON.parse(await saved.text());
            if(Array.isArray(parsed))hummingExtraBlockRules=parsed.filter(rule=>typeof rule==='string'&&rule).slice(0,300);
          }
          hummingExtraBlockRulesLoaded=true;
        }
      }catch{}
    })();
  }
  await hummingExtraBlockRulesLoadPromise;
  return hummingExtraBlockRules;
}
async function hummingSetExtraBlockRules(rules){
  hummingExtraBlockRules=Array.isArray(rules)?rules.filter(rule=>typeof rule==='string'&&rule.trim()).slice(0,300).map(rule=>rule.trim()):[];
  hummingExtraBlockRulesLoaded=true;
  hummingExtraBlockRulesLoadPromise=Promise.resolve();
  try{
    const cache=await caches.open(hummingAdblockCacheName);
    await cache.put(hummingBlockRulesCacheKey,new Response(JSON.stringify(hummingExtraBlockRules),{
      headers:{'Content-Type':'application/json','Cache-Control':'no-store'}
    }));
  }catch{}
}
function hummingExtraRuleMatches(target){
  const href=target.href.toLowerCase();
  const host=target.hostname.toLowerCase();
  return hummingExtraBlockRules.some(rule=>{
    const value=rule.toLowerCase();
    if(value.length<3)return false;
    if(value.startsWith('/')&&value.endsWith('/')&&value.length>2){
      try{return new RegExp(rule.slice(1,-1),'i').test(target.href);}catch{return false;}
    }
    return host.includes(value)||href.includes(value);
  });
}
const hummingAdblockDomains = [
  'doubleclick.net',
  'googlesyndication.com',
  'googleadservices.com',
  'amazon-adsystem.com',
  'adnxs.com',
  'adform.net',
  'adsrvr.org',
  'bidswitch.net',
  'casalemedia.com',
  'criteo.com',
  'criteo.net',
  'demdex.net',
  'lijit.com',
  'loopme.me',
  'measureadv.com',
  'omnitagjs.com',
  'onetag-sys.com',
  'openx.net',
  'outbrain.com',
  'pubmatic.com',
  'quantserve.com',
  'rlcdn.com',
  'rubiconproject.com',
  'scorecardresearch.com',
  'sharethrough.com',
  'smartadserver.com',
  'syncingbridge.com',
  'taboola.com',
  'yellowblue.io',
  'copper6.com',
  'admanmedia.com'
];
async function hummingGetAdblockEnabled(){
  if(!hummingAdblockLoadPromise){
    hummingAdblockLoadPromise=(async()=>{
      try{
        const cache=await caches.open(hummingAdblockCacheName);
        const saved=await cache.match(hummingAdblockCacheKey);
        if(saved&&!hummingAdblockExplicitlySet){
          hummingAdblockEnabled=(await saved.text())==='1';
        }
      }catch{}
    })();
  }
  await hummingAdblockLoadPromise;
  return hummingAdblockEnabled;
}
async function hummingSetAdblockEnabled(enabled){
  hummingAdblockExplicitlySet=true;
  hummingAdblockEnabled=enabled===true;
  hummingAdblockLoadPromise=Promise.resolve();
  try{
    const cache=await caches.open(hummingAdblockCacheName);
    await cache.put(hummingAdblockCacheKey,new Response(hummingAdblockEnabled?'1':'0',{
      headers:{'Content-Type':'text/plain','Cache-Control':'no-store'}
    }));
  }catch{}
}
self.addEventListener('message',event=>{
  if(event.data==='keepalive'){
    event.waitUntil(Promise.resolve());
    return;
  }
  if(event.data?.type==='HUMMINGPROXY_ADBLOCK'){
    event.waitUntil(hummingSetAdblockEnabled(event.data.enabled!==false));
    return;
  }
  if(event.data?.type==='HUMMINGPROXY_BLOCK_RULES'){
    event.waitUntil(hummingSetExtraBlockRules(event.data.rules));
  }
});
function hummingDecodeDestination(requestUrl,proxyPrefix){
  if(!requestUrl.pathname.startsWith(proxyPrefix))return null;
  const segments=requestUrl.pathname.slice(proxyPrefix.length).split('/');
  if(segments.length<3)return null;
  try{
    const target=new URL(decodeURIComponent(segments.slice(2).join('/')));
    return target.protocol==='http:'||target.protocol==='https:'?target:null;
  }catch{return null;}
}
function hummingIsBlockedAdOrTracker(target){
  const host=target.hostname.toLowerCase();
  if(hummingAdblockDomains.some(domain=>host===domain||host.endsWith('.'+domain)))return true;
  if(host==='google.com'||host==='www.google.com'){
    return /^\/(?:ads\/measurement|pagead\/)/i.test(target.pathname);
  }
  if(host==='cdn.ziffstatic.com')return target.pathname.startsWith('/pg/');
  return false;
}

// Buffer POST bodies for Epoxy.
async function hummingRouteWithBodyBytes(event){
  const request=event.request;
  if(!request.body)return $scramjetController.route(event);
  const requestBody=await request.arrayBuffer();
  const bufferedRequest=new Proxy(request,{
    get(target,property){
      if(property==='body')return requestBody;
      return Reflect.get(target,property,target);
    }
  });
  return $scramjetController.route({
    request:bufferedRequest,
    clientId:event.clientId,
    resultingClientId:event.resultingClientId
  });
}

async function hummingReviveClients(){
  try{
    const list=await self.clients.matchAll({includeUncontrolled:true,type:'window'});
    for(const client of list)client.postMessage({$controller$swrevive:{}});
  }catch{}
}
async function hummingWaitForController(event,timeout=1800){
  if($scramjetController.shouldRoute(event))return true;
  const started=Date.now();
  let nextRevive=0;
  while(!$scramjetController.shouldRoute(event)&&Date.now()-started<timeout){
    if(Date.now()>=nextRevive){await hummingReviveClients();nextRevive=Date.now()+300;}
    await new Promise(resolve=>setTimeout(resolve,40));
  }
  return $scramjetController.shouldRoute(event);
}
function hummingStripLinkIntegrity(response){
  const link=response.headers.get('link');
  if(!link||!/;\s*integrity\s*=/i.test(link))return response;
  const cleaned=link.replace(/;\s*integrity\s*=\s*(?:"[^"]*"|[^,;]*)/gi,'');
  if(cleaned===link)return response;
  const headers=new Headers(response.headers);
  headers.set('link',cleaned);
  return new Response(response.body,{status:response.status,statusText:response.statusText,headers});
}
async function hummingHandleProxiedRequest(event,url){
  const destination=hummingDecodeDestination(url,proxyPrefix);
  if(destination&&await hummingGetAdblockEnabled()&&hummingIsBlockedAdOrTracker(destination)){
    return new Response(null,{status:204,headers:{'Cache-Control':'no-store'}});
  }
  if(destination){
    await hummingGetExtraBlockRules();
    if(hummingExtraRuleMatches(destination)){
      return new Response(null,{status:204,headers:{'Cache-Control':'no-store'}});
    }
  }
  const response=hummingStripLinkIntegrity(await hummingRouteWithBodyBytes(event));
  // Convert Google /goto Location headers into redirects.
  if(destination&&
    (destination.hostname==='google.com'||destination.hostname==='www.google.com')&&
    destination.pathname==='/goto'&&
    response.headers.has('location')&&
    !(response.status>=300&&response.status<400)){
    const headers=new Headers(response.headers);
    headers.delete('content-length');
    headers.delete('content-encoding');
    headers.delete('content-type');
    headers.set('cache-control','no-store');
    return new Response(null,{status:302,statusText:'Found',headers});
  }
  return response;
}

function hummingReconnectPage(){
  const icon=new URL('../img/baked-icon.png',self.location.href).href;
  return '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Scramjet 2.1.0 needs to reconnect</title><style>html,body{height:100%;margin:0}body{display:flex;align-items:center;justify-content:center;padding:24px;box-sizing:border-box;background:#fff;color:#202124;font:16px/1.5 "Segoe UI",Arial,sans-serif;text-align:center}.reconnect{max-width:520px;display:flex;flex-direction:column;align-items:center}.reconnect img{display:block;width:128px;height:auto;margin:0 0 18px}.reconnect h2{margin:0 0 10px;font-size:22px}.reconnect p{margin:0;color:#5f6368}</style></head><body><main class="reconnect"><img src="'+icon+'" alt="HummingWeb"><h2>Scramjet 2.1.0 needs to reconnect</h2><p>The proxy controller is no longer connected to its service worker. Return to HummingProxy and reload the page. If it keeps happening, clear HummingProxy site data and retry.</p></main></body></html>';
}
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url);
  if(url.origin!==self.location.origin||!url.pathname.startsWith(proxyPrefix))return;
  event.respondWith((async()=>{
    if(await hummingWaitForController(event))return hummingHandleProxiedRequest(event,url);
    if(event.request.mode==='navigate')return new Response(hummingReconnectPage(),{status:503,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}});
    return new Response('',{status:503,statusText:'Service Unavailable',headers:{'Cache-Control':'no-store'}});
  })());
});
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
