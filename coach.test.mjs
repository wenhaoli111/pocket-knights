import assert from 'node:assert/strict';
import {Chess} from './docs/vendor/chess.js';
import {skills,courseSize,practiceTrial,reviewTrial,finishLesson,solves,coachFeedback,nextPractice,cleanProgress} from './docs/coach.js';
import {freshPrefs,openBook,key} from './docs/records.js';

for(const [i] of skills.entries()){
 const progress=cleanProgress();
 const unique=new Set();
 for(let n=0;n<courseSize(i);n++){
  assert.equal(nextPractice(progress,i),n);
  const trial=practiceTrial(i,n),game=new Chess(trial.fen);
  assert(!unique.has(trial.fen));unique.add(trial.fen);
  assert(trial.moves.length>0);
  for(const move of trial.moves){
   assert(solves(trial,move));
   game.move(move);
   const piece=move.piece;
   if(i===0){
    assert(move.captured);
    assert(!game.isAttacked(move.to,game.turn()));
   }
   if(i===1){
    const prior=new Chess(move.before);
    assert(prior.isCheck());
    assert(!game.isAttacked(prior.findPiece({type:'k',color:move.color})[0]===move.from?move.to:prior.findPiece({type:'k',color:move.color})[0],game.turn()));
    if(trial.task==='move')assert.equal(piece,'k');
    if(trial.task==='take')assert(move.captured);
    if(trial.task==='block')assert.notEqual(piece,'k');
   }
   if(i===2)assert(game.isCheckmate());
   assert(coachFeedback(trial,move,true));
   game.undo();
  }
  progress.done.push(trial.id);
 }
 assert.equal(nextPractice(progress,i),-1);
}

function play(fen,moves){
 const g=new Chess(fen);
 return {log:moves.map(san=>g.move(san)),g};
}
const promotion=play('8/Q1P5/8/4P2k/2P4N/6P1/8/R1B1KB2 w - - 0 1',['c8=Q']);
const archived=JSON.stringify(promotion.log);
const trap=reviewTrial(promotion.log,'w');
assert.equal(trap.moves[0].san,'Be2#');
assert.equal(trap.task,'mate');
assert.equal(JSON.stringify(promotion.log),archived);
assert.equal(promotion.g.history().at(-1),'c8=Q');
assert(!solves(trap,promotion.log[0]));
const queen=play('8/2P5/8/4P3/2P4N/4Q1Pk/4B3/R1B1K3 w - - 0 1',['Qg1']);
const setup=reviewTrial(queen.log,'w');
assert.equal(setup.task,'setup');
const qf3=setup.moves.find(m=>m.san==='Qf3');
assert(qf3);
const {reply,trial:finish}=finishLesson(qf3);
assert.equal(reply.san,'Kh2');
assert.equal(finish.moves[0].san,'Qg2#');
assert.equal(queen.g.history().at(-1),'Qg1');
const missed=play(undefined,['f3','e5','g4','Nc6']);
assert.equal(reviewTrial(missed.log,'b').moves[0].san,'Qh4#');
assert.equal(reviewTrial(missed.log,'w'),null);
const blunder=play('7k/8/8/8/8/8/r3Q3/7K w - - 0 1',['Kh2','Rxe2+']);
const rescue=reviewTrial(blunder.log,'w');
assert.equal(rescue.task,'save');
assert.equal(rescue.marker,'e2');
assert(rescue.moves.some(m=>m.san==='Qxa2'));
const escape=play('4r2k/8/8/8/8/8/8/4K3 w - - 0 1',['Kd1']);
assert.equal(reviewTrial(escape.log,'w').task,'escape');
const finishWin=play(undefined,['f3','e5','g4','Qh4#']);
assert.equal(reviewTrial(finishWin.log,'b').moves[0].san,'Qh4#');

const data=new Map();
const storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
const old={prefs:{nickname:'P',solved:['0-1']},moves:['e4'],games:[],listed:false};
storage.setItem(key,JSON.stringify(old));
const save=openBook(storage);
const training=cleanProgress();
training.done.push('0-0');training.reviewed[2].push(trap.reviewKey);
save.write({...old,prefs:{...old.prefs,training}});
assert.deepEqual(openBook(storage).prefs.training,training);
assert.deepEqual(openBook(storage).moves,['e4']);
assert.deepEqual(freshPrefs(openBook(storage).prefs).training,cleanProgress());
console.log('Verified 18 exercises, alternate legal answers, both stalemate reviews, saved-piece feedback and practice storage.');
