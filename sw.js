"use strict";
const BASE=new URL(self.registration.scope);
const ROOT=BASE.pathname;
const PREFIX="project-fire-pwa-"+encodeURIComponent(ROOT)+"-";
const BUILD="4";
const CACHE=PREFIX+BUILD;
const ASSETS=["./","game.js?v=4","style.css?v=4","pwa.js?v=4",
  "manifest.webmanifest","icons/icon-192.png","icons/icon-512.png",
  "icons/icon-maskable.png","icons/apple-touch-icon.png"
].map(path=>{const url=new URL(path,BASE);return url.pathname+url.search});
const ASSET_SET=new Set(ASSETS);
function asKey(url){const u=new URL(url,self.location.origin);return u.pathname+u.search}
async function validResponse(key,res){
  if(!res||!res.ok||new URL(res.url||self.location.origin,self.location.origin).origin!==self.location.origin)return false;
  const type=(res.headers.get("content-type")||"").toLowerCase();
  if(key===ROOT){if(!type.includes("html"))return false;const html=await res.clone().text();return html.includes('id="game"')&&html.includes('game.js?v='+BUILD)}
  if(key.includes(".png"))return type.startsWith("image/png");
  if(key.includes(".css"))return type.includes("css");
  if(key.includes(".js"))return type.includes("javascript")||type.includes("ecmascript");
  if(key.includes(".webmanifest")){try{const m=await res.clone().json();return m.id==="./"&&m.short_name==="零点战场"}catch(_){return false}}
  return false;
}
self.addEventListener("install",event=>event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  // Do not mark the app ready unless all game files have been cached successfully.
  try{
    await Promise.all(ASSETS.map(async path=>{
      const res=await fetch(new Request(new URL(path,self.location.origin),{credentials:"same-origin",cache:"reload"}));
      if(!(await validResponse(path,res)))throw new Error("Cannot cache "+path);
      await cache.put(path,res);
    }));
  }catch(e){await caches.delete(CACHE);throw e}
  await self.skipWaiting();
})()));
self.addEventListener("activate",event=>event.waitUntil((async()=>{
  // Prior caches are left intact while another app window may still be running.
  const keys=await caches.keys();
  const previous=keys.filter(k=>k.startsWith(PREFIX)&&k!==CACHE).sort((a,b)=>Number(b.slice(PREFIX.length))-Number(a.slice(PREFIX.length)));
  await Promise.all(previous.slice(1).map(k=>caches.delete(k)));
  await self.clients.claim();
})()));
async function navigation(request){
  const cache=await caches.open(CACHE);
  // Respect live authentication/authorization. Offline fallback is only used when
  // the network fails; no private or account pages are ever cached.
  try{
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),3500);
    let response;
    try{response=await fetch(request,{signal:controller.signal});}finally{clearTimeout(timer)}
    if(response.status>=500){const local=await cache.match(ROOT);if(local)return local}
    if(await validResponse(ROOT,response))await cache.put(ROOT,response.clone());
    return response;
  }catch(_){
    return (await cache.match(ROOT))||new Response("<!doctype html><meta charset=utf-8><meta name=viewport content='width=device-width'><title>零点战场</title><h1>需要联网</h1><p>首次启动需要联网完成游戏缓存，请连接网络后重新打开。</p>",{status:503,headers:{"Content-Type":"text/html;charset=utf-8"}});
  }
}
async function asset(request,key){
  const cache=await caches.open(CACHE);
  const hit=await cache.match(key);
  if(hit)return hit;
  const response=await fetch(request);
  if(await validResponse(key,response))await cache.put(key,response.clone());
  return response;
}
self.addEventListener("fetch",event=>{
  const request=event.request;
  if(request.method!=="GET")return;
  const url=new URL(request.url);
  if(url.origin!==self.location.origin)return;
  if(request.mode==="navigate"&&(url.pathname===ROOT||url.pathname===ROOT+"index.html")){
    event.respondWith(navigation(request));return;
  }
  const key=asKey(request.url);
  if(ASSET_SET.has(key)&&key!==ROOT)event.respondWith(asset(request,key));
});
self.addEventListener("message",event=>{
  if(event.data?.type!=="PWA_CACHE_STATUS"||!event.ports?.[0])return;
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    const resources=await Promise.all(ASSETS.map(key=>cache.match(key)));
    event.ports[0].postMessage({ready:resources.every(Boolean),build:BUILD});
  })());
});
