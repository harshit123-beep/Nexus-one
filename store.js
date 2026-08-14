/* ============================================================
   NexusOne — Reactive store, router, and shared UI utilities.
   No framework: a tiny observable store + hash router.
   ============================================================ */

const Store = {
  state: {
    orgId: 'org_nexus',
    theme: localStorage.getItem('nx_theme') || 'light',
    accent: localStorage.getItem('nx_accent') || 'vermillion',
    sidebarCollapsed: false,
    route: location.hash || '#/dashboard',
    copilotOpen: false,
    notifOpen: false,
    userMenuOpen: false,
    presence: 'online',
    authed: sessionStorage.getItem('nx_authed') === '1',
  },
  listeners: [],
  subscribe(fn){ this.listeners.push(fn); },
  emit(){ this.listeners.forEach(fn=>fn(this.state)); },
  set(patch){ Object.assign(this.state, patch); this.emit(); },
  get org(){ return ORGS.find(o=>o.id===this.state.orgId); },
  get entitlements(){ return this.org.entitlements; },
};

/* ---------- Helpers ---------- */
function el(html){ const t=document.createElement('template'); t.innerHTML=html.trim(); return t.content.firstElementChild; }
function $(sel, root=document){ return root.querySelector(sel); }
function $$(sel, root=document){ return [...root.querySelectorAll(sel)]; }
function esc(s){ return String(s??'').replace(/[&<>"]/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }

function avatar(userOrId, size=32){
  const u = typeof userOrId==='string' ? user(userOrId) : userOrId;
  const s = size;
  const img = u.img ? `<img src="${u.img}" alt="">` : esc(u.initials||'?');
  const pres = u.presence ? `<span class="presence ${u.presence}" title="${u.presence}"></span>` : '';
  return `<span class="avatar" style="width:${s}px;height:${s}px;font-size:${Math.round(s*0.36)}px;background:${u.tone||'var(--paper-2)'};color:#fff" title="${esc(u.name||'')}">${img}${pres}</span>`;
}
function avatarPlain(userOrId, size=32){
  const u = typeof userOrId==='string' ? user(userOrId) : userOrId;
  return `<span class="avatar" style="width:${size}px;height:${size}px;font-size:${Math.round(size*0.36)}px;background:${u.tone||'var(--paper-2)'};color:#fff">${esc(u.initials||'?')}</span>`;
}

/* Parse the seed relative timestamps into display strings (kept as given) */
function fmtTime(t){ return t; }

/* ---------- CSV export ---------- */
/* rows: array of arrays (first row = header). Triggers a client-side download. */
function downloadCSV(filename, rows){
  const esc=(v)=>{ const s=String(v??''); return /[",\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s; };
  const csv=rows.map(r=>r.map(esc).join(',')).join('\r\n');
  const blob=new Blob([csv],{type:'text/csv;charset=utf-8;'});
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a'); a.href=url; a.download=filename; document.body.appendChild(a); a.click();
  setTimeout(()=>{ a.remove(); URL.revokeObjectURL(url); },100);
}

/* ---------- Toasts ---------- */
/* action (optional): { label, onClick } — renders an inline button (used for Undo). */
function toast(title, body, kind='info', ms=4200, action=null){
  let wrap = $('.toasts'); if(!wrap){ wrap=el('<div class="toasts"></div>'); document.body.appendChild(wrap); }
  const iconName = {ok:'check2', warn:'alert', danger:'alert', info:'info'}[kind]||'info';
  const t = el(`<div class="toast ${kind}">
    <span class="ti" style="color:var(--${kind==='ok'?'ok':kind==='warn'?'warn':kind==='danger'?'danger':'info'})">${icon(iconName)}</span>
    <div class="tt"><div class="n">${esc(title)}</div>${body?`<div class="d">${esc(body)}</div>`:''}</div>
    ${action?`<button class="toast-action">${esc(action.label)}</button>`:''}
  </div>`);
  const dismiss=()=>{ if(t._gone)return; t._gone=true; t.style.transition='opacity .3s, transform .3s'; t.style.opacity='0'; t.style.transform='translateX(20px)'; setTimeout(()=>t.remove(),320); };
  if(action){ $('.toast-action',t).addEventListener('click',()=>{ action.onClick&&action.onClick(); dismiss(); }); }
  wrap.appendChild(t);
  const timer=setTimeout(dismiss, ms);
  t.addEventListener('mouseenter',()=>clearTimeout(timer));
  return t;
}
/* Generic Undo: run an action now, and offer to reverse it via a toast button. */
function withUndo(title, body, undoFn, kind='ok', ms=6000){
  toast(title, body, kind, ms, { label:'Undo', onClick:()=>{ try{ undoFn(); }catch(e){} } });
}

/* ---------- Modal ---------- */
function modal({title, body, footer, size='', onMount}){
  closeModal();
  const ov = el(`<div class="overlay" id="nx-modal">
    <div class="modal ${size}">
      <div class="modal-head"><h3>${esc(title)}</h3><button class="icon-btn" data-close>${icon('x')}</button></div>
      <div class="modal-body"></div>
      ${footer?`<div class="modal-foot"></div>`:''}
    </div>
  </div>`);
  $('.modal-body', ov).innerHTML = typeof body==='string'?body:'';
  if(typeof body!=='string') $('.modal-body', ov).appendChild(body);
  if(footer){ const f=$('.modal-foot', ov); if(typeof footer==='string') f.innerHTML=footer; else f.appendChild(footer); }
  document.body.appendChild(ov);
  ov.addEventListener('click', e=>{ if(e.target===ov || e.target.closest('[data-close]')) closeModal(); });
  if(onMount) onMount(ov);
  return ov;
}
function closeModal(){ const m=$('#nx-modal'); if(m) m.remove(); }

/* ---------- Popover menu ---------- */
function popover(anchor, items){
  closePopover();
  const r = anchor.getBoundingClientRect();
  const m = el(`<div class="menu" id="nx-pop"></div>`);
  items.forEach(it=>{
    if(it.sep){ m.appendChild(el('<div class="menu-sep"></div>')); return; }
    const mi = el(`<div class="menu-item ${it.danger?'danger':''}">${it.icon?icon(it.icon):''}<span>${esc(it.label)}</span></div>`);
    mi.addEventListener('click', ()=>{ closePopover(); it.onClick&&it.onClick(); });
    m.appendChild(mi);
  });
  document.body.appendChild(m);
  const mw = m.offsetWidth;
  let left = r.left; if(left+mw>window.innerWidth-8) left = r.right-mw;
  m.style.left = Math.max(8,left)+'px';
  m.style.top = (r.bottom+6)+'px';
  setTimeout(()=>document.addEventListener('click', closePopover, {once:true}),0);
}
function closePopover(){ const p=$('#nx-pop'); if(p) p.remove(); }

/* ---------- Charts (lightweight inline SVG) ---------- */
const Chart = {
  line(data, {w=520,h=140,pad=8,color='var(--accent)',fill=true,area=0.12,labels=null,tips=true}={}){
    const max=Math.max(...data), min=Math.min(...data);
    const rng=(max-min)||1;
    const step=(w-pad*2)/(data.length-1);
    const pts=data.map((v,i)=>[pad+i*step, h-pad-((v-min)/rng)*(h-pad*2)]);
    const d=pts.map((p,i)=>(i?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1)).join(' ');
    const areaD = fill ? d+` L${pts.at(-1)[0].toFixed(1)} ${h-pad} L${pad} ${h-pad} Z` : '';
    const gid='g'+Math.random().toString(36).slice(2,7);
    return `<svg viewBox="0 0 ${w} ${h}" width="100%" preserveAspectRatio="none" style="display:block" class="chart-svg">
      <defs><linearGradient id="${gid}" x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stop-color="${color}" stop-opacity="${area}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>
      ${fill?`<path d="${areaD}" fill="url(#${gid})"/>`:''}
      <path d="${d}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      ${pts.map((p,i)=>i===pts.length-1?`<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="3.2" fill="${color}"/>`:'').join('')}
      ${tips?pts.map((p,i)=>`<circle class="ch-pt" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="8" fill="transparent" data-tip="${labels&&labels[i]?esc(labels[i])+': ':''}${data[i]}"/>`).join(''):''}
    </svg>`;
  },
  spark(data, {w=90,h=30,color='var(--accent)'}={}){ return Chart.line(data,{w,h,pad:3,color,fill:true,area:.18,tips:false}); },
  bars(data, {w=520,h=160,pad=10,color='var(--accent)',labels=true,tips=true}={}){
    const max=Math.max(...data.map(d=>d.v))||1;
    const bw=(w-pad*2)/data.length;
    return `<svg viewBox="0 0 ${w} ${h}" width="100%" style="display:block" class="chart-svg">
      ${data.map((d,i)=>{
        const bh=((d.v/max)*(h-pad*2-16));
        const x=pad+i*bw+bw*0.18, y=h-pad-16-bh, ww=bw*0.64;
        return `<g>
          <rect class="${tips?'ch-bar':''}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${ww.toFixed(1)}" height="${Math.max(2,bh).toFixed(1)}" rx="4" fill="${d.c||color}"${tips?` data-tip="${esc(d.k)}: ${d.v}"`:''}/>
          ${labels?`<text x="${(x+ww/2).toFixed(1)}" y="${h-4}" font-size="9" font-family="var(--font-mono)" fill="var(--ink-3)" text-anchor="middle">${esc(d.k)}</text>`:''}
        </g>`;
      }).join('')}
    </svg>`;
  },
  donut(segments, {size=132,stroke=18}={}){
    const total=segments.reduce((a,s)=>a+s.v,0)||1;
    const r=(size-stroke)/2, c=2*Math.PI*r; let off=0;
    const arcs=segments.map(s=>{ const len=(s.v/total)*c; const pct=Math.round((s.v/total)*100); const el=`<circle class="ch-arc" cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="${s.c}" stroke-width="${stroke}" stroke-dasharray="${len.toFixed(2)} ${(c-len).toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}" transform="rotate(-90 ${size/2} ${size/2})" stroke-linecap="butt" data-tip="${esc(s.k)}: ${s.v} (${pct}%)"/>`; off+=len; return el; }).join('');
    return `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" class="chart-svg">
      <circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="var(--line)" stroke-width="${stroke}"/>
      ${arcs}
      <text x="${size/2}" y="${size/2-2}" text-anchor="middle" font-family="var(--font-display)" font-size="26" fill="var(--ink)">${total}</text>
      <text x="${size/2}" y="${size/2+16}" text-anchor="middle" font-family="var(--font-mono)" font-size="9" fill="var(--ink-3)" letter-spacing="1">TOTAL</text>
    </svg>`;
  },
  dualLine(a,b, {w=520,h=170,pad=10,ca='var(--ink-3)',cb='var(--accent)',la='Ideal',lb='Actual'}={}){
    const all=[...a,...b]; const max=Math.max(...all),min=Math.min(...all,0); const rng=(max-min)||1;
    const yOf=(v)=>h-pad-((v-min)/rng)*(h-pad*2);
    const step=(w-pad*2)/(Math.max(a.length,b.length)-1);
    const line=(data,color,dash)=>{
      const d=data.map((v,i)=>(i?'L':'M')+(pad+i*step).toFixed(1)+' '+yOf(v).toFixed(1)).join(' ');
      return `<path d="${d}" fill="none" stroke="${color}" stroke-width="2" ${dash?'stroke-dasharray="5 4"':''} stroke-linecap="round"/>`; };
    const tipPts=(data,label)=>data.map((v,i)=>`<circle class="ch-pt" cx="${(pad+i*step).toFixed(1)}" cy="${yOf(v).toFixed(1)}" r="8" fill="transparent" data-tip="${esc(label)} · ${esc(i+1)}: ${v}"/>`).join('');
    return `<svg viewBox="0 0 ${w} ${h}" width="100%" style="display:block" class="chart-svg">${line(a,ca,true)}${line(b,cb,false)}${tipPts(a,la)}${tipPts(b,lb)}</svg>`;
  }
};

/* ---------- Chart tooltips (delegated, works for any [data-tip] chart element) ---------- */
(function(){
  let tipEl=null;
  function ensure(){ if(!tipEl){ tipEl=el('<div class="chart-tip" role="tooltip"></div>'); document.body.appendChild(tipEl); } return tipEl; }
  function hide(){ if(tipEl){ tipEl.classList.remove('show'); } }
  document.addEventListener('mousemove', e=>{
    const t = e.target.closest && e.target.closest('.ch-pt,.ch-bar,.ch-arc');
    if(!t){ hide(); return; }
    const tip=ensure();
    tip.textContent = t.getAttribute('data-tip')||'';
    tip.classList.add('show');
    let x=e.clientX+12, y=e.clientY-10;
    const bw=tip.offsetWidth, bh=tip.offsetHeight;
    if(x+bw>window.innerWidth-8) x=e.clientX-bw-12;
    if(y<8) y=e.clientY+18;
    tip.style.left=x+'px'; tip.style.top=y+'px';
  }, true);
  document.addEventListener('mouseleave', hide, true);
})();

/* ---------- Router ---------- */
const Router = {
  routes: {},
  register(pattern, handler){ this.routes[pattern]=handler; },
  resolve(){
    const hash = location.hash || '#/dashboard';
    Store.state.route = hash;
    const path = hash.replace(/^#/,'');
    const parts = path.split('/').filter(Boolean); // e.g. ['chat','c_general']
    const base = parts[0]||'dashboard';
    const param = parts[1];
    return {base, param, path};
  }
};

/* Entitlement check for module gating */
function moduleEnabled(mod){ const e=Store.entitlements; return e[mod]!==false; }

/* Convenience: current user */
function me(){ return user(CURRENT_USER_ID); }
