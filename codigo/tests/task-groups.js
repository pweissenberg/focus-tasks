// v104 (266): task groups. Icon makes a group, drag onto a grouped task joins it (not a subtask), drag inside nests,
// bar click cycles left -> right -> box -> left, name click edits.
const {chromium}=require('playwright');
const {open,sleep,checks,shot}=require('./harness');
const t=checks();
(async()=>{const br=await chromium.launch();
  try{
    const {p,errs}=await open(br,{w:1440,h:900});
    const drag=(from,to,fy=.5)=>p.evaluate(([from,to,fy])=>{const a=document.querySelector(`#list .task[data-id="${from}"]`),b=document.querySelector(`#list .task[data-id="${to}"]`);
      const dt=new DataTransfer(),r=b.getBoundingClientRect(),o={bubbles:true,cancelable:true,dataTransfer:dt,clientX:r.left+r.width/2,clientY:r.top+r.height*fy};
      a.querySelector('.name').dispatchEvent(new MouseEvent('mousedown',{bubbles:true}));a.dispatchEvent(new DragEvent('dragstart',{bubbles:true,dataTransfer:dt}));
      b.dispatchEvent(new DragEvent('dragover',o));b.dispatchEvent(new DragEvent('drop',o));a.dispatchEvent(new DragEvent('dragend',{bubbles:true}))},[from,to,fy]);
    const rows=p.locator('#list .task[style*="--depth: 0"]');
    const n=await rows.count();t.is('has example rows',n>=3);
    const a=rows.nth(0),aid=await a.getAttribute('data-id');
    await a.hover();await a.locator('[data-tgrp]').click();await sleep(250);
    await t.ok(p,'group created around the task',id=>{const w=document.querySelector('#list .tkgroup');return !!w&&w.querySelector(`.task[data-id="${id}"]`)&&w.querySelector('.tg-name').textContent==='Group'&&w.classList.contains('tg-left')},aid);
    // drag the 3rd root onto the middle of the grouped task: joins, not a subtask
    const c=p.locator('#list .task[style*="--depth: 0"]').nth(2),cid=await c.getAttribute('data-id');
    const ga=p.locator(`#list .task[data-id="${aid}"]`);
    await drag(cid,aid);await sleep(300);
    await t.ok(p,'dragged task joined the group as a top-level task',([aid,cid])=>{const S=window.__S;const w=document.querySelector('#list .tkgroup');const r=w&&w.querySelector(`.task[data-id="${cid}"]`);return !!r&&r.style.getPropertyValue('--depth').trim()==='0'},[aid,cid]);
    await shot(p,'groups-two');
    // drag it again onto the first task (now same group) -> subtask
    const c2=p.locator(`#list .task[data-id="${cid}"]`);
    await drag(cid,aid);await sleep(300);
    await t.ok(p,'inside the group, dragging onto another task makes a subtask',cid=>{const r=document.querySelector(`#list .tkgroup .task[data-id="${cid}"]`);return !!r&&r.style.getPropertyValue('--depth').trim()==='1'},cid);
    await shot(p,'groups-left');
    const bar=p.locator('#list .tkgroup .tg-bar');const bb=await bar.boundingBox();
    await p.mouse.click(bb.x+bb.width/2,bb.y+4);await sleep(200);
    await t.ok(p,'bar click moves it right',()=>document.querySelector('#list .tkgroup').classList.contains('tg-right'));
    await shot(p,'groups-right');
    const bb2=await p.locator('#list .tkgroup .tg-bar').boundingBox();await p.mouse.click(bb2.x+bb2.width/2,bb2.y+4);await sleep(200);
    await t.ok(p,'second click outlines the tasks',()=>document.querySelector('#list .tkgroup').classList.contains('tg-box'));
    await shot(p,'groups-box');
    const wb=await p.locator('#list .tkgroup').boundingBox();await p.mouse.click(wb.x+wb.width-3,wb.y+wb.height/2);await sleep(200);
    await t.ok(p,'third click goes back to the left',()=>document.querySelector('#list .tkgroup').classList.contains('tg-left'));
    await p.locator('#list .tg-name').click();await p.keyboard.press('Control+A');await p.keyboard.type('Grupo 1');await p.keyboard.press('Enter');await sleep(200);
    await t.ok(p,'name edited',()=>document.querySelector('#list .tg-name').textContent==='Grupo 1');
    await sleep(1200);await p.reload();await sleep(1200);
    await t.ok(p,'group kept after reload',()=>{const w=document.querySelector('#list .tkgroup');return !!w&&w.querySelector('.tg-name').textContent==='Grupo 1'});
    await shot(p,'groups-final');
    // icon on a grouped task removes it; group disappears when empty
    const ga2=p.locator(`#list .task[data-id="${aid}"]`);await ga2.hover();await ga2.locator('[data-tgrp]').click();await sleep(250);
    await t.ok(p,'removing the only member drops the group',()=>!document.querySelector('#list .tkgroup'));
    t.is('no page errors',!errs.length);if(errs.length)console.log(errs);
  }finally{await br.close()}t.done()})();
