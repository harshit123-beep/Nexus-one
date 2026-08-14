/* ============================================================
   NexusOne — App shell: navigation, topbar, palette, copilot, routing.
   ============================================================ */

const NAV = [
  {id:'dashboard', label:'Home', icon:'home', module:null},
  {id:'activity', label:'Activity', icon:'activity', module:null},
  {id:'chat', label:'Chat', icon:'chat', module:'chat', badge:()=>totalUnread()},
  {id:'teams', label:'Teams', icon:'teams', module:'teams'},
  {id:'calendar', label:'Calendar', icon:'calendar', module:'calendar'},
  {id:'meetings', label:'Meetings', icon:'video', module:'meetings'},
  {id:'files', label:'Files', icon:'files', module:'files'},
  {id:'documents', label:'Documents', icon:'fileText', module:'files'},
  {id:'projects', label:'Projects', icon:'projects', module:'projects'},
  {id:'hr', label:'HR', icon:'hr', module:'hr'},
  {id:'tickets', label:'Tickets', icon:'tickets', module:'tickets', badge:()=>TICKETS.filter(t=>t.breach).length||null},
  {id:'workflows', label:'Workflows', icon:'route', module:'workflows'},
  {id:'analytics', label:'Analytics', icon:'analytics', module:'analytics'},
  {id:'search', label:'Search', icon:'search', module:null},
  {id:'apps', label:'Apps', icon:'apps', module:'apps'},
];
const NAV_ADMIN = [
  {id:'settings', label:'Settings', icon:'settings', module:null},
  {id:'admin', label:'Admin', icon:'admin', module:'admin', roles:['org_admin','it_admin','super_admin']},
];

function totalUnread(){ return CHANNELS.reduce((a,c)=>a+(c.unread||0),0)+DMS.reduce((a,d)=>a+(d.unread||0),0) || null; }

/* ---------------- Shell render ---------------- */
function applyAccent(name){
  const root=document.documentElement;
  if(!name || name==='vermillion') root.removeAttribute('data-accent');
  else root.setAttribute('data-accent', name);
}
function renderShell(){
  const s = Store.state;
  document.documentElement.setAttribute('data-theme', s.theme);
  applyAccent(s.accent);
  const app = $('#app');
  app.innerHTML = '';
  app.appendChild(renderSidebar());
  const main = el(`<div class="main"></div>`);
  main.appendChild(renderTopbar());
  const page = el(`<div class="page" id="page"></div>`);
  main.appendChild(page);
  app.appendChild(main);
  app.appendChild(renderCopilotFab());
  app.appendChild(renderCopilotPanel());
  renderRoute();
}

function renderSidebar(){
  const s = Store.state;
  const org = Store.org;
  const collapsed = s.sidebarCollapsed;
  const sb = el(`<aside class="sidebar ${collapsed?'collapsed':''}" id="sidebar"></aside>`);
  sb.appendChild(el(`<div class="brand">
    <div class="mark">N</div>
    <div class="name">Nexus<b>One</b></div>
  </div>`));

  const orgBtn = el(`<button class="org-switch" title="Switch organization">
    <span class="org-logo">${esc(org.short)}</span>
    <span class="org-meta"><span class="n truncate">${esc(org.name)}</span><span class="p">${esc(org.plan)}</span></span>
    ${collapsed?'':icon('chevronDown','',)}
  </button>`);
  orgBtn.addEventListener('click', ()=>openOrgSwitcher(orgBtn));
  sb.appendChild(orgBtn);

  const nav = el(`<nav class="nav"></nav>`);
  nav.appendChild(el(`<div class="section-label">Workspace</div>`));
  NAV.forEach(item=>{
    if(item.module && !moduleEnabled(item.module)) return;
    nav.appendChild(navItem(item));
  });
  nav.appendChild(el(`<div class="section-label">Administration</div>`));
  NAV_ADMIN.forEach(item=>{
    if(item.module && !moduleEnabled(item.module)) return;
    if(item.roles && !item.roles.includes(me().role)) return;
    nav.appendChild(navItem(item));
  });
  sb.appendChild(nav);

  // Footer: current user + presence
  const u = me();
  const foot = el(`<div class="sidebar-foot"></div>`);
  const profile = el(`<button class="nav-item" style="width:100%" title="${esc(u.name)}">
    ${avatar(u,30)}
    <span class="nav-label"><span style="display:block;font-weight:600;font-size:13px" class="truncate">${esc(u.name)}</span><span class="tiny muted" style="text-transform:capitalize">${esc(s.presence)}</span></span>
    ${collapsed?'':icon('more')}
  </button>`);
  profile.addEventListener('click', (e)=>openProfileMenu(profile));
  foot.appendChild(profile);
  sb.appendChild(foot);
  return sb;
}

function navItem(item){
  const {base} = Router.resolve();
  const active = base===item.id;
  const badge = item.badge ? item.badge() : null;
  const b = el(`<button class="nav-item ${active?'active':''}" data-nav="${item.id}" title="${esc(item.label)}">
    ${icon(item.icon)}
    <span class="nav-label">${esc(item.label)}</span>
    ${badge?`<span class="nav-badge">${badge}</span>`:''}
  </button>`);
  b.addEventListener('click', ()=>{ location.hash = '#/'+item.id; if(window.innerWidth<=820) $('#sidebar').classList.remove('mobile-open'); });
  return b;
}

