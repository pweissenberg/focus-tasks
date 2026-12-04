/* ---------- v113 (Pedro): fold a group, drag a whole group ----------
   Arrow before the group name (`data-tgfold`): g.folded hides the group's tasks; the group shows as one line
   (.tg-fhead: arrow, name, "N tasks"); click it to open. A task shared with an open group stays visible.
   Drag: press and hold the group's line (bar, outline border or the folded line) ~0.35 s, then move: a blue line shows
   where it goes (before/after a task or another group); release to move every task of the group there (manual order).
   CSS 329-group-fold-drag.css; test tests/group-fold-drag.js */
const tgMembers=gid=>[...list.querySelectorAll(`.tkgroup[data-tgroup="${gid}"] .task`)].filter(r=>r.style.getPropertyValue('--depth').trim()==='0').map(r=>byId(r.dataset.id)).filter(Boolean);
const tgAllOf=gid=>S.tasks.filter(t=>!t.done&&!t.parentId&&(t.group===gid||t.group2===gid));
{const _w=tgWrap;tgWrap=function(){_w.apply(this,arguments);
  list.querySelectorAll('.tkgroup').forEach(w=>{const g=tgById(w.dataset.tgroup);if(!g)return;const bar=w.querySelector(':scope>.tg-bar');
    if(bar&&!bar.querySelector('.tg-fold'))bar.insertAdjacentHTML('afterbegin',`<button type="button" class="tg-fold" data-tgfold aria-expanded="${!g.folded}" title="${g.folded?'Open':'Fold'} this group" aria-label="${g.folded?'Open':'Fold'} ${esc(g.name)}">${g.folded?'▸':'▾'}</button>`);
    if(!g.folded)return;
    w.classList.add('tg-folded');
    const n=tgAllOf(g.id).filter(t=>!t.onHold).length;
    w.insertAdjacentHTML('afterbegin',`<div class="tg-fhead" data-tgopen title="Click to open · press and hold to move"><button type="button" class="tg-fold" data-tgfold aria-expanded="false" aria-label="Open ${esc(g.name)}">▸</button><b>${esc(g.name)}</b><span>${n} task${n===1?'':'s'}</span></div>`);
    [...w.children].forEach(el=>{if(el.classList.contains('tg-bar')||el.classList.contains('tg-fhead'))return;
      const r=el.classList.contains('task')?el:el.querySelector('.task');const t=r&&byId(r.dataset.id)||(el.dataset.mtfor&&byId(el.dataset.mtfor));
      const root=t&&rootOf(t);const other=root&&root.group2&&[root.group,root.group2].find(x=>x!==g.id);
      if(other&&tgById(other)&&!tgById(other).folded)return; // shared with an open group: keep
      el.classList.add('tg-hide')})});
  tgMeasure();
}}
let tgDragged=false;
document.addEventListener('click',e=>{if(!e.target.closest)return;
  if(tgDragged&&e.target.closest('#list')){tgDragged=false;e.preventDefault();e.stopPropagation();return}
  const f=e.target.closest('#list [data-tgfold], #list [data-tgopen]');if(!f)return;
  const w=f.closest('.tkgroup'),g=w&&tgById(w.dataset.tgroup);if(!g)return;e.preventDefault();e.stopPropagation();
  g.folded=!g.folded;commit()},true);
