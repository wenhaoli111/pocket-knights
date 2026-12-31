import {GROUND,HEIGHT,FINISH,terrain,platforms,checkpoints,acorns,acornPosition,ornaments,stars,powerUps} from './engine.js';
const TAU=Math.PI*2;
const random=k=>{const n=Math.sin(k*127.1+25.31)*43758.5453;return n-Math.floor(n)};
const inView=(x,w,cam,width)=>x+w>=cam&&x<=cam+width;
const round=(ctx,x,y,w,h,r)=>{ctx.beginPath();ctx.roundRect(x,y,w,h,r)};
const poly=(ctx,points)=>{ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath()};
const ellipse=(ctx,x,y,w,h,fill)=>{ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,TAU);ctx.fillStyle=fill;ctx.fill()};

export function star(ctx,x,y,r,fill,edge){
 const path=[];
 for(let j=0;j<10;j++){
  const angle=-Math.PI/2+j*Math.PI/5,ray=j%2?r*.475:r;
  path.push([x+Math.cos(angle)*ray,y+Math.sin(angle)*ray]);
 }
 poly(ctx,path);ctx.fillStyle=fill;ctx.fill();
 if(edge){ctx.strokeStyle=edge;ctx.lineWidth=2.4;ctx.stroke()}
}
function land(ctx,x,y,w,depth,branch){
 ctx.fillStyle=branch?'#684738':'#395248';
 round(ctx,x,y+2,w,depth,12);ctx.fill();
 const soil=ctx.createLinearGradient(0,y,0,y+depth);
 soil.addColorStop(0,branch?'#906341':'#475e46');
 soil.addColorStop(1,branch?'#534137':'#233e3b');
 ctx.fillStyle=soil;round(ctx,x,y+1,w,depth,10);ctx.fill();
 ctx.save();round(ctx,x,y+1,w,depth,10);ctx.clip();
 for(let i=0;i<w/26;i++){
  const n=Math.floor(x)+i;
  const px=x+i*26+random(n)*22,py=y+23+random(n+6)*Math.min(depth-22,61);
  ellipse(ctx,px,py,2+6*random(n+9),2.5,branch?'#b58856':'#567354');
 }
 ctx.restore();
 ctx.fillStyle=branch?'#586837':'#376b49';round(ctx,x,y,w,15,7);ctx.fill();
 ctx.fillStyle=branch?'#a0b96a':'#94c17b';round(ctx,x,y,w,7,[7,7,3,3]);ctx.fill();
}
function flowers(ctx,x,y,key){
 const h=11+random(key)*22;
 ctx.strokeStyle='#375c43';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+7,y-h*.6,x+2,y-h);ctx.stroke();
 ellipse(ctx,x+2,y-h,4.2,4.2,key%3===0?'#ffc4ac':'#f5d890');
 ellipse(ctx,x+2,y-h,1.7,1.7,'#a98153');
}
function lantern(ctx,x,y,on,t){
 ctx.strokeStyle='#594332';ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(x,GROUND);ctx.lineTo(x,y-15);ctx.lineTo(x+13,y-15);ctx.stroke();
 if(on){
  const halo=ctx.createRadialGradient(x+14,y,2,x+14,y,35+Math.sin(t*2.2)*2);
  halo.addColorStop(0,'#ffdb789c');halo.addColorStop(1,'#ffcc5500');
  ctx.fillStyle=halo;ctx.fillRect(x-29,y-45,92,92);
 }
 ctx.fillStyle=on?'#ffe1a0':'#b3ba86';round(ctx,x+5,y-13,19,24,4);ctx.fill();
 ctx.strokeStyle='#5a4936';ctx.lineWidth=2.6;ctx.stroke();
 ctx.fillStyle='#5a4936';round(ctx,x+3,y-17,23,5,2);ctx.fill();
 ctx.textAlign='center';ctx.font='700 12px Nunito';ctx.fillStyle='#fff3da';ctx.fillText('Checkpoint',x+13,y-27);
}
function nut(ctx,x,y,angle){
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);
 ellipse(ctx,0,2,17,17,'#99562f');ellipse(ctx,-4,2,8,12,'#b8713e');
 poly(ctx,[[-20,-4],[-15,-14],[-8,-18],[7,-19],[16,-15],[20,-6],[15,1],[-13,1]]);
 ctx.fillStyle='#643f35';ctx.fill();ctx.strokeStyle='#54342e';ctx.lineWidth=2;ctx.stroke();
 ctx.strokeStyle='#996c49';ctx.lineWidth=2;for(let i=-12;i<15;i+=6){ctx.beginPath();ctx.moveTo(i,-12);ctx.lineTo(i+4,-4);ctx.stroke()}
 ctx.strokeStyle='#5a422e';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(0,-18);ctx.quadraticCurveTo(-1,-23,5,-24);ctx.stroke();ctx.restore();
}
function crescent(ctx,x,y,r,spin){
 ctx.save();ctx.translate(x,y);ctx.rotate(spin);
 ctx.beginPath();
 ctx.arc(0,0,r,Math.PI*.52,Math.PI*1.48);
 ctx.bezierCurveTo(-r*.35,-r*.68,-r*.35,r*.68,-r*.063,r*.998);
 ctx.closePath();
 ctx.fillStyle='#c9e6ff';ctx.fill();
 ctx.strokeStyle='#6177cb';ctx.lineWidth=2.5;ctx.stroke();ctx.restore();
}
function magic(ctx,x,y,kind,t,item){
 const moon=kind==='moon';
 const glow=ctx.createRadialGradient(x,y,2,x,y,item?32:21);
 glow.addColorStop(0,moon?'#96c7ffc5':'#fff29bcf');
 glow.addColorStop(1,'#ffe5b500');
 ctx.fillStyle=glow;ctx.fillRect(x-34,y-34,68,68);
 if(item&&!moon){
  ctx.strokeStyle='#914f80';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(x-12,y+17);ctx.lineTo(x+10,y-9);ctx.stroke();
  star(ctx,x+12,y-11,14,'#ffe08c','#a35b77');
 }else if(moon)crescent(ctx,x,y,item?19:13,item?-.2:t*20);
 else star(ctx,x,y,10,'#fff493','#d7a447');
}
function sign(ctx,x,y,label){
 ctx.fillStyle='#745644';ctx.fillRect(x-4,y,8,GROUND-y);
 ctx.fillStyle='#684939';round(ctx,x-43,y-13,86,28,7);ctx.fill();
 ctx.strokeStyle='#b38c5e';ctx.lineWidth=2;ctx.stroke();
 ctx.font='650 16px Fredoka';ctx.textAlign='center';ctx.fillStyle='#fff0b8';ctx.fillText(label,x,y+6);
}
function castle(ctx,x,lit){
 const h=181,y=GROUND-h;
 ctx.save();ctx.translate(x,y);
 ctx.fillStyle='#9ab39d';
 for(const [left,w,top] of [[-110,47,-40],[62,47,-40],[-68,136,-5]]){
  round(ctx,left,top,w,h-top,7);ctx.fill();
  ctx.fillStyle='#7b9b8c';ctx.fillRect(left,top+30,6,h-top-31);ctx.fillStyle='#9ab39d';
 }
 for(const [left,right] of [[-117,-56],[55,116]]){
  poly(ctx,[[left,-35],[(left+right)*.5,-101],[right,-35]]);
  ctx.fillStyle='#426575';ctx.fill();
  ctx.strokeStyle='#c1a875';ctx.lineWidth=4;ctx.stroke();
 }
 const door=ctx.createLinearGradient(0,75,0,h);
 door.addColorStop(0,lit?'#ffebac':'#4b694e');door.addColorStop(1,lit?'#d38343':'#314745');
 ctx.fillStyle=door;round(ctx,-37,76,74,108,[42,42,2,2]);ctx.fill();
 ctx.strokeStyle='#5b7466';ctx.lineWidth=6;ctx.stroke();
 ctx.fillStyle='#608075';
 for(let k=0;k<10;k++){
  ctx.globalAlpha=.28;
  ctx.fillRect(16+(k%2)*22,k*13+3,19,2);ctx.fillRect(-60+(k%2)*12,k*12+6,18,2);
 }
 ctx.globalAlpha=1;ctx.strokeStyle='#745a49';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(0,-6);ctx.lineTo(0,-74);ctx.stroke();
 poly(ctx,[[0,-72],[49,-67],[38,-55],[49,-44],[0,-50]]);ctx.fillStyle='#e2a85d';ctx.fill();
 star(ctx,22,-57,8,'#ffeab2',null);ctx.restore();
}
function fox(ctx,s){
 const movement=Math.min(1,Math.abs(s.vx)/200);
 const gait=s.onFloor?Math.sin(s.stride*1.7)*movement:0;
 const rise=s.onFloor?Math.abs(gait)*3:0;
 const outline='#613a36';
 ctx.save();ctx.translate(s.x,s.y-rise);ctx.scale(s.facing,1);
 if(s.invincible>0&&Math.sin(s.invincible*27)<0)ctx.globalAlpha=.64;
 // The legs and tail rotate at their joints, giving Pip distinct run and jump poses.
 ctx.save();ctx.translate(-16,-18);ctx.rotate((s.onFloor ? .05 : -.22)+gait*.22);
 ctx.beginPath();ctx.moveTo(1,3);ctx.bezierCurveTo(-24,15,-45,-3,-37,-24);
 ctx.bezierCurveTo(-29,-17,-14,-23,-9,-14);ctx.bezierCurveTo(-3,-10,-3,-6,1,3);
 ctx.fillStyle='#df7838';ctx.fill();ctx.strokeStyle=outline;ctx.lineWidth=2;ctx.stroke();
 ctx.beginPath();ctx.moveTo(-37,-24);ctx.quadraticCurveTo(-26,-17,-23,-19);ctx.lineTo(-18,-12);ctx.lineTo(-23,-10);ctx.lineTo(-22,-4);
 ctx.quadraticCurveTo(-40,-9,-37,-24);ctx.fillStyle='#ffe5bd';ctx.fill();
 ctx.restore();
 ellipse(ctx,-4,-19,21,14,'#db773e');ellipse(ctx,-2,-14,13,8,'#f7a452');
 for(const [i,l] of [-13,5].entries()){
  ctx.save();ctx.translate(l,-14);ctx.rotate(s.onFloor?gait*.76*(i?-1:1):(i?-.64:.75));
  ellipse(ctx,1,6,5,9,i?'#d77843':'#bf6034');ellipse(ctx,4,11,7,4,'#6b433e');ctx.restore();
 }
 ctx.save();ctx.translate(11,-30);ctx.rotate(gait*.07);
 poly(ctx,[[-17,-1],[-21,-26],[-8,-18],[2,-12],[10,-14],[20,-23],[22,-4]]);
 ctx.fillStyle='#ed964d';ctx.fill();ctx.strokeStyle=outline;ctx.lineWidth=2;ctx.stroke();
 poly(ctx,[[-17,-8],[-18,-21],[-7,-14],[-14,-6]]);ctx.fillStyle='#af5d56';ctx.fill();
 poly(ctx,[[10,-8],[17,-17],[18,-6]]); ctx.fill();
 ellipse(ctx,0,0,22,16,'#f59a50');
 ctx.beginPath();ctx.moveTo(-20,-2);ctx.quadraticCurveTo(-10,-1,-5,4);ctx.quadraticCurveTo(11,-2,22,3);ctx.quadraticCurveTo(18,17,3,16);
 ctx.quadraticCurveTo(-9,17,-20,-2);ctx.fillStyle='#ffecce';ctx.fill();
 ellipse(ctx,8,-3,3.5,5.5,'#493234');ellipse(ctx,9,-5.2,1.4,1.45,'#fff2dc');
 ellipse(ctx,21,3,4,3.2,'#59353b');
 ctx.fillStyle='#7952a6';round(ctx,-17,13,24,5,2);ctx.fill();poly(ctx,[[-16,17],[-26,19],[-24,26],[-9,17]]);ctx.fill();
 poly(ctx,[[-10,-16],[-13,-27],[-6,-23],[-1,-31],[3,-23],[10,-27],[8,-16]]);
 ctx.fillStyle='#ffcd67';ctx.fill();ctx.strokeStyle='#855338';ctx.lineWidth=1.6;ctx.stroke();star(ctx,-1,-22,3,'#d16d9e',null);
 ctx.restore();ctx.restore();
}

