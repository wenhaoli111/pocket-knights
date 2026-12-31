import {icon,piece} from './art.js';

// Audio starts from the first tap. Keep the music and the wooden piece sounds independent.
let context, music, loading, gain, allowed=false, settings;
let fanfare,playing;
const musicOn=()=>settings?.music&&!settings.muted&&!document.hidden;
export const musicReady=()=>musicOn()&&context?.state==='running';
function tune(){
 if(!context || !gain)return;
 const now=context.currentTime,volume=musicOn() ? .42 : 0;
 const duck=playing?.restoreAt>now;
 gain.gain.cancelScheduledValues(now);
 gain.gain.setTargetAtTime(duck ? volume*.04 : volume,now,.055);
 if(duck)gain.gain.setTargetAtTime(volume,playing.restoreAt,.47);
}
async function decode(path){
 const response=await fetch(new URL(path,import.meta.url));
 if(!response.ok)throw Error('Soundtrack unavailable');
 return context.decodeAudioData(await response.arrayBuffer());
}
function prepareFanfare(){
 return fanfare??=decode('./fanfare.mp3').catch(()=>{fanfare=null;return null});
}
export function stopFanfare(){
 if(!playing)return;
 const {source,level}=playing;
 playing=null;
 if(source){
  level.gain.setTargetAtTime(0,context.currentTime,.012);
  source.stop(context.currentTime+.06);
 }
 tune();
}
export async function playFanfare(){
 if(!musicOn()||!context)return;
 stopFanfare();
 const cue={};
 playing=cue;
 const buffer=await prepareFanfare();
 // Replaying or closing the dialog while the file loads cancels this cue.
 if(playing!==cue)return;
 if(!buffer||!musicOn()){playing=null;return}
 const source=context.createBufferSource(),level=context.createGain();
 source.buffer=buffer;
 level.gain.value=.22;
 source.connect(level);level.connect(context.destination);
 // The brass resolves at 2.9 s. Bring the garden back under the bell tail.
 Object.assign(cue,{source,level,restoreAt:context.currentTime+2.9});
 source.onended=()=>{
  source.disconnect();level.disconnect();
  if(playing===cue){playing=null;tune()}
 };
 tune();source.start();
}
function startTrack(){
 if(!musicOn()||!context)return;
 prepareFanfare();
 if(settings.preview||music||loading)return;
 loading=decode('./garden.mp3')
  .then(buffer=>{
    gain=context.createGain();gain.gain.value=0;
    music=context.createBufferSource();music.buffer=buffer;music.loop=true;
    music.connect(gain);gain.connect(context.destination);
    tune();music.start();
  })
  .catch(()=>{loading=null});
}
export function enableAudio(prefs){
 settings=prefs;
 if(!musicOn())stopFanfare();
 allowed=true;
 if(!prefs.muted&&(prefs.music||prefs.sound)){
  try{
   context??=new (window.AudioContext||window.webkitAudioContext)();
   if(context.state!=='running'&&!document.hidden)context.resume().catch(()=>{});
   startTrack();
  }catch{}
 }
 tune();
}
function pause(){
 stopFanfare();
 if(context&&context.state==='running')context.suspend().catch(()=>{});
}
function resume(){if(allowed&&!document.hidden)enableAudio(settings)}
document.addEventListener('visibilitychange',()=>document.hidden?pause():resume());
window.addEventListener('pagehide',pause);
window.addEventListener('pageshow',resume);

export function clickSound(capture=false){
 if(!context||!settings.sound||settings.muted||document.hidden)return;
 const duration=capture ? .115 : .076;
 const buf=context.createBuffer(1,Math.round(duration*context.sampleRate),context.sampleRate),samples=buf.getChannelData(0);
 for(let i=0;i<samples.length;i++)samples[i]=(2*Math.random()-1)*Math.exp(-6*i/samples.length);
 const node=context.createBufferSource(),filter=context.createBiquadFilter();
 node.buffer=buf;filter.type='bandpass';filter.frequency.value=capture?760:1180;filter.Q.value=2.7;
 node.connect(filter);filter.connect(context.destination);node.start();
}

