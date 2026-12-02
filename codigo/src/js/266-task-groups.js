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
      const t=byId(el.dataset.id),g=t&&!t.done&&t.group&&tgroups().find(x=>x.id===t.group);
      cur={els:[el]};if(g){const k=seg+':'+g.id;if(!bySeg.has(k))bySeg.set(k,{g,bl:[]});bySeg.get(k).bl.push(cur)}return}
    if(cur&&(el.classList.contains('task')||el.hasAttribute('data-mtfor'))){cur.els.push(el);return}
    cur=null;seg++;
  });
  bySeg.forEach(({g,bl})=>{
    const w=document.createElement('div');w.className='tkgroup tg-'+(g.side||'left');w.dataset.tgroup=g.id;w.title='';
    w.innerHTML=`<div class="tg-bar" data-tgside title="Click to move the bar (left, right, around)"><span class="tg-name" data-tgname title="Click to rename">${esc(g.name)}</span></div>`;
    bl[0].els[0].before(w);bl.forEach(b=>b.els.forEach(el=>w.appendChild(el)));
  });
}
{const _r=render;render=function(){
  const gs=tgroups();S.tasks.forEach(t=>{if(t.group&&t.parentId)delete t.group});
  if(gs.length){const used=new Set(S.tasks.map(t=>t.group).filter(Boolean));for(let i=gs.length-1;i>=0;i--)if(!used.has(gs[i].id))gs.splice(i,1)}
  _r.apply(this,arguments);try{tgWrap()}catch(err){console.error(err)}}}
const TG_NEXT={left:'right',right:'box',box:'left'};
list.addEventListener('click',e=>{
  const w=e.target.closest('.tkgroup');if(!w)return;
  const nm=e.target.closest('[data-tgname]');
  if(nm){e.stopPropagation();if(nm.isContentEditable)return;tgEditName(nm,w.dataset.tgroup);return}
  const onBar=e.target.closest('[data-tgside]')||e.target===w;if(!onBar)return;
  const g=tgroups().find(x=>x.id===w.dataset.tgroup);if(!g)return;g.side=TG_NEXT[g.side||'left'];commit();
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
