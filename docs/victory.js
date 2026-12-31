import {icon} from './art.js';
import {enableAudio,musicReady,playFanfare,stopFanfare} from './effects.js';

// Use elapsed time instead of frame counts so the finale lasts the same amount
// of time at different refresh rates. Only one show can run at a time.
export function fireworks(canvas){
 const ctx=canvas.getContext('2d');
 if(!ctx)return ()=>{};
 const colors=['#ffde56','#ff79c5','#61ebff','#b39aff','#74ffd3','#ff925e'];
 const bursts=[[.15,.27,0,0],[.84,.32,.22,2],[.69,.14,.62,1],[.28,.13,.9,4],
   [.09,.63,1.22,3],[.92,.58,1.64,0],[.23,.42,1.97,2],[.79,.42,2.14,1],
   [.12,.2,2.58,1],[.88,.19,2.67,4],[.36,.10,2.93,0],[.64,.1,3.15,2]];
 const shells=bursts.map(([x,y,delay,c])=>({
  x,y,delay,c,stars:Array.from({length:50},(_,i)=>{
   const a=(i+Math.random()*.46)*Math.PI*2/50;
   const speed=(i%3===0?.55:1)*(.75+Math.random()*.34);
   return {vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,life:.82+Math.random()*.7};
  })
 }));
 const paper=Array.from({length:115},(_,i)=>({
  x:Math.random(),phase:Math.random()*6.28,delay:Math.random()*2.3,
  speed:2.6+Math.random()*1.6,c:colors[i%colors.length],size:5+Math.random()*6
 }));
 let width=0,height=0,frame,start,stopped=false;
 function clean(){
  stopped=true;
  cancelAnimationFrame(frame);
  ctx.clearRect(0,0,width,height);
 }
 function draw(now){
  if(stopped)return;
  start??=now;
  const t=(now-start)/1000;
  if(t>6.6||!canvas.isConnected)return clean();
  if(width!==canvas.clientWidth||height!==canvas.clientHeight){
   width=canvas.clientWidth;height=canvas.clientHeight;
   const ratio=Math.min(window.devicePixelRatio||1,1.5);
   canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);
   ctx.setTransform(ratio,0,0,ratio,0,0);
  }
  const radius=Math.min(width*.25,height*.24,230);
  ctx.clearRect(0,0,width,height);
  ctx.globalCompositeOperation='lighter';
  ctx.lineCap='round';
  for(const shell of shells){
   const u=t-shell.delay, x=width*shell.x,y=height*shell.y;
   if(u<0||u>1.95)continue;
   const color=colors[shell.c];
   if(u<.38){
    const p=1-u/.38,tail=height*.62;
    const trail=ctx.createLinearGradient(x,y+tail*p*p,x,y+tail*p*p+90);
    trail.addColorStop(0,'#fffbea');trail.addColorStop(.23,color);trail.addColorStop(1,color+'00');
    ctx.globalAlpha=.93;ctx.fillStyle=trail;ctx.fillRect(x-1.5,y+tail*p*p,3,90);
    continue;
   }
   const age=u-.38;
   // Exponential drag slows each spark as gravity bends its trail down.
   const reach=radius*(1-Math.exp(-2.65*age)),drop=radius*.29*age*age;
   const prev=Math.max(0,age-.065),back=radius*(1-Math.exp(-2.65*prev));
   if(age<.38){
    const halo=ctx.createRadialGradient(x,y,0,x,y,radius*.58);
    halo.addColorStop(0,'#fffbe0');halo.addColorStop(.22,color+'88');halo.addColorStop(1,color+'00');
    ctx.fillStyle=halo;ctx.globalAlpha=.78*(1-age/.38);
    ctx.fillRect(x-radius,y-radius,radius*2,radius*2);
   }
   for(const star of shell.stars){
    if(age>=star.life)continue;
    const px=x+reach*star.vx,py=y+reach*star.vy+drop;
    ctx.globalAlpha=Math.min(1,(star.life-age)*1.8);
    ctx.strokeStyle=color;ctx.lineWidth=2.5;
    ctx.beginPath();ctx.moveTo(x+back*star.vx,y+back*star.vy+radius*.29*prev*prev);
    ctx.lineTo(px,py);ctx.stroke();
    ctx.fillStyle='#fff9ce';ctx.fillRect(px-1.4,py-1.4,2.8,2.8);
   }
  }
  ctx.globalCompositeOperation='source-over';
  for(const flake of paper){
   const f=(t-flake.delay)/flake.speed;
   if(f<0||f>1)continue;
   const angle=flake.phase+t*4;
   ctx.globalAlpha=Math.min(.95,(1-f)*5);
   ctx.save();
   ctx.translate(width*flake.x+Math.sin(angle)*24,height*1.1*f-12);
   ctx.rotate(angle);
   ctx.fillStyle=flake.c;
   ctx.fillRect(-flake.size/2,-2,flake.size,5*Math.cos(angle*1.45));
   ctx.restore();
  }
  frame=requestAnimationFrame(draw);
 }
 frame=requestAnimationFrame(draw);
 return clean;
}

