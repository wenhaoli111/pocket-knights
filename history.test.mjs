import assert from 'node:assert/strict';
import {Chess} from './docs/vendor/chess.js';
import {ending} from './docs/endings.js';
import {freshPrefs,openBook,record,replay,stats,key,previousKey} from './docs/records.js';

const data=new Map();
const storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
const prefs={nickname:'Knight',side:'w',music:true,sound:false,coords:true,muted:false,mode:'pip',level:2,solved:['0-1','1-0'],index:[1,2,0],kind:1,tab:1};
const line=['f3','e5','g4','Qh4#'];
const old=JSON.stringify({prefs,moves:line});
data.set(previousKey,old);
data.set('another-game','untouched');
const a=openBook(storage);
assert(a.legacy);assert.equal(a.games.length,0);
assert.equal(data.get(previousKey),old);
a.write({prefs,moves:a.moves,games:[],listed:false});
assert(!data.has(previousKey));
assert(!openBook(storage).legacy);assert.deepEqual(openBook(storage).moves,line);
const stale=openBook(storage);
const clean=freshPrefs(prefs);
assert.deepEqual(clean.solved,[]);assert.deepEqual(clean.index,[0,0,0]);
assert.equal(clean.nickname,prefs.nickname);assert.equal(clean.sound,false);assert.equal(clean.level,2);
a.write({prefs:clean,moves:[],games:[],listed:false});
assert(stale.stale());assert.throws(()=>stale.write({prefs,moves:line,games:[],listed:false}));
assert.equal(data.get('another-game'),'untouched');
assert(!data.get(key).includes('Qh4'));assert.deepEqual(openBook(storage).games,[]);
const make=(sequence,options={})=>{
 const game=new Chess();
 const log=sequence.map(m=>game.move(m));
 return record({...prefs,...options},log,ending(game));
};
const loss=make(line),win=make(line,{side:'b'}),black=make(line,{mode:'two'});
const draw=make(['Nf3','Nf6','Ng1','Ng8','Nf3','Nf6','Ng1','Ng8']);
const stopped=make(['e4','e5']);
const all=[win,black,draw,stopped,loss];
assert.deepEqual(stats(all,'pip').recent,['loss','draw','win']);
assert.deepEqual(stats(all,'two').recent,['black']);
assert.equal(stats(all,'pip').counts.win,1);
assert.equal(stats(all,'two').counts.loss,0);
assert.equal(stats([...all,...all,...all,...all],'pip').recent.length,10);
a.write({prefs:clean,moves:line,games:all,listed:true});
const loaded=openBook(storage);
assert.deepEqual(loaded.games,all);assert(loaded.listed);
const study=make(['f3','e5','g4','Nc6'],{side:'b'});
const original=JSON.stringify(study);
const {moves,chances}=replay(study);
assert.equal(chances.length,1);assert.equal(chances[0].index,3);
assert.equal(chances[0].move.san,'Qh4#');assert.equal(moves[3].san,'Nc6');
assert.equal(JSON.stringify(study),original);
assert.equal(replay({...study,side:'w'}).chances.length,0);
assert.equal(replay(win).chances.length,0);
for(const seq of [
 ['e4','a6','e5','d5','exd6'],
 ['e4','e5','Nf3','Nc6','Bc4','Nf6','O-O'],
 ['a4','h5','a5','h4','a6','h3','axb7','hxg2','bxa8=Q']
]){
 const check=new Chess();seq.forEach(m=>check.move(m));
 assert.equal(replay(make(seq)).moves.at(-1).after,check.fen());
}
console.log('Legacy migration, scoped reset, stale tabs, scorecards, replay, missed mates and special moves passed.');
