var X=Object.defineProperty,z=(e,t)=>X(e,"name",{value:t,configurable:!0}),b={"GTA-San-Andreas/pkg/sa_game_bg.wasm":{id:"248e2e852303d189019e",size:32315172,sha256:"feebda1fa8110d2a089c9f23bd368cd29d7776e37e88a1dec58015a88d2dc9dd",type:"application/wasm",lastModified:"Thu, 31 Dec 2026 10:16:29 GMT",chunks:[{name:"00000",size:20971520},{name:"00001",size:11343652}]}},Y={html:"text/html; charset=utf-8",htm:"text/html; charset=utf-8",js:"text/javascript; charset=utf-8",mjs:"text/javascript; charset=utf-8",css:"text/css; charset=utf-8",json:"application/json",map:"application/json",wasm:"application/wasm",png:"image/png",jpg:"image/jpeg",jpeg:"image/jpeg",webp:"image/webp",gif:"image/gif",svg:"image/svg+xml",ico:"image/x-icon",mp3:"audio/mpeg",ogg:"audio/ogg",oga:"audio/ogg",wav:"audio/wav",m4a:"audio/mp4",mp4:"video/mp4",webm:"video/webm",woff:"font/woff",woff2:"font/woff2",ttf:"font/ttf",otf:"font/otf",txt:"text/plain; charset=utf-8",xml:"application/xml",swf:"application/x-shockwave-flash",zip:"application/zip",cue:"application/x-cue",glsl:"text/plain; charset=utf-8"},R={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"Range, Content-Type, If-Range","Access-Control-\
Allow-Methods":"GET, HEAD, OPTIONS","Access-Control-Expose-Headers":"Accept-Ranges, Content-Length, Content-Range, ETag, Last-Modified","Cross-Origin-Resource-Policy":"cross-origin"};function N(e,t){if(t&&t.type)return t.type;const o=e.includes(".")?e.slice(e.lastIndexOf(".")+1).toLowerCase():"";return Y[o]||"application/octet-stream"}z(N,"mimeFor");function P(e){let t=e;try{t=decodeURIComponent(e)}catch{}if(t=t.replace(/^\/+/,""),Object.prototype.hasOwnProperty.call(b,t))return{key:t,entry:b[t]};if(t.endsWith("/")){const o=t+"index.html";if(Object.prototype.hasOwnProperty.call(b,o))return{key:o,entry:b[o]}}else{const o=t+"/index.html";if(Object.prototype.hasOwnProperty.call(b,o))return{key:o,entry:b[o]}}return null}z(P,"lookup");function H(e,t,o){return{...R,"Content-Type":N(e,t),"Content-Length":String(o),"Accept-Ranges":"bytes","Cache-Control":"public, max-age=3600",ETag:'"'+t.sha256+'"',"Last-Modified":t.lastModified||"Thu, 01 Jan 1970 00:00:00 GMT"}}z(H,"baseHeaders");var j={async fetch(e,t){const o=new URL(e.url),s=P(o.pathname);if(!s)return t.ASSETS.fetch(e);const{key:i,entry:n}=s;if(e.method==="OPTIONS")return new Response(null,{status:204,headers:R});if(e.method!=="GET"&&e.
method!=="HEAD")return new Response("Method Not Allowed",{status:405,headers:{Allow:"GET, HEAD, OPTIONS",...R}});let a=0,c=n.size-1,l=200;const u=e.headers.get("range"),r=H(i,n,n.size);if(u&&!u.includes(",")){const d=/^bytes=(\d*)-(\d*)$/i.exec(u.trim());if(d&&(d[1]!==""||d[2]!=="")){let g=d[1]===""?null:Number(d[1]),f=d[2]===""?null:Number(d[2]);if(g===null){const y=Math.min(f,n.size);g=n.size-y,f=n.size-1}else(f===null||f>=n.size)&&(f=n.size-1);if(Number.isFinite(g)&&Number.isFinite(f)&&g>=0&&g<=f&&g<n.size)a=g,c=f,l=206;else return new Response(null,{status:416,headers:{...R,"Content-Range":"bytes */"+n.size}})}}const m=c-a+1;if(l===206&&(r["Content-Length"]=String(m),r["Content-Range"]="bytes "+a+"-"+c+"/"+n.size),e.headers.get("if-none-match")===r.ETag)return new Response(null,{status:304,headers:r});if(e.method==="HEAD"||n.size===0)return new Response(null,{status:l,headers:r});const{readable:p,writable:h}=new FixedLengthStream(m);return(async()=>{let d=0;try{for(const g of n.chunks){const f=d,y=d+g.size-1;if(d+=g.size,y<a)continue;if(f>c)break;const $=new URL("/__hb_chunks/"+n.id+"/"+g.name,o.origin).toString(),w=await t.ASSETS.fetch(new Request($,{method:"GET"}));if(!w.ok||
!w.body)throw new Error("chunk fetch failed: "+w.status);const v=Math.max(a,f)-f,x=Math.min(c,y)-f;if(v===0&&x===g.size-1)await w.body.pipeTo(h,{preventClose:!0});else{const _=w.body.getReader(),M=h.getWriter();let A=0,T=x-v+1;try{for(;T>0;){const{value:k,done:K}=await _.read();if(K)break;const O=A,W=A+k.length-1;if(A+=k.length,W<v||O>x)continue;const D=Math.max(0,v-O),G=Math.min(k.length,x-O+1);if(G>D){const E=k.subarray(D,G),C=Math.min(T,E.length);await M.write(C===E.length?E:E.subarray(0,C)),T-=C}}}finally{try{await _.cancel()}catch{}M.releaseLock()}}}await h.close()}catch(g){try{await h.abort(g)}catch{}}})(),new Response(p,{status:l,headers:r})}},U=4e6,B="/__play/",F=["https://raw.githubusercontent.com/hummingbird-9/hummingbird-9.github.io/main/hb-no-ads-shim.html","https://ghp.hummingbird.rf.gd/hb-no-ads-shim.html","https://cdn.jsdelivr.net/gh/hummingbird-9/hummingbird-9.github.io@main/hb-no-ads-shim.html"],Q='<script id="hb-no-ads-shim">(function(){window.__hbNoAds=true;})();<\/script>',Z='<script>(function(){window.dataLayer=window.dataLayer||[];if(typeof window.gtag!=="function")window.gtag=function(){try{window.dataLayer.push(arguments);}catch(e){}};window.adsbygoogle=wind\
ow.adsbygoogle||[];if(typeof window.ga!=="function")window.ga=function(){};var noop=function(){};if(!window.GameAnalytics){window.GameAnalytics={setEnabledEvent:noop,setEnabledInfoLog:noop,setEnabledVerboseLog:noop,setEnabledErrorReporting:noop,initialize:noop,configureAvailableCustomDimensions01:noop,configureAvailableCustomDimensions02:noop,configureAvailableCustomDimensions03:noop,configureAvailableResourceCurrencies:noop,configureAvailableResourceItemTypes:noop,configureBuild:noop,configureSessionNumber:noop,configureUserId:noop,addBusinessEvent:noop,addResourceEvent:noop,addProgressionEvent:noop,addDesignEvent:noop,addErrorEvent:noop,setCustomDimension01:noop,setCustomDimension02:noop,setCustomDimension03:noop};}if(!window.gameanalytics)window.gameanalytics=window.GameAnalytics;if(!window.kongregateAPI){window.kongregateAPI={loadAPI:function(cb){try{cb&&cb({getAPI:function(){return {services:{getUsername:function(){return "";},getUserID:function(){return 0;},connect:noop,resizeViewport:noop},stats:{submit:noop,getStats:function(){return {};}},scores:{submit:noop,getScores:function(){return {};}},chat:{connect:noop,joinRoom:noop,sendMessage:noop},sharedContent:{getIP:function()\
{return "";}}};}});}catch(e){}}};}})();<\/script>',S=/(?:googletagmanager\.com|google-analytics\.com|googlesyndication\.com|doubleclick\.net|googleadservices\.com|amazon-adsystem\.com|adsterra|highperformanceformat\.com|propellerads|popads\.net|popcash\.net|monetag\.com|onclickads|ad-maven\.com|admaven\.com|cpmstar\.com|applovin\.com|unityads\.unity3d\.com|img\.y8\.com|cloudflareinsights\.com|getclicky\.com|imasdk\.googleapis\.com|yandex-sdk|sdk\.games\.yandex|poki-sdk|poki2\.js|poki3\.js|pk-sdk|game-cdn\.poki\.com|poki\.com\/scripts|poki-gdn|gamemonetize|gamedistribution|gdsdk|gamedock-sdk|gamepix\.com|gameanalytics\.js|st39\/sdk|ima3\.js|game-capture\.js)/i,ee=/sites\.google\.com|classroom6x|ubg98\.github\.io|ubg44\.github\.io|(?:^|\.)y8\.com/i,te={Deltarune:!0,"R.E.P.O":!0,"Yume Nikki":!0},de="Ace Combat 3";function L(e,t){return/<head\b[^>]*>/i.test(e)?e.replace(/<head\b[^>]*>/i,function(o){return o+t}):/<html\b[^>]*>/i.test(e)?e.replace(/<html\b[^>]*>/i,function(o){return o+t}):t+e}function ne(e,t){var o=e.slice(0,2e3),s=/<meta\b[^>]{0,400}\bcharset\s*=[^>]{0,100}>/i.exec(o);if(s){var i=s.index+s[0].length;return e.slice(0,i)+t+e.slice(i)}return L(e,t)}function q(e){var t=e.replace(
/^\/+/,""),o=t.indexOf("/"),s=o<0?t:t.slice(0,o);try{return decodeURIComponent(s)}catch{return s}}function oe(e,t,o){var s=t+o,i=/<base\b[^>]*>/i.exec(e);if(!i){var n=o.lastIndexOf("/"),a=n>=0?o.slice(0,n+1):"/";return L(e,'<base href="'+t+a+'">')}var c=i[0],l=/\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(c);if(!l)return e;var u=l[1]!=null?l[1]:l[2]!=null?l[2]:l[3],r="";if(/^\/\//.test(u))r="https:"+u;else{if(/^[a-z][a-z0-9+.-]*:/i.test(u)||/^[#?]/.test(u))return e;if(u.charAt(0)==="/")r=t+u;else try{r=new URL(u,s).href}catch{return e}}if(!r||r===u)return e;var m=c.replace(/(\bhref\s*=\s*)(?:"[^"]*"|'[^']*'|[^\s>]+)/i,function(p,h){return h+'"'+r.replace(/"/g,"&quot;")+'"'});return e.slice(0,i.index)+m+e.slice(i.index+c.length)}function se(e,t,o,s){var i=/<base\b[^>]*>/i.exec(e);if(i){var n=i[0],a=n.replace(/(\bhref\s*=\s*)(?:"[^"]*"|'[^']*'|[^\s>]+)/i,function(u,r){return r+'"'+s+'"'});return a===n&&/\bhref/i.test(n)?e:e.slice(0,i.index)+a+e.slice(i.index+n.length)}var c=o.lastIndexOf("/"),l=c>=0?o.slice(0,c+1):"/";return L(e,'<base href="'+t+l+'">')}function ie(e){return e.replace(/(?:https?:)?\/\/cdn\.jsdelivr\.net\/gh\/(genizy|gn-math)\/([^"'()\s<>\\?#]+)/gi,function(t,o,s){
var i=s.indexOf("/");if(i<0)return t;var n=s.slice(0,i),a=s.slice(i),c=n.indexOf("@");return c>=0?n=n.slice(0,c)+"/"+n.slice(c+1):n=n+"/main","https://rawcdn.githack.com/"+o+"/"+n+a})}function ae(e){var t=!1,o="\u0001HBREMOVE\u0001";e=e.replace(/<script\b[^>]{0,3000}\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))[^>]{0,3000}>/gi,function(i,n,a,c){var l=n||a||c||"";return S.test(l)?(t=!0,o):i}),e=e.replace(/<iframe\b[^>]{0,3000}\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))[^>]{0,3000}>/gi,function(i,n,a,c){var l=n||a||c||"";return S.test(l)?(t=!0,o):i}),e=e.replace(new RegExp(o+"\\s*<\\/(?:script|iframe)\\s*>","gi"),""),e=e.replace(new RegExp(o,"g"),""),e=e.replace(/<link\b[^>]{0,3000}\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))[^>]{0,3000}>/gi,function(i,n,a,c){var l=n||a||c||"";return S.test(l)?"":i});var s=e;return e=e.replace(/<ins\b[^>]{0,2000}\bclass\s*=\s*(?:"[^"]*\badsbygoogle\b[^"]*"|'[^']*\badsbygoogle\b[^']*')[^>]{0,2000}>[\s\S]{0,8000}?<\/ins\s*>/gi,""),e!==s&&(t=!0),e=e.replace(/<a\b[^>]{0,2000}\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))[^>]{0,2000}>/gi,function(i,n,a,c){return ee.test(n||a||c||"")?"<a hidden":i}),{html:e,changed:t}}function re(e,t,o,s,i){var n=ie(e),a=n.replace(
/var\s+buildUrl\s*=\s*"Build"\s*;/g,function(p){return n.indexOf("wounded_summer_baby.loader.js")>=0?'var buildUrl = "https://storage.y8.com/y8-studio/unity_webgl/hammergames/wounded-summer-baby-edition/Build";':p}).replace(/\.rrayBuffer\s*\(/g,".arrayBuffer(");a=a.replace(/EJS_color\s*=\s*"#0064ff";a(\s*(?:\r?\n|$))/,'EJS_color = "#0064ff";$1'),a!==n&&(n=a);var c=ae(n);n=c.html;var l=q(o);if(te[l]===!0){var u=o.lastIndexOf("/"),r=u>=0?o.slice(0,u+1):"/";n=se(n,t,o,t+r)}var m=(n.indexOf("hb-no-ads-shim")<0?i:"")+Z;return n=ne(n,m),s&&(n=oe(n,t,o)),n}var I=null;function ce(){return I||(I=(async function(){for(var e=0;e<F.length;e++)try{var t=await fetch(F[e],{headers:{Accept:"text/plain,*/*"}});if(t&&t.ok){var o=await t.text();if(o&&o.length>4e3&&o.indexOf("hb-no-ads-shim")>=0)return o}}catch{}return Q})()),I}function le(e,t,o){var s=new Headers(o||{});return s.delete("etag"),s.delete("last-modified"),s.delete("content-length"),s.delete("content-encoding"),s.set("content-type","text/html; charset=utf-8"),s.set("access-control-allow-origin","*"),s.set("cross-origin-resource-policy","cross-origin"),s.set("content-length",String(new TextEncoder().encode(e).byteLength)),new Response(e,{
status:200,statusText:t||"OK",headers:s})}function J(e,t,o){var s=new Headers(t||{});return s.delete("etag"),s.delete("last-modified"),s.delete("content-length"),s.delete("content-encoding"),s.set("content-length",String(new TextEncoder().encode(e).byteLength)),new Response(e,{status:200,statusText:o||"OK",headers:s})}async function V(e,t,o){const s=(e.headers.get("content-type")||"").toLowerCase();if(!(/\.html?$/i.test(o)||o.slice(-1)==="/"||s.indexOf("text/html")>=0)||e.status!==200)return e;const i=Number(e.headers.get("content-length")||"");if(Number.isFinite(i)&&i>U)return e;let n;try{n=await e.text()}catch{return e}if(!n)return e;if(n.length>U)return J(n,e.headers,e.statusText);try{const a=await ce(),c=re(n,t,o,!0,a);return le(c,e.statusText,e.headers)}catch{return J(n,e.headers,e.statusText)}}var ue={async fetch(e,t,o){const s=new URL(e.url),i=s.pathname,n=i.indexOf(B)===0,a=n?"/"+i.slice(B.length):i;if(n&&a.length<=1)return new Response("Not found",{status:404});const c=q(a);if(n){if(e.method!=="GET")return j.fetch(e,t,o);let u=a,r=null;for(let m=0;m<4;m++){const p=new URL(s.href);p.pathname=u;let h;try{h=new Request(p.toString(),{method:"GET",headers:e.headers})}catch{h=new Request(
p.toString(),{method:"GET"})}if(r=await j.fetch(h,t,o),r&&(r.status===301||r.status===302||r.status===307||r.status===308)){const d=r.headers.get("location")||"";if(d.charAt(0)==="/"){try{r.body&&await r.body.cancel()}catch{}u=d.split("?")[0].split("#")[0];continue}}break}return r?await V(r,s.origin,u):new Response("Not found",{status:404})}const l=await j.fetch(e,t,o);return!l||e.method!=="GET"||l.status!==200||e.headers.get("range")||/^\/__hb_chunks\//.test(i)?l:await V(l,s.origin,i)}};/* WebAndreas (GTA: San Andreas) host on cdn-pt5.
   Serves the WebAndreas build at /GTA-San-Andreas/ from the game files already
   stored in this worker's ASSETS binding. Page code comes from the wa/ mirror;
   the 1 MiB archive chunks are built on demand from the local game files. */
const __waGta = (() => {
  const SELF = 'https://cdn-pt5.humming6ird-9.workers.dev';
  const GAME_PREFIX = '/GTA-San-Andreas/game/';
  const INDEX_URL = SELF + GAME_PREFIX + 'game-index.json';
  const MIRRORS = [
    'https://raw.githubusercontent.com/hummingbird-9/hummingbird-9.github.io/main/wa/',
    'https://ghp.hummingbird.rf.gd/wa/',
    'https://cdn.jsdelivr.net/gh/hummingbird-9/hummingbird-9.github.io@main/wa/',
  ];
  const ASSET_TAG = 'wa-20270102e';
  const CHUNK_TAG = 'wa-20270101a';
  const ASSET_ALIASES = { 'index.html': 'start.html', 'sw.js': 'sw-fixed.js' };
  const CHUNK = 1048576;
  const PART = 16777216;
  const WASM_NAME = '__gta_sa.wasm__';
  const WASM_SIZE = 5076562;
  const ISO = {
    'cross-origin-opener-policy': 'same-origin',
    'cross-origin-embedder-policy': 'require-corp',
    'cross-origin-resource-policy': 'cross-origin',
  };
  const ASSET_TYPES = {
    html: 'text/html; charset=utf-8',
    js: 'text/javascript; charset=utf-8',
    mjs: 'text/javascript; charset=utf-8',
    css: 'text/css; charset=utf-8',
    json: 'application/json; charset=utf-8',
    lua: 'text/x-lua; charset=utf-8',
    ttf: 'font/ttf',
    png: 'image/png',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    webp: 'image/webp',
    svg: 'image/svg+xml',
    ico: 'image/x-icon',
    txt: 'text/plain; charset=utf-8',
    wasm: 'application/wasm',
  };
  const FAVICON_B64 = 'AAABAAEAICAAAAEAIADABQAAFgAAAIlQTkcNChoKAAAADUlIRFIAAAAgAAAAIAgGAAAAc3p69AAAAAlwSFlzAAAAAAAAAAEAhHkXcwAABXJJREFUeJztV+tPU2ccPlTYFK29HHrD3ui5FARUQLFCKbQg0BZ6oUWgxbZcLCKIOlAXJY7pksXpJzUa4zbn1HnXzd2McWxmqMuyzbksIYP6DwwKcdtnn73FLZmJJgOVTz7Jk/fLyXme3+99fud9D0W9xGwgKYmSSMS0RCqWicULaYEgSTCr+hpNOltZXjpir7TF7ZUVMYlIlPbML01VURS7OY3WbqVlmq10mmYbLVu0RUpT6Y8/p1WnM6ttlph9tQ3Rthb09HSNyhUK0TOJCxUUZT3Is7t+cYxsv2sb77tnG9v2c/l473D5SM5RNSukBZRwwUKRTqvhqipsMXtVBVpbQvC4nZP5+ctMYrGYFgqFaQsJpyU8T5lE6TYKRe7DmdzO772xzhtWRG6xCA2xCA8Z0fdDGfrv1g7nV+oN1uLSX6sryieCgQa0t0bgrqmC2VTw0Fy4/HdLceFYafGqcYt55eT/Fk8nLe8/uJzdea965LUfyybCtzkEvzag8XMW0S9WInSTw4YbFvT+ZIsX+o1FVrMl7nZWo6M9jPKSIpSaCmBZVYjGei8CDX4EGv2IrA38QQKaJEhJSZETqgiVT6IgiZJVuTRZJ+40xTo/5rHumgnNpGrnSRVk/ALUfmBA860MRIY4tN3RPyzfo520VpoelqwsQKk5D+aSZVjjd8NTU01oh7fWAU+tM8ayDE8RAYlCqbitUCp/UygUw1Kp9DHKFbJhpVIxzGUbRxuDq3CugkPXEQOazmtQc1wFmlsA5/tqBId0CN3SI/qdBi3XtbDYlqLIshSmdj1WRRm43FUINtSjOdCESKj5Acex/FRrH3XgFUVKytxEB1TJycmPMSU5RZWUPEdmKJNkde7PirX15ODTAh7Hihg0ntTAcUqNuks6BL/VITCoh+s9A8JXdbB4FqPkDR1W9Kpg7mRJxRUkB3YEAmsQbW8dVUx3EgRyisqJKDnf6yvi75jycSwvE61H9fBd1aD+CjEwmAHvJTWq9/MwD6TD8nY6CvuIeBcDX6gGbZEQfF43XLU1MQPDsKTwaelPQaoVS5q2FU4czsvBvuUFOGDOIV3QwXOOhe+0Ec4jDJz7jCgeUMG0RY9iUrmvuRZedw02dKzDrv4dD6xWKz995X+QpqHp4PaikQOFRryZvxId1qXwndKg7qIWdWdYNHzGoPYICeKXDBraHHC5qtDUVA83CV3CRFtLeFStVs/8I5RECSimUMl7Ny+JN9uz4X+XtP2yGr6LxMRHPOpOZsJ5mEP0KwPWtidS78T6aBSh5iDcLsd9Q0YGO2PxfyHSpkrsuxePeU/o4b2iJftOxAm9l7XwHefhPMSiY5DB+k1h+Dx16O7qnujZtGmE57lnF09AkjEvzbEnc8x7QQfvWR7+izr4yBq8boD/NAvHIQParrHo2hFG9/quWG7uEp6MuEggeE4HoESfKnPuzp70nNah7jyH1kGynmGmTLTeYGA/mAHrXjk6v8mKLwmrZx64p0GanUo7d+WOVu82wksmwP9JIgOPQug/y8F7PAtOYiJ6Uz+m6k6WkNiQ7Mxg5J6KVymKsS9iq/vzYiVdOrg+JOIXtGgiE+A5p4HnvH7KQNmAblxoSJE9R+X/gpyKOTK2OMKPFK9j48VRZswcZeLmDQZ4Tuhg30+2YqNpTKydL3lBBh5BKJ9HE8rm03MlKk7MmSN8rKRPi3K/GR27muO5lUaems3L1yKjnHF0lMRaO0JY2xIg8x8Ykctk9CxaoCibo4x5a+9AzONzIxAMTJJD50Xl4MkQLRRRW3o38/0DO/9yuu1/SqWS2TWQgEqlErvcNbFQuOm+XD7LW5BA4o6RuHiSiwydnDxndv8BXuIlpou/ASh3J82WahpzAAAAAElFTkSuQmCC';

  const cache = typeof caches !== 'undefined' && caches.default ? caches.default : null;
  let cachedIndex = null;
  let faviconBytes = null;
  const memSmall = new Map();
  let memSmallBytes = 0;
  const MEM_SMALL_MAX = 4 * 1024 * 1024;
  let memBigKey = '';
  let memBigBuf = null;
  const bigPending = new Map();
  let bigActive = 0;
  const BIG_CONCURRENCY = 1;

  function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
  function encodePath(path) {
    return String(path).split('/').map(encodeURIComponent).join('/');
  }
  function lruGet(map, key) {
    const v = map.get(key);
    if (v) { map.delete(key); map.set(key, v); }
    return v;
  }
  function lruPutSmall(key, buf) {
    if (buf.byteLength > MEM_SMALL_MAX) return;
    const old = memSmall.get(key);
    if (old) { memSmall.delete(key); memSmallBytes -= old.byteLength; }
    memSmall.set(key, buf);
    memSmallBytes += buf.byteLength;
    while (memSmallBytes > MEM_SMALL_MAX && memSmall.size > 1) {
      const k = memSmall.keys().next().value;
      memSmallBytes -= memSmall.get(k).byteLength;
      memSmall.delete(k);
    }
  }
  function favicon() {
    if (!faviconBytes) {
      const bin = atob(FAVICON_B64);
      faviconBytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) faviconBytes[i] = bin.charCodeAt(i);
    }
    return faviconBytes;
  }
  function dataKey(url) {
    return SELF + '/__wa-gta-data/' + encodeURIComponent(url);
  }
  function chunkKey(index) {
    return SELF + '/__wa-gta-chunk/' + CHUNK_TAG + '/' + index;
  }
  async function cacheMatch(key) {
    if (!cache) return null;
    try {
      const hit = await cache.match(new Request(key));
      if (hit && hit.ok) return hit;
    } catch {}
    return null;
  }
  function cachePutSmall(key, buf, ctx) {
    if (!cache) return;
    try {
      const res = new Response(buf, {
        status: 200,
        headers: { 'content-type': 'application/octet-stream', 'cache-control': 'public, max-age=2592000' },
      });
      const p = cache.put(new Request(key), res).catch(() => {});
      if (ctx && typeof ctx.waitUntil === 'function') ctx.waitUntil(p);
    } catch {}
  }
  async function readSliceFromResponse(res, lo, hi) {
    const out = new Uint8Array(hi - lo);
    if (!res.body) return out;
    const reader = res.body.getReader();
    let pos = 0;
    let written = 0;
    try {
      while (written < out.length) {
        const { done, value } = await reader.read();
        if (done) break;
        if (!value || !value.length) continue;
        const chunkStart = pos;
        const chunkEnd = pos + value.length;
        pos = chunkEnd;
        if (chunkEnd <= lo) continue;
        if (chunkStart >= hi) break;
        const a = Math.max(lo, chunkStart) - chunkStart;
        const b = Math.min(hi, chunkEnd) - chunkStart;
        if (b > a) {
          const slice = value.subarray(a, b);
          const take = Math.min(slice.length, out.length - written);
          out.set(take === slice.length ? slice : slice.subarray(0, take), written);
          written += take;
        }
      }
    } finally {
      try { await reader.cancel(); } catch {}
    }
    if (written < out.length) throw new Error('short cached read');
    return out;
  }
  async function waitForBig(url, lo, hi, deadline) {
    while (Date.now() < deadline) {
      if (memBigKey === url && memBigBuf && memBigBuf.byteLength >= hi) return memBigBuf.subarray(lo, hi);
      if (!bigPending.has(url)) return null;
      await sleep(80);
    }
    return null;
  }
  function buildLayout(list) {
    const byPath = (a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
    const big = list.filter(f => f.size >= CHUNK).sort(byPath);
    const small = list.filter(f => f.size < CHUNK).sort((a, b) => (b.size - a.size) || byPath(a, b));
    let best = null;
    for (let k = 8; k <= 16; k++) {
      const bins = [];
      for (const f of small) {
        let placed = false;
        for (const b of bins) {
          if (b.items.length < k && b.sum + f.size <= CHUNK) {
            b.items.push(f); b.sum += f.size; placed = true; break;
          }
        }
        if (!placed) bins.push({ items: [f], sum: f.size });
      }
      if (!best || bins.length < best.length) best = bins;
    }
    const entries = [];
    let off = 0;
    for (const f of big) { entries.push([f.path, off, f.size]); off += f.size; }
    for (const b of best || []) {
      off = Math.ceil(off / CHUNK) * CHUNK;
      for (const f of b.items) { entries.push([f.path, off, f.size]); off += f.size; }
    }
    off = Math.ceil(off / CHUNK) * CHUNK;
    entries.push([WASM_NAME, off, WASM_SIZE]);
    off += WASM_SIZE;
    return { files: entries, total: off, manifest: JSON.stringify({ chunkSize: CHUNK, files: entries }) };
  }
  async function assetFetch(env, url, init) {
    let current = url;
    for (let i = 0; i < 4; i++) {
      const r = await env.ASSETS.fetch(new Request(current, init));
      if (r && (r.status === 301 || r.status === 302 || r.status === 307 || r.status === 308)) {
        const loc = r.headers.get('location') || '';
        if (!loc) return r;
        try { if (r.body) await r.body.cancel(); } catch {}
        current = new URL(loc, current).toString();
        continue;
      }
      return r;
    }
    throw new Error('too many ASSETS redirects');
  }
  async function loadGameIndex(env, ctx) {
    if (cachedIndex) return cachedIndex;
    const key = SELF + '/__wa-gta-index/' + ASSET_TAG;
    let text = null;
    const hit = await cacheMatch(key);
    if (hit) { try { text = await hit.text(); } catch {} }
    if (!text) {
      let lastErr = null;
      for (let attempt = 0; attempt < 3 && !text; attempt++) {
        try {
          const r = await assetFetch(env, INDEX_URL, { headers: { accept: 'application/json' } });
          if (!r.ok) throw new Error('game-index HTTP ' + r.status);
          text = await r.text();
        } catch (e) { lastErr = e; await sleep(200 * (attempt + 1)); }
      }
      if (!text) throw lastErr || new Error('game-index unavailable');
      if (cache) {
        try {
          const p = cache.put(new Request(key), new Response(text, {
            status: 200,
            headers: { 'content-type': 'application/json', 'cache-control': 'public, max-age=86400' },
          })).catch(() => {});
          if (ctx && typeof ctx.waitUntil === 'function') ctx.waitUntil(p);
        } catch {}
      }
    }
    const data = JSON.parse(text);
    const raw = Array.isArray(data) ? data : data.files;
    if (!Array.isArray(raw)) throw new Error('bad game-index');
    cachedIndex = buildLayout(raw);
    return cachedIndex;
  }
  async function getSmallBytes(env, url, expected, ctx) {
    const hitMem = lruGet(memSmall, url);
    if (hitMem) return hitMem;
    const key = dataKey(url);
    const hitCache = await cacheMatch(key);
    if (hitCache) {
      try {
        const buf = new Uint8Array(await hitCache.arrayBuffer());
        if (buf.byteLength) {
          if (expected && buf.byteLength !== expected) throw new Error('cached size ' + buf.byteLength + ' of ' + expected + ' for ' + url);
          lruPutSmall(url, buf);
          return buf;
        }
      } catch (e) {
        if (expected && String(e && e.message).indexOf('cached size') === 0) throw e;
      }
    }
    let lastErr = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const r = await assetFetch(env, url, { headers: { accept: 'application/octet-stream' } });
        if (!r.ok) throw new Error('ASSETS HTTP ' + r.status + ' for ' + url);
        const buf = new Uint8Array(await r.arrayBuffer());
        if (!buf.byteLength) throw new Error('ASSETS returned no bytes for ' + url);
        if (expected && buf.byteLength !== expected) throw new Error('ASSETS size ' + buf.byteLength + ' of ' + expected + ' for ' + url);
        lruPutSmall(url, buf);
        cachePutSmall(key, buf, ctx);
        return buf;
      } catch (e) { lastErr = e; await sleep(200 * (attempt + 1)); }
    }
    throw lastErr || new Error('ASSETS read failed');
  }
  async function getBigSlice(env, url, lo, hi, expected, ctx) {
    if (!(hi > lo) || lo < 0) return new Uint8Array(0);
    if (expected && hi > expected) throw new Error('bad slice ' + lo + '-' + hi + ' of ' + expected + ' for ' + url);
    const deadline = Date.now() + 16000;
    while (true) {
      if (memBigKey === url && memBigBuf && memBigBuf.byteLength >= hi) return memBigBuf.subarray(lo, hi);
      const pending = bigPending.get(url);
      if (pending && Date.now() - pending < 12000) {
        const got = await waitForBig(url, lo, hi, deadline);
        if (got) return got;
      }
      if (bigActive < BIG_CONCURRENCY) {
        const again = bigPending.get(url);
        if (!again || Date.now() - again > 12000) {
          bigActive++;
          bigPending.set(url, Date.now());
          break;
        }
      }
      if (Date.now() >= deadline) throw new Error('timed out waiting for ' + url);
      await sleep(100);
    }
    try {
      if (memBigKey === url && memBigBuf && memBigBuf.byteLength >= hi) return memBigBuf.subarray(lo, hi);
      let lastErr = null;
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          const r = await assetFetch(env, url, { headers: { accept: 'application/octet-stream' } });
          if (!r.ok) throw new Error('ASSETS HTTP ' + r.status + ' for ' + url);
          const buf = new Uint8Array(await r.arrayBuffer());
          if (buf.byteLength < hi) throw new Error('short read for ' + url);
          if (expected && buf.byteLength !== expected) throw new Error('ASSETS size ' + buf.byteLength + ' of ' + expected + ' for ' + url);
          const slice = buf.slice(lo, hi);
          memBigKey = url;
          memBigBuf = buf;
          return slice;
        } catch (e) {
          lastErr = e;
          await sleep(250 * (attempt + 1));
        }
      }
      throw lastErr || new Error('ASSETS read failed');
    } finally {
      bigActive--;
      bigPending.delete(url);
    }
  }
  async function fetchWasmSlice(lo, hi) {
    let lastErr = null;
    for (let round = 0; round < 2; round++) {
      for (const base of MIRRORS) {
        try {
          const r = await fetch(base + 'gta_sa.wasm', { headers: { Range: 'bytes=' + lo + '-' + (hi - 1), accept: '*/*' } });
          if (r.status === 206) {
            const bytes = new Uint8Array(await r.arrayBuffer());
            if (bytes.byteLength === hi - lo) return bytes;
            lastErr = new Error('short wasm range');
            continue;
          }
          if (r.ok) {
            const bytes = new Uint8Array(await r.arrayBuffer());
            if (bytes.byteLength >= hi) return bytes.subarray(lo, hi);
            lastErr = new Error('short wasm file');
            continue;
          }
          lastErr = new Error('wasm mirror HTTP ' + r.status);
        } catch (e) { lastErr = e; }
      }
      await sleep(200);
    }
    throw lastErr || new Error('wasm read failed');
  }
  async function readFileSlice(env, entry, lo, hi, ctx) {
    const path = entry[0], size = entry[2];
    if (path === WASM_NAME) return fetchWasmSlice(lo, hi);
    if (size > PART) {
      const out = new Uint8Array(hi - lo);
      const firstPart = Math.floor(lo / PART);
      const lastPart = Math.floor((hi - 1) / PART);
      for (let pi = firstPart; pi <= lastPart; pi++) {
        const partStart = pi * PART;
        const partSize = Math.min(PART, size - partStart);
        const url = SELF + GAME_PREFIX + encodePath('.parts/' + path + '.parts/' + String(pi).padStart(6, '0') + '.bin');
        const a = Math.max(lo, partStart);
        const b = Math.min(hi, partStart + partSize);
        const bytes = await getBigSlice(env, url, a - partStart, b - partStart, partSize, ctx);
        out.set(bytes, a - lo);
      }
      return out;
    }
    const url = SELF + GAME_PREFIX + encodePath(path);
    if (size >= CHUNK) return getBigSlice(env, url, lo, hi, size, ctx);
    const buf = await getSmallBytes(env, url, size, ctx);
    if (buf.byteLength < hi) throw new Error('short game file ' + path);
    return buf.subarray(lo, hi);
  }
  function firstEntryAt(files, offset) {
    let lo = 0, hi = files.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      const e = files[mid];
      if (e[1] + e[2] <= offset) lo = mid + 1; else hi = mid;
    }
    return lo;
  }
  async function serveChunk(env, idx, index, ctx) {
    const start = index * CHUNK;
    if (!Number.isFinite(start) || start < 0 || start >= idx.total) {
      return new Response('Not found', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });
    }
    const end = Math.min(idx.total, start + CHUNK);
    const headers = {
      'content-type': 'application/octet-stream',
      'content-length': String(end - start),
      'cache-control': 'public, max-age=604800',
      'x-wa-chunk': String(index),
    };
    const key = chunkKey(index);
    const hit = await cacheMatch(key);
    if (hit && hit.body) return new Response(hit.body, { status: 200, headers });
    const out = new Uint8Array(end - start);
    const jobs = [];
    const files = idx.files;
    for (let i = firstEntryAt(files, start); i < files.length; i++) {
      const e = files[i];
      const off = e[1], size = e[2];
      if (off >= end) break;
      const lo = Math.max(start, off) - off;
      const hi = Math.min(end, off + size) - off;
      if (hi <= lo) continue;
      const dest = Math.max(start, off) - start;
      jobs.push(readFileSlice(env, e, lo, hi, ctx).then(bytes => { out.set(bytes, dest); }));
    }
    await Promise.all(jobs);
    if (cache) {
      try {
        const store = new Response(out.slice(), {
          status: 200,
          headers: {
            'content-type': 'application/octet-stream',
            'content-length': String(out.byteLength),
            'cache-control': 'public, max-age=2592000',
          },
        });
        await cache.put(new Request(key), store);
      } catch {}
    }
    return new Response(out, { status: 200, headers });
  }
  // The engine glue is served with three small fixes: quiet the heap-resize debug spam, ignore the
  // blend equations WebGL rejects instead of flooding the console, and skip the invalid
  // getInternalformatParameter pname that WebGL warns about.
  function patchGtaJs(bytes) {
    let text = new TextDecoder('utf-8').decode(bytes);
    let changed = false;
    const swap = (from, to) => {
      if (text.indexOf(from) >= 0) { text = text.split(from).join(to); changed = true; }
    };
    swap('var runtimeDebug = true;', 'var runtimeDebug = false;');
    swap('var _emscripten_glBlendEquation = x0 => GLctx.blendEquation(x0);',
         'var __waBlendOk = m => (m === 0x8006 || m === 0x800A || m === 0x800B || m === 0x8007 || m === 0x8008);\n' +
         'var _emscripten_glBlendEquation = x0 => { if (__waBlendOk(x0)) GLctx.blendEquation(x0); };');
    swap('var _emscripten_glBlendEquationSeparate = (x0, x1) => GLctx.blendEquationSeparate(x0, x1);',
         'var _emscripten_glBlendEquationSeparate = (x0, x1) => { if (__waBlendOk(x0) && __waBlendOk(x1)) GLctx.blendEquationSeparate(x0, x1); };');
    swap('  var ret = GLctx.getInternalformatParameter(target, internalformat, pname);',
         '  if (pname === 0x9380) { if (bufSize > 0) (growMemViews(), HEAP32)[((params) >> 2)] = 1; return; }\n' +
         '  if (pname !== 0x80A9 || (target !== 0x0DE1 && target !== 0x806F && target !== 0x8C1A && target !== 0x8513 && target !== 0x8D41 && target !== 0x9009)) { GL.recordError(GL_INVALID_ENUM); return; }\n' +
         '  var ret = GLctx.getInternalformatParameter(target, internalformat, pname);');
    swap('"powerPreference": webglPowerPreferences[powerPreference],', '"powerPreference": "high-performance",');
    swap('"antialias": !!(growMemViews(), HEAP8)[attributes + 3],', '"antialias": false,');
    if (!changed) return bytes;
    return new TextEncoder().encode(text);
  }
  async function serveAsset(env, path, ctx) {
    const ext = (path.match(/\.([A-Za-z0-9]+)$/) || ['', ''])[1].toLowerCase();
    const type = ASSET_TYPES[ext] || 'application/octet-stream';
    const headers = {
      'content-type': type,
      'cache-control': path === 'index.html' ? 'no-cache' : 'public, max-age=3600',
    };
    const source = ASSET_ALIASES[path] || path;
    const key = SELF + '/__wa-gta-asset/' + ASSET_TAG + '/' + encodePath(source);
    const hit = await cacheMatch(key);
    if (hit) {
      try {
        const buf = await hit.arrayBuffer();
        if (buf.byteLength) return new Response(buf, { status: 200, headers });
      } catch {}
    }
    let res = null, lastErr = null, lastStatus = 0;
    for (let round = 0; round < 2 && !res; round++) {
      for (const base of MIRRORS) {
        try {
          const r = await fetch(base + encodePath(source) + '?v=' + ASSET_TAG, { headers: { accept: '*/*' } });
          if (r.ok) { res = r; break; }
          lastStatus = r.status;
          lastErr = new Error('mirror HTTP ' + r.status + ' for ' + source);
        } catch (e) { lastErr = e; }
      }
      if (!res && lastStatus !== 404) await sleep(200);
    }
    if (!res) {
      if (lastStatus === 404) return new Response('Not found', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });
      throw lastErr || new Error('mirror failed for ' + source);
    }
    let buf = await res.arrayBuffer();
    if (source === 'gta_sa.js') {
      try { buf = patchGtaJs(new Uint8Array(buf)).buffer; } catch {}
    }
    if (cache) {
      try {
        const cached = new Response(buf.slice(0), {
          status: 200,
          headers: { 'content-type': type, 'cache-control': 'public, max-age=86400' },
        });
        const p = cache.put(new Request(key), cached).catch(() => {});
        if (ctx && typeof ctx.waitUntil === 'function') ctx.waitUntil(p);
      } catch {}
    }
    return new Response(buf, { status: 200, headers });
  }
  function finishHeaders(extra) {
    const headers = new Headers(extra);
    for (const k of Object.keys(ISO)) headers.set(k, ISO[k]);
    return headers;
  }
  function finish(res, method) {
    const headers = new Headers(res.headers);
    for (const k of Object.keys(ISO)) headers.set(k, ISO[k]);
    if (method === 'HEAD') return new Response(null, { status: res.status, statusText: res.statusText, headers });
    return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
  }
  async function serveIndex(env, ctx, method) {
    const res = await serveAsset(env, 'index.html', ctx);
    if (res.status !== 200) return finish(res, method);
    let html = await res.text();
    if (!/<base\b/i.test(html)) html = html.replace(/<head\b[^>]*>/i, m => m + '<base href="/GTA-San-Andreas/">');
    if (!/rel=["']?(?:shortcut )?icon/i.test(html)) {
      html = html.replace(/<\/title>/i, '</title><link rel="icon" type="image/x-icon" href="/GTA-San-Andreas/favicon.ico">');
    }
    const bytes = new TextEncoder().encode(html);
    return finish(new Response(method === 'HEAD' ? null : bytes, {
      status: 200,
      headers: {
        'content-type': 'text/html; charset=utf-8',
        'cache-control': 'no-cache',
        'content-length': String(bytes.byteLength),
      },
    }), method);
  }
  function serveFavicon(method) {
    const icon = favicon();
    return finish(new Response(method === 'HEAD' ? null : icon, {
      status: 200,
      headers: {
        'content-type': 'image/x-icon',
        'content-length': String(icon.byteLength),
        'cache-control': 'public, max-age=86400, immutable',
      },
    }), method);
  }
  async function handle(request, env, ctx) {
    const method = request.method;
    if (method !== 'GET' && method !== 'HEAD') {
      return new Response('Method Not Allowed', { status: 405, headers: finishHeaders({ allow: 'GET, HEAD', 'content-type': 'text/plain; charset=utf-8' }) });
    }
    const p = new URL(request.url).pathname;
    let prefix = '';
    if (p === '/__play/GTA-San-Andreas' || p.startsWith('/__play/GTA-San-Andreas/')) prefix = '/__play/GTA-San-Andreas';
    else if (p === '/GTA-San-Andreas' || p.startsWith('/GTA-San-Andreas/')) prefix = '/GTA-San-Andreas';
    let sub = '';
    if (prefix) sub = p.slice(prefix.length) || '/';
    else if (p === '/manifest.json' || p === '/favicon.ico' || /^\/chunks\/\d{1,6}\.bin$/.test(p)) sub = p;
    else return null;
    try {
      if (sub === '/' || sub === '/index.html') return await serveIndex(env, ctx, method);
      if (sub === '/favicon.ico') return serveFavicon(method);
      if (sub === '/manifest.json') {
        const idx = await loadGameIndex(env, ctx);
        return finish(new Response(idx.manifest, {
          status: 200,
          headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-cache' },
        }), method);
      }
      const cm = /^\/chunks\/(\d{1,6})\.bin$/.exec(sub);
      if (cm) {
        const idx = await loadGameIndex(env, ctx);
        return finish(await serveChunk(env, idx, parseInt(cm[1], 10), ctx), method);
      }
      let path = sub.replace(/^\/+/, '');
      try { path = decodeURIComponent(path); } catch {}
      if (!path || path.includes('..') || !/^[A-Za-z0-9_][A-Za-z0-9_./-]*$/.test(path)) {
        return finish(new Response('Not found', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } }), method);
      }
      if (path === 'cover.webp' || path === 'cover.png') {
        try {
          const r = await assetFetch(env, SELF + '/GTA-San-Andreas/' + path, { headers: { accept: 'image/*' } });
          if (r && r.ok) {
            const h = new Headers(r.headers);
            h.set('cache-control', 'public, max-age=3600');
            h.set('access-control-allow-origin', '*');
            h.set('cross-origin-resource-policy', 'cross-origin');
            return new Response(method === 'HEAD' ? null : r.body, { status: 200, headers: h });
          }
        } catch {}
        return new Response('Not found', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8', 'access-control-allow-origin': '*', 'cross-origin-resource-policy': 'cross-origin' } });
      }
      return finish(await serveAsset(env, path, ctx), method);
    } catch (e) {
      return finish(new Response('cdn-pt5: ' + (e && e.message ? e.message : e), {
        status: 503,
        headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store', 'retry-after': '1' },
      }), method);
    }
  }
  return { handle };
})();

