/* ---------- v104: task groups (Pedro) ----------
   A group holds top-level tasks side by side in the list, marked by a red bar with the group name written vertically.
   S.taskGroups [{id,name,side:'left'|'right'|'box'}] (synced key); a top-level task's group is t.group (subtasks follow their
   top task, so t.group is cleared on tasks that have a parent). Group icon on the task row (after the pencil / priority flag):
   a task outside a group creates a new group "Group" (then "Group 2"...) holding it; on a grouped task it takes it out.
   Drag: a task dropped on the middle of a grouped task (or its subtask) from OUTSIDE that group joins the group (placed
   after it, not a subtask); from inside the same group it becomes a subtask as usual. Dropping on the edges of a grouped
   task joins the group too; dropping next to / into a task without a group, or at the list end, leaves the group.
   Render wrap: rows of one group (with their subtasks and microtask boxes) are gathered at the first member's place and
   wrapped in .tkgroup with .tg-bar. Click the bar: left -> right -> outline around the tasks -> left. Click the name: edit.
   Empty groups (no task at all, done included) are dropped. CSS 327-task-groups.css; test tests/task-groups.js */
SYNC_KEYS.push('taskGroups');
const tgroups=()=>S.taskGroups||(S.taskGroups=[]);
const tgOf=t=>{if(!t)return null;const r=rootOf(t);return r&&r.group?tgroups().find(g=>g.id===r.group)||null:null};
const groupIcon='<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3H4v18h3"/><path d="M10 7h10M10 12h10M10 17h10"/></svg>';
function tgNewName(){const names=new Set(tgroups().map(g=>g.name));if(!names.has('Group'))return 'Group';let i=2;while(names.has('Group '+i))i++;return 'Group '+i}
function tgCreate(t){const g={id:uid(),name:tgNewName(),side:'left'};tgroups().push(g);t.group=g.id;commit();toast(`Group "${g.name}" created. Drag tasks onto "${t.name}" to put them in it.`)}
function tgLeave(t){const g=tgOf(t);delete t.group;commit();if(g)toast(`"${t.name}" left "${g.name}".`)}
{const _row=row;row=function(t,depth){const el=_row.apply(this,arguments);
  if(t.done||t.parentId||t.stepOf)return el;
  const nr=el.querySelector('.name-row');if(!nr)return el;const g=t.group&&tgroups().find(x=>x.id===t.group);
  const b=`<button class="pencil tgbtn${g?' on':''}" type="button" data-tgrp aria-label="${g?'Remove from group':'Create a group with this task'}" title="${g?`Remove from group "${esc(g.name)}"`:'Create a group with this task'}">${groupIcon}</button>`;
  const after=nr.querySelector('.pset')||nr.querySelector('[data-act="edit"]');
  if(after)after.insertAdjacentHTML('afterend',b);else nr.insertAdjacentHTML('beforeend',b);
  return el}}
list.addEventListener('click',e=>{const b=e.target.closest('[data-tgrp]');if(!b)return;e.preventDefault();e.stopPropagation();
  const r=b.closest('.task'),t=r&&byId(r.dataset.id);if(!t)return;if(t.group&&tgroups().some(g=>g.id===t.group))tgLeave(t);else tgCreate(t)},true);
// drag and drop (runs before 110's drop handler)
list.addEventListener('drop',e=>{
  if(!dragId)return;const x=byId(dragId);if(!x)return;
  const end=e.target.closest('[data-dropend]'),r=e.target.closest('.task');
  if(end){delete x.group;return}
  if(!r||!canDrop(dragId,r.dataset.id))return;
  const target=byId(r.dataset.id),g=tgOf(target),z=zone(e,r),xr=rootOf(x),same=!!(g&&xr&&xr.group===g.id);
  if(z==='inside'){
    if(g&&!same){ // join the group, not a subtask
      e.preventDefault();e.stopImmediatePropagation();clearDrop();dragId=null;
      placeRelative(x.id,rootOf(target).id,'after');x.group=g.id;commit();toast(`"${x.name}" is now in "${g.name}".`);return}
    delete x.group;return}
  if(g&&!target.parentId)x.group=g.id;else if(!target.parentId)delete x.group;
},true);
// gather each group's rows and wrap them
function tgWrap(){
  if(!['tasks','long','project'].includes(S.ui.view))return;
  let seg=0,cur=null;const bySeg=new Map();
  [...list.children].forEach(el=>{
    if(el.classList.contains('task')&&el.style.getPropertyValue('--depth').trim()==='0'){
      const t=byId(el.dataset.id),g=t&&!t.done&&!t.onHold&&t.group&&tgroups().find(x=>x.id===t.group);
      cur={els:[el]};if(g){const k=seg+':'+g.id;if(!bySeg.has(k))bySeg.set(k,{g,bl:[]});bySeg.get(k).bl.push(cur)}return}
    if(cur&&(el.classList.contains('task')||el.hasAttribute('data-mtfor'))){cur.els.push(el);return}
    cur=null;seg++;
  });
  bySeg.forEach(({g,bl})=>{
    const w=document.createElement('div');w.className='tkgroup tg-'+(g.side||'left');w.dataset.tgroup=g.id;w.title='';
    w.innerHTML=`<div class="tg-bar" data-tgside title="Click to change the line"><span class="tg-name" data-tgname title="Click to rename">${esc(g.name)}</span><button type="button" class="tg-pen" data-tgpen title="Line style" aria-label="Change the line of ${esc(g.name)}">${icons.pencil}</button></div>`;
    tgVars(w,g);if(tgSel===g.id)w.classList.add('tg-sel');
    bl[0].els[0].before(w);bl.forEach(b=>b.els.forEach(el=>w.appendChild(el)));
  });
}
{const _r=render;render=function(){
  const gs=tgroups();S.tasks.forEach(t=>{if((t.group||t.group2)&&t.parentId){delete t.group;delete t.group2}if(t.group2&&(!t.group||t.group2===t.group)){if(!t.group)t.group=t.group2;delete t.group2}});
  if(gs.length){const used=new Set(S.tasks.flatMap(t=>[t.group,t.group2]).filter(Boolean));for(let i=gs.length-1;i>=0;i--)if(!used.has(gs[i].id))gs.splice(i,1)}
  _r.apply(this,arguments);try{tgWrap()}catch(err){console.error(err)}}}
