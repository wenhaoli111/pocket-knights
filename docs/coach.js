import {Chess} from './vendor/chess.js';
import {answers,winningMove} from './strategy.js';
import {puzzles} from './puzzles.js';

export const skills=[
 {title:'Spot loose pieces',short:'Loose pieces',description:'Look for a piece you can take safely.',icon:'hint'},
 {title:'Get out of check',short:'Escape check',description:'Move, block, or take the attacker.',icon:'shield'},
 {title:'Finish with checkmate',short:'Checkmate',description:'Give check and close every escape.',icon:'crown'}
];
export const names={k:'king',q:'queen',r:'rook',b:'bishop',n:'knight',p:'pawn'};
const checkPositions=[
 ['4r2k/8/8/8/8/8/8/4K3 w - - 0 1','move','A rook is checking your king. Move the king to a safe square.'],
 ['4r2k/8/8/8/8/8/8/4KB2 w - - 0 1','block','Use your bishop to block the rook’s check.'],
 ['7k/8/8/8/8/8/3Qr3/4K3 w - - 0 1','take','The rook is giving check. Take it to save your king.'],
 ['k3r3/8/8/8/8/8/5R2/4K3 w - - 0 1','block','Put your rook between the king and the checking rook.'],
 ['k7/8/8/8/8/5n2/6P1/4K3 w - - 0 1','take','A knight’s check can’t be blocked. Can you take it?'],
 ['4k3/8/8/1B6/8/8/8/4R2K b - - 0 1','move','You’re Black. A bishop and a rook both give check. Find a safe square for your king.']
];
const courses=[puzzles[0].slice(0,6),checkPositions,[0,9,11,10,13,17].map(i=>puzzles[2][i])];
const values={p:1,n:3,b:3,r:5,q:9,k:0};
const other=c=>c==='w'?'b':'w';
const capped=s=>s[0].toUpperCase()+s.slice(1);
const same=(a,b)=>a.from===b.from&&a.to===b.to&&a.promotion===b.promotion;
export const solves=(trial,move)=>trial.moves.some(answer=>same(answer,move));
export const courseSize=i=>courses[i].length;
export const nextPractice=(progress,skill)=>courses[skill].findIndex((_,i)=>!progress.done.includes(skill+'-'+i));
export const cleanProgress=()=>({done:[],reviewed:[[],[],[]]});

