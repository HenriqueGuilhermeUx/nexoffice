import type pg from 'pg';
import {query} from './db.js';
import {FLEXIBLE_TEMPLATES} from './routes-flexible.js';
import {starterKit,type StarterKit} from './niche-kits.js';
import {verticalPack} from './vertical-packs.js';

type Db=pg.PoolClient;
const DAY=86_400_000;

export type ApplyPackResult={workspace:any;pack:any;starter:{applied:boolean;tasksCreated:number;modulesActivated:number}};

/**
 * Single source of truth for turning a workspace into a niche workspace.
 * Used by the owner (PUT /v1/workspace/vertical-pack), by product provisioning (/v1/platform/provision)
 * and by the "activate starter kit" action. Idempotent: running it twice never duplicates modules or tasks.
 */
export async function applyVerticalPack(client:Db,workspaceId:string,packId:string,options:{seedStarter?:boolean;source?:string}={}):Promise<ApplyPackResult>{
  const pack=verticalPack(packId),kit=starterKit(pack.id);
  const before=(await client.query(`select settings from workspaces where id=$1 for update`,[workspaceId])).rows[0];
  const previousStarter=before?.settings?.nicheOnboarding||{};
  const settings={
    ...(before?.settings||{}),
    verticalPack:{id:pack.id,label:pack.label,terminology:pack.terminology,recommendedIntegrations:pack.recommendedIntegrations,domainOwner:pack.domainOwner,excludedObjects:pack.excludedObjects,privacy:pack.privacy,plannedCapabilities:pack.plannedCapabilities,appliedAt:new Date().toISOString()},
    nicheOnboarding:{...previousStarter,packId:pack.id,version:kit.version,source:options.source||previousStarter.source||'owner',...(options.seedStarter?{starterSeededAt:new Date().toISOString()}:{})}
  };
  const workspace=(await client.query(`update workspaces set vertical=$2,modules=$3,settings=$4,updated_at=now() where id=$1 returning *`,[workspaceId,pack.id,pack.modules,JSON.stringify(settings)])).rows[0];
  await client.query(`delete from entitlements where workspace_id=$1 and source='vertical-pack'`,[workspaceId]);
  for(const capability of [`pack.${pack.id}`,...pack.modules.map((m:string)=>`module.${m}`)]){
    await client.query(`insert into entitlements(workspace_id,capability,status,source,metadata) values($1,$2,'active','vertical-pack',$3) on conflict(workspace_id,capability,source) do update set status='active',metadata=excluded.metadata,updated_at=now()`,[workspaceId,capability,JSON.stringify({packId:pack.id})]);
  }
  const modulesActivated=await activateKitModules(client,workspaceId,kit);
  const tasksCreated=options.seedStarter?await seedStarterTasks(client,workspaceId,pack.id,kit):0;
  return {workspace,pack,starter:{applied:Boolean(options.seedStarter),tasksCreated,modulesActivated}};
}

async function activateKitModules(client:Db,workspaceId:string,kit:StarterKit){
  let count=0;
  for(const key of kit.flexibleModules){
    const t=(FLEXIBLE_TEMPLATES as Record<string,any>)[key];
    if(!t)continue;
    await client.query(`insert into flexible_modules(workspace_id,key,name,singular_label,plural_label,description,icon,config) values($1,$2,$3,$4,$5,$6,$7,$8::jsonb) on conflict(workspace_id,key) do update set active=true,updated_at=now()`,[workspaceId,t.key,t.name,t.singularLabel,t.pluralLabel,t.description,t.icon,JSON.stringify(t.config)]);
    count++;
  }
  return count;
}

async function seedStarterTasks(client:Db,workspaceId:string,packId:string,kit:StarterKit){
  const existing=new Set((await client.query(`select metadata->'starterKit'->>'key' as key from tasks where workspace_id=$1 and metadata->'starterKit'->>'packId'=$2`,[workspaceId,packId])).rows.map((r:any)=>r.key));
  let created=0;
  for(const task of kit.tasks){
    if(existing.has(task.key))continue;
    await client.query(`insert into tasks(workspace_id,title,description,status,priority,due_at,metadata) values($1,$2,$3,'todo',$4,$5,$6)`,[workspaceId,task.title,task.description,task.priority,new Date(Date.now()+task.daysFromNow*DAY).toISOString(),JSON.stringify({starterKit:{packId,key:task.key,version:kit.version,target:task.target||null}})]);
    created++;
  }
  return created;
}

/** Progress view for the niche onboarding card. */
export async function nicheOnboardingState(workspaceId:string){
  const workspace=(await query<any>(`select id,name,vertical,settings from workspaces where id=$1`,[workspaceId]))[0];
  const packId=workspace?.vertical||'general',pack=verticalPack(packId),kit=starterKit(pack.id);
  const tasks=await query<any>(`select id,title,status,due_at,metadata->'starterKit'->>'key' as key,metadata->'starterKit'->>'target' as target from tasks where workspace_id=$1 and metadata->'starterKit'->>'packId'=$2 order by due_at nulls last,created_at`,[workspaceId,pack.id]);
  const origins=await query<any>(`select source_product,external_workspace_ref,mode,created_at from workspace_origins where workspace_id=$1 order by created_at`,[workspaceId]);
  const modules=await query<any>(`select key,name,active from flexible_modules where workspace_id=$1`,[workspaceId]);
  const kitModuleKeys=kit.flexibleModules.map(k=>(FLEXIBLE_TEMPLATES as Record<string,any>)[k]?.key).filter(Boolean);
  const done=tasks.filter(task=>task.status==='done').length;
  return {
    workspace:{id:workspace?.id,name:workspace?.name,vertical:pack.id},
    pack:{id:pack.id,label:pack.label,description:pack.description,domainOwner:pack.domainOwner,recommendedIntegrations:pack.recommendedIntegrations},
    kit:{headline:kit.headline,promise:kit.promise,firstWin:kit.firstWin,comingSoon:kit.comingSoon||[],version:kit.version},
    seeded:Boolean(workspace?.settings?.nicheOnboarding?.starterSeededAt)||tasks.length>0,
    progress:{done,total:kit.tasks.length,percent:kit.tasks.length?Math.round(done/kit.tasks.length*100):0},
    tasks:tasks.map(task=>({id:task.id,key:task.key,title:task.title,status:task.status,dueAt:task.due_at,target:task.target})),
    modules:kitModuleKeys.map(key=>{const row=modules.find(m=>m.key===key);return {key,name:row?.name||null,active:Boolean(row?.active)}}),
    linkedProducts:origins.map(origin=>({product:origin.source_product,mode:origin.mode,linkedAt:origin.created_at})),
    externalEffects:false
  };
}