/* v106 (Pedro): click the bar (or the outline) -> a pencil shows on it; the pencil opens the style popover:
   place (left / right / outline), line style (solid / dashed / dotted / double), color, glow, thickness.
   g.line, g.color (null = overdue red), g.glow, g.w (px). On hold tasks leave the group's space (tgWrap) and say
   "in <group>" after the hold reason. */
const TG_LINES=[['solid','Solid'],['dashed','Dashed'],['dotted','Dotted'],['double','Double']];
const tgSvgSide=k=>{const L=k==='left'?'<path d="M9 7v18"/>':k==='right'?'<path d="M27 7v18"/>':'<rect x="9" y="9" width="18" height="14" rx="3"/>';
  return `<svg width="36" height="32" viewBox="0 0 36 32" fill="none" stroke-linecap="round"><rect x="3" y="3" width="30" height="26" rx="6" stroke="currentColor" stroke-width="1.6" opacity=".55"/><g stroke="var(--tgp)" stroke-width="2.6">${L}</g></svg>`};
const tgSvgLine=k=>`<svg width="40" height="14" viewBox="0 0 40 14">${k==='double'?'<path d="M4 4.5h32M4 9.5h32" stroke="var(--tgp)" stroke-width="1.8"/>':`<path d="M4 7h32" stroke="var(--tgp)" stroke-width="2.6" stroke-linecap="${k==='dotted'?'round':'butt'}" stroke-dasharray="${k==='dashed'?'6 4':k==='dotted'?'0.1 5':'none'}"/>`}</svg>`;
function tgVars(w,g){w.style.setProperty('--tgw',(g.w||2.5)+'px');w.style.setProperty('--tgs',g.line||'dashed');if(g.color)w.style.setProperty('--tg',g.color);w.classList.toggle('tg-glow',!!g.glow)}
function openTgPop(anchor,g){
  const html=()=>`<div class="pop-form tgpop" style="--tgp:${g.color||'var(--danger)'}"><strong>Group line</strong>
    <div class="tgp-lbl">Place</div><div class="tgp-row">${[['left','Left'],['right','Right'],['box','Around']].map(([k,l])=>`<button type="button" class="tgp-opt${(g.side||'left')===k?' on':''}" data-tgpside="${k}" title="${l}" aria-pressed="${(g.side||'left')===k}">${tgSvgSide(k)}<span>${l}</span></button>`).join('')}</div>
    <div class="tgp-lbl">Line</div><div class="tgp-row">${TG_LINES.map(([k,l])=>`<button type="button" class="tgp-opt ln${(g.line||'dashed')===k?' on':''}" data-tgpline="${k}" title="${l}" aria-pressed="${(g.line||'dashed')===k}">${tgSvgLine(k)}<span>${l}</span></button>`).join('')}</div>
    <div class="tgp-lbl">Color</div><div class="swatches tgp-sw"><button type="button" class="sw${!g.color?' on':''}" style="--sw:var(--danger)" data-sw="" title="Red (default)" aria-label="Red (default)"></button>${swatchesHTML(g.color||'')}</div>
    <div class="tgp-two"><label class="tgp-glow"><input type="checkbox" data-tgpglow${g.glow?' checked':''}> Glow</label>
    <label class="tgp-w">Thickness <input type="range" min="1" max="6" step="0.5" value="${g.w||2.5}" data-tgpw aria-label="Line thickness"><b>${g.w||2.5}</b></label></div>
    <div class="tgp-two tgp-due"><label>Deadline <input type="date" value="${g.due||''}" data-tgpdue aria-label="Group deadline"></label>${g.due?'<button type="button" class="linkbtn" data-tgpdueclr>Clear</button>':''}</div></div>`;
  openPop(anchor,html(),el=>{
    const redraw=()=>{commit();el.querySelector('.tgpop').style.setProperty('--tgp',g.color||'var(--danger)')};
    bindSwatches(el.querySelector('.tgp-sw'),c=>{g.color=c||null;redraw()});
    el.addEventListener('click',e=>{const s=e.target.closest('[data-tgpside]'),l=e.target.closest('[data-tgpline]');
      if(s){g.side=s.dataset.tgpside;el.querySelectorAll('[data-tgpside]').forEach(b=>{b.classList.toggle('on',b===s);b.setAttribute('aria-pressed',b===s)});redraw();
        const w=list.querySelector(`.tkgroup[data-tgroup="${g.id}"] .tg-pen`);if(w&&pop)place(el,w)}
      if(l){g.line=l.dataset.tgpline;el.querySelectorAll('[data-tgpline]').forEach(b=>{b.classList.toggle('on',b===l);b.setAttribute('aria-pressed',b===l)});redraw()}});
    el.querySelector('[data-tgpglow]').onchange=e=>{g.glow=e.target.checked;redraw()};
    el.querySelector('[data-tgpdue]').onchange=e=>{g.due=e.target.value||null;commit()};
    el.addEventListener('click',e=>{if(!e.target.closest('[data-tgpdueclr]'))return;g.due=null;el.querySelector('[data-tgpdue]').value='';e.target.remove();commit()});
    el.querySelector('[data-tgpw]').oninput=e=>{g.w=+e.target.value;el.querySelector('.tgp-w b').textContent=g.w;commit()};
  });
  pop.tg=g.id;
}
let tgSel=null; // group whose pencil shows
list.addEventListener('click',e=>{
  const w=e.target.closest('.tkgroup');
  if(!w){if(tgSel){tgSel=null;list.querySelectorAll('.tkgroup.tg-sel').forEach(x=>x.classList.remove('tg-sel'))}return}
  const nm=e.target.closest('[data-tgname]');
  if(nm){e.stopPropagation();if(nm.isContentEditable)return;tgEditName(nm,w.dataset.tgroup);return}
  const g=tgroups().find(x=>x.id===w.dataset.tgroup);if(!g)return;
  const pen=e.target.closest('[data-tgpen]');
  if(pen){e.stopPropagation();openTgPop(pen,g);return}
  const onBar=e.target.closest('[data-tgside]')||e.target===w;
  if(!onBar){if(tgSel===g.id){tgSel=null;w.classList.remove('tg-sel')}return}
  tgSel=tgSel===g.id?null:g.id;list.querySelectorAll('.tkgroup').forEach(x=>x.classList.toggle('tg-sel',x.dataset.tgroup===tgSel));
});
function tgEditName(nm,gid){
  const g=tgroups().find(x=>x.id===gid);if(!g)return;
  nm.contentEditable='true';nm.spellcheck=false;nm.focus();
  try{const rg=document.createRange();rg.selectNodeContents(nm);const s=getSelection();s.removeAllRanges();s.addRange(rg)}catch(_){}
  let done=false;const fin=keep=>{if(done)return;done=true;const v=nm.textContent.replace(/\s+/g,' ').trim();nm.contentEditable='false';
    if(keep&&v&&v!==g.name){g.name=v.slice(0,60);commit()}else nm.textContent=g.name};
  nm.addEventListener('keydown',ev=>{ev.stopPropagation();if(ev.key==='Enter'){ev.preventDefault();fin(true)}else if(ev.key==='Escape'){ev.preventDefault();fin(false)}});
  nm.addEventListener('blur',()=>fin(true),{once:true});
}
// an On hold task of a group: "in <group>" after the hold reason (folded row) or the Waiting chip (open row)
{const _row=row;row=function(t,depth){const el=_row.apply(this,arguments);
  if(!t.onHold||t.done||t.parentId||!t.group)return el;const g=tgroups().find(x=>x.id===t.group);if(!g)return el;
  const tag=`<span class="tg-held" title="Still in the group &quot;${esc(g.name)}&quot;; it goes back there when it is off hold" style="${g.color?`--tg:${g.color}`:''}">${groupIcon.replace(/14/g,'11')} ${esc(g.name)}</span>`;
  const a=el.querySelector('.hreason')||el.querySelector('.waitc');
  if(a)a.insertAdjacentHTML('afterend',tag);else{const n=el.querySelector('.name-row .name');if(n)n.insertAdjacentHTML('afterend',tag)}
  return el}}