function makeTrial(skill,fen,moves,intro,clue,task,details={}){
 if(!moves.length)return null;
 return {skill,fen,moves,intro,clue,task,...details};
}
function mateTrial(fen,intro,details){
 const game=new Chess(fen);
 return makeTrial(2,fen,answers(game,2),intro,'Look for a check. Which move covers every escape?','mate',details);
}
function checkReplies(game,way){
 const king=game.findPiece({color:game.turn(),type:'k'})[0];
 const sources=game.attackers(king,other(game.turn()));
 return game.moves({verbose:true}).filter(m=>{
  if(way==='move')return m.piece==='k';
  if(way==='take')return !!m.captured&&sources.includes(m.to);
  if(way==='block')return m.piece!=='k'&&!sources.includes(m.to);
  return true;
 });
}
export function practiceTrial(skill,index){
 const target=courses[skill][index];
 if(!target)return null;
 const details={index,id:skill+'-'+index};
 if(skill===0){
  const game=new Chess(target);
  return makeTrial(skill,target,answers(game,0),'Take a piece that can’t be taken back.',
   'Look for an opposing piece that your piece can reach. Check who guards it.','loose',details);
 }
 if(skill===1){
  const [fen,way,intro]=target;
  const clue={move:'Tap the king. Its dots show the squares it can reach safely.',
   block:'Look at the path from the attacker to your king. Can you put a piece in the way?',
   take:'Follow the check back to the attacker. Which of your pieces can take it?'};
  return makeTrial(skill,fen,checkReplies(new Chess(fen),way),intro,clue[way],way,details);
 }
 return mateTrial(target,'Give checkmate in one move.',details);
}
function offerRetry(fen,trial){
 if(trial)trial.reviewKey=fen.split(' ').slice(0,4).join(' ');
 return trial;
}
function matingSetup(moves){
 return moves.filter(move=>{
  const opponent=new Chess(move.after);
  if(opponent.board().flat().some(p=>p?.color===opponent.turn()&&p.type!=='k'))return false;
  const replies=opponent.moves({verbose:true});
  return replies.length>0&&replies.every(reply=>winningMove(new Chess(reply.after)));
 });
}
export function finishLesson(move){
 const reply=new Chess(move.after).moves({verbose:true})[0];
 if(!reply)return null;
 const trial=mateTrial(reply.after,'The king moved to '+reply.to+'. Give checkmate now.');
 return trial?{reply,trial}:null;
}
function noTakeBack(after,reply){
 const board=new Chess(after);
 return !board.moves({verbose:true}).some(m=>m.to===reply.to&&m.captured);
}
// Calculate one immediate, unanswered capture. Use that concrete threat to
// suggest a safer move, without grading a child's whole game.
function riskyCaptures(m,minimum){
 const board=new Chess(m.after);
 if(board.isStalemate())return true;
 for(const reply of board.moves({verbose:true})){
  if(!reply.captured||values[reply.captured]<minimum)continue;
  if(noTakeBack(reply.after,reply))return true;
 }
 return false;
}
function savePiece(move,reply){
 if(!reply?.captured||values[reply.captured]<3||move.captured||!noTakeBack(reply.after,reply))return null;
 const original=move.to===reply.to?move.from:reply.to;
 const game=new Chess(move.before);
 const piece=game.get(original);
 if(!piece||piece.color!==move.color||piece.type!==reply.captured)return null;
 const candidates=game.moves({verbose:true}).filter(m=>
  !same(m,move)&&!riskyCaptures(m,values[reply.captured])
 );
 const threatened=names[piece.type];
 const attacker=names[reply.piece];
 return makeTrial(0,move.before,candidates,
  'After your move, the '+attacker+' took your '+threatened+' on '+reply.to+'. Find a way to keep your pieces safe.',
  'Look at your '+threatened+' on '+original+'. Move it, protect it, or remove the threat.','save',{marker:original});
}
export function reviewTrial(log,player){
 const last=log.at(-1);
 if(!last)return null;
 const yourTurn=move=>!player||move.color===player;
 if(yourTurn(last)&&new Chess(last.after).isStalemate()){
  const board=new Chess(last.before);
  const mate=mateTrial(last.before,'Your move ended in stalemate. This time, give checkmate.');
  if(mate)return offerRetry(last.before,mate);
  const alternatives=board.moves({verbose:true}).filter(m=>!new Chess(m.after).isDraw());
  const setup=matingSetup(alternatives);
  if(setup.length)return offerRetry(last.before,makeTrial(2,last.before,setup,
   'The king was safe and had nowhere to go. Set up checkmate on your next turn.',
   'Leave the king one safe move. Aim your strongest piece so it can give checkmate afterward.','setup'));
  const checks=alternatives.filter(m=>m.san.endsWith('+'));
  return offerRetry(last.before,makeTrial(2,last.before,checks.length?checks:alternatives,
   'The other king had no moves and was safe. '+(checks.length?'Can you give check instead?':'Find a move that keeps the game going.'),
   checks.length?'Look for a clear path for one of your pieces to attack the king.':'Leave the other king room to move, or give check.',
   checks.length?'give-check':'keep-playing'));
 }
 // Keep the review quick on tablets. Prefer recent positions and a sure mate in one.
 const start=Math.max(0,log.length-64);
 for(let i=log.length-1;i>=start;i--){
  const move=log[i];
  if(!yourTurn(move)||move.san.endsWith('#'))continue;
  if(winningMove(new Chess(move.before))){
   return offerRetry(move.before,mateTrial(move.before,'You had a chance to win here. Find checkmate in one move.'));
  }
 }
 for(let i=log.length-2;i>=Math.max(0,log.length-18);i--){
  if(!yourTurn(log[i]))continue;
  const trial=savePiece(log[i],log[i+1]);
  if(trial)return offerRetry(log[i].before,trial);
 }
 if(yourTurn(last)&&last.san.endsWith('#')){
  return offerRetry(last.before,mateTrial(last.before,'You found checkmate! Can you play the winning move again?'));
 }
 for(let i=log.length-1;i>=start;i--){
  const move=log[i];
  if(!yourTurn(move))continue;
  const board=new Chess(move.before);
  if(!board.isCheck())continue;
  return offerRetry(move.before,makeTrial(1,move.before,checkReplies(board),'Your king was in check here. Find a safe reply.',
   'Try moving your king, blocking the attack, or taking the attacker.','escape'));
 }
 return null;
}
export function coachFeedback(trial,move,correct){
 if(correct){
  if(trial.task==='mate')return 'Checkmate! The king is in check and has no escape.';
  if(trial.task==='loose')return 'You took a '+names[move.captured]+' safely. No piece can take yours back.';
  if(trial.task==='save')return 'Your opponent has no free capture of a piece that valuable after this move.';
  if(trial.task==='give-check')return 'Check! Now the other player needs to make the king safe.';
  if(trial.task==='keep-playing')return 'The other side can still move. The game goes on!';
  if(trial.task==='block')return 'You put your '+names[move.piece]+' in the way. The king is safe.';
  if(trial.task==='take')return 'You took the attacker. The king is safe.';
  return 'Your king is safe from check.';
 }
 if(trial.task==='mate'){
  return move.san.endsWith('+')?'That’s check! The king can still escape. Look for the move that closes every way out.':
   'Find a move that attacks the king and leaves it with no escape.';
 }
 if(trial.task==='loose')return move.captured?'Look again. That piece is guarded.':'Look for a piece you can take safely.';
 if(trial.task==='save')return 'Look once more at the pieces your opponent could take for free.';
 if(trial.task==='give-check'||trial.task==='keep-playing'){
  return new Chess(move.after).isStalemate()?'The king is safe and has no legal move. That’s still stalemate.':trial.clue;
 }
 if(trial.task==='setup')return 'Look for a move that leaves the king one escape and gets your pieces ready for checkmate.';
 return 'Your king is safe. For this challenge, try to '+(trial.task==='take'?'capture the attacker.':trial.task==='block'?'block the check.':'move the king.');
}
export function coachHint(trial,move){
 const action=move.captured?'Take on '+move.to+' with the '+names[move.piece]+'.':
  capped(names[move.piece])+' to '+move.to+'.';
 return trial.task==='mate'?action+' Check the king’s escape squares.':action;
}
