/* ============================================================
   NexusOne — Seed data (fictional). One connected enterprise graph.
   Everything references shared user/team/project IDs so modules interlink.
   ============================================================ */

const AVATAR_TONES = ['#E4442B','#2E7D5B','#3A5A8C','#B9772A','#7A4FB0','#0E7C86','#C23A7A','#4A6B2A'];

function initials(name){ return name.split(' ').map(w=>w[0]).slice(0,2).join('').toUpperCase(); }

const NOW = new Date('2026-08-11T09:24:00');

/* ---- Organizations (multi-tenant) ---- */
const ORGS = [
  {
    id:'org_nexus', name:'NexusOne Technologies', short:'NX', plan:'Enterprise Suite',
    domain:'nexusone.io', seats:512, used:418, region:'us-east-1',
    entitlements:{ chat:true, teams:true, calendar:true, files:true, projects:true, hr:true, tickets:true, analytics:true, apps:true, copilot:true, meetings:true, workflows:true, admin:true }
  },
  {
    id:'org_northwind', name:'Northwind Retail Group', short:'NW', plan:'Chat + Meetings',
    domain:'northwind.example', seats:120, used:88, region:'eu-west-1',
    entitlements:{ chat:true, teams:true, calendar:true, files:true, projects:false, hr:false, tickets:false, analytics:false, apps:true, copilot:true, meetings:true, workflows:false, admin:true }
  },
  {
    id:'org_atlas', name:'Atlas Health Systems', short:'AH', plan:'Chat + Projects + HR',
    domain:'atlashealth.example', seats:260, used:203, region:'us-west-2',
    entitlements:{ chat:true, teams:true, calendar:true, files:true, projects:true, hr:true, tickets:true, analytics:true, apps:false, copilot:false, meetings:true, workflows:true, admin:true }
  }
];

/* ---- Departments & Teams ---- */
const DEPARTMENTS = [
  {id:'dep_eng', name:'Engineering', head:'u_amelia', headcount:96, color:'#3A5A8C'},
  {id:'dep_product', name:'Product', head:'u_dev', headcount:34, color:'#7A4FB0'},
  {id:'dep_hr', name:'People & HR', head:'u_grace', headcount:18, color:'#2E7D5B'},
  {id:'dep_finance', name:'Finance', head:'u_omar', headcount:22, color:'#B9772A'},
  {id:'dep_sales', name:'Sales', head:'u_bianca', headcount:41, color:'#C23A7A'},
  {id:'dep_support', name:'Customer Support', head:'u_ravi', headcount:29, color:'#0E7C86'},
  {id:'dep_it', name:'IT & Security', head:'u_ken', headcount:16, color:'#E4442B'},
];

const TEAMS = [
  {id:'t_frontend', name:'Frontend Guild', dept:'dep_eng', desc:'Design systems & web app surfaces', members:['u_amelia','u_liam','u_sofia','u_noah','u_zara'], channels:['c_fe_general','c_fe_reviews']},
  {id:'t_backend', name:'Platform / Backend', dept:'dep_eng', desc:'APIs, data, realtime infra', members:['u_amelia','u_dmitri','u_maya','u_theo','u_ravi'], channels:['c_be_general','c_incidents']},
  {id:'t_aiml', name:'AI / ML', dept:'dep_eng', desc:'Copilot, RAG, transcription', members:['u_priya','u_kenji','u_lucia','u_amelia'], channels:['c_ai_general','c_ai_research']},
  {id:'t_devops', name:'DevOps / SRE', dept:'dep_eng', desc:'Kubernetes, CI/CD, reliability', members:['u_ken','u_theo','u_dmitri'], channels:['c_devops','c_incidents']},
  {id:'t_security', name:'Security', dept:'dep_it', desc:'AppSec, compliance, IAM', members:['u_ken','u_nadia','u_theo'], channels:['c_security']},
  {id:'t_design', name:'Product Design', dept:'dep_product', desc:'Research, UX, brand', members:['u_dev','u_sofia','u_hana','u_bianca'], channels:['c_design']},
];