// Place effects on a separate overlay, so they never change the actual board or intercept taps.
function overlay(cell,html,classes=''){
 const layer=document.createElement('div'),b=cell.getBoundingClientRect();
 layer.className='moment '+classes;layer.setAttribute('aria-hidden','true');
 Object.assign(layer.style,{left:b.left+'px',top:b.top+'px',width:b.width+'px',height:b.height+'px'});
 layer.innerHTML=html;
 document.getElementById('moments').append(layer);
 setTimeout(()=>layer.remove(),1060);
 return layer;
}
function sparks(cell,delay,big){
 const fx=overlay(cell,'<div class="halo"></div>',big?'golden':'soft');
 const scale=cell.getBoundingClientRect().width;
 const count=big?10:6;
 fx.firstChild.animate([{transform:'scale(.45)',opacity:0},{opacity:1,offset:.17},{transform:'scale(1.36)',opacity:0}],{duration:370,delay,fill:'both'});
 for(let i=0;i<count;i++){
  const angle=(i/count)*Math.PI*2+.26;
  const distance=(big ? .87 : .61)*scale*(i%2 ? .82 : 1);
  const spark=document.createElement('div');spark.className='spark';
  spark.innerHTML=big&&i%2===0?icon('star'):'<i></i>';
  fx.append(spark);
  const pos=(d,r,s)=>'translate('+Math.cos(angle)*d+'px,'+Math.sin(angle)*d+'px) rotate('+r+'deg) scale('+s+')';
  spark.animate([
    {transform:pos(scale*.24,0,.15),opacity:0},
    {transform:pos(distance*.76,26,1.08),opacity:1,offset:.37},
    {transform:pos(distance,56,.72),opacity:.93,offset:.7},
    {transform:pos(distance*1.07,80,.16),opacity:0}
  ],{duration:big?520:390,delay:delay+i%3*18,fill:'both',easing:'ease-out'});
 }
}
export function moveEffect(move,cells,dragged,player,checkSquare){
 if(!move||matchMedia('(prefers-reduced-motion: reduce)').matches||!Element.prototype.animate)return;
 const target=cells[move.to],hit=dragged?0:162;
 function slide(from,to,drag=false){
  const cell=cells[to],fig=cell.querySelector('.piece');
  if(!fig)return;
  const a=cells[from].getBoundingClientRect(),b=cell.getBoundingClientRect();
  const dx=a.left-b.left,dy=a.top-b.top;
  const frames=drag?[{transform:'scale(1.09)'},{transform:'scale(.96)',offset:.62},{transform:'none'}]:
     [{transform:'translate('+dx+'px,'+dy+'px)'},
      {transform:'translate('+(dx*.39)+'px,'+(dy*.39-b.height*.09)+'px) scale(1.07)',offset:.48},
      {transform:'scale(1.02,.94)',offset:.79},{transform:'none'}];
  cell.classList.add('fly');
  fig.animate(frames,{duration:drag?135:206,easing:'ease-out'}).onfinish=()=>cell.classList.remove('fly');
 }
 slide(move.from,move.to,dragged);
 if(move.isKingsideCastle()||move.isQueensideCastle()){
   const rank=move.to[1],right=move.isKingsideCastle();
   slide((right?'h':'a')+rank,(right?'f':'d')+rank);
 }
 if(move.captured){
  const from=move.isEnPassant()?move.to[0]+move.from[1]:move.to;
  const taken=overlay(cells[from],piece(move.color==='w'?'b':'w',move.captured),'taken');
  taken.animate([
   {transform:'scale(1)',opacity:1},
   {transform:'scale(1)',opacity:1,offset:hit?0.28:0.01},
   {transform:'translate(8%,-24%) rotate(13deg) scale(.75)',opacity:.75,offset:.62},
   {transform:'translate(17%,-55%) rotate(28deg) scale(.05)',opacity:0}
  ],{duration:hit+195,fill:'forwards',easing:'ease-out'});
  sparks(cells[from],hit*.65,player);
 }
 if(move.promotion){
  if(!move.captured)sparks(target,hit,true);
  const crown=overlay(target,icon('crown'),'promoted');
  crown.animate([{opacity:0,transform:'scale(.4)'},{opacity:1,transform:'translateY(-48%) scale(1.15)',offset:.4},{opacity:0,transform:'translateY(-72%)'}],{duration:750,delay:hit,fill:'both'});
 }
 if(checkSquare){
  const pulse=overlay(cells[checkSquare],'<div class="pulse"></div>');
  pulse.animate([{opacity:0,transform:'scale(.75)'},{opacity:1,offset:.35},{opacity:0,transform:'scale(1.13)'}],{duration:400,iterations:2,delay:hit,fill:'both'});
 }
}