export function field(ctx,width,cam,s,forest,particles,reduced){
 if(forest.complete&&forest.naturalWidth){
  const h=HEIGHT,w=Math.max(width*1.44,h*forest.naturalWidth/forest.naturalHeight);
  ctx.drawImage(forest,-(w-width)*(.24+Math.min(1,cam/FINISH)*.51),0,w,h);
 }else{
  const sky=ctx.createLinearGradient(0,0,0,HEIGHT);sky.addColorStop(0,'#608875');sky.addColorStop(1,'#a9c893');ctx.fillStyle=sky;ctx.fillRect(0,0,width,HEIGHT);
 }
 const shade=ctx.createLinearGradient(0,0,0,HEIGHT);shade.addColorStop(0,'#24413914');shade.addColorStop(.71,'#5a88662b');shade.addColorStop(1,'#10332e93');
 ctx.fillStyle=shade;ctx.fillRect(0,0,width,HEIGHT);
 for(let j=0;j<26;j++){
  const x=((random(j)*width*1.8-cam*.13)%(width+75)+width+75)%(width+75),y=45+random(j+24)*362;
  const a=reduced ? .28 :.21+.15*Math.sin(s.time*2+j);
  ctx.globalAlpha=a;ellipse(ctx,x,y,2.2,2.2,'#ffffbf');
 }
 ctx.globalAlpha=1;
 ctx.save();ctx.translate(-cam,0);
 for(const [a,b] of terrain){
  if(!inView(a,b-a,cam,width))continue;
  const start=Math.max(a,cam-45),end=Math.min(b,cam+width+45);
  land(ctx,a,GROUND,b-a,HEIGHT-GROUND+4,false);
  for(let i=Math.ceil((start-a)/41);a+i*41<end;i++){
   const x=a+i*41;if(x>a+12&&x<b-10)flowers(ctx,x,GROUND,i+Math.floor(a));
  }
 }
 for(const [x,y,w] of platforms)if(inView(x,w,cam,width)){
  land(ctx,x,y,w,25,true);
  for(let k=1;k<Math.floor(w/48);k++)flowers(ctx,x+k*47,y,k+x);
 }
 for(const [i,x] of checkpoints.entries())if(i&&inView(x-75,139,cam,width))lantern(ctx,x,GROUND-75,s.checkpoint>=i,s.time);
 for(const [x,y,caption] of [[266,406,'Jump ↑'],[1060,401,'Bounce!'],[1488,399,'Keep going ›'],[7300,402,'Castle ›']]){
  if(inView(x-46,92,cam,width))sign(ctx,x,y,caption);
 }
 if(inView(FINISH-155,300,cam,width))castle(ctx,FINISH,s.won);
 for(const [i,[x,y]] of ornaments.entries()){
  if(s.collected.has(i)||!inView(x-25,50,cam,width))continue;
  const secret=i===stars.length;
  const bob=reduced?0:Math.sin(s.time*3.4+i)*4;
  const r=secret?22:14;
  const glow=ctx.createRadialGradient(x,y+bob,2,x,y+bob,r*2.25);
  glow.addColorStop(0,secret?'#ffe4f0c5':'#ffde959d');glow.addColorStop(1,'#ffef9600');
  ctx.fillStyle=glow;ctx.fillRect(x-r*2.3,y+bob-r*2.3,r*4.6,r*4.6);
  star(ctx,x,y+bob,r,secret?'#ffbfe8':'#ffda75',secret?'#a94580':'#94612d');star(ctx,x-2,y+bob-2,r*.49,'#fff5c5',null);
 }
 for(const [i] of acorns.entries()){
  if(s.cleared.has(i))continue;
  const {x,y,direction}=acornPosition(i,s.time);
  if(inView(x-23,46,cam,width))nut(ctx,x,y,(x-acorns[i][0])/18+direction*.08);
 }
 for(const [index,item] of powerUps.entries()){
  if(!s.taken.has(index)&&inView(item.x-34,68,cam,width)){
   const bob=reduced?0:Math.sin(s.time*4+index)*4;
   magic(ctx,item.x,item.y+bob,item.kind,0,true);
  }
 }
 fox(ctx,s);
 for(const shot of s.shots){
  if(inView(shot.x-24,48,cam,width))magic(ctx,shot.x,shot.y,shot.kind,reduced?0:shot.age,false);
 }
 for(const p of particles){
  ctx.globalAlpha=Math.min(1,p.life*1.7);star(ctx,p.x,p.y,p.size,p.color,null);
 }
 ctx.globalAlpha=1;ctx.restore();
 if(s.flash>0){ctx.fillStyle='rgba(255,235,169,'+s.flash*.64+')';ctx.fillRect(0,0,width,HEIGHT)}
}
