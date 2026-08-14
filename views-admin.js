/* ============================================================
   NexusOne — Views: Analytics, Search, Apps, Settings, Admin.
   ============================================================ */

/* ---------------- ANALYTICS ---------------- */
function exportAnalyticsCSV(range){
  const n=Math.min(+range||12, ANALYTICS.productivity.length);
  const start=12-n;
  const rows=[['Week','Productivity index','AI queries']];
  for(let i=0;i<n;i++){ rows.push(['W'+(start+i+1), ANALYTICS.productivity[ANALYTICS.productivity.length-n+i], ANALYTICS.aiUsage[ANALYTICS.aiUsage.length-n+i]]); }
  downloadCSV(`nexusone-analytics-${n}w.csv`, rows);
  toast('Exporting', `CSV generated · ${n} weeks`, 'ok');
}
Views.analytics = function(page){
  page.style.padding='';
  const RANGES=[['4','Last 4 weeks'],['8','Last 8 weeks'],['12','Last 12 weeks']];
  let range = ANALYTICS._range || '12';
  const rangeLabel = ()=> (RANGES.find(r=>r[0]===range)||RANGES[2])[1];
  // Slice the tail N weeks off a series, keeping week numbers aligned to the full 12-week window.
  const seriesFor=(arr)=>{ const n=Math.min(+range, arr.length); return arr.slice(arr.length-n); };
  const weekLabels=(arr)=>{ const n=Math.min(+range, arr.length); const start=12-n; return Array.from({length:n},(_,i)=>'W'+(start+i+1)); };
  page.innerHTML=`<div class="page-inner fade-in">
    ${pageHead('Analytics', 'Cross-module insights · '+esc(Store.org.name), `<button class="btn" id="an-range">${icon('calendar')}<span id="an-range-lbl">${rangeLabel()}</span></button><button class="btn" id="an-export">${icon('download')}Export</button><button class="btn primary" id="an-custom">${icon('plus')}New dashboard</button>`)}
    <div class="tabs" id="an-tabs"><button class="tab active" data-t="overview">Overview</button><button class="tab" data-t="productivity">Productivity</button><button class="tab" data-t="projects">Projects</button><button class="tab" data-t="tickets">Tickets</button><button class="tab" data-t="ai">AI usage</button></div>
    <div id="an-content"></div>
  </div>`;
  $('#an-range',page).addEventListener('click',()=>popover($('#an-range',page),RANGES.map(([v,l])=>({label:l+(range===v?'  ✓':''),icon:'calendar',onClick:()=>{ range=v; ANALYTICS._range=v; $('#an-range-lbl',page).textContent=l; const active=$('#an-tabs .tab.active',page); draw(active?active.dataset.t:'overview'); toast('Range updated',l,'info',2200); }}))));
  $('#an-export',page).addEventListener('click',()=>popover($('#an-export',page),[{label:'Export as PDF',icon:'file',onClick:()=>toast('Exporting','PDF report generated','ok')},{label:'Export as Excel',icon:'analytics',onClick:()=>toast('Exporting','XLSX generated','ok')},{label:'Export as CSV',icon:'file',onClick:()=>exportAnalyticsCSV(range)}]));
  $('#an-custom',page).addEventListener('click',()=>toast('Custom dashboard','Drag widgets to build a dashboard','info'));
  const draw=(t)=>{
    const c=$('#an-content',page);
    if(t==='overview'){
      const prod=seriesFor(ANALYTICS.productivity), plabels=weekLabels(ANALYTICS.productivity);
      const mh=seriesFor(ANALYTICS.meetingHours);
      c.innerHTML=`<div class="grid g4 mb16">
        ${[['Productivity index','86','+4 pts','up'],['Meeting hours','136','−8%','down'],['Tasks / week','214','+12%','up'],['AI queries','7.2k','+31%','up']].map(([l,v,d,dir])=>`<div class="card pad stat"><span class="label">${l}</span><div class="value">${v}</div><div class="delta ${dir}">${icon(dir==='up'?'arrowUp':'arrowDown')}${d}</div></div>`).join('')}
      </div>
      <div class="grid g2 mb16">
        <div class="card"><div class="card-head"><h3>Productivity trend</h3><span class="badge ok">Healthy</span></div><div class="card-body">${Chart.line(prod,{h:180,labels:plabels})}</div></div>
        <div class="card"><div class="card-head"><h3>Meeting hours / week</h3></div><div class="card-body">${Chart.bars(mh.map((v,i)=>({k:weekLabels(ANALYTICS.meetingHours)[i],v})),{h:180})}</div></div>
      </div>
      <div class="grid g2">
        <div class="card"><div class="card-head"><h3>Team workload</h3><span class="badge warn">1 overloaded</span></div><div class="card-body col gap10">
          ${ANALYTICS.workload.map(w=>`<div class="row gap12"><span style="width:120px" class="tiny truncate">${esc(user(w.u).name)}</span><div class="bar ${w.v>85?'danger':w.v>70?'warn':'ok'}" style="flex:1"><span style="width:${w.v}%"></span></div><span class="tiny mono" style="width:36px;text-align:right">${w.v}%</span></div>`).join('')}
        </div></div>
        <div class="card"><div class="card-head"><h3>Leave utilization by dept</h3></div><div class="card-body">${Chart.bars(ANALYTICS.leaveUtil,{h:180,color:'var(--info)'})}</div></div>
      </div>`;
    } else if(t==='productivity'){
      const prod=seriesFor(ANALYTICS.productivity), plabels=weekLabels(ANALYTICS.productivity);
      c.innerHTML=`<div class="card mb16"><div class="card-head"><h3>Productivity index (${rangeLabel().toLowerCase()})</h3></div><div class="card-body">${Chart.line(prod,{h:220,labels:plabels})}</div></div>
      <div class="grid g3">${DEPARTMENTS.slice(0,6).map(d=>`<div class="card pad"><div class="row between"><b>${esc(d.name)}</b><span class="badge ${Math.random()>0.5?'ok':'info'}">${70+Math.floor(Math.random()*25)}</span></div><div class="mt12">${Chart.spark(prod.map(v=>v+Math.random()*10-5),{w:200,h:40,color:d.color})}</div></div>`).join('')}</div>`;
    } else if(t==='projects'){
      c.innerHTML=`<div class="grid g2 mb16"><div class="card"><div class="card-head"><h3>Completion by project</h3></div><div class="card-body col gap12">${PROJECTS.map(p=>`<div class="row gap12"><span style="width:130px" class="tiny">${esc(p.name)}</span><div class="bar ${p.health==='at_risk'?'warn':''}" style="flex:1"><span style="width:${p.progress}%"></span></div><span class="tiny mono">${p.progress}%</span></div>`).join('')}</div></div>
      <div class="card"><div class="card-head"><h3>Sprint burndown</h3></div><div class="card-body">${Chart.dualLine(ANALYTICS.burndownIdeal,ANALYTICS.burndownActual,{h:180})}</div></div></div>
      <div class="card"><div class="card-head"><h3>Tasks by status</h3></div><div class="card-body">${Chart.bars(TASK_STATUSES.map(s=>({k:s.name,v:TASKS.filter(t=>t.status===s.id).length,c:s.color})),{h:180})}</div></div>`;
    } else if(t==='tickets'){
      c.innerHTML=`<div class="grid g2"><div class="card"><div class="card-head"><h3>Tickets by priority</h3></div><div class="card-body center">${Chart.donut(ANALYTICS.ticketsByPriority,{size:160})}</div></div>
      <div class="card"><div class="card-head"><h3>SLA performance</h3></div><div class="card-body col gap16">
        <div><div class="row between mb8"><span class="tiny">Response SLA met</span><b>94%</b></div><div class="bar ok"><span style="width:94%"></span></div></div>
        <div><div class="row between mb8"><span class="tiny">Resolution SLA met</span><b>88%</b></div><div class="bar warn"><span style="width:88%"></span></div></div>
        <div><div class="row between mb8"><span class="tiny">First-contact resolution</span><b>71%</b></div><div class="bar"><span style="width:71%"></span></div></div>
        <div class="hr"></div><div class="row between"><span class="tiny muted">Avg resolution time</span><b class="mono">4.2h</b></div>
      </div></div></div>`;
    } else {
      const ai=seriesFor(ANALYTICS.aiUsage), ailabels=weekLabels(ANALYTICS.aiUsage);
      c.innerHTML=`<div class="card mb16"><div class="card-head"><h3>AI Copilot usage (${rangeLabel().toLowerCase()})</h3><span class="badge accent">+31% MoM</span></div><div class="card-body">${Chart.line(ai,{h:200,color:'var(--accent)',labels:ailabels})}</div></div>
      <div class="grid g4">${[['Total queries','7,240','copilot'],['Summaries','1,842','fileText'],['Drafts generated','938','edit'],['Avg latency','1.3s','clock']].map(([l,v,i])=>`<div class="card pad"><div class="row between"><span class="eyebrow">${l}</span>${icon(i)}</div><div style="font-family:var(--font-display);font-size:26px;margin-top:6px">${v}</div></div>`).join('')}</div>
      <div class="card mt16 pad"><div class="eyebrow mb12">Top Copilot actions</div><div class="col gap8">${[['Summarize channel',34],['Draft message',28],['Project analysis',18],['Find meeting time',12],['Reassign task',8]].map(([a,p])=>`<div class="row gap12"><span style="width:150px" class="tiny">${a}</span><div class="bar" style="flex:1"><span style="width:${p*2.5}%"></span></div><span class="tiny mono">${p}%</span></div>`).join('')}</div></div>`;
    }
  };
  draw('overview');
  $$('#an-tabs .tab',page).forEach(t=>t.addEventListener('click',()=>{ $$('#an-tabs .tab',page).forEach(x=>x.classList.remove('active')); t.classList.add('active'); draw(t.dataset.t); }));
};