function renderTopbar(){
  const tb = el(`<header class="topbar"></header>`);
  const menuBtn = el(`<button class="icon-btn menu-toggle" aria-label="Menu">${icon('menu')}</button>`);
  menuBtn.addEventListener('click', ()=> $('#sidebar').classList.toggle('mobile-open'));
  tb.appendChild(menuBtn);

  const collapseBtn = el(`<button class="icon-btn collapse-toggle" aria-label="Toggle sidebar" title="Collapse sidebar (⌘\\)">${icon('list')}</button>`);
  collapseBtn.addEventListener('click', ()=>{ Store.set({sidebarCollapsed:!Store.state.sidebarCollapsed}); renderShell(); });
  tb.appendChild(collapseBtn);

  const search = el(`<button class="search-trigger" aria-label="Search NexusOne">
    ${icon('search')}<span>Search people, messages, files, tasks…</span><span class="kbd">⌘K</span>
  </button>`);
  search.addEventListener('click', openCommandPalette);
  tb.appendChild(search);

  tb.appendChild(el(`<div class="spacer"></div>`));

  // Quick new
  const newBtn = el(`<button class="btn primary sm" style="height:34px">${icon('plus')}<span class="new-label">New</span></button>`);
  newBtn.addEventListener('click', ()=>openQuickCreate(newBtn));
  tb.appendChild(newBtn);

  // Theme
  const themeBtn = el(`<button class="icon-btn" aria-label="Toggle theme" title="Toggle theme">${icon(Store.state.theme==='dark'?'sun':'moon')}</button>`);
  themeBtn.addEventListener('click', toggleTheme);
  tb.appendChild(themeBtn);

  // Notifications
  const unread = NOTIFICATIONS.filter(n=>n.unread).length;
  const bell = el(`<button class="icon-btn" aria-label="Notifications" title="Notifications">${icon('bell')}${unread?'<span class="dot"></span>':''}</button>`);
  bell.addEventListener('click', (e)=>{ e.stopPropagation(); toggleNotifications(); });
  tb.appendChild(bell);

  // Copilot
  const cop = el(`<button class="icon-btn" aria-label="AI Copilot" title="AI Copilot (⌘J)" style="color:var(--accent)">${icon('copilot')}</button>`);
  cop.addEventListener('click', toggleCopilot);
  tb.appendChild(cop);

  // Avatar
  const av = el(`<button class="icon-btn" style="width:auto" aria-label="Profile">${avatar(me(),30)}</button>`);
  av.addEventListener('click', ()=>openProfileMenu(av));
  tb.appendChild(av);
  return tb;
}

function toggleTheme(){
  const t = Store.state.theme==='dark'?'light':'dark';
  localStorage.setItem('nx_theme', t);
  Store.set({theme:t});
  renderShell();
}

/* ---------------- Org switcher ---------------- */
function openOrgSwitcher(anchor){
  const items = ORGS.map(o=>({
    label: o.name + (o.id===Store.state.orgId?'  ✓':''),
    icon:'building',
    onClick:()=>{ if(o.id!==Store.state.orgId){ Store.set({orgId:o.id}); location.hash='#/dashboard'; renderShell(); toast('Switched organization', o.name+' · '+o.plan, 'info'); } }
  }));
  items.push({sep:true});
  items.push({label:'Manage organizations', icon:'settings', onClick:()=>{ location.hash='#/admin'; }});
  popover(anchor, items);
}

/* ---------------- Profile menu ---------------- */
function openProfileMenu(anchor){
  const presenceOpts = [['online','Online'],['away','Away'],['meeting','In a meeting'],['dnd','Do not disturb'],['offline','Appear offline']];
  const items = [
    {label:'Set status', icon:'smile', onClick:()=>openStatusPicker()},
    {sep:true},
    ...presenceOpts.map(([p,l])=>({label:(Store.state.presence===p?'● ':'   ')+l, onClick:()=>{ Store.set({presence:p}); USER_MAP[CURRENT_USER_ID].presence=p; renderShell(); toast('Status updated', l, 'ok'); }})),
    {sep:true},
    {label:'Profile & preferences', icon:'settings', onClick:()=>location.hash='#/settings'},
    {label:'Keyboard shortcuts', icon:'cpu', onClick:showShortcuts},
    {sep:true},
    {label:'Sign out', icon:'logout', danger:true, onClick:signOut},
  ];
  popover(anchor, items);
}
function openStatusPicker(){
  modal({title:'Set a status', size:'', body:`
    <div class="field"><label>Status message</label><input class="input" id="st-msg" placeholder="e.g. Heads-down on Aurora GA" maxlength="80"></div>
    <div class="row wrap gap8">
      ${['🎯 Focusing','☕ Coffee break','🏠 Working from home','🌴 On leave','📞 In a call'].map(s=>`<button class="chip pointer" data-preset="${s}">${s}</button>`).join('')}
    </div>`,
    footer:`<button class="btn" data-close>Cancel</button><button class="btn primary" id="st-save">Save status</button>`,
    onMount:(ov)=>{
      $$('[data-preset]',ov).forEach(b=>b.addEventListener('click',()=>$('#st-msg',ov).value=b.dataset.preset));
      $('#st-save',ov).addEventListener('click',()=>{ closeModal(); toast('Status set', $('#st-msg',ov).value||'Cleared', 'ok'); });
    }});
}
function signOut(){ sessionStorage.removeItem('nx_authed'); Store.set({authed:false}); location.hash='#/login'; renderAuth(); }

function showShortcuts(){
  modal({title:'Keyboard shortcuts', body:`
    <div class="grid g2" style="gap:8px">
      ${[['⌘K / Ctrl+K','Command palette'],['⌘J','Toggle AI Copilot'],['⌘\\','Collapse sidebar'],['G then H','Go to Home'],['G then C','Go to Chat'],['G then P','Go to Projects'],['⌘/','This help'],['Esc','Close overlays']].map(([k,d])=>`<div class="row between" style="padding:8px 10px;border:1px solid var(--line);border-radius:8px"><span>${d}</span><span class="kbd">${k}</span></div>`).join('')}
    </div>`, footer:`<button class="btn primary" data-close>Got it</button>`});
}

/* ---------------- Quick create ---------------- */
function openQuickCreate(anchor){
  popover(anchor, [
    {label:'New message', icon:'chat', onClick:()=>location.hash='#/chat'},
    {label:'New task', icon:'projects', onClick:()=>openNewTask()},
    {label:'New ticket', icon:'tickets', onClick:()=>openNewTicket()},
    {label:'New meeting', icon:'video', onClick:()=>location.hash='#/meetings'},
    {label:'New document', icon:'fileText', onClick:()=>{ location.hash='#/documents'; toast('New document','Blank collaborative doc created','ok'); }},
    {label:'Upload file', icon:'upload', onClick:()=>{ location.hash='#/files'; setTimeout(openUpload,200); }},
    {sep:true},
    {label:'Request leave', icon:'calendar', onClick:openLeaveRequest},
  ]);
}

