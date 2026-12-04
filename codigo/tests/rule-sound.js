// v109: a Task style rule picks the tick sound
const {chromium}=require('playwright');const {open,sleep,checks,state}=require('./harness');const t=checks();
(async()=>{const br=await chromium.launch();const {p,errs}=await open(br,{w:1440,h:900});
await p.evaluate(()=>{window.__played=[];const AC=window.AudioContext;const o=AC.prototype.createOscillator;AC.prototype.createOscillator=function(){const x=o.call(this);const s=x.frequency.setValueAtTime.bind(x.frequency);x.frequency.setValueAtTime=(f,tm)=>{window.__played.push(f);return s(f,tm)};return x}});
await p.click('#acctBtn');await sleep(150);await p.click('[data-settings]');await sleep(250);
await p.click('[data-sradd]');await sleep(200);
t.is('rule has a sound select',await p.locator('.sr-card [data-srf="sound"]').count()===1);
const nm=await p.evaluate(()=>document.querySelector('#list .task:not(.hold) .name').textContent.split(' ')[0]);await p.fill('.sr-card [data-srf=kw]',nm);await p.press('.sr-card [data-srf=kw]','Tab');await p.selectOption('.sr-card [data-srf="sound"]','coin');await sleep(300);
let s=await state(p);t.is('rule sound saved',s.prefs.styleRules[0].sound==='coin');
await p.keyboard.press('Escape');await sleep(200);await p.evaluate(()=>{document.querySelectorAll('.modal-back').forEach(m=>m.remove())});
await p.evaluate(()=>window.__played=[]);
const r=p.locator('#list .task:not(.hold)').first();await r.locator('[data-act="done"]').click({force:true});await sleep(800);
t.is('ticking plays the rule sound (coin 987 Hz)',await p.evaluate(()=>window.__played.includes(987.77)));
t.is('no errors',!errs.length);if(errs.length)console.log(errs);await br.close();t.done()})();