// press and hold the line, then drag the whole group
(()=>{let st=null;
  const tops=self=>[...list.children].filter(el=>el!==self&&(el.classList.contains('tkgroup')||(el.classList.contains('task')&&el.style.getPropertyValue('--depth').trim()==='0')));
  const pick=(w,y)=>{let best=null;for(const el of tops(w)){const r=el.getBoundingClientRect();if(y<r.top+r.height/2){best={el,where:'before',y:r.top-3};break}best={el,where:'after',y:r.bottom+3}}return best};
  const end=ok=>{if(!st)return;clearTimeout(st.tm);const s=st;st=null;
    if(!s.on)return;s.w.classList.remove('tg-lift');document.body.classList.remove('tg-moving');if(s.line)s.line.remove();tgDragged=true;setTimeout(()=>tgDragged=false,400);
    if(!ok||!s.to)return;
    const ms=tgMembers(s.g.id).length?tgMembers(s.g.id):tgAllOf(s.g.id);if(!ms.length)return;
    let ref,where=s.to.where;const el=s.to.el;
    if(el.classList.contains('tkgroup')){const o=tgMembers(el.dataset.tgroup);if(!o.length)return;ref=where==='before'?o[0]:o[o.length-1]}else ref=byId(el.dataset.id);
    if(!ref||ms.includes(ref))return;
    placeRelative(ms[0].id,ref.id,where);for(let i=1;i<ms.length;i++)placeRelative(ms[i].id,ms[i-1].id,'after');
    commit();toast(`"${s.g.name}" moved.`)};
  list.addEventListener('pointerdown',e=>{if(e.button!==0)return;
    const w=e.target.closest('.tkgroup');if(!w)return;
    const onLine=e.target.closest('.tg-fhead')||(e.target.closest('.tg-bar')&&!e.target.closest('.tg-pen,.tg-fold')&&!e.target.closest('[contenteditable="true"]'))||e.target===w;if(!onLine)return;
    e.preventDefault(); // no text selection while holding
    const g=tgById(w.dataset.tgroup);if(!g)return;
    st={w,g,x:e.clientX,y:e.clientY,on:false,to:null,id:e.pointerId};
    st.start=()=>{if(!st||st.on)return;st.on=true;w.classList.add('tg-lift');document.body.classList.add('tg-moving');
      st.line=document.createElement('div');st.line.className='tg-dropline';document.body.appendChild(st.line);
      try{w.setPointerCapture(st.id)}catch(_){}}});
  window.addEventListener('pointermove',e=>{if(!st)return;
    if(!st.on){if(Math.hypot(e.clientX-st.x,e.clientY-st.y)<5)return;st.start()} // v115: no wait, moving 5 px starts the drag
    e.preventDefault();st.to=pick(st.w,e.clientY);const L=list.getBoundingClientRect();
    if(st.to){st.line.style.cssText=`top:${st.to.y}px;left:${L.left+16}px;width:${L.width-32}px`}});
  window.addEventListener('pointerup',()=>end(true));window.addEventListener('pointercancel',()=>end(false));
  window.addEventListener('keydown',e=>{if(e.key==='Escape'&&st&&st.on)end(false)});
})();
// a click outside the list (and outside the line popover) hides the group pencil too
document.addEventListener('click',e=>{if(!tgSel||!e.target.closest||e.target.closest('#list,.pop'))return;tgSel=null;list.querySelectorAll('.tkgroup.tg-sel').forEach(x=>x.classList.remove('tg-sel'))});
/* v116 (Pedro): group deadline g.due (Deadline in the pencil popover, 266). Past the date with open tasks:
   a red "!" before the group name and "(overdue)" after it, on the bar, the outline and the folded line. Line color unchanged. */
const tgOverdue=g=>!!(g&&g.due&&g.due<todayISO()&&tgAllOf(g.id).length);
{const _w=tgWrap;tgWrap=function(){_w.apply(this,arguments);
  list.querySelectorAll('.tkgroup').forEach(w=>{const g=tgById(w.dataset.tgroup);if(!tgOverdue(g))return;
    const [y,m,d]=g.due.split("-"),tip=`Deadline ${m}/${d}/${y} passed`;
    w.querySelectorAll(':scope>.tg-bar>.tg-name, :scope>.tg-fhead>b').forEach(n=>{n.title=tip;
      n.insertAdjacentHTML('beforebegin',`<span class="tg-excl" title="${tip}">!</span>`);n.insertAdjacentHTML('afterend',`<span class="tg-od" title="${tip}">(overdue)</span>`)})})}}
