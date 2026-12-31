import {Chess,SQUARES} from './vendor/chess.js';

// Preview the exact move, including the chosen promotion, without disturbing
// the played game's history, repetition counts or saved position.
export function stalemateWarning(move){
 const next=new Chess(move.after);
 if(!next.isStalemate())return null;
 return {side:next.turn(),king:next.findPiece({type:'k',color:next.turn()})[0]};
}

export function ending(game){
 if(!game.isGameOver())return null;
 const side=game.turn(),opponent=side==='w'?'b':'w';
 if(!game.isCheckmate()&&!game.isStalemate()){
  const reason=game.isThreefoldRepetition()?'The same position came up three times.':
   game.isInsufficientMaterial()?'Neither side has enough pieces to checkmate.':
   'Fifty moves each without a pawn move or capture.';
  return {reason};
 }
 const king=game.findPiece({type:'k',color:side})[0];
 const checks=game.attackers(king,opponent);
 const exits=new Map();
 // Vacating the king's square can open a line through it for a sliding piece.
 const board=new Chess(game.fen());
 board.remove(king);
 for(const s of SQUARES){
  if(s===king||Math.abs(s.charCodeAt(0)-king.charCodeAt(0))>1||Math.abs(s[1]-king[1])>1)continue;
  const piece=board.get(s);
  exits.set(s,piece?.color===side?{blocker:piece.type}:{attackers:board.attackers(s,opponent)});
 }
 return {side,king,checks,exits,winner:checks.length?opponent:null};
}