/* ---- Users (30+) ---- */
function U(id,name,role,dept,title,presence,mgr,extra={}){
  return {id,name,role,dept,title,presence,mgr,
    email:`${name.split(' ')[0].toLowerCase()}@nexusone.io`,
    tone:AVATAR_TONES[Math.abs(id.split('').reduce((a,c)=>a+c.charCodeAt(0),0))%AVATAR_TONES.length],
    initials:initials(name), ...extra};
}
const USERS = [
  U('u_amelia','Amelia Okonkwo','org_admin','dep_eng','VP Engineering','online',null,{location:'New York',skills:['Architecture','Leadership','Go']}),
  U('u_dev','Devraj Menon','manager','dep_product','Head of Product','online','u_amelia',{location:'Bengaluru',skills:['Strategy','Roadmapping']}),
  U('u_grace','Grace Whitfield','hr_admin','dep_hr','Chief People Officer','meeting',null,{location:'London',skills:['People Ops','Compensation']}),
  U('u_omar','Omar Haddad','manager','dep_finance','Finance Director','away','u_amelia',{location:'Dubai',skills:['FP&A','Controls']}),
  U('u_bianca','Bianca Rossi','manager','dep_sales','VP Sales','online',null,{location:'Milan',skills:['Enterprise Sales']}),
  U('u_ravi','Ravi Anand','manager','dep_support','Support Lead','online','u_amelia',{location:'Pune',skills:['ITSM','Escalation']}),
  U('u_ken','Ken Tanaka','it_admin','dep_it','Head of IT & Security','dnd',null,{location:'Tokyo',skills:['IAM','Zero Trust','K8s']}),
  U('u_liam','Liam O\'Brien','employee','dep_eng','Senior Frontend Engineer','online','u_amelia',{location:'Dublin',skills:['React','TypeScript','a11y']}),
  U('u_sofia','Sofia Alvarez','employee','dep_product','Staff Product Designer','online','u_dev',{location:'Barcelona',skills:['Figma','Design Systems']}),
  U('u_noah','Noah Schmidt','employee','dep_eng','Frontend Engineer','away','u_amelia',{location:'Berlin',skills:['Next.js','CSS']}),
  U('u_zara','Zara Ahmed','employee','dep_eng','Frontend Engineer','online','u_amelia',{location:'Karachi',skills:['React Native','Testing']}),
  U('u_dmitri','Dmitri Volkov','employee','dep_eng','Staff Backend Engineer','meeting','u_amelia',{location:'Warsaw',skills:['NestJS','Postgres','Kafka']}),
  U('u_maya','Maya Fernandes','employee','dep_eng','Backend Engineer','online','u_amelia',{location:'Lisbon',skills:['GraphQL','Redis']}),
  U('u_theo','Theo Laurent','employee','dep_eng','Site Reliability Engineer','online','u_ken',{location:'Paris',skills:['Terraform','Prometheus']}),
  U('u_priya','Priya Nair','manager','dep_eng','AI/ML Lead','online','u_amelia',{location:'Bengaluru',skills:['RAG','LLMs','Python']}),
  U('u_kenji','Kenji Sato','employee','dep_eng','ML Engineer','offline','u_priya',{location:'Osaka',skills:['Embeddings','PyTorch']}),
  U('u_lucia','Lucia Moreau','employee','dep_eng','ML Engineer','online','u_priya',{location:'Lyon',skills:['NLP','Transcription']}),
  U('u_hana','Hana Kim','employee','dep_product','Product Designer','online','u_dev',{location:'Seoul',skills:['Prototyping','Research']}),
  U('u_nadia','Nadia Petrova','employee','dep_it','Security Engineer','online','u_ken',{location:'Sofia',skills:['AppSec','SIEM']}),
  U('u_rahul','Rahul Kapoor','employee','dep_eng','Backend Engineer','online','u_amelia',{location:'Delhi',skills:['Node','Microservices']}),
  U('u_elena','Elena Vasquez','employee','dep_sales','Account Executive','online','u_bianca',{location:'Madrid',skills:['Closing','Demos']}),
  U('u_marcus','Marcus Cole','employee','dep_sales','Account Executive','away','u_bianca',{location:'Chicago',skills:['Outbound']}),
  U('u_yuki','Yuki Tanaka','employee','dep_support','Support Engineer','online','u_ravi',{location:'Tokyo',skills:['Tier 2','Networking']}),
  U('u_carlos','Carlos Mendez','employee','dep_support','Support Agent','online','u_ravi',{location:'Mexico City',skills:['Tier 1']}),
  U('u_fatima','Fatima Zahra','employee','dep_support','Support Agent','meeting','u_ravi',{location:'Casablanca',skills:['Tier 1','Billing']}),
  U('u_johan','Johan Berg','employee','dep_finance','Financial Analyst','online','u_omar',{location:'Stockholm',skills:['Modeling']}),
  U('u_aisha','Aisha Bello','employee','dep_hr','HR Business Partner','online','u_grace',{location:'Lagos',skills:['Onboarding','ER']}),
  U('u_tom','Tom Nguyen','employee','dep_hr','Recruiter','away','u_grace',{location:'Sydney',skills:['Sourcing']}),
  U('u_isabel','Isabel Santos','employee','dep_product','Product Manager','online','u_dev',{location:'São Paulo',skills:['Discovery','Analytics']}),
  U('u_greg','Greg Ferguson','employee','dep_eng','QA Engineer','online','u_amelia',{location:'Toronto',skills:['Playwright','Automation']}),
  U('u_wei','Wei Chen','employee','dep_eng','Backend Engineer','offline','u_amelia',{location:'Singapore',skills:['Go','gRPC']}),
  U('u_olivia','Olivia Brooks','guest','dep_product','External Consultant','online',null,{location:'Austin',skills:['Growth'],guest:true}),
];
const CURRENT_USER_ID = 'u_amelia';

