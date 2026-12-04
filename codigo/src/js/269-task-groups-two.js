/* ---------- v110 (Pedro): one task in two groups ----------
   t.group2 = a second group id (top-level tasks only). The group icon on a grouped task opens a menu: remove from each
   group, "Also in" another group, or "Also in a new group". A shared task joins two groups end to end: tgWrap (replaces
   266's) gathers linked groups as a chain (g1 members, the shared task, g2 members...), the shared task is the last row
   of the first group's frame and the next group's bar / outline reaches up over it (--tg-up / --tg-dn, measured), so it
   is the last of one group and the first of the other. A group can share at most 2 tasks (one per end), no loops.
   Dragging a task that is in two groups takes it out of the second one. Test tests/task-groups-two.js */
const tgById=id=>id&&tgroups().find(g=>g.id===id)||null;
const tgIdsOf=t=>[t.group,t.group2].filter(id=>id&&tgById(id));
const tgShared=gid=>S.tasks.filter(t=>!t.parentId&&t.group&&t.group2&&(t.group===gid||t.group2===gid));
function tgLinked(gid){const seen=new Set([gid]),q=[gid];while(q.length){const g=q.shift();tgShared(g).forEach(t=>[t.group,t.group2].forEach(x=>{if(!seen.has(x)){seen.add(x);q.push(x)}}))}return seen}
function tgCanAdd(t,h){if(t.group2||!t.group||h===t.group)return false;return tgShared(t.group).length<2&&tgShared(h).length<2&&!tgLinked(t.group).has(h)}
function openTgMenu(anchor,t){
  const mine=tgIdsOf(t).map(tgById),others=t.group2?[]:tgroups().filter(g=>tgCanAdd(t,g.id));
  openPop(anchor,`<div class="acct-menu tg-menu" role="menu" aria-label="Groups of this task">
    ${mine.map(g=>`<button type="button" role="menuitem" data-tgout="${g.id}">Remove from "${esc(g.name)}"</button>`).join('')}
    ${t.group2?'<p class="tgm-note">This task is in two groups (the most).</p>':`<div class="asg-h">Also in</div>${others.map(g=>`<button type="button" role="menuitem" data-tgalso="${g.id}">${groupIcon} ${esc(g.name)}</button>`).join('')||'<p class="tgm-note">No other group can take it.</p>'}<button type="button" role="menuitem" data-tgalso="new">+ Also in a new group</button>`}</div>`,el=>{
    el.addEventListener('click',e=>{const o=e.target.closest('[data-tgout]'),a=e.target.closest('[data-tgalso]');if(!o&&!a)return;
      if(o){const g=tgById(o.dataset.tgout);if(t.group===o.dataset.tgout){t.group=t.group2||undefined;if(!t.group)delete t.group}delete t.group2;closePop();commit();if(g)toast(`"${t.name}" left "${g.name}".`);return}
      let h=a.dataset.tgalso;if(h==='new'){const g={id:uid(),name:tgNewName(),side:'left',color:tgFreeColor()};tgroups().push(g);h=g.id}
      t.group2=h;closePop();commit();toast(`"${t.name}" is now in "${tgById(t.group).name}" and "${tgById(h).name}".`)})});
}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#list [data-tgrp]');if(!b)return;
  const r=b.closest('.task'),t=r&&byId(r.dataset.id);if(!t||!tgIdsOf(t).length)return; // no group: 266 creates one
  e.preventDefault();e.stopPropagation();openTgMenu(b,t)},true);
// dragging a task in two groups takes it out of the second one (266 then handles the first)
document.addEventListener('drop',e=>{if(!dragId||!e.target.closest||!e.target.closest('#list'))return;const x=byId(dragId);if(x&&x.group2)delete x.group2},true);
// the row icon title and the On hold chip name both groups
{const _row=row;row=function(t){const el=_row.apply(this,arguments);if(!t.group2||t.parentId)return el;
  const ns=tgIdsOf(t).map(id=>tgById(id).name);const b=el.querySelector('[data-tgrp]');if(b){b.title=`In "${ns.join('" and "')}". Click for options`;b.classList.add('two')}
  const h=el.querySelector('.tg-held');if(h)h.lastChild.textContent=' '+ns.join(' + ');return el}}
