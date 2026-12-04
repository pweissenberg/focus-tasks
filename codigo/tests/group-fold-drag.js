// v113 (270): fold arrow before the group name; press and hold the line to drag the whole group.
const {chromium}=require('playwright');
const {open,sleep,checks,shot}=require('./harness');
const t=checks();
(async()=>{const br=await chromium.launch();
  try{
    const {p,errs}=await open(br,{w:1440,h:1100});
    const drag=(from,to,fy=.5)=>p.evaluate(([from,to,fy])=>{const a=document.querySelector(`#list .task[data-id="${from}"]`),b=document.querySelector(`#list .task[data-id="${to}"]`);
      const dt=new DataTransfer(),r=b.getBoundingClientRect(),o={bubbles:true,cancelable:true,dataTransfer:dt,clientX:r.left+r.width/2,clientY:r.top+r.height*fy};
      a.querySelector('.name').dispatchEvent(new MouseEvent('mousedown',{bubbles:true}));a.dispatchEvent(new DragEvent('dragstart',{bubbles:true,dataTransfer:dt}));
      b.dispatchEvent(new DragEvent('dragover',o));b.dispatchEvent(new DragEvent('drop',o));a.dispatchEvent(new DragEvent('dragend',{bubbles:true}))},[from,to,fy]);
    for(let i=0;i<5;i++){const h=p.locator('#list .task.hold[style*="--depth: 0"] [data-act="hold"]').first();if(!await h.count())break;await h.click();await sleep(250);await p.keyboard.press('Escape')}
    for(const n of ['Task four','Task five']){await p.fill('#c-name',n);await p.press('#c-name','Enter');await sleep(250)}
    const ids=await p.evaluate(()=>[...document.querySelectorAll('#list .task[style*="--depth: 0"]')].map(r=>r.dataset.id));
    const [a,b]=ids;const last=ids[ids.length-1];
    const A=p.locator(`#list .task[data-id="${a}"]`);await A.hover();await A.locator('[data-tgrp]').click();await sleep(250);await drag(b,a);await sleep(300);
    t.is('arrow before the group name',await p.evaluate(()=>!!document.querySelector('#list .tkgroup .tg-bar [data-tgfold]')));
    await p.click('#list .tkgroup .tg-bar [data-tgfold]');await sleep(300);
    await t.ok(p,'folded: tasks hidden, one line with the name and count',()=>{const w=document.querySelector('#list .tkgroup');const h=w&&w.querySelector('.tg-fhead');
      return !!h&&/2 tasks/.test(h.textContent)&&[...w.querySelectorAll('.task')].every(r=>getComputedStyle(r).display==='none')});
    await shot(p,'group-folded');
    await p.click('#list .tg-fhead');await sleep(300);
    await t.ok(p,'click the line opens it',()=>!document.querySelector('#list .tg-fhead')&&[...document.querySelectorAll('#list .tkgroup .task')].some(r=>getComputedStyle(r).display!=='none'));
    // press and hold the bar, move below the last task
    const bar=await p.locator('#list .tkgroup .tg-bar').boundingBox(),tg=await p.locator(`#list .task[data-id="${last}"]`).boundingBox();
    const nm=await p.locator('#list .tkgroup .tg-name').boundingBox(); // press on the name, with a shaky hand
    await p.mouse.move(nm.x+nm.width/2,nm.y+nm.height/2);await p.mouse.down();for(const d of [3,-4,6,-2,8]){await sleep(60);await p.mouse.move(nm.x+nm.width/2+d,nm.y+nm.height/2+d/2)}await sleep(200);
    await p.mouse.move(bar.x+bar.width-4,bar.y+40,{steps:4});await p.mouse.move(bar.x+bar.width-4,tg.y+tg.height-5,{steps:6});await sleep(100);
    t.is('drop line shows while dragging',await p.evaluate(()=>!!document.querySelector('.tg-dropline')));
    await shot(p,'group-dragging');
    await p.mouse.up();await sleep(400);
    await t.ok(p,'the whole group moved after the last task',([last])=>{const ch=[...document.querySelectorAll('#list > *')];const w=document.querySelector('#list .tkgroup'),l=document.querySelector(`#list .task[data-id="${last}"]`);return ch.indexOf(w)>ch.indexOf(l)},[last]);
    t.is('pencil not toggled by the hold, name not in edit mode',await p.evaluate(()=>!document.querySelector('#list .tkgroup.tg-sel')&&!document.querySelector('#list .tg-name[contenteditable="true"]')));
    await shot(p,'group-moved');
    // v116 deadline: past date -> "!" and "(overdue)"
    const bb2=await p.locator('#list .tkgroup .tg-bar').boundingBox();await p.mouse.click(bb2.x+bb2.width-4,bb2.y+4);await sleep(150);
    await p.locator('#list .tkgroup .tg-pen').click();await sleep(150);
    await p.fill('.pop [data-tgpdue]','2020-01-15');await p.dispatchEvent('.pop [data-tgpdue]','change');await sleep(300);await p.mouse.click(5,5);await sleep(200);
    await t.ok(p,'overdue group shows ! and (overdue)',()=>{const w=document.querySelector('#list .tkgroup');return !!w.querySelector('.tg-excl')&&/overdue/.test(w.querySelector('.tg-od').textContent)});
    await shot(p,'group-overdue');
    await p.click('#list .tkgroup .tg-bar [data-tgfold]');await sleep(250);
    await t.ok(p,'folded line too',()=>!!document.querySelector('#list .tg-fhead .tg-excl')&&!!document.querySelector('#list .tg-fhead .tg-od'));
    await shot(p,'group-overdue-folded');
    t.is('no page errors',!errs.length);if(errs.length)console.log(errs);
  }finally{await br.close()}t.done()})();
