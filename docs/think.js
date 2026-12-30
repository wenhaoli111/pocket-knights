import {suggest} from './strategy.js';
self.onmessage=({data:{fen,level}})=>self.postMessage(suggest(fen,level));
