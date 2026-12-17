"use strict";
(()=>{
  const STORAGE="project-fire-progress-v1";
  const defaults={difficulty:1,matches:0,victories:0,kills:0,bestKills:0};
  let progress={...defaults};
  try{
    const old=JSON.parse(localStorage.getItem(STORAGE)||"null");
    if(old&&typeof old==="object")for(const key of Object.keys(defaults)){
      if(Number.isInteger(old[key])&&old[key]>=0)progress[key]=old[key];
    }
    progress.difficulty=Math.min(2,progress.difficulty);
  }catch(_){}
  function save(){try{localStorage.setItem(STORAGE,JSON.stringify(progress));return true}catch(_){return false}}
  function refreshStats(){
    const stats=document.getElementById("pwa-record");
    if(stats)stats.textContent=`已完成 ${progress.matches} 局 · 胜利 ${progress.victories} 局 · 累计击倒 ${progress.kills} 个机器人`;
  }
  window.fireProgress={
    getDifficulty:()=>progress.difficulty,
    setDifficulty(n){if(Number.isInteger(n)&&n>=0&&n<=2){progress.difficulty=n;save()}},
    recordMatch({won,kills}){progress.matches++;if(won)progress.victories++;progress.kills+=Math.max(0,kills||0);progress.bestKills=Math.max(progress.bestKills,kills||0);save();refreshStats()}
  };
  const $=id=>document.getElementById(id);
  const panel=$("pwa-panel"),button=$("install-app"),status=$("pwa-status"),panelStatus=$("pwa-panel-status"),description=$("install-guide"),nativeButton=$("native-install"),refreshButton=$("pwa-refresh");
  const standalone=()=>window.matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;
  let deferredPrompt=null,registration=null,cacheReady=false,newVersion=false,offlineUnavailable=false;
  const ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||(/Mac/.test(navigator.platform)&&navigator.maxTouchPoints>1);
  const android=/Android/i.test(navigator.userAgent);
  function renderStatus(){
    const installed=standalone();
    button.textContent=installed?"离线与存档":"添加到主屏幕";
    let message=offlineUnavailable?"在线游玩":newVersion?"新版本已就绪":cacheReady?(navigator.onLine?"离线游戏已就绪":"离线模式 · 可游玩"):(navigator.onLine?"首次启动需联网":"未完成离线缓存");
    status.textContent=message;
    status.classList.toggle("ready",cacheReady);
    panelStatus.textContent=offlineUnavailable?"当前浏览器无法启用离线缓存，请使用 Safari 或 Chrome。":cacheReady?"游戏文件已保存在当前设备，断网也可打开单人训练。":"首次打开时请保持联网，等待离线文件准备完成。";
    if(installed)description.textContent="已经在独立应用模式中。以后直接点击桌面上的「零点战场」图标启动。";
    else if(ios)description.textContent="用 Safari 打开本网页，点底部分享按钮，再选「添加到主屏幕」并确认。首次从主屏幕打开时请保持联网。";
    else if(android)description.textContent="用 Chrome 打开，点浏览器菜单，选择「安装应用」或「添加到主屏幕」。";
    else description.textContent="用支持安装的浏览器（例如 Chrome、Edge）打开，选择地址栏中的安装按钮或浏览器菜单里的安装应用。";
    nativeButton.classList.toggle("hidden",!deferredPrompt||installed);
    refreshButton.classList.toggle("hidden",!newVersion);
    refreshStats();
  }
  async function askCache(){
    if(!registration?.active||!navigator.serviceWorker?.controller)return;
    try{
      const channel=new MessageChannel();
      const result=await new Promise((resolve)=>{const timer=setTimeout(()=>resolve(null),2000);channel.port1.onmessage=e=>{clearTimeout(timer);resolve(e.data)};registration.active.postMessage({type:"PWA_CACHE_STATUS"},[channel.port2])});
      cacheReady=result?.ready===true;
    }catch(_){cacheReady=false}
    renderStatus();
  }
  function showPanel(){renderStatus();panel.classList.remove("hidden");$("pwa-close").focus();try{navigator.storage?.persist?.().catch(()=>{})}catch(_){}}
  function closePanel(){panel.classList.add("hidden");button.focus()}
  button.addEventListener("click",showPanel);
  $("pwa-close").addEventListener("click",closePanel);
  refreshButton.addEventListener("click",()=>location.reload());
  panel.addEventListener("click",e=>{if(e.target===panel)closePanel()});
  panel.addEventListener("keydown",e=>{if(e.key==="Escape")closePanel()});
  window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferredPrompt=e;renderStatus()});
  nativeButton.addEventListener("click",async()=>{if(!deferredPrompt)return;const prompt=deferredPrompt;deferredPrompt=null;try{await prompt.prompt();await prompt.userChoice}catch(_){}renderStatus()});
  window.addEventListener("appinstalled",()=>{deferredPrompt=null;renderStatus()});
  window.addEventListener("online",()=>{renderStatus();registration?.update().catch(()=>{});askCache()});
  window.addEventListener("offline",renderStatus);
  renderStatus();
  if("serviceWorker" in navigator){
    let previouslyControlled=!!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener("controllerchange",()=>{
      if(previouslyControlled)newVersion=true;
      previouslyControlled=!!navigator.serviceWorker.controller;
      askCache();
    });
    navigator.serviceWorker.register("./sw.js",{scope:"./",updateViaCache:"none"}).then(reg=>{
      registration=reg;
      navigator.serviceWorker.ready.then(()=>askCache());
      if(navigator.serviceWorker.controller)askCache();
      document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible"&&navigator.onLine)registration.update().catch(()=>{})});
    }).catch(()=>{offlineUnavailable=true;renderStatus()});
  }else{offlineUnavailable=true;renderStatus()}
})();
