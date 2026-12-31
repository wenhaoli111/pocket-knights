import {HEIGHT,FINISH,stars,powers,session,tick} from './engine.js';
import {field,star} from './paint.js';

const $=id=>document.getElementById(id);
const stage=$('stage'),scene=$('scene'),ctx=scene.getContext('2d');
const sparkCanvas=$('sparks'),sparks=sparkCanvas.getContext('2d');
const forest=new Image();
forest.src=new URL('./forest.webp',import.meta.url);
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const storeKey='pips-star-trail-v1';
let saved={best:0,mute:false};
try{Object.assign(saved,JSON.parse(localStorage.getItem(storeKey)))}catch{}
const save=()=>{try{localStorage.setItem(storeKey,JSON.stringify(saved))}catch{}};
const colors=['#ffd678','#b5f4c3','#ffb4d4','#8cf4fb','#d1bbff'];
let game=session(),mode='welcome',cam=0,gameWidth=960,pixelScale=1;
let last=0,accumulator=0,jumpPressed=false,castPressed=false,noticeTimer,particles=[],endTime=0;
const inputs={left:new Set(),right:new Set(),jump:new Set(),cast:new Set()};
const cards={welcome:$('welcome'),paused:$('break'),won:$('finish')};
const step=1/120;

let sound,master,tune,victory,ambience;
function prefetch(path){
 return fetch(new URL(path,import.meta.url)).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null);
}
// Fetch both clips ahead of play, but unlock the audio device from a tap.
const loops=prefetch('./woodland.mp3'),fanfare=prefetch('../fanfare.mp3');
function unlock(){
 try{
  if(!sound){
   const AudioDevice=window.AudioContext||window.webkitAudioContext;
   sound=new AudioDevice();
   master=sound.createGain();master.gain.value=saved.mute?0:.68;master.connect(sound.destination);
   const decode=async raw=>{const data=await raw;if(data)return sound.decodeAudioData(data)};
   tune=decode(loops).catch(()=>null);
   victory=decode(fanfare).catch(()=>null);
  }
  sound.resume().catch(()=>{});
 }catch{}
}
function stopAudio(){
 if(ambience){try{ambience.stop()}catch{};ambience=null}
}
let songId=0;
async function soundtrack(kind){
 stopAudio();
 const id=++songId;
 if(!sound||saved.mute||!['playing','won'].includes(kind))return;
 const buffer=await (kind==='playing'?tune:victory);
 if(id!==songId||mode!==kind||saved.mute||!buffer)return;
 ambience=sound.createBufferSource();
 ambience.loop=kind==='playing';
 ambience.buffer=buffer;
 ambience.connect(master);
 ambience.start();
}
function muteLabel(){
 $('music').setAttribute('aria-pressed',String(saved.mute));
 $('music').setAttribute('aria-label',saved.mute?'Turn music on':'Mute music');
 $('music').title=saved.mute?'Turn music on':'Mute music';
 $('music').textContent=saved.mute?'♫̸':'♫';
}
$('music').onclick=()=>{
 saved.mute=!saved.mute;save();muteLabel();
 if(!saved.mute)unlock();
 if(master)master.gain.setTargetAtTime(saved.mute?0:.68,sound.currentTime,.02);
 soundtrack(mode);
};
muteLabel();
function best(){
 $('best').textContent=saved.best>0?'★ Best '+saved.best+' / '+stars.length:'';
}
best();
$('total').textContent='/ '+stars.length;
function score(){
 const secret=game.collected.has(stars.length);
 return {secret,count:game.collected.size-Number(secret)};
}
function updateHUD(){
 const {secret,count}=score();
 $('stars').textContent=count;
 $('bonusDot').hidden=!secret;
 const progress=Math.min(100,Math.floor(game.x*100/FINISH));
 $('distance').style.width=progress+'%';$('distance').parentElement.setAttribute('aria-valuenow',progress);
}
function updateTool(){
 const equipped=game.equipped;
 const symbol=equipped==='moon'?'☾':'✦';
 $('gear').hidden=!equipped;
 $('toolIcon').textContent=$('castIcon').textContent=symbol;
 $('toolName').textContent=powers[equipped]||'';
 $('cast').dataset.equipped=equipped||'';
 $('cast').title=equipped?powers[equipped]:'Pick up magic on the trail';
 $('cast').setAttribute('aria-label',equipped?'Use '+powers[equipped]:'Magic. Pick up a wand first.');
}
function message(copy,delay=1700){
 const notice=$('notice');
 clearTimeout(noticeTimer);notice.textContent=copy;notice.hidden=false;
 noticeTimer=setTimeout(()=>{notice.hidden=true},delay);
}
function resetInput(){
 for(const name of Object.keys(inputs)){inputs[name].clear();$(name).dataset.held='false'}
 jumpPressed=false;
 castPressed=false;
}
function show(newMode){
 resetInput();
 mode=newMode;
 for(const [name,element] of Object.entries(cards))element.hidden=name!==mode;
 $('hud').hidden=mode==='welcome';
 $('pause').disabled=mode==='welcome'||mode==='won';
 $('pause').textContent=mode==='paused'?'▶':'Ⅱ';
 $('pause').title=mode==='paused'?'Resume':'Pause';
 $('pause').setAttribute('aria-label',$('pause').title);
 clearTimeout(noticeTimer);$('notice').hidden=true;
 soundtrack(mode);
}
function start(){
 unlock();
 game=session();cam=0;particles=[];endTime=0;accumulator=0;
 show('playing');updateHUD();updateTool();scene.focus({preventScroll:true});
 message('Hold Jump to go higher.',2350);
}
function resume(){unlock();show('playing')}
function pause(){if(mode==='playing')show('paused')}
$('start').onclick=$('again').onclick=$('restart').onclick=start;
$('resume').onclick=resume;
$('pause').onclick=()=>mode==='playing'?pause():resume();
document.addEventListener('visibilitychange',()=>{if(document.hidden){resetInput();pause();if(mode==='won')soundtrack('silent')}});
window.addEventListener('blur',()=>{resetInput();pause()});
function press(name,id){
 if(mode!=='playing')return;
 if(name==='cast'&&!inputs.cast.size){
  if(!game.equipped)message('Find the sparkling Star Wand first.');
  castPressed=true;
 }
 if(name==='jump'&&!inputs.jump.size)jumpPressed=true;
 inputs[name].add(id);$(name).dataset.held='true';
}
function release(name,id){
 inputs[name].delete(id);$(name).dataset.held=String(!!inputs[name].size);
}
for(const name of Object.keys(inputs)){
 const element=$(name);
 element.addEventListener('pointerdown',event=>{
  if(event.button!==0||mode!=='playing')return;
  event.preventDefault();
  element.setPointerCapture(event.pointerId);
  press(name,event.pointerId);
 });
 const lift=e=>release(name,e.pointerId);
 for(const type of ['pointerup','pointercancel','lostpointercapture'])element.addEventListener(type,lift);
}
const keys={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'jump',KeyW:'jump',Space:'jump',KeyX:'cast'};
window.addEventListener('keydown',event=>{
 if(event.code==='Escape'||event.code==='KeyP'){
  if(event.code==='Escape'&&isExpanded()){
   if(!nativeFull()){event.preventDefault();setExpanded(false)}
   return;
  }
  if(mode==='playing'){event.preventDefault();pause()}
  else if(mode==='paused'){event.preventDefault();resume()}
  return;
 }
 if(!keys[event.code]||mode!=='playing'||event.altKey||event.ctrlKey||event.metaKey)return;
 event.preventDefault();
 if(!event.repeat)press(keys[event.code],event.code);
});
window.addEventListener('keyup',event=>{if(keys[event.code])release(keys[event.code],event.code)});
document.addEventListener('contextmenu',event=>{if(event.target.closest('.controls,.stage'))event.preventDefault()});
function celebrate(){
 const {secret,count}=score();
 $('result').textContent='★ '+count+' of '+stars.length+' stars collected';
 $('secret').textContent=secret?'✦ You found the secret treetop star!':'Look high in the trees for the secret pink star.';
 if(count>saved.best){saved.best=count;save();best()}
 endTime=performance.now();show('won');$('again').focus({preventScroll:true});
}
function event(type,x,y,kind){
 if(type==='finish'){celebrate();return}
 if(type==='checkpoint')message('Checkpoint!');
 if(type==='retry')message('Back at your lantern. Try again!');
 if(type==='crown')message('Secret star found!',2200);
 if(type==='stomp'&&game.cleared.size===1)message('Nice bounce!');
 if(type==='power'){updateTool();message(powers[kind]+' equipped!',2450)}
 if(!reduce.matches&&['star','retry','checkpoint','crown','land','stomp','zap','power'].includes(type)){
  const n=type==='land'?5:13;
  for(let i=0;i<n;i++){
   const angle=Math.random()*Math.PI*2,speed=32+Math.random()*107;
   particles.push({x,y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed-51,
    life:.37+Math.random()*.44,size:2+Math.random()*5,color:colors[(type==='crown'||type==='zap'?2:i)%colors.length]});
  }
 }
}
function resize(){
 const bounds=stage.getBoundingClientRect(),width=stage.clientWidth,height=stage.clientHeight;
 if(!bounds.width||!height)return;
 const ratio=Math.min(devicePixelRatio||1,1.6);
 for(const canvas of [scene,sparkCanvas]){canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio)}
 pixelScale=scene.height/HEIGHT;gameWidth=scene.width/pixelScale;
}
new ResizeObserver(resize).observe(stage);
resize();
const bursts=[[.14,.35,0],[.83,.28,.25],[.72,.7,.53],[.27,.74,.86],[.11,.21,1.25],[.91,.49,1.7],[.64,.18,2.1],[.34,.17,2.43],[.2,.61,2.68],[.87,.69,2.98]];
const confetti=Array.from({length:126},(_,i)=>({u:Math.random(),v:Math.random(),r:Math.random()*6,c:colors[i%colors.length],d:Math.random()*2}));
function fireworks(t){
 const w=sparkCanvas.width,h=sparkCanvas.height;
 sparks.clearRect(0,0,w,h);
 if(t>6.7||reduce.matches)return;
 for(const [i,[u,v,delay]] of bursts.entries()){
  const age=t-delay;if(age<0||age>1.65)continue;
  const x=u*w,y=v*h;
  if(age<.27){
   const tail=h*(1-age/.27)**2*.61;
   sparks.fillStyle=colors[i%colors.length];sparks.fillRect(x-1.5,y+tail,3,40);continue;
  }
  const p=age-.27,r=Math.min(w,h)*.22*(1-Math.exp(-3*p)),drop=p*p*h*.042;
  sparks.globalAlpha=Math.min(1,(1.38-p)*1.35);
  for(let j=0;j<43;j++){
   const a=j*Math.PI*2/43,rr=r*(j%3===0 ? .63 : 1);
   const cx=x+Math.cos(a)*rr,cy=y+Math.sin(a)*rr+drop;
   sparks.strokeStyle=colors[(i+j%3)%colors.length];sparks.lineWidth=2.3;
   sparks.beginPath();sparks.moveTo(cx,cy);sparks.lineTo(cx-Math.cos(a)*9,cy-Math.sin(a)*9);sparks.stroke();
  }
 }
 for(const c of confetti){
  const f=(t-c.d)/(3+c.v*2.8);
  if(f<0||f>1)continue;
  sparks.globalAlpha=1-f*.6;
  star(sparks,c.u*w+Math.sin(t*4+c.r)*27,(f*1.12-.05)*h,3+c.r, c.c,null);
 }
 sparks.globalAlpha=1;
}
function frame(now){
 const dt=Math.min(.04,(now-last)/1000||0);
 last=now;
 if(mode==='playing'){
  accumulator+=dt;
  while(accumulator>=step&&mode==='playing'){
   tick(game,step,{left:!!inputs.left.size,right:!!inputs.right.size,jump:jumpPressed,
    held:!!inputs.jump.size,cast:castPressed||!!inputs.cast.size},event);
   jumpPressed=false;castPressed=false;accumulator-=step;
  }
  const target=Math.max(0,Math.min(FINISH+155-gameWidth,game.x-gameWidth*(game.facing>0 ? .35 : .57)));
  cam=game.flash>.32?target:cam+(target-cam)*Math.min(1,dt*8.8);
  for(const p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=240*dt;p.life-=dt}
  particles=particles.filter(p=>p.life>0);
  updateHUD();
 }
 ctx.setTransform(pixelScale,0,0,pixelScale,0,0);
 field(ctx,gameWidth,cam,game,forest,particles,reduce.matches);
 if(mode==='won'&&endTime)fireworks((now-endTime)/1000);
 requestAnimationFrame(frame);
}
scene.tabIndex=-1;
const shell=document.querySelector('.shell');
const nativeFull=()=>document.fullscreenElement||document.webkitFullscreenElement;
const isExpanded=()=>shell.classList.contains('expanded');
function setExpanded(active){
 shell.classList.toggle('expanded',active);
 document.body.classList.toggle('expandedBody',active);
 const label=active?'Exit full screen':'Full screen';
 $('full').setAttribute('aria-pressed',String(active));
 $('full').setAttribute('aria-label',label);
 $('full').title=label;
}
let requesting=false;
$('full').onclick=async()=>{
 if(requesting)return;
 requesting=true;
 const enter=!isExpanded()&&!nativeFull();
 try{
  if(!enter){
   const exit=document.exitFullscreen||document.webkitExitFullscreen;
   if(nativeFull()&&exit)await exit.call(document);
   setExpanded(false);
  }else{
   // Expand to the viewport when the browser lacks element fullscreen.
   const request=shell.requestFullscreen||shell.webkitRequestFullscreen;
   setExpanded(true);
   if(request)await request.call(shell);
  }
 }catch{setExpanded(enter||!!nativeFull())}
 finally{requesting=false}
};
for(const name of ['fullscreenchange','webkitfullscreenchange']){
 document.addEventListener(name,()=>setExpanded(!!nativeFull()));
}
requestAnimationFrame(frame);
if('serviceWorker' in navigator&&location.protocol!=='file:'){
 navigator.serviceWorker.register('./sw.js',{scope:'./'}).catch(()=>{});
}