/* ---------------- SEARCH ---------------- */
Views.search = function(page){
  page.style.padding='';
  page.innerHTML=`<div class="page-inner fade-in" style="max-width:900px">
    ${pageHead('Universal search', 'One search across your authorized workspace')}
    <div class="search-trigger" style="max-width:100%;height:48px;margin-bottom:8px" id="us-input-wrap">
      ${icon('search')}<input id="us-input" placeholder="Search messages, files, tasks, people, tickets…" style="border:0;background:transparent;flex:1;font-size:15px;outline:none">
    </div>
    <div class="row gap8 mb16 wrap"><button class="tab active" data-mode="keyword" style="border:1px solid var(--line);border-radius:8px">Keyword</button><button class="tab" data-mode="semantic" style="border:1px solid var(--line);border-radius:8px">${icon('copilot')}Semantic (AI)</button>
    <div style="flex:1"></div><span class="tiny muted row gap6">${icon('lock')}Results are permission-filtered to you</span></div>
    <div id="us-results"></div>
  </div>`;
  const input=$('#us-input',page);
  const draw=(q)=>{
    const res=$('#us-results',page);
    if(!q){ res.innerHTML=`<div class="empty" style="padding:50px"><div class="ico">${icon('search')}</div><h4>Search everything at once</h4><p class="muted">Try “Aurora”, “incident”, “retriever”, or a person's name.</p></div>`; return; }
    const ql=q.toLowerCase();
    const groups=[
      ['People', USERS.filter(u=>u.name.toLowerCase().includes(ql)||(u.skills||[]).join(' ').toLowerCase().includes(ql)).slice(0,4).map(u=>({icon:'users',n:u.name,d:u.title+' · '+u.location,go:()=>openEmployee(u.id)}))],
      ['Tasks', TASKS.filter(t=>t.title.toLowerCase().includes(ql)||t.key.toLowerCase().includes(ql)).slice(0,4).map(t=>({icon:'projects',n:t.key+' · '+t.title,d:'Assignee '+user(t.assignee).name,go:()=>{location.hash='#/projects/'+t.proj;setTimeout(()=>openTaskDetail(t.id),200);}}))],
      ['Files', FILES.filter(f=>f.name.toLowerCase().includes(ql)).slice(0,4).map(f=>({icon:'file',n:f.name,d:f.folder+' · '+f.cls,go:()=>{location.hash='#/files';setTimeout(()=>openFilePreview(f.id),200);}}))],
      ['Tickets', TICKETS.filter(t=>t.subject.toLowerCase().includes(ql)||t.id.toLowerCase().includes(ql)).slice(0,4).map(t=>({icon:'tickets',n:t.id+' · '+t.subject,d:t.status,go:()=>{location.hash='#/tickets';setTimeout(()=>openTicketDetail(t.id),200);}}))],
      ['Messages', Object.entries(MESSAGES).flatMap(([cid,ms])=>ms.filter(m=>m.text.toLowerCase().includes(ql)).slice(0,2).map(m=>({icon:'chat',n:m.text.slice(0,60),d:user(m.author).name,go:()=>{location.hash='#/chat/'+cid;}}))).slice(0,4)],
      ['Documents', DOCUMENTS.filter(d=>d.title.toLowerCase().includes(ql)).slice(0,3).map(d=>({icon:'fileText',n:d.title,d:'Doc · '+user(d.owner).name,go:()=>{location.hash='#/documents/'+d.id;}}))],
    ].filter(g=>g[1].length);
    const total=groups.reduce((a,g)=>a+g[1].length,0);
    res.innerHTML = total? `<div class="tiny muted mb12">${total} results across ${groups.length} categories</div>`+groups.map(([name,items])=>`<div class="card mb16"><div class="card-head"><h3 style="font-size:14px">${name}</h3><span class="badge neutral">${items.length}</span></div><div class="card-body col gap8">
        ${items.map((it,i)=>`<div class="row gap12 pointer sr-item" data-g="${name}" data-i="${i}" style="padding:8px;border-radius:9px"><span class="avatar" style="width:34px;height:34px;background:var(--surface-2);color:var(--ink-2)">${icon(it.icon)}</span><div style="flex:1;min-width:0"><div style="font-weight:600" class="truncate">${esc(it.n)}</div><div class="tiny muted">${esc(it.d)}</div></div>${icon('arrowRight')}</div>`).join('')}
      </div></div>`).join('') : `<div class="empty" style="padding:40px"><div class="ico">${icon('search')}</div><h4>No results for “${esc(q)}”</h4></div>`;
    // wire
    groups.forEach(([name,items])=>{ items.forEach((it,i)=>{ const node=res.querySelector(`.sr-item[data-g="${CSS.escape(name)}"][data-i="${i}"]`); if(node)node.addEventListener('click',it.go); }); });
  };
  input.addEventListener('input',()=>draw(input.value.trim()));
  draw('');
  setTimeout(()=>input.focus(),40);
};

