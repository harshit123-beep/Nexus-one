/* ============================================================
   NexusOne — Views: Chat, Teams, Calendar, Meetings.
   ============================================================ */

/* ---------------- CHAT ---------------- */
let ACTIVE_CHAT = 'c_general';
Views.chat = function(page, param){
  if(param) ACTIVE_CHAT = param;
  const split = el(`<div class="split" style="height:calc(100vh - 58px)"></div>`);

  // Left list: DMs + channels
  const list = el(`<div class="split-list"></div>`);
  list.appendChild(el(`<div class="list-head"><div class="row between mb12"><b style="font-size:15px">Messages</b><button class="icon-btn" id="chat-new" title="New message">${icon('plus')}</button></div>
    <div class="search-trigger" style="height:32px" id="chat-search">${icon('search')}<span style="font-size:12px">Search conversations</span></div></div>`));
  const scroll = el(`<div class="list-scroll"></div>`);
  scroll.appendChild(el(`<div class="section-label" style="padding:12px 14px 4px">Direct Messages</div>`));
  DMS.forEach(dm=>{
    const u=user(dm.user); const msgs=MESSAGES[dm.id]||[]; const last=msgs.at(-1);
    scroll.appendChild(chatRow(dm.id, avatar(u,38), u.name, last?last.text:'Start a conversation', last?last.t:'', dm.unread));
  });
  scroll.appendChild(el(`<div class="section-label" style="padding:12px 14px 4px">Channels</div>`));
  CHANNELS.forEach(c=>{
    const icoWrap=`<span class="avatar" style="width:38px;height:38px;background:${c.type==='announcement'?'var(--accent)':'var(--paper-2)'};color:${c.type==='announcement'?'#fff':'var(--ink-2)'};font-size:15px">${c.type==='private'?icon('lock','',):c.type==='announcement'?icon('bell'):'#'}</span>`;
    const msgs=MESSAGES[c.id]||[]; const last=msgs.at(-1);
    scroll.appendChild(chatRow(c.id, icoWrap, c.name, last?stripName(last):(c.desc), last?last.t:'', c.unread));
  });
  list.appendChild(scroll);
  split.appendChild(list);

  // Main thread
  const main = el(`<div class="split-main" id="chat-main"></div>`);
  split.appendChild(main);

  page.innerHTML=''; page.style.padding='0'; page.appendChild(split);
  renderChatThread(main, ACTIVE_CHAT);

  $$('.list-row',list).forEach(r=>r.addEventListener('click',()=>{ ACTIVE_CHAT=r.dataset.id; const item=[...CHANNELS,...DMS].find(x=>x.id===ACTIVE_CHAT); if(item)item.unread=0; location.hash='#/chat/'+ACTIVE_CHAT; $$('.list-row',list).forEach(x=>x.classList.remove('active')); r.classList.add('active'); r.querySelector('.unread-pill')?.remove(); renderChatThread(main, ACTIVE_CHAT); renderShell(); page.style.padding='0'; }));
  $('#chat-new',list).addEventListener('click',()=>openNewMessage());
  $('#chat-search',list).addEventListener('click',openCommandPalette);
  const active=$(`.list-row[data-id="${ACTIVE_CHAT}"]`,list); if(active)active.classList.add('active');
};
function stripName(m){ return (user(m.author).name.split(' ')[0])+': '+m.text; }
function chatRow(id, avatarHTML, name, preview, time, unread){
  return el(`<div class="list-row ${id===ACTIVE_CHAT?'active':''}" data-id="${id}">
    ${avatarHTML}
    <div class="lr-body"><div class="lr-top"><span class="lr-name truncate">${esc(name)}</span><span class="lr-time">${esc(time||'')}</span></div>
    <div class="lr-preview truncate">${esc(preview)}</div></div>
    ${unread?`<span class="unread-pill">${unread}</span>`:''}
  </div>`);
}
function renderChatThread(main, id){
  const isDM = id.startsWith('dm_');
  const meta = isDM ? {name:user(DMS.find(d=>d.id===id).user).name, sub:user(DMS.find(d=>d.id===id).user).title, dm:DMS.find(d=>d.id===id)} : (()=>{ const c=CHANNELS.find(x=>x.id===id); return {name:'#'+c.name, sub:c.desc, chan:c}; })();
  const msgs = MESSAGES[id]||[];
  main.innerHTML = `
    <div class="chat-head">
      ${isDM?avatar(DMS.find(d=>d.id===id).user,38):`<span class="avatar" style="width:38px;height:38px;background:var(--paper-2);color:var(--ink-2)">#</span>`}
      <div style="flex:1;min-width:0"><div style="font-weight:600">${esc(meta.name)}</div><div class="tiny muted truncate">${esc(meta.sub)}</div></div>
      <button class="icon-btn" title="Call" id="ch-call">${icon('phone')}</button>
      <button class="icon-btn" title="Video" id="ch-video">${icon('video')}</button>
      <button class="icon-btn" title="Pinned">${icon('pin')}</button>
      <button class="icon-btn" title="Members">${icon('users')}</button>
      <button class="icon-btn" id="ch-info" title="Details">${icon('info')}</button>
    </div>
    <div class="chat-stream" id="chat-stream"></div>
    <div class="typing" id="chat-typing"></div>
    <div class="composer">
      <div class="composer-box">
        <textarea class="composer-input" id="chat-input" rows="1" placeholder="Message ${esc(meta.name)}…"></textarea>
        <div class="composer-tools">
          <button class="icon-btn" title="Attach">${icon('paperclip')}</button>
          <button class="icon-btn" title="Emoji" id="ch-emoji">${icon('smile')}</button>
          <button class="icon-btn" title="Mention">${icon('at')}</button>
          <button class="icon-btn" title="Poll">${icon('analytics')}</button>
          <button class="icon-btn" title="Voice note">${icon('mic')}</button>
          <div style="flex:1"></div>
          <span class="tiny muted" style="margin-right:6px">${(meta.chan&&meta.chan.type==='announcement')?'Announcement · leadership only':''}</span>
          <button class="btn accent sm" id="chat-send">${icon('send')}Send</button>
        </div>
      </div>
    </div>`;
  drawMessages($('#chat-stream',main), msgs, id);
  const input=$('#chat-input',main);
  input.addEventListener('input',()=>{ input.style.height='auto'; input.style.height=Math.min(160,input.scrollHeight)+'px'; });
  const send=()=>{
    const text=input.value.trim(); if(!text)return;
    msgs.push({id:'m'+Date.now(), author:CURRENT_USER_ID, t:'now', text, reactions:{}});
    input.value=''; input.style.height='auto';
    drawMessages($('#chat-stream',main), msgs, id);
    // simulate a reply in channels
    if(!isDM && Math.random()>0.4){ simulateTyping(main, msgs, id); }
  };
  $('#chat-send',main).addEventListener('click',send);
  input.addEventListener('keydown',e=>{ if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();send();} });
  $('#ch-video',main).addEventListener('click',()=>{ location.hash='#/meetings/new'; });
  $('#ch-call',main).addEventListener('click',()=>toast('Calling…',meta.name,'info'));
  $('#ch-info',main).addEventListener('click',()=>openChatInfo(id,meta));
  $('#ch-emoji',main).addEventListener('click',()=>{ input.value+=' 🎉'; input.focus(); });
};
function drawMessages(stream, msgs, id){
  let lastAuthor=null, lastDay=null; let html='';
  msgs.forEach((m,i)=>{
    const grouped = m.author===lastAuthor;
    const reactions = m.reactions||{};
    html += `<div class="msg ${grouped?'grouped':''}" data-mid="${m.id}">
      <div class="msg-avatar">${grouped?'':avatar(m.author,36)}</div>
      <div class="msg-body">
        ${grouped?'':`<div class="msg-meta"><span class="msg-author">${esc(user(m.author).name)}</span><span class="msg-time">${esc(m.t)}</span></div>`}
        <div class="msg-text">${renderMsgText(m.text)}</div>
        ${Object.keys(reactions).length?`<div class="msg-reactions">${Object.entries(reactions).map(([e,us])=>`<span class="reaction ${us.includes(CURRENT_USER_ID)?'mine':''}" data-react="${e}">${e} ${us.length}</span>`).join('')}</div>`:''}
      </div>
      <div class="msg-actions">
        <button class="icon-btn" data-act="react" title="React">${icon('smile')}</button>
        <button class="icon-btn" data-act="reply" title="Reply in thread">${icon('reply')}</button>
        <button class="icon-btn" data-act="pin" title="Pin">${icon('pin')}</button>
        <button class="icon-btn" data-act="more" title="More">${icon('more')}</button>
      </div>
    </div>`;
    lastAuthor=m.author;
  });
  stream.innerHTML = html;
  stream.scrollTop = stream.scrollHeight;
  $$('.reaction',stream).forEach(r=>r.addEventListener('click',()=>{ const mid=r.closest('.msg').dataset.mid; const m=msgs.find(x=>x.id===mid); const e=r.dataset.react; m.reactions[e]=m.reactions[e]||[]; const idx=m.reactions[e].indexOf(CURRENT_USER_ID); if(idx>=0)m.reactions[e].splice(idx,1); else m.reactions[e].push(CURRENT_USER_ID); if(!m.reactions[e].length)delete m.reactions[e]; drawMessages(stream,msgs,id); }));
  $$('.msg-actions [data-act]',stream).forEach(b=>b.addEventListener('click',()=>{
    const mid=b.closest('.msg').dataset.mid; const m=msgs.find(x=>x.id===mid);
    const act=b.dataset.act;
    if(act==='react'){ m.reactions=m.reactions||{}; m.reactions['👍']=m.reactions['👍']||[]; if(!m.reactions['👍'].includes(CURRENT_USER_ID))m.reactions['👍'].push(CURRENT_USER_ID); drawMessages(stream,msgs,id); }
    else if(act==='reply'){ openThread(m); }
    else if(act==='pin'){ toast('Pinned','Message pinned to conversation','ok'); }
    else if(act==='more'){ popover(b,[{label:'Forward',icon:'reply',onClick:()=>toast('Forwarded','','info')},{label:'Copy text',icon:'file',onClick:()=>toast('Copied','','info')},{label:'Edit',icon:'edit',onClick:()=>toast('Edit','Inline edit with history','info')},{label:'Recall / unsend',icon:'refresh',onClick:()=>toast('Recalled','Message unsent','warn')},{sep:true},{label:'Delete',icon:'trash',danger:true,onClick:()=>{const i=msgs.indexOf(m);msgs.splice(i,1);drawMessages(stream,msgs,id);}}]); }
  }));
}
function renderMsgText(t){
  return esc(t).replace(/@(u_\w+)/g,(m,id)=>`<b style="color:var(--accent-ink)">@${esc(user(id).name.split(' ')[0])}</b>`)
    .replace(/#(\w[\w-]*)/g,'<b style="color:var(--info)">#$1</b>')
    .replace(/(https?:\/\/\S+)/g,'<a style="color:var(--accent-ink);text-decoration:underline" href="$1" target="_blank" rel="noopener">$1</a>');
}
function simulateTyping(main, msgs, id){
  const t=$('#chat-typing',main); const responders=['u_liam','u_maya','u_dmitri','u_sofia']; const r=responders[Math.floor(Math.random()*responders.length)];
  t.innerHTML=`${esc(user(r).name.split(' ')[0])} is typing <span class="dots"><span></span><span></span><span></span></span>`;
  setTimeout(()=>{ t.innerHTML=''; const replies=['Got it — on it.','👍','Thanks for the update!','Nice, that unblocks me.','Let\'s discuss in the sync.']; msgs.push({id:'m'+Date.now(),author:r,t:'now',text:replies[Math.floor(Math.random()*replies.length)],reactions:{}}); if($('#chat-stream',main))drawMessages($('#chat-stream',main),msgs,id); },1600);
}
function openThread(m){
  modal({title:'Thread', size:'lg', body:`
    <div class="msg" style="padding:0;margin-bottom:16px"><div class="msg-avatar">${avatar(m.author,36)}</div><div class="msg-body"><div class="msg-meta"><span class="msg-author">${esc(user(m.author).name)}</span><span class="msg-time">${esc(m.t)}</span></div><div class="msg-text">${renderMsgText(m.text)}</div></div></div>
    <div class="hr"></div>
    <div class="col gap8 mb16" id="thread-replies"><div class="tiny muted">No replies yet — start the thread.</div></div>
    <div class="composer-box"><textarea class="composer-input" id="thread-input" placeholder="Reply…" rows="2"></textarea><div class="composer-tools"><div style="flex:1"></div><button class="btn accent sm" id="thread-send">${icon('send')}Reply</button></div></div>`,
    onMount:(ov)=>{ $('#thread-send',ov).addEventListener('click',()=>{ const v=$('#thread-input',ov).value.trim(); if(!v)return; const box=$('#thread-replies',ov); if(box.querySelector('.muted'))box.innerHTML=''; box.appendChild(el(`<div class="row gap8">${avatar(CURRENT_USER_ID,28)}<div><b style="font-size:13px">${esc(me().name)}</b> <span class="msg-time">now</span><div class="msg-text">${renderMsgText(v)}</div></div></div>`)); $('#thread-input',ov).value=''; }); }});
}
function openNewMessage(){
  modal({title:'New message', body:`
    <div class="field"><label>To</label><input class="input" id="nm-to" placeholder="Search people or channels…"></div>
    <div class="col gap6" id="nm-people">${USERS.slice(0,8).map(u=>`<div class="row gap8 pointer nm-p" data-u="${u.id}" style="padding:6px;border-radius:8px">${avatar(u,28)}<div><div style="font-size:13px;font-weight:600">${esc(u.name)}</div><div class="tiny muted">${esc(u.title)}</div></div></div>`).join('')}</div>`,
    footer:`<button class="btn" data-close>Cancel</button>`,
    onMount:(ov)=>$$('.nm-p',ov).forEach(p=>p.addEventListener('click',()=>{ closeModal(); toast('Opening chat',user(p.dataset.u).name,'info'); }))});
}
function openChatInfo(id, meta){
  const isDM=id.startsWith('dm_');
  modal({title:isDM?'Conversation details':'Channel details', body:`
    <div class="col gap12">
      <div class="row between"><span class="muted">Name</span><b>${esc(meta.name)}</b></div>
      <div class="row between"><span class="muted">${isDM?'Role':'Type'}</span><span>${esc(meta.sub)}</span></div>
      ${!isDM?`<div class="row between"><span class="muted">Visibility</span><span class="badge ${meta.chan.type==='private'?'warn':'ok'}">${meta.chan.type}</span></div>`:''}
      <div class="hr"></div>
      <div class="eyebrow">Options</div>
      <label class="row gap8"><input type="checkbox" checked> Notifications on</label>
      <label class="row gap8"><input type="checkbox"> End-to-end encryption (excludes from AI indexing & admin export)</label>
      <label class="row gap8"><input type="checkbox"> Mute this conversation</label>
    </div>`, footer:`<button class="btn primary" data-close>Done</button>`});
}

/* ---------------- TEAMS ---------------- */
Views.teams = function(page, param){
  if(param){ return renderTeamDetail(page, param); }
  page.style.padding='';
  page.innerHTML = `<div class="page-inner fade-in">
    ${pageHead('Teams', 'Your teams and channels across '+esc(Store.org.name), `<button class="btn primary" id="new-team">${icon('plus')}Create team</button>`)}
    <div class="grid g3 stagger">
      ${TEAMS.map(t=>{ const d=DEPARTMENTS.find(x=>x.id===t.dept); return `<div class="card pointer team-card" data-team="${t.id}" style="overflow:hidden">
        <div style="height:6px;background:${d.color}"></div>
        <div class="card-body">
          <div class="row between mb8"><b style="font-size:16px">${esc(t.name)}</b><span class="badge neutral">${esc(d.name)}</span></div>
          <p class="tiny muted mb16">${esc(t.desc)}</p>
          <div class="row between">
            <div class="row" style="margin-left:6px">${t.members.slice(0,5).map((m,i)=>`<span style="margin-left:-8px;border:2px solid var(--surface);border-radius:50%">${avatarPlain(m,30)}</span>`).join('')}${t.members.length>5?`<span class="chip" style="margin-left:2px">+${t.members.length-5}</span>`:''}</div>
            <span class="tiny muted mono">${t.channels.length} channels</span>
          </div>
        </div>
      </div>`; }).join('')}
    </div>
  </div>`;
  $$('.team-card',page).forEach(c=>c.addEventListener('click',()=>location.hash='#/teams/'+c.dataset.team));
  $('#new-team',page).addEventListener('click',()=>toast('Create team','Team creation wizard','info'));
};
function renderTeamDetail(page, teamId){
  const t=TEAMS.find(x=>x.id===teamId); if(!t){page.innerHTML='<div class="page-inner"><div class="empty">Team not found</div></div>';return;}
  const d=DEPARTMENTS.find(x=>x.id===t.dept);
  page.style.padding='';
  page.innerHTML=`<div class="page-inner fade-in">
    <a class="btn ghost sm mb16" href="#/teams">${icon('chevronLeft')}All teams</a>
    <div class="card mb16" style="overflow:hidden"><div style="height:8px;background:${d.color}"></div>
      <div class="card-body"><div class="row between wrap gap12"><div><div class="page-title" style="font-size:26px">${esc(t.name)}</div><div class="page-sub">${esc(t.desc)} · ${esc(d.name)}</div></div>
      <div class="row gap8"><button class="btn" id="td-meet">${icon('video')}Meet</button><button class="btn primary" id="td-post">${icon('plus')}New channel</button></div></div></div>
    </div>
    <div class="grid" style="grid-template-columns:1fr 300px">
      <div class="card"><div class="card-head"><h3>Channels</h3></div><div class="card-body col gap8">
        ${t.channels.map(cid=>{ const c=CHANNELS.find(x=>x.id===cid); return `<a class="row gap12 pointer" style="padding:10px;border-radius:9px;border:1px solid var(--line)" href="#/chat/${cid}">
          <span class="avatar" style="width:34px;height:34px;background:var(--paper-2);color:var(--ink-2)">${c.type==='private'?icon('lock'):'#'}</span>
          <div style="flex:1"><div style="font-weight:600">#${esc(c.name)}</div><div class="tiny muted">${esc(c.desc)}</div></div>
          ${c.unread?`<span class="unread-pill">${c.unread}</span>`:''}${icon('chevronRight')}</a>`; }).join('')}
      </div></div>
      <div class="card"><div class="card-head"><h3>Members</h3><span class="badge neutral">${t.members.length}</span></div><div class="card-body col gap8">
        ${t.members.map(m=>{const u=user(m);return `<div class="row gap8">${avatar(u,32)}<div style="flex:1"><div style="font-weight:600;font-size:13px">${esc(u.name)}</div><div class="tiny muted">${esc(u.title)}</div></div><span class="chip"><span class="dotc ${u.presence}"></span>${u.presence}</span></div>`;}).join('')}
      </div></div>
    </div>
  </div>`;
  $('#td-meet',page).addEventListener('click',()=>location.hash='#/meetings/new');
  $('#td-post',page).addEventListener('click',()=>toast('New channel','Channel creation for '+t.name,'info'));
}

/* ---------------- CALENDAR ---------------- */
let CAL_MONTH = 7; // August (0-indexed) 2026
Views.calendar = function(page){
  page.style.padding='';
  const year=2026, month=CAL_MONTH;
  const first=new Date(year,month,1); const startDow=first.getDay(); const daysIn=new Date(year,month+1,0).getDate();
  const cells=[];
  for(let i=0;i<startDow;i++) cells.push({other:true,day:new Date(year,month,0).getDate()-startDow+i+1});
  for(let d=1;d<=daysIn;d++) cells.push({day:d});
  while(cells.length%7) cells.push({other:true,day:cells.length%7});
  const dow=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  page.innerHTML=`<div class="page-inner fade-in">
    ${pageHead('Calendar', 'Personal · Team · Organization', `<div class="row gap6"><button class="btn sm" id="cal-prev">${icon('chevronLeft')}</button><b style="min-width:130px;text-align:center">${first.toLocaleDateString('en-US',{month:'long',year:'numeric'})}</b><button class="btn sm" id="cal-next">${icon('chevronRight')}</button></div><button class="btn" id="cal-find">${icon('copilot')}Find a time</button><button class="btn primary" id="cal-new">${icon('plus')}New event</button>`)}
    <div class="row gap8 mb16 wrap">
      <span class="chip"><span class="dotc" style="background:var(--accent)"></span>Meetings</span>
      <span class="chip"><span class="dotc" style="background:var(--info)"></span>Reviews</span>
      <span class="chip"><span class="dotc" style="background:var(--ok)"></span>1:1 / OKR</span>
      <div style="flex:1"></div>
      <div class="tabs" style="border:0;margin:0"><button class="tab active">Month</button><button class="tab">Week</button><button class="tab">Day</button></div>
    </div>
    <div class="cal-grid">
      ${dow.map(d=>`<div class="cal-dow">${d}</div>`).join('')}
      ${cells.map(c=>{ const evs=(!c.other)?EVENTS.filter(e=>e.day===c.day):[]; const today=(!c.other&&c.day===11);
        return `<div class="cal-cell ${c.other?'other':''} ${today?'today':''}" data-day="${c.other?'':c.day}">
          <div class="dnum">${c.day}</div>
          ${evs.slice(0,3).map(e=>`<div class="cal-ev ${e.type==='meeting'?'':e.type}" data-ev="${e.id}">${esc(e.start)} ${esc(e.title)}</div>`).join('')}
          ${evs.length>3?`<div class="tiny muted mono" style="margin-top:3px">+${evs.length-3} more</div>`:''}
        </div>`; }).join('')}
    </div>
  </div>`;
  $('#cal-prev',page).addEventListener('click',()=>{CAL_MONTH=(CAL_MONTH+11)%12;renderRoute();});
  $('#cal-next',page).addEventListener('click',()=>{CAL_MONTH=(CAL_MONTH+1)%12;renderRoute();});
  $('#cal-new',page).addEventListener('click',()=>openNewEvent());
  $('#cal-find',page).addEventListener('click',()=>{Store.set({copilotOpen:true});$('#copilot-panel').classList.add('open');const p=$('#copilot-panel');$('#cop-input',p).value='Find a meeting time for me, Devraj and Priya';copilotSend(p);});
  $$('.cal-ev',page).forEach(e=>e.addEventListener('click',ev=>{ev.stopPropagation();openEventDetail(e.dataset.ev);}));
  $$('.cal-cell[data-day]',page).forEach(c=>{ if(c.dataset.day) c.addEventListener('click',()=>openNewEvent(+c.dataset.day)); });
};
function openNewEvent(day=11){
  modal({title:'New event', body:`
    <div class="field"><label>Title</label><input class="input" id="ev-title" placeholder="Event title"></div>
    <div class="grid g2"><div class="field"><label>Date</label><input class="input" type="date" id="ev-date" value="2026-08-${String(day).padStart(2,'0')}"></div><div class="field"><label>Time</label><input class="input" type="time" id="ev-time" value="10:00"></div></div>
    <div class="field"><label>Attendees</label><div class="row wrap gap6">${USERS.slice(0,6).map(u=>`<span class="chip">${esc(u.name.split(' ')[0])}</span>`).join('')}<span class="chip pointer">+ add</span></div></div>
    <label class="row gap8 mt8"><input type="checkbox" checked> Add video meeting link</label>`,
    footer:`<button class="btn" data-close>Cancel</button><button class="btn primary" id="ev-save">Create event</button>`,
    onMount:(ov)=>$('#ev-save',ov).addEventListener('click',()=>{ const title=$('#ev-title',ov).value.trim()||'Untitled event'; const time=$('#ev-time',ov).value; EVENTS.push({id:'e'+Date.now(),title,day,start:time,end:time,type:'meeting',attendees:['u_amelia']}); closeModal(); toast('Event created',title,'ok'); renderRoute(); })});
}
function openEventDetail(id){
  const e=EVENTS.find(x=>x.id===id); if(!e)return;
  const att=e.attendees==='all'?'Everyone in the org':e.attendees.map(a=>user(a).name).join(', ');
  modal({title:e.title, body:`
    <div class="col gap12">
      <div class="row gap8">${icon('clock')}<span>Aug ${e.day}, 2026 · ${e.start}–${e.end}</span></div>
      <div class="row gap8" style="align-items:flex-start">${icon('users')}<span>${esc(att)}</span></div>
      <div class="row gap8">${icon('video')}<span>NexusOne meeting link included</span></div>
      <div class="hr"></div>
      <div class="row gap8">${e.attendees!=='all'?e.attendees.map(a=>avatar(a,30)).join(''):''}</div>
    </div>`,
    footer:`<button class="btn" data-close>Close</button><button class="btn primary" id="ev-join">${icon('video')}Join meeting</button>`,
    onMount:(ov)=>$('#ev-join',ov).addEventListener('click',()=>{ closeModal(); location.hash='#/meetings/'+id; })});
}

/* ---------------- MEETINGS ---------------- */
Views.meetings = function(page, param){
  if(param){ return renderMeetingRoom(page, param); }
  page.style.padding='';
  const upcoming=EVENTS.filter(e=>e.type==='meeting').slice(0,5);
  page.innerHTML=`<div class="page-inner fade-in">
    ${pageHead('Meetings', 'HD video · transcription · AI summaries', `<button class="btn" id="mt-schedule">${icon('calendar')}Schedule</button><button class="btn primary" id="mt-start">${icon('video')}Start meeting</button>`)}
    <div class="grid" style="grid-template-columns:1fr 340px">
      <div class="col gap16">
        <div class="card" style="overflow:hidden;background:linear-gradient(135deg,#141418,#1e1e28)">
          <div class="card-body" style="color:#eee">
            <div class="eyebrow" style="color:rgba(255,255,255,.5)">Instant meeting</div>
            <h2 style="color:#fff;font-size:24px;margin:8px 0">Start a video meeting now</h2>
            <p style="color:rgba(255,255,255,.7);font-size:13px;max-width:420px">Background blur, noise cancellation, live captions, and an AI Copilot that captures action items automatically.</p>
            <div class="row gap8 mt16"><button class="btn accent" id="mt-start2">${icon('video')}New meeting</button><button class="btn" style="background:rgba(255,255,255,.1);border-color:rgba(255,255,255,.2);color:#fff" id="mt-join">Join with code</button></div>
          </div>
        </div>
        <div class="card"><div class="card-head"><h3>Upcoming meetings</h3></div><div class="card-body col gap8">
          ${upcoming.map(e=>`<div class="row gap12" style="padding:10px;border:1px solid var(--line);border-radius:9px">
            <div class="col center" style="width:44px"><span class="tiny mono muted">AUG</span><span style="font-family:var(--font-display);font-size:20px;line-height:1">${e.day}</span></div>
            <div style="flex:1"><div style="font-weight:600">${esc(e.title)}</div><div class="tiny muted">${e.start}–${e.end} · ${e.attendees==='all'?'Everyone':e.attendees.length+' attendees'}</div></div>
            <button class="btn sm join" data-ev="${e.id}">${icon('video')}Join</button>
          </div>`).join('')}
        </div></div>
      </div>
      <div class="col gap16">
        <div class="card"><div class="card-head"><h3>Recent recordings</h3></div><div class="card-body col gap12">
          ${[['Sprint 24 Planning','48 min','AI summary ready'],['Design Critique','62 min','Transcript ready'],['Aurora GA Sync','30 min','Action items: 4']].map(([n,d,s])=>`<div class="row gap8"><span class="avatar" style="width:36px;height:36px;background:var(--paper-2);color:var(--ink-2)">${icon('play')}</span><div style="flex:1"><div style="font-weight:600;font-size:13px">${esc(n)}</div><div class="tiny muted">${esc(d)} · ${esc(s)}</div></div></div>`).join('')}
        </div></div>
        <div class="card pad"><div class="eyebrow mb12">Meeting features</div><div class="grid g2" style="gap:8px">
          ${[['screen','Screen share'],['hand','Raise hand'],['users','Breakout'],['analytics','Polls & Q&A'],['edit','Whiteboard'],['copilot','AI notes']].map(([i,l])=>`<div class="row gap6 tiny" style="padding:8px;border:1px solid var(--line);border-radius:8px">${icon(i)}${l}</div>`).join('')}
        </div></div>
      </div>
    </div>
  </div>`;
  const start=()=>location.hash='#/meetings/new';
  $('#mt-start',page).addEventListener('click',start); $('#mt-start2',page).addEventListener('click',start);
  $('#mt-schedule',page).addEventListener('click',()=>openNewEvent());
  $('#mt-join',page).addEventListener('click',()=>toast('Join meeting','Enter a 9-digit meeting code','info'));
  $$('.join',page).forEach(b=>b.addEventListener('click',()=>location.hash='#/meetings/'+b.dataset.ev));
};
let MT_STATE={mic:true,cam:true,share:false,hand:false,captions:true};
function renderMeetingRoom(page, id){
  const ev=EVENTS.find(x=>x.id===id);
  const title = ev?ev.title:'Instant meeting';
  const parts = ev && ev.attendees!=='all' ? ev.attendees : ['u_amelia','u_dev','u_priya','u_dmitri','u_sofia','u_liam'];
  page.style.padding='';
  page.innerHTML=`<div class="page-inner fade-in">
    <div class="row between mb16"><div><div class="row gap8"><a class="btn ghost sm" href="#/meetings">${icon('chevronLeft')}Leave lobby</a></div><div class="page-title" style="font-size:22px;margin-top:8px">${esc(title)}</div><div class="page-sub">${icon('lock')} Encrypted · ${parts.length} participants · Recording ${MT_STATE.rec?'on':'off'}</div></div>
      <div class="row gap8"><span class="chip"><span class="dotc online"></span>Live</span><span class="chip mono">00:12:41</span></div></div>
    <div class="grid" style="grid-template-columns:1fr 300px;gap:16px;align-items:start">
      <div class="meeting-stage">
        <div class="tiles" id="mt-tiles">
          ${parts.map((p,i)=>`<div class="vtile ${i===0?'speaking':''}"><span class="vinit" style="background:${user(p).tone}">${esc(user(p).initials)}</span><span class="vname">${i===0?icon('volume'):''}${esc(user(p).name)}${p===CURRENT_USER_ID?' (You)':''}</span></div>`).join('')}
        </div>
        ${MT_STATE.captions?`<div style="background:#0b0b0e;color:#ddd;padding:10px 16px;font-size:13px;text-align:center;border-top:1px solid #26262e"><b style="color:#fff">Priya:</b> …so the retriever now filters chunks by ACL before ranking — no permission leakage. <span class="tiny" style="color:#777">(live captions)</span></div>`:''}
        <div class="meeting-bar">
          <button class="mbtn ${MT_STATE.mic?'':'off'}" id="mb-mic">${icon(MT_STATE.mic?'mic':'micOff')}</button>
          <button class="mbtn ${MT_STATE.cam?'':'off'}" id="mb-cam">${icon(MT_STATE.cam?'video':'videoOff')}</button>
          <button class="mbtn ${MT_STATE.share?'off':''}" id="mb-share" title="Share screen">${icon('screen')}</button>
          <button class="mbtn ${MT_STATE.hand?'off':''}" id="mb-hand" title="Raise hand">${icon('hand')}</button>
          <button class="mbtn" id="mb-react" title="React">${icon('smile')}</button>
          <button class="mbtn" id="mb-people" title="Participants">${icon('users')}</button>
          <button class="mbtn end" id="mb-end" title="Leave">${icon('phone')}</button>
        </div>
      </div>
      <div class="card" style="height:calc(100vh - 200px);display:flex;flex-direction:column">
        <div class="tabs" style="margin:0;padding:0 12px" id="mt-tabs"><button class="tab active" data-t="ai">AI Notes</button><button class="tab" data-t="chat">Chat</button><button class="tab" data-t="people">People</button></div>
        <div style="flex:1;overflow-y:auto;padding:14px" id="mt-panel"></div>
      </div>
    </div>
  </div>`;
  const bind=(id,fn)=>$(id,page).addEventListener('click',fn);
  bind('#mb-mic',()=>{MT_STATE.mic=!MT_STATE.mic;renderRoute();});
  bind('#mb-cam',()=>{MT_STATE.cam=!MT_STATE.cam;renderRoute();});
  bind('#mb-share',()=>{MT_STATE.share=!MT_STATE.share;toast('Screen share',MT_STATE.share?'You are sharing your screen':'Stopped sharing','info');renderRoute();});
  bind('#mb-hand',()=>{MT_STATE.hand=!MT_STATE.hand;toast('Raise hand',MT_STATE.hand?'Hand raised':'Hand lowered','info');renderRoute();});
  bind('#mb-react',()=>toast('Reaction','👍 sent to everyone','info'));
  bind('#mb-end',()=>{ location.hash='#/meetings'; toast('Meeting ended','AI summary & action items generated','ok'); });
  bind('#mb-people',()=>{ $$('#mt-tabs .tab',page).forEach(x=>x.classList.remove('active')); $('#mt-tabs .tab[data-t="people"]',page).classList.add('active'); drawMtPanel('people'); });
  function drawMtPanel(t){
    const el2=$('#mt-panel',page);
    if(t==='ai'){ el2.innerHTML=`<div class="eyebrow mb12">Live AI summary</div>
      <div class="card pad mb12" style="background:var(--surface-2)"><b class="tiny">Key points</b><ul style="margin:8px 0 0;padding-left:18px;font-size:13px;line-height:1.6"><li>Retriever now enforces ACL per chunk</li><li>Warm meeting join under 3s validated</li><li>E2E channels excluded from indexing</li></ul></div>
      <div class="card pad mb12"><b class="tiny">Action items</b><div class="col gap8 mt8">
        <label class="row gap8" style="font-size:13px"><input type="checkbox">Rahul: finalize AUR-128 tests</label>
        <label class="row gap8" style="font-size:13px"><input type="checkbox">Lucia: ship action-item extraction</label>
        <label class="row gap8" style="font-size:13px"><input type="checkbox" checked>Ken: create secret-rotation workflow</label>
      </div><button class="btn accent sm block mt12" id="mt-tasks">Convert to tasks</button></div>
      <div class="card pad"><b class="tiny">Decisions</b><p style="font-size:13px;margin-top:6px">Ship Copilot GA once AUR-128 & AUR-134 land. Target: Sprint 25.</p></div>`;
      $('#mt-tasks',page)?.addEventListener('click',()=>toast('Tasks created','3 action items → project tasks','ok'));
    } else if(t==='chat'){ el2.innerHTML=`<div class="col gap12">
      ${[['u_priya','Sharing my screen now'],['u_dmitri','Numbers look great 🚀'],['u_liam','Can we get the caption transcript after?']].map(([u,m])=>`<div class="row gap8">${avatar(u,28)}<div><b style="font-size:12.5px">${esc(user(u).name)}</b><div style="font-size:13px">${esc(m)}</div></div></div>`).join('')}
    </div><div class="composer-box mt16"><textarea class="composer-input" placeholder="Message meeting" rows="2"></textarea></div>`; }
    else { el2.innerHTML=`<div class="eyebrow mb12">Participants · ${parts.length}</div><div class="col gap8">${parts.map((p,i)=>`<div class="row gap8">${avatar(p,32)}<div style="flex:1"><div style="font-weight:600;font-size:13px">${esc(user(p).name)}${p===CURRENT_USER_ID?' (You)':''}</div><div class="tiny muted">${i===0?'Host':'Participant'}</div></div>${i===0?icon('volume'):''}${p!==CURRENT_USER_ID&&i%2?icon('micOff'):''}</div>`).join('')}</div>`; }
  }
  drawMtPanel('ai');
  $$('#mt-tabs .tab',page).forEach(t=>t.addEventListener('click',()=>{ $$('#mt-tabs .tab',page).forEach(x=>x.classList.remove('active')); t.classList.add('active'); drawMtPanel(t.dataset.t); }));
}