/* ---------------- Notifications ---------------- */
function toggleNotifications(){
  closeNotifPanel();
  if(Store.state.notifOpen){ Store.state.notifOpen=false; return; }
  Store.state.notifOpen=true;
  const p = el(`<div class="notif-panel" id="notif-panel">
    <div class="card-head"><h3 style="font-size:16px">Notifications</h3><button class="btn ghost sm" id="mark-all">Mark all read</button></div>
    <div style="max-height:420px;overflow-y:auto">
      ${NOTIFICATIONS.map(n=>`<div class="notif-item ${n.unread?'unread':''}" data-route="${n.route}" data-id="${n.id}">
        <span class="notif-ico">${icon(n.icon)}</span>
        <div style="flex:1;min-width:0"><div style="font-weight:600;font-size:13px">${esc(n.title)}</div><div class="tiny muted">${esc(n.body)}</div></div>
        <div class="tiny muted mono">${esc(n.time)}</div>
      </div>`).join('')}
    </div>
    <div style="padding:10px 14px;border-top:1px solid var(--line)"><button class="btn ghost sm block" id="notif-settings">Notification preferences</button></div>
  </div>`);
  document.body.appendChild(p);
  $('#mark-all',p).addEventListener('click', ()=>{ NOTIFICATIONS.forEach(n=>n.unread=false); closeNotifPanel(); renderShell(); });
  $('#notif-settings',p).addEventListener('click', ()=>{ closeNotifPanel(); location.hash='#/settings'; });
  $$('.notif-item',p).forEach(it=>it.addEventListener('click', ()=>{ const n=NOTIFICATIONS.find(x=>x.id===it.dataset.id); if(n)n.unread=false; closeNotifPanel(); location.hash=it.dataset.route; renderShell(); }));
  setTimeout(()=>document.addEventListener('click', closeNotifPanel, {once:true}),0);
}
function closeNotifPanel(){ const p=$('#notif-panel'); if(p)p.remove(); Store.state.notifOpen=false; }

/* ---------------- Command palette ---------------- */
function openCommandPalette(){
  closeModal();
  const commands = buildCommands();
  const ov = modal({title:'', size:'', body:'', onMount:(ov)=>{
    const m = $('.modal', ov); m.classList.add('cmdk');
    $('.modal-head', ov).remove();
    const box = el(`<div>
      <div class="cmdk-input">${icon('search')}<input id="cmdk-input" placeholder="Search or run a command…" autocomplete="off"></div>
      <div class="cmdk-results" id="cmdk-results"></div>
    </div>`);
    $('.modal-body', ov).replaceWith(box);
    const input = $('#cmdk-input', box);
    const results = $('#cmdk-results', box);
    let active = 0, flat = [];
    function render(q){
      q=q.toLowerCase().trim();
      const groups = {};
      flat=[];
      commands.filter(c=> !q || c.label.toLowerCase().includes(q) || (c.keywords||'').includes(q) || c.group.toLowerCase().includes(q))
        .slice(0,40).forEach(c=>{ (groups[c.group]=groups[c.group]||[]).push(c); });
      results.innerHTML = Object.keys(groups).map(g=>`<div class="cmdk-group">${g}</div>`+groups[g].map(c=>{
        const idx=flat.push(c)-1;
        return `<div class="cmdk-item" data-i="${idx}"><span class="ico">${icon(c.icon)}</span><div class="t"><div class="n">${esc(c.label)}</div>${c.desc?`<div class="d">${esc(c.desc)}</div>`:''}</div>${c.hint?`<span class="kbd">${c.hint}</span>`:''}</div>`;
      }).join('')).join('') || '<div class="empty" style="padding:30px"><div class="ico">'+icon('search')+'</div><div>No results for “'+esc(q)+'”</div></div>';
      active=0; highlight();
      $$('.cmdk-item',results).forEach(it=>{ it.addEventListener('click',()=>run(+it.dataset.i)); it.addEventListener('mousemove',()=>{active=+it.dataset.i;highlight();}); });
    }
    function highlight(){ $$('.cmdk-item',results).forEach(it=>it.classList.toggle('active', +it.dataset.i===active)); const a=$(`.cmdk-item[data-i="${active}"]`,results); if(a)a.scrollIntoView({block:'nearest'}); }
    function run(i){ const c=flat[i]; if(!c)return; closeModal(); c.action(); }
    input.addEventListener('input', ()=>render(input.value));
    input.addEventListener('keydown', e=>{
      if(e.key==='ArrowDown'){e.preventDefault();active=Math.min(active+1,flat.length-1);highlight();}
      else if(e.key==='ArrowUp'){e.preventDefault();active=Math.max(active-1,0);highlight();}
      else if(e.key==='Enter'){e.preventDefault();run(active);}
    });
    render('');
    setTimeout(()=>input.focus(),30);
  }});
}
function buildCommands(){
  const cmds = [];
  NAV.concat(NAV_ADMIN).forEach(n=>{ if(n.module&&!moduleEnabled(n.module))return; cmds.push({group:'Navigate', icon:n.icon, label:'Go to '+n.label, keywords:n.id, action:()=>location.hash='#/'+n.id}); });
  cmds.push({group:'Actions', icon:'plus', label:'Create new task', action:openNewTask});
  cmds.push({group:'Actions', icon:'tickets', label:'Create new ticket', action:openNewTicket});
  cmds.push({group:'Actions', icon:'video', label:'Start a meeting', action:()=>location.hash='#/meetings'});
  cmds.push({group:'Actions', icon:'copilot', label:'Ask AI Copilot', hint:'⌘J', action:()=>{Store.set({copilotOpen:true});renderShell();}});
  cmds.push({group:'Actions', icon:'moon', label:'Toggle theme', action:toggleTheme});
  cmds.push({group:'Actions', icon:'calendar', label:'Request leave', action:openLeaveRequest});
  USERS.slice(0,12).forEach(u=>cmds.push({group:'People', icon:'users', label:u.name, desc:u.title+' · '+u.location, keywords:u.name.toLowerCase()+u.title.toLowerCase(), action:()=>{location.hash='#/chat';toast('Opening chat',`Direct message with ${u.name}`,'info');}}));
  PROJECTS.forEach(p=>cmds.push({group:'Projects', icon:'projects', label:p.name, desc:p.key+' · '+p.desc, action:()=>location.hash='#/projects/'+p.id}));
  TASKS.slice(0,10).forEach(t=>cmds.push({group:'Tasks', icon:'check2', label:t.key+' · '+t.title, keywords:t.title.toLowerCase(), action:()=>{location.hash='#/projects/'+t.proj;setTimeout(()=>openTaskDetail(t.id),200);}}));
  FILES.forEach(f=>cmds.push({group:'Files', icon:'file', label:f.name, desc:f.folder+' · '+f.cls, action:()=>location.hash='#/files'}));
  return cmds;
}

/* ---------------- Copilot ---------------- */
function renderCopilotFab(){
  const fab = el(`<button class="copilot-fab" aria-label="AI Copilot" title="AI Copilot (⌘J)">${icon('copilot')}</button>`);
  fab.addEventListener('click', toggleCopilot);
  return fab;
}
function toggleCopilot(){ Store.set({copilotOpen:!Store.state.copilotOpen}); const p=$('#copilot-panel'); if(p)p.classList.toggle('open', Store.state.copilotOpen); }