export function showVictory(title,actions){
 const win=document.createElement('dialog');
 win.id='victory';win.setAttribute('aria-labelledby','victoryTitle');win.setAttribute('aria-describedby','ribbon');
 win.innerHTML='<canvas aria-hidden="true"></canvas>'+
  '<button class="closeWin" aria-label="Close">'+icon('close')+'</button>'+
  '<div class="podium"><div class="champion" aria-hidden="true">'+icon('star')+icon('star')+
   '<img src="pip.webp" draggable="false" alt="">'+icon('star')+icon('star')+'</div>'+
  '<div id="ribbon"><span>Checkmate</span></div><h2 id="victoryTitle"></h2>'+
  '<div class="winActions"><button class="btn gold" id="playAgain" autofocus>'+icon('game')+(actions.review?'Play again':'Play chess')+'</button>'+
    (actions.coach?'<button class="btn plain" id="winCoach">'+icon('hint')+'Try again with Pip</button>':
     actions.review?'<button class="btn plain" id="winReview">'+icon('hint')+'Show why</button>':'')+'</div>'+
  '<div class="encore"><button id="moreFireworks">'+icon('star')+'More fireworks</button>'+
    (actions.coach&&actions.review?'<button id="winReview">'+icon('flag')+'Show why</button>':'')+
    (actions.undo?'<button id="winUndo">'+icon('undo')+'Undo</button>':'')+'</div></div>';
 win.querySelector('h2').textContent=title;
 document.body.append(win);
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 let stop,after=actions.close;
 const replay=win.querySelector('#moreFireworks');
 let needsTap=actions.music&&!musicReady();
 function animate(){
  stop?.();
  replay.hidden=reduce.matches&&!actions.music;
  replay.innerHTML=needsTap?icon('sound')+'Play with music':
   reduce.matches?icon('sound')+'Replay music':icon('star')+'More fireworks';
  if(!reduce.matches)stop=fireworks(win.querySelector('canvas'));
 }
 function button(selector,callback){
  const el=win.querySelector(selector);
  if(el)el.onclick=()=>{after=callback;win.close()};
 }
 button('.closeWin',actions.close);
 button('#playAgain',actions.play);
 button('#winCoach',actions.coach);
 button('#winReview',actions.review);
 button('#winUndo',actions.undo);
 replay.onclick=()=>{
  // A preview or a restored win needs a real tap to unlock audio on iPad.
  if(actions.preview)enableAudio({music:true,sound:false,muted:false,preview:true});
  needsTap=false;
  if(actions.music)playFanfare();
  animate();
 };
 win.addEventListener('close',()=>{
  stop?.();stopFanfare();reduce.removeEventListener?.('change',animate);
  win.remove();after?.();
 },{once:true});
 win.showModal();
 reduce.addEventListener?.('change',animate);
 animate();
 if(actions.music&&!needsTap)playFanfare();
}
