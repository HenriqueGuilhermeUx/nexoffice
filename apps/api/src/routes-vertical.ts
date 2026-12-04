import type {FastifyInstance} from 'fastify';
import {z} from 'zod';
import {workspaceContext} from './auth.js';
import {query,transaction} from './db.js';
import {auditLog} from './events.js';
import {ALL_PACK_IDS,STARTER_KITS} from './niche-kits.js';
import {applyVerticalPack,nicheOnboardingState} from './niche-onboarding.js';
import {VERTICAL_PACKS,verticalPack} from './vertical-packs.js';

const PackId=z.enum(ALL_PACK_IDS as [string,...string[]]);

export async function registerVerticalRoutes(app:FastifyInstance){
  app.get('/v1/vertical-packs',async req=>{
    await workspaceContext(req,'workspace.read');
    return Object.values(VERTICAL_PACKS).map((pack:any)=>({...pack,starterKit:{headline:STARTER_KITS[pack.id as keyof typeof STARTER_KITS]?.headline,promise:STARTER_KITS[pack.id as keyof typeof STARTER_KITS]?.promise}}));
  });

  app.get('/v1/workspace/vertical-pack',async req=>{
    const ctx=await workspaceContext(req,'workspace.read');
    const workspace=(await query<any>(`select vertical,modules,settings from workspaces where id=$1`,[ctx.workspaceId]))[0];
    const pack=verticalPack(workspace?.vertical||'general');
    return {pack,workspace:{vertical:workspace?.vertical||'general',modules:workspace?.modules||[],settings:workspace?.settings||{}}};
  });

  app.put('/v1/workspace/vertical-pack',async req=>{
    const ctx=await workspaceContext(req,'workspace.manage');
    const input=z.object({packId:PackId,seedStarter:z.boolean().default(false)}).parse(req.body);
    const before=(await query<any>(`select * from workspaces where id=$1`,[ctx.workspaceId]))[0];
    const result=await transaction(client=>applyVerticalPack(client,ctx.workspaceId,input.packId,{seedStarter:input.seedStarter,source:'owner'}));
    await auditLog(ctx,'workspace.vertical_pack.applied','workspace',ctx.workspaceId,before,result.workspace,{packId:input.packId,domainOwner:result.pack.domainOwner,excludedObjects:result.pack.excludedObjects,starter:result.starter});
    return {workspace:result.workspace,pack:result.pack,starter:result.starter};
  });

  // Niche onboarding: the day-one kit of the workspace's niche (modules, starter tasks, first win).
  app.get('/v1/workspace/niche-onboarding',async req=>{
    const ctx=await workspaceContext(req,'workspace.read');
    return nicheOnboardingState(ctx.workspaceId);
  });

  app.post('/v1/workspace/niche-onboarding/activate',async req=>{
    const ctx=await workspaceContext(req,'workspace.manage');
    const workspace=(await query<any>(`select vertical from workspaces where id=$1`,[ctx.workspaceId]))[0];
    const result=await transaction(client=>applyVerticalPack(client,ctx.workspaceId,workspace?.vertical||'general',{seedStarter:true,source:'owner'}));
    await auditLog(ctx,'workspace.niche_onboarding.activated','workspace',ctx.workspaceId,null,null,{packId:result.pack.id,starter:result.starter,externalEffect:false});
    return {...(await nicheOnboardingState(ctx.workspaceId)),activation:result.starter};
  });
}