let COPILOT_HISTORY = [
  {who:'ai', text:'Hi Amelia — I\'m your NexusOne Copilot. I only surface information you\'re authorized to see. I noticed **Project Aurora** is trending behind its sprint burndown. Want me to take a look?'}
];
let COP_ACTIONS = {};       // actionId -> 'done' | 'cancelled' (survives re-render)
let COP_BUSY = false;       // true while a response is streaming
function renderCopilotPanel(){
  const p = el(`<aside class="copilot-panel ${Store.state.copilotOpen?'open':''}" id="copilot-panel" aria-label="AI Copilot"></aside>`);
  p.innerHTML = `
    <div class="copilot-head">
      <span class="copilot-orb">${icon('copilot')}</span>
      <div style="flex:1"><div style="font-weight:600">AI Copilot</div><div class="tiny muted">Context-aware · permission-filtered</div></div>
      <button class="icon-btn" id="cop-close">${icon('x')}</button>
    </div>
    <div class="copilot-stream" id="cop-stream"></div>
    <div class="cop-suggest" id="cop-suggest"></div>
    <div class="copilot-composer">
      <div class="composer-box">
        <textarea class="composer-input" id="cop-input" rows="1" placeholder="Ask about projects, meetings, docs…"></textarea>
        <div class="composer-tools"><span class="tiny muted" style="padding-left:6px">${icon('lock')}&nbsp;Access-filtered</span><div style="flex:1"></div><button class="btn accent sm" id="cop-send">${icon('send')}Send</button></div>
      </div>
    </div>`;
  setTimeout(()=>{
    renderCopilotStream(p);
    $('#cop-close',p).addEventListener('click', toggleCopilot);
    $('#cop-send',p).addEventListener('click', ()=>copilotSend(p));
    $('#cop-input',p).addEventListener('keydown', e=>{ if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();copilotSend(p);} });
    renderCopilotSuggest(p);
  },0);
  return p;
}
function copilotSuggestions(){
  // Context-aware: chips adapt to the module you're currently viewing.
  const base = Router.resolve().base;
  const map = {
    projects: ['Why is Aurora behind schedule?','Who has capacity this sprint?','Draft a status update for Aurora'],
    tickets:  ['Which tickets are breaching SLA?','Summarize #incidents today','Escalate the overdue incident'],
    hr:       ['Any leave requests awaiting me?','Summarize team leave this month','Who\'s out this week?'],
    meetings: ['Summarize the Aurora GA Sync','Turn meeting notes into tasks','Find a 30-min slot with Priya'],
    chat:     ['Summarize #incidents today','Draft a reply to Devraj','Catch me up on unread channels'],
    calendar: ['Find a 30-min slot with Priya','What\'s on my calendar tomorrow?','Book an Aurora rebalance sync'],
    analytics:['How\'s productivity trending?','Where are we losing time?','Who is overloaded this sprint?'],
  };
  return map[base] || ['Why is Aurora behind schedule?','Summarize #incidents today','Any leave requests awaiting me?','Who has capacity this sprint?'];
}
function renderCopilotSuggest(p){
  const sug = copilotSuggestions();
  $('#cop-suggest',p).innerHTML = sug.map(s=>`<button class="s">${esc(s)}</button>`).join('');
  $$('#cop-suggest .s',p).forEach(b=>b.addEventListener('click',()=>{ $('#cop-input',p).value=b.textContent; copilotSend(p); }));
}
function renderCopilotStream(p){
  const stream = $('#cop-stream',p); if(!stream) return;
  stream.innerHTML = COPILOT_HISTORY.map((m,i)=>copMsgHTML(m,i)).join('');
  wireStream(stream, p);
  stream.scrollTop = stream.scrollHeight;
}
function wireStream(stream, p){
  // Reflect any already-resolved confirm cards so state survives re-render.
  $$('.cop-confirm[data-action]',stream).forEach(card=>{
    const st = COP_ACTIONS[card.dataset.action];
    if(st==='done')      card.innerHTML = `<span class="tiny" style="color:var(--ok)">${icon('check2')} Confirmed &amp; applied.</span>`;
    else if(st==='cancelled') card.innerHTML = `<span class="tiny muted">Action cancelled.</span>`;
  });
  $$('[data-cop-confirm]',stream).forEach(b=>b.addEventListener('click',()=>copilotConfirm(b.dataset.copConfirm, p)));
  $$('[data-cop-cancel]',stream).forEach(b=>b.addEventListener('click',()=>{
    const card=b.closest('.cop-confirm'); if(card&&card.dataset.action) COP_ACTIONS[card.dataset.action]='cancelled';
    if(card) card.innerHTML='<span class="tiny muted">Action cancelled.</span>';
  }));
  $$('[data-cop-goto]',stream).forEach(b=>b.addEventListener('click',()=>{ location.hash=b.dataset.copGoto; if(window.innerWidth<=820) toggleCopilot(); }));
}
function copMsgHTML(m,i){
  const body = m.html || `<div class="cop-bubble">${mdlite(m.text)}</div>`;
  return `<div class="cop-msg ${m.who}">
    <span class="who">${m.who==='ai'?icon('copilot'):esc(me().initials)}</span>
    <div style="flex:1;min-width:0">${body}</div>
  </div>`;
}
function mdlite(t){ return esc(t).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/\n/g,'<br>'); }

