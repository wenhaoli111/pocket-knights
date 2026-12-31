import {Chess} from './vendor/chess.js';
import {winningMove} from './strategy.js';
import {cleanProgress} from './coach.js';

export const key='pocket-knights-v2';
export const previousKey='pocket-knights-v1';
export function freshPrefs(prefs){
 const {nickname,music,muted,sound,coords,mode,side,level,flip}=prefs;
 return {nickname,music,muted,sound,coords,mode,side,level,flip,tab:0,kind:0,solved:[],index:[0,0,0],training:cleanProgress()};
}

// Keep the board and archive in one write. A stale tab must never restore
// games that another tab erased, even when returning from the back cache.
export function openBook(storage){
 let last=storage.getItem(key);
 const old=last===null?storage.getItem(previousKey):null;
 const data=JSON.parse(last??old??'{}');
 const {prefs={},moves=[],games=[],listed=false}=data;
 if(!Array.isArray(moves)||!Array.isArray(games))throw Error('Invalid save');
 const legacy=!!old&&!!(moves.length||prefs.solved?.length||prefs.index?.some(Boolean));
 return {
  prefs,moves,games,listed,legacy,
  stale:()=>storage.getItem(key)!==last,
  write(state){
   if(this.stale())throw Error('A different tab has updated this game.');
   const next=JSON.stringify(state);
   if(next!==last){storage.setItem(key,next);last=next}
   if(storage.getItem(previousKey)!==null)storage.removeItem(previousKey);
  }
 };
}

export function record(prefs,log,result){
 const outcome=!result?'unfinished':!result.winner?'draw':
  prefs.mode==='two'?result.winner=== 'w'?'white':'black':result.winner===prefs.side?'win':'loss';
 return {
  date:Date.now(),mode:prefs.mode,level:prefs.level,
  side:prefs.mode==='two'?(prefs.flip?'b':'w'):prefs.side,
  outcome,moves:log.map(m=>m.san),
  detail:!result?'Unfinished':result.winner?'Checkmate':result.reason||'Stalemate'
 };
}
export function stats(games,mode){
 const counts={win:0,loss:0,draw:0,white:0,black:0};
 const recent=[];
 for(const game of games){
  if(game.mode!==mode||!Object.hasOwn(counts,game.outcome))continue;
  counts[game.outcome]++;
  if(recent.length<10)recent.push(game.outcome);
 }
 return {counts,recent:recent.reverse()};
}

// Analyse only the game opened for replay, never the live position.
export function replay(game){
 const board=new Chess(),moves=[],chances=[];
 for(const san of game.moves){
  const player=game.mode==='two'||game.side===board.turn();
  if(player&&!san.endsWith('#')){
   const win=winningMove(board);
   if(win){
    const move=board.move(win);board.undo();
    chances.push({index:moves.length,move});
   }
  }
  moves.push(board.move(san));
 }
 return {moves,chances};
}
