const scramjetControllerUrl = new URL('../scramjet-runtime/v2-stable/controller/controller.sw.js', self.location.href);
scramjetControllerUrl.searchParams.set('humming-runtime', '20261216-uncontrolled-client-revive-v1');
importScripts(scramjetControllerUrl.href);
const proxyPrefix=new URL('p/',self.registration.scope).pathname;

// Lightweight proxy-side ad/tracker filter. Destination URLs are decoded from
// Scramjet's local proxy path before the request reaches the Wisp transport.
let hummingAdblockEnabled = true;
let hummingAdblockExplicitlySet = false;
let hummingAdblockLoadPromise = null;
const hummingAdblockCacheName = 'hummingproxy-runtime-settings-v1';
const hummingAdblockCacheKey = new URL('__hummingproxy_adblock_state__', self.registration.scope).href;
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
  if(event.data?.type!=='HUMMINGPROXY_ADBLOCK')return;
  event.waitUntil(hummingSetAdblockEnabled(event.data.enabled!==false));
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

// Buffer POST bodies before handing them to Epoxy. Service Workers expose
// request bodies as streams, but Epoxy needs the byte length to frame the
// outgoing request correctly (Content-Length rather than unknown-length data).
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

self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url);
  if(url.origin!==self.location.origin||!url.pathname.startsWith(proxyPrefix))return;
  if($scramjetController.shouldRoute(event)){
    event.respondWith((async()=>{
      const destination=hummingDecodeDestination(url,proxyPrefix);
      if(destination&&await hummingGetAdblockEnabled()&&hummingIsBlockedAdOrTracker(destination)){
        return new Response(null,{status:204,headers:{'Cache-Control':'no-store'}});
      }
      const response=await hummingRouteWithBodyBytes(event);
      // Some Google /goto tokens expose the real target in Location but return
      // a non-3xx status. Browsers ignore Location on those responses, so turn
      // only this Google redirect endpoint into a normal HTTP redirect.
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
    })());
    return;
  }
  if(event.request.mode==='navigate')event.respondWith(new Response('<!doctype html><html><head><meta charset="utf-8"><title>Scramjet 2.1.0 connection lost</title></head><body style="font:16px sans-serif;padding:24px"><h2>Scramjet 2.1.0 needs to reconnect</h2><p>The proxy controller is no longer connected to its service worker. Return to HummingProxy and reload the page. If it keeps happening, clear HummingProxy site data and retry.</p></body></html>',{status:503,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}}));
});
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
