/* ---------- v106 (Pedro): the final tick of a task with open microtasks is refused twice ----------
   Ticking the task when it is the last (or only) step and some microtask is not ticked: the tick is undone and the
   microtask box shakes left-right once (the folded "N microtasks" pill too; a folded row shows its box for a moment).
   The third try goes through. Tries count per task for 2 minutes. CSS end of 328-check-sound.css; test tests/v106.js */
const MG={};
function mgShake(t){
  const row=list.querySelector(`.task[data-id="${t.id}"]`);
  let box=list.querySelector(`[data-mtfor="${t.id}"]`),temp=false;
  if(!box&&row){const was=t.mtClosed;t.mtClosed=false;row.insertAdjacentHTML('afterend',microHTML(t));t.mtClosed=was;box=row.nextElementSibling;temp=true;
    box.style.setProperty('--depth',row.style.getPropertyValue('--depth'));box.classList.add('mg-temp')}
  if(!box)return;
  box.classList.remove('mg-shake');void box.offsetWidth;box.classList.add('mg-shake');
  setTimeout(()=>{if(temp)box.remove();else box.classList.remove('mg-shake')},temp?1800:600);
}
function mgWould(t){ // would the next tick be refused? (no side effects; 268 asks before playing the sound)
  if(!t||t.done||t.stepOf||stepsLeft(t)>1||!microOf(t).some(m=>!m.done&&m.name.trim()))return false;
  const r=MG[t.id];return !(r&&Date.now()-r.at<120000&&r.n>=2)}
function mgRefuse(t){
  if(!t||t.done||t.stepOf||stepsLeft(t)>1)return false;
  if(!microOf(t).some(m=>!m.done&&m.name.trim()))return false;
  const now=Date.now(),r=MG[t.id];const n=r&&now-r.at<120000?r.n:0;
  if(n>=2){delete MG[t.id];return false}
  MG[t.id]={n:n+1,at:now};mgShake(t);return true;
}
list.addEventListener('change',e=>{const b=e.target.closest('[data-act="done"]');if(!b||!b.checked)return;
  const r=b.closest('.task'),t=r&&byId(r.dataset.id);
  if(mgRefuse(t)){b.checked=false;e.stopImmediatePropagation()}},true);
