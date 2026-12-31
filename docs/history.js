import {Chess,SQUARES} from './vendor/chess.js';
import {icon,piece} from './art.js';
import {stats,replay} from './records.js';

const labels={win:'Win',loss:'Loss',draw:'Draw',unfinished:'Unfinished',white:'White wins',black:'Black wins'};
const side=c=>c==='w'?'White':'Black';
const date=new Intl.DateTimeFormat(undefined,{month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit'});
const button=(id,label,symbol)=>'<button id="'+id+'" aria-label="'+label+'" title="'+label+'">'+icon(symbol)+'</button>';

export function showHistory({games,page,arrow,levels,names,mode,hasBoard,starCount,erase,coach,close}){
 const dialog=document.createElement('dialog');
 dialog.id='journal';dialog.setAttribute('aria-labelledby','journalTitle');
 document.body.append(dialog);
 const $=id=>dialog.querySelector('#'+id);
 let timer=null,after,filter=games[0]?.mode==='two'?'two':games.length?'pip':mode;
 const exit=()=>dialog.close();
 const pause=()=>{
  clearInterval(timer);timer=null;
  if($('auto')){
   $('auto').innerHTML=icon('watch');
   $('auto').setAttribute('aria-label','Play replay');$('auto').title='Play replay';
  }
 };
 dialog.addEventListener('close',()=>{pause();dialog.remove();close(after)},{once:true});
 function frame(title,body,back){
  pause();
  dialog.innerHTML='<div class="journalHead">'+(back?button('toList','Back to games','back'):'<span></span>')+
   '<h2 id="journalTitle">'+title+'</h2>'+button('hideHistory','Close','close')+'</div>'+body;
  $('hideHistory').onclick=exit;
  if(back)$('toList').onclick=list;
  dialog.scrollTop=0;
  if(dialog.open)$('hideHistory').focus({preventScroll:true});
 }
 function reset(welcome=false){
  const cancel=welcome||page==='reset'?'Keep my game':'Cancel';
  const summary=games.length+(games.length===1?' saved game':' saved games')+' · '+
    starCount+(starCount===1?' star':' stars')+' · '+(hasBoard?'Board in use':'New board');
  frame(welcome?'Start fresh?':'Erase all history?',
   '<div class="resetPanel">'+icon('history')+
   (welcome?'<p>Your new game history starts empty. You can keep your board and stars or start fresh.</p>':'')+
   '<div class="resetCount"></div>'+
   '<p><strong>Erase &amp; start fresh</strong> permanently clears this board, saved games, puzzle stars and practice progress here. Your nickname and settings stay.</p>'+
   '<p id="failedReset" role="alert" hidden>Couldn’t clear the saved data. Check storage and reopen the game.</p>'+
   '<button id="keepGame" class="btn plain">'+cancel+'</button>'+
   '<button id="eraseConfirm" class="btn eraseConfirm">Erase &amp; start fresh</button></div>');
  dialog.querySelector('.resetCount').textContent=summary;
  $('keepGame').onclick=welcome||page==='reset'?exit:list;
  $('eraseConfirm').onclick=()=>{
   if(erase())exit();
   else $('failedReset').hidden=false;
  };
 }
 function list(){
  const pip=filter==='pip',entries=games.filter(g=>g.mode===filter);
  const kinds=pip?['win','draw','loss']:['white','draw','black'];
  const {counts,recent}=stats(games,filter);
  const score=kinds.map((k,i)=>'<div class="'+k+'"><b>'+counts[k]+'</b>'+
   (pip?['Wins','Draws','Losses'][i]:['White wins','Draws','Black wins'][i])+'</div>').join('');
  const trend=recent.length?'<div class="streak"><span>Latest</span>'+recent.map(k=>'<i class="'+k+'" title="'+labels[k]+'" aria-label="'+labels[k]+'">'+
   (k==='draw'?'½':labels[k][0])+'</i>').join('')+'</div>':'';
  frame('Game history',
   '<div class="players"><button id="pipGames" aria-pressed="'+pip+'">'+icon('game')+'Vs Pip</button>'+
   '<button id="twoGames" aria-pressed="'+!pip+'">'+icon('players')+'Two players</button></div>'+
   '<div class="scores">'+score+'</div>'+trend+
   '<div id="matches"></div><div class="historyFoot">Saved on this device'+
   '<button id="clearHistory">Erase all history</button></div>');
  $('pipGames').onclick=()=>{filter='pip';list()};
  $('twoGames').onclick=()=>{filter='two';list()};
  $('clearHistory').onclick=()=>reset();
  if(!entries.length){
   $('matches').innerHTML='<div class="emptyBook"><img src="pip.webp" alt=""><strong>No games yet</strong>'+
    '<p>'+(pip?'Play a game with Pip':'Play a two-player game')+' to watch it here.</p></div>';
   return;
  }
  let rows=0;
  function more(){
   $('older')?.remove();
   for(const game of entries.slice(rows,rows+15)){
    const row=document.createElement('button');
    row.className='matchRow';
    const label=Object.hasOwn(labels,game.outcome)?game.outcome:'unfinished';
    const moves=Math.ceil(game.moves.length/2);
    row.innerHTML='<strong class="'+label+'">'+labels[label]+'</strong><span><b></b><small></small></span>'+icon('forward');
    row.querySelector('b').textContent=(pip?side(game.side)+' · '+levels[game.level]:'Two players')+' · '+moves+(moves===1?' move':' moves');
    row.querySelector('small').textContent=date.format(new Date(game.date));
    row.onclick=()=>{
     try{watch(game)}
     catch{frame('Replay unavailable','<p>This game couldn’t be read. Your other games are safe.</p>',true)}
    };
    $('matches').append(row);rows++;
   }
   if(rows<entries.length){
    const older=document.createElement('button');
    older.id='older';older.textContent='Show older games';older.onclick=more;
    $('matches').append(older);
   }
  }
  more();
 }
 function watch(game){
  const {moves,chances}=replay(game);
  const flip=game.side==='b',order=flip?[...SQUARES].reverse():SQUARES;
  let pos=moves.length,which=0;
  frame('Game replay',
   '<div class="watch">'+
   '<div id="reviewInfo"></div><div id="miniBoard" role="img" aria-label="Game position"></div>'+
   '<div id="moveNote" aria-live="polite"></div>'+
   '<div class="scrub"><input id="moveRange" aria-label="Replay position" type="range" min="0" max="'+moves.length+'"><span id="moveIndex"></span></div>'+
   '<div class="watchActions">'+button('startPos','Starting position','history')+button('prevMove','Previous move','back')+
   button('auto','Play replay','watch')+button('nextMove','Next move','forward')+button('endPos','Final position','flag')+'</div>'+
   (chances.length?'<button id="chance">'+icon('hint')+'<span>Show a missed checkmate</span></button>':'')+
   (coach?'<button id="coachReplay" class="btn plain">'+icon('shield')+'Practice with Pip</button>':'')+
   '</div>',true);
  $('reviewInfo').textContent=labels[game.outcome]+' · '+(game.mode==='pip'?'Pip '+levels[game.level]:'Two players')+' · '+date.format(new Date(game.date));
  function draw(index,idea){
   pos=Math.min(moves.length,Math.max(0,index));
   const last=moves[pos-1],board=new Chess(last?.after||moves[0].before);
   const check=board.isCheck()?board.findPiece({type:'k',color:board.turn()})[0]:null;
   const focus=idea||last;
   const slots=order.map((s,i)=>{
    const p=board.get(s);
    const cls='square'+(((i>>3)+i)%2?' dark':'')+(focus&&(s===focus.from||s===focus.to)?' last':'')+(s===check?' check':'');
    return '<div class="'+cls+'">'+(i%8?'':'<span class="rank">'+s[1]+'</span>')+
     (i>=56?'<span class="file">'+s[0]+'</span>':'')+(p?piece(p.color,p.type):'')+'</div>';
   });
   if(idea)slots.push('<svg class="mateArrow" viewBox="0 0 800 800">'+arrow(idea.from,idea.to,'#008878',flip)+'</svg>');
   $('miniBoard').innerHTML=slots.join('');
   let message='Starting position';
   if(focus){
    const route=names[focus.piece]+' '+focus.from+' → '+focus.to+(focus.promotion?' = '+names[focus.promotion]:'');
    message=side(focus.color)+(idea?' can mate! Move the ':' · ')+route;
    if(!idea)message+=' · '+focus.san+(pos===moves.length&&game.detail!=='Unfinished'?' · '+game.detail:'');
   }
   $('moveNote').textContent=message;
   $('miniBoard').setAttribute('aria-label',message);
   $('moveIndex').textContent=pos+' / '+moves.length;
   $('moveRange').value=pos;
   $('startPos').disabled=$('prevMove').disabled=pos===0;
   $('endPos').disabled=$('nextMove').disabled=pos===moves.length;
   if(pos===moves.length)pause();
  }
  const seek=n=>{pause();draw(n)};
  $('moveRange').oninput=e=>seek(+e.target.value);
  $('startPos').onclick=()=>seek(0);
  $('prevMove').onclick=()=>seek(pos-1);
  $('nextMove').onclick=()=>seek(pos+1);
  $('endPos').onclick=()=>seek(moves.length);
  $('auto').onclick=()=>{
   if(timer!==null)return pause();
   draw(pos===moves.length?0:pos);
   $('auto').innerHTML=icon('pause');$('auto').setAttribute('aria-label','Pause replay');$('auto').title='Pause replay';
   timer=setInterval(()=>draw(pos+1),1050);
  };
  if(chances.length)$('chance').onclick=()=>{
   pause();
   const {index,move}=chances[which];draw(index,move);
   which=(which+1)%chances.length;
   $('chance').querySelector('span').textContent=chances.length>1?'Next missed mate ('+(which+1)+' of '+chances.length+')':'Show missed mate';
  };
  if(coach)$('coachReplay').onclick=()=>{after=()=>coach(moves,game);exit()};
  draw(pos);
 }
 if(page==='welcome'||page==='reset')reset(page==='welcome');
 else list();
 dialog.showModal();
}
