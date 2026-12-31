import {Chess} from './vendor/chess.js';
const value={p:100,n:320,b:335,r:500,q:905,k:0};
const square=i=>'abcdefgh'[i&7]+(8-(i>>4));
const simple=m=>({from:square(m.from),to:square(m.to),...(m.promotion?{promotion:m.promotion}:{})});
const priority=m=> (m.promotion?value[m.promotion]:0)+(m.captured?5000+value[m.captured]*8-value[m.piece]:0)+(m.flags&96?60:0);
function evaluate(g){
  let score=0;
  for(let i=0;i<120;i++){
    if(i&8){i+=7;continue}
    const p=g._board[i];if(!p)continue;
    const x=i&7,y=i>>4, dist=Math.abs(x-3.5)+Math.abs(y-3.5), advance=p.color==='w'?7-y:y;
    let v=value[p.type];
    switch(p.type){
      case 'p': v+=advance*7+(7-dist)*4+((x===3||x===4)&&advance>1?14:0)+(advance===6?50:0);break;
      case 'n': v+=29-dist*9-(advance===0?12:0);break;
      case 'b': v+=20-dist*4-(advance===0?14:0);break;
      case 'r': v+=advance===6?21:0;break;
      case 'q': v+=6-dist;break;
      case 'k': v+=advance===0&&(x===6||x===2)?42:(advance>1?-24:0);break;
    }
    score+=p.color==='w'?v:-v;
  }
  return g.turn()==='w'?score:-score;
}
// chess.js 1.4.0 supplies legal moves in 0x88 coordinates. Use its make/unmake
// interface for search, avoiding notation conversion and history cloning on every node.
function mateInOne(g,moves){
  return moves.find(m=>{
    g._makeMove(m);
    const mates=g.isCheckmate();
    g._undoMove();
    return mates;
  });
}
export function winningMove(game){
  const m=mateInOne(game,game._moves());
  return m?simple(m):null;
}
// A lone king has at most eight replies. Check short forced wins here before
// the timed evaluation so a slower device can give the same finishing hint.
function finishAgainstKing(g,moves){
  return mateInOne(g,moves)||moves.find(m=>{
    g._makeMove(m);
    const replies=g._moves();
    const forced=replies.length>0&&replies.every(reply=>{
      g._makeMove(reply);
      const mate=mateInOne(g,g._moves());
      g._undoMove();
      return mate;
    });
    g._undoMove();
    return forced;
  });
}
export function suggest(fen,level=2,budget=620){
  const g=new Chess(fen), all=g._moves();
  if(!all.length)return null;
  if(level===2&&!g._board.some(p=>p&&p.color!==g.turn()&&p.type!=='k')){
    const win=finishAgainstKing(g,all);
    if(win)return simple(win);
  }
  const deadline=performance.now()+budget;
  let nodes=0,expired=false;
  function search(depth,alpha,beta,ply){
    if((++nodes&127)===0&&performance.now()>deadline){expired=true;return 0}
    if(depth<=0){
      if(g.isCheck()&&!g._moves().length)return -90000+ply;
      return evaluate(g)-(g.isCheck()?18:0);
    }
    const moves=g._moves();
    if(!moves.length)return g.isCheck()?-90000+ply:0;
    moves.sort((a,b)=>priority(b)-priority(a));
    let best=-1e6;
    for(const m of moves){
      g._makeMove(m);
      const s=-search(depth-1,-beta,-alpha,ply+1);
      g._undoMove();
      if(expired)return 0;
      best=Math.max(best,s);
      alpha=Math.max(alpha,s);
      if(alpha>=beta)break;
    }
    return best;
  }
  let ranked=all.map(m=>({m,score:priority(m)})).sort((a,b)=>b.score-a.score);
  for(let d=1;d<=[1,2,3][level];d++){
    const batch=[];
    for(const {m} of ranked){
      g._makeMove(m);
      let s=-search(d-1,-1e6,1e6,1);
      if(d===1 && g.isAttacked(square(m.to),g.turn()))s-=Math.min(180,value[m.piece]*.35);
      if(g.isCheckmate())s=90000;
      else if(g.isStalemate()||g.isInsufficientMaterial())s=0;
      g._undoMove();
      if(expired)break;
      batch.push({m,score:s});
    }
    if(expired)break;
    ranked=batch.sort((a,b)=>b.score-a.score);
  }
  if(level===0&&Math.random()<.43)return simple(all[Math.floor(Math.random()*all.length)]);
  // A mate next move is better than taking the scenic route.
  const margin=ranked[0].score>89000?0:[55,26,6][level];
  const choices=ranked.filter(x=>x.score>=ranked[0].score-margin);
  return simple(choices[Math.floor(Math.random()*choices.length)].m);
}

export function answers(game,kind){
  const out=[];
  const king=game.findPiece({type:'k',color:'b'})[0];
  const targets=['q','r'].flatMap(type=>game.findPiece({type,color:'b'}));
  for(const m of game.moves({verbose:true})){
    if(kind===0&&!m.captured)continue;
    if(kind===1&&(m.piece!=='n'||!m.san.includes('+')))continue;
    if(kind===2){if(m.san.includes('#'))out.push(m);continue}
    game.move(m);
    if(!game.isAttacked(m.to,'b')){
      if(kind===0)out.push(m);
      if(kind===1 && game.attackers(king,'w').includes(m.to) && targets.some(s=>s!==m.to&&game.attackers(s,'w').includes(m.to)))out.push(m);
    }
    game.undo();
  }
  return out;
}
