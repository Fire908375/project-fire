"use strict";
const $=id=>document.getElementById(id), canvas=$("scene"), gl=canvas.getContext("webgl",{antialias:true,alpha:false,powerPreference:"high-performance"});
if(!gl){$("error").classList.remove("hidden");throw new Error("WebGL unavailable")}
const m4=(x=0,y=0,z=0,sx=1,sy=1,sz=1,a=0)=>{let c=Math.cos(a),s=Math.sin(a);return new Float32Array([c*sx,0,-s*sx,0,0,sy,0,0,s*sz,0,c*sz,0,x,y,z,1])};
const ID=m4(), clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z), rand=(a,b)=>a+Math.random()*(b-a), col=(hex)=>{hex=hex.replace("#","");return [0,2,4].map(i=>parseInt(hex.slice(i,i+2),16)/255)};
function perspective(fov,aspect,near,far){let f=1/Math.tan(fov/2);return new Float32Array([f/aspect,0,0,0,0,f,0,0,0,0,(far+near)/(near-far),-1,0,0,2*far*near/(near-far),0])}
function view(x,y,z,a,p){let c=Math.cos(a),s=Math.sin(a),cp=Math.cos(p),sp=Math.sin(p),rx=c,rz=s,ux=-s*sp,uy=cp,uz=c*sp,fx=s*cp,fy=sp,fz=-c*cp;return new Float32Array([rx,ux,-fx,0,0,uy,-fy,0,rz,uz,-fz,0,-(rx*x+rz*z),-(ux*x+uy*y+uz*z),fx*x+fy*y+fz*z,1])}
function shader(type,source){let s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
const pg=gl.createProgram();
gl.attachShader(pg,shader(gl.VERTEX_SHADER,`attribute vec3 pos;attribute vec3 normal;uniform mat4 model,view,proj;varying vec3 n;varying vec3 world;varying float depth;void main(){vec4 w=model*vec4(pos,1.0);world=w.xyz;n=normalize(mat3(model)*normal);vec4 v=view*w;depth=-v.z;gl_Position=proj*v;}`));
gl.attachShader(pg,shader(gl.FRAGMENT_SHADER,`precision mediump float;uniform vec3 tint;uniform float emissive,fog,alpha;varying vec3 n;varying vec3 world;varying float depth;void main(){vec3 sun=normalize(vec3(-0.55,0.9,0.32));float light=0.52+0.48*max(dot(n,sun),0.0);float rim=max(dot(n,normalize(vec3(0.85,0.35,-0.7))),0.0)*0.10;vec3 c=tint*(light+rim)+tint*emissive;float f=fog*clamp((depth-18.0)/75.0,0.0,0.72);c=mix(c,vec3(0.31,0.45,0.49),f);gl_FragColor=vec4(c,alpha);}`));
gl.linkProgram(pg);if(!gl.getProgramParameter(pg,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pg));gl.useProgram(pg);gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);gl.clearColor(.31,.45,.49,1);
const u={};for(let k of ["model","view","proj","tint","emissive","fog","alpha"])u[k]=gl.getUniformLocation(pg,k);const ap=gl.getAttribLocation(pg,"pos"),an=gl.getAttribLocation(pg,"normal");gl.enableVertexAttribArray(ap);gl.enableVertexAttribArray(an);
function mesh(arr){let b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(arr),gl.STATIC_DRAW);return {b,n:arr.length/6}}
const cube=(()=>{let a=[];const face=(n,v)=>{for(let i of [0,1,2,0,2,3])a.push(...v[i],...n)};face([1,0,0],[[.5,-.5,-.5],[.5,.5,-.5],[.5,.5,.5],[.5,-.5,.5]]);face([-1,0,0],[[-.5,-.5,.5],[-.5,.5,.5],[-.5,.5,-.5],[-.5,-.5,-.5]]);face([0,1,0],[[-.5,.5,.5],[.5,.5,.5],[.5,.5,-.5],[-.5,.5,-.5]]);face([0,-1,0],[[-.5,-.5,-.5],[.5,-.5,-.5],[.5,-.5,.5],[-.5,-.5,.5]]);face([0,0,1],[[.5,-.5,.5],[.5,.5,.5],[-.5,.5,.5],[-.5,-.5,.5]]);face([0,0,-1],[[-.5,-.5,-.5],[-.5,.5,-.5],[.5,.5,-.5],[.5,-.5,-.5]]);return mesh(a)})();
const sphere=(()=>{let a=[],point=(p,t)=>[Math.sin(p)*Math.cos(t)*.5,Math.cos(p)*.5,Math.sin(p)*Math.sin(t)*.5];for(let i=0;i<9;i++)for(let j=0;j<14;j++){let p=i*Math.PI/9,q=(i+1)*Math.PI/9,t=j*Math.PI*2/14,s=(j+1)*Math.PI*2/14;let A=point(p,t),B=point(q,t),C=point(q,s),D=point(p,s);for(let v of [A,D,C,A,C,B])a.push(...v,...v.map(x=>x*2))}return mesh(a)})();
let currentMesh=null;const setMesh=m=>{if(currentMesh===m)return;currentMesh=m;gl.bindBuffer(gl.ARRAY_BUFFER,m.b);gl.vertexAttribPointer(ap,3,gl.FLOAT,false,24,0);gl.vertexAttribPointer(an,3,gl.FLOAT,false,24,12)};
const colors={floor:col("607b80"),edge:col("324852"),wall:col("61767b"),wallDark:col("344e59"),panel:col("264450"),mint:col("82e5c8"),orange:col("dca36a"),black:col("172931"),silver:col("a9bdba"),crate:col("ba8d55"),crateDark:col("604f3e"),red:col("d75b57"),bot:col("3d454e"),white:col("e7e9dc"),blue:col("6aa0a9")};
let scene=[],obstacles=[];
function obj(x,y,z,sx,sy,sz,c,a=0,e=0,block=false){let o={x,y,z,sx,sy,sz,c,a,e,m:m4(x,y,z,sx,sy,sz,a)};scene.push(o);if(block)obstacles.push(o);return o}
function drawObj(o){gl.uniformMatrix4fv(u.model,false,o.m);gl.uniform3fv(u.tint,o.c);gl.uniform1f(u.emissive,o.e||0);gl.uniform1f(u.alpha,1);gl.drawArrays(gl.TRIANGLES,0,cube.n)}
function box(x,y,z,sx,sy,sz,c,a=0,e=0,alpha=1,sh=cube){setMesh(sh);gl.uniformMatrix4fv(u.model,false,m4(x,y,z,sx,sy,sz,a));gl.uniform3fv(u.tint,c);gl.uniform1f(u.emissive,e);gl.uniform1f(u.alpha,alpha);gl.drawArrays(gl.TRIANGLES,0,sh.n)}
function wall(x,z,sx,sz,h=4.5){obj(x,h/2,z,sx,h,sz,colors.wall,0,0,true);obj(x,h+.08,z,sx+.13,.18,sz+.13,colors.black);obj(x,.17,z,sx+.1,.34,sz+.1,colors.wallDark);obj(x,h-.45,z,sx+.06,.12,sz+.06,colors.mint,0,.28);if(sx>sz){for(let k=-sx/2+1;k<sx/2;k+=2.6)obj(x+k,h/2,z,sx>3?.1:.05,h-.65,sz+.04,colors.wallDark)}else for(let k=-sz/2+1;k<sz/2;k+=2.6)obj(x,h/2,z+k,sx+.04,h-.65,.09,colors.wallDark)}
function crate(x,z,sx=3,sz=3,h=2.3,c=colors.crate){obj(x,h/2,z,sx,h,sz,c,0,0,true).walkable=true;obj(x,.12,z,sx+.12,.25,sz+.12,colors.black);obj(x,h-.12,z,sx+.10,.24,sz+.10,colors.crateDark);for(let i of [-1,1]){obj(x+i*(sx/2-.1),h/2,z,.18,h,sz+.05,colors.crateDark);obj(x,h/2,z+i*(sz/2-.1),sx+.05,h,.18,colors.crateDark)}obj(x,h*.6,z,sx+.14,.08,sz+.14,colors.orange,0,.12)}
function building(x,z,sx,sz,h,c=colors.wallDark){obj(x,h/2,z,sx,h,sz,c,0,0,true);obj(x,h+.08,z,sx+.4,.28,sz+.4,colors.black);obj(x,h-.55,z,sx+.17,.35,sz+.17,colors.panel);obj(x,h-.4,z,sx+.2,.07,sz+.2,colors.mint,0,.5);for(let p=-sx/2+1.2;p<sx/2-0.6;p+=2.5){obj(x+p,h*.65,z+sz/2+.02,1.5,.7,.12,colors.black);obj(x+p,h*.65,z+sz/2+.1,1.29,.48,.08,colors.blue,0,.2);obj(x+p,h*.65,z-sz/2-.02,1.5,.7,.12,colors.black)}for(let p=-sz/2+1.3;p<sz/2-.5;p+=2.7){obj(x+sx/2+.05,h*.65,z+p,.13,.64,1.5,colors.black);obj(x-sx/2-.05,h*.65,z+p,.13,.64,1.5,colors.black)}obj(x,h+.6,z,sx*.55,1,sz*.5,colors.wall);obj(x,h+1.15,z,sx*.55,.15,sz*.55,colors.black)}
obj(0,-.23,0,64,.42,64,colors.floor);
for(let i=-28;i<=28;i+=4){obj(i,-.014,0,.035,.025,61,colors.edge);obj(0,-.013,i,61,.026,.035,colors.edge)}
// Original industrial facility: cover lanes, elevated silhouettes, facility lamps.
wall(-31,0,1,63,5);wall(31,0,1,63,5);wall(0,-31,63,1,5);wall(0,31,63,1,5);
building(-19,-17,12,12,7.3);building(18,15,13,11,7.4);building(19,-19,9,8,5.8);building(-20,18,9,9,6);
wall(-5,-11,8,1.4,3.6);wall(7,8,1.2,12,3.1);wall(-13,4,1.4,7,3.6);wall(12,-7,9,1.4,3.5);
crate(-7,13,3.8,4,2.6);crate(-7,8,2.5,2.5,1.55);crate(1,-3,4.8,3.4,2.2);crate(13,2,4,4,2.6,colors.blue);crate(-19,-4,4,3,2.8);crate(25,7,4,5,2.4);crate(-3,-24,4,3,2.5);crate(7,-21,3.5,4,3.1);crate(8,23,4,3,2);crate(-25,7,2.5,3.2,2.4);crate(0,18,2.5,2.4,1.1);
for(let i=-27;i<=27;i+=9){obj(i,.025,29,.11,.03,1.8,colors.orange,0,.18);obj(i,.025,-29,.11,.03,1.8,colors.orange,0,.18)}
for(let k of [[-27,-27],[27,-27],[-27,27],[27,27],[-10,-22],[12,24],[-16,11],[16,-11]]){let [x,z]=k;obj(x,2.8,z,.17,5.6,.17,colors.black);obj(x,5.6,z,.85,.25,.8,colors.black);obj(x,5.49,z,.63,.07,.61,colors.mint,0,.8)}
// Rooftop silhouettes beyond playable walls.
for(let i=0;i<15;i++){let x=-42+i*6,z=-43-rand(0,8),h=rand(5,21);obj(x,h/2,z,rand(4,7),h,rand(4,8),col("526d76"));obj(x,h+.1,z,rand(3,5),.2,rand(3,5),colors.edge);}
for(let side of [-1,1])for(let i=0;i<6;i++){let x=side*39,z=-29+i*12,h=rand(8,16);obj(x,h/2,z,8,h,7,colors.wallDark);obj(x,h+.2,z,6,.4,6,colors.wall)}
// Ground lane markings.
for(let i=-26;i<27;i+=3){obj(-10,.018,i,.09,.03,1.2,colors.orange,0,.08);obj(10,.018,i,.09,.03,1.2,colors.orange,0,.08)}
for(let j=0;j<6;j++)obj(-3+j*1.2,.02,26,.65,.035,.28,colors.white);
const weapons=[{name:"ARC-9 · 量子步枪",mag:24,res:96,delay:.145,damage:38,reload:1.65},{name:"PULSE-2 · 光脉手枪",mag:10,res:50,delay:.33,damage:48,reload:1.1}];
const EYE_HEIGHT=1.75, PLAYER_RADIUS=.35, GRAVITY=21, JUMP_SPEED=10.4, MANTLE_REACH=.30;
let player={x:0,z:25,y:EYE_HEIGHT,yaw:0,pitch:0,hp:100,vy:0,grounded:true}, states=[],weapon=0,bots=[],wins=0,losses=0,kills=0,roundKills=0,time=120,difficulty=window.fireProgress?.getDifficulty?.()??1,mode="home",round=1,lastFire=-1,reloadUntil=0,shots=0,hits=0,skill={Q:1,E:1,F:1},smoke=null,pulse=0,stun=0,recoil=0,bob=0,muzzle=0,damageFlash=0,hitFlash=0,noticeUntil=0,screenFlash=0,t=0,previous=performance.now(),prevDt=0,mouseDown=false,keys={},joy={x:0,y:0},lookPointer=null,joystickID=null,fireID=null,jumpQueuedUntil=-1;
const touch=matchMedia("(pointer:coarse)").matches,spawns=[[-26,-10],[-9,-25],[0,-18],[16,-26],[25,-9],[22,4],[-25,-3],[-11,-18],[18,-5]];
let AC;function beep(freq,duration=.12,kind="square",gain=.035,end=freq*.4){try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();if(AC.state==="suspended")AC.resume();let o=AC.createOscillator(),g=AC.createGain();o.type=kind;o.frequency.setValueAtTime(freq,AC.currentTime);o.frequency.exponentialRampToValueAtTime(Math.max(20,end),AC.currentTime+duration);g.gain.setValueAtTime(gain,AC.currentTime);g.gain.exponentialRampToValueAtTime(.001,AC.currentTime+duration);o.connect(g);g.connect(AC.destination);o.start();o.stop(AC.currentTime+duration)}catch(e){}}
function blocked(x,z,r=.38){if(Math.abs(x)>30-r||Math.abs(z)>30-r)return true;for(let o of obstacles)if(Math.abs(x-o.x)<o.sx/2+r&&Math.abs(z-o.z)<o.sz/2+r)return true;return false}
function overlapsFootprint(o,x,z,r){return Math.abs(x-o.x)<o.sx/2+r&&Math.abs(z-o.z)<o.sz/2+r}
function surfaceBelow(x,z,feet,r=PLAYER_RADIUS){
  let surface=0;
  for(const o of obstacles)if(o.walkable&&overlapsFootprint(o,x,z,r)){
    const top=o.y+o.sy/2;
    if(top<=feet+.005)surface=Math.max(surface,top);
  }
  return surface;
}
function tryPlayerAxis(x,z,r){
  if(Math.abs(x)>30-r||Math.abs(z)>30-r)return false;
  const feet=player.y-EYE_HEIGHT;
  let mantleTop=feet;
  for(const o of obstacles){
    if(!overlapsFootprint(o,x,z,r))continue;
    if(!o.walkable)return false;
    const top=o.y+o.sy/2;
    if(feet>=top-.005)continue;
    // A jump can clear a crate or step up its final short lip.
    if(!player.grounded&&feet>=top-MANTLE_REACH)mantleTop=Math.max(mantleTop,top);
    else return false;
  }
  player.x=x;player.z=z;
  if(mantleTop>feet){
    player.y=mantleTop+EYE_HEIGHT;
    if(player.vy<=0){player.vy=0;player.grounded=true}
  }
  return true;
}
function move(p,dx,dz,r=.35){
  let oldx=p.x,oldz=p.z;
  if(p===player){
    if(dx)tryPlayerAxis(p.x+dx,p.z,r);
    if(dz)tryPlayerAxis(p.x,p.z+dz,r);
  }else{
    if(!blocked(p.x+dx,p.z,r))p.x+=dx;
    if(!blocked(p.x,p.z+dz,r))p.z+=dz;
  }
  return Math.hypot(p.x-oldx,p.z-oldz);
}
function stepVertical(dt){
  const feet=player.y-EYE_HEIGHT;
  let nextFeet=feet+player.vy*dt-.5*GRAVITY*dt*dt;
  player.vy-=GRAVITY*dt;
  const floor=surfaceBelow(player.x,player.z,feet);
  if(player.vy<=0&&nextFeet<=floor){
    player.y=floor+EYE_HEIGHT;
    player.vy=0;player.grounded=true;
  }else{player.y=nextFeet+EYE_HEIGHT;player.grounded=false}
}
function rayBox(o,origin,d){let lo=0,hi=200;let mins=[o.x-o.sx/2,o.y-o.sy/2,o.z-o.sz/2],maxs=[o.x+o.sx/2,o.y+o.sy/2,o.z+o.sz/2],orig=[origin.x,origin.y,origin.z];for(let i=0;i<3;i++){if(Math.abs(d[i])<.000001){if(orig[i]<mins[i]||orig[i]>maxs[i])return Infinity;continue}let a=(mins[i]-orig[i])/d[i],b=(maxs[i]-orig[i])/d[i];if(a>b)[a,b]=[b,a];lo=Math.max(lo,a);hi=Math.min(hi,b);if(hi<lo)return Infinity}return lo}
function firstBlock(origin,d){let min=100;for(let o of obstacles)min=Math.min(min,rayBox(o,origin,d));return min}
function canSee(b){let dx=player.x-b.x,dz=player.z-b.z,dy=player.y-1.5,D=Math.hypot(dx,dz,dy);if(D<.001)return true;let v=[dx/D,dy/D,dz/D],origin={x:b.x,y:1.5,z:b.z};if(firstBlock(origin,v)<D-.3)return false;if(smoke){let sx=smoke.x-b.x,sz=smoke.z-b.z,L=clamp((sx*dx+sz*dz)/(dx*dx+dz*dz||1),0,1);if(Math.hypot(sx-L*dx,sz-L*dz)<3.4)return false}return true}
function navPath(b){const N=31,step=2,to=(v)=>clamp(Math.round((v+30)/step),0,N-1),id=(x,z)=>z*N+x,start=id(to(b.x),to(b.z)),goal=id(to(player.x),to(player.z));let prev=new Int16Array(N*N).fill(-1),q=[start];prev[start]=start;for(let j=0;j<q.length;j++){let k=q[j];if(k===goal)break;let x=k%N,z=Math.floor(k/N);for(let [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){let a=x+dx,c=z+dz;if(a<0||a>=N||c<0||c>=N)continue;let n=id(a,c);if(prev[n]!==-1||blocked(a*step-30,c*step-30,.62))continue;prev[n]=k;q.push(n)}}if(prev[goal]===-1){let near=q.reduce((a,c)=>Math.hypot(a%N-to(player.x),Math.floor(a/N)-to(player.z))<Math.hypot(c%N-to(player.x),Math.floor(c/N)-to(player.z))?a:c,start);if(near===start)return null;let p=near;while(prev[p]!==start&&prev[p]!==p)p=prev[p];return{x:p%N*step-30,z:Math.floor(p/N)*step-30}}if(start===goal)return{x:player.x,z:player.z};let p=goal;while(prev[p]!==start&&prev[p]!==p)p=prev[p];return{x:p%N*step-30,z:Math.floor(p/N)*step-30}}
function restartRound(){player={x:0,z:25,y:EYE_HEIGHT,yaw:0,pitch:0,hp:100,vy:0,grounded:true};states=weapons.map(w=>({ammo:w.mag,res:w.res}));weapon=0;time=120;roundKills=0;skill={Q:1,E:1,F:1};smoke=null;pulse=stun=0;recoil=bob=muzzle=damageFlash=hitFlash=0;reloadUntil=0;jumpQueuedUntil=-1;lastFire=t-1;let count=[4,5,6][difficulty];bots=spawns.slice(0,count).map(([x,z],i)=>({x,z,hp:100,alive:true,id:i+1,a:Math.PI,fireAt:t+rand(3,8),pathAt:t+rand(0,.35),target:null,hit:0,shot:0,step:rand(0,6),strafe:Math.random()<.5?-1:1}));$("feed").textContent="";mode="playing";$("modal").classList.add("hidden");$("home").classList.add("hidden");$("hud").classList.remove("hidden");notify("回合 "+round+" · 行动开始",2.2);hud()}
function requestLock(){if(!touch&&canvas.requestPointerLock)try{const p=canvas.requestPointerLock();if(p&&p.catch)p.catch(()=>{})}catch(e){}}
function start(){wins=losses=kills=shots=hits=0;round=1;beep(380,.16,"triangle",.045,620);restartRound();requestLock()}
function setPause(){if(mode!=="playing")return;mode="paused";keys={};mouseDown=false;joy={x:0,y:0};jumpQueuedUntil=-1;$("modal-title").textContent="训练暂停";$("modal-desc").textContent="调整状态，随时返回战场。";$("result").classList.add("hidden");$("continue").textContent="继续作战";$("modal").classList.remove("hidden");if(document.pointerLockElement)document.exitPointerLock()}
function finish(victory,reason){if(mode!=="playing")return;mode="ended";if(victory)wins++;else losses++;mouseDown=false;keys={};joy={x:0,y:0};let gameOver=wins===3||losses===3;if(gameOver)window.fireProgress?.recordMatch?.({won:wins===3,kills});$("modal-title").textContent=gameOver?(wins===3?"任务完成":"训练结束"):(victory?"回合胜利":"回合失败");$("modal-desc").textContent=reason;$("result").classList.remove("hidden");$("result").innerHTML=`<div>${wins} : ${losses}</div><small>击杀 ${kills} · 命中率 ${shots?Math.round(hits/shots*100):0}%</small>`;$("continue").textContent=gameOver?"重新挑战":"下一回合";$("modal").classList.remove("hidden");if(document.pointerLockElement)document.exitPointerLock();hud();beep(victory?450:150,.35,"triangle",.06,victory?900:60)}
function resetHome(){mode="home";mouseDown=false;keys={};joy={x:0,y:0};$("modal").classList.add("hidden");$("hud").classList.add("hidden");$("home").classList.remove("hidden");if(document.pointerLockElement)document.exitPointerLock()}
function notify(s,d=1.4){$("notices").textContent=s;noticeUntil=t+d}
function hud(){let w=weapons[weapon],s=states[weapon]||{ammo:w.mag,res:w.res};$("hp").textContent=Math.ceil(player.hp);$("hpbar").style.width=player.hp+"%";$("hpbar").style.background=player.hp<30?"#ff7868":"#a0f2d7";$("ammo").textContent=s.ammo;$("reserve").textContent=s.res;$("gunname").textContent=w.name;$("wins").textContent=wins;$("losses").textContent=losses;$("round").textContent="第 "+round+" 回合";$("clock").textContent=Math.floor(Math.max(time,0)/60)+":"+String(Math.floor(Math.max(time,0)%60)).padStart(2,"0");$("remaining").textContent=bots.filter(b=>b.alive).length;for(let k of ["Q","E","F"]){let el=$("skill"+k);el.classList.toggle("used",!skill[k]);el.querySelector("i").textContent=skill[k]}}
function reload(){if(mode!=="playing"||reloadUntil)return;let w=weapons[weapon],s=states[weapon];if(s.ammo===w.mag||s.res===0)return;reloadUntil=t+w.reload;notify("正在换弹",w.reload);beep(210,.14,"triangle",.035,90)}
function switchGun(){if(mode!=="playing")return;weapon=1-weapon;reloadUntil=0;recoil=.7;lastFire=t;hud();beep(180,.07,"triangle",.02,240)}
function direction(){return [Math.sin(player.yaw)*Math.cos(player.pitch),Math.sin(player.pitch),-Math.cos(player.yaw)*Math.cos(player.pitch)]}
function shoot(){if(mode!=="playing"||reloadUntil||t-lastFire<weapons[weapon].delay)return;let w=weapons[weapon],s=states[weapon];if(!s.ammo){reload();return}s.ammo--;shots++;lastFire=t;let d=direction(),max=firstBlock(player,d),target=null,best=max,head=false;for(let b of bots){if(!b.alive)continue;for(let [y,sx,sy,sz,h] of [[.93,.9,1.56,.84,false],[1.72,.68,.58,.68,true]]){let hit=rayBox({x:b.x,y,z:b.z,sx,sy,sz},player,d);if(hit<best){best=hit;target=b;head=h}}}
muzzle=.07;recoil=Math.min(recoil+.55,1.7);player.pitch=clamp(player.pitch+(weapon?0.013:0.009),-1.38,1.38);player.yaw+=(Math.random()-.5)*.009;beep(weapon?115:83,.09,"sawtooth",.045,32);if(target){hits++;target.hit=.16;target.hp-=w.damage*(head?2:1);hitFlash=.18;beep(480,.075,"sine",.025,300);if(target.hp<=0){target.alive=false;kills++;roundKills++;let div=document.createElement("div");div.className="feed-item";div.textContent="FIRE  ✦  DRONE-"+String(target.id).padStart(2,"0");$("feed").prepend(div);while($("feed").children.length>4)$("feed").lastChild.remove();notify(head?"精准击倒":"敌方击倒",1.15);if(bots.every(b=>!b.alive)){setTimeout(()=>{if(mode==="playing"&&bots.every(b=>!b.alive))finish(true,"全部训练机器人已被清除。")},320)}}}hud()}
function ability(key){if(mode!=="playing"||!skill[key])return;skill[key]=0;if(key==="Q"){let d=direction(),r=Math.min(7,firstBlock(player,d)-.5);smoke={x:player.x+d[0]*Math.max(2,r),z:player.z+d[2]*Math.max(2,r),until:t+12};notify("雾幕部署 · 12 秒",1.6);beep(150,.4,"sine",.06,80)}if(key==="E"){pulse=t+7;stun=t+2.7;notify("脉冲扫描 · 敌人位置已标记",2);screenFlash=.3;beep(270,.35,"sine",.045,900)}if(key==="F"){let a=player.yaw;for(let i=0;i<16;i++)move(player,Math.sin(a)*.33,-Math.cos(a)*.33);notify("快速冲刺",1.1);beep(320,.16,"triangle",.05,120)}hud()}
function consumeJump(){if(mode==="playing"&&jumpQueuedUntil>=t&&player.grounded&&player.vy<=0){player.vy=JUMP_SPEED;player.grounded=false;jumpQueuedUntil=-1;return true}return false}
function jump(){if(mode!=="playing")return;jumpQueuedUntil=t+.16;consumeJump()}
function update(dt){if(mode!=="playing")return;if(bots.length&&bots.every(b=>!b.alive)&&t-lastFire>.25){finish(true,"全部训练机器人已被清除。");return}time-=dt;if(time<=0){finish(false,"时间耗尽，准备下一次突破。");return}let x=(keys.KeyD?1:0)-(keys.KeyA?1:0)+joy.x,z=(keys.KeyW?1:0)-(keys.KeyS?1:0)-joy.y,l=Math.hypot(x,z);if(l>1){x/=l;z/=l}let a=player.yaw,speed=keys.ShiftLeft?2.7:5.2;move(player,(Math.cos(a)*x+Math.sin(a)*z)*speed*dt,(Math.sin(a)*x-Math.cos(a)*z)*speed*dt);bob=l>0.05?bob+dt*11:bob+dt*2;stepVertical(dt);if(keys.Space)jump();else consumeJump();if(mouseDown)shoot();if(reloadUntil&&t>=reloadUntil){let w=weapons[weapon],s=states[weapon],n=Math.min(w.mag-s.ammo,s.res);s.ammo+=n;s.res-=n;reloadUntil=0;beep(300,.1,"triangle",.03,500);hud()}if(smoke&&t>smoke.until)smoke=null;for(let b of bots){if(!b.alive)continue;b.hit=Math.max(0,b.hit-dt);b.shot=Math.max(0,b.shot-dt);let dx=player.x-b.x,dz=player.z-b.z,D=Math.hypot(dx,dz);b.a=Math.atan2(dx,-dz);if(t<stun)continue;let see=canSee(b);let speedB=[2.0,2.6,3.2][difficulty];if(see&&D<23){let dir=D>10?1:D<5?-1:0;let side=Math.sin(t*1.5+b.step)*b.strafe*.65;move(b,(dx/D*dir+dz/D*side)*speedB*dt,(dz/D*dir-dx/D*side)*speedB*dt,.48);if(t>=b.fireAt){b.fireAt=t+rand([2.4,1.6,1.05][difficulty],[3.8,2.7,1.85][difficulty]);b.shot=.16;if(D<19&&Math.random()<[.4,.60,.78][difficulty]){player.hp=Math.max(0,player.hp-[8,12,17][difficulty]);damageFlash=.32;beep(60,.12,"triangle",.04,35);if(player.hp<=0){finish(false,"生命值耗尽。换个进攻路线再试一次。");return}}}}else{if(t>b.pathAt){b.target=navPath(b);b.pathAt=t+rand(.45,.75)}if(b.target){let tx=b.target.x-b.x,tz=b.target.z-b.z,L=Math.hypot(tx,tz);if(L>.12){b.a=Math.atan2(tx,-tz);move(b,tx/L*Math.min(speedB*dt,L),tz/L*Math.min(speedB*dt,L),.48)}else b.pathAt=t}}}
recoil=Math.max(0,recoil-dt*4.5);muzzle=Math.max(0,muzzle-dt);damageFlash=Math.max(0,damageFlash-dt);hitFlash=Math.max(0,hitFlash-dt);screenFlash=Math.max(0,screenFlash-dt);$("hurt").style.opacity=damageFlash/.32;$("flash").style.opacity=screenFlash*1.6;$("hitmarker").style.opacity=hitFlash/.18;$("crosshair").style.transform=`translate(-50%,-50%) scale(${1+recoil*.24})`;if(t>noticeUntil)$("notices").textContent="";hud()}
function robot(b){let a=-b.a,body=b.hit>0?colors.white:colors.bot,accent=b.hit>0?colors.white:colors.red;box(b.x,.023,b.z,.92,.025,.85,col("35464a"));function part(dx,y,dz,sx,sy,sz,c,e=0,sh=cube){let cA=Math.cos(a),sA=Math.sin(a);box(b.x+cA*dx+sA*dz,y,b.z-sA*dx+cA*dz,sx,sy,sz,c,a,e,1,sh)}
let walk=Math.sin(t*7+b.step)*.16;part(-.23,.37,walk,.26,.65,.29,body);part(.23,.37,-walk,.26,.65,.29,body);part(0,1.02,0,.73,.69,.44,body);part(0,1.16,-.257,.54,.34,.08,accent,.3);part(0,1.66,0,.54,.48,.56,colors.black);part(0,1.67,-.30,.42,.11,.07,accent,.7);part(-.48,1.11,-.06,.19,.55,.22,body);part(.48,1.17,-.14,.23,.50,.23,body);part(.4,1.28,-.48,.23,.22,.75,colors.black);if(b.shot>0)part(.4,1.28,-.95,.14,.13,.22,colors.orange,.9);if(t<stun)part(0,2.01,0,.48,.07,.48,colors.mint,.8);if(b.hp<100){part(0,2.0,0,.72,.055,.08,colors.black);part(0,2.005,-.055,.72*b.hp/100,.055,.06,colors.red,.4)}}
let map=$("map"),mc=map.getContext("2d");function drawMap(){if(mode==="home")return;let S=180/64,P=(x,z)=>[(x+32)*S,(z+32)*S];mc.fillStyle="#13252d";mc.fillRect(0,0,180,180);mc.fillStyle="#54727b";for(let o of obstacles){let [x,z]=P(o.x-o.sx/2,o.z-o.sz/2);mc.fillRect(x,z,o.sx*S,o.sz*S)}if(smoke){let [x,z]=P(smoke.x,smoke.z);mc.beginPath();mc.arc(x,z,3.4*S,0,7);mc.fillStyle="#68d5c87a";mc.fill()}for(let b of bots){if(!b.alive||!(t<pulse||dist(b,player)<10&&canSee(b)))continue;let [x,z]=P(b.x,b.z);mc.fillStyle="#ff806d";mc.beginPath();mc.arc(x,z,3.3,0,7);mc.fill()}let [x,z]=P(player.x,player.z);mc.save();mc.translate(x,z);mc.rotate(player.yaw);mc.fillStyle="#a6ffe0";mc.beginPath();mc.moveTo(0,-7);mc.lineTo(4.8,5);mc.lineTo(0,3);mc.lineTo(-4.8,5);mc.closePath();mc.fill();mc.restore()}
function gun(){gl.clear(gl.DEPTH_BUFFER_BIT);gl.uniformMatrix4fv(u.view,false,ID);gl.uniform1f(u.fog,0);let shift=touch?.26:.38,down=reloadUntil?.24:0,y=-.47-down+Math.sin(bob)*.012,z=-.94+recoil*.058;const c=colors.black,light=colors.silver,accent=colors.mint;
function g(dx,dy,dz,sx,sy,sz,co,e=0){box(shift+dx,y+dy,z+dz,sx,sy,sz,co,0,e)}
// Camera-local original sci-fi shape, no copied weapon model.
if(weapon===0){g(0,.04,-.13,.23,.22,.62,c);g(0,.16,-.17,.19,.085,.61,colors.wallDark);g(0,.18,-.53,.14,.12,.30,c);g(0,.16,-.72,.09,.11,.25,c);g(0,.16,-.84,.14,.13,.11,colors.wallDark);g(0,.05,.19,.25,.19,.40,c);g(0,-.16,-.04,.13,.3,.20,colors.wallDark);g(.12,.07,-.13,.025,.095,.37,accent,.45);g(-.12,.07,-.13,.025,.095,.37,accent,.45);g(0,.24,-.18,.12,.065,.13,light);g(0,.28,-.18,.07,.04,.12,accent,.4);g(0,.23,-.67,.07,.08,.05,c);g(-.03,-.205,.21,.12,.22,.18,c)}else{g(0,.09,-.06,.18,.14,.45,c);g(0,.17,-.08,.20,.10,.46,light);g(0,.18,-.35,.10,.09,.13,c);g(0,-.1,.07,.13,.30,.18,c);g(0,.22,-.2,.045,.04,.08,accent,.7);g(.10,.17,-.12,.025,.06,.16,accent,.45)}
g(.07,-.24,.20,.18,.19,.27,colors.panel);g(.11,-.31,.34,.25,.22,.4,colors.wallDark);g(-.17,-.12,-.22,.20,.15,.22,colors.panel);g(-.24,-.23,-.09,.2,.22,.40,colors.wallDark);if(muzzle>0){let dz=weapon?-.49:-.99;g(0,.17,dz,.16,.16,.25,colors.orange,1.1);g(0,.17,dz-.13,.06,.06,.3,colors.white,1.7)}}
function render(){let w=Math.max(1,Math.round(canvas.clientWidth*Math.min(devicePixelRatio,1.65))),h=Math.max(1,Math.round(canvas.clientHeight*Math.min(devicePixelRatio,1.65)));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);let p=mode==="home"?{x:14,z:27,y:3.0,yaw:-.43+Math.sin(t*.17)*.09,pitch:-.025}:player;gl.uniformMatrix4fv(u.proj,false,perspective(1.22,w/h,.07,140));gl.uniformMatrix4fv(u.view,false,view(p.x,p.y+(mode==="playing"?Math.sin(bob)*.024:0),p.z,p.yaw,p.pitch));gl.uniform1f(u.fog,1);setMesh(cube);for(let o of scene)drawObj(o);if(mode==="home"){robot({x:3,z:8,a:2.5,hp:100,hit:0,shot:0,step:0});robot({x:8,z:-5,a:3.0,hp:100,hit:0,shot:0,step:2})}else for(let b of bots)if(b.alive)robot(b);
if(smoke){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.disable(gl.CULL_FACE);for(let i=0;i<8;i++){let a=i*2.399+t*.13;box(smoke.x+Math.cos(a)*1.1,1.7+Math.sin(a*1.5)*.65,smoke.z+Math.sin(a)*1.1,4.6,4.1,4.6,col("7ca8a9"),0,0,.48,sphere)}gl.enable(gl.CULL_FACE);gl.depthMask(true);gl.disable(gl.BLEND)}
if(mode!=="home")gun();drawMap()}
function loop(now){let dt=Math.min(.05,(now-previous)/1000);previous=now;if(mode==="home"||mode==="playing")t+=dt;update(dt);render();requestAnimationFrame(loop)}
for(let b of document.querySelectorAll("[data-diff]")){b.classList.toggle("selected",+b.dataset.diff===difficulty);b.addEventListener("click",()=>{difficulty=+b.dataset.diff;window.fireProgress?.setDifficulty?.(difficulty);document.querySelectorAll("[data-diff]").forEach(e=>e.classList.toggle("selected",e===b))})}
$("start").onclick=start;$("pause").onclick=setPause;$("exit").onclick=resetHome;$("continue").onclick=()=>{if(mode==="paused"){mode="playing";$("modal").classList.add("hidden");requestLock()}else if(mode==="ended"){if(wins===3||losses===3)start();else{round++;restartRound();requestLock()}}};
$("reload").onclick=reload;$("swap").onclick=switchGun;for(let k of ["Q","E","F"])$("skill"+k).onclick=()=>ability(k);// Use the actual press rather than click: secondary fingers may not generate a click on iOS.
const jumpButton=$("jump");
jumpButton.addEventListener("pointerdown",e=>{if(e.pointerType==="mouse"&&e.button!==0)return;e.preventDefault();e.stopPropagation();try{jumpButton.setPointerCapture(e.pointerId)}catch(_){}jump()});
jumpButton.addEventListener("click",e=>{if(e.detail===0)jump()});
window.addEventListener("keydown",e=>{if(mode==="playing"){if(["Space","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(e.code))e.preventDefault();keys[e.code]=true;if(e.repeat)return;if(e.code==="KeyR")reload();if(e.code==="Digit1"&&weapon!==0||e.code==="Digit2"&&weapon!==1)switchGun();if(e.code==="KeyQ")ability("Q");if(e.code==="KeyE")ability("E");if(e.code==="KeyF")ability("F");if(e.code==="Escape")setPause();if(e.code==="Space")jump()}else if(mode==="paused"&&e.code==="Escape")$("continue").click()});
window.addEventListener("keyup",e=>keys[e.code]=false);window.addEventListener("blur",()=>{keys={};mouseDown=false;joy={x:0,y:0};if(mode==="playing")setPause()});
document.addEventListener("pointerlockchange",()=>{if(!document.pointerLockElement&&!touch&&mode==="playing"&&mouseDown){mouseDown=false}});
function look(dx,dy,s=.0025){player.yaw+=dx*s;player.pitch=clamp(player.pitch-dy*s,-1.32,1.32)}
document.addEventListener("mousemove",e=>{if(mode==="playing"&&document.pointerLockElement===canvas)look(e.movementX,e.movementY)});
canvas.addEventListener("pointerdown",e=>{if(mode!=="playing")return;if(e.pointerType==="mouse"){if(document.pointerLockElement!==canvas)requestLock();if(e.button===0){mouseDown=true;shoot()}if(document.pointerLockElement!==canvas){lookPointer={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId)}}else{lookPointer={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId)}});
canvas.addEventListener("pointermove",e=>{if(mode!=="playing"||!lookPointer||lookPointer.id!==e.pointerId||document.pointerLockElement===canvas)return;look(e.clientX-lookPointer.x,e.clientY-lookPointer.y,e.pointerType==="touch"?.005:.003);lookPointer.x=e.clientX;lookPointer.y=e.clientY});
window.addEventListener("pointerup",e=>{if(e.pointerType==="mouse")mouseDown=false;if(lookPointer?.id===e.pointerId)lookPointer=null});window.addEventListener("pointercancel",e=>{if(lookPointer?.id===e.pointerId)lookPointer=null;if(e.pointerType==="mouse")mouseDown=false;if(e.pointerId===fireID){fireID=null;mouseDown=false}if(e.pointerId===joystickID){joystickID=null;joy={x:0,y:0};$("stick").style.transform=""}});
const joystick=$("joystick");function setJoy(e){let r=joystick.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),max=r.width*.33,L=Math.hypot(dx,dy);if(L>max){dx*=max/L;dy*=max/L}joy={x:dx/max,y:dy/max};$("stick").style.transform=`translate(${dx}px,${dy}px)`}
joystick.addEventListener("pointerdown",e=>{e.preventDefault();joystickID=e.pointerId;joystick.setPointerCapture(e.pointerId);setJoy(e)});joystick.addEventListener("pointermove",e=>{if(e.pointerId===joystickID)setJoy(e)});for(let name of ["pointerup","pointercancel","lostpointercapture"])joystick.addEventListener(name,e=>{if(e.pointerId===joystickID){joystickID=null;joy={x:0,y:0};$("stick").style.transform=""}});
$("fire").addEventListener("pointerdown",e=>{e.preventDefault();fireID=e.pointerId;$("fire").setPointerCapture(e.pointerId);mouseDown=true;shoot()});for(let n of ["pointerup","pointercancel","lostpointercapture"])$("fire").addEventListener(n,e=>{if(e.pointerId===fireID){fireID=null;mouseDown=false}});document.addEventListener("contextmenu",e=>e.preventDefault());
requestAnimationFrame(loop);
