export const GROUND=438, HEIGHT=520, FINISH=7380;
export const terrain=[
 [0,1580],[1684,3040],[3160,4660],[4784,5980],[6104,7580]
];
export const platforms=[
 [330,363,180],[535,291,165],[750,222,245],[1020,317,155],
 [1840,370,158],[2016,304,184],[2305,347,160],[2540,277,206],[2775,354,175],
 [3320,368,161],[3522,291,185],[3750,239,224],[4028,315,181],[4260,368,182],
 [4935,358,147],[5120,285,166],[5314,222,230],[5585,310,155],[5800,365,132],
 [6250,368,180],[6470,299,206],[6735,236,195],[6960,311,153]
];
export const checkpoints=[72,1730,3215,4847,6175];
export const acorns=[
 [1110,1488,68,0],[2220,2470,76,1.1],[2640,2925,86,2.3],[3890,4190,76,.3],
 [5470,5820,90,1.9],[6500,6900,91,2.7]
];
export const powerUps=[
 {x:827,y:GROUND-38,kind:'star'},
 {x:3455,y:GROUND-39,kind:'moon'},
 {x:5230,y:249,kind:'star'}
];
export const powers={star:'Star Wand',moon:'Moon Boomerang'};
export const stars=[
 [198,392],[420,323],[610,251],[807,181],[876,173],[945,181],[1140,273],[1390,373],
 [1630,349],[1915,323],[2085,264],[2300,374],[2613,233],[2856,310],[3100,348],
 [3390,323],[3608,250],[3820,191],[3900,191],[4106,276],[4352,325],[4718,341],
 [5000,315],[5202,242],[5401,170],[5500,170],[5658,263],[6028,347],
 [6295,327],[6560,259],[6802,191],[7042,267],[7215,374]
];
export const crown=[875,113];
export const ornaments=[...stars,crown];
const h=39, half=16, SPEED=279, GRAVITY=1450, JUMP=570;
const floors=[...terrain.map(([a,b])=>[a,GROUND,b-a]),...platforms];
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));