const byId = (arr) => Object.fromEntries(arr.map(x=>[x.id,x]));
const USER_MAP = byId(USERS);
const user = (id)=>USER_MAP[id]||{name:'Unknown',initials:'?',tone:'#888',presence:'offline'};

/* ---- Channels & messages ---- */
const CHANNELS = [
  {id:'c_general', name:'general', team:null, type:'public', desc:'Company-wide announcements', members:'all', unread:2},
  {id:'c_announce', name:'announcements', team:null, type:'announcement', desc:'Leadership broadcasts', members:'all', unread:1},
  {id:'c_fe_general', name:'frontend', team:'t_frontend', type:'public', desc:'Frontend guild', unread:0},
  {id:'c_fe_reviews', name:'frontend-reviews', team:'t_frontend', type:'private', desc:'PR reviews', unread:4},
  {id:'c_be_general', name:'platform', team:'t_backend', type:'public', desc:'Backend & platform', unread:0},
  {id:'c_incidents', name:'incidents', team:'t_backend', type:'public', desc:'Live incident coordination', unread:6},
  {id:'c_ai_general', name:'ai-copilot', team:'t_aiml', type:'public', desc:'Copilot & RAG work', unread:0},
  {id:'c_ai_research', name:'ai-research', team:'t_aiml', type:'private', desc:'Model experiments', unread:0},
  {id:'c_devops', name:'devops', team:'t_devops', type:'public', desc:'K8s, CI/CD, releases', unread:0},
  {id:'c_security', name:'security', team:'t_security', type:'private', desc:'Restricted — AppSec', unread:3},
  {id:'c_design', name:'design', team:'t_design', type:'public', desc:'Product design', unread:0},
];

const DMS = [
  {id:'dm_dev', user:'u_dev', unread:2},
  {id:'dm_priya', user:'u_priya', unread:0},
  {id:'dm_ken', user:'u_ken', unread:1},
  {id:'dm_grace', user:'u_grace', unread:0},
  {id:'dm_liam', user:'u_liam', unread:0},
];

function mkMsgs(list){ return list.map((m,i)=>({id:'m_'+Math.random().toString(36).slice(2,9), ...m})); }

