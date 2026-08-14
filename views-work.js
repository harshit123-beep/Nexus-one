/* ============================================================
   NexusOne — Views: Projects, Files, Documents, HR, Tickets, Workflows.
   ============================================================ */

/* ---------------- PROJECTS ---------------- */
let PROJ_VIEW='board';
Views.projects = function(page, param){
  page.style.padding='';
  if(param){ return renderProjectBoard(page, param); }
  page.innerHTML=`<div class="page-inner fade-in">
    ${pageHead('Projects', 'Portfolio across '+esc(Store.org.name), `<button class="btn" id="pj-portfolio">${icon('layout')}Portfolio</button><button class="btn primary" id="pj-new-task">${icon('plus')}New task</button>`)}
    <div class="grid g2 stagger">
      ${PROJECTS.map(p=>{ const tasks=TASKS.filter(t=>t.proj===p.id); const done=tasks.filter(t=>t.status==='done').length;
        return `<div class="card pointer proj-card" data-proj="${p.id}">
          <div class="card-body">
            <div class="row between mb8"><div class="row gap8"><div style="width:36px;height:36px;border-radius:9px;background:${teamColor(p.team)};color:#fff;display:grid;place-items:center;font-family:var(--font-mono);font-weight:600;font-size:12px">${esc(p.key)}</div><div><div style="font-weight:600;font-size:16px">${esc(p.name)}</div><div class="tiny muted">${esc(p.desc)}</div></div></div>${healthBadge(p.health)}</div>
            <div class="row gap16 mt16 mb12">
              <div><div class="tiny muted mono">LEAD</div><div class="row gap6 mt8">${avatar(p.lead,24)}<span class="tiny">${esc(user(p.lead).name)}</span></div></div>
              <div><div class="tiny muted mono">SPRINT</div><div class="tiny mt8">${esc(p.sprint.name)} · ${p.sprint.done}/${p.sprint.committed} pts</div></div>
              <div><div class="tiny muted mono">TASKS</div><div class="tiny mt8">${done}/${tasks.length} done</div></div>
            </div>
            <div class="row gap8"><div class="bar ${p.health==='at_risk'?'warn':''}" style="flex:1"><span style="width:${p.progress}%"></span></div><span class="tiny mono muted">${p.progress}%</span></div>
          </div>
        </div>`; }).join('')}
    </div>
  </div>`;
  $$('.proj-card',page).forEach(c=>c.addEventListener('click',()=>location.hash='#/projects/'+c.dataset.proj));
  $('#pj-new-task',page).addEventListener('click',()=>openNewTask());
  $('#pj-portfolio',page).addEventListener('click',()=>openPortfolio());
};
function openPortfolio(){
  modal({title:'Portfolio overview', size:'lg', body:`
    <table class="table"><thead><tr><th>Project</th><th>Lead</th><th>Health</th><th>Progress</th><th>Sprint</th></tr></thead><tbody>
    ${PROJECTS.map(p=>`<tr><td><b>${esc(p.name)}</b><div class="tiny muted">${esc(p.key)}</div></td><td>${esc(user(p.lead).name)}</td><td>${healthBadge(p.health)}</td><td><div class="row gap8"><div class="bar ${p.health==='at_risk'?'warn':''}" style="width:80px"><span style="width:${p.progress}%"></span></div>${p.progress}%</div></td><td class="tiny">${esc(p.sprint.name)}</td></tr>`).join('')}
    </tbody></table>`, footer:`<button class="btn primary" data-close>Close</button>`});
}
function renderProjectBoard(page, projId){
  const p=PROJECTS.find(x=>x.id===projId); if(!p){page.innerHTML='<div class="page-inner"><div class="empty">Project not found</div></div>';return;}
  const tabs=[['board','Kanban','grid'],['list','Backlog','list'],['timeline','Timeline','trending'],['burndown','Burndown','analytics']];
  page.innerHTML=`<div class="page-inner fade-in" style="max-width:100%">
    <a class="btn ghost sm mb12" href="#/projects">${icon('chevronLeft')}All projects</a>
    <div class="row between wrap gap12 mb16">
      <div><div class="row gap8"><span style="font-family:var(--font-mono);color:var(--ink-3)">${esc(p.key)}</span>${healthBadge(p.health)}</div><div class="page-title" style="font-size:26px;margin-top:4px">${esc(p.name)}</div><div class="page-sub">${esc(p.desc)} · Lead ${esc(user(p.lead).name)} · ${esc(p.sprint.name)} ends ${p.sprint.ends}</div></div>
      <div class="row gap8"><button class="btn" id="pb-copilot">${icon('copilot')}Ask about this project</button><button class="btn primary" id="pb-add">${icon('plus')}Add task</button></div>
    </div>
    <div class="tabs" id="pb-tabs">${tabs.map(([id,l,i])=>`<button class="tab ${PROJ_VIEW===id?'active':''}" data-v="${id}">${l}</button>`).join('')}</div>
    <div id="pb-content"></div>
  </div>`;
  $('#pb-add',page).addEventListener('click',()=>openNewTask({proj:projId}));
  $('#pb-copilot',page).addEventListener('click',()=>{Store.set({copilotOpen:true});$('#copilot-panel').classList.add('open');const cp=$('#copilot-panel');$('#cop-input',cp).value='Why is '+p.name+' behind schedule?';copilotSend(cp);});
  $$('#pb-tabs .tab',page).forEach(t=>t.addEventListener('click',()=>{ PROJ_VIEW=t.dataset.v; $$('#pb-tabs .tab',page).forEach(x=>x.classList.remove('active')); t.classList.add('active'); drawBoard(); }));
  function drawBoard(){
    const c=$('#pb-content',page);
    if(PROJ_VIEW==='board') drawKanban(c, projId);
    else if(PROJ_VIEW==='list') drawBacklog(c, projId);
    else if(PROJ_VIEW==='timeline') drawTimeline(c, projId, p);
    else drawBurndown(c, p);
  }
  drawBoard();
}
function drawKanban(container, projId){
  const tasks=TASKS.filter(t=>t.proj===projId);
  container.innerHTML=`<div class="kanban">${TASK_STATUSES.map(s=>{
    const col=tasks.filter(t=>t.status===s.id);
    return `<div class="kcol" data-status="${s.id}">
      <div class="kcol-head"><span class="dotc" style="background:${s.color}"></span><b style="font-size:13px">${s.name}</b><span class="cnt">${col.length}</span></div>
      <div class="kcol-body" data-drop="${s.id}">
        ${col.map(t=>kcard(t)).join('')}
        <button class="btn ghost sm block add-in-col" data-status="${s.id}" style="justify-content:center;color:var(--ink-3)">${icon('plus')}Add</button>
      </div>
    </div>`; }).join('')}</div>`;
  // drag & drop
  let dragId=null;
  $$('.kcard',container).forEach(card=>{
    card.setAttribute('draggable','true');
    card.addEventListener('dragstart',()=>{dragId=card.dataset.id;card.classList.add('dragging');});
    card.addEventListener('dragend',()=>{card.classList.remove('dragging');$$('.kcol',container).forEach(c=>c.classList.remove('drop-hover'));});
    card.addEventListener('click',()=>openTaskDetail(card.dataset.id));
  });
  $$('.kcol',container).forEach(col=>{
    col.addEventListener('dragover',e=>{e.preventDefault();col.classList.add('drop-hover');});
    col.addEventListener('dragleave',()=>col.classList.remove('drop-hover'));
    col.addEventListener('drop',e=>{e.preventDefault(); const t=TASKS.find(x=>x.id===dragId); if(t){ const old=t.status; t.status=col.dataset.status; if(old!==t.status){ ACTIVITY.unshift({id:'a'+Date.now(),actor:CURRENT_USER_ID,verb:'moved task to '+TASK_STATUSES.find(s=>s.id===t.status).name,obj:t.key,module:'projects',time:'now',icon:'check2'}); toast('Task moved',t.key+' → '+TASK_STATUSES.find(s=>s.id===t.status).name,'ok'); } drawKanban(container,projId); } });
  });
  $$('.add-in-col',container).forEach(b=>b.addEventListener('click',()=>openNewTask({proj:projId})));
}
function kcard(t){
  return `<div class="kcard" data-id="${t.id}">
    ${t.labels&&t.labels.length?`<div class="labels">${t.labels.map(l=>`<span class="klabel">${esc(l)}</span>`).join('')}</div>`:''}
    <div class="kkey">${esc(t.key)}</div>
    <div class="ktitle">${esc(t.title)}</div>
    <div class="kcard-foot">
      <div class="row gap6"><span class="prio ${t.priority}" title="${t.priority}"></span><span class="tiny muted mono">${t.points}pt</span>${t.due?`<span class="tiny muted">${icon('clock','',)}</span>`:''}</div>
      ${avatar(t.assignee,24)}
    </div>
  </div>`;
}
function drawBacklog(container, projId){
  const tasks=TASKS.filter(t=>t.proj===projId);
  container.innerHTML=`<div class="card"><table class="table"><thead><tr><th>Key</th><th>Task</th><th>Status</th><th>Assignee</th><th>Priority</th><th>Points</th><th>Due</th></tr></thead><tbody>
    ${tasks.map(t=>`<tr class="pointer bl-row" data-id="${t.id}"><td class="mono tiny">${esc(t.key)}</td><td><b>${esc(t.title)}</b></td><td><span class="badge neutral">${TASK_STATUSES.find(s=>s.id===t.status).name}</span></td><td><div class="row gap6">${avatar(t.assignee,24)}<span class="tiny">${esc(user(t.assignee).name.split(' ')[0])}</span></div></td><td><span class="row gap6"><span class="prio ${t.priority}"></span>${t.priority}</span></td><td class="mono">${t.points}</td><td class="tiny muted">${t.due||'—'}</td></tr>`).join('')}
  </tbody></table></div>`;
  $$('.bl-row',container).forEach(r=>r.addEventListener('click',()=>openTaskDetail(r.dataset.id)));
}
function drawTimeline(container, projId, p){
  const tasks=TASKS.filter(t=>t.proj===projId);
  container.innerHTML=`<div class="card pad"><div class="eyebrow mb16">Gantt / timeline · ${esc(p.sprint.name)}</div>
    <div class="col gap8">${tasks.map((t,i)=>{ const start=6+(i%5)*8; const width=18+(t.points*4);
      return `<div class="row gap12"><div style="width:170px" class="truncate tiny"><span class="mono muted">${esc(t.key)}</span> ${esc(t.title)}</div>
      <div style="flex:1;position:relative;height:26px;background:var(--surface-2);border-radius:6px">
        <div style="position:absolute;left:${start}%;width:${width}%;top:4px;bottom:4px;background:${t.status==='done'?'var(--ok)':t.priority==='urgent'?'var(--accent)':'var(--info)'};border-radius:5px;display:flex;align-items:center;padding:0 8px"><span style="color:#fff;font-size:10px" class="mono">${t.points}pt</span></div>
      </div>${avatar(t.assignee,24)}</div>`; }).join('')}</div></div>`;
}
function drawBurndown(container, p){
  container.innerHTML=`<div class="grid g2">
    <div class="card"><div class="card-head"><h3>Sprint burndown</h3><span class="badge ${p.health==='at_risk'?'warn':'ok'}">${p.sprint.done}/${p.sprint.committed} pts</span></div><div class="card-body">
      ${Chart.dualLine(ANALYTICS.burndownIdeal, ANALYTICS.burndownActual, {h:200})}
      <div class="row gap16 mt12"><span class="row gap6 tiny"><span style="width:16px;height:2px;background:var(--ink-3);display:inline-block"></span>Ideal</span><span class="row gap6 tiny"><span style="width:16px;height:2px;background:var(--accent);display:inline-block"></span>Actual</span></div>
      ${p.health==='at_risk'?`<div class="card pad mt16" style="background:var(--warn-soft);border-color:var(--warn)"><div class="row gap8 tiny"><span style="color:var(--warn)">${icon('alert')}</span>Actual burndown is trending above ideal — the sprint is behind. Copilot suggests a task rebalance.</div></div>`:''}
    </div></div>
    <div class="card"><div class="card-head"><h3>Velocity</h3></div><div class="card-body">
      ${Chart.bars([{k:'S20',v:28},{k:'S21',v:31},{k:'S22',v:26},{k:'S23',v:34},{k:'S24',v:p.sprint.done,c:'var(--accent)'}],{h:200})}
      <div class="row between mt12"><div><div class="tiny muted mono">AVG VELOCITY</div><div style="font-family:var(--font-display);font-size:24px">29.8</div></div><div><div class="tiny muted mono">COMPLETION</div><div style="font-family:var(--font-display);font-size:24px">${p.progress}%</div></div></div>
    </div></div>
  </div>`;
}
function openTaskDetail(taskId){
  const t=TASKS.find(x=>x.id===taskId); if(!t)return;
  const userOpts=USERS.map(u=>`<option value="${u.id}" ${u.id===t.assignee?'selected':''}>${esc(u.name)}</option>`).join('');
  modal({title:t.key, size:'lg', body:`
    <div class="grid" style="grid-template-columns:1.6fr 1fr;gap:20px">
      <div>
        <input class="input" id="td-title" value="${esc(t.title)}" style="font-size:18px;font-weight:600;border-color:transparent;padding-left:0;height:auto;margin-bottom:8px">
        <div class="eyebrow mb8">Description</div>
        <textarea class="textarea" id="td-desc">${esc(t.desc||'')}</textarea>
        <div class="eyebrow mt16 mb8">Checklist</div>
        <div class="col gap6">
          <label class="row gap8" style="font-size:13px"><input type="checkbox" checked>Define ACL schema on chunks</label>
          <label class="row gap8" style="font-size:13px"><input type="checkbox" checked>Join tenant_id at retrieval</label>
          <label class="row gap8" style="font-size:13px"><input type="checkbox">Add permission-leak integration tests</label>
        </div>
        <div class="eyebrow mt16 mb8">Activity</div>
        <div class="col gap8">
          <div class="row gap8">${avatar(t.assignee,24)}<div class="tiny"><b>${esc(user(t.assignee).name)}</b> <span class="muted">is working on this</span></div></div>
          <div class="row gap8">${avatar('u_amelia',24)}<div class="tiny"><b>Amelia</b> <span class="muted">set priority to ${t.priority}</span></div></div>
        </div>
        <div class="composer-box mt12"><textarea class="composer-input" placeholder="Add a comment…" rows="2"></textarea></div>
      </div>
      <div class="col gap12">
        <div class="field"><label>Status</label><select class="select" id="td-status">${TASK_STATUSES.map(s=>`<option value="${s.id}" ${s.id===t.status?'selected':''}>${s.name}</option>`).join('')}</select></div>
        <div class="field"><label>Assignee</label><select class="select" id="td-assignee">${userOpts}</select></div>
        <div class="field"><label>Priority</label><select class="select" id="td-prio">${['low','medium','high','urgent'].map(p=>`<option ${p===t.priority?'selected':''}>${p}</option>`).join('')}</select></div>
        <div class="field"><label>Story points</label><input class="input" id="td-points" type="number" value="${t.points}"></div>
        <div class="field"><label>Due date</label><input class="input" type="date" id="td-due" value="${t.due||''}"></div>
        <div><div class="eyebrow mb8">Labels</div><div class="row wrap gap6">${(t.labels||[]).map(l=>`<span class="klabel">${esc(l)}</span>`).join('')||'<span class="tiny muted">None</span>'}</div></div>
      </div>
    </div>`,
    footer:`<button class="btn danger-ghost" style="color:var(--danger)" id="td-del">Delete</button><div style="flex:1"></div><button class="btn" data-close>Cancel</button><button class="btn primary" id="td-save">Save changes</button>`,
    onMount:(ov)=>{
      $('#td-save',ov).addEventListener('click',()=>{
        const old=t.assignee;
        t.title=$('#td-title',ov).value; t.desc=$('#td-desc',ov).value; t.status=$('#td-status',ov).value; t.assignee=$('#td-assignee',ov).value; t.priority=$('#td-prio',ov).value; t.points=+$('#td-points',ov).value; t.due=$('#td-due',ov).value;
        if(old!==t.assignee){ NOTIFICATIONS.unshift({id:'n'+Date.now(),icon:'projects',title:'Task assigned to you',body:t.key+' · '+t.title,time:'now',unread:true,module:'projects',route:'#/projects/'+t.proj}); ACTIVITY.unshift({id:'a'+Date.now(),actor:CURRENT_USER_ID,verb:'reassigned',obj:t.key+' → '+user(t.assignee).name,module:'projects',time:'now',icon:'users'}); }
        closeModal(); toast('Task updated',t.key,'ok'); renderRoute(); renderShell();
      });
      $('#td-del',ov).addEventListener('click',()=>{ const i=TASKS.indexOf(t); TASKS.splice(i,1); closeModal(); toast('Task deleted',t.key,'warn'); renderRoute(); });
    }});
}

