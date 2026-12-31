import assert from 'node:assert/strict';
import {Chess} from './docs/vendor/chess.js';
import {puzzles} from './docs/puzzles.js';
import {suggest,answers} from './docs/strategy.js';
import {ending,stalemateWarning} from './docs/endings.js';
const g=new Chess();
const list=s=>g.moves({square:s,verbose:true}).map(m=>m.to).sort();
assert.deepEqual(list("e2"),["e3","e4"]);
assert.deepEqual(list("g1"),["f3","h3"]);
assert.deepEqual(list("f1"),[]);
assert.throws(()=>g.move({from:'e2',to:'e5'}));
g.load('4r2k/8/8/8/8/8/4R3/4K3 w - - 0 1');
assert.deepEqual(list("e2"),['e3','e4','e5','e6','e7','e8']);
g.load('4r2k/8/8/8/8/8/8/4K3 w - - 0 1');
assert(g.isCheck());assert(!list('e1').includes('e2'));
g.load('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
assert(list('e1').includes('c1')&&list('e1').includes('g1'));
g.load('r3kr2/8/8/8/8/8/8/R3K2R w KQq - 0 1');
assert(!list('e1').includes('g1'));
g.reset();for(const m of ['e4','a6','e5','d5'])g.move(m);
assert(g.move('exd6').isEnPassant());
g.load('7k/P7/8/8/8/8/8/K7 w - - 0 1');assert.equal(list('a7').length,4);
g.reset();for(const m of ['f3','e5','g4','Qh4#'])g.move(m);
assert(g.isCheckmate());assert.equal(suggest(g.fen()),null);
g.load('7k/5K2/6Q1/8/8/8/8/8 b - - 0 1');assert(g.isStalemate());
g.reset();for(const m of ['Nf3','Nf6','Ng1','Ng8','Nf3','Nf6','Ng1','Ng8'])g.move(m);
assert(g.isThreefoldRepetition());g.undo();assert(!g.isGameOver());
console.log('Passed legal board highlights, blocked pieces, pins, check, castling, en passant, promotions, mate, stalemate and repetition.');
for(const [fen,draw,king,line] of [
 ['8/Q1P5/8/4P2k/2P4N/6P1/8/R1B1KB2 w - - 0 1','c8=Q','h5',['Be2#']],
 ['8/2P5/8/4P3/2P4N/4Q1Pk/4B3/R1B1K3 w - - 0 1','Qg1','h3',['Qf3','Kh2','Qg2#']]
]){
 g.load(fen);
 const move=g.moves({verbose:true}).find(m=>m.san===draw);
 assert.deepEqual(stalemateWarning(move),{side:'b',king});
 assert.equal(g.fen(),fen);
 assert.deepEqual(g.history(),[]);
 g.move(move);
 const result=ending(g);
 assert.equal(result.king,king);assert.equal(result.winner,null);
 assert.deepEqual(result.checks,[]);assert.equal(result.exits.size,5);
 for(const exit of result.exits.values())assert(exit.attackers.length);
 assert.deepEqual(g.moves(),[]);assert.equal(g.undo().san,draw);
 assert.equal(g.fen(),fen);assert.equal(ending(g),null);
 for(const san of line){
  if(g.turn()==='b')assert.deepEqual(g.moves(),[san]);
  const next=g.move(suggest(g.fen(),2,1));
  assert.equal(next.san,san);
  assert.equal(stalemateWarning(next),null);
 }
 assert(g.isCheckmate());assert.equal(ending(g).winner,'w');
 assert.deepEqual(ending(g).checks,[line.length===1?'e2':'g2']);
}
g.load('7k/P7/8/8/8/8/8/1QQ1K3 w - - 0 1');
assert.equal(stalemateWarning(g.move('a8=Q+')),null);
assert.equal(g.findPiece({color:'w',type:'q'}).length,3);
assert.equal(ending(g),null);assert.equal(g.move('Kg7').san,'Kg7');
g.reset();for(const m of ['f3','e5','g4','Qh4#'])g.move(m);
assert.equal(ending(g).exits.get('e2').blocker,'p');
assert.equal(ending(g).winner,'b');
g.load('7k/6Q1/5K2/8/8/8/8/8 b - - 0 1');
assert.deepEqual(ending(g).exits.get('g7').attackers,['f6']);
g.load('8/8/8/8/8/5K2/7k/R6R b - - 0 1');
assert.deepEqual(ending(g).exits.get('h3').attackers,['h1']);
console.log('Passed stalemate previews, takebacks, mate hints, a third queen, blockers and attacks through a vacated square.');
assert.equal(new Set(puzzles.flat()).size,60);
for(const [k,pack] of puzzles.entries()){
 assert.equal(pack.length,20);
 for(const fen of pack){
  const board=new Chess(fen);const sol=answers(board,k);
  assert.equal(sol.length,1);assert.equal(board.fen(),fen);
  const made=board.move(sol[0]);
  if(k===0){assert(made.captured);assert(!board.moves({verbose:true}).some(r=>r.to===made.to))}
  if(k===1){
   assert(board.isCheck()&&!board.isCheckmate());
   for(const reply of board.moves({verbose:true})){
     assert.equal(reply.piece,'k');
     board.move(reply);assert(board.moves({verbose:true}).some(m=>m.from===made.to&&['q','r'].includes(m.captured)));board.undo();
   }
  }
  if(k===2)assert(board.isCheckmate());
 }
}
console.log('All 60 puzzles have one verified solution.');
for(const level of [0,1,2]){
 g.reset();
 for(let i=0;i<12&&!g.isGameOver();i++)g.move(suggest(g.fen(),level,180));
 console.log('Level',level,'legal choices',g.history().join(' '));
}

