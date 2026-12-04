// v118 (272): a task with microtasks and comments shows the comments beside the microtasks, split by a thin line.
const {chromium}=require('playwright');
const {open,sleep,checks,shot}=require('./harness');
const t=checks();
(async()=>{const br=await chromium.launch();
  try{
    for(const [w,dark] of [[1440,false],[390,true]]){
    const {p,errs}=await open(br,{w,h:900,dark});
    const id=await p.evaluate(()=>{const r=[...document.querySelectorAll('#list .task')].find(r=>r.querySelector('.name').textContent==='Tanzania');return r.dataset.id});
    const R=`#list .task[data-id="${id}"]`;
    await p.hover(R);await p.click(`${R} [data-mtadd]`,{force:true});await p.keyboard.type('Call the ministry');await p.keyboard.press('Enter');await p.keyboard.type('Send the draft');await p.keyboard.press('Tab');await sleep(250);
    t.is(`${w}: no split without comments`,await p.evaluate(id=>!document.querySelector(`[data-mtfor="${id}"]`).classList.contains('mt-split'),id));
    await p.click(`${R} [data-cmt]`,{force:true});await sleep(200);await p.fill('#cm-text','Waiting for the new numbers');await p.click('.cm-form .btn.primary');await sleep(300);await p.click('.cmts [data-x]');await sleep(250);
    await t.ok(p,`${w}: microtasks left, line, comments right`,id=>{const b=document.querySelector(`[data-mtfor="${id}"]`);if(!b||!b.classList.contains('mt-split'))return false;
      const c=b.querySelector('.mt-cmts'),m=b.querySelector('.mt-col');return /Waiting for the new numbers/.test(c.textContent)&&m.querySelectorAll('.mt').length===2&&parseFloat(getComputedStyle(c)[innerWidth>600?'borderLeftWidth':'borderTopWidth'])<=1},id);
    t.is(`${w}: only my comments, so no name; no sideways scroll`,await p.evaluate(id=>{const c=document.querySelector(`[data-mtfor="${id}"] .mt-cmts`);return !c.querySelector('.mc-h b')&&c.scrollWidth<=c.clientWidth},id));
    if(w>600){const d=await p.locator(`[data-mtfor="${id}"] .mc-div`).boundingBox(),b=await p.locator(`[data-mtfor="${id}"]`).boundingBox();
      await p.mouse.move(d.x+4,d.y+d.height/2);await p.mouse.down();await p.mouse.move(b.x+b.width*.3,d.y+d.height/2,{steps:5});await p.mouse.up();await sleep(300);
      t.is(`${w}: dragging the line resizes the columns`,await p.evaluate(id=>{const b=document.querySelector(`[data-mtfor="${id}"]`),c=b.querySelector('.mt-col');const r=c.getBoundingClientRect().width/b.getBoundingClientRect().width;return r<.4&&r>.2},id))}
    await shot(p,`micro-comments-${w}`);
    await p.click(`[data-mtfor="${id}"] .mc-c`);await sleep(200);
    t.is(`${w}: clicking a comment opens the comments`,await p.evaluate(()=>!!document.querySelector('.modal.cmts')));
    await p.click('.cmts [data-x]');await sleep(150);
    // ticking a microtask still works inside the split box
    await p.click(`[data-mtfor="${id}"] .mt-check input`);await sleep(200);
    t.is(`${w}: microtask tick works`,await p.evaluate(id=>!!document.querySelector(`[data-mtfor="${id}"] .mt.on`),id));
    t.is(`${w}: no page errors`,!errs.length);if(errs.length)console.log(errs);await p.close()}
  }finally{await br.close()}t.done()})();