/* ---------------- FILES / DRIVE ---------------- */
Views.files = function(page){
  page.style.padding='';
  const fileIco={pdf:'file',doc:'fileText',sheet:'analytics',slides:'layout',design:'edit'};
  const clsBadge={Internal:'neutral',Confidential:'warn',Restricted:'danger'};
  page.innerHTML=`<div class="page-inner fade-in">
    ${pageHead('Files', 'Company Drive · shared & team drives', `<button class="btn" id="fl-new-folder">${icon('folder')}New folder</button><button class="btn primary" id="fl-upload">${icon('upload')}Upload</button>`)}
    <div class="grid g2 mb16" style="grid-template-columns:1fr 1fr 1fr 1fr">
      ${[['Storage used','2.4 TB','of 10 TB','database'],['Files','8,241','+124 this week','file'],['Shared with me','56','12 new','users'],['Trash','18','auto-delete 30d','trash']].map(([l,v,s,i])=>`<div class="card pad"><div class="row between"><span class="label eyebrow">${l}</span>${icon(i)}</div><div style="font-family:var(--font-display);font-size:24px;margin-top:8px">${v}</div><div class="tiny muted">${s}</div></div>`).join('')}
    </div>
    <div class="eyebrow mb12">Team drives</div>
    <div class="grid g3 mb24">
      ${FOLDERS.map(f=>`<div class="card pad pointer folder-card" data-folder="${f.id}"><div class="row between"><div class="row gap8">${icon('folder')}<b>${esc(f.name)}</b></div><span class="badge ${clsBadge[f.cls]}">${f.cls}</span></div><div class="tiny muted mt8">${f.files} files</div></div>`).join('')}
    </div>
    <div class="card"><div class="card-head"><h3>Recent files</h3><div class="row gap6"><button class="icon-btn" title="Grid">${icon('grid')}</button><button class="icon-btn" title="List">${icon('list')}</button></div></div>
    <table class="table"><thead><tr><th>Name</th><th>Owner</th><th>Classification</th><th>Modified</th><th>Size</th><th></th></tr></thead><tbody>
      ${FILES.map(f=>`<tr class="pointer file-row" data-file="${f.id}"><td><div class="row gap8"><span style="color:var(--ink-3)">${icon(fileIco[f.type]||'file')}</span><b>${esc(f.name)}</b>${f.shared?`<span class="chip tiny">${icon('users')}shared</span>`:''}</div></td><td><div class="row gap6">${avatar(f.owner,22)}<span class="tiny">${esc(user(f.owner).name.split(' ')[0])}</span></div></td><td><span class="badge ${clsBadge[f.cls]}">${f.cls}</span></td><td class="tiny muted">${f.modified}</td><td class="tiny mono">${f.size}</td><td><button class="icon-btn file-more" data-file="${f.id}">${icon('more')}</button></td></tr>`).join('')}
    </tbody></table></div>
  </div>`;
  $('#fl-upload',page).addEventListener('click',openUpload);
  $('#fl-new-folder',page).addEventListener('click',()=>toast('New folder','Folder created in Company Drive','ok'));
  $$('.folder-card',page).forEach(c=>c.addEventListener('click',()=>toast('Opening folder',FOLDERS.find(f=>f.id===c.dataset.folder).name,'info')));
  $$('.file-row',page).forEach(r=>r.addEventListener('click',e=>{ if(e.target.closest('.file-more'))return; openFilePreview(r.dataset.file); }));
  $$('.file-more',page).forEach(b=>b.addEventListener('click',e=>{e.stopPropagation(); popover(b,[{label:'Preview',icon:'eye',onClick:()=>openFilePreview(b.dataset.file)},{label:'Download',icon:'download',onClick:()=>toast('Downloading','','info')},{label:'Share link',icon:'globe',onClick:()=>openShareLink(b.dataset.file)},{label:'Version history',icon:'clock',onClick:()=>toast('Version history','5 versions','info')},{sep:true},{label:'Delete',icon:'trash',danger:true,onClick:()=>toast('Moved to trash','','warn')}]); }));
};
function openFilePreview(id){
  const f=FILES.find(x=>x.id===id); if(!f)return;
  modal({title:f.name, size:'lg', body:`
    <div class="row between mb16"><div class="row gap8">${avatar(f.owner,28)}<div><div class="tiny">Owner: <b>${esc(user(f.owner).name)}</b></div><div class="tiny muted">${f.folder} · ${f.size} · ${f.modified}</div></div></div><span class="badge ${({Internal:'neutral',Confidential:'warn',Restricted:'danger'})[f.cls]}">${f.cls}</span></div>
    <div style="background:var(--surface-2);border:1px solid var(--line);border-radius:12px;height:320px;display:grid;place-items:center;position:relative;overflow:hidden">
      <div style="text-align:center;color:var(--ink-3)">${icon('file')}<div class="mt8">Preview · ${esc(f.type.toUpperCase())}</div><div class="tiny">OCR & inline preview supported</div></div>
      ${f.cls==='Restricted'?'<div style="position:absolute;inset:0;background:repeating-linear-gradient(45deg,transparent,transparent 40px,var(--accent-glow) 40px,var(--accent-glow) 42px);pointer-events:none"></div><div style="position:absolute;bottom:12px;right:12px" class="badge danger">Watermarked</div>':''}
    </div>`,
    footer:`<button class="btn" id="fp-share">${icon('globe')}Share</button><div style="flex:1"></div><button class="btn" data-close>Close</button><button class="btn primary">${icon('download')}Download</button>`,
    onMount:(ov)=>$('#fp-share',ov).addEventListener('click',()=>openShareLink(id))});
}
function openShareLink(id){
  const f=FILES.find(x=>x.id===id);
  modal({title:'Share "'+f.name+'"', body:`
    <div class="field"><label>People with access</label><div class="col gap8">${[f.owner,'u_dev','u_sofia'].map(u=>`<div class="row between"><div class="row gap8">${avatar(u,26)}<span class="tiny">${esc(user(u).name)}</span></div><span class="tiny muted">${u===f.owner?'Owner':'Can edit'}</span></div>`).join('')}</div></div>
    <div class="field"><label>General access</label><select class="select"><option>Restricted — only people with access</option><option>Anyone in ${esc(Store.org.name)}</option><option>Anyone with the link</option></select></div>
    <div class="field"><label>Link expiry</label><select class="select"><option>Never</option><option selected>7 days</option><option>24 hours</option></select></div>
    <div class="row gap8"><input class="input" value="https://nexusone.io/s/${id}-x8k2" readonly><button class="btn" id="cp-link">Copy</button></div>`,
    footer:`<button class="btn primary" data-close>Done</button>`,
    onMount:(ov)=>$('#cp-link',ov).addEventListener('click',()=>toast('Link copied','Expiring share link created','ok'))});
}

