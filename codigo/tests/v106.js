// v106 (266-268): grouped task On hold leaves the group with "in <group>", final tick refused twice with open
// microtasks (shake), check sound picker in Settings, favicon, no white strip over a patterned microtask box.
const {chromium}=require('playwright');
const {open,sleep,checks,shot,state}=require('./harness');
const t=checks();
(async()=>{const br=await chromium.launch();
  try{
    const {p,errs}=await open(br,{w:1440,h:900});
    const drag=(from,to,fy=.5)=>p.evaluate(([from,to,fy])=>{const a=document.querySelector(`#list .task[data-id="${from}"]`),b=document.querySelector(`#list .task[data-id="${to}"]`);
      const dt=new DataTransfer(),r=b.getBoundingClientRect(),o={bubbles:true,cancelable:true,dataTransfer:dt,clientX:r.left+r.width/2,clientY:r.top+r.height*fy};
      a.querySelector('.name').dispatchEvent(new MouseEvent('mousedown',{bubbles:true}));a.dispatchEvent(new DragEvent('dragstart',{bubbles:true,dataTransfer:dt}));
      b.dispatchEvent(new DragEvent('dragover',o));b.dispatchEvent(new DragEvent('drop',o));a.dispatchEvent(new DragEvent('dragend',{bubbles:true}))},[from,to,fy]);
    t.is('favicon is a check',await p.evaluate(()=>{const l=document.querySelector('link[rel=icon]');return !!l&&l.href.startsWith('data:image/svg+xml')}));
    for(let i=0;i<5;i++){const h=p.locator('#list .task.hold[style*="--depth: 0"] [data-act="hold"]').first();if(!await h.count())break;await h.click();await sleep(250);await p.keyboard.press('Escape')}
    const ids=await p.evaluate(()=>[...document.querySelectorAll('#list .task[style*="--depth: 0"]')].filter(r=>!r.classList.contains('hold')).map(r=>r.dataset.id));
    const [aid,bid,cid]=ids;
    const A=p.locator(`#list .task[data-id="${aid}"]`);await A.hover();await A.locator('[data-tgrp]').click();await sleep(250);
    await drag(bid,aid);await sleep(300);
    t.is('two tasks in the group',await p.evaluate(()=>document.querySelectorAll('#list .tkgroup > .task').length)===2);
    await p.click(`#list .task[data-id="${bid}"] [data-act="hold"]`);await sleep(300);await p.keyboard.press('Escape');await p.mouse.click(5,5);await sleep(300);
    await t.ok(p,'held task left the group space and shows the group name',id=>{const r=document.querySelector(`#list .task[data-id="${id}"]`);return !!r&&!r.closest('.tkgroup')&&!!r.querySelector('.tg-held')&&r.querySelector('.tg-held').textContent.includes('Group')},bid);
    await shot(p,'v106-held');
    await p.click(`#list .task[data-id="${bid}"] [data-act="hold"]`);await sleep(300);await p.keyboard.press('Escape');await sleep(200);
    await t.ok(p,'off hold it goes back into the group',id=>!!document.querySelector(`#list .tkgroup .task[data-id="${id}"]`),bid);
    // microtask guard
    const C=`#list .task[data-id="${cid}"]`;
    await p.hover(C);await p.click(`${C} [data-mtadd]`);await p.keyboard.type('Call Ana');await p.keyboard.press('Tab');await sleep(300);
    for(const n of [1,2]){
      await p.click(`${C} [data-act="done"]`,{force:true});await sleep(120);
      await t.ok(p,`try ${n}: refused, box shakes`,id=>{const b=document.querySelector(`[data-mtfor="${id}"]`);return !!b&&b.classList.contains('mg-shake')&&!document.querySelector(`#list .task[data-id="${id}"] [data-act="done"]`).checked},cid);
      await sleep(600)}
    let s=await state(p);t.is('task still open after two tries',!s.tasks.find(x=>x.id===cid).done);
    await p.click(`${C} [data-act="done"]`,{force:true});await sleep(1200);
    s=await state(p);t.is('third try ticks it',!!s.tasks.find(x=>x.id===cid).done);
    // sound setting
    await p.click('#acctBtn');await sleep(150);await p.click('[data-settings]');await sleep(250);
    t.is('Settings lists the check sounds',await p.evaluate(()=>document.querySelectorAll('.cs-set [data-csnd]').length)===7);
    await p.click('.cs-set [data-csnd="chime"]');await sleep(500);
    s=await state(p);t.is('picked sound saved',s.prefs.checkSound==='chime');
    await shot(p,'v106-sound');
    t.is('no page errors',!errs.length);if(errs.length)console.log(errs);
  }finally{await br.close()}t.done()})();