const MESSAGES = {
  c_general: mkMsgs([
    {author:'u_grace', t:'-1d 08:10', text:'Morning everyone! Reminder that the Q3 All-Hands is this Thursday at 15:00 UTC. Agenda in the calendar invite.', reactions:{'👍':['u_amelia','u_dev','u_liam'],'🎉':['u_sofia']}},
    {author:'u_dev', t:'-1d 08:22', text:'We\'ll be sharing the updated product roadmap and the Copilot GA timeline.'},
    {author:'u_amelia', t:'09:02', text:'Platform team shipped the new realtime presence service overnight — p95 message delivery is down to 140ms in us-east. Nice work @u_dmitri @u_maya', reactions:{'🚀':['u_dev','u_priya','u_theo','u_maya'],'🔥':['u_liam']}},
    {author:'u_maya', t:'09:05', text:'Thanks! Redis pub/sub sharding did most of the heavy lifting. Dashboards on Grafana are green.'},
    {author:'u_bianca', t:'09:14', text:'Sales closed the Meridian Logistics account this morning — 240 seats on Enterprise Suite 🎉', reactions:{'🎉':['u_amelia','u_grace','u_dev','u_omar','u_elena'],'💰':['u_omar']}},
  ]),
  c_incidents: mkMsgs([
    {author:'u_theo', t:'07:41', text:'🔴 INC-2291: elevated 5xx on file-upload service in eu-west-1. Investigating.'},
    {author:'u_dmitri', t:'07:44', text:'Object storage adapter is timing out. Failing over to secondary bucket.'},
    {author:'u_ken', t:'07:52', text:'Failover complete. Error rate dropping. Keeping incident open for RCA.'},
    {author:'u_theo', t:'08:20', text:'🟢 Mitigated. 5xx back to baseline. Root cause: expired credential rotation on the storage adapter. Postmortem doc created.', reactions:{'🙏':['u_amelia','u_dmitri','u_maya']}},
    {author:'u_amelia', t:'08:25', text:'Thanks for the fast response. Let\'s get the credential rotation into the automated workflow so this never recurs.'},
    {author:'u_ken', t:'08:31', text:'Agreed — creating a ticket + workflow for automated secret rotation.'},
  ]),
  c_fe_reviews: mkMsgs([
    {author:'u_liam', t:'08:50', text:'PR #482 up: command palette keyboard nav + focus trap. Would love an a11y pass @u_sofia', reactions:{'👀':['u_sofia','u_noah']}},
    {author:'u_noah', t:'08:55', text:'LGTM on the logic. One nit on the reduced-motion fallback — commented inline.'},
    {author:'u_sofia', t:'09:10', text:'Contrast on the active state passes AA now. Approving once the aria-activedescendant is wired.'},
    {author:'u_zara', t:'09:18', text:'I\'ll pick up the E2E test for the palette after this merges.'},
  ]),
  c_ai_general: mkMsgs([
    {author:'u_priya', t:'08:30', text:'RAG retriever now enforces access-control metadata at query time — every chunk carries tenant_id + acl. Filtered before it ever reaches the model.', reactions:{'🔒':['u_amelia','u_ken','u_nadia'],'👍':['u_lucia']}},
    {author:'u_lucia', t:'08:38', text:'Meeting transcription pipeline hit 94% WER→accuracy on the eval set. Speaker diarization is solid.'},
    {author:'u_kenji', t:'08:45', text:'Embeddings backfill for the last 90 days of documents finishes tonight.'},
    {author:'u_amelia', t:'09:01', text:'Great. Reminder: E2E-encrypted channels must be excluded from indexing entirely. Please confirm the pipeline skips them.'},
    {author:'u_priya', t:'09:03', text:'Confirmed — E2E conversations are never indexed, never summarized server-side, never in admin exports. It\'s enforced at ingestion.', reactions:{'✅':['u_amelia','u_ken']}},
  ]),
  dm_dev: mkMsgs([
    {author:'u_dev', t:'-1d 17:30', text:'Can we sync on the Copilot GA scope tomorrow? Want to lock the demo storyline.'},
    {author:'u_amelia', t:'-1d 17:34', text:'Yes — 10:30 works. I\'ll pull the latest project health numbers.'},
    {author:'u_dev', t:'08:58', text:'Heads up: Project Aurora is trending behind on the sprint burndown. Might need to rebalance.'},
    {author:'u_dev', t:'08:59', text:'Copilot flagged it too. Worth a look before the all-hands.'},
  ]),
  dm_ken: mkMsgs([
    {author:'u_ken', t:'08:33', text:'Filed INC-2291 postmortem ticket and a workflow for automated secret rotation. Assigned review to you.'},
  ]),
};

/* ---- Projects, Epics, Tasks ---- */
const PROJECTS = [
  {id:'p_aurora', key:'AUR', name:'Project Aurora', desc:'Next-gen Copilot GA & RAG hardening', lead:'u_priya', team:'t_aiml', health:'at_risk', progress:58, dueSoon:true,
   sprint:{name:'Sprint 24', ends:'2026-08-15', committed:34, done:19}},
  {id:'p_helios', key:'HEL', name:'Project Helios', desc:'Realtime meetings & SFU scaling', lead:'u_dmitri', team:'t_backend', health:'on_track', progress:72,
   sprint:{name:'Sprint 24', ends:'2026-08-15', committed:28, done:21}},
  {id:'p_atlas', key:'ATL', name:'Design System 2.0', desc:'Unified component library & tokens', lead:'u_sofia', team:'t_frontend', health:'on_track', progress:81,
   sprint:{name:'Sprint 24', ends:'2026-08-15', committed:22, done:18}},
  {id:'p_vault', key:'VLT', name:'Zero Trust Rollout', desc:'Device compliance & conditional access', lead:'u_ken', team:'t_security', health:'ahead', progress:64,
   sprint:{name:'Sprint 24', ends:'2026-08-15', committed:16, done:13}},
];

const TASK_STATUSES = [
  {id:'backlog', name:'Backlog', color:'#9B98A2'},
  {id:'todo', name:'To Do', color:'#3A5A8C'},
  {id:'inprogress', name:'In Progress', color:'#B9772A'},
  {id:'review', name:'In Review', color:'#7A4FB0'},
  {id:'done', name:'Done', color:'#2E7D5B'},
];

