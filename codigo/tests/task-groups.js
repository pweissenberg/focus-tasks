// v104 (266): task groups. Icon makes a group, drag onto a grouped task joins it (not a subtask), drag inside nests,
// bar click shows a pencil, pencil opens the line popover (v106), name click edits.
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
    for(let i=0;i<5;i++){const h=p.locator('#list .task.hold[style*="--depth: 0"] [data-act="hold"]').first();if(!await h.count())break;await h.click();await sleep(250);await p.keyboard.press('Escape')}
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
    await p.mouse.click(bb.x+bb.width/2,bb.y+bb.height-6);await sleep(200);
    await t.ok(p,'bar click shows the pencil (side unchanged)',()=>{const w=document.querySelector('#list .tkgroup');return w.classList.contains('tg-sel')&&w.classList.contains('tg-left')&&getComputedStyle(w.querySelector('.tg-pen')).display!=='none'});
    await p.locator('#list .tkgroup .tg-pen').click();await sleep(200);
    await t.ok(p,'pencil opens the line popover',()=>!!document.querySelector('.pop .tgpop')&&document.querySelectorAll('.pop [data-tgpside]').length===3&&document.querySelectorAll('.pop [data-tgpline]').length===4);
    await shot(p,'groups-pop');
    await p.click('.pop [data-tgpside="right"]');await sleep(150);
    await t.ok(p,'Right moves the bar right',()=>document.querySelector('#list .tkgroup').classList.contains('tg-right'));
    await p.click('.pop [data-tgpline="dotted"]');await p.click('.pop .tgp-sw [data-sw="#3d6fd6"]');await p.check('.pop [data-tgpglow]');
    await p.locator('.pop [data-tgpw]').fill('5');await sleep(200);
    await t.ok(p,'line style, color, glow and thickness applied',()=>{const w=document.querySelector('#list .tkgroup'),a=getComputedStyle(w.querySelector('.tg-bar'),'::after');
      return a.borderLeftStyle==='dotted'&&a.borderLeftWidth==='5px'&&a.borderLeftColor==='rgb(61, 111, 214)'&&w.classList.contains('tg-glow')});
    await shot(p,'groups-right');
    await p.click('.pop [data-tgpside="box"]');await sleep(200);
    await t.ok(p,'Around outlines the tasks',()=>{const w=document.querySelector('#list .tkgroup');return w.classList.contains('tg-box')&&getComputedStyle(w,'::before').borderTopStyle==='dotted'});
    await shot(p,'groups-box');
    await p.click('.pop [data-tgpside="left"]');await p.click('.pop [data-tgpline="dashed"]');await p.click('.pop .tgp-sw [data-sw=""]');await p.uncheck('.pop [data-tgpglow]');await p.keyboard.press('Escape');await p.mouse.click(5,5);await sleep(200);
    await t.ok(p,'back to the left, dashed red',()=>{const w=document.querySelector('#list .tkgroup');return w.classList.contains('tg-left')&&!w.classList.contains('tg-glow')&&!document.querySelector('.pop .tgpop')});
    await p.locator('#list .tg-name').click();await p.keyboard.press('Control+A');await p.keyboard.type('Grupo 1');await p.keyboard.press('Enter');await sleep(200);
    await t.ok(p,'name edited',()=>document.querySelector('#list .tg-name').textContent==='Grupo 1');
    await sleep(1200);await p.reload();await sleep(1200);
    await t.ok(p,'group kept after reload',()=>{const w=document.querySelector('#list .tkgroup');return !!w&&w.querySelector('.tg-name').textContent==='Grupo 1'});
    await shot(p,'groups-final');
    // icon on a grouped task removes it; group disappears when empty
    const ga2=p.locator(`#list .task[data-id="${aid}"]`);await ga2.hover();await ga2.locator('[data-tgrp]').click();await sleep(200);await p.click('.pop [data-tgout]');await sleep(250); // v110: the icon opens a menu
    await t.ok(p,'removing the only member drops the group',()=>!document.querySelector('#list .tkgroup'));
    t.is('no page errors',!errs.length);if(errs.length)console.log(errs);
  }finally{await br.close()}t.done()})();