function copilotSend(p){
  if(COP_BUSY) return;
  const input = $('#cop-input',p); const q = input.value.trim(); if(!q)return;
  COPILOT_HISTORY.push({who:'me', text:q}); input.value='';
  renderCopilotStream(p);
  const ans = copilotAnswer(q);
  streamAnswer(p, ans);
}
/* Simulate a model "thinking" then streaming its reply token-by-token. */
function streamAnswer(p, ans){
  COP_BUSY = true;
  const stream = $('#cop-stream',p);
  const send = $('#cop-send',p); if(send){ send.disabled=true; }
  // 1) thinking indicator
  const think = el(`<div class="cop-msg ai" id="cop-thinking"><span class="who">${icon('copilot')}</span>
    <div class="cop-bubble cop-think"><span class="dots"><span></span><span></span><span></span></span></div></div>`);
  stream.appendChild(think); stream.scrollTop=stream.scrollHeight;
  const delay = 420 + Math.random()*260;
  setTimeout(()=>{
    think.remove();
    if(ans.html){
      // Structured cards (with confirm actions) don't typewrite — reveal with a fade.
      COPILOT_HISTORY.push(ans);
      renderCopilotStream(p);
      const last = stream.lastElementChild; if(last){ last.classList.add('cop-reveal'); }
      finishStream(p);
    } else {
      typewriteInto(p, ans);
    }
  }, delay);
}
function typewriteInto(p, ans){
  const stream = $('#cop-stream',p);
  const wrap = el(`<div class="cop-msg ai"><span class="who">${icon('copilot')}</span>
    <div style="flex:1;min-width:0"><div class="cop-bubble" id="cop-live"></div></div></div>`);
  stream.appendChild(wrap);
  const target = $('#cop-live',wrap);
  const full = ans.text || '';
  let i=0;
  const step = ()=>{
    // reveal a few chars per tick for a natural cadence
    i += Math.max(2, Math.round(full.length/90));
    target.innerHTML = mdlite(full.slice(0,i));
    stream.scrollTop = stream.scrollHeight;
    if(i < full.length){ setTimeout(step, 16); }
    else { target.innerHTML = mdlite(full); target.removeAttribute('id'); COPILOT_HISTORY.push(ans); finishStream(p); }
  };
  step();
}
function finishStream(p){
  COP_BUSY=false;
  const send=$('#cop-send',p); if(send) send.disabled=false;
  const inp=$('#cop-input',p); if(inp) inp.focus();
}
function copilotAnswer(q){
  const l = q.toLowerCase();

  // 1) Aurora root-cause + reassignment (flagship)
  if(l.includes('aurora')&&(l.includes('behind')||l.includes('why')||l.includes('schedule')) || (l.includes('why')&&l.includes('behind'))){
    return {who:'ai', html:`<div class="cop-bubble">
      I analyzed <b>Project Aurora</b> across tasks, sprint velocity, and workload — using only data you can access.<br><br>
      <b>Why it's behind:</b><br>
      • Sprint 24 is 58% done with 4 days left; burndown is above the ideal line.<br>
      • <b>Rahul Kapoor</b> is at <b>92% workload</b> and owns the urgent task <b>AUR-128</b> (access-filtered retriever), which blocks 2 others.<br>
      • <b>Priya</b> has 2 unstarted high-priority items (AUR-132, AUR-134).<br><br>
      <b>Recommendation:</b> Move <b>AUR-128</b> from Rahul to <b>Priya Nair</b> (78% load, owns the RAG domain) to unblock the critical path.
      <div class="cop-confirm" data-action="reassign_128">
        <div class="row between mb8"><b style="font-size:13px">Proposed change · requires confirmation</b>${icon('lock')}</div>
        <div class="tiny">Reassign <b>AUR-128</b> → <b>Priya Nair</b>. This will notify both people, update the burndown, and log the action.</div>
        <div class="row gap8 mt12">
          <button class="btn accent sm" data-cop-confirm="reassign_128">${icon('check')}Confirm reassignment</button>
          <button class="btn sm" data-cop-cancel="1">Cancel</button>
        </div>
      </div></div>`};
  }

  // 2) SLA / breached ticket → escalate (NEW confirm-and-act)
  if(l.includes('sla')||l.includes('breach')||l.includes('escalate')||(l.includes('overdue')&&l.includes('incident'))){
    return {who:'ai', html:`<div class="cop-bubble"><b>SLA status — open tickets</b><br><br>
      🔴 <b>INC-2280</b> · SSO login loop (Northwind) — <b>breached</b>, overdue 45m · owner Nadia<br>
      🟠 <b>INC-2288</b> · Copilot latency spike — 2h12m to breach · owner Priya<br>
      🟢 Everything else is within SLA.<br><br>
      <b>Recommendation:</b> Escalate <b>INC-2280</b> to P1, page the IT & Security on-call, and open a bridge.
      <div class="cop-confirm" data-action="escalate_2280">
        <div class="tiny">Escalate <b>INC-2280</b> → <b>Critical (P1)</b>, notify on-call, and log to audit.</div>
        <div class="row gap8 mt12"><button class="btn accent sm" data-cop-confirm="escalate_2280">${icon('zap')}Escalate & page on-call</button><button class="btn sm" data-cop-cancel="1">Not now</button></div>
      </div></div>`};
  }

  // 3) #incidents digest → create ticket
  if(l.includes('incident')||l.includes('#incidents')){
    return {who:'ai', html:`<div class="cop-bubble"><b>#incidents summary — today</b><br><br>
      • <b>INC-2291</b> (file-upload 5xx, eu-west-1): detected 07:41, mitigated 08:20. Root cause: expired credential rotation on storage adapter.<br>
      • Failover to secondary bucket by Dmitri; Ken confirmed error rate back to baseline.<br>
      • Open thread: SSO login loop for Northwind still unresolved (INC-2280).<br><br>
      <span class="tiny muted">Sources: 6 messages in #incidents you have access to.</span>
      <div class="cop-confirm" data-action="postmortem_ticket">
        <div class="tiny">Create a follow-up task: <b>"INC-2291 postmortem & secret-rotation automation"</b> in Zero Trust Rollout, owner Ken.</div>
        <div class="row gap8 mt12"><button class="btn accent sm" data-cop-confirm="postmortem_ticket">${icon('plus')}Create follow-up</button><button class="btn sm" data-cop-goto="#/chat/c_incidents">Open #incidents</button></div>
      </div></div>`};
  }

  // 4) Leave requests awaiting approval (NEW — HR confirm-and-act)
  if((l.includes('leave')||l.includes('time off')||l.includes('pto')||l.includes('out this week'))){
    const pend = LEAVE_REQUESTS.filter(r=>r.status==='Pending'&&r.approver===CURRENT_USER_ID);
    if(pend.length){
      const r=pend[0];
      return {who:'ai', html:`<div class="cop-bubble"><b>Leave awaiting your approval</b><br><br>
        ${pend.map(x=>`• <b>${esc(user(x.user).name)}</b> — ${esc(x.type)}, ${x.days}d (${esc(x.from)} → ${esc(x.to)}) · <i>${esc(x.reason)}</i>`).join('<br>')}<br><br>
        No coverage conflicts on ${esc(user(r.user).name)}'s team during that window.
        <div class="cop-confirm" data-action="approve_${r.id}">
          <div class="tiny">Approve <b>${esc(user(r.user).name)}</b>'s ${esc(r.type)} (${r.days} days)? I'll notify them, update the team calendar, and log it.</div>
          <div class="row gap8 mt12"><button class="btn accent sm" data-cop-confirm="approve_${r.id}">${icon('check')}Approve request</button><button class="btn sm" data-cop-goto="#/hr/leave">Review in HR</button></div>
        </div></div>`};
    }
    return {who:'ai', text:'You have no leave requests awaiting approval right now. Two are pending under other approvers (Elena → Bianca). I can summarize team leave for the month if useful.'};
  }

  // 5) Meeting notes → action items as tasks (NEW — Meetings→Projects)
  if((l.includes('meeting')&&(l.includes('note')||l.includes('task')||l.includes('action')))||l.includes('summarize the aurora')||(l.includes('turn')&&l.includes('task'))){
    return {who:'ai', html:`<div class="cop-bubble"><b>Aurora GA Sync — summary</b> (10:30–11:00, you · Devraj · Priya)<br><br>
      • Retriever ACL work (AUR-128) is the critical blocker for GA.<br>
      • Agreed to add prompt-injection guardrails before enabling external tenants.<br>
      • Devraj to update the GA date in the roadmap after the rebalance.<br><br>
      <b>Detected action items:</b><br>
      1. Add integration tests for permission leakage — <b>Priya</b><br>
      2. Ship prompt-injection guardrails — <b>Nadia</b><br>
      3. Update GA date on roadmap — <b>Devraj</b>
      <div class="cop-confirm" data-action="meeting_tasks">
        <div class="tiny">Create these <b>3 tasks</b> in Project Aurora and assign as detected?</div>
        <div class="row gap8 mt12"><button class="btn accent sm" data-cop-confirm="meeting_tasks">${icon('check')}Create 3 tasks</button><button class="btn sm" data-cop-cancel="1">Discard</button></div>
      </div></div>`};
  }

  // 6) Draft all-hands / announcement → post
  if(l.includes('all-hands')||l.includes('announce')||(l.includes('draft')&&l.includes('update'))){
    return {who:'ai', html:`<div class="cop-bubble"><b>Draft — Q3 All-Hands update</b><br><br>
      "Team — three highlights heading into Thursday's all-hands: (1) The realtime presence service shipped to production, cutting p95 message delivery to 140ms. (2) Sales closed Meridian Logistics (240 seats). (3) Copilot GA is on track pending Aurora's retriever hardening. Thank you to everyone who responded to this morning's incident so quickly."<br><br>
      <span class="tiny muted">Draft only — nothing is posted until you approve.</span>
      <div class="cop-confirm" data-action="post_draft">
        <div class="tiny">Post this to <b>#announcements</b>?</div>
        <div class="row gap8 mt12"><button class="btn accent sm" data-cop-confirm="post_draft">${icon('send')}Post to #announcements</button><button class="btn sm" data-cop-cancel="1">Edit / discard</button></div>
      </div></div>`};
  }

  // 7) Draft a reply (NEW — chat assist, typewritten)
  if(l.includes('draft')&&(l.includes('reply')||l.includes('response')||l.includes('devraj'))){
    return {who:'ai', text:'Here\'s a reply you can drop into the thread with Devraj:\n\n"Thanks Devraj — agreed. I\'ll get AUR-128 reassigned so the retriever work isn\'t blocked, then we can lock the GA date at the rebalance sync. I\'ll send a calendar hold for tomorrow afternoon."\n\nWant me to open the chat so you can paste it, or should I post it for you?'};
  }

  // 8) Catch me up (NEW — cross-module digest, typewritten)
  if(l.includes('catch me up')||l.includes('catch up')||l.includes('what did i miss')||l.includes('unread')){
    const unread = NOTIFICATIONS.filter(n=>n.unread).length;
    return {who:'ai', text:`Here's what changed while you were away — filtered to what you can see:\n\n• ${unread} unread notifications; the most urgent is the SLA breach on INC-2280.\n• Project Aurora slipped further behind on the burndown (AUR-128 still blocking).\n• Priya moved AUR-131 to Done; Maya deployed the presence service to prod.\n• 1 leave request is waiting on your approval (Liam, 5 days).\n\nWant me to triage any of these?`};
  }

  // 9) Capacity / workload (typewritten)
  if(l.includes('capacity')||l.includes('who has')||l.includes('workload')||l.includes('overloaded')){
    const sorted=[...ANALYTICS.workload].sort((a,b)=>a.v-b.v);
    const lines = sorted.map(w=>`• ${user(w.u).name} — ${w.v}% loaded`).join('\n');
    return {who:'ai', text:`Capacity this sprint (lower = more available):\n\n${lines}\n\nKenji and Maya have the most headroom; Rahul is overloaded at the top. Want me to suggest a rebalance?`};
  }

  // 10) Find a time → book meeting
  if((l.includes('find')&&l.includes('slot'))||(l.includes('find')&&l.includes('time'))||l.includes('availability')||l.includes('meeting time')||l.includes('book')){
    return {who:'ai', html:`<div class="cop-bubble">Checking calendars for you, Devraj, and Priya… The first slot where all three are free is <b>tomorrow (Aug 12) 13:30–14:00 UTC</b>.
      <div class="cop-confirm" data-action="book_meeting"><div class="tiny">Create "Aurora rebalance" meeting at that time?</div><div class="row gap8 mt12"><button class="btn accent sm" data-cop-confirm="book_meeting">${icon('check')}Book it</button><button class="btn sm" data-cop-cancel="1">Not now</button></div></div></div>`};
  }

  // Fallback (typewritten)
  return {who:'ai', text:`I searched your authorized workspace for "${q}". I can summarize channels & meetings, analyze projects, draft messages, approve leave, escalate tickets, find meeting times, and recommend task assignments — always filtered to what you're permitted to see, and I always ask before changing data. Try one of the suggestions below.`};
}
function auditNow(actor, act, target, result='success'){
  if(typeof AUDIT_LOGS!=='undefined'){
    const d=new Date(); const ts=`${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}:${String(d.getSeconds()).padStart(2,'0')}`;
    AUDIT_LOGS.unshift({ts, actor, action:act, target, ip:'10.4.30.1', result});
  }
}
function copilotConfirm(action, p){
  // Mark resolved so the card stays "applied" across re-renders.
  COP_ACTIONS[action]='done';
  const box = event?.target?.closest?.('.cop-confirm');
  if(box) box.innerHTML = `<span class="tiny" style="color:var(--ok)">${icon('check2')} Confirmed & applied.</span>`;

  if(action==='reassign_128'){
    const t = TASKS.find(x=>x.id==='t128'); if(t){ t.assignee='u_priya'; }
    ACTIVITY.unshift({id:'a'+Date.now(), actor:CURRENT_USER_ID, verb:'reassigned (via Copilot)', obj:'AUR-128 → Priya Nair', module:'projects', time:'now', icon:'copilot'});
    NOTIFICATIONS.unshift({id:'n'+Date.now(), icon:'projects', title:'Task reassigned to you', body:'AUR-128 · Access-filtered retriever', time:'now', unread:true, module:'projects', route:'#/projects/p_aurora'});
    const rk=ANALYTICS.workload.find(w=>w.u==='u_rahul'); if(rk)rk.v=Math.max(60,rk.v-14);
    const pw=ANALYTICS.workload.find(w=>w.u==='u_priya'); if(pw)pw.v=Math.min(95,pw.v+8);
    auditNow(CURRENT_USER_ID,'task.reassign','AUR-128→u_priya');
    COPILOT_HISTORY.push({who:'ai', html:`<div class="cop-bubble">Done. <b>AUR-128</b> is now assigned to <b>Priya Nair</b>. I've:<br>• Notified Priya and Rahul<br>• Updated the Aurora burndown & workload<br>• Logged the change to the activity feed and audit log<br><br>Rahul's load dropped to ~78%. Want me to schedule a rebalance sync?</div>`});
    renderCopilotStream(p);
    toast('Task reassigned','AUR-128 → Priya Nair · everyone notified','ok');
    refreshAfterCopilot('projects');

  } else if(action==='escalate_2280'){
    const tk = (typeof TICKETS!=='undefined') && TICKETS.find(x=>x.id==='INC-2280');
    if(tk){ tk.priority='Critical'; tk.status='In Progress'; tk.escalated=true; }
    ACTIVITY.unshift({id:'a'+Date.now(), actor:CURRENT_USER_ID, verb:'escalated (via Copilot)', obj:'INC-2280 → P1 · on-call paged', module:'tickets', time:'now', icon:'zap'});
    NOTIFICATIONS.unshift({id:'n'+Date.now(), icon:'tickets', title:'P1 escalation: INC-2280', body:'SSO login loop · on-call paged', time:'now', unread:true, module:'tickets', route:'#/tickets'});
    auditNow(CURRENT_USER_ID,'ticket.escalate','INC-2280→P1');
    COPILOT_HISTORY.push({who:'ai', html:`<div class="cop-bubble">Escalated <b>INC-2280</b> to <b>Critical (P1)</b>. I've paged the IT &amp; Security on-call, opened an incident bridge, and logged it to the audit trail. Nadia has been notified.</div>`});
    renderCopilotStream(p); toast('Incident escalated','INC-2280 → P1 · on-call paged','warn');
    refreshAfterCopilot('tickets');

  } else if(action==='postmortem_ticket'){
    if(typeof TASKS!=='undefined'){
      TASKS.push({id:'t'+Date.now(), key:'VLT-402', proj:'p_zerotrust', title:'INC-2291 postmortem & secret-rotation automation', status:'todo', assignee:'u_ken', priority:'high', points:5, labels:['reliability','security'], due:'2026-08-15'});
    }
    ACTIVITY.unshift({id:'a'+Date.now(), actor:CURRENT_USER_ID, verb:'created follow-up (via Copilot)', obj:'VLT-402 · INC-2291 postmortem', module:'projects', time:'now', icon:'plus'});
    NOTIFICATIONS.unshift({id:'n'+Date.now(), icon:'projects', title:'New task assigned to Ken', body:'VLT-402 · INC-2291 postmortem', time:'now', unread:true, module:'projects', route:'#/projects/p_zerotrust'});
    auditNow(CURRENT_USER_ID,'task.create','VLT-402');
    COPILOT_HISTORY.push({who:'ai', html:`<div class="cop-bubble">Created <b>VLT-402 — INC-2291 postmortem &amp; secret-rotation automation</b> in Zero Trust Rollout, assigned to <b>Ken</b>. It's on the board and Ken's been notified.</div>`});
    renderCopilotStream(p); toast('Follow-up created','VLT-402 → Ken Tanaka','ok');
    refreshAfterCopilot('projects');

  } else if(action.startsWith('approve_')){
    const id=action.slice('approve_'.length);
    const r=(typeof LEAVE_REQUESTS!=='undefined') && LEAVE_REQUESTS.find(x=>x.id===id);
    if(r){ r.status='Approved'; }
    const who=r?user(r.user).name:'the employee';
    ACTIVITY.unshift({id:'a'+Date.now(), actor:CURRENT_USER_ID, verb:'approved leave (via Copilot)', obj:`${who} · ${r?r.days:''}d`, module:'hr', time:'now', icon:'check2'});
    NOTIFICATIONS.unshift({id:'n'+Date.now(), icon:'hr', title:'Your leave was approved', body:`${r?r.type:''} · ${r?r.from:''} → ${r?r.to:''}`, time:'now', unread:true, module:'hr', route:'#/hr/leave'});
    auditNow(CURRENT_USER_ID,'leave.approve', r?`${r.user}:${r.id}`:id);
    COPILOT_HISTORY.push({who:'ai', html:`<div class="cop-bubble">Approved <b>${esc(who)}</b>'s leave. They've been notified, the team calendar is updated, and it's logged. Anything else in your approval queue?</div>`});
    renderCopilotStream(p); toast('Leave approved',`${who} · notified`,'ok');
    refreshAfterCopilot('hr');

  } else if(action==='meeting_tasks'){
    if(typeof TASKS!=='undefined'){
      const base=Date.now();
      TASKS.push(
        {id:'t'+(base+1), key:'AUR-135', proj:'p_aurora', title:'Integration tests for permission leakage', status:'todo', assignee:'u_priya', priority:'high', points:5, labels:['security','testing'], due:'2026-08-15'},
        {id:'t'+(base+2), key:'AUR-136', proj:'p_aurora', title:'Ship prompt-injection guardrails', status:'todo', assignee:'u_nadia', priority:'urgent', points:5, labels:['security'], due:'2026-08-16'},
        {id:'t'+(base+3), key:'AUR-137', proj:'p_aurora', title:'Update GA date on roadmap', status:'todo', assignee:'u_dev', priority:'medium', points:1, labels:['planning'], due:'2026-08-14'},
      );
    }
    ACTIVITY.unshift({id:'a'+Date.now(), actor:CURRENT_USER_ID, verb:'created 3 tasks from meeting (via Copilot)', obj:'Aurora GA Sync action items', module:'projects', time:'now', icon:'copilot'});
    NOTIFICATIONS.unshift({id:'n'+Date.now(), icon:'projects', title:'3 action items assigned', body:'From Aurora GA Sync · Priya, Nadia, Devraj', time:'now', unread:true, module:'projects', route:'#/projects/p_aurora'});
    auditNow(CURRENT_USER_ID,'task.bulk_create','AUR-135,136,137');
    COPILOT_HISTORY.push({who:'ai', html:`<div class="cop-bubble">Created <b>3 tasks</b> in Project Aurora (AUR-135–137) and assigned them to Priya, Nadia, and Devraj. Everyone's been notified and the items are on the board.</div>`});
    renderCopilotStream(p); toast('3 tasks created','From Aurora GA Sync','ok');
    refreshAfterCopilot('projects');

  } else if(action==='post_draft'){
    MESSAGES.c_announce = MESSAGES.c_announce||[];
    ACTIVITY.unshift({id:'a'+Date.now(), actor:CURRENT_USER_ID, verb:'posted announcement (via Copilot)', obj:'Q3 All-Hands update', module:'chat', time:'now', icon:'bell'});
    auditNow(CURRENT_USER_ID,'message.post','#announcements');
    COPILOT_HISTORY.push({who:'ai', html:`<div class="cop-bubble">Posted to <b>#announcements</b>. It'll notify all members per their preferences.</div>`});
    renderCopilotStream(p); toast('Announcement posted','#announcements','ok');
    refreshAfterCopilot('chat');

  } else if(action==='book_meeting'){
    if(typeof EVENTS!=='undefined') EVENTS.push({id:'e'+Date.now(), title:'Aurora rebalance', day:12, start:'13:30', end:'14:00', type:'meeting', attendees:['u_amelia','u_dev','u_priya']});
    ACTIVITY.unshift({id:'a'+Date.now(), actor:CURRENT_USER_ID, verb:'scheduled (via Copilot)', obj:'Aurora rebalance · Aug 12 13:30', module:'calendar', time:'now', icon:'calendar'});
    auditNow(CURRENT_USER_ID,'calendar.create','Aurora rebalance');
    COPILOT_HISTORY.push({who:'ai', html:`<div class="cop-bubble">Booked <b>Aurora rebalance</b> for Aug 12, 13:30–14:00. Invites sent; it's on everyone's calendar.</div>`});
    renderCopilotStream(p); toast('Meeting booked','Aug 12 · 13:30–14:00','ok');
    refreshAfterCopilot('calendar');
  }
}
/* Re-render the shell (badges, feeds) without destroying the Copilot panel's
   open state or scroll, and refresh the current route if it shows the data. */