/* ---------------- DOCUMENTS ---------------- */
Views.documents = function(page, param){
  page.style.padding='';
  if(param){ return renderDocEditor(page, param); }
  page.innerHTML=`<div class="page-inner fade-in">
    ${pageHead('Documents', 'Collaborative docs & wiki', `<button class="btn" id="dc-template">${icon('layout')}Templates</button><button class="btn primary" id="dc-new">${icon('plus')}New document</button>`)}
    <div class="grid g2 stagger">
      ${DOCUMENTS.map(d=>`<div class="card pointer doc-card" data-doc="${d.id}"><div class="card-body">
        <div class="row gap8 mb12"><span class="avatar" style="width:40px;height:40px;background:var(--accent-soft);color:var(--accent-ink)">${icon(d.type==='wiki'?'bookOpen':'fileText')}</span><div><b style="font-size:16px">${esc(d.title)}</b><div class="tiny muted">${d.type==='wiki'?'Wiki':'Document'} · updated ${d.updated}</div></div></div>
        <div class="row between"><div class="row" style="margin-left:6px">${d.collaborators.slice(0,4).map(c=>`<span style="margin-left:-8px;border:2px solid var(--surface);border-radius:50%">${avatarPlain(c,26)}</span>`).join('')}</div><span class="tiny muted">Owner ${esc(user(d.owner).name.split(' ')[0])}</span></div>
      </div></div>`).join('')}
    </div>
  </div>`;
  $$('.doc-card',page).forEach(c=>c.addEventListener('click',()=>location.hash='#/documents/'+c.dataset.doc));
  $('#dc-new',page).addEventListener('click',()=>{ const d={id:'d'+Date.now(),title:'Untitled document',owner:CURRENT_USER_ID,updated:'just now',collaborators:[CURRENT_USER_ID],type:'doc'}; DOCUMENTS.unshift(d); location.hash='#/documents/'+d.id; });
  $('#dc-template',page).addEventListener('click',()=>toast('Templates','Meeting notes · PRD · Runbook · Wiki','info'));
};
function renderDocEditor(page, docId){
  const d=DOCUMENTS.find(x=>x.id===docId); if(!d){page.innerHTML='<div class="page-inner"><div class="empty">Document not found</div></div>';return;}
  page.innerHTML=`<div class="page-inner fade-in" style="max-width:900px">
    <div class="row between mb16"><a class="btn ghost sm" href="#/documents">${icon('chevronLeft')}Documents</a>
      <div class="row gap8"><div class="row" style="margin-left:6px">${d.collaborators.map(c=>`<span style="margin-left:-8px;border:2px solid var(--surface);border-radius:50%" title="${esc(user(c).name)}">${avatarPlain(c,28)}</span>`).join('')}</div>
      <span class="chip"><span class="dotc online"></span>2 editing</span>
      <button class="btn sm" id="de-comment">${icon('chat')}Comment</button><button class="btn sm" id="de-share">${icon('globe')}Share</button><button class="btn primary sm" id="de-approve">Request approval</button></div>
    </div>
    <div class="card pad" style="min-height:60vh">
      <div contenteditable="true" style="outline:none;line-height:1.7" id="de-body">
        <h1 style="font-size:32px;margin-bottom:12px" contenteditable="true">${esc(d.title)}</h1>
        <p class="muted" style="margin-bottom:24px">Last edited ${d.updated} by ${esc(user(d.owner).name)} · <span style="color:var(--ok)">All changes saved</span></p>
        ${docBody(d)}
      </div>
    </div>
  </div>`;
  $('#de-share',page).addEventListener('click',()=>toast('Share','View · Comment · Edit permissions','info'));
  $('#de-comment',page).addEventListener('click',()=>toast('Comment mode','Select text to add a comment','info'));
  $('#de-approve',page).addEventListener('click',()=>{ toast('Approval requested','Routed to reviewer → legal (if Restricted)','ok'); ACTIVITY.unshift({id:'a'+Date.now(),actor:CURRENT_USER_ID,verb:'requested approval on',obj:d.title,module:'projects',time:'now',icon:'check2'}); });
}
function docBody(d){
  if(d.id==='d4') return `<h2 style="font-size:22px;margin:16px 0 8px">RAG Security Model — ACL-first retrieval</h2>
    <p>Every indexed chunk carries <code style="background:var(--surface-2);padding:2px 6px;border-radius:4px">tenant_id</code> and an <code style="background:var(--surface-2);padding:2px 6px;border-radius:4px">acl[]</code> array. The retriever filters on these <b>before</b> ranking, so the model never sees unauthorized content.</p>
    <h3 style="margin:16px 0 8px">Pipeline</h3><p>Query → Authenticate → Verify permissions → Retrieve (access-filtered) → LLM → Response. E2E-encrypted channels are excluded at ingestion.</p>`;
  return `<p>This is a collaborative document with real-time editing, live cursors, comments, suggestions, and version history. Start typing to edit.</p>
    <h2 style="font-size:22px;margin:16px 0 8px">Overview</h2><p>Add your content here. Use headings, checklists, tables, and @mentions to bring the team in.</p>
    <ul style="line-height:1.8"><li>Real-time co-editing with presence</li><li>Track changes & approval workflow</li><li>Version history with restore</li></ul>`;
}

