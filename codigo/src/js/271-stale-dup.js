/* ---------- v117 (Pedro): stale tasks + duplicate ----------
   Stale: an open top-level task in Tasks untouched for 14+ days (lastTouch from 233: created, history, done, waiting,
   comments; plus t.keptAt) gets .stale (faded) and a chip "Stuck for N weeks" in the meta. The chip opens:
   Still relevant (t.keptAt = now) / Send to later / Delete. Not stale: on hold, Later, scheduled/deferred, a due date
   today or later, recurring, waiting for me, steps entries. Copy icon (`data-tdup`) just before the template star duplicates the task with
   its subtasks, microtasks (unticked), steps (undone) and look, right below it; no history, sharing or second group.
   CSS 330-stale-dup.css; test tests/stale-dup.js */
const STALE_DAYS=14;
const dupIcon='<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/></svg>';
function staleDays(t){
  if(!t||t.done||t.parentId||t.stepOf||t.onHold||t.longTerm||t.repeat||S.ui.view==='done')return 0;
  if(t.defer&&t.defer>todayISO())return 0;if(t.due&&t.due>=todayISO())return 0;
  if(typeof waitingForMe==='function'&&waitingForMe(t))return 0;
  let m=lastTouch(t);if(t.keptAt&&t.keptAt>m)m=t.keptAt;if(!m)return 0;
  const d=Math.floor((Date.now()-new Date(m).getTime())/864e5);return d>=STALE_DAYS?d:0}
const staleTxt=d=>d<60?`Stuck for ${Math.floor(d/7)} weeks`:`Stuck for ${Math.floor(d/30)} months`;
{const _row=row;row=function(t){const el=_row.apply(this,arguments);
  if(!t.done&&!t.stepOf&&S.ui.view!=='done'){const nr=el.querySelector('.name-row');
    if(nr&&!nr.querySelector('[data-tdup]')){const b=`<button class="pencil tdup" type="button" data-tdup title="Duplicate this task" aria-label="Duplicate ${esc(t.name)}">${dupIcon}</button>`;
      const a=nr.querySelector('.tstar')||nr.querySelector('[data-act="edit"]');if(a)a.insertAdjacentHTML('beforebegin',b);else nr.insertAdjacentHTML('beforeend',b)}}
  const d=staleDays(t);if(d&&['tasks','project'].includes(S.ui.view)){el.classList.add('stale');
    const meta=el.querySelector('.meta')||el.querySelector('.body');if(meta)meta.insertAdjacentHTML('beforeend',`<button type="button" class="stale-chip" data-stale title="Not touched in ${d} days. Click to decide">${staleTxt(d)}</button>`)}
  return el}}
document.addEventListener('click',e=>{if(!e.target.closest)return;
  const c=e.target.closest('#list [data-stale]');
  if(c){e.preventDefault();e.stopPropagation();const t=byId(c.closest('.task').dataset.id);if(!t)return;
    openPop(c,`<div class="acct-menu stale-menu" role="menu"><div class="asg-h">Still want to do this?</div>
      <button type="button" role="menuitem" data-stk="keep">Still relevant (keep it)</button>
      <button type="button" role="menuitem" data-stk="later">Send to Later</button>
      <button type="button" role="menuitem" data-stk="del" class="danger-link">Delete</button></div>`,el=>el.addEventListener('click',ev=>{const b=ev.target.closest('[data-stk]');if(!b)return;const k=b.dataset.stk;closePop();
      if(k==='keep'){t.keptAt=new Date().toISOString();commit();toast(`"${t.name}" stays. Asking again in ${STALE_DAYS} days.`)}
      else if(k==='later'){const old={lt:t.longTerm,order:t.order};const r=S.tasks.filter(x=>x.id!==t.id&&isOpenRoot(x)&&x.longTerm);t.longTerm=true;t.order=r.length?Math.max(...r.map(x=>x.order))+1:0;commit();toast(`"${t.name}" moved to Later.`,()=>{t.longTerm=old.lt;t.order=old.order;commit()})}
      else{const x=list.querySelector(`.task[data-id="${t.id}"] [data-act="del"]`);if(x)x.click()}}));return}
  const b=e.target.closest('#list [data-tdup]');
  if(b){e.preventDefault();e.stopPropagation();const t=byId(b.closest('.task').dataset.id);if(t)dupTask(t)}},true);
function dupTask(t){
  const made=[],now=new Date().toISOString();
  const clone=(x,parentId)=>{const c=JSON.parse(JSON.stringify(x));
    ['log','shared','members','invited','owner','passedBy','sharedId','repNext','spawnedId','backAt','backFrom','remindFired','snooze','keptAt','depWas','group2','doing','stepOf','archived','doneWithParent','assignee'].forEach(k=>delete c[k]);
    Object.assign(c,{id:uid(),parentId,done:false,doneAt:null,createdAt:now});
    if(c.micro)c.micro=c.micro.map(m=>({...m,id:uid(),done:false}));
    if(c.steps&&c.steps.length){c.steps=c.steps.map(s=>({name:s.name,done:false,doneId:null}));c.stepSel=0;c.name=c.steps[0].name}
    if(parentId)delete c.group;
    const n=T(c);S.tasks.push(n);made.push(n.id);kids(x).forEach(k=>clone(k,n.id));return n};
  const copy=clone(t,t.parentId||null);placeRelative(copy.id,t.id,'after');
  if(typeof logTask==='function')logTask(copy,`duplicated from "${t.name}"`,false);
  commit();toast(`"${t.name}" duplicated.`,()=>{const g=new Set(made);S.tasks=S.tasks.filter(x=>!g.has(x.id));commit()});
}
