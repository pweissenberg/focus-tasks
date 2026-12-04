/* ---------- v106 (Pedro): a satisfying sound when a task is ticked ----------
   S.prefs.checkSound: 'pop' | 'ding' | 'chime' | 'bubble' | 'coin' | 'marimba' (default) | 'off'. Picked in Settings
   ("Sound when you tick a task", plays as you pick). Plays on the task checkbox (task or step) and Focus mode's done button,
   not on microtasks. Web Audio only, no files. */
const CHECK_SOUNDS=[['pop','Pop'],['ding','Ding'],['chime','Chime'],['bubble','Bubble'],['coin','Coin'],['marimba','Marimba'],['off','Off']];
const checkSnd=()=>S.prefs.checkSound||'marimba';
// v107: wait for the audio clock to run (a suspended context plays late and clipped), schedule 50 ms ahead, and
// fire before the list handlers re-render (a busy main thread made the start land late and sound different)
let csLast=0;
function playCheck(kind){
  kind=kind||checkSnd();if(kind==='off'||!ensureAudio())return;
  const now=performance.now();if(now-csLast<80)return;csLast=now;
  if(actx.state!=='running'){actx.resume().then(()=>csPlay(kind)).catch(()=>{});return}
  csPlay(kind)}
function csPlay(kind){const a=actx,t0=a.currentTime+.05;
  const out=a.createGain();out.gain.value=.9;out.connect(a.destination);
  const tone=(f,at,dur,{type='sine',vol=.3,to=null,att=.005}={})=>{const o=a.createOscillator(),g=a.createGain();o.type=type;
    o.frequency.setValueAtTime(f,t0+at);if(to)o.frequency.exponentialRampToValueAtTime(to,t0+at+Math.min(dur,.12));
    g.gain.setValueAtTime(0,t0+at);g.gain.linearRampToValueAtTime(vol,t0+at+att);g.gain.exponentialRampToValueAtTime(.0008,t0+at+dur);
    o.connect(g);g.connect(out);o.start(t0+at);o.stop(t0+at+dur+.05)};
  if(kind==='pop'){tone(520,0,.11,{to:1150,vol:.38});tone(1400,.03,.08,{vol:.08})}
  else if(kind==='ding'){tone(1318.5,0,.9,{vol:.22});tone(2637,0,.45,{vol:.06});tone(3951,0,.2,{vol:.03})}
  else if(kind==='chime'){tone(783.99,0,.5,{vol:.2});tone(1174.66,.09,.75,{vol:.2});tone(2349.3,.09,.3,{vol:.04})}
  else if(kind==='bubble'){tone(280,0,.16,{to:950,vol:.32});tone(600,.07,.12,{to:1500,vol:.12})}
  else if(kind==='coin'){tone(987.77,0,.09,{type:'square',vol:.07});tone(1318.5,.08,.4,{type:'square',vol:.07})}
  else if(kind==='marimba'){tone(523.25,0,.35,{vol:.3,att:.003});tone(2093,0,.08,{vol:.08,att:.002});tone(659.25,.11,.45,{vol:.28,att:.003});tone(2637,.11,.08,{vol:.07,att:.002})}
}
document.addEventListener('change',e=>{const b=e.target.closest&&e.target.closest('#list [data-act="done"]');if(!b||!b.checked)return;
  const r=b.closest('.task'),t=r&&byId(r.dataset.id);if(t&&mgWould(t))return;playCheck(ruleSound(t))},true);
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('[data-fmdone]'))playCheck(ruleSound(typeof FM!=='undefined'&&FM&&byId(FM.id)))},true);
// v109 (Pedro): a Task style rule can pick the sound (r.sound; '' = the Settings sound). First matching rule with a sound wins.
function ruleSound(t){if(!t)return null;t=t.stepOf?byId(t.stepOf)||t:t;const r=styleRules().find(r=>r.on&&r.sound&&srMatch(r,t));return r?r.sound:null}
{const _c=srCardHTML;srCardHTML=function(r){const h=_c.apply(this,arguments);
  const sel=`<div class="sr-row"><span>Sound</span><select data-srf="sound" aria-label="Sound when ticked"><option value="">Same as Settings</option>${CHECK_SOUNDS.map(([k,l])=>`<option value="${k}"${r.sound===k?' selected':''}>${l}</option>`).join('')}</select><button type="button" class="linkbtn" data-srplay title="Play">▶</button></div>`;
  return h.replace('<div class="sr-row sr-chk">',sel+'<div class="sr-row sr-chk">')}}
document.addEventListener('change',e=>{const i=e.target;if(!i.matches||!i.matches('.sr-card [data-srf="sound"]'))return;
  const r=styleRules().find(x=>x.id===i.closest('[data-srid]').dataset.srid);if(!r)return;r.sound=i.value||null;save();if(r.sound)playCheck(r.sound)});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('.sr-card [data-srplay]');if(!b)return;e.preventDefault();
  playCheck(b.previousElementSibling.value||checkSnd())},true);
{const _os=openSettings;openSettings=function(){_os.apply(this,arguments);const f=modal&&modal.querySelector('form.settings');if(!f)return;
  f.querySelector('.modal-actions').insertAdjacentHTML('beforebegin',`<div class="fld cs-set"><span>SOUND WHEN YOU TICK A TASK</span><div class="cs-row" role="radiogroup" aria-label="Sound when you tick a task">${CHECK_SOUNDS.map(([k,l])=>`<button type="button" class="cs-opt${checkSnd()===k?' on':''}" data-csnd="${k}" role="radio" aria-checked="${checkSnd()===k}">${k==='off'?'':'<i>♪</i>'}${l}</button>`).join('')}</div></div>`);
  f.querySelector('.cs-row').onclick=e=>{const b=e.target.closest('[data-csnd]');if(!b)return;e.preventDefault();S.prefs.checkSound=b.dataset.csnd;save();
    f.querySelectorAll('[data-csnd]').forEach(x=>{x.classList.toggle('on',x===b);x.setAttribute('aria-checked',x===b)});playCheck(b.dataset.csnd)}}}