const __waOldOrigin = 'https://9cd31816-cdn-pt5.humming6ird-9.workers.dev';
const __waSelfOrigin = 'https://cdn-pt5.humming6ird-9.workers.dev';
function __waOldURL(u) {
  const v = new URL(u);
  v.protocol = 'https:';
  v.host = '9cd31816-cdn-pt5.humming6ird-9.workers.dev';
  return v.toString();
}
async function __waOldFetch(input, init) {
  const req = input instanceof Request ? input : new Request(input, init);
  const headers = new Headers(req.headers);
  headers.delete('host');
  const method = req.method;
  const bodyAllowed = method !== 'GET' && method !== 'HEAD';
  const r = new Request(__waOldURL(req.url), {
    method,
    headers,
    body: bodyAllowed ? req.body : undefined,
    redirect: 'manual',
  });
  return fetch(r);
}
const __waEnv = (env) => Object.assign({}, env, {
  ASSETS: {
    fetch: (input, init) => __waOldFetch(input, init),
  },
});
async function __waProxy(request) {
  const up = await __waOldFetch(request);
  const headers = new Headers(up.headers);
  const loc = headers.get('location');
  if (loc && loc.indexOf(__waOldOrigin) >= 0) {
    headers.set('location', loc.split(__waOldOrigin).join(__waSelfOrigin));
  }
  const ct = (headers.get('content-type') || '').toLowerCase();
  if (ct.indexOf('text/html') >= 0 && request.method !== 'HEAD' && up.body) {
    let html = await up.text();
    if (html.indexOf(__waOldOrigin) >= 0 || html.indexOf('9cd31816-cdn-pt5.humming6ird-9.workers.dev') >= 0) {
      html = html.split(__waOldOrigin).join(__waSelfOrigin);
      html = html.split('9cd31816-cdn-pt5.humming6ird-9.workers.dev').join('cdn-pt5.humming6ird-9.workers.dev');
    }
    const bytes = new TextEncoder().encode(html);
    headers.delete('content-encoding');
    headers.set('content-length', String(bytes.byteLength));
    return new Response(bytes, { status: up.status, statusText: up.statusText, headers });
  }
  return new Response(up.body, { status: up.status, statusText: up.statusText, headers });
}
const __waWorker = {
  async fetch(request, env, ctx) {
    const p = new URL(request.url).pathname;
    if (p === '/GTA-San-Andreas' || p.startsWith('/GTA-San-Andreas/') ||
        p === '/__play/GTA-San-Andreas' || p.startsWith('/__play/GTA-San-Andreas/') ||
        p === '/manifest.json' || p === '/favicon.ico' || /^\/chunks\/\d{1,6}\.bin$/.test(p)) {
      const res = await __waGta.handle(request, __waEnv(env), ctx);
      if (res) return res;
    }
    return __waProxy(request);
  },
};
export{__waWorker as default};