let TASKS = [
  {id:'t128', key:'AUR-128', proj:'p_aurora', title:'Access-filtered retriever: enforce ACL on every chunk', status:'inprogress', assignee:'u_rahul', priority:'urgent', points:8, labels:['security','rag'], due:'2026-08-13', desc:'Ensure retrieval joins tenant_id + acl before ranking. Add integration tests for permission leakage.'},
  {id:'t129', key:'AUR-129', proj:'p_aurora', title:'Copilot confirmation flow for data-changing actions', status:'inprogress', assignee:'u_lucia', priority:'high', points:5, labels:['copilot','ux'], due:'2026-08-14', desc:'Any AI action that mutates data requires explicit user confirm.'},
  {id:'t130', key:'AUR-130', proj:'p_aurora', title:'Embeddings backfill — last 90 days', status:'review', assignee:'u_kenji', priority:'medium', points:3, labels:['ml'], due:'2026-08-12'},
  {id:'t131', key:'AUR-131', proj:'p_aurora', title:'Exclude E2E channels from indexing pipeline', status:'done', assignee:'u_priya', priority:'high', points:3, labels:['security','privacy']},
  {id:'t132', key:'AUR-132', proj:'p_aurora', title:'Meeting summary → action items extraction', status:'todo', assignee:'u_lucia', priority:'high', points:8, labels:['copilot','meetings'], due:'2026-08-18'},
  {id:'t133', key:'AUR-133', proj:'p_aurora', title:'Token-usage metering + Grafana panel', status:'backlog', assignee:'u_kenji', priority:'low', points:3, labels:['observability']},
  {id:'t134', key:'AUR-134', proj:'p_aurora', title:'Prompt-injection guardrails on retrieved context', status:'todo', assignee:'u_nadia', priority:'urgent', points:5, labels:['security'], due:'2026-08-16'},
  {id:'t201', key:'HEL-201', proj:'p_helios', title:'SFU autoscaling by active participant count', status:'inprogress', assignee:'u_theo', priority:'high', points:8, labels:['infra','realtime']},
  {id:'t202', key:'HEL-202', proj:'p_helios', title:'Warm meeting join < 3s p95', status:'review', assignee:'u_dmitri', priority:'high', points:5, labels:['performance']},
  {id:'t203', key:'HEL-203', proj:'p_helios', title:'Live captions via streaming transcription', status:'todo', assignee:'u_maya', priority:'medium', points:5, labels:['a11y','realtime']},
  {id:'t204', key:'HEL-204', proj:'p_helios', title:'Waiting room + host admit controls', status:'done', assignee:'u_dmitri', priority:'medium', points:3, labels:['meetings']},
  {id:'t301', key:'ATL-301', proj:'p_atlas', title:'Token pipeline: light/dark parity audit', status:'done', assignee:'u_sofia', priority:'medium', points:5, labels:['design-system']},
  {id:'t302', key:'ATL-302', proj:'p_atlas', title:'Command palette a11y (focus trap, aria)', status:'review', assignee:'u_liam', priority:'high', points:5, labels:['a11y','frontend']},
  {id:'t303', key:'ATL-303', proj:'p_atlas', title:'Data table virtualization', status:'inprogress', assignee:'u_noah', priority:'medium', points:8, labels:['performance']},
  {id:'t304', key:'ATL-304', proj:'p_atlas', title:'RTL layout support', status:'todo', assignee:'u_zara', priority:'low', points:5, labels:['a11y','i18n']},
  {id:'t401', key:'VLT-401', proj:'p_vault', title:'Automated secret rotation workflow', status:'todo', assignee:'u_ken', priority:'urgent', points:5, labels:['security','automation'], due:'2026-08-12', desc:'From INC-2291 RCA. Rotate storage-adapter credentials on schedule + on-demand.'},
  {id:'t402', key:'VLT-402', proj:'p_vault', title:'Device compliance posture checks', status:'inprogress', assignee:'u_nadia', priority:'high', points:8, labels:['security']},
  {id:'t403', key:'VLT-403', proj:'p_vault', title:'Conditional access policy engine', status:'done', assignee:'u_ken', priority:'high', points:8, labels:['security','iam']},
];