function refreshAfterCopilot(module){
  renderShell();
  const p=$('#copilot-panel');
  if(p){ p.classList.toggle('open', Store.state.copilotOpen); renderCopilotStream(p); }
  const b=Router.resolve().base;
  if(b===module || (module==='projects'&&b==='dashboard')) renderRoute();
}

/* ---------------- Global keyboard ---------------- */
let gKey=false;
document.addEventListener('keydown', e=>{
  const mod = e.metaKey||e.ctrlKey;
  if(mod && e.key.toLowerCase()==='k'){ e.preventDefault(); openCommandPalette(); }
  else if(mod && e.key.toLowerCase()==='j'){ e.preventDefault(); toggleCopilot(); }
  else if(mod && e.key==='\\'){ e.preventDefault(); Store.set({sidebarCollapsed:!Store.state.sidebarCollapsed}); renderShell(); }
  else if(mod && e.key==='/'){ e.preventDefault(); showShortcuts(); }
  else if(e.key==='Escape'){ closeModal(); closePopover(); closeNotifPanel(); if(Store.state.copilotOpen) toggleCopilot(); }
  else if(!mod && e.key.toLowerCase()==='g' && !isTyping()){ gKey=true; setTimeout(()=>gKey=false,600); }
  else if(gKey && !isTyping()){ const map={h:'dashboard',c:'chat',p:'projects',t:'tickets',m:'meetings',a:'analytics',f:'files'}; const d=map[e.key.toLowerCase()]; if(d){location.hash='#/'+d; gKey=false;} }
});
function isTyping(){ const a=document.activeElement; return a&&(a.tagName==='INPUT'||a.tagName==='TEXTAREA'||a.isContentEditable); }

