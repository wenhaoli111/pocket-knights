// Minimal stand-ins for tablet audio and animation objects. No third-party packages required.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {Chess,SQUARES} from './docs/vendor/chess.js';
const listeners={},events=[],moving=[],requests=[];
let starts=0,volume=0,track,ctx,reduce=false;
class TestAudio{
 constructor(){this.state='running';ctx=this;this.currentTime=0}
 createGain(){
  const gain={
   targets:[],
   cancelScheduledValues(time){this.targets=this.targets.filter(t=>t[1]<time)},
   setTargetAtTime(v,t,s){this.targets.push([v,t,s]);if(t<=ctx.currentTime)volume=v}
  };
  return {gain,connect(){},disconnect(){}};
 }
 createBufferSource(){return track={
  connect(output){this.output=output},disconnect(){},start(){starts++},stop(time){this.stopAt=time}
 }}
 decodeAudioData(data){assert(data.byteLength>1000);return data}
 async resume(){this.state='running'}
 async suspend(){this.state='suspended'}
}
class TestNode{
 constructor(square){
  this.square=square;this.style={};
  this.classList={add:()=>moving.push(square),remove(){}};
  this.firstChild=this;
 }
 getBoundingClientRect(){return {left:this.square.charCodeAt(0),top:+this.square[1],width:48,height:48}}
 setAttribute(){}
 append(el){if(el.className)events.push([el.className,el.style.left,el.style.top])}
 animate(){return {}}
 remove(){}
 querySelector(){return this}
}
globalThis.fetch=async url=>{
 requests.push(url.pathname.split('/').pop());
 return {ok:true,arrayBuffer:async()=>fs.readFileSync(url)};
};
globalThis.Element=TestNode;
globalThis.matchMedia=()=>({matches:reduce});
globalThis.document={hidden:false,addEventListener:(k,f)=>listeners[k]=f,createElement(){return new TestNode('a1')},getElementById(){return new TestNode('a1')}};
globalThis.window={addEventListener:(k,f)=>listeners[k]=f,AudioContext:TestAudio};
const {moveEffect,enableAudio,playFanfare,stopFanfare,musicReady}=await import('./docs/effects.js');
assert.equal(starts,0);
const p={sound:true,music:true,muted:false};
enableAudio(p);enableAudio(p);
await new Promise(r=>setImmediate(r));
assert(track.loop);assert.equal(starts,1);assert(volume>0);
p.muted=true;enableAudio(p);assert.equal(volume,0);
p.muted=false;p.music=false;enableAudio(p);assert.equal(volume,0);
p.music=true;p.sound=false;enableAudio(p);assert(volume>0);
document.hidden=true;listeners.visibilitychange();assert.equal(ctx.state,'suspended');
document.hidden=false;listeners.visibilitychange();assert.equal(ctx.state,'running');assert.equal(starts,1);
console.log('Music starts once, loops, pauses and honors independent switches.');

const garden=track;
assert(musicReady());
const pending=playFanfare();stopFanfare();await pending;
assert.equal(starts,1);
await playFanfare();
const first=track;
assert(!first.loop);assert.equal(first.output.gain.value,.22);
assert.equal(starts,2);assert(!garden.stopAt);assert(volume<.03);
assert.deepEqual(garden.output.gain.targets.at(-1),[.42,2.9,.47]);
await playFanfare();
assert.equal(first.stopAt,.06);assert.equal(starts,3);
first.onended();assert(volume<.03);
track.onended();assert.equal(volume,.42);
await playFanfare();
p.muted=true;enableAudio(p);assert(track.stopAt);assert.equal(volume,0);
await playFanfare();assert.equal(starts,4);
p.muted=false;p.music=false;p.sound=true;enableAudio(p);
await playFanfare();assert.equal(starts,4);
assert.deepEqual(requests.sort(),['fanfare.mp3','garden.mp3']);
const preview=await import('./docs/effects.js?preview');
preview.enableAudio({music:true,sound:false,muted:false,preview:true});
await preview.playFanfare();
assert.equal(starts,5);assert(!track.loop);
assert.deepEqual(requests.slice(2),['fanfare.mp3']);
preview.stopFanfare();assert(track.stopAt);
console.log('Victory music, crossfade, replay, cancellation, mute and standalone preview passed.');

const cells=Object.fromEntries(SQUARES.map(s=>[s,new TestNode(s)]));
const game=new Chess();
for(let m of ['e4','a6','e5','d5'])game.move(m);
let m=game.move('exd6');
moveEffect(m,cells,true,true,null);
assert.deepEqual(events[0],['moment taken','100px','5px']);
assert.equal(events.filter(v=>v[0]==='spark').length,10);
events.length=0;
game.load('7k/P7/8/8/8/8/8/K7 w - - 0 1');
m=game.move('a8=Q+');
moveEffect(m,cells,false,true,'h8');
assert(events.some(v=>v[0].includes('promoted')));
assert(events.some(v=>v[0]==='moment '&&v[1]==='104px'));
game.load('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
moving.length=0;
moveEffect(game.move('O-O'),cells,false,true,null);
assert.deepEqual(moving,['g1','f1']);
events.length=0;moving.length=0;reduce=true;
moveEffect(m,cells,false,true,'h8');
assert.equal(events.length+moving.length,0);
console.log('Passed capture position, sparkles, promotion, check, castling and reduced motion.');

const {fireworks}=await import('./docs/victory.js');
let nextFrame,streaks=0,confetti=0;
globalThis.requestAnimationFrame=fn=>{nextFrame=fn;return 1};
globalThis.cancelAnimationFrame=()=>{nextFrame=null};
const paint={
 setTransform(){},clearRect(){},save(){},restore(){},translate(){},rotate(){},
 createLinearGradient(){return {addColorStop(){}}},
 createRadialGradient(){return {addColorStop(){}}},
 beginPath(){},moveTo(){},lineTo(){},stroke(){streaks++},
 fillRect(x,y,w){if(w>=5&&w<=11)confetti++}
};
const screen={clientWidth:1024,clientHeight:768,isConnected:true,getContext:()=>paint};
fireworks(screen);
nextFrame(0);nextFrame(510);nextFrame(2450);
assert(streaks>=50&&confetti>0);
screen.clientWidth=768;screen.clientHeight=1024;nextFrame(3100);
assert.equal(screen.width,768);assert.equal(screen.height,1024);
nextFrame(6750);assert.equal(nextFrame,null);
const cancel=fireworks(screen);
nextFrame(7000);cancel();assert.equal(nextFrame,null);
console.log('Victory fireworks, confetti, rotation, replay and cleanup passed.');