/* ---- Tickets (ITSM) ---- */
let TICKETS = [
  {id:'INC-2291', type:'Incident', subject:'Elevated 5xx on file-upload (eu-west-1)', priority:'Critical', status:'Resolved', assignee:'u_theo', requester:'u_dmitri', team:'t_devops', created:'2026-08-11T07:41', sla:'4h', slaLeft:0, breach:false},
  {id:'INC-2288', type:'Incident', subject:'Copilot latency spike during peak', priority:'High', status:'In Progress', assignee:'u_priya', requester:'u_isabel', team:'t_aiml', created:'2026-08-10T14:20', sla:'8h', slaLeft:132, breach:false},
  {id:'SR-5521', type:'Service Request', subject:'Provision GPU node for embeddings backfill', priority:'Medium', status:'Approved', assignee:'u_theo', requester:'u_kenji', team:'t_devops', created:'2026-08-09T11:00', sla:'2d', slaLeft:640, breach:false},
  {id:'SR-5524', type:'Service Request', subject:'New laptop — onboarding for Aisha Bello', priority:'Low', status:'Open', assignee:'u_yuki', requester:'u_aisha', team:'dep_it', created:'2026-08-11T08:05', sla:'3d', slaLeft:1420, breach:false},
  {id:'CR-3310', type:'Change Request', subject:'Deploy realtime presence service to prod', priority:'High', status:'Awaiting Approval', assignee:'u_dmitri', requester:'u_maya', team:'t_backend', created:'2026-08-10T16:40', sla:'1d', slaLeft:210, breach:false},
  {id:'INC-2280', type:'Incident', subject:'SSO login loop for Northwind tenant', priority:'High', status:'In Progress', assignee:'u_nadia', requester:'u_carlos', team:'t_security', created:'2026-08-10T09:15', sla:'8h', slaLeft:-45, breach:true},
  {id:'AR-1190', type:'Asset Request', subject:'Monitor + dock for new hire', priority:'Low', status:'Open', assignee:'u_yuki', requester:'u_tom', team:'dep_it', created:'2026-08-11T08:40', sla:'5d', slaLeft:2800, breach:false},
  {id:'INC-2276', type:'Incident', subject:'Search indexing lag on large tenant', priority:'Medium', status:'Resolved', assignee:'u_maya', requester:'u_ravi', team:'t_backend', created:'2026-08-08T13:10', sla:'1d', slaLeft:0, breach:false},
];

/* ---- HR ---- */
let LEAVE_REQUESTS = [
  {id:'lv1', user:'u_liam', type:'Annual Leave', from:'2026-08-18', to:'2026-08-22', days:5, status:'Pending', approver:'u_amelia', reason:'Family holiday'},
  {id:'lv2', user:'u_noah', type:'Sick Leave', from:'2026-08-11', to:'2026-08-11', days:1, status:'Approved', approver:'u_amelia', reason:'Medical'},
  {id:'lv3', user:'u_elena', type:'Annual Leave', from:'2026-08-25', to:'2026-08-29', days:5, status:'Pending', approver:'u_bianca', reason:'Vacation'},
  {id:'lv4', user:'u_yuki', type:'Work From Home', from:'2026-08-12', to:'2026-08-12', days:1, status:'Approved', approver:'u_ravi', reason:'Deliveries'},
];
const LEAVE_BALANCE = {annual:14, sick:8, personal:3, used:6};

const PERF_REVIEWS = [
  {user:'u_liam', cycle:'H1 2026', rating:'Exceeds', reviewer:'u_amelia', okr:0.86},
  {user:'u_maya', cycle:'H1 2026', rating:'Meets', reviewer:'u_amelia', okr:0.74},
  {user:'u_lucia', cycle:'H1 2026', rating:'Exceeds', reviewer:'u_priya', okr:0.91},
];

/* ---- Files / Drive ---- */
const FILES = [
  {id:'f1', name:'Q3 Product Roadmap.pdf', type:'pdf', size:'2.4 MB', owner:'u_dev', modified:'2h ago', shared:true, folder:'Product', cls:'Internal'},
  {id:'f2', name:'Aurora — RAG Architecture.docx', type:'doc', size:'880 KB', owner:'u_priya', modified:'4h ago', shared:true, folder:'Engineering', cls:'Confidential'},
  {id:'f3', name:'Design System 2.0 Tokens.fig', type:'design', size:'12 MB', owner:'u_sofia', modified:'yesterday', shared:true, folder:'Design', cls:'Internal'},
  {id:'f4', name:'INC-2291 Postmortem.md', type:'doc', size:'42 KB', owner:'u_theo', modified:'1h ago', shared:true, folder:'Engineering', cls:'Internal'},
  {id:'f5', name:'FY26 Financial Model.xlsx', type:'sheet', size:'3.1 MB', owner:'u_omar', modified:'3d ago', shared:false, folder:'Finance', cls:'Restricted'},
  {id:'f6', name:'All-Hands Q3.pptx', type:'slides', size:'18 MB', owner:'u_grace', modified:'6h ago', shared:true, folder:'Company', cls:'Internal'},
  {id:'f7', name:'Security Policy v4.pdf', type:'pdf', size:'1.2 MB', owner:'u_ken', modified:'1w ago', shared:true, folder:'Security', cls:'Confidential'},
  {id:'f8', name:'Meridian Logistics — Contract.pdf', type:'pdf', size:'640 KB', owner:'u_bianca', modified:'5h ago', shared:false, folder:'Sales', cls:'Restricted'},
];
const FOLDERS = [
  {id:'fo1', name:'Engineering', files:34, cls:'Internal'},
  {id:'fo2', name:'Product', files:18, cls:'Internal'},
  {id:'fo3', name:'Design', files:56, cls:'Internal'},
  {id:'fo4', name:'Finance', files:12, cls:'Restricted'},
  {id:'fo5', name:'Security', files:9, cls:'Confidential'},
  {id:'fo6', name:'Company', files:23, cls:'Internal'},
];