/* ---------------- APPS ---------------- */
Views.apps = function(page){
  page.style.padding='';
  const cats=[...new Set(INTEGRATIONS.map(i=>i.cat))];
  page.innerHTML=`<div class="page-inner fade-in">
    ${pageHead('Apps & integrations', 'Connect NexusOne to your enterprise stack', `<button class="btn primary" id="ap-request">${icon('plus')}Request integration</button>`)}
    <div class="card pad mb16" style="background:var(--surface-2)"><div class="row between wrap gap12"><div><b>${INTEGRATIONS.filter(i=>i.connected).length} connected</b> · ${INTEGRATIONS.length} available</div><div class="tiny muted row gap6">${icon('lock')}OAuth-based · no API keys stored in the client</div></div></div>
    ${cats.map(cat=>`<div class="eyebrow mb12 mt16">${cat}</div><div class="grid g4 mb8">
      ${INTEGRATIONS.filter(i=>i.cat===cat).map(i=>`<div class="card pad"><div class="row between mb12"><span class="avatar" style="width:40px;height:40px;background:var(--surface-2);color:var(--ink-2)">${icon(i.icon)}</span>${i.connected?'<span class="badge ok">Connected</span>':''}</div>
        <b>${esc(i.name)}</b><div class="tiny muted mb12">${esc(i.cat)}</div>
        <button class="btn ${i.connected?'':'primary'} sm block ap-toggle" data-app="${i.id}">${i.connected?'Manage':'Connect'}</button></div>`).join('')}
    </div>`).join('')}
  </div>`;
  $('#ap-request',page).addEventListener('click',()=>toast('Request sent','Integration request submitted to IT','ok'));
  $$('.ap-toggle',page).forEach(b=>b.addEventListener('click',()=>{ const i=INTEGRATIONS.find(x=>x.id===b.dataset.app); if(i.connected){toast('Manage '+i.name,'OAuth scopes & sync settings','info');}else{i.connected=true;toast('Connected',i.name+' · OAuth authorized','ok');renderRoute();} }));
};

