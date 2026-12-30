import assert from 'node:assert/strict';
import {Chess} from './docs/vendor/chess.js';
import {puzzles} from './docs/puzzles.js';
import {suggest,answers} from './docs/strategy.js';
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