/* ---------------- HR ---------------- */
Views.hr = function(page, param){
  if(param==='employees') return renderEmployees(page);
  page.style.padding='';
  const pending=LEAVE_REQUESTS.filter(l=>l.status==='Pending');
  page.innerHTML=`<div class="page-inner fade-in">
    ${pageHead('People & HR', 'Team, attendance, leave, performance', `<button class="btn" id="hr-directory">${icon('users')}Directory</button><button class="btn primary" id="hr-leave">${icon('calendar')}Request leave</button>`)}
    <div class="tabs" id="hr-tabs"><button class="tab active" data-t="overview">Overview</button><button class="tab" data-t="leave">Leave</button><button class="tab" data-t="attendance">Attendance</button><button class="tab" data-t="performance">Performance</button><button class="tab" data-t="org">Org chart</button></div>
    <div id="hr-content"></div>
  </div>`;
  $('#hr-leave',page).addEventListener('click',openLeaveRequest);
  $('#hr-directory',page).addEventListener('click',()=>location.hash='#/hr/employees');
  const draw=(t)=>{
    const c=$('#hr-content',page);
    if(t==='overview'){
      c.innerHTML=`<div class="grid g4 mb16">
        ${[['Headcount','256','+8 this month','users'],['On leave today','4','2 WFH','calendar'],['Open positions','12','5 in interview','briefcase'],['Avg tenure','3.2y','+0.3','clock']].map(([l,v,s,i])=>`<div class="card pad"><div class="row between"><span class="eyebrow">${l}</span>${icon(i)}</div><div style="font-family:var(--font-display);font-size:26px;margin-top:6px">${v}</div><div class="tiny muted">${s}</div></div>`).join('')}
      </div>
      <div class="grid g2">
        <div class="card"><div class="card-head"><h3>My details</h3></div><div class="card-body col gap12">
          <div class="row gap12">${avatar(me(),52)}<div><div style="font-weight:600;font-size:16px">${esc(me().name)}</div><div class="tiny muted">${esc(me().title)} · ${esc(DEPARTMENTS.find(d=>d.id===me().dept).name)}</div></div></div>
          <div class="grid g2" style="gap:10px">
            ${[['Employee ID','NX-1042'],['Location',me().location],['Manager','—'],['Leave balance',LEAVE_BALANCE.annual+'d annual']].map(([k,v])=>`<div><div class="tiny muted mono">${k.toUpperCase()}</div><div style="font-weight:500">${esc(v)}</div></div>`).join('')}
          </div>
          <div><div class="tiny muted mono mb8">SKILLS</div><div class="row wrap gap6">${(me().skills||[]).map(s=>`<span class="chip">${esc(s)}</span>`).join('')}</div></div>
        </div></div>
        <div class="card"><div class="card-head"><h3>Leave balance</h3></div><div class="card-body">
          <div class="row gap16" style="align-items:center">${Chart.donut([{k:'Used',v:LEAVE_BALANCE.used,c:'var(--accent)'},{k:'Annual',v:LEAVE_BALANCE.annual,c:'var(--info)'},{k:'Sick',v:LEAVE_BALANCE.sick,c:'var(--ok)'}],{size:120})}
          <div class="col gap8" style="flex:1">
            ${[['Annual',LEAVE_BALANCE.annual,'var(--info)'],['Sick',LEAVE_BALANCE.sick,'var(--ok)'],['Personal',LEAVE_BALANCE.personal,'var(--warn)'],['Used',LEAVE_BALANCE.used,'var(--accent)']].map(([l,v,c])=>`<div class="row between"><span class="row gap6 tiny"><span class="dotc" style="background:${c}"></span>${l}</span><b>${v}d</b></div>`).join('')}
          </div></div>
        </div></div>
      </div>`;
    } else if(t==='leave'){
      c.innerHTML=`<div class="card"><div class="card-head"><h3>Leave requests</h3><span class="badge warn">${pending.length} pending</span></div>
        <table class="table"><thead><tr><th>Employee</th><th>Type</th><th>Dates</th><th>Days</th><th>Status</th><th>Approver</th><th></th></tr></thead><tbody>
        ${LEAVE_REQUESTS.map(l=>`<tr><td><div class="row gap6">${avatar(l.user,24)}<span class="tiny">${esc(user(l.user).name)}</span></div></td><td>${l.type}</td><td class="tiny">${l.from} → ${l.to}</td><td class="mono">${l.days}</td><td><span class="badge ${l.status==='Approved'?'ok':l.status==='Rejected'?'danger':'warn'}">${l.status}</span></td><td class="tiny">${esc(user(l.approver).name.split(' ')[0])}</td><td>${l.status==='Pending'&&l.approver===CURRENT_USER_ID?`<div class="row gap6"><button class="btn accent sm lv-ap" data-lv="${l.id}">Approve</button><button class="btn sm lv-rj" data-lv="${l.id}">Reject</button></div>`:''}</td></tr>`).join('')}
      </tbody></table></div>`;
      $$('.lv-ap',c).forEach(b=>b.addEventListener('click',()=>{ const l=LEAVE_REQUESTS.find(x=>x.id===b.dataset.lv); l.status='Approved'; toast('Leave approved',user(l.user).name+' · workflow: calendar updated, employee notified','ok'); ACTIVITY.unshift({id:'a'+Date.now(),actor:CURRENT_USER_ID,verb:'approved leave for',obj:user(l.user).name,module:'hr',time:'now',icon:'check2'}); draw('leave'); }));
      $$('.lv-rj',c).forEach(b=>b.addEventListener('click',()=>{ const l=LEAVE_REQUESTS.find(x=>x.id===b.dataset.lv); l.status='Rejected'; toast('Leave rejected',user(l.user).name,'warn'); draw('leave'); }));
    } else if(t==='attendance'){
      c.innerHTML=`<div class="grid g2"><div class="card"><div class="card-head"><h3>Attendance (last 7 days)</h3><span class="badge ok">96% avg</span></div><div class="card-body">${Chart.bars(ANALYTICS.attendance.map((v,i)=>({k:['M','T','W','T','F','S','S'][i],v})),{h:180})}</div></div>
      <div class="card"><div class="card-head"><h3>Today</h3></div><div class="card-body col gap8">
        ${USERS.slice(0,8).map(u=>`<div class="row between"><div class="row gap8">${avatar(u,26)}<span class="tiny">${esc(u.name)}</span></div><span class="badge ${u.presence==='offline'?'neutral':'ok'}">${u.presence==='offline'?'Absent':'Present · '+(8+Math.floor(Math.random()*2))+':0'+Math.floor(Math.random()*9)}</span></div>`).join('')}
      </div></div></div>`;
    } else if(t==='performance'){
      c.innerHTML=`<div class="card"><div class="card-head"><h3>Performance & OKRs — H1 2026</h3></div>
        <table class="table"><thead><tr><th>Employee</th><th>Cycle</th><th>Rating</th><th>OKR attainment</th><th>Reviewer</th></tr></thead><tbody>
        ${PERF_REVIEWS.map(r=>`<tr><td><div class="row gap6">${avatar(r.user,24)}<span>${esc(user(r.user).name)}</span></div></td><td>${r.cycle}</td><td><span class="badge ${r.rating==='Exceeds'?'ok':'info'}">${r.rating}</span></td><td><div class="row gap8"><div class="bar ${r.okr>0.8?'ok':''}" style="width:120px"><span style="width:${r.okr*100}%"></span></div>${Math.round(r.okr*100)}%</div></td><td class="tiny">${esc(user(r.reviewer).name.split(' ')[0])}</td></tr>`).join('')}
      </tbody></table></div>`;
    } else {
      c.innerHTML=`<div class="card pad" style="overflow-x:auto"><div class="eyebrow mb16">Reporting hierarchy</div>${orgChart()}</div>`;
    }
  };
  draw('overview');
  $$('#hr-tabs .tab',page).forEach(t=>t.addEventListener('click',()=>{ $$('#hr-tabs .tab',page).forEach(x=>x.classList.remove('active')); t.classList.add('active'); draw(t.dataset.t); }));
};
function orgChart(){
  const node=(u,sub)=>`<div class="oc-node">${avatar(u,32)}<div><div style="font-weight:600;font-size:13px">${esc(user(u).name)}</div><div class="tiny muted">${esc(user(u).title)}</div></div></div>`;
  const reports=USERS.filter(u=>u.mgr==='u_amelia').slice(0,5);
  return `<div class="orgchart">${node('u_amelia')}
    <div class="oc-children">
      ${reports.map(r=>`<div class="oc-branch">${node(r.id)}
        <div class="oc-children">${USERS.filter(u=>u.mgr===r.id).slice(0,2).map(s=>`<div class="oc-branch">${node(s.id)}</div>`).join('')}</div>
      </div>`).join('')}
    </div></div>`;
}
function renderEmployees(page){
  page.style.padding='';
  page.innerHTML=`<div class="page-inner fade-in">
    <a class="btn ghost sm mb12" href="#/hr">${icon('chevronLeft')}HR</a>
    ${pageHead('Employee directory', USERS.length+' people · '+DEPARTMENTS.length+' departments', `<div class="search-trigger" style="max-width:260px;height:36px" id="emp-search">${icon('search')}<span style="font-size:12px">Search people & skills</span></div>`)}
    <div class="grid g3 stagger">
      ${USERS.map(u=>`<div class="card pad pointer emp-card" data-u="${u.id}"><div class="row gap12">${avatar(u,44)}<div style="flex:1;min-width:0"><div style="font-weight:600" class="truncate">${esc(u.name)}</div><div class="tiny muted truncate">${esc(u.title)}</div><div class="tiny muted mt8">${icon('map','',)} ${esc(u.location||'')}</div></div></div>
        <div class="row wrap gap6 mt12">${(u.skills||[]).slice(0,3).map(s=>`<span class="klabel">${esc(s)}</span>`).join('')}</div></div>`).join('')}
    </div>
  </div>`;
  $('#emp-search',page).addEventListener('click',openCommandPalette);
  $$('.emp-card',page).forEach(c=>c.addEventListener('click',()=>openEmployee(c.dataset.u)));
}
function openEmployee(id){
  const u=user(id); const dept=DEPARTMENTS.find(d=>d.id===u.dept);
  modal({title:'', size:'lg', body:`
    <div class="row gap16 mb16">${avatar(u,64)}<div><div style="font-family:var(--font-display);font-size:24px">${esc(u.name)}</div><div class="muted">${esc(u.title)} · ${esc(dept.name)}</div><div class="row gap8 mt8"><span class="chip"><span class="dotc ${u.presence}"></span>${u.presence}</span>${u.guest?'<span class="badge warn">Guest</span>':''}</div></div></div>
    <div class="grid g2" style="gap:12px">
      ${[['Email',u.email],['Location',u.location||'—'],['Manager',u.mgr?user(u.mgr).name:'—'],['Role',u.role.replace('_',' ')]].map(([k,v])=>`<div><div class="tiny muted mono">${k.toUpperCase()}</div><div style="font-weight:500">${esc(v)}</div></div>`).join('')}
    </div>
    <div class="mt16"><div class="tiny muted mono mb8">SKILLS</div><div class="row wrap gap6">${(u.skills||[]).map(s=>`<span class="chip">${esc(s)}</span>`).join('')}</div></div>`,
    footer:`<button class="btn" id="emp-msg">${icon('chat')}Message</button><button class="btn" id="emp-meet">${icon('video')}Meet</button><div style="flex:1"></div><button class="btn primary" data-close>Close</button>`,
    onMount:(ov)=>{ $('#emp-msg',ov).addEventListener('click',()=>{closeModal();location.hash='#/chat';toast('Chat',u.name,'info');}); $('#emp-meet',ov).addEventListener('click',()=>{closeModal();location.hash='#/meetings/new';}); }});
}

