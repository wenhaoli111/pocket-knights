// Run the real service worker event handlers against a memory cache at a Pages-like path.
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const site='https://example.test/pocket-knights/';
const read=x=>readFileSync(new URL('docs/'+x,import.meta.url));
const list=readdirSync(new URL('docs/',import.meta.url),{recursive:true})
  .filter(f=>/\.(?:js|html|css|mp3|png|webmanifest|woff2|webp)$/.test(f)&&f!=='sw.js'&&!f.startsWith('star-trail/'));
const listeners={},assets=new Map();
let online=true,claimed=false;
const cache={
 async addAll(rs){
   assert(online);
   for(const request of rs){
     assert(request.url.startsWith(site));
     assets.set(request.url,read(request.url.slice(site.length)));
   }
 },
 async match(key){return assets.get(key)},
 async keys(){return Array.from(assets.keys(),url=>({url}))}
};
const namespaces=new Set(['other-app','pocket-knights@/pocket-knights/:0','pocket-knights@/other/:1']);
const env={
 URL,Request,
 caches:{
  async open(key){namespaces.add(key);return cache},
  async keys(){return Array.from(namespaces)},
  async delete(key){namespaces.delete(key)}
 },
 self:{
  registration:{scope:site},clients:{claim:async()=>{claimed=true}},
  skipWaiting:async()=>{},addEventListener:(type,fn)=>{listeners[type]=fn}
 },
 fetch:async()=>{throw new Error('Network unavailable')}
};
runInNewContext(read('sw.js').toString(),env);
function dispatch(type,fields={}){
 let result;
 listeners[type]({waitUntil:p=>result=p,respondWith:p=>result=p,...fields});
 return result;
}
async function ready(){
 let answer;
 await dispatch('message',{data:'verify-game',ports:[{postMessage:v=>answer=v}]});
 return answer;
}
await dispatch('install');
await dispatch('activate');
assert(claimed);
assert(!namespaces.has('pocket-knights@/pocket-knights/:0'));
assert(namespaces.has('other-app')&&namespaces.has('pocket-knights@/other/:1'));
assert(await ready());
online=false;
const load=(s,method='GET')=>dispatch('fetch',{request:new Request(new URL(s,site),{method})});
for(const file of list)assert.deepEqual(await load(file),read(file));
assert.deepEqual(await load('./'),read('index.html'));
assert.deepEqual(await load('./?via=homescreen'),read('index.html'));
assert.equal(load('../another-site/'),undefined);
assert.equal(load('https://other.test/pocket-knights/app.js'),undefined);
assert.equal(load('index.html','POST'),undefined);
assert.equal(load('unknown.js'),undefined);
assert.equal(load('star-trail/'),undefined);
assets.delete(site+'think.js');
assert.equal(await ready(),false);
console.log('Offline simulation passed for home screen and all '+list.length+' assets. Missing asset detected. Adjacent sites untouched.');
