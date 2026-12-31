const drawings={
shield:'<path d="M12 2.2 20 6v5.7c0 4.6-3.5 8-8 10.1-4.5-2.1-8-5.5-8-10.1V6Z" fill="#d2f4df"/><path d="m8.5 12 2.3 2.4 4.6-5"/>',
history:'<path d="M3 10a9 9 0 1 1 1.8 8M3 4v6h6m3-3v5l3 2"/>',
players:'<circle cx="9" cy="8" r="3.7"/><path d="M2 20v-1a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6v1m0-15a3.6 3.6 0 0 1 0 7m2 2c2.5.8 4 2.5 4 6"/>',
forward:'<path d="m9 5 7 7-7 7"/>',
back:'<path d="m15 5-7 7 7 7"/>',
watch:'<path d="m7 4 12 8-12 8Z" fill="currentColor"/>',
pause:'<path d="M8 5v14M16 5v14" stroke-width="5"/>',
game:'<path d="M7.8 5.5h8.4c3 0 4 3.3 4.7 7l.75 4.4c.4 3.2-2.6 4.4-4.65 2l-2.5-3H9.4l-2.5 3c-2.1 2.4-5.1 1.2-4.6-2l.7-4.4c.6-3.7 1.8-7 4.8-7Z"/><path d="M6 10.7h4m-2-2v4m7-1h.1m2.3-2.4h.1"/>',
puzzle:'<path d="M9 4.5H5A1.5 1.5 0 0 0 3.5 6v4a2.7 2.7 0 1 1 0 5v4A1.5 1.5 0 0 0 5 20.5h4a2.7 2.7 0 1 1 5 0h4a1.5 1.5 0 0 0 1.5-1.5v-4a2.7 2.7 0 1 0 0-5V6A1.5 1.5 0 0 0 18 4.5h-4a2.7 2.7 0 1 0-5 0Z"/>',
undo:'<path d="M4 10h10a6 6 0 1 1 0 12h-4M9 5l-5 5 5 5" transform="translate(0 -1.5)"/>',
rotate:'<path d="M3 4v6h6M3.3 10A9 9 0 1 1 5 17"/>',
hint:'<path fill="#fff5ae" d="M9 16.2v-1c0-2.2-4-3.2-4-7a7 6.65 0 1 1 14 0c0 3.8-4 4.8-4 7v1z"/><path d="M10 19.5h4m-3 2.5h2M8.7 8.2A3.5 3.5 0 0 1 12 5"/>',
sound:'<path d="m10.9 4-6 5H2v6h2.9l6 5z" fill="currentColor"/><path d="M15 8a5.5 5.5 0 0 1 0 8m3-11a9.3 9.3 0 0 1 0 14"/>',
muted:'<path d="m10.9 4-6 5H2v6h2.9l6 5z" fill="currentColor"/><path d="m16 9 6 6m0-6-6 6"/>',
gear:'<path d="m10 2-1 2.4-2 .95-2.6-.2-2 3.6L4 11v2L2.4 15.3l2 3.5 2.6-.2 2 1L10 22h4l1-2.4 2-1 2.6.2 2-3.5L20 13v-2l1.6-2.25-2-3.6-2.6.2-2-.95L14 2z"/><circle cx="12" cy="12" r="3.5"/>',
close:'<path d="m6 6 12 12M6 18 18 6"/>',
down:'<path d="m6 9 6 6 6-6"/>',
tick:'<path d="m4 12 5 5 11-11"/>',
flag:'<path d="M5 21V4q4-2.8 8 0t7 0v10q-4 2.8-8 0t-7 0" fill="#bfa8ff"/>',
star:'<path d="M10.45 2.9q1.55-2.5 3.1 0l2.35 4.6 5.2.85q2.4.55.65 2.5l-3.8 3.8.88 5.2q.3 2.7-2.2 1.5L12 19l-4.65 2.35q-2.5 1.2-2.2-1.5l.9-5.2-3.8-3.8q-1.75-1.95.65-2.5l5.2-.85z" fill="#ffcd39" stroke="#b66521" stroke-width="1.45"/><path d="m12 4 2.65 5L20 10l-5.6 1L12 17l-2.5-6L4 10l5.5-1z" fill="#ffe66a" stroke="none"/><path d="m11.7 5-2 4.1-3.4.5" stroke="#fffee1" stroke-width="1.4"/>',
crown:'<g stroke-width="1.2" stroke="#7b3c62"><path d="M4 17 1.7 6l6 4L12 3l4.3 7 6-4L20 17Z" fill="#ffd558"/><rect x="3.9" y="16" width="16.2" height="4.3" rx="1.8" fill="#ffb82e"/><path d="m12 9 2.1 2.7-2.1 2.8-2.1-2.8Z" fill="#c764e5"/><g fill="#ffe68a"><circle cx="1.8" cy="6" r="1.35"/><circle cx="12" cy="3" r="1.5"/><circle cx="22.2" cy="6" r="1.35"/></g><path stroke="#fff3ae" d="M6 17.4h10"/></g>',
};
export function icon(name){return '<svg aria-hidden="true" class="ic '+name+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">'+drawings[name]+'</svg>'}
const parts={
 p:'<path d="M24 29c-8-3-9-18 0-22a13 13 0 0 1 15 21l-1 1 1 5-14 1Z"/><path d="M26 32c0 8-2 10-6 15h24c-4-5-6-7-6-15Z"/><rect x="21" y="29" width="22" height="6.5" rx="3.2" class="band"/><path d="M24.5 17a8 8 0 0 1 6-6" class="shine"/>',
 r:'<path d="M21 25h22l2 21H19z"/><path d="M14 8q0-2 2-2h6v8h6V6h8v8h6V6h6q2 0 2 2v11l-6 7H20l-6-7Z"/><rect x="17.5" y="23.5" width="29" height="6.5" rx="3.2" class="band"/><path d="M25 34 24 41M19 17v1l2 2" class="shine"/>',
 b:'<path d="M26 31c0 8-4 12-9 16h30c-5-4-9-8-9-16Z"/><circle cx="32" cy="8" r="5"/><path d="M22 33C12 24 24 15 32 9c3 2 5 4 7 6l-7 10 10-7q9 10 0 15z"/><rect x="18" y="31" width="28" height="6.5" rx="3.2" class="band"/><path d="m25 24 5-7" class="shine"/>',
 n:'<path d="M17 47q0-6 7-11 7-5 7-11l-10 7q-5 4-9-1-3-3-1-7l9-13 5-2 1-6q5 0 8 5C49 10 54 31 49 47Z"/><path d="M34 9Q49 9 51 28l-3-2q5 9 0 20H38q9-19-4-37Z" class="band"/><path d="m23 18 2-1m-9 10h.2" fill="none" stroke-width="3.5"/><path d="M19 22q5-10 11-9m-5 29 7-7" class="shine"/>',
 q:'<path d="M22 28q2 11-4 19h28q-6-8-4-19Z"/><path d="m19 32-8-17 13 9 8-16 8 16 13-9-8 17Z"/><circle cx="11" cy="15" r="4.4"/><circle cx="32" cy="8" r="4.5"/><circle cx="53" cy="15" r="4.4"/><rect x="17.5" y="30" width="29" height="6" rx="3" class="band"/><path d="m32 18 3 6-3 4-3-4Z" fill="#ffca54" stroke-width="1.5"/>',
 k:'<path d="M28.5 20v-6h-6V8h6V2.8h7V8h6v6h-6v6Z"/><path d="M22 30q2 10-4 17h28q-6-7-4-17Z"/><path d="M21 34C2 13 24 12 32 22c8-10 30-9 11 12Z"/><path d="M20 23q0-2 4-1m8 2v6" class="shine"/><rect x="17.5" y="31" width="29" height="6" rx="3" class="band"/>'
};
export function sprites(){
 let s='<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" aria-hidden="true" style="position:absolute;overflow:hidden"><defs>';
 for(const c of ['w','b']){
   const w=c==='w',l=w?'#fffcf2':'#746591',mid=w?'#fff4db':'#44385f',r=w?'#dec19e':'#29223f';
   s+='<linearGradient id="'+c+'fill" x1="0" y1="0" x2="100%" y2="40%"><stop stop-color="'+l+'"/><stop offset=".54" stop-color="'+mid+'"/><stop offset="1" stop-color="'+r+'"/></linearGradient>';
   for(const [type,markup] of Object.entries(parts)){
     const band=w?'#f7dfbc':'#574878';
     const body=markup+'<path d="M17 49q0-5 6-5h18q6 0 6 5v3H17z" class="band"/><rect x="12.5" y="49.5" width="39" height="9" rx="4.3"/><path d="M19 53h18" class="shine"/>';
     const graphic=body.replaceAll('class="band"','fill="'+band+'"').replaceAll('class="shine"','stroke="'+(w?'#fffefa':'#9f8bc1')+'" stroke-width="2.6" fill="none"');
     s+='<symbol id="man'+c+type+'" viewBox="0 0 64 64"><g stroke="'+(w?'#513950':'#241738')+'" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round" fill="url(#'+c+'fill)"'+(type==='p'?' transform="translate(3.2 6) scale(.9)"':'')+'>'+graphic+'</g></symbol>';
   }
 }
 return s+'</defs></svg>';
}
export function piece(c,t){return '<svg class="piece" aria-hidden="true" viewBox="0 0 64 64"><use href="#man'+c+t+'"/></svg>'}