/* ---- Documents / Wiki ---- */
const DOCUMENTS = [
  {id:'d1', title:'Engineering Onboarding Handbook', owner:'u_amelia', updated:'yesterday', collaborators:['u_liam','u_maya','u_dmitri'], type:'wiki'},
  {id:'d2', title:'Aurora GA Launch Plan', owner:'u_dev', updated:'2h ago', collaborators:['u_priya','u_isabel','u_sofia'], type:'doc'},
  {id:'d3', title:'Incident Response Runbook', owner:'u_ken', updated:'1h ago', collaborators:['u_theo','u_nadia'], type:'wiki'},
  {id:'d4', title:'RAG Security Model (ACL-first)', owner:'u_priya', updated:'4h ago', collaborators:['u_amelia','u_ken','u_nadia'], type:'doc'},
];

/* ---- Calendar events ---- */
const EVENTS = [
  {id:'e1', title:'Aurora GA Sync', day:11, start:'10:30', end:'11:00', type:'meeting', attendees:['u_amelia','u_dev','u_priya']},
  {id:'e2', title:'Frontend Standup', day:11, start:'09:30', end:'09:45', type:'meeting', attendees:['u_liam','u_noah','u_zara','u_sofia']},
  {id:'e3', title:'1:1 Amelia / Priya', day:11, start:'14:00', end:'14:30', type:'ok', attendees:['u_amelia','u_priya']},
  {id:'e4', title:'INC-2291 Postmortem', day:11, start:'16:00', end:'16:45', type:'info', attendees:['u_theo','u_dmitri','u_ken','u_amelia']},
  {id:'e5', title:'Q3 All-Hands', day:13, start:'15:00', end:'16:00', type:'meeting', attendees:'all'},
  {id:'e6', title:'Sprint 24 Review', day:15, start:'11:00', end:'12:00', type:'info', attendees:['u_amelia','u_priya','u_dmitri','u_sofia']},
  {id:'e7', title:'Design Critique', day:12, start:'13:00', end:'14:00', type:'ok', attendees:['u_sofia','u_hana','u_dev']},
  {id:'e8', title:'Security Review', day:14, start:'10:00', end:'11:00', type:'info', attendees:['u_ken','u_nadia','u_amelia']},
];

/* ---- Notifications ---- */
let NOTIFICATIONS = [
  {id:'n1', icon:'at', title:'Amelia mentioned you in #platform', body:'“…nice work @you on presence service”', time:'20m', unread:true, module:'chat', route:'#/chat/c_general'},
  {id:'n2', icon:'projects', title:'Task AUR-128 is due in 2 days', body:'Access-filtered retriever · Urgent', time:'1h', unread:true, module:'projects', route:'#/projects/p_aurora'},
  {id:'n3', icon:'tickets', title:'SLA breach: INC-2280', body:'SSO login loop · overdue 45m', time:'1h', unread:true, module:'tickets', route:'#/tickets'},
  {id:'n4', icon:'calendar', title:'Aurora GA Sync in 1 hour', body:'10:30 – 11:00 with Devraj, Priya', time:'1h', unread:false, module:'calendar', route:'#/calendar'},
  {id:'n5', icon:'hr', title:'Leave request awaiting approval', body:'Liam O\'Brien · 5 days annual leave', time:'3h', unread:false, module:'hr', route:'#/hr'},
  {id:'n6', icon:'copilot', title:'Copilot insight ready', body:'Project Aurora is trending behind schedule', time:'3h', unread:false, module:'copilot', route:'#/projects/p_aurora'},
];

/* ---- Activity feed (cross-module) ---- */
let ACTIVITY = [
  {id:'a1', actor:'u_theo', verb:'resolved incident', obj:'INC-2291', module:'tickets', time:'8:20', icon:'tickets'},
  {id:'a2', actor:'u_priya', verb:'moved task to Done', obj:'AUR-131 · Exclude E2E channels from indexing', module:'projects', time:'8:44', icon:'check2'},
  {id:'a3', actor:'u_bianca', verb:'closed deal', obj:'Meridian Logistics — 240 seats', module:'sales', time:'9:14', icon:'trending'},
  {id:'a4', actor:'u_maya', verb:'deployed', obj:'Realtime presence service → prod', module:'devops', time:'9:02', icon:'zap'},
  {id:'a5', actor:'u_sofia', verb:'approved PR', obj:'#482 command palette a11y', module:'projects', time:'9:10', icon:'check2'},
  {id:'a6', actor:'u_grace', verb:'posted announcement', obj:'Q3 All-Hands Thursday 15:00 UTC', module:'chat', time:'8:10', icon:'bell'},
];

