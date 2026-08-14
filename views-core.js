/* ============================================================
   NexusOne — Views: Auth, Dashboard, Activity, shared modals.
   The `Views` object is defined here and extended by other files.
   ============================================================ */
const Views = {};

/* ---------------- Auth ---------------- */
function renderAuth(){
  const app = $('#app');
  app.innerHTML = '';
  document.documentElement.setAttribute('data-theme', Store.state.theme);
  if(typeof applyAccent==='function') applyAccent(Store.state.accent);
  const wrap = el(`<div class="auth-wrap">
    <div class="auth-brand">
      <div class="row gap12"><div class="mark" style="width:36px;height:36px;border-radius:11px;background:var(--paper);color:var(--ink);display:grid;place-items:center;font-family:var(--font-display);font-size:22px;position:relative">N<span style="position:absolute;right:-4px;bottom:-4px;width:14px;height:14px;background:var(--accent);border-radius:50%"></span></div>
      <span style="font-family:var(--font-display);font-size:22px">NexusOne</span></div>
      <div>
        <div class="eyebrow" style="color:rgba(246,244,238,.6);margin-bottom:14px">The unified enterprise workspace</div>
        <h1 class="headline">One place for chat, meetings, projects, and everything your team ships.</h1>
        <p style="max-width:420px;margin-top:16px;color:rgba(246,244,238,.72);line-height:1.6">Communication, project management, HR, ITSM, documents, and an access-aware AI Copilot — connected as a single product, not ten disconnected apps.</p>
      </div>
      <div class="row gap16" style="color:rgba(246,244,238,.55);font-family:var(--font-mono);font-size:11px">
        <span>SOC 2</span><span>·</span><span>SAML / OIDC</span><span>·</span><span>Passkeys</span><span>·</span><span>E2E ready</span>
      </div>
    </div>
    <div class="auth-form">
      <div class="auth-card">
        <div class="eyebrow mb8">Welcome back</div>
        <h2 style="font-size:26px;margin-bottom:6px">Sign in to NexusOne</h2>
        <p class="muted mb16">Use your work account to continue.</p>
        <button class="sso-btn mb8" data-sso="Microsoft">${icon('grid')} Continue with Microsoft</button>
        <button class="sso-btn mb8" data-sso="Google">${icon('mail')} Continue with Google</button>
        <button class="sso-btn" data-sso="SAML SSO">${icon('shield')} Single Sign-On (SAML)</button>
        <div class="auth-sep"><span class="l"></span>OR<span class="l"></span></div>
        <div class="field"><label>Work email</label><input class="input" id="au-email" value="amelia@nexusone.io" autocomplete="username"></div>
        <div class="field"><label>Password</label><input class="input" id="au-pass" type="password" value="demo-password" autocomplete="current-password"></div>
        <div class="row between mb16"><label class="row gap6 tiny" style="cursor:pointer"><input type="checkbox" checked> Trust this device</label><a class="tiny" style="color:var(--accent);cursor:pointer" id="au-forgot">Forgot password?</a></div>
        <button class="btn primary block" id="au-login" style="height:42px">Sign in</button>
        <p class="tiny muted" style="text-align:center;margin-top:14px">Protected by MFA · TOTP · WebAuthn passkeys</p>
      </div>
    </div>
  </div>`);
  app.appendChild(wrap);
  $$('[data-sso]',wrap).forEach(b=>b.addEventListener('click',()=>doLogin(b.dataset.sso)));
  $('#au-login',wrap).addEventListener('click',()=>{
    const email=$('#au-email',wrap).value;
    // Simulate MFA step
    modal({title:'Multi-factor authentication', body:`
      <p class="muted mb16">Enter the 6-digit code from your authenticator app for <b>${esc(email)}</b>.</p>
      <div class="row gap8" style="justify-content:center">${[...Array(6)].map((_,i)=>`<input class="input" style="width:46px;text-align:center;font-size:18px;font-family:var(--font-mono)" maxlength="1" data-otp="${i}" value="${'284913'[i]}">`).join('')}</div>
      <p class="tiny muted mt16" style="text-align:center">Demo code pre-filled. Or use a <b>passkey</b> instead.</p>`,
      footer:`<button class="btn" data-close>Cancel</button><button class="btn primary" id="mfa-verify">Verify & sign in</button>`,
      onMount:(ov)=>$('#mfa-verify',ov).addEventListener('click',()=>{ closeModal(); doLogin('password'); })});
  });
  $('#au-forgot',wrap).addEventListener('click',()=>toast('Password recovery','A reset link + OTP would be sent to your email','info'));
}
function doLogin(method){
  sessionStorage.setItem('nx_authed','1');
  Store.set({authed:true});
  location.hash='#/dashboard';
  renderShell();
  toast('Signed in', method==='password'?'Welcome back, Amelia':('via '+method), 'ok');
}