/* ---------------- Route dispatch ---------------- */
function renderRoute(){
  const {base, param} = Router.resolve();
  const page = $('#page'); if(!page)return;
  // entitlement gate
  const navDef = NAV.concat(NAV_ADMIN).find(n=>n.id===base);
  if(navDef && navDef.module && !moduleEnabled(navDef.module)){
    page.innerHTML = moduleDisabledView(navDef.label); return;
  }
  const routes = {
    dashboard: ()=>Views.dashboard(page),
    activity: ()=>Views.activity(page),
    chat: ()=>Views.chat(page, param),
    teams: ()=>Views.teams(page, param),
    calendar: ()=>Views.calendar(page),
    meetings: ()=>Views.meetings(page, param),
    files: ()=>Views.files(page),
    documents: ()=>Views.documents(page, param),
    projects: ()=>Views.projects(page, param),
    hr: ()=>Views.hr(page, param),
    tickets: ()=>Views.tickets(page, param),
    workflows: ()=>Views.workflows(page, param),
    analytics: ()=>Views.analytics(page),
    search: ()=>Views.search(page),
    apps: ()=>Views.apps(page),
    settings: ()=>Views.settings(page),
    admin: ()=>Views.admin(page, param),
  };
  (routes[base]||routes.dashboard)();
  // update active nav + badges without full reshell
  $$('.nav-item[data-nav]').forEach(n=>n.classList.toggle('active', n.dataset.nav===base));
  // refresh context-aware Copilot chips for the current module (only when idle)
  const cp=$('#copilot-panel'); if(cp && $('#cop-suggest',cp) && !COP_BUSY) renderCopilotSuggest(cp);
}
function moduleDisabledView(label){
  return `<div class="page-inner"><div class="empty" style="padding:90px 20px">
    <div class="ico">${icon('lock')}</div>
    <h4>${esc(label)} is not enabled for this organization</h4>
    <p class="muted" style="max-width:420px;margin:6px auto 0">An administrator can enable this module in <b>Admin → Entitlements</b>. Your existing ${esc(label)} data is preserved and will reappear when re-enabled.</p>
    <button class="btn primary mt16" onclick="location.hash='#/admin/entitlements'">Go to Entitlements</button>
  </div></div>`;
}

/* ---------------- Boot ---------------- */
window.addEventListener('hashchange', ()=>{
  if(location.hash==='#/login'){ renderAuth(); return; }
  if(!Store.state.authed){ renderAuth(); return; }
  if(!$('#sidebar')) renderShell(); else renderRoute();
});

function boot(){
  if(!Store.state.authed || location.hash==='#/login'){ renderAuth(); }
  else renderShell();
}
