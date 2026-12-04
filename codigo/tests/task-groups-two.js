// v110 (269): a task in two groups joins them end to end (last of one, first of the next), menu on the group icon.
const {chromium}=require('playwright');
const {open,sleep,checks,shot,state}=require('./harness');
const t=checks();
(async()=>{const br=await chromium.launch();
  try{
    const {p,errs}=await open(br,{w:1440,h:1000});
    const drag=(from,to,fy=.5)=>p.evaluate(([from,to,fy])=>{const a=document.querySelector(`#list .task[data-id="${from}"]`),b=document.querySelector(`#list .task[data-id="${to}"]`);
      const dt=new DataTransfer(),r=b.getBoundingClientRect(),o={bubbles:true,cancelable:true,dataTransfer:dt,clientX:r.left+r.width/2,clientY:r.top+r.height*fy};
      a.querySelector('.name').dispatchEvent(new MouseEvent('mousedown',{bubbles:true}));a.dispatchEvent(new DragEvent('dragstart',{bubbles:true,dataTransfer:dt}));
      b.dispatchEvent(new DragEvent('dragover',o));b.dispatchEvent(new DragEvent('drop',o));a.dispatchEvent(new DragEvent('dragend',{bubbles:true}))},[from,to,fy]);
    for(let i=0;i<5;i++){const h=p.locator('#list .task.hold[style*="--depth: 0"] [data-act="hold"]').first();if(!await h.count())break;await h.click();await sleep(250);await p.keyboard.press('Escape')}
    // add two plain tasks so there are 4+ roots
    for(const n of ['Task four','Task five']){await p.fill('#c-name',n);await p.press('#c-name','Enter');await sleep(250)}
    const ids=await p.evaluate(()=>[...document.querySelectorAll('#list .task[style*="--depth: 0"]')].map(r=>r.dataset.id));
    t.is('has 4 roots',ids.length>=4);const [a,b,c,d]=ids;
    const icon=async id=>{const r=p.locator(`#list .task[data-id="${id}"]`);await r.hover();await r.locator('[data-tgrp]').click();await sleep(250)};
    await icon(a);await drag(b,a);await sleep(300);
    await icon(c);await drag(d,c);await sleep(300);
    {const st=await state(p);t.is('the second new group got another color',st.taskGroups.length===2&&(st.taskGroups[0].color||null)!==(st.taskGroups[1].color||null))}
    t.is('two groups',await p.evaluate(()=>document.querySelectorAll('#list .tkgroup').length)===2);
    await p.evaluate(()=>document.querySelectorAll('.toast').forEach(x=>x.remove()));
    await icon(b);
    t.is('icon on a grouped task opens the menu',await p.evaluate(()=>!!document.querySelector('.pop .tg-menu [data-tgalso]')));
    const other=await p.evaluate(()=>{const x=document.querySelector('.pop [data-tgalso]:not([data-tgalso="new"])');return x&&x.dataset.tgalso});
    await p.click(`.pop [data-tgalso="${other}"]`);await sleep(400);
    await t.ok(p,'shared task is the last row of the first group, the second group follows right after',([b])=>{
      const ws=[...document.querySelectorAll('#list .tkgroup')];if(ws.length!==2)return false;
      const r1=[...ws[0].querySelectorAll(':scope>.task,:scope>.tg-shpad>.task')].filter(x=>x.style.getPropertyValue('--depth').trim()==='0'),r2=[...ws[1].querySelectorAll(':scope>.task')];
      return r1[r1.length-1].dataset.id===b&&ws[0].nextElementSibling===ws[1]&&ws[1].classList.contains('tg-up')&&parseFloat(ws[1].style.getPropertyValue('--tg-up'))>20},[b]);
    await t.ok(p,'second bar reaches up over the shared task',([b])=>{const ws=document.querySelectorAll('#list .tkgroup');const bar=ws[1].querySelector('.tg-bar').getBoundingClientRect(),row=document.querySelector(`#list .task[data-id="${b}"]`).getBoundingClientRect();return bar.top<row.bottom-5&&bar.top>row.top-2},[b]);
    let s=await state(p);t.is('saved as group + group2',!!s.tasks.find(x=>x.id===b).group2);
    await shot(p,'groups-shared');
    await p.evaluate(()=>{const ws=document.querySelectorAll('#list .tkgroup');ws.forEach(w=>{})});
    // box style on the second group
    await p.locator('#list .tkgroup').nth(1).locator('.tg-bar').click({position:{x:15,y:60}});await sleep(150);
    await p.locator('#list .tkgroup').nth(1).locator('.tg-pen').click();await sleep(150);await p.click('.pop [data-tgpside="box"]');await sleep(250);await p.mouse.click(5,5);
    await shot(p,'groups-two-box');
    if(!await p.evaluate(()=>document.querySelectorAll('#list .tkgroup')[1].classList.contains('tg-sel'))){const wb=await p.locator('#list .tkgroup').nth(1).boundingBox();await p.mouse.click(wb.x+wb.width-2,wb.y+wb.height/2)}await sleep(150);await p.locator('#list .tkgroup').nth(1).locator('.tg-pen').click();await sleep(150);await p.click('.pop [data-tgpside="left"]');await sleep(200);await p.mouse.click(5,5);
    if(!await p.evaluate(()=>document.querySelectorAll('#list .tkgroup')[0].classList.contains('tg-sel')))await p.locator('#list .tkgroup').nth(0).locator('.tg-bar').click({position:{x:15,y:8}});await sleep(150);await p.locator('#list .tkgroup').nth(0).locator('.tg-pen').click();await sleep(150);await p.click('.pop [data-tgpside="box"]');await sleep(250);await p.mouse.click(5,5);await sleep(200);
    await t.ok(p,'outline first, bar second: the bar clears the shared row',([b])=>{const ws=document.querySelectorAll('#list .tkgroup');const bar=ws[1].querySelector('.tg-bar').getBoundingClientRect(),row=document.querySelector(`#list .task[data-id="${b}"]`).getBoundingClientRect();return ws[0].classList.contains('tg-box')&&bar.right<=row.left+1},[b]);
    await shot(p,'groups-two-box1');
    // menu: remove from the second group
    await icon(b);await p.locator('.pop [data-tgout]').nth(1).click();await sleep(300);
    s=await state(p);t.is('removed from the second group only',!s.tasks.find(x=>x.id===b).group2&&!!s.tasks.find(x=>x.id===b).group);
    t.is('no page errors',!errs.length);if(errs.length)console.log(errs);
  }finally{await br.close()}t.done()})();