/* ---------------- Page scaffold helper ---------------- */
function pageHead(title, sub, actions=''){
  return `<div class="page-head"><div><div class="page-title">${esc(title)}</div>${sub?`<div class="page-sub">${sub}</div>`:''}</div><div class="row gap8 wrap">${actions}</div></div>`;
}
function healthBadge(h){
  const map={on_track:['ok','On track'],at_risk:['warn','At risk'],ahead:['info','Ahead'],blocked:['danger','Blocked']};
  const [k,l]=map[h]||['neutral',h]; return `<span class="badge ${k}">${l}</span>`;
}

/* ---------------- Dashboard ---------------- */
Views.dashboard = function(page){
  const u = me();
  const hour = 9; const greet = hour<12?'Good morning':hour<18?'Good afternoon':'Good evening';
  const pendingTasks = TASKS.filter(t=>t.assignee===u.id && t.status!=='done');
  const myTickets = TICKETS.filter(t=>t.assignee===u.id && t.status!=='Resolved');
  const upcoming = EVENTS.filter(e=>e.day>=11).sort((a,b)=>a.day-b.day||a.start.localeCompare(b.start)).slice(0,4);
  const online = USERS.filter(x=>x.presence==='online').slice(0,10);
  const pendingLeaves = LEAVE_REQUESTS.filter(l=>l.status==='Pending' && l.approver===u.id);

  page.innerHTML = `<div class="page-inner fade-in">
    ${pageHead(greet+', '+u.name.split(' ')[0], `${esc(Store.org.name)} · ${new Date('2026-08-11').toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'})}`,
      `<button class="btn" id="dash-copilot">${icon('copilot')}Ask Copilot</button><button class="btn primary" id="dash-meet">${icon('video')}Start meeting</button>`)}

    <div class="grid g4 stagger mb16">
      ${statCard('Pending tasks', pendingTasks.length, 'projects', ANALYTICS.productivity.slice(-8), '+3 this week','up')}
      ${statCard('Assigned tickets', myTickets.length, 'tickets', [4,3,5,4,6,5,4,3], '2 need attention','down')}
      ${statCard('Leave balance', LEAVE_BALANCE.annual+'d', 'calendar', [14,14,13,13,12,14,14,14], 'annual remaining','up')}
      ${statCard('Team online', online.length, 'users', [6,8,7,9,10,9,11,10], 'across 7 teams','up')}
    </div>

    <div class="grid" style="grid-template-columns:1.6fr 1fr">
      <div class="col gap16">
        <div class="card">
          <div class="card-head"><h3>Project health</h3><a class="btn ghost sm" href="#/projects">View all ${icon('arrowRight')}</a></div>
          <div class="card-body col gap12" id="dash-projects">
            ${PROJECTS.map(p=>`<div class="row gap12 project-row pointer" data-proj="${p.id}">
              <div style="width:38px;height:38px;border-radius:9px;background:${teamColor(p.team)};color:#fff;display:grid;place-items:center;font-family:var(--font-mono);font-weight:600;font-size:12px">${esc(p.key)}</div>
              <div style="flex:1;min-width:0">
                <div class="row between"><span style="font-weight:600">${esc(p.name)}</span>${healthBadge(p.health)}</div>
                <div class="row gap8 mt8"><div class="bar ${p.health==='at_risk'?'warn':p.health==='ahead'?'':''}" style="flex:1"><span style="width:${p.progress}%"></span></div><span class="tiny mono muted">${p.progress}%</span></div>
              </div>
            </div>`).join('')}
          </div>
        </div>

        <div class="card">
          <div class="card-head"><h3>Recent activity</h3><a class="btn ghost sm" href="#/activity">Full feed ${icon('arrowRight')}</a></div>
          <div class="card-body col gap12">
            ${ACTIVITY.slice(0,5).map(a=>activityRow(a)).join('')}
          </div>
        </div>
      </div>

      <div class="col gap16">
        <div class="card copilot-insight" style="border-color:var(--accent);background:linear-gradient(180deg,var(--accent-soft),var(--surface))">
          <div class="card-body">
            <div class="row gap8 mb8"><span class="copilot-orb" style="width:28px;height:28px;border-radius:8px">${icon('copilot')}</span><b>Copilot insight</b></div>
            <p style="font-size:13.5px;line-height:1.55">Project Aurora is trending <b>behind schedule</b>. Rahul is at 92% load on the critical path. I can suggest a task rebalance.</p>
            <button class="btn accent sm mt12" id="dash-insight">Review recommendation</button>
          </div>
        </div>

        <div class="card">
          <div class="card-head"><h3>Upcoming</h3><a class="btn ghost sm" href="#/calendar">Calendar ${icon('arrowRight')}</a></div>
          <div class="card-body col gap8">
            ${upcoming.map(e=>`<div class="row gap12">
              <div class="col center" style="width:44px"><span class="tiny mono muted">AUG</span><span style="font-family:var(--font-display);font-size:20px;line-height:1">${e.day}</span></div>
              <div style="flex:1"><div style="font-weight:600;font-size:13px">${esc(e.title)}</div><div class="tiny muted">${e.start}–${e.end} · ${e.attendees==='all'?'Everyone':e.attendees.length+' people'}</div></div>
              ${e.type==='meeting'?`<button class="btn sm join-meet" data-ev="${e.id}">Join</button>`:''}
            </div>`).join('')}
          </div>
        </div>

        <div class="card">
          <div class="card-head"><h3>Online now</h3><span class="badge ok">${online.length} active</span></div>
          <div class="card-body"><div class="row wrap gap8">
            ${online.map(o=>`<span title="${esc(o.name)} · ${esc(o.title)}">${avatar(o,34)}</span>`).join('')}
          </div></div>
        </div>

        ${pendingLeaves.length?`<div class="card"><div class="card-head"><h3>Needs your approval</h3><span class="badge warn">${pendingLeaves.length}</span></div>
          <div class="card-body col gap8">${pendingLeaves.map(l=>`<div class="row between"><div class="row gap8">${avatar(l.user,28)}<div><div style="font-weight:600;font-size:13px">${esc(user(l.user).name)}</div><div class="tiny muted">${l.type} · ${l.days}d</div></div></div><div class="row gap6"><button class="btn accent sm approve-leave" data-lv="${l.id}">Approve</button></div></div>`).join('')}</div></div>`:''}
      </div>
    </div>
  </div>`;

  $('#dash-copilot',page).addEventListener('click',()=>{Store.set({copilotOpen:true});$('#copilot-panel').classList.add('open');});
  $('#dash-meet',page).addEventListener('click',()=>location.hash='#/meetings');
  $('#dash-insight',page)?.addEventListener('click',()=>{Store.set({copilotOpen:true});$('#copilot-panel').classList.add('open');const p=$('#copilot-panel');$('#cop-input',p).value='Why is Aurora behind schedule?';copilotSend(p);});
  $$('.project-row',page).forEach(r=>r.addEventListener('click',()=>location.hash='#/projects/'+r.dataset.proj));
  $$('.join-meet',page).forEach(b=>b.addEventListener('click',()=>location.hash='#/meetings/'+b.dataset.ev));
  $$('.approve-leave',page).forEach(b=>b.addEventListener('click',()=>{ const l=LEAVE_REQUESTS.find(x=>x.id===b.dataset.lv); l.status='Approved'; toast('Leave approved',user(l.user).name+' · '+l.days+' days','ok'); renderRoute(); }));
};

function statCard(label,value,ico,spark,delta,dir){
  return `<div class="card pad stat">
    <div class="row between"><span class="label">${esc(label)}</span><span style="color:var(--ink-4)">${icon(ico)}</span></div>
    <div class="value">${value}</div>
    <div class="delta ${dir}">${icon(dir==='up'?'arrowUp':'arrowDown')}${esc(delta)}</div>
    <div class="spark">${Chart.spark(spark)}</div>
  </div>`;
}
function activityRow(a){
  return `<div class="row gap12">
    ${avatar(a.actor,32)}
    <div style="flex:1;min-width:0"><div style="font-size:13px"><b>${esc(user(a.actor).name)}</b> <span class="muted">${esc(a.verb)}</span> <b>${esc(a.obj)}</b></div><div class="tiny muted mono">${esc(a.time)} · ${esc(a.module)}</div></div>
    <span style="color:var(--ink-4)">${icon(a.icon)}</span>
  </div>`;
}
function teamColor(teamId){ const t=TEAMS.find(x=>x.id===teamId); const d=t&&DEPARTMENTS.find(x=>x.id===t.dept); return d?d.color:'var(--accent)'; }

/* ---------------- Activity ---------------- */
Views.activity = function(page){
  const filters=['All','Chat','Projects','Tickets','DevOps','Sales'];
  page.innerHTML = `<div class="page-inner fade-in">
    ${pageHead('Activity', 'Everything happening across your authorized workspace')}
    <div class="tabs" id="act-tabs">${filters.map((f,i)=>`<button class="tab ${i===0?'active':''}" data-f="${f}">${f}</button>`).join('')}</div>
    <div class="grid" style="grid-template-columns:1fr 320px">
      <div class="card"><div class="card-body col gap16" id="act-feed"></div></div>
      <div class="col gap16">
        <div class="card pad"><div class="eyebrow mb12">Today at a glance</div>
          <div class="col gap12">
            ${glanceRow('Messages sent','1,284','chat')}
            ${glanceRow('Tasks completed','23','check2')}
            ${glanceRow('Tickets resolved','7','tickets')}
            ${glanceRow('Meetings held','12','video')}
            ${glanceRow('Docs edited','34','fileText')}
          </div>
        </div>
        <div class="card pad"><div class="eyebrow mb12">Trending in your org</div>
          <div class="col gap8">
            ${['#incidents','Project Aurora','Meridian deal','All-Hands Q3'].map(t=>`<div class="row between"><span style="font-weight:500">${esc(t)}</span>${icon('trending')}</div>`).join('')}
          </div>
        </div>
      </div>
    </div>
  </div>`;
  function draw(f){
    const items = ACTIVITY.filter(a=> f==='All' || a.module.toLowerCase()===f.toLowerCase());
    $('#act-feed',page).innerHTML = (items.length?items:ACTIVITY).map(a=>`<div class="row gap12" style="padding-bottom:14px;border-bottom:1px solid var(--line)">
      ${avatar(a.actor,36)}
      <div style="flex:1"><div><b>${esc(user(a.actor).name)}</b> <span class="muted">${esc(a.verb)}</span> <b>${esc(a.obj)}</b></div><div class="tiny muted mono mt8">${esc(a.time)} · ${esc(a.module)} · ${esc(user(a.actor).title)}</div></div>
      <span style="color:var(--ink-4)">${icon(a.icon)}</span>
    </div>`).join('');
  }
  draw('All');
  $$('#act-tabs .tab',page).forEach(t=>t.addEventListener('click',()=>{ $$('#act-tabs .tab',page).forEach(x=>x.classList.remove('active')); t.classList.add('active'); draw(t.dataset.f); }));
};
function glanceRow(label,val,ico){ return `<div class="row between"><div class="row gap8" style="color:var(--ink-3)">${icon(ico)}<span style="color:var(--ink-2)">${esc(label)}</span></div><b class="mono">${esc(val)}</b></div>`; }

/* ---------------- Shared modals used across modules ---------------- */
function openNewTask(prefill={}){
  const projOpts = PROJECTS.map(p=>`<option value="${p.id}" ${prefill.proj===p.id?'selected':''}>${esc(p.name)}</option>`).join('');
  const userOpts = USERS.map(u=>`<option value="${u.id}">${esc(u.name)}</option>`).join('');
  modal({title:'Create task', size:'lg', body:`
    <div class="grid g2">
      <div class="field" style="grid-column:1/3"><label>Title</label><input class="input" id="nt-title" placeholder="What needs to be done?"></div>
      <div class="field" style="grid-column:1/3"><label>Description</label><textarea class="textarea" id="nt-desc" placeholder="Add detail, acceptance criteria…"></textarea></div>
      <div class="field"><label>Project</label><select class="select" id="nt-proj">${projOpts}</select></div>
      <div class="field"><label>Assignee</label><select class="select" id="nt-assignee">${userOpts}</select></div>
      <div class="field"><label>Priority</label><select class="select" id="nt-prio"><option>low</option><option selected>medium</option><option>high</option><option>urgent</option></select></div>
      <div class="field"><label>Due date</label><input class="input" id="nt-due" type="date" value="2026-08-20"></div>
      <div class="field"><label>Story points</label><input class="input" id="nt-points" type="number" value="3" min="0"></div>
      <div class="field"><label>Status</label><select class="select" id="nt-status">${TASK_STATUSES.map(s=>`<option value="${s.id}" ${s.id==='todo'?'selected':''}>${s.name}</option>`).join('')}</select></div>
    </div>`,
    footer:`<button class="btn" data-close>Cancel</button><button class="btn primary" id="nt-save">Create task</button>`,
    onMount:(ov)=>$('#nt-save',ov).addEventListener('click',()=>{
      const title=$('#nt-title',ov).value.trim(); if(!title){toast('Title required','','warn');return;}
      const proj=$('#nt-proj',ov).value; const p=PROJECTS.find(x=>x.id===proj);
      const key=p.key+'-'+(100+Math.floor(Math.random()*899));
      const t={id:'t'+Date.now(), key, proj, title, desc:$('#nt-desc',ov).value, status:$('#nt-status',ov).value, assignee:$('#nt-assignee',ov).value, priority:$('#nt-prio',ov).value, points:+$('#nt-points',ov).value, labels:[], due:$('#nt-due',ov).value};
      TASKS.unshift(t);
      ACTIVITY.unshift({id:'a'+Date.now(), actor:CURRENT_USER_ID, verb:'created task', obj:key+' · '+title, module:'projects', time:'now', icon:'plus'});
      NOTIFICATIONS.unshift({id:'n'+Date.now(), icon:'projects', title:'New task assigned', body:key+' · '+title, time:'now', unread:true, module:'projects', route:'#/projects/'+proj});
      closeModal(); toast('Task created',key+' → '+user(t.assignee).name,'ok');
      if(Router.resolve().base==='projects') renderRoute();
    })});
}
function openNewTicket(){
  const userOpts = USERS.map(u=>`<option value="${u.id}">${esc(u.name)}</option>`).join('');
  modal({title:'New ticket', size:'lg', body:`
    <div class="grid g2">
      <div class="field"><label>Type</label><select class="select" id="tk-type"><option>Incident</option><option>Service Request</option><option>Change Request</option><option>Asset Request</option></select></div>
      <div class="field"><label>Priority</label><select class="select" id="tk-prio"><option>Low</option><option selected>Medium</option><option>High</option><option>Critical</option></select></div>
      <div class="field" style="grid-column:1/3"><label>Subject</label><input class="input" id="tk-subj" placeholder="Brief summary"></div>
      <div class="field" style="grid-column:1/3"><label>Description</label><textarea class="textarea" id="tk-desc"></textarea></div>
      <div class="field"><label>Assign to</label><select class="select" id="tk-assignee">${userOpts}</select></div>
      <div class="field"><label>Team</label><select class="select" id="tk-team">${TEAMS.map(t=>`<option value="${t.id}">${esc(t.name)}</option>`).join('')}</select></div>
    </div>`,
    footer:`<button class="btn" data-close>Cancel</button><button class="btn primary" id="tk-save">Create ticket</button>`,
    onMount:(ov)=>$('#tk-save',ov).addEventListener('click',()=>{
      const subj=$('#tk-subj',ov).value.trim(); if(!subj){toast('Subject required','','warn');return;}
      const type=$('#tk-type',ov).value; const pfx={'Incident':'INC','Service Request':'SR','Change Request':'CR','Asset Request':'AR'}[type];
      const id=pfx+'-'+(1000+Math.floor(Math.random()*8999));
      const prio=$('#tk-prio',ov).value;
      const t={id,type,subject:subj,priority:prio,status:'Open',assignee:$('#tk-assignee',ov).value,requester:CURRENT_USER_ID,team:$('#tk-team',ov).value,created:'2026-08-11T09:24',sla:prio==='Critical'?'4h':'1d',slaLeft:prio==='Critical'?240:1440,breach:false};
      TICKETS.unshift(t);
      ACTIVITY.unshift({id:'a'+Date.now(), actor:CURRENT_USER_ID, verb:'created ticket', obj:id+' · '+subj, module:'tickets', time:'now', icon:'tickets'});
      closeModal(); toast('Ticket created',id+' · '+prio,'ok');
      if(Router.resolve().base==='tickets') renderRoute();
    })});
}
function openLeaveRequest(){
  modal({title:'Request leave', body:`
    <div class="grid g2">
      <div class="field" style="grid-column:1/3"><label>Leave type</label><select class="select" id="lv-type"><option>Annual Leave</option><option>Sick Leave</option><option>Personal Leave</option><option>Work From Home</option></select></div>
      <div class="field"><label>From</label><input class="input" type="date" id="lv-from" value="2026-08-20"></div>
      <div class="field"><label>To</label><input class="input" type="date" id="lv-to" value="2026-08-22"></div>
      <div class="field" style="grid-column:1/3"><label>Reason (optional)</label><textarea class="textarea" id="lv-reason"></textarea></div>
    </div>
    <div class="card pad" style="background:var(--surface-2)"><div class="row between tiny"><span class="muted">Routing</span><span>Manager → HR → Calendar update → Notify you</span></div></div>`,
    footer:`<button class="btn" data-close>Cancel</button><button class="btn primary" id="lv-save">Submit request</button>`,
    onMount:(ov)=>$('#lv-save',ov).addEventListener('click',()=>{
      const from=$('#lv-from',ov).value,to=$('#lv-to',ov).value;
      const days=Math.max(1,Math.round((new Date(to)-new Date(from))/864e5)+1);
      const l={id:'lv'+Date.now(),user:CURRENT_USER_ID,type:$('#lv-type',ov).value,from,to,days,status:'Pending',approver:'u_amelia',reason:$('#lv-reason',ov).value};
      LEAVE_REQUESTS.unshift(l);
      ACTIVITY.unshift({id:'a'+Date.now(), actor:CURRENT_USER_ID, verb:'requested leave', obj:l.type+' · '+days+'d', module:'hr', time:'now', icon:'calendar'});
      closeModal(); toast('Leave requested','Workflow started: Manager → HR approval','ok');
      if(Router.resolve().base==='hr') renderRoute();
    })});
}
function openUpload(){
  modal({title:'Upload files', body:`
    <div style="border:2px dashed var(--line-2);border-radius:14px;padding:40px;text-align:center" id="drop">
      <div style="color:var(--ink-4)">${icon('upload')}</div>
      <h4 style="margin:10px 0 4px">Drag & drop files here</h4>
      <p class="tiny muted">Chunked upload · virus scan · duplicate detection · up to 5 GB</p>
      <button class="btn mt16" id="pick">Choose files</button>
    </div>
    <div class="mt16" id="uplist"></div>`,
    footer:`<button class="btn" data-close>Close</button>`,
    onMount:(ov)=>{
      const sim=()=>{
        const names=['Sprint-24-notes.pdf','architecture.png','budget-q3.xlsx'];
        const n=names[Math.floor(Math.random()*names.length)];
        const row=el(`<div class="row gap12 mb8"><span>${icon('file')}</span><div style="flex:1"><div class="row between"><span style="font-size:13px">${n}</span><span class="tiny mono muted" data-pct>0%</span></div><div class="bar mt8"><span style="width:0"></span></div></div></div>`);
        $('#uplist',ov).appendChild(row);
        let p=0; const iv=setInterval(()=>{ p=Math.min(100,p+Math.random()*28); row.querySelector('.bar>span').style.width=p+'%'; row.querySelector('[data-pct]').textContent=Math.round(p)+'%'; if(p>=100){clearInterval(iv); row.querySelector('[data-pct]').innerHTML='<span style="color:var(--ok)">✓ scanned</span>';} },220);
      };
      $('#pick',ov).addEventListener('click',sim);
      const d=$('#drop',ov); d.addEventListener('click',sim);
    }});
}