/* ---------------- SETTINGS ---------------- */
Views.settings = function(page){
  page.style.padding='';
  page.innerHTML=`<div class="page-inner fade-in" style="max-width:820px">
    ${pageHead('Settings', 'Profile, preferences & security')}
    <div class="tabs" id="set-tabs"><button class="tab active" data-t="profile">Profile</button><button class="tab" data-t="notifications">Notifications</button><button class="tab" data-t="appearance">Appearance</button><button class="tab" data-t="security">Security</button><button class="tab" data-t="devices">Devices</button></div>
    <div id="set-content"></div>
  </div>`;
  const draw=(t)=>{
    const c=$('#set-content',page);
    if(t==='profile'){
      c.innerHTML=`<div class="card pad"><div class="row gap16 mb16">${avatar(me(),64)}<div><button class="btn sm">Change photo</button><div class="tiny muted mt8">JPG or PNG, max 5MB</div></div></div>
        <div class="grid g2"><div class="field"><label>Full name</label><input class="input" value="${esc(me().name)}"></div><div class="field"><label>Title</label><input class="input" value="${esc(me().title)}"></div><div class="field"><label>Email</label><input class="input" value="${esc(me().email)}"></div><div class="field"><label>Location</label><input class="input" value="${esc(me().location)}"></div></div>
        <button class="btn primary mt8" onclick="toast('Saved','Profile updated','ok')">Save changes</button></div>`;
    } else if(t==='notifications'){
      c.innerHTML=`<div class="card pad"><div class="eyebrow mb12">Channels</div>
        ${[['In-app',true],['Email',true],['Push',true],['SMS',false],['Desktop',true],['Daily digest',false],['Weekly digest',true]].map(([l,on])=>`<label class="row between" style="padding:10px 0;border-bottom:1px solid var(--line)"><span>${l}</span><input type="checkbox" ${on?'checked':''}></label>`).join('')}
        <div class="eyebrow mt16 mb12">Quiet hours</div><div class="row gap8"><input class="input" type="time" value="20:00"><span class="center">to</span><input class="input" type="time" value="08:00"></div>
        <label class="row gap8 mt12"><input type="checkbox" checked> Do Not Disturb during meetings</label></div>`;
    } else if(t==='appearance'){
      const ACCENTS=[['vermillion','#E4442B'],['indigo','#4F5BD5'],['emerald','#0F8A5F'],['amber','#C9781A'],['magenta','#C0367F'],['ocean','#1C7A9E']];
      c.innerHTML=`<div class="card pad"><div class="eyebrow mb12">Theme</div>
        <div class="row gap12">${['light','dark'].map(th=>`<button class="card pad pointer set-theme" data-th="${th}" style="flex:1;text-align:center;border-color:${Store.state.theme===th?'var(--accent)':'var(--line)'}"><div style="height:60px;border-radius:8px;background:${th==='dark'?'#101013':'#F6F4EE'};border:1px solid var(--line);margin-bottom:8px"></div><b style="text-transform:capitalize">${th}</b></button>`).join('')}</div>
        <div class="eyebrow mt16 mb12">Accent color</div>
        <div class="row gap10 wrap">${ACCENTS.map(([name,hex])=>`<button class="accent-swatch ${Store.state.accent===name?'sel':''}" data-accent="${name}" title="${name}" style="--sw:${hex}"><span class="sw-dot"></span><span class="sw-name">${name}</span></button>`).join('')}</div>
        <div class="eyebrow mt16 mb12">Density & motion</div>
        <label class="row gap8 mb8"><input type="checkbox"> Compact density</label>
        <label class="row gap8"><input type="checkbox"> Reduce motion</label>
        <div class="eyebrow mt16 mb12">Language & region</div>
        <div class="grid g2"><select class="select"><option>English (US)</option><option>Español</option><option>日本語</option><option>العربية (RTL)</option></select><select class="select"><option>UTC</option><option>America/New_York</option><option>Asia/Kolkata</option></select></div></div>`;
      $$('.set-theme',c).forEach(b=>b.addEventListener('click',()=>{ localStorage.setItem('nx_theme',b.dataset.th); Store.set({theme:b.dataset.th}); renderShell(); location.hash='#/settings'; }));
      $$('.accent-swatch',c).forEach(b=>b.addEventListener('click',()=>{ const a=b.dataset.accent; localStorage.setItem('nx_accent',a); Store.set({accent:a}); applyAccent(a); renderShell(); location.hash='#/settings'; toast('Accent updated', a.charAt(0).toUpperCase()+a.slice(1), 'ok'); }));
    } else if(t==='security'){
      c.innerHTML=`<div class="card pad"><div class="eyebrow mb12">Authentication</div>
        <div class="col gap8">
          ${[['Password','Last changed 42 days ago','Change'],['Two-factor (TOTP)','Enabled · Authenticator app','Manage'],['Passkeys / WebAuthn','1 passkey registered','Add passkey'],['Recovery codes','8 unused codes','Regenerate']].map(([l,d,a])=>`<div class="row between" style="padding:12px;border:1px solid var(--line);border-radius:9px"><div><b style="font-size:13px">${l}</b><div class="tiny muted">${d}</div></div><button class="btn sm">${a}</button></div>`).join('')}
        </div>
        <div class="eyebrow mt16 mb12">Sessions</div>
        <div class="col gap8">${[['MacBook Pro · New York','Current session','online'],['iPhone 16 · New York','2 hours ago','away'],['Chrome · London','Yesterday','offline']].map(([d,t2,p])=>`<div class="row between" style="padding:10px;border:1px solid var(--line);border-radius:9px"><div class="row gap8"><span class="dotc ${p}"></span><div><b style="font-size:13px">${d}</b><div class="tiny muted">${t2}</div></div></div>${p!=='online'?'<button class="btn ghost sm" style="color:var(--danger)">Sign out</button>':'<span class="badge ok">This device</span>'}</div>`).join('')}</div>
        <button class="btn mt12" style="color:var(--danger)" onclick="toast('Signed out','All other devices signed out','warn')">Sign out all other sessions</button></div>`;
    } else {
      c.innerHTML=`<div class="card pad"><div class="eyebrow mb12">Trusted devices</div>
        ${[['MacBook Pro 16"','macOS 15 · Compliant',true],['iPhone 16 Pro','iOS 19 · Compliant',true],['iPad Air','iPadOS · Needs update',false]].map(([n,d,ok])=>`<div class="row between" style="padding:12px;border:1px solid var(--line);border-radius:9px;margin-bottom:8px"><div class="row gap8">${icon('cpu')}<div><b style="font-size:13px">${n}</b><div class="tiny muted">${d}</div></div></div><span class="badge ${ok?'ok':'warn'}">${ok?'Compliant':'Action needed'}</span></div>`).join('')}
        <div class="card pad mt16" style="background:var(--surface-2)"><div class="tiny muted">${icon('shield')} Device compliance is enforced via conditional access. Non-compliant devices have restricted access to Restricted-classified data.</div></div></div>`;
    }
  };
  draw('profile');
  $$('#set-tabs .tab',page).forEach(t=>t.addEventListener('click',()=>{ $$('#set-tabs .tab',page).forEach(x=>x.classList.remove('active')); t.classList.add('active'); draw(t.dataset.t); }));
};