/* ---------------- TICKETS ---------------- */
/* View state for the queue: filters, sort, selection. Persists across re-renders. */
const TK_STATE = { q:'', priority:'all', status:'all', type:'all', sort:'sla', sel:new Set() };
const TK_PRIO_RANK = { Critical:0, High:1, Medium:2, Low:3 };
function tkFiltered(){
  let rows = TICKETS.filter(t=>{
    if(TK_STATE.priority!=='all' && t.priority!==TK_STATE.priority) return false;
    if(TK_STATE.status!=='all' && t.status!==TK_STATE.status) return false;
    if(TK_STATE.type!=='all' && t.type!==TK_STATE.type) return false;
    if(TK_STATE.q){ const q=TK_STATE.q.toLowerCase(); if(!(t.subject.toLowerCase().includes(q)||t.id.toLowerCase().includes(q)||user(t.assignee).name.toLowerCase().includes(q))) return false; }
    return true;
  });
  const s=TK_STATE.sort;
  rows.sort((a,b)=>{
    if(s==='priority') return TK_PRIO_RANK[a.priority]-TK_PRIO_RANK[b.priority];
    if(s==='sla'){ const av=a.breach?-1e9+a.slaLeft:a.slaLeft, bv=b.breach?-1e9+b.slaLeft:b.slaLeft; return av-bv; }
    if(s==='status') return a.status.localeCompare(b.status);
    if(s==='id') return a.id.localeCompare(b.id);
    return 0;
  });
  return rows;
}
Views.tickets = function(page, param){
  page.style.padding='';
  const breaches=TICKETS.filter(t=>t.breach).length;
  const open=TICKETS.filter(t=>t.status!=='Resolved').length;
  const crit=TICKETS.filter(t=>t.priority==='Critical').length;
  // Prune stale selections (e.g. after a resolve) so counts stay honest.
  TK_STATE.sel = new Set([...TK_STATE.sel].filter(id=>TICKETS.some(t=>t.id===id)));
  page.innerHTML=`<div class="page-inner fade-in">
    ${pageHead('Tickets · ITSM', 'Incidents, service & change requests', `<button class="btn" id="tk-portal">${icon('users')}Employee portal</button><button class="btn primary" id="tk-new">${icon('plus')}New ticket</button>`)}
    <div class="grid g4 mb16">
      ${[['Open tickets',open,'tickets','info'],['Critical',crit,'alert','danger'],['SLA breaches',breaches,'clock','danger'],['Avg resolution','4.2h','trending','ok']].map(([l,v,i,k])=>`<div class="card pad"><div class="row between"><span class="eyebrow">${l}</span><span style="color:var(--${k})">${icon(i)}</span></div><div style="font-family:var(--font-display);font-size:28px;margin-top:6px">${v}</div></div>`).join('')}
    </div>
    <div class="grid" style="grid-template-columns:1fr 300px">
      <div class="card">
        <div class="card-head" style="flex-wrap:wrap;gap:10px"><h3>Ticket queue</h3>
          <div class="row gap6 wrap" style="flex:1;justify-content:flex-end">
            <div class="search-trigger tk-search" style="height:32px;width:210px;padding:0 10px"><span style="color:var(--ink-4)">${icon('search')}</span><input id="tk-q" placeholder="Search tickets…" value="${esc(TK_STATE.q)}" style="border:0;background:transparent;flex:1;font-size:13px;outline:none"></div>
            <button class="btn ghost sm" id="tk-filter">${icon('filter')}Filter${tkActiveFilterCount()?`<span class="badge accent" style="margin-left:2px">${tkActiveFilterCount()}</span>`:''}</button>
            <button class="btn ghost sm" id="tk-sort">${icon('sortDesc')}Sort</button>
            <button class="btn ghost sm" id="tk-export">${icon('download')}CSV</button>
          </div>
        </div>
        <div id="tk-bulkbar"></div>
        <div id="tk-table"></div>
      </div>
      <div class="col gap16">
        <div class="card"><div class="card-head"><h3>By priority</h3></div><div class="card-body center">${Chart.donut(ANALYTICS.ticketsByPriority,{size:150})}<div class="col gap6 mt16" style="width:100%">${ANALYTICS.ticketsByPriority.map(p=>`<div class="row between tiny pointer tk-prio-legend" data-p="${p.k}"><span class="row gap6"><span class="dotc" style="background:${p.c}"></span>${p.k}</span><b>${p.v}</b></div>`).join('')}</div></div></div>
        <div class="card pad"><div class="eyebrow mb12">SLA & escalation</div><div class="col gap8 tiny">
          <div class="row between"><span>Response SLA met</span><b style="color:var(--ok)">94%</b></div>
          <div class="row between"><span>Resolution SLA met</span><b style="color:var(--warn)">88%</b></div>
          <div class="hr"></div>
          <div class="row gap8" style="color:var(--danger)">${icon('alert')}INC-2280 breached — escalated to Security lead</div>
        </div></div>
      </div>
    </div>
  </div>`;

  const drawTable=()=>{
    const rows=tkFiltered();
    const allSel = rows.length>0 && rows.every(t=>TK_STATE.sel.has(t.id));
    const wrap=$('#tk-table',page);
    wrap.innerHTML = rows.length? `<table class="table"><thead><tr>
        <th style="width:34px"><input type="checkbox" id="tk-all" ${allSel?'checked':''}></th>
        <th>ID</th><th>Subject</th><th>Priority</th><th>Status</th><th>Assignee</th><th>SLA</th></tr></thead><tbody>
        ${rows.map(t=>`<tr class="tk-row ${TK_STATE.sel.has(t.id)?'sel':''}" data-tk="${t.id}">
          <td><input type="checkbox" class="tk-check" data-tk="${t.id}" ${TK_STATE.sel.has(t.id)?'checked':''}></td>
          <td class="mono tiny pointer tk-open" data-tk="${t.id}">${t.id}</td>
          <td class="pointer tk-open" data-tk="${t.id}"><b>${esc(t.subject)}</b><div class="tiny muted">${t.type}</div></td>
          <td><span class="badge ${t.priority==='Critical'?'danger':t.priority==='High'?'warn':t.priority==='Medium'?'info':'neutral'}">${t.priority}</span></td>
          <td><span class="badge ${t.status==='Resolved'?'ok':t.status.includes('Approval')?'warn':'info'}">${t.status}</span></td>
          <td><div class="row gap6">${avatar(t.assignee,22)}<span class="tiny">${esc(user(t.assignee).name.split(' ')[0])}</span></div></td>
          <td>${slaCell(t)}</td></tr>`).join('')}
      </tbody></table>`
      : `<div class="empty" style="padding:44px"><div class="ico">${icon('tickets')}</div><h4>No tickets match your filters</h4><p class="muted">Try clearing filters or search.</p></div>`;
    // wire row interactions
    $$('.tk-open',wrap).forEach(c=>c.addEventListener('click',()=>openTicketDetail(c.dataset.tk)));
    $$('.tk-check',wrap).forEach(c=>c.addEventListener('click',e=>{ e.stopPropagation(); if(c.checked)TK_STATE.sel.add(c.dataset.tk); else TK_STATE.sel.delete(c.dataset.tk); drawTable(); drawBulk(); }));
    const all=$('#tk-all',wrap); if(all)all.addEventListener('click',()=>{ if(all.checked)rows.forEach(t=>TK_STATE.sel.add(t.id)); else rows.forEach(t=>TK_STATE.sel.delete(t.id)); drawTable(); drawBulk(); });
  };
  const drawBulk=()=>{
    const bar=$('#tk-bulkbar',page);
    const n=TK_STATE.sel.size;
    if(!n){ bar.innerHTML=''; return; }
    bar.innerHTML=`<div class="tk-bulk row gap8 wrap">
      <span class="mono tiny" style="font-weight:600">${n} selected</span>
      <div style="flex:1"></div>
      <button class="btn sm" id="tk-assign">${icon('users')}Assign to me</button>
      <button class="btn sm" id="tk-escalate">${icon('flag')}Escalate</button>
      <button class="btn sm" id="tk-resolve">${icon('check2')}Resolve</button>
      <button class="btn sm" id="tk-bulk-csv">${icon('download')}Export</button>
      <button class="btn ghost sm" id="tk-clear">${icon('x')}Clear</button>
    </div>`;
    const selected=()=>TICKETS.filter(t=>TK_STATE.sel.has(t.id));
    $('#tk-clear',bar).addEventListener('click',()=>{ TK_STATE.sel.clear(); drawTable(); drawBulk(); });
    $('#tk-assign',bar).addEventListener('click',()=>{
      const items=selected(); const prev=items.map(t=>({t,a:t.assignee}));
      items.forEach(t=>t.assignee=CURRENT_USER_ID);
      auditNow(CURRENT_USER_ID,'bulk reassigned tickets',items.map(t=>t.id).join(', '));
      ACTIVITY.unshift({id:'a'+Date.now(),actor:CURRENT_USER_ID,verb:'reassigned '+items.length+' tickets to self',obj:items.map(t=>t.id).join(', '),module:'tickets',time:'now',icon:'tickets'});
      drawTable();
      withUndo('Reassigned '+items.length+' tickets','Assigned to '+me().name,()=>{ prev.forEach(p=>p.t.assignee=p.a); drawTable(); toast('Undone','Assignees restored','info'); });
    });
    $('#tk-escalate',bar).addEventListener('click',()=>{
      const items=selected(); const prev=items.map(t=>({t,p:t.priority}));
      const up={Low:'Medium',Medium:'High',High:'Critical',Critical:'Critical'};
      items.forEach(t=>t.priority=up[t.priority]);
      auditNow(CURRENT_USER_ID,'bulk escalated tickets',items.map(t=>t.id).join(', '));
      ACTIVITY.unshift({id:'a'+Date.now(),actor:CURRENT_USER_ID,verb:'escalated '+items.length+' tickets',obj:items.map(t=>t.id).join(', '),module:'tickets',time:'now',icon:'flag'});
      drawTable();
      withUndo('Escalated '+items.length+' tickets','Priority bumped one level',()=>{ prev.forEach(p=>p.t.priority=p.p); drawTable(); toast('Undone','Priorities restored','info'); });
    });
    $('#tk-resolve',bar).addEventListener('click',()=>{
      const items=selected(); const prev=items.map(t=>({t,s:t.status,b:t.breach}));
      items.forEach(t=>{ t.status='Resolved'; t.breach=false; });
      auditNow(CURRENT_USER_ID,'bulk resolved tickets',items.map(t=>t.id).join(', '));
      ACTIVITY.unshift({id:'a'+Date.now(),actor:CURRENT_USER_ID,verb:'resolved '+items.length+' tickets',obj:items.map(t=>t.id).join(', '),module:'tickets',time:'now',icon:'check2'});
      TK_STATE.sel.clear();
      renderRoute();
      withUndo('Resolved '+items.length+' tickets','Marked as Resolved',()=>{ prev.forEach(p=>{ p.t.status=p.s; p.t.breach=p.b; }); renderRoute(); toast('Undone','Tickets reopened','info'); });
    });
    $('#tk-bulk-csv',bar).addEventListener('click',()=>tkExportCSV(selected()));
  };

  $('#tk-new',page).addEventListener('click',openNewTicket);
  $('#tk-portal',page).addEventListener('click',()=>toast('Employee portal','Self-service catalog & my tickets','info'));
  $('#tk-q',page).addEventListener('input',e=>{ TK_STATE.q=e.target.value.trim(); drawTable(); });
  $('#tk-export',page).addEventListener('click',()=>tkExportCSV(tkFiltered()));
  $('#tk-sort',page).addEventListener('click',()=>popover($('#tk-sort',page),[
    ['sla','SLA (most urgent)'],['priority','Priority'],['status','Status'],['id','Ticket ID']
  ].map(([v,l])=>({label:l+(TK_STATE.sort===v?'  ✓':''),icon:'sortDesc',onClick:()=>{ TK_STATE.sort=v; drawTable(); }}))));
  $('#tk-filter',page).addEventListener('click',()=>openTicketFilter(()=>{ Views.tickets(page,param); }));
  $$('.tk-prio-legend',page).forEach(l=>l.addEventListener('click',()=>{ TK_STATE.priority = TK_STATE.priority===l.dataset.p?'all':l.dataset.p; Views.tickets(page,param); }));
  drawTable(); drawBulk();
};
function tkActiveFilterCount(){ return ['priority','status','type'].filter(k=>TK_STATE[k]!=='all').length; }
function tkExportCSV(rows){
  if(!rows.length){ toast('Nothing to export','No tickets in current view','warn'); return; }
  const data=[['ID','Type','Subject','Priority','Status','Assignee','Requester','SLA','SLA left (min)','Breached','Created']];
  rows.forEach(t=>data.push([t.id,t.type,t.subject,t.priority,t.status,user(t.assignee).name,user(t.requester).name,t.sla,t.slaLeft,t.breach?'yes':'no',t.created.replace('T',' ')]));
  downloadCSV('nexusone-tickets.csv', data);
  toast('Exported', rows.length+' tickets → CSV', 'ok');
}
function openTicketFilter(onApply){
  const PRI=['all','Critical','High','Medium','Low'];
  const STA=['all',...[...new Set(TICKETS.map(t=>t.status))]];
  const TYP=['all',...[...new Set(TICKETS.map(t=>t.type))]];
  const seg=(id,opts,cur)=>`<div class="field"><label>${id[0].toUpperCase()+id.slice(1)}</label><div class="row wrap gap6" data-seg="${id}">${opts.map(o=>`<button class="btn sm ${cur===o?'primary':'ghost'} tk-seg" data-v="${esc(o)}">${o==='all'?'All':esc(o)}</button>`).join('')}</div></div>`;
  modal({title:'Filter tickets', body:`
    ${seg('priority',PRI,TK_STATE.priority)}
    ${seg('status',STA,TK_STATE.status)}
    ${seg('type',TYP,TK_STATE.type)}`,
    footer:`<button class="btn" id="tk-flt-reset">Reset</button><div style="flex:1"></div><button class="btn" data-close>Cancel</button><button class="btn primary" id="tk-flt-apply">Apply</button>`,
    onMount:(ov)=>{
      const draft={priority:TK_STATE.priority,status:TK_STATE.status,type:TK_STATE.type};
      $$('.tk-seg',ov).forEach(b=>b.addEventListener('click',()=>{ const seg=b.closest('[data-seg]').dataset.seg; draft[seg]=b.dataset.v; $$(`[data-seg="${seg}"] .tk-seg`,ov).forEach(x=>{x.classList.remove('primary');x.classList.add('ghost');}); b.classList.add('primary'); b.classList.remove('ghost'); }));
      $('#tk-flt-reset',ov).addEventListener('click',()=>{ Object.assign(TK_STATE,{priority:'all',status:'all',type:'all'}); closeModal(); onApply&&onApply(); });
      $('#tk-flt-apply',ov).addEventListener('click',()=>{ Object.assign(TK_STATE,draft); closeModal(); onApply&&onApply(); });
    }});
}
function slaCell(t){
  if(t.status==='Resolved') return '<span class="tiny muted">Met</span>';
  if(t.breach) return `<span class="badge danger">Breached ${Math.abs(t.slaLeft)}m</span>`;
  const h=Math.floor(t.slaLeft/60);
  return `<span class="badge ${t.slaLeft<120?'warn':'neutral'}">${h}h left</span>`;
}
function openTicketDetail(id){
  const t=TICKETS.find(x=>x.id===id); if(!t)return;
  modal({title:t.id+' · '+t.type, size:'lg', body:`
    <div class="grid" style="grid-template-columns:1.6fr 1fr;gap:20px">
      <div>
        <h3 style="font-size:19px;margin-bottom:8px">${esc(t.subject)}</h3>
        <div class="row gap8 mb16"><span class="badge ${t.priority==='Critical'?'danger':t.priority==='High'?'warn':'info'}">${t.priority}</span><span class="badge ${t.status==='Resolved'?'ok':'info'}">${t.status}</span>${t.breach?'<span class="badge danger">SLA breached</span>':''}</div>
        <div class="eyebrow mb8">Timeline</div>
        <div class="col gap12">
          ${[['Created',t.created.replace('T',' '),user(t.requester)],['Assigned',t.created.replace('T',' '),user(t.assignee)],t.status==='Resolved'?['Resolved','08:20',user(t.assignee)]:['Working','ongoing',user(t.assignee)]].map(([a,tm,u])=>`<div class="row gap8">${avatar(u.id,26)}<div class="tiny"><b>${esc(u.name)}</b> · ${esc(a)}<div class="muted mono">${esc(tm)}</div></div></div>`).join('')}
        </div>
        <div class="eyebrow mt16 mb8">Internal comments</div>
        <div class="composer-box"><textarea class="composer-input" placeholder="Add an internal note…" rows="2"></textarea></div>
      </div>
      <div class="col gap12">
        <div class="field"><label>Status</label><select class="select" id="tkd-status">${['Open','In Progress','Awaiting Approval','Approved','Resolved'].map(s=>`<option ${s===t.status?'selected':''}>${s}</option>`).join('')}</select></div>
        <div class="field"><label>Assignee</label><select class="select">${USERS.map(u=>`<option ${u.id===t.assignee?'selected':''}>${esc(u.name)}</option>`).join('')}</select></div>
        <div class="field"><label>SLA</label><input class="input" value="${t.sla}" readonly></div>
        <div class="card pad" style="background:var(--surface-2)"><div class="eyebrow mb8">Escalation matrix</div><div class="tiny col gap6"><div>L1 → Agent (0–2h)</div><div>L2 → Team lead (2–4h)</div><div>L3 → On-call (Critical)</div></div></div>
      </div>
    </div>`,
    footer:`<button class="btn" data-close>Close</button><button class="btn primary" id="tkd-save">Update ticket</button>`,
    onMount:(ov)=>$('#tkd-save',ov).addEventListener('click',()=>{ t.status=$('#tkd-status',ov).value; if(t.status==='Resolved'){t.breach=false;} closeModal(); toast('Ticket updated',t.id+' → '+t.status,'ok'); ACTIVITY.unshift({id:'a'+Date.now(),actor:CURRENT_USER_ID,verb:'updated ticket',obj:t.id+' → '+t.status,module:'tickets',time:'now',icon:'tickets'}); renderRoute(); })});
}

