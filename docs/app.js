import {enableAudio,clickSound,moveEffect} from './effects.js';
import {Chess,SQUARES} from './vendor/chess.js';
import {answers,suggest} from './strategy.js';
import {ending,stalemateWarning} from './endings.js';
import {showVictory} from './victory.js';
import {puzzles} from './puzzles.js';
import {sprites,icon,piece} from './art.js';
import {openBook,freshPrefs,record,key} from './records.js';
import {showHistory} from './history.js';
import {skills,practiceTrial,reviewTrial,finishLesson,courseSize,nextPractice,cleanProgress,solves,coachFeedback,coachHint} from './coach.js';

const $=id=>document.getElementById(id);
const board=$('board'),modal=$('modal');
const names={k:'king',q:'queen',b:'bishop',n:'knight',r:'rook',p:'pawn'};
const rules={
 k:'One square in any direction, but never into danger.',
 q:'Go straight or diagonally along a clear path.',
 b:'Slide diagonally. Stay on the same color square.',
 n:'Jump in an L. Go two squares, then one to the side!',
 r:'Slide up, down or sideways along a clear path.',
 p:'One step forward, or two to start. Capture diagonally.'
};
const caps=s=>s[0].toUpperCase()+s.slice(1);
const color=c=>c==='w'?'White':'Black';
const levels=['Easy','Medium','Hard'];
const topics=['Free pieces','Knight forks','Mate in one'];
const goals=['Play White. Take a piece that Black can’t take back.','Check the king and attack a rook or queen with the same knight.','Can you checkmate the black king in one move?'];
let prefs={nickname:'',music:true,muted:false,sound:true,coords:true,mode:'pip',side:'w',level:0,solved:[],index:[0,0,0],kind:0,tab:0,flip:false,training:cleanProgress()};
const match=new Chess();
let log=[],games=[],listed=false,book,legacy=false;
try{
 const saved=openBook(localStorage);
 Object.assign(prefs,saved.prefs);
 for(const m of saved.moves)log.push(match.move(m));
 ({games,listed,legacy}=saved);
 book={write:saved.write,stale:saved.stale};
}catch{$('saveWarning').hidden=false}
let result=ending(match),reviewSquare=null,resultTimer=null;
function cleanName(value){
 return typeof value==='string'?value.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,'').trim().slice(0,12):'';
}
function greeting(text){
 const nick=cleanName(prefs.nickname);
 return text+(nick?', '+nick:'')+'!';
}
function save(){
 if(!book||legacy)return;
 try{
  book.write({prefs,moves:log.map(m=>m.san),games,listed});
  $('saveWarning').hidden=true;
 }catch{$('saveWarning').hidden=false}
}
function syncBook(){
 try{if(book?.stale())window.location.reload()}catch{}
}
window.addEventListener('storage',e=>{if(e.key===key)syncBook()});
window.addEventListener('pageshow',syncBook);
let puzzle,solutions=[],won=false,finishText='',fresh=false,lesson=null;
let selected=null,legal=[],arrows=[],notice=null,job=null,botTimer=null,hintMove=null,drag=null;
const kind=()=>prefs.kind,number=()=>prefs.index[kind()],pKey=()=>kind()+'-'+number();
const isPuzzle=()=>prefs.tab===1;
const isMatch=()=>!lesson&&!isPuzzle();
const current=()=>lesson?.game||(isPuzzle()?puzzle:match);
const isBot=()=>prefs.mode==='pip'&&match.turn()!==prefs.side;
const waiting=()=>isMatch()&&isBot()&&!match.isGameOver();
const canMove=()=>lesson?!lesson.solved:isPuzzle()?!won:!waiting()&&!match.isGameOver();
const reversed=()=>lesson?lesson.side==='b':!isPuzzle()&&(prefs.mode==='pip'?prefs.side==='b':prefs.flip);
const bars=n=>'<span class="bars" aria-hidden="true">'+[0,1,2].map(i=>'<i class="'+(i<=n?'lit':'')+'"></i>').join('')+'</span>';
function loadPuzzle(){
 puzzle=new Chess(puzzles[kind()][number()]);
 solutions=answers(puzzle,kind());won=false;finishText='';fresh=false;
}
loadPuzzle();
document.body.insertAdjacentHTML('afterbegin',sprites());
document.querySelectorAll('[data-icon]').forEach(el=>el.outerHTML=icon(el.dataset.icon));
const cells={};
for(const s of SQUARES){
 const cell=document.createElement('button');
 cell.className='square';cell.dataset.sq=s;cell.id='sq-'+s;
 cells[s]=cell;board.append(cell);
}
// A real tap unlocks audio on tablet browsers. The speaker button handles its own gesture.
function audioGesture(event){
 if(!event.target.closest('#audio, [data-switch]'))enableAudio(prefs);
}
for(const event of ['pointerup','touchend','click','keydown'])document.addEventListener(event,audioGesture,{capture:true,passive:true});
function celebrate(){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const box=$('title').getBoundingClientRect();
 for(let i=0;i<17;i++){
   const p=document.createElement('div');p.innerHTML=icon('star');const star=p.firstChild;
   const angle=i*2.4,speed=74+Math.random()*135;
   star.style.cssText='left:'+(box.x+box.width/2)+'px;top:'+box.y+'px;--dx:'+Math.cos(angle)*speed+'px;--dy:'+(Math.sin(angle)*speed-96)+'px;animation-delay:'+Math.random()*.17+'s';
   $('party').append(star);setTimeout(()=>star.remove(),1700);
 }
 $('fox').animate?.([{transform:'translateY(0)'},{transform:'translateY(-16px) rotate(-6deg)'},{transform:'translateY(0)'}],{duration:450});
}
function arrow(from,to,shade='#008878',flip=reversed()){
 const order=flip?[...SQUARES].reverse():SQUARES;
 const point=s=>[(order.indexOf(s)%8+.5)*100,(Math.floor(order.indexOf(s)/8)+.5)*100];
 const [x,y]=point(from),[u,v]=point(to),len=Math.hypot(u-x,v-y),ang=Math.atan2(v-y,u-x)*180/Math.PI;
 return '<g transform="translate('+x+' '+y+') rotate('+ang+')" fill="'+shade+'" opacity=".88" stroke="white" stroke-width="3" stroke-linejoin="round"><path d="M22 -8 H'+(len-38)+' v-15 L'+(len-8)+' 0 l-30 23 v-15 H22Z"/></g>';
}
function boardView(move=null,dragged=false){
 const g=current(),flip=reversed();
 const end=isMatch()?result:null;
 const last=lesson?lesson.last:isPuzzle()?(won?puzzle.history({verbose:true}).at(-1):null):log.at(-1);
 const check=g.isCheck()?g.findPiece({type:'k',color:g.turn()})[0]:null;
 const order=flip?[...SQUARES].reverse():SQUARES;
 for(let i=0;i<64;i++){
   const s=order[i],cell=cells[s],p=g.get(s),m=legal.find(m=>m.to===s);
   const exit=end?.exits?.has(s);
   const label=s+(p?', '+color(p.color)+' '+names[p.type]:'')+(m?(m.captured?', capture':', legal move'):'')+(check===s?', in check':'')+
    (exit?', no escape, tap to see why':s===end?.king?', tap to review the king':end?', show game result':'');
   const classes=['square'];
   if(((i>>3)+i)%2)classes.push('dark');
   if(last&&(last.from===s||last.to===s))classes.push('last');
   if(s===check)classes.push('check');
   if(s===end?.king&&!check)classes.push('safeKing');
   if(exit)classes.push('exit');
   if(s===reviewSquare)classes.push('review');
   if(s===lesson?.challenge.marker&&!lesson.solved)classes.push('studyTarget');
   if(s===selected)classes.push('selected');
   if(m)classes.push(m.captured?'capture':'target');
   if(hintMove?.to===s)classes.push('clue');
   cell.className=classes.join(' ');
   cell.style.order=i;
   cell.setAttribute('aria-label',label);cell.setAttribute('aria-pressed',String(s===selected));
   const content=(prefs.coords?((i%8===0?'<span aria-hidden="true" class="rank">'+s[1]+'</span>':'')+(i>=56?'<span aria-hidden="true" class="file">'+s[0]+'</span>':'')):'')+(p?piece(p.color,p.type):'');
   if(cell.dataset.content!==content){cell.innerHTML=content;cell.dataset.content=content}
 }
 $('arrows').innerHTML=arrows.length?'<svg viewBox="0 0 800 800">'+arrows.map(a=>arrow(...a)).join('')+'</svg>':'';
 if(move){
   $('captureNotice').textContent=move.captured
     ? color(move.color)+' '+names[move.piece]+' captured a '+names[move.captured]+' on '+(move.isEnPassant()?move.to[0]+move.from[1]:move.to)+'.'
     : '';
 }
 moveEffect(move,cells,dragged,!isMatch()||prefs.mode==='two'||move?.color===prefs.side,check);
}
function welcome(){
 if(lesson)return lesson.solved?['Nice work!',lesson.feedback]:[skills[lesson.trial.skill].short,lesson.challenge.intro];
 if(isPuzzle()){
   if(won)return [fresh?'You got a star!':'Nice work!',finishText];
   return [topics[kind()],goals[kind()]];
 }
 const g=match,m=log.at(-1),multi=prefs.mode==='two';
 if(result){
  if(result.reason)return ['It’s a draw!',result.reason];
  const title=result.winner?(multi||!isBot()?color(result.winner)+' wins!':greeting('You won')):'Stalemate · Draw';
  return [title,(result.winner?'Checkmate! ':'The king is safe. ')+'Tap a × to see why the king can’t go there.'];
 }
 if(waiting())return ['Pip’s turn…',g.isCheck()?'Check! Let me find a safe move.':'Hmm, let me think!'];
 if(g.isCheck())return ['Check!',color(g.turn())+' must protect the king. Move, block or capture!'];
 const title=multi?color(g.turn())+' to move':greeting('Your turn');
 if(!m)return [title,multi?'Take turns on this board. Tap a piece to see its moves.':'I’m Pip! Tap a piece to see where it can go.'];
 const attacked=g.board().flat().filter(p=>p&&p.color===g.turn()&&p.type!=='k'&&g.isAttacked(p.square,m.color)&&!g.isAttacked(p.square,g.turn()));
 const values={q:9,r:5,b:3,n:3,p:1};
 attacked.sort((a,b)=>values[b.type]-values[a.type]);
 if(attacked.length){
   const p=attacked[0];
   return [title,'Watch your '+names[p.type]+' on '+p.square+'! Can you move it or protect it?'];
 }
 if(m.captured)return [title,'The '+names[m.captured]+' was captured. Can you safely take back?'];
 if(m.isKingsideCastle()||m.isQueensideCastle())return [title,'That was castling! The king and rook moved together.'];
 const prompt=['Can you bring a knight or bishop into play?','Look for a piece that isn’t protected.','Before you move, look for a check or a capture.','Which squares does that move attack?','Can you get two pieces working together?'];
 return [title,caps(names[m.piece])+' to '+m.to+'. '+prompt[log.length<5?0:1+(Math.floor(log.length/2)%4)]];
}
function controls(){
 const [title,tip]=notice||welcome();
 $('title').textContent=title;$('tip').textContent=tip;
 $('play').setAttribute('aria-pressed',String(isMatch()));
 $('puzzles').setAttribute('aria-pressed',String(!lesson&&isPuzzle()));
 $('coach').setAttribute('aria-pressed',String(!!lesson));
 const origin=$('coachOrigin');
 origin.hidden=!lesson;
 if(lesson){
  const {trial}=lesson;
  origin.textContent=trial.reviewKey?'From your game':'Skill practice · '+(trial.index+1)+' of '+courseSize(trial.skill);
 }
 $('count').textContent=prefs.solved.length;
 $('stars').setAttribute('aria-label',prefs.solved.length+' puzzle stars. Show progress');
 const audible=!prefs.muted&&(prefs.music||prefs.sound);
 $('audio').innerHTML=icon(audible?'sound':'muted');
 $('audio').setAttribute('aria-label',audible?'Mute all audio':'Turn audio on');
 if(lesson){lessonControls();return}
 const p=isPuzzle(),multi=prefs.mode==='two';
 const finished=!p&&result;
 $('hint').disabled=!finished&&(!canMove()||job?.hint===true);
 $('hint').innerHTML=finished?icon('flag')+'Result':icon('hint')+(job?.hint?'Thinking':hintMove?'Hide':'Hint');
 $('undo').disabled=p?false:!log.length||(!multi&&prefs.side==='b'&&log.length===1);
 $('undo').innerHTML=p?icon('rotate')+'Retry':icon('undo')+'Undo';
 $('chooseLabel').textContent=p?'Puzzle '+(number()+1)+' of 20':multi?'Board view':'Pip’s level';
 $('choose').innerHTML=(p?'Topics':multi?(prefs.flip?'Black side':'White side'):bars(prefs.level)+levels[prefs.level])+icon('down');
 $('choose').setAttribute('aria-label',p?'Choose puzzle topic':multi?'Choose board view':'Choose Pip’s level, currently '+levels[prefs.level]);
 $('mainBtn').innerHTML=p?(won?icon('star')+'Next puzzle':icon('puzzle')+'Skip puzzle'):icon('rotate')+'New game';
 $('mainBtn').className='btn '+(p&&won?'gold':'purple');
}
function render(move=null,dragged=false){controls();boardView(move,dragged);save()}
function clearChoice(){selected=null;legal=[];notice=null;arrows=[];hintMove=null;reviewSquare=null}
function stop(){
 $('moments').replaceChildren();
 clearTimeout(resultTimer);resultTimer=null;
 clearTimeout(botTimer);
 if(job){job.worker?.terminate();clearTimeout(job.timeout);job=null}
 clearChoice();
}
function think(hint){
 const fen=match.fen(),level=hint?2:prefs.level;
 const work={hint};job=work;
 const start=performance.now();
 function done(m){
   if(job!==work||work.received)return;
   work.received=true;work.worker?.terminate();clearTimeout(work.timeout);
   if(!m)m=suggest(fen,level,180);
   work.timeout=setTimeout(()=>{
     if(job!==work||match.fen()!==fen||!isMatch())return;
     job=null;
     if(hint)showHint(m);else commit(m);
   },Math.max(0,(hint?100:640)-performance.now()+start));
 }
 try{
   const worker=new Worker(new URL('./think.js',import.meta.url),{type:'module'});work.worker=worker;
   worker.onmessage=e=>done(e.data);worker.onerror=e=>{e.preventDefault();done(null)};
   worker.postMessage({fen,level});work.timeout=setTimeout(()=>done(null),2100);
 }catch{done(null)}
 controls();
}
function runBot(animate=false){
 clearTimeout(botTimer);
 if(isMatch()&&result){
   if(animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches)resultTimer=setTimeout(showResult,650);
   else showResult();
   return;
 }
 if(waiting()&&!job)botTimer=setTimeout(()=>{if(waiting()&&!job)think(false)},90);
}
function select(s){
 if(job?.hint)stop();
 clearChoice();
 const g=current(),p=g.get(s);selected=s;legal=g.moves({square:s,verbose:true});
 const t=caps(names[p.type]),places=new Set(legal.map(m=>m.to)).size;
 let tip=rules[p.type];
 if(!places)tip=g.isCheck()?'This piece can’t stop the check. Try another piece.':g._moves({legal:false,square:s}).length?'Moving this piece would leave your king in check.':'Blocked! '+rules[p.type];
 else if(legal.some(m=>m.isKingsideCastle()||m.isQueensideCastle()))tip='You can also castle! Move the king two squares toward the rook.';
 else if(legal.some(m=>m.isEnPassant()))tip='En passant! This pawn can take the pawn that just moved two squares.';
 else if(p.type==='p'&&legal.some(m=>m.promotion))tip='Reach the last row to turn your pawn into a new piece!';
 notice=[t+' · '+places+' '+(places===1?'move':'moves'),lesson&&places?lesson.challenge.intro:tip];render();
}
function explain(s){
 const g=current(),p=g.get(selected),d=g.get(s);
 let tip=rules[p.type];
 if(g._moves({square:selected,legal:false}).some(m=>SQUARES[(m.to>>4)*8+(m.to&7)]===s))
   tip='That would leave your king in check. The king must stay safe.';
 else if(d?.color===p.color)tip='That’s your own piece. Try an open square or capture a rival.';
 else if(p.type==='p'&&s[0]!==selected[0]&&!d)tip='Pawns only move diagonally to capture. Try going straight ahead.';
 else if(p.type==='p'&&s[0]===selected[0]&&d)tip='Pawns can’t capture straight ahead. They take diagonally.';
 else if(p.type==='k'&&Math.abs(selected.charCodeAt(0)-s.charCodeAt(0))===2)
   tip='Castling needs a clear path and an unmoved king and rook. Avoid check along the way.';
 else if(['b','r','q'].includes(p.type)){
   const dx=Math.abs(selected.charCodeAt(0)-s.charCodeAt(0)),dy=Math.abs(selected[1]-s[1]);
   if((dx===dy&&p.type!=='r')||((!dx||!dy)&&p.type!=='b'))tip='A piece is blocking the path. Only knights can jump over pieces.';
 }
 notice=['Try another square',tip];render();
}
function interact(s,wasDrag=false){
 if(!canMove())return;
 const g=current(),p=g.get(s);
 if(s===selected){if(!wasDrag){clearChoice();render()}return}
 if(p?.color===g.turn()&&(!selected||!wasDrag)){select(s);return}
 if(!selected){
   notice=[color(g.turn())+' to move',p?'That piece belongs to the other side. Choose a '+color(g.turn()).toLowerCase()+' piece.':'Tap your piece first. Dots show moves and rings show captures.'];controls();return;
 }
 const matchMoves=legal.filter(m=>m.to===s);
 if(!matchMoves.length){explain(s);return}
 if(matchMoves[0].promotion){
  open('Promote your pawn','<p>Which piece would you like?</p><div id="promo">'+matchMoves.map(m=>'<button aria-label="'+names[m.promotion]+'" data-promo="'+m.promotion+'">'+piece(g.turn(),m.promotion)+'</button>').join('')+'</div>');
  modal.querySelectorAll('[data-promo]').forEach(b=>b.onclick=()=>{modal.close();playMove(matchMoves.find(m=>m.promotion===b.dataset.promo))});return;
 }
 playMove(matchMoves[0],wasDrag);
}
function playMove(move,wasDrag=false){
 const warning=isMatch()&&stalemateWarning(move);
 if(!warning)return commit(move,wasDrag);
 const side=color(warning.side);
 open('This would be a draw','<p>After this move, '+side+' can’t move, but the king on <strong>'+warning.king+'</strong> is safe. That’s stalemate!</p>'+
  '<button id="retryMove" class="btn gold">'+icon('undo')+'Try another move</button>'+
  '<button id="getClue" class="btn plain">'+icon('hint')+'Show a hint</button>'+
  '<button id="acceptDraw" class="textAction">Play it anyway</button>');
 $('retryMove').onclick=()=>{modal.close();clearChoice();render()};
 $('getClue').onclick=()=>{modal.close();clearChoice();render();think(true)};
 $('acceptDraw').onclick=()=>{modal.close();commit(move)};
}
function commit(m,wasDrag=false){
 stop();
 if(lesson)return commitLesson(m,wasDrag);
 if(isPuzzle()){
   const ok=solutions.some(a=>a.from===m.from&&a.to===m.to&&a.promotion===m.promotion);
   if(!ok){
    notice=['Try again!',kind()===0?(m.captured?'That piece is guarded! Look for one that can’t be taken back.':'Look for a black piece you can capture safely.'):kind()===1?'Use your knight to check the king and attack a rook or queen safely.':m.san.includes('+')?'That’s check! The king still has a way out.':'Start by giving check. Can you cover every escape square?'];
    render();return;
   }
   const move=puzzle.move(m);won=true;fresh=!prefs.solved.includes(pKey());
   if(fresh)prefs.solved.push(pKey());
   if(kind()===0)finishText='Your '+names[m.piece]+' took the '+names[m.captured]+'. Nothing can take it back!';
   if(kind()===1){
     const targets=['k','q','r'].flatMap(type=>puzzle.findPiece({type,color:'b'})).filter(s=>puzzle.attackers(s,'w').includes(m.to));
     arrows=targets.map(s=>[m.to,s]);
     finishText='A fork! The king must move, then you can take the '+names[puzzle.get(targets[1]).type]+'.';
   }
   if(kind()===2)finishText='Checkmate! The king can’t escape, block or capture the attacker.';
   clickSound(true);render(move,wasDrag);celebrate();return;
 }
 const move=match.move(m);log.push(move);clickSound(!!move.captured);
 result=ending(match);
 if(result){games.unshift(record(prefs,log,result));listed=true}
 render(move,wasDrag);
 runBot(true);
}
function showHint(m){
 select(m.from);
 hintMove=m;arrows=[[m.from,m.to]];
 const move=legal.find(x=>x.to===m.to&&(!x.promotion||x.promotion===m.promotion));
 const tip=move.san.includes('#')?'This gives checkmate. Can you see why the king has no escape?':
   isPuzzle()?(kind()===1?'From there your knight can attack two pieces at once.':'The piece on '+m.to+' is unprotected.') :
   match.isCheck()?'This gets your king out of check.':
   move.isKingsideCastle()||move.isQueensideCastle()?'Castle to tuck your king away.':
   move.captured?'You can take the '+names[move.captured]+'. Check what might take you back!':
   move.san.includes('+')?'This gives check. Their king needs help!':
   'd4 d5 e4 e5'.split(' ').includes(m.to)?'This puts a piece in the center of the board.':
   'Follow the green arrow. What can you attack from there?';
 notice=[caps(names[move.piece])+' to '+m.to,tip];render();
}
$('hint').onclick=()=>{
 if(lesson)return hintLesson();
 if(isMatch()&&result)return showResult();
 if(!canMove())return;
 if(hintMove){clearChoice();render();return}
 if(isPuzzle())showHint(solutions[0]);else think(true);
};
$('undo').onclick=()=>{
 if(lesson)return startLesson(lesson.trial);
 stop();
 if(isPuzzle())loadPuzzle();
 else{
  if(listed){games.shift();listed=false}
  do{if(!log.length)break;match.undo();log.pop()}while(isBot()&&log.length)
  result=ending(match);
 }
 render();runBot();
};
function switchTo(tab){
 if(prefs.tab===tab&&!lesson)return;
 const returning=!!lesson;
 stop();lesson=null;prefs.tab=tab;render();
 if(!returning||waiting())runBot();
}
$('play').onclick=()=>switchTo(0);
$('puzzles').onclick=()=>switchTo(1);
function lessonControls(){
 const {trial,solved,hints}=lesson;
 $('hint').disabled=solved;
 $('hint').innerHTML=icon('hint')+(hints?'Show move':'Hint');
 $('undo').disabled=false;
 $('undo').innerHTML=icon('rotate')+'Retry';
 $('chooseLabel').textContent=color(lesson.side)+' to play';
 $('choose').innerHTML=icon('shield')+'Skills';
 $('choose').setAttribute('aria-label','Open skills and progress');
 const button=$('mainBtn');
 button.className='btn '+(solved?'gold':'purple');
 button.innerHTML=solved?(trial.reviewKey?icon('game')+'Back to game':icon('forward')+'Continue'):icon('shield')+'All skills';
}
function startLesson(trial){
 if(!trial)return;
 release();stop();
 const game=new Chess(trial.fen);
 lesson={trial,challenge:trial,game,side:game.turn(),last:null,hints:0,solved:false,feedback:''};
 render();
}
function hintLesson(){
 if(lesson.solved)return;
 const trial=lesson.challenge;
 if(lesson.hints++===0){
  notice=['A hint from Pip',trial.clue];
 }else{
  const move=trial.moves[0];
  select(move.from);
  hintMove=move;arrows=[[move.from,move.to]];
  notice=['Try this move',coachHint(trial,move)];
 }
 render();
}
function commitLesson(move,dragged){
 const {trial,challenge}=lesson;
 const correct=solves(challenge,move);
 const feedback=coachFeedback(challenge,move,correct);
 if(!correct){
  notice=['Try again',feedback];render();return;
 }
 if(challenge.task==='setup'){
  const next=finishLesson(move);
  if(next){
   lesson.game.move(move);
   lesson.last=lesson.game.move(next.reply);
   lesson.challenge=next.trial;lesson.hints=0;
   clickSound(!!move.captured);render(lesson.last);
   return;
  }
 }
 lesson.last=lesson.game.move(move);lesson.solved=true;lesson.feedback=feedback;
 const group=trial.reviewKey?prefs.training.reviewed[trial.skill]:prefs.training.done;
 const token=trial.reviewKey||trial.id;
 const first=!group.includes(token);
 if(first)group.push(token);
 clickSound(!!move.captured);
 render(lesson.last,dragged);
 if(first)celebrate();
}
function nextLesson(){
 if(!lesson.solved)return coachMenu();
 const {skill,reviewKey,index}=lesson.trial;
 if(reviewKey)return switchTo(0);
 const remaining=nextPractice(prefs.training,skill);
 if(index+1<courseSize(skill))return startLesson(practiceTrial(skill,index+1));
 if(remaining>=0)return startLesson(practiceTrial(skill,remaining));
 coachMenu();
}
function coachMenu(){
 const recommended=skills.findIndex((_,i)=>nextPractice(prefs.training,i)>=0);
 const cards=skills.map((skill,i)=>{
  const length=courseSize(i);
  const practiced=Array.from({length},(_,n)=>prefs.training.done.includes(i+'-'+n));
  const count=practiced.filter(Boolean).length;
  const reviewed=prefs.training.reviewed[i].length;
  const next=i===recommended?'<span class="coachNext">Next up</span>':'';
  const dots=practiced.map(done=>'<span'+(done?' class="done"':'')+'></span>').join('');
  return '<button class="coachSkill" data-skill="'+i+'"><span class="coachIcon">'+icon(skill.icon)+'</span>'+
   '<span class="skillBody"><strong>'+skill.title+'</strong><span>'+skill.description+'</span>'+
   '<span class="coachDots" aria-hidden="true">'+dots+'</span><small>'+
   count+' of '+length+' practiced'+(reviewed?' · '+reviewed+(reviewed===1?' game moment':' game moments'):'')+
   '</small></span>'+next+'</button>';
 }).join('');
 const review=result?'<button class="btn gold" id="currentLesson">'+icon('hint')+'Try a move from this game</button>':'';
 open('Train with Pip','<div class="coachList">'+cards+'</div>'+review);
 modal.querySelectorAll('[data-skill]').forEach(button=>button.onclick=()=>{
  const skill=+button.dataset.skill,index=nextPractice(prefs.training,skill);
  modal.close();startLesson(practiceTrial(skill,Math.max(0,index)));
 });
 if(result)$('currentLesson').onclick=()=>{modal.close();coachFromMatch()};
}
function coachFromMatch(moves=log,side=prefs.mode==='pip'?prefs.side:null){
 const trial=reviewTrial(moves,side);
 if(trial)startLesson(trial);
 else{
  const skill=skills.findIndex((_,i)=>nextPractice(prefs.training,i)>=0);
  const target=Math.max(0,skill);
  startLesson(practiceTrial(target,Math.max(0,nextPractice(prefs.training,target))));
 }
}
$('coach').onclick=coachMenu;
function nextPuzzle(){
 stop();let k=kind(),n=number();
 for(let step=0;step<60;step++){
   n++;if(n>=20){n=0;k=(k+1)%3}
   if(!prefs.solved.includes(k+'-'+n)||prefs.solved.length===60)break;
 }
 if(k===kind()&&n===number()){n=(n+1)%20}
 prefs.kind=k;prefs.index[k]=n;
 loadPuzzle();render();
}
$('mainBtn').onclick=()=>lesson?nextLesson():isPuzzle()?nextPuzzle():newGame();
$('audio').onclick=()=>{
 if(!prefs.music&&!prefs.sound){prefs.music=true;prefs.sound=true;prefs.muted=false}
 else prefs.muted=!prefs.muted;
 enableAudio(prefs);clickSound();controls();save();
};