tgWrap=function(){
  if(!['tasks','long','project'].includes(S.ui.view))return;
  let seg=0,cur=null;const blocks=[],byTask=new Map();
  [...list.children].forEach(el=>{
    if(el.classList.contains('task')&&el.style.getPropertyValue('--depth').trim()==='0'){
      const t=byId(el.dataset.id),gs=t&&!t.done&&!t.onHold?tgIdsOf(t):[];
      cur={els:[el],t,gs,seg};blocks.push(cur);if(gs.length)byTask.set(t.id,cur);return}
    if(cur&&(el.classList.contains('task')||el.hasAttribute('data-mtfor'))){cur.els.push(el);return}
    cur=null;seg++;
  });
  // groups present per segment, then chains of linked groups
  const segs=new Map();blocks.forEach(b=>{if(!b.gs.length)return;if(!segs.has(b.seg))segs.set(b.seg,[]);segs.get(b.seg).push(b)});
  const made=[];
  segs.forEach(bl=>{
    const mem=new Map();bl.forEach(b=>b.gs.forEach(g=>{if(!mem.has(g))mem.set(g,[]);mem.get(g).push(b)}));
    const links=new Map();bl.forEach(b=>{if(b.gs.length===2){const [a,c]=b.gs;[[a,c],[c,a]].forEach(([p,q])=>{if(!links.has(p))links.set(p,[]);links.get(p).push({to:q,b})})}});
    const done=new Set();
    [...mem.keys()].forEach(start=>{if(done.has(start))return;
      // walk to an end of the chain, then along it
      let end=start,prev=null,guard=0;while(guard++<50){const nx=(links.get(end)||[]).find(l=>l.to!==prev&&!done.has(l.to));if(!nx||nx.to===start)break;prev=end;end=nx.to;if((links.get(end)||[]).length<2)break}
      const order=[];let g=end,from=null;const used=new Set();guard=0;
      while(g&&!used.has(g)&&guard++<50){used.add(g);const ln=(links.get(g)||[]).filter(l=>l.to!==from&&!used.has(l.to));order.push({g,next:ln[0]||null});from=g;g=ln[0]?ln[0].to:null}
      // which direction: the one whose first row comes first
      const firstIdx=x=>Math.min(...mem.get(x).map(b=>blocks.indexOf(b)));
      if(order.length>1&&firstIdx(order[order.length-1].g)<firstIdx(order[0].g)){const gs2=order.map(o=>o.g).reverse();order.length=0;gs2.forEach((x,i)=>order.push({g:x,next:i<gs2.length-1?(links.get(x)||[]).find(l=>l.to===gs2[i+1]):null}))}
      order.forEach(o=>done.add(o.g));
      const anchor=Math.min(...order.map(o=>firstIdx(o.g)));const anchorEl=blocks[anchor].els[0];
      const ph=document.createElement('div');anchorEl.before(ph);
      let prevShared=null;
      order.forEach((o,i)=>{const g=tgById(o.g);if(!g)return;
        const shNext=o.next?o.next.b:null;
        const own=mem.get(o.g).filter(b=>b!==prevShared&&b!==shNext);
        const w=document.createElement('div');w.className='tkgroup tg-'+(g.side||'left');w.dataset.tgroup=g.id;w.title='';
        w.innerHTML=`<div class="tg-bar" data-tgside title="Click to change the line"><span class="tg-name" data-tgname title="Click to rename">${esc(g.name)}</span><button type="button" class="tg-pen" data-tgpen title="Line style" aria-label="Change the line of ${esc(g.name)}">${icons.pencil}</button></div>`;
        tgVars(w,g);if(tgSel===g.id)w.classList.add('tg-sel');
        own.forEach(b=>b.els.forEach(el=>w.appendChild(el)));
        if(shNext){ // room on the shared row for the next group's bar when this frame does not pad that side
          const nx=tgById(order[i+1]&&order[i+1].g),ns=nx&&nx.side||'left',me=g.side||'left';
          if(nx&&ns!=='box'&&me!==ns){const pad=document.createElement('div');pad.className='tg-shpad tg-sh-'+ns+(me==='box'?' in-box':'');shNext.els.forEach(el=>pad.appendChild(el));w.appendChild(pad)}
          else shNext.els.forEach(el=>w.appendChild(el))}
        if(prevShared){w.classList.add('tg-up');w._sh=prevShared;const pg=tgById(order[i-1].g);if(pg&&(pg.side||'left')===(g.side||'left')&&g.side!=='box')w.classList.add('tg-up-same')}if(shNext){w.classList.add('tg-dn');w._shd=shNext}
        ph.before(w);made.push(w);prevShared=shNext});
      ph.remove();
    });
  });
  tgMeasure(made);
};
function tgMeasure(ws){
  ws=ws||[...list.querySelectorAll('.tkgroup.tg-up,.tkgroup.tg-dn')];
  ws.forEach(w=>{const r=w.getBoundingClientRect();
    const span=b=>{const a=b.els[0].getBoundingClientRect(),z=b.els[b.els.length-1].getBoundingClientRect();return {top:a.top,bot:z.bottom,mid:(a.top+z.bottom)/2}};
    if(w._sh&&w._sh.els[0].isConnected){const s=span(w._sh);w.style.setProperty('--tg-up',Math.max(0,r.top-s.top+2)+'px');w.style.setProperty('--tg-upb',Math.max(0,r.top-s.top+6)+'px')}
    if(w._shd&&w._shd.els[0].isConnected){const s=span(w._shd);w.style.setProperty('--tg-dn',Math.max(0,r.bottom-s.bot-2)+'px')}})}
if(window.ResizeObserver){let q=0;new ResizeObserver(()=>{cancelAnimationFrame(q);q=requestAnimationFrame(()=>tgMeasure())}).observe(list)}

/* v112 (Pedro): a new group takes a color no other group uses (red first, then the palette) */
const TG_COLORS=[null,'#3d6fd6','#4e9a5b','#8e5cc9','#d08a3c','#2a9d9a','#d0607f','#c9a227','#5f6f86'];
function tgFreeColor(){const used=new Set(tgroups().map(g=>g.color||null));return TG_COLORS.find(c=>!used.has(c))||TG_COLORS[tgroups().length%TG_COLORS.length]}
{const _c=tgCreate;tgCreate=function(t){const col=tgFreeColor();_c.apply(this,arguments);const g=tgroups()[tgroups().length-1];if(g&&col){g.color=col;commit()}}}
