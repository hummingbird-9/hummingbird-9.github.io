importScripts('/proxy/scramjet-runtime/v2/controller/controller.sw.js?humming-runtime=20261207-route-revive-v2');

// A restarted Scramjet worker has an empty in-memory routing table. The upstream
// controller worker notifies controlled iframe clients, but HummingEngine itself
// can be outside this worker's narrow /v2/ scope. Notify all same-origin windows
// so the parent Controller can re-send its $controller$init MessagePort.
setTimeout(async()=>{
  try{
    const clients=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    for(const client of clients)client.postMessage({$controller$swrevive:{}});
  }catch(error){console.error('Scramjet 2 revive broadcast failed',error);}
},150);

const proxyPrefix=new URL('p/',self.registration.scope).pathname;
const pendingRouteChecks=new Set();

function signalRouteChecks(){
  for(const check of [...pendingRouteChecks])check();
}

// This listener runs after controller.sw.js has processed $controller$init,
// allowing waiting fetches to see the newly registered frame prefix.
self.addEventListener('message',event=>{
  if(event.data&&typeof event.data==='object'&&event.data.$controller$init)signalRouteChecks();
});

async function requestControllerRevive(){
  try{
    const clients=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    for(const client of clients)client.postMessage({$controller$swrevive:{}});
  }catch(error){console.error('Scramjet controller revive request failed',error);}
}

function waitForControllerRoute(event,timeoutMs=10000){
  if($scramjetController.shouldRoute(event))return Promise.resolve(true);
  return new Promise(resolve=>{
    const started=Date.now();
    let timer=0,settled=false;
    const finish=value=>{
      if(settled)return;
      settled=true;
      clearTimeout(timer);
      pendingRouteChecks.delete(check);
      resolve(value);
    };
    const check=()=>{
      if($scramjetController.shouldRoute(event)){finish(true);return;}
      if(Date.now()-started>=timeoutMs){finish(false);return;}
      timer=setTimeout(check,50);
    };
    pendingRouteChecks.add(check);
    timer=setTimeout(check,50);
    void requestControllerRevive();
  });
}

const lostConnectionResponse=()=>new Response(
  '<!doctype html><html><head><meta charset="utf-8"><title>Scramjet 2 connection lost</title></head><body style="font:16px sans-serif;padding:24px"><h2>Scramjet 2 needs to reconnect</h2><p>The proxy controller could not restore its service-worker connection. Return to HummingProxy and reload the page. If it keeps happening, clear HummingProxy site data and retry.</p></body></html>',
  {status:503,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}}
);

self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url);
  if(url.origin!==self.location.origin||!url.pathname.startsWith(proxyPrefix))return;
  event.respondWith((async()=>{
    if(await waitForControllerRoute(event))return $scramjetController.route(event);
    return lostConnectionResponse();
  })());
});

self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  await self.clients.claim();
  try{
    const clients=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    for(const client of clients)client.postMessage({$controller$swrevive:{}});
  }catch(error){console.error('Scramjet 2 activate broadcast failed',error);}
})()));
