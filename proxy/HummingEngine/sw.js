const scramjetCoreUrl = new URL('../scramjet-runtime/v1/scramjet.all.js', self.location.href);
scramjetCoreUrl.searchParams.set('humming-runtime', '20261213-proxy-relative-worker-assets-v1');
importScripts(scramjetCoreUrl.href);
const {ScramjetServiceWorker}=$scramjetLoadWorker();
const scramjet=new ScramjetServiceWorker();
const servicePrefix=new URL('service/',self.registration.scope).pathname;
let configPromise;
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url);
  if(url.origin!==self.location.origin||!url.pathname.startsWith(servicePrefix))return;
  event.respondWith((async()=>{
    if(!configPromise)configPromise=scramjet.loadConfig().catch(error=>{configPromise=undefined;throw error;});
    await configPromise;
    return scramjet.route(event)?scramjet.fetch(event):fetch(event.request);
  })());
});