export function acornPosition(index,t){
 const [left,right,speed,phase]=acorns[index],length=right-left;
 const d=(t*speed+phase*speed)%(length*2);
 return {x:left+(d<=length?d:length*2-d), y:GROUND-19,direction:d<=length?1:-1};
}
export function session(){
 return {x:checkpoints[0], y:GROUND, vx:0, vy:0, facing:1, onFloor:true, coyote:0,
  queued:0, checkpoint:0, hits:0, invincible:0, time:0, stride:0,
  collected:new Set(), cleared:new Set(), equipped:null, taken:new Set(), shots:[],
  cooldown:0, bouncing:false, won:false, flash:0};
}
function popAcorn(s,index,emit,type){
 s.cleared.add(index);
 const {x,y}=acornPosition(index,s.time);
 emit(type,x,y);
}
function spell(s,input,dt,emit){
 s.cooldown=Math.max(0,s.cooldown-dt);
 if(input.cast&&s.equipped&&s.cooldown===0){
  const kind=s.equipped;
  s.cooldown=kind==='moon' ? .68 : .28;
  s.shots.push({kind,age:0,life:kind==='moon' ? .67 : .62,dir:s.facing,x:s.x+s.facing*23,y:s.y-22});
 }
 for(const shot of s.shots){
  if(shot.life<=0)continue;
  shot.age+=dt;shot.life-=dt;
  if(shot.kind==='moon'){
   shot.x+=shot.dir*dt*(shot.age<.32?790:-790);
   shot.y+=dt*56*(shot.age<.32?1:-1);
  }else{
   shot.x+=shot.dir*dt*730;
   shot.y+=dt*38;
  }
  for(let i=0;i<acorns.length;i++){
   if(s.cleared.has(i))continue;
   const {x,y}=acornPosition(i,s.time);
   if(Math.abs(x-shot.x)>23||Math.abs(y-shot.y)>22)continue;
   popAcorn(s,i,emit,'zap');
   if(shot.kind==='star'){shot.life=0;break}
  }
 }
 s.shots=s.shots.filter(shot=>shot.life>0);
}
function powersOnPath(s,emit){
 for(const [index,item] of powerUps.entries()){
  if(s.taken.has(index))continue;
  if(Math.abs(s.x-item.x)>28||Math.abs(s.y-21-item.y)>28)continue;
  s.equipped=item.kind;s.taken.add(index);
  // A new tool can be used immediately.
  s.cooldown=0;
  emit('power',item.x,item.y,item.kind);
 }
}
function meetAcorns(s,prevY,emit){
 const top=GROUND-36;
 for(let i=0;i<acorns.length;i++){
  if(s.cleared.has(i))continue;
  const {x}=acornPosition(i,s.time);
  if(Math.abs(x-s.x)>29)continue;
  if(prevY<=top&&s.y>=top&&s.y>prevY){
   popAcorn(s,i,emit,'stomp');
   s.y=top;s.vy=-426;s.onFloor=false;s.coyote=0;s.bouncing=true;
   return false;
  }
  if(s.invincible<=0&&s.y>top+4&&s.y<GROUND+10)return true;
 }
 return false;
}
export function tick(s,dt,input,emit=()=>{}){
 if(s.won)return;
 s.time+=dt;
 s.flash=Math.max(0,s.flash-dt);
 s.invincible=Math.max(0,s.invincible-dt);
 s.coyote=s.onFloor ? .105 :Math.max(0,s.coyote-dt);
 s.queued=input.jump ? .13 :Math.max(0,s.queued-dt);
 const direction=Number(!!input.right)-Number(!!input.left);
 if(direction)s.facing=direction;
 const target=direction*SPEED;
 const change=(direction?2370:3020)*dt;
 s.vx+=clamp(target-s.vx,-change,change);
 if(s.queued>0&&s.coyote>0){
  s.vy=-JUMP;s.onFloor=false;s.coyote=0;s.queued=0;
  emit('jump',s.x,s.y);
 }
 if(!input.held&&!s.bouncing&&s.vy < -245)s.vy=-245;
 const prevY=s.y;
 s.x=clamp(s.x+s.vx*dt,half,FINISH+45);
 s.vy=Math.min(810,s.vy+GRAVITY*dt);
 if(s.vy>=0)s.bouncing=false;
 s.y+=s.vy*dt;s.onFloor=false;
 if(s.vy>=0){
  // Platforms can be jumped through from below and stop the player on descent.
  let landing;
  for(const [x,y,w] of floors){
   if(s.x+half-3>x&&s.x-half+3<x+w&&prevY<=y&&s.y>=y&&(landing===undefined||y<landing))landing=y;
  }
  if(landing!==undefined){
   if(s.vy>190)emit('land',s.x,landing);
   s.y=landing;s.vy=0;s.onFloor=true;
  }
 }
 if(s.onFloor)s.stride+=Math.abs(s.vx)*dt/24;
 while(s.checkpoint<checkpoints.length-1&&s.x>=checkpoints[s.checkpoint+1]&&s.y<=GROUND){
  s.checkpoint++;emit('checkpoint',checkpoints[s.checkpoint],GROUND-70);
 }
 for(const [index,[x,y]] of ornaments.entries()){
  if(!s.collected.has(index)&&Math.abs(s.x-x)<29&&Math.abs(s.y-h*.58-y)<33){
   s.collected.add(index);
   emit(index===stars.length?'crown':'star',x,y);
  }
 }
 powersOnPath(s,emit);
 spell(s,input,dt,emit);
 const collision=meetAcorns(s,prevY,emit);
 if(s.y>HEIGHT+86||collision){
  emit('retry',s.x,Math.min(s.y-16,GROUND));
  s.x=checkpoints[s.checkpoint];s.y=GROUND;s.vy=0;s.vx=0;
  s.queued=0;s.coyote=0;s.flash=.4;s.invincible=1.25;s.hits++;
  s.onFloor=true;s.bouncing=false;s.shots=[];
  return;
 }
 if(s.x>=FINISH&&s.onFloor){s.won=true;emit('finish',s.x,s.y)}
}