/* ---- Apps / integrations ---- */
const INTEGRATIONS = [
  {id:'ms365', name:'Microsoft 365', cat:'Productivity', connected:true, icon:'grid'},
  {id:'gws', name:'Google Workspace', cat:'Productivity', connected:true, icon:'mail'},
  {id:'azuread', name:'Azure AD / Entra', cat:'Identity', connected:true, icon:'shield'},
  {id:'okta', name:'Okta', cat:'Identity', connected:false, icon:'key'},
  {id:'github', name:'GitHub', cat:'Dev', connected:true, icon:'gitBranch'},
  {id:'gitlab', name:'GitLab', cat:'Dev', connected:false, icon:'gitBranch'},
  {id:'jira', name:'Jira', cat:'Dev', connected:true, icon:'projects'},
  {id:'salesforce', name:'Salesforce', cat:'CRM', connected:false, icon:'dollar'},
  {id:'servicenow', name:'ServiceNow', cat:'ITSM', connected:false, icon:'tickets'},
  {id:'zoom', name:'Zoom', cat:'Meetings', connected:true, icon:'video'},
  {id:'slack', name:'Slack', cat:'Chat', connected:false, icon:'slack'},
  {id:'stripe', name:'Stripe', cat:'Billing', connected:true, icon:'dollar'},
];

/* ---- Workflows ---- */
let WORKFLOWS = [
  {id:'wf1', name:'Leave Approval', trigger:'Leave request submitted', steps:['Manager approval','HR approval','Calendar update','Notify employee'], runs:142, active:true},
  {id:'wf2', name:'Employee Onboarding', trigger:'New hire added', steps:['Create accounts','Assign hardware ticket','Enroll in training','Welcome message'], runs:38, active:true},
  {id:'wf3', name:'Ticket Escalation', trigger:'SLA at 80%', steps:['Notify assignee','Escalate to lead','Page on-call if Critical'], runs:socialCount(), active:true},
  {id:'wf4', name:'Automated Secret Rotation', trigger:'Schedule (weekly) or on-demand', steps:['Rotate credentials','Verify services','Audit log entry','Notify security'], runs:0, active:false, draft:true},
  {id:'wf5', name:'Document Approval', trigger:'Doc marked ready for review', steps:['Reviewer approval','Legal check (if Restricted)','Publish','Notify owner'], runs:67, active:true},
];
function socialCount(){ return 89; }

/* ---- Audit logs ---- */
const AUDIT_LOGS = [
  {ts:'09:03:12', actor:'u_maya', action:'deploy.prod', target:'presence-service', ip:'10.4.22.8', result:'success'},
  {ts:'08:52:40', actor:'u_ken', action:'iam.policy.update', target:'conditional-access', ip:'10.4.19.2', result:'success'},
  {ts:'08:44:05', actor:'u_priya', action:'task.transition', target:'AUR-131→done', ip:'10.4.30.11', result:'success'},
  {ts:'08:31:55', actor:'u_ken', action:'ticket.create', target:'VLT secret-rotation', ip:'10.4.19.2', result:'success'},
  {ts:'08:20:10', actor:'u_theo', action:'incident.resolve', target:'INC-2291', ip:'10.4.11.5', result:'success'},
  {ts:'07:59:31', actor:'system', action:'auth.mfa.challenge', target:'u_carlos', ip:'201.9.44.2', result:'denied'},
  {ts:'07:41:02', actor:'system', action:'alert.5xx', target:'file-upload/eu-west-1', ip:'-', result:'triggered'},
];

/* ---- Analytics series ---- */
const ANALYTICS = {
  productivity: [62,68,64,72,78,74,81,79,85,82,88,86],
  burndownIdeal: [34,30,26,23,19,15,11,7,3,0],
  burndownActual: [34,32,30,28,25,22,20,19,17,15],
  ticketsByPriority: [{k:'Critical',v:3,c:'#C23A2B'},{k:'High',v:11,c:'#B9772A'},{k:'Medium',v:19,c:'#3A5A8C'},{k:'Low',v:24,c:'#9B98A2'}],
  meetingHours: [12,18,15,22,19,26,24],
  attendance: [96,94,97,95,98,93,96],
  leaveUtil: [{k:'Eng',v:42},{k:'Product',v:38},{k:'Sales',v:61},{k:'Support',v:55},{k:'HR',v:33},{k:'Finance',v:29}],
  workload: [{u:'u_rahul',v:92},{u:'u_lucia',v:78},{u:'u_theo',v:85},{u:'u_maya',v:64},{u:'u_nadia',v:71},{u:'u_kenji',v:48}],
  aiUsage: [120,180,240,310,290,360,420,510,480,560,640,720],
};