function open(title,content){
 modal.innerHTML='<button class="close" aria-label="Close">'+icon('close')+'</button><h2 id="modalTitle">'+title+'</h2>'+content;
 modal.querySelector('.close').onclick=()=>modal.close();
 if(!modal.open)modal.showModal();
}
function showResult(){
 clearTimeout(resultTimer);resultTimer=null;
 if(!isMatch()||!result||$('victory'))return;
 if(modal.open){
  modal.addEventListener('close',()=>{if(!modal.open)showResult()},{once:true});
  return;
 }
 const {winner,king,side,reason}=result;
 if(winner&&(prefs.mode==='two'||winner===prefs.side)){
  showVictory(prefs.mode==='two'?color(winner)+' wins!':'You won!',{
   music:prefs.music&&!prefs.muted,
   play:()=>newGame(),review:()=>reviewEnd(king),undo:()=>$('undo').click(),
   coach:()=>coachFromMatch()
  });
  return;
 }
 const title=winner?color(winner)+' wins!':king?'Stalemate · Draw':'It’s a draw!';
 const message=reason||(winner?
  'Checkmate! The king on <strong>'+king+'</strong> is in check and '+color(side)+' can’t stop it.':
  color(side)+' has no legal move. The king on <strong>'+king+'</strong> is safe, so the game is a draw.');
 const review=king?'<button class="btn plain" id="review">'+icon('hint')+'Show why</button>':'';
 const back='<button class="btn '+(winner?'plain':'gold')+'" id="takeback">'+icon('undo')+'Undo</button>';
 const again='<button class="btn '+(winner?'gold':'plain')+'" id="again">'+icon('rotate')+'New game</button>';
 const coach='<button class="btn gold" id="tryWithPip">'+icon('hint')+'Try again with Pip</button>';
 open(title,'<div class="resultArt">'+(winner?icon('crown'):piece(side||match.turn(),'k'))+'</div><p>'+message+'</p>'+coach+
   (winner?again+review+back:back+review+again));
 $('tryWithPip').onclick=()=>{modal.close();coachFromMatch()};
 $('again').onclick=()=>newGame();
 $('takeback').onclick=()=>{modal.close();$('undo').click()};
 if(king)$('review').onclick=()=>{modal.close();reviewEnd(king)};
}
function reviewEnd(s){
 clearTimeout(resultTimer);resultTimer=null;
 const exit=result.exits?.get(s);
 if(!exit&&s!==result.king)return showResult();
 clearChoice();
 reviewSquare=s;
 if(!exit){
  arrows=result.checks.map(from=>[from,s,'#bf3557']);
  notice=[result.winner?'Checkmate!':'Stalemate · Draw',
   (result.winner?'The king is in check. ':'No one attacks '+s+'. ')+'Tap a × to see why the king can’t go there.'];
 }else if(exit.blocker){
  notice=[s+' is blocked','The king’s own '+names[exit.blocker]+' is already there.'];
 }else{
  arrows=exit.attackers.map(from=>[from,s,'#bf3557']);
  const from=exit.attackers[0];
  notice=[s+' is guarded','The '+names[match.get(from).type]+' on '+from+' would attack the king on '+s+'.'];
 }
 render();
}
modal.addEventListener('click',e=>{
 if(e.target===modal){
  const b=modal.getBoundingClientRect();
  if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)modal.close();
 }
});
function option(label,sub,i,active){
 return '<button class="option" data-value="'+i+'" aria-pressed="'+active+'"><span>'+label+(sub?'<small>'+sub+'</small>':'')+'</span>'+(active?icon('tick'):'')+'</button>';
}
function options(title,labels,details,active,choose){
 open(title,'<div class="list">'+labels.map((s,i)=>option(s,details[i],i,i===active)).join('')+'</div>');
 modal.querySelectorAll('[data-value]').forEach(b=>b.onclick=()=>{modal.close();choose(+b.dataset.value)});
}
function newGame(mode=prefs.mode,side=prefs.side){
 const multi=mode==='two';
 const sideChoices=multi?'':'<div class="sides">'+['w','b'].map(c=>'<button data-side="'+c+'" aria-pressed="'+(c===side)+'">'+piece(c,'p')+color(c)+'</button>').join('')+'</div>';
 open('New game','<div class="list">'+option('Play Pip','Challenge the fox on '+levels[prefs.level]+'.','pip',!multi)+option('Two players','Take turns on this screen.','two',multi)+'</div>'+sideChoices+(log.length&&!match.isGameOver()?'<p class="warning">Starting a game replaces this one.</p>':'')+'<button class="gold btn" id="go">'+icon('game')+'Start game</button>');
 modal.querySelectorAll('[data-value]').forEach(b=>b.onclick=()=>newGame(b.dataset.value,side));
 modal.querySelectorAll('[data-side]').forEach(b=>b.onclick=()=>newGame(mode,b.dataset.side));
 $('go').onclick=()=>{
  if(!result&&log.length&&(prefs.mode==='two'||log.some(m=>m.color===prefs.side))){
   games.unshift(record(prefs,log,null));
  }
  listed=false;
  modal.close();stop();match.reset();log=[];result=null;prefs.mode=mode;prefs.side=side;prefs.flip=false;render();runBot();
 };
}
const scores=k=>prefs.solved.filter(v=>v.startsWith(k+'-')).length;
function showTopics(){
 options('Pick a puzzle',topics,topics.map((_,i)=>scores(i)+' of 20 stars'),kind(),k=>{
   stop();prefs.kind=k;
   if(prefs.solved.includes(pKey()))prefs.index[k]=Math.max(0,puzzles[k].findIndex((_,i)=>!prefs.solved.includes(k+'-'+i)));
   loadPuzzle();render();
 });
}
$('choose').onclick=()=>{
 if(lesson)return coachMenu();
 if(isPuzzle())return showTopics();
 if(prefs.mode==='two'){
  options('Board view',['White at the bottom','Black at the bottom'],[],+prefs.flip,i=>{prefs.flip=!!i;render()});return;
 }
 options('Pip’s level',levels,['I’ll make a few silly moves.','I’ll watch for your next move.','I’ll try to think ahead.'],prefs.level,i=>{
   stop();prefs.level=i;render();runBot();
 });
};
$('stars').onclick=()=>{
 open('Your stars','<p>Earn one star for each new puzzle you solve. Hints are free!</p><div class="list">'+topics.map((s,i)=>'<button data-topic="'+i+'" class="option"><span>'+s+'</span>'+icon('star')+scores(i)+' / 20</button>').join('')+'</div>');
 modal.querySelectorAll('[data-topic]').forEach(b=>b.onclick=()=>{
  modal.close();stop();lesson=null;prefs.tab=1;prefs.kind=Number(b.dataset.topic);
  const k=kind(),first=puzzles[k].findIndex((_,i)=>!prefs.solved.includes(k+'-'+i));
  prefs.index[k]=Math.max(0,first);loadPuzzle();render();
 });
};
let offlineState='Preparing offline play…';
function offlineStatus(text){
 offlineState=text;
 if($('offline'))$('offline').textContent=text;
}
async function enableOffline(){
 if(!('serviceWorker' in navigator))return offlineStatus('Open in Safari with Wi-Fi to set up offline play.');
 try{
  const reg=await navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'});
  const watch=w=>{
   if(!w)return;
   w.addEventListener('statechange',()=>{
    if(w.state==='redundant'&&!reg.active)offlineStatus('Couldn’t save this time. Reopen online to retry.');
   });
  };
  watch(reg.installing);
  reg.addEventListener('updatefound',()=>watch(reg.installing));
  await navigator.serviceWorker.ready;
  const verify=()=>{
    const w=navigator.serviceWorker.controller;
    if(!w)return;
    const channel=new MessageChannel();
    channel.port1.onmessage=e=>{
     offlineStatus(e.data===true?'Ready for offline play':'Reopen online to finish saving the game.');
     channel.port1.close();
    };
    w.postMessage('verify-game',[channel.port2]);
  };
  navigator.serviceWorker.addEventListener('controllerchange',verify);
  verify();
 }catch{offlineStatus('Open online to set up offline play.')}
}
enableOffline();
$('settings').onclick=()=>{
 const toggle=(key,name)=>'<button class="toggle" role="switch" data-switch="'+key+'" aria-checked="'+prefs[key]+'"><span>'+name+'</span><span class="switch"></span></button>';
 open('Settings','<label class="nickname">Nickname <span>Optional · saved on this device</span><input type="text" id="nick" placeholder="Your nickname" autocomplete="off" maxlength="12" autocorrect="off" spellcheck="false" enterkeyhint="done"></label><div class="list">'+toggle('music','Game and victory music')+toggle('sound','Move sounds')+toggle('coords','Board letters & numbers')+'<button class="option" id="help"><span>How to play</span>'+icon('game')+'</button></div><div id="offline" role="status"></div><button class="btn purple" id="done">Done</button>');
 $('offline').textContent=offlineState;
 $('nick').value=cleanName(prefs.nickname);
 $('nick').oninput=()=>{
   prefs.nickname=cleanName($('nick').value);save();controls();
 };
 $('nick').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)modal.close()};
 function updateSwitches(){
  modal.querySelectorAll('[data-switch]').forEach(b=>{
    const k=b.dataset.switch;
    b.setAttribute('aria-checked',String(prefs[k]&&(!prefs.muted||k==='coords')));
  });
 }
 updateSwitches();
 modal.querySelectorAll('[data-switch]').forEach(b=>b.onclick=()=>{
   const k=b.dataset.switch;
   if(k==='sound'||k==='music'){
    if(prefs.muted){prefs.music=false;prefs.sound=false;prefs.muted=false}
    prefs[k]=!prefs[k];enableAudio(prefs);
    if(k==='sound')clickSound();
   }else prefs[k]=!prefs[k];
   updateSwitches();render();
 });
 $('done').onclick=()=>modal.close();
 $('help').onclick=()=>{
   open('How to play','<p>Tap one of your pieces. A dot shows where you can move. A ring shows what you can take.</p><p>Tap a marked square or drag your piece there. A red square means your king is in check.</p><p>Tap Hint for a green arrow. To castle, move your king two squares toward its rook.</p><p>Try Puzzles to earn stars. Your game waits while you practice.</p><button class="btn gold" id="closeHelp">Let’s play</button>');
   $('closeHelp').onclick=()=>modal.close();
 };
};
function release(){
 if(!drag)return;
 const old=drag;drag=null;
 old.ghost?.remove();cells[old.from].classList.remove('drag');
 if(board.hasPointerCapture(old.id))board.releasePointerCapture(old.id);
}
function at(x,y){
 const r=board.getBoundingClientRect();
 const i=Math.floor(8*(x-r.left)/r.width),j=Math.floor(8*(y-r.top)/r.height);
 if(i<0||j<0||i>7||j>7)return null;
 return SQUARES[reversed()?63-(i+j*8):i+j*8];
}
board.addEventListener('pointerdown',e=>{
 if(e.button!==0||!e.isPrimary||!canMove()||drag)return;
 const from=at(e.clientX,e.clientY);if(!from)return;
 e.preventDefault();
 const g=current(),canDrag=g.get(from)?.color===g.turn();
 drag={from,id:e.pointerId,x:e.clientX,y:e.clientY,canDrag,repeat:selected===from};
 board.setPointerCapture(e.pointerId);
 if(canDrag&&!drag.repeat)select(from);
});
board.addEventListener('pointermove',e=>{
 if(!drag?.canDrag||drag.id!==e.pointerId)return;
 if(!drag.ghost){
   if(Math.hypot(drag.x-e.clientX,drag.y-e.clientY)<8)return;
   const cell=cells[drag.from];
   const svg=cell.querySelector('.piece');
   if(!svg)return;
   const ghost=svg.cloneNode(true);ghost.classList.add('dragGhost');
   ghost.style.width=ghost.style.height=cell.clientWidth+'px';
   document.body.append(ghost);cell.classList.add('drag');drag.ghost=ghost;
 }
 drag.ghost.style.left=e.clientX+'px';drag.ghost.style.top=e.clientY+'px';
});
board.addEventListener('pointerup',e=>{
 if(!drag||drag.id!==e.pointerId)return;
 const d=drag,to=at(e.clientX,e.clientY);release();
 if(!to)return;
 if(d.canDrag){
   if(to!==d.from)interact(to,true);
   else if(d.repeat&&!d.ghost)interact(to);
 }else if(to===d.from)interact(to);
});
board.addEventListener('pointercancel',release);
board.addEventListener('lostpointercapture',e=>{if(drag?.id===e.pointerId)release()});
board.addEventListener('click',e=>{
 const s=e.target.closest('.square')?.dataset.sq;
 if(!s||modal.open||resultTimer!==null)return;
 if(isMatch()&&result)return reviewEnd(s);
 if(e.detail===0)interact(s);
});
board.addEventListener('contextmenu',e=>e.preventDefault());
window.addEventListener('blur',release);
document.addEventListener('keydown',e=>{
 if(modal.open||$('victory')||$('journal'))return;
 if(e.key==='Escape'){release();clearChoice();render()}
 const delta={ArrowRight:1,ArrowLeft:-1,ArrowUp:-8,ArrowDown:8}[e.key];
 const s=document.activeElement.dataset.sq;
 if(delta&&s){e.preventDefault();const next=SQUARES[SQUARES.indexOf(s)+(reversed()?-delta:delta)];cells[next]?.focus()}
});
function eraseHistory(){
 const clean=freshPrefs(prefs);
 try{
  if(!book)return false;
  book.write({prefs:clean,moves:[],games:[],listed:false});
 }catch{return false}
 stop();release();match.reset();log=[];result=null;games=[];listed=false;legacy=false;lesson=null;
 Object.assign(prefs,clean);loadPuzzle();
 $('party').replaceChildren();$('captureNotice').textContent='';
 notice=['Fresh start!','Your games and stars are cleared. Let’s play!'];
 render();
 return true;
}
function historyView(page='list'){
 if($('journal'))return;
 release();stop();controls();boardView();
 showHistory({games,page,arrow,levels,names,mode:prefs.mode,erase:eraseHistory,
  hasBoard:!!log.length,starCount:prefs.solved.length,
  coach:(moves,game)=>coachFromMatch(moves,game.mode==='pip'?game.side:null),
  close:(after)=>{
   const resume=legacy;
   legacy=false;render();
   if(after)after();
   else if(resume||waiting())runBot();
  }
 });
}
$('gameHistory').onclick=()=>historyView();
const entry=new URLSearchParams(window.location.search).get('history');
if(entry==='reset'||entry==='open'){
 window.history.replaceState(null,'',window.location.pathname);
 historyView(entry==='reset'?'reset':'list');
}else if(legacy)historyView('welcome');
else if(new URLSearchParams(window.location.search).get('coach')==='open'){
 window.history.replaceState(null,'',window.location.pathname);
 render();coachMenu();if(waiting())runBot();
}
else{render();runBot()}

