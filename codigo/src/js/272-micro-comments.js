/* ---------- v118 (Pedro): comments next to the microtasks ----------
   A task with open microtasks AND comments: the microtask box splits in two, microtasks on the left, a thin line,
   the latest comments on the right (who, when, text; newest last, up to 6). Click a comment or "+ Comment" to open the
   comments window. Narrow rows stack them. CSS 331-micro-comments.css; test tests/micro-comments.js */
function mcAgo(at){const d=Math.floor((Date.now()-new Date(at).getTime())/6e4);if(d<1)return 'now';if(d<60)return d+'m';const h=Math.floor(d/60);if(h<24)return h+'h';const n=Math.floor(h/24);return n<30?n+'d':new Date(at).toLocaleDateString('en-US',{month:'short',day:'numeric'})}
{const _m=microHTML;microHTML=function(t){const h=_m.apply(this,arguments);
  if(!h||t.mtClosed||t.done||t.stepOf)return h;
  const p=cmtHolder(t),cs=p?liveCmts(p,t.id):[];if(!cs.length)return h;
  const i=h.indexOf('>')+1,j=h.lastIndexOf('</div>');
  const onlyMe=cs.every(c=>!c.by||c.by===CL.uid); // v119: only my comments -> no name
  const list=cs.slice(-6).map(c=>`<div class="mc-c" data-mccmt title="Open the comments"><div class="mc-h">${onlyMe?'':`<b>${esc(personName(c.by))}</b>`}<span>${mcAgo(c.at)}</span></div><div class="mc-t">${cmtTextHTML(c)}</div></div>`).join('');
  return h.slice(0,i).replace('class="mt-wrap"','class="mt-wrap mt-split"')+`<div class="mt-col" style="flex:0 0 ${mcSplit()}%">${h.slice(i,j)}</div><div class="mc-div" data-mcdiv title="Drag to resize" role="separator" aria-orientation="vertical"></div><div class="mt-cmts"><div class="mc-head">Comments${cs.length>6?` · ${cs.length}`:''}<button type="button" class="mc-add" data-mccmt title="Add a comment" aria-label="Add a comment">+</button></div>${list}</div>`+h.slice(j)}}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#list .mt-cmts [data-mccmt]');if(!b)return;e.preventDefault();e.stopPropagation();
  const t=byId(b.closest('[data-mtfor]').dataset.mtfor);if(t)openComments(t)},true);
// v119: drag the line between microtasks and comments (S.prefs.mcSplit = microtask column %, 20-80, all tasks)
const mcSplit=()=>Math.min(80,Math.max(20,S.prefs.mcSplit||50));
list.addEventListener('pointerdown',e=>{const d=e.target.closest('[data-mcdiv]');if(!d||e.button!==0)return;e.preventDefault();e.stopPropagation();
  const box=d.parentElement,col=box.querySelector('.mt-col'),r=box.getBoundingClientRect();d.classList.add('on');document.body.classList.add('mc-resizing');
  try{d.setPointerCapture(e.pointerId)}catch(_){}
  const mv=ev=>{const pct=Math.min(80,Math.max(20,(ev.clientX-r.left)/r.width*100));S.prefs.mcSplit=Math.round(pct);
    list.querySelectorAll('.mt-split>.mt-col').forEach(c=>c.style.flex=`0 0 ${S.prefs.mcSplit}%`)};
  const up=()=>{d.classList.remove('on');document.body.classList.remove('mc-resizing');d.removeEventListener('pointermove',mv);save()};
  d.addEventListener('pointermove',mv);d.addEventListener('pointerup',up,{once:true});d.addEventListener('pointercancel',up,{once:true})},true);
