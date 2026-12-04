// Niche Onboarding V1: every niche product provisions a NexOffice that already speaks its language.
import {execFileSync} from 'node:child_process';
import {NICHE_FLEXIBLE_TEMPLATES,STARTER_KITS,validateStarterKits,defaultVerticalForSource} from '../apps/api/dist/niche-kits.js';

const base=process.env.SMOKE_API_URL||'http://127.0.0.1:4000';
const internalKey=process.env.NEXOFFICE_INTERNAL_KEY||'platform-smoke-key';
const assert=(value,message)=>{if(!value)throw new Error(`ASSERT: ${message}`)};
const dbScalar=sql=>execFileSync('psql',[process.env.DATABASE_URL,'-At','-v','ON_ERROR_STOP=1','-c',sql],{encoding:'utf8'}).trim();

async function call(path,{method='GET',body,token,workspace,internal=false,expectStatus}={}){
  const headers={'content-type':'application/json'};
  if(token)headers.authorization=`Bearer ${token}`;
  if(workspace)headers['x-workspace-id']=workspace;
  if(internal)headers['x-nexoffice-key']=internalKey;
  const r=await fetch(base+path,{method,headers,body:body!==undefined?JSON.stringify(body):undefined});
  const payload=await r.json().catch(()=>({}));
  if(expectStatus!==undefined){if(r.status!==expectStatus)throw new Error(`${method} ${path} -> expected ${expectStatus}, got ${r.status} ${JSON.stringify(payload)}`);return payload}
  if(!r.ok)throw new Error(`${method} ${path} -> ${r.status} ${JSON.stringify(payload)}`);
  return payload;
}

// 1. Static contract: every kit references existing templates; template keys are unique.
const existingTemplates={visits:{key:'visits'},service_history:{key:'service-history'},purchase_notes:{key:'purchase-notes'},client_notes:{key:'client-notes'},brand_deals:{key:'brand-deals'},creator_deliverables:{key:'creator-deliverables'},content_calendar:{key:'content-calendar'}};
const problems=validateStarterKits({...existingTemplates,...NICHE_FLEXIBLE_TEMPLATES});
assert(problems.length===0,`starter kits valid: ${problems.join('; ')}`);
assert(defaultVerticalForSource('modo')==='agency'&&defaultVerticalForSource('nr1check')==='compliance'&&defaultVerticalForSource('mindsteps')==='education'&&defaultVerticalForSource('f-insight')==='advisory','source → niche defaults');

const health=await call('/v1/platform/health',{internal:true});
assert(health.capabilities.includes('niche-onboarding'),'platform advertises niche onboarding');

// 2. Each niche product provisions a workspace with its pack and starter kit, without sending a vertical.
const niches=[
  {source:'modo',pack:'agency',name:'Agência Smoke'},
  {source:'nexjud',pack:'legal',name:'Escritório Niche Smoke'},
  {source:'sindcopilot',pack:'condo',name:'Síndica Smoke'},
  {source:'mydatamed',pack:'health',name:'Clínica Niche Smoke'},
  {source:'mindsteps',pack:'education',name:'Professora Smoke'},
  {source:'nr1check',pack:'compliance',name:'Consultoria SST Smoke'},
  {source:'f-insight',pack:'advisory',name:'Assessoria Smoke'}
];
for(const niche of niches){
  const input={sourceProduct:niche.source,externalWorkspaceRef:`${niche.source}:niche-smoke`,businessName:niche.name,ownerEmail:`${niche.source.replace(/[^a-z]/g,'')}-niche@nexoffice.test`,ownerName:'Niche Owner',externalUserSubject:`${niche.source}-niche-user`};
  const first=await call('/v1/platform/provision',{method:'POST',internal:true,body:input});
  const kit=STARTER_KITS[niche.pack];
  assert(first.created===true,`${niche.source}: workspace created`);
  assert(first.workspace.vertical===niche.pack,`${niche.source}: default vertical is ${niche.pack} (got ${first.workspace.vertical})`);
  assert(first.workspace.modules.includes(`${niche.pack}-pack`),`${niche.source}: pack module marker`);
  assert(first.nicheOnboarding?.tasksCreated===kit.tasks.length,`${niche.source}: starter tasks seeded`);
  assert(first.nicheOnboarding.modulesActivated===kit.flexibleModules.length,`${niche.source}: kit modules activated`);
  const ws=first.workspace.id;
  assert(first.workspace.settings?.verticalPack?.terminology?.contact,`${niche.source}: terminology stored on the workspace`);

  const again=await call('/v1/platform/provision',{method:'POST',internal:true,body:input});
  assert(again.created===false&&again.workspace.id===ws,`${niche.source}: re-provision is idempotent`);
  const taskCount=Number(dbScalar(`select count(*) from tasks where workspace_id='${ws}'::uuid and metadata->'starterKit'->>'packId'='${niche.pack}'`));
  assert(taskCount===kit.tasks.length,`${niche.source}: no duplicated starter tasks (${taskCount})`);

  const session=await call('/v1/platform/session-exchange',{method:'POST',internal:true,body:{sourceProduct:input.sourceProduct,externalWorkspaceRef:input.externalWorkspaceRef,externalUserSubject:input.externalUserSubject,email:input.ownerEmail}});
  const state=await call('/v1/workspace/niche-onboarding',{token:session.token,workspace:ws});
  assert(state.pack.id===niche.pack,`${niche.source}: onboarding state pack`);
  assert(state.seeded===true&&state.progress.total===kit.tasks.length&&state.progress.done===0,`${niche.source}: onboarding progress`);
  assert(state.modules.every(m=>m.active),`${niche.source}: kit modules active`);
  assert(state.linkedProducts.some(p=>p.product===niche.source),`${niche.source}: linked product listed`);
  assert(state.kit.firstWin?.steps?.length>=2,`${niche.source}: first win available`);
  assert(state.externalEffects===false,`${niche.source}: no external effects`);

  const activated=await call('/v1/workspace/niche-onboarding/activate',{method:'POST',token:session.token,workspace:ws,body:{}});
  assert(activated.activation.tasksCreated===0,`${niche.source}: activation is idempotent`);
}

// 3. Explicit vertical still wins over the source default (backward compatibility).
const explicit=await call('/v1/platform/provision',{method:'POST',internal:true,body:{sourceProduct:'modo',externalWorkspaceRef:'modo:explicit-general',businessName:'MODO Geral Smoke',vertical:'general',ownerEmail:'modo-general@nexoffice.test',externalUserSubject:'modo-general-user'}});
assert(explicit.workspace.vertical==='general','explicit vertical respected');

// 4. Owner switches pack and activates the new kit on demand.
const owner=await call('/v1/platform/session-exchange',{method:'POST',internal:true,body:{sourceProduct:'modo',externalWorkspaceRef:'modo:explicit-general',externalUserSubject:'modo-general-user',email:'modo-general@nexoffice.test'}});
const switched=await call('/v1/workspace/vertical-pack',{method:'PUT',token:owner.token,workspace:owner.workspace.id,body:{packId:'education',seedStarter:true}});
assert(switched.pack.id==='education'&&switched.starter.tasksCreated===STARTER_KITS.education.tasks.length,'pack switch seeds the new kit when asked');
const packs=await call('/v1/vertical-packs',{token:owner.token,workspace:owner.workspace.id});
assert(['agency','education','compliance','advisory'].every(id=>packs.some(p=>p.id===id&&p.starterKit?.headline)),'new packs listed with starter kit headline');

console.log('Niche Onboarding V1 smoke OK');