/* ---------------- ADMIN ---------------- */
Views.admin = function(page, param){
  page.style.padding='';
  const sections=[['org','Organization','building'],['users','Users','users'],['entitlements','Entitlements','apps'],['security','Security & SSO','shield'],['audit','Audit logs','fileText'],['integrations','Integrations','route'],['compliance','Compliance','lock'],['billing','Billing','dollar']];
  const active = param || 'org';
  page.innerHTML=`<div class="page-inner fade-in" style="max-width:100%">
    ${pageHead('Administration', esc(Store.org.name)+' · '+esc(Store.org.plan))}
    <div class="split" style="border:1px solid var(--line);border-radius:var(--r-lg);overflow:hidden;height:calc(100vh - 200px)">
      <div class="split-list" style="width:230px;flex-basis:230px">
        <div class="list-scroll" style="padding:10px">
          ${sections.map(([id,l,i])=>`<button class="nav-item ${id===active?'active':''}" data-sec="${id}">${icon(i)}<span class="nav-label">${l}</span></button>`).join('')}
        </div>
      </div>
      <div class="split-main" style="overflow-y:auto"><div style="padding:22px" id="adm-content"></div></div>
    </div>
  </div>`;
  $$('[data-sec]',page).forEach(b=>b.addEventListener('click',()=>{ location.hash='#/admin/'+b.dataset.sec; }));
  drawAdmin(active, $('#adm-content',page));
};
function drawAdmin(sec, c){
  if(sec==='org'){
    const o=Store.org;
    c.innerHTML=`<h2 style="font-size:22px;margin-bottom:16px">Organization profile</h2>
    <div class="grid g2" style="max-width:640px">
      <div class="field"><label>Organization name</label><input class="input" value="${esc(o.name)}"></div>
      <div class="field"><label>Primary domain</label><input class="input" value="${esc(o.domain)}"></div>
      <div class="field"><label>Region</label><input class="input" value="${esc(o.region)}"></div>
      <div class="field"><label>Plan</label><input class="input" value="${esc(o.plan)}" readonly></div>
    </div>
    <div class="grid g3 mt16" style="max-width:640px">
      ${[['Departments',DEPARTMENTS.length],['Teams',TEAMS.length],['Seats',o.used+'/'+o.seats]].map(([l,v])=>`<div class="card pad"><div class="eyebrow">${l}</div><div style="font-family:var(--font-display);font-size:24px;margin-top:4px">${v}</div></div>`).join('')}
    </div>
    <h3 style="margin:24px 0 12px">Departments</h3>
    <div class="grid g3" style="max-width:900px">${DEPARTMENTS.map(d=>`<div class="card pad"><div class="row gap8"><span class="dotc" style="background:${d.color};width:10px;height:10px"></span><b>${esc(d.name)}</b></div><div class="tiny muted mt8">Head: ${esc(user(d.head).name)} · ${d.headcount} people</div></div>`).join('')}</div>`;
  } else if(sec==='users'){
    c.innerHTML=`<div class="row between mb16"><h2 style="font-size:22px">Users & roles</h2><div class="row gap8"><button class="btn" id="adm-invite">${icon('mail')}Invite</button><button class="btn" id="adm-bulk">${icon('upload')}Bulk CSV</button></div></div>
    <table class="table"><thead><tr><th>User</th><th>Role</th><th>Department</th><th>Status</th><th>Last active</th><th></th></tr></thead><tbody>
    ${USERS.slice(0,16).map(u=>`<tr><td><div class="row gap8">${avatar(u,28)}<div><b>${esc(u.name)}</b><div class="tiny muted">${esc(u.email)}</div></div></div></td><td><span class="badge ${u.role.includes('admin')?'accent':'neutral'}">${u.role.replace('_',' ')}</span></td><td class="tiny">${esc(DEPARTMENTS.find(d=>d.id===u.dept)?.name||'—')}</td><td><span class="badge ${u.presence==='offline'?'neutral':'ok'}">${u.guest?'Guest':'Active'}</span></td><td class="tiny muted">${u.presence==='offline'?'2d ago':'now'}</td><td><button class="icon-btn adm-user-more" data-u="${u.id}">${icon('more')}</button></td></tr>`).join('')}
    </tbody></table>`;
    $('#adm-invite',c).addEventListener('click',openInvite);
    $('#adm-bulk',c).addEventListener('click',()=>toast('Bulk invite','Upload a CSV of emails to invite in bulk','info'));
    $$('.adm-user-more',c).forEach(b=>b.addEventListener('click',()=>popover(b,[{label:'Edit role',icon:'edit',onClick:()=>toast('Edit role','RBAC role assignment','info')},{label:'Reset MFA',icon:'key',onClick:()=>toast('MFA reset','Reset link sent','ok')},{label:'View activity',icon:'activity',onClick:()=>toast('Activity','User audit trail','info')},{sep:true},{label:'Deactivate',icon:'logout',danger:true,onClick:()=>toast('Deactivated','','warn')}])));
  } else if(sec==='entitlements'){
    drawEntitlements(c);
  } else if(sec==='security'){
    c.innerHTML=`<h2 style="font-size:22px;margin-bottom:16px">Security & SSO</h2>
    <div class="grid g2" style="max-width:820px">
      ${[['SAML SSO','Configured · Okta metadata','ok'],['OIDC','Microsoft Entra connected','ok'],['SCIM provisioning','Auto user sync enabled','ok'],['Enforce MFA','Required for all users','ok'],['IP allow-list','3 ranges configured','info'],['Session timeout','8 hours idle','info']].map(([l,d,k])=>`<div class="card pad"><div class="row between"><div><b>${l}</b><div class="tiny muted">${d}</div></div><span class="badge ${k}">${k==='ok'?'On':'Set'}</span></div></div>`).join('')}
    </div>
    <div class="card pad mt16" style="max-width:820px;background:var(--surface-2)"><div class="row gap8"><span style="color:var(--accent)">${icon('shield')}</span><div class="tiny">Conditional access evaluates role, device compliance, location, and data classification (ABAC) on every request. E2E-encrypted conversations are excluded from AI indexing and admin exports.</div></div></div>`;
  } else if(sec==='audit'){
    c.innerHTML=`<div class="row between mb16"><h2 style="font-size:22px">Audit logs</h2><button class="btn sm">${icon('download')}Export</button></div>
    <table class="table"><thead><tr><th>Time</th><th>Actor</th><th>Action</th><th>Target</th><th>IP</th><th>Result</th></tr></thead><tbody>
    ${AUDIT_LOGS.map(l=>`<tr><td class="mono tiny">${l.ts}</td><td class="tiny">${l.actor==='system'?'system':esc(user(l.actor).name)}</td><td class="mono tiny">${esc(l.action)}</td><td class="tiny">${esc(l.target)}</td><td class="mono tiny muted">${l.ip}</td><td><span class="badge ${l.result==='success'?'ok':l.result==='denied'?'danger':'warn'}">${l.result}</span></td></tr>`).join('')}
    </tbody></table>`;
  } else if(sec==='integrations'){
    c.innerHTML=`<h2 style="font-size:22px;margin-bottom:16px">Integrations</h2><div class="grid g3">${INTEGRATIONS.map(i=>`<div class="card pad"><div class="row between"><div class="row gap8">${icon(i.icon)}<b>${esc(i.name)}</b></div><span class="badge ${i.connected?'ok':'neutral'}">${i.connected?'Connected':'Off'}</span></div></div>`).join('')}</div>`;
  } else if(sec==='compliance'){
    c.innerHTML=`<h2 style="font-size:22px;margin-bottom:16px">Compliance & data governance</h2>
    <div class="grid g2" style="max-width:820px">
      ${[['Data retention','Messages 2y · Files 7y','clock'],['Data classification','Internal / Confidential / Restricted','lock'],['DLP policies','12 active rules','shield'],['Access reviews','Quarterly · next Sep 1','users'],['Data export (GDPR)','Self-service enabled','download'],['Right to deletion','30-day SLA','trash']].map(([l,d,i])=>`<div class="card pad"><div class="row gap8 mb8">${icon(i)}<b>${l}</b></div><div class="tiny muted">${d}</div></div>`).join('')}
    </div>
    <div class="row gap8 mt16"><span class="badge ok">SOC 2 Type II</span><span class="badge ok">ISO 27001</span><span class="badge ok">GDPR</span><span class="badge ok">HIPAA-ready</span></div>`;
  } else {
    const o=Store.org;
    c.innerHTML=`<h2 style="font-size:22px;margin-bottom:16px">Billing & seats</h2>
    <div class="grid g3 mb16" style="max-width:720px">${[['Plan',o.plan],['Seats used',o.used+' / '+o.seats],['Renews','Jan 1, 2027']].map(([l,v])=>`<div class="card pad"><div class="eyebrow">${l}</div><div style="font-family:var(--font-display);font-size:20px;margin-top:6px">${v}</div></div>`).join('')}</div>
    <div class="card"><div class="card-head"><h3>Recent invoices</h3></div><table class="table"><thead><tr><th>Invoice</th><th>Date</th><th>Amount</th><th>Status</th></tr></thead><tbody>
    ${[['INV-2026-08','Aug 1, 2026','$48,240','Paid'],['INV-2026-07','Jul 1, 2026','$48,240','Paid'],['INV-2026-06','Jun 1, 2026','$44,100','Paid']].map(([i,d,a,s])=>`<tr><td class="mono tiny">${i}</td><td class="tiny">${d}</td><td class="mono">${a}</td><td><span class="badge ok">${s}</span></td></tr>`).join('')}
    </tbody></table></div>`;
  }
}
function drawEntitlements(c){
  const o=Store.org; const e=o.entitlements;
  const mods=[['chat','Chat & Channels'],['teams','Teams'],['calendar','Calendar'],['meetings','Meetings'],['files','Files & Documents'],['projects','Projects'],['hr','HR'],['tickets','Tickets / ITSM'],['workflows','Workflows'],['analytics','Analytics'],['apps','Apps'],['copilot','AI Copilot']];
  c.innerHTML=`<h2 style="font-size:22px;margin-bottom:6px">Module entitlements</h2>
  <p class="muted mb16" style="max-width:600px">Enable or disable modules per organization. Disabling a module hides it from navigation, blocks its APIs, and preserves existing data for restoration.</p>
  <div class="card" style="max-width:640px"><div class="card-body col" style="gap:2px">
    ${mods.map(([id,l])=>`<label class="row between" style="padding:12px;border-bottom:1px solid var(--line)"><div class="row gap8">${icon(NAV.find(n=>n.module===id)?.icon||'apps')}<div><b style="font-size:13.5px">${l}</b><div class="tiny muted">${e[id]!==false?'Enabled':'Disabled — data preserved'}</div></div></div>
      <input type="checkbox" class="ent-toggle" data-mod="${id}" ${e[id]!==false?'checked':''} style="width:20px;height:20px;accent-color:var(--accent)"></label>`).join('')}
  </div></div>
  <div class="row gap8 mt16"><button class="btn primary" id="ent-save">Save entitlements</button><span class="tiny muted center">Changes apply immediately to navigation and APIs.</span></div>`;
  $$('.ent-toggle',c).forEach(t=>t.addEventListener('click',()=>{ o.entitlements[t.dataset.mod]=t.checked; }));
  $('#ent-save',c).addEventListener('click',()=>{ toast('Entitlements updated','Navigation & API access refreshed','ok'); renderShell(); location.hash='#/admin/entitlements'; });
}
function openInvite(){
  modal({title:'Invite people', body:`
    <div class="field"><label>Email addresses</label><textarea class="textarea" placeholder="name@company.com, another@company.com"></textarea></div>
    <div class="grid g2"><div class="field"><label>Role</label><select class="select"><option>Employee</option><option>Manager</option><option>Team Admin</option><option>Guest / External</option></select></div><div class="field"><label>Department</label><select class="select">${DEPARTMENTS.map(d=>`<option>${esc(d.name)}</option>`).join('')}</select></div></div>
    <div class="card pad" style="background:var(--surface-2)"><div class="row between tiny"><span class="muted">Invite link</span><span class="mono">nexusone.io/join/${Store.org.short.toLowerCase()}-a8x2k</span></div></div>`,
    footer:`<button class="btn" data-close>Cancel</button><button class="btn primary" id="inv-send">Send invitations</button>`,
    onMount:(ov)=>$('#inv-send',ov).addEventListener('click',()=>{ closeModal(); toast('Invitations sent','Onboarding workflow triggered','ok'); })});
}
