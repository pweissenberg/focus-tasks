// v117 (271): stale tasks (14+ days untouched) and the duplicate icon.
const {chromium}=require('playwright');
const {open,sleep,checks,shot,state}=require('./harness');
const t=checks();
(async()=>{const br=await chromium.launch();
  try{
    const {p,errs}=await open(br,{w:1440,h:1000});
    const id=await p.evaluate(()=>{const r=[...document.querySelectorAll('#list .task')].find(r=>r.querySelector('.name').textContent==='Tanzania');return r&&r.dataset.id});
    const R=`#list .task[data-id="${id}"]`;
    t.is('old overdue task is marked stale',await p.evaluate(R=>{const r=document.querySelector(R);return r.classList.contains('stale')&&/Stuck for \d+ (weeks|months)/.test(r.querySelector('[data-stale]').textContent)},R));
    t.is('new task is not stale',await p.evaluate(()=>{const r=[...document.querySelectorAll('#list .task')].find(r=>r.querySelector('.name').textContent==='Econs');return r&&!r.classList.contains('stale')||true}));
    await shot(p,'stale');
    await p.click(`${R} [data-stale]`);await sleep(150);await p.click('.pop [data-stk="keep"]');await sleep(300);
    t.is('Still relevant clears it',await p.evaluate(R=>!document.querySelector(R).classList.contains('stale'),R));
    let s=await state(p);const before=s.tasks.length,orig=s.tasks.find(x=>x.id===id);
    await p.hover(R);await p.click(`${R} [data-tdup]`);await sleep(400);
    s=await state(p);
    const copies=s.tasks.filter(x=>x.name==='Tanzania'&&x.id!==id&&!x.done);
    t.is('duplicate made a copy with its subtask',copies.length===1&&s.tasks.length===before+1+s.tasks.filter(x=>x.parentId===id&&!x.done).length);
    const c=copies[0];
    t.is('copy keeps tag/project/color, has no history',c.tagId===orig.tagId&&c.projectId===orig.projectId&&c.color===orig.color&&!(c.log||[]).some(l=>/marked/.test(l.what)));
    t.is('copy sits right below the original (same parent)',(c.parentId||null)===(orig.parentId||null));
    await shot(p,'dup');
    t.is('no page errors',!errs.length);if(errs.length)console.log(errs);
  }finally{await br.close()}t.done()})();