/* ---------------- WORKFLOWS ---------------- */
Views.workflows = function(page, param){
  page.style.padding='';
  page.innerHTML=`<div class="page-inner fade-in">
    ${pageHead('Workflow automation', 'No-code approvals, notifications & escalations', `<button class="btn" id="wf-templates">${icon('layout')}Templates</button><button class="btn primary" id="wf-new">${icon('plus')}New workflow</button>`)}
    <div class="grid g2 stagger">
      ${WORKFLOWS.map(w=>`<div class="card"><div class="card-body">
        <div class="row between mb12"><div class="row gap8"><span class="avatar" style="width:38px;height:38px;background:${w.active?'var(--ok-soft)':'var(--surface-2)'};color:${w.active?'var(--ok)':'var(--ink-3)'}">${icon('route')}</span><div><b style="font-size:16px">${esc(w.name)}</b><div class="tiny muted">Trigger: ${esc(w.trigger)}</div></div></div>
        <label class="switch"><input type="checkbox" ${w.active?'checked':''} class="wf-toggle" data-wf="${w.id}"> <span class="badge ${w.active?'ok':'neutral'}">${w.active?'Active':w.draft?'Draft':'Off'}</span></label></div>
        <div class="row wrap gap6 mb12" style="align-items:center">${w.steps.map((s,i)=>`<span class="chip">${esc(s)}</span>${i<w.steps.length-1?`<span style="color:var(--ink-4)">${icon('arrowRight')}</span>`:''}`).join('')}</div>
        <div class="row between"><span class="tiny muted mono">${w.runs} runs this month</span><button class="btn ghost sm wf-edit" data-wf="${w.id}">Edit ${icon('chevronRight')}</button></div>
      </div></div>`).join('')}
    </div>
  </div>`;
  $('#wf-new',page).addEventListener('click',()=>openWorkflowBuilder());
  $('#wf-templates',page).addEventListener('click',()=>toast('Templates','Leave approval · Onboarding · Ticket escalation · Doc approval','info'));
  $$('.wf-toggle',page).forEach(t=>t.addEventListener('click',()=>{ const w=WORKFLOWS.find(x=>x.id===t.dataset.wf); w.active=t.checked; w.draft=false; toast('Workflow '+(w.active?'activated':'paused'),w.name,w.active?'ok':'warn'); renderRoute(); }));
  $$('.wf-edit',page).forEach(b=>b.addEventListener('click',()=>openWorkflowBuilder(WORKFLOWS.find(x=>x.id===b.dataset.wf))));
};
function openWorkflowBuilder(w){
  const steps = w?w.steps:['Manager approval','Notify employee'];
  modal({title:w?('Edit — '+w.name):'New workflow', size:'lg', body:`
    <div class="field"><label>Workflow name</label><input class="input" value="${w?esc(w.name):''}" placeholder="e.g. Expense approval"></div>
    <div class="field"><label>Trigger</label><select class="select"><option>Form submitted</option><option ${w&&w.trigger.includes('Leave')?'selected':''}>Leave request submitted</option><option>New hire added</option><option>SLA at 80%</option><option>Schedule (cron)</option><option>Webhook / API</option><option>Database trigger</option></select></div>
    <div class="eyebrow mb8">Steps</div>
    <div class="col gap8" id="wf-steps">
      ${steps.map((s,i)=>`<div class="row gap8"><span class="avatar" style="width:26px;height:26px;background:var(--accent-soft);color:var(--accent-ink);font-size:11px">${i+1}</span><input class="input" value="${esc(s)}"><button class="icon-btn" title="Condition">${icon('gitBranch')}</button></div>`).join('')}
    </div>
    <button class="btn ghost sm mt8" id="wf-add-step">${icon('plus')}Add step</button>
    <div class="card pad mt16" style="background:var(--surface-2)"><div class="tiny muted">Supports IF/ELSE conditions, approvals, notifications, webhooks, and SLA escalation between any steps.</div></div>`,
    footer:`<button class="btn" data-close>Cancel</button><button class="btn primary" id="wf-save">Save workflow</button>`,
    onMount:(ov)=>{
      $('#wf-add-step',ov).addEventListener('click',()=>{ const n=$$('#wf-steps .row',ov).length+1; $('#wf-steps',ov).appendChild(el(`<div class="row gap8"><span class="avatar" style="width:26px;height:26px;background:var(--accent-soft);color:var(--accent-ink);font-size:11px">${n}</span><input class="input" placeholder="Step ${n}"><button class="icon-btn">${icon('gitBranch')}</button></div>`)); });
      $('#wf-save',ov).addEventListener('click',()=>{ closeModal(); toast('Workflow saved',w?w.name:'New workflow','ok'); });
    }});
}
