import 'dotenv/config';
import Fastify from 'fastify';
import multipart from '@fastify/multipart';
import {db} from './db.js';
import {runMigrations} from './migrations.js';
import {modoMarketingConfigured,modoMarketingRequest} from './modo-marketing-adapter.js';
import {ensureDailyFinancialIntelligence} from './financial-intelligence-daily.js';
import {ensureDailyBusinessIntelligence} from './business-intelligence-daily.js';
import {runDailyIntelligenceEngine} from './business-intelligence-daily-engine.js';
import {reconcileWooviBillingSubscriptions} from './billing-reconciliation.js';
import {reconcileSmartBotsAddonEntitlements} from './smartbots-addon-reconciliation.js';
import {registerAuthRoutes} from './routes-auth.js';
import {registerCrmRoutes} from './routes-crm.js';
import {registerOpsRoutes} from './routes-ops.js';
import {registerFinanceRoutes} from './routes-finance.js';
import {registerFinancialIntelligenceRoutes} from './routes-financial-intelligence.js';
import {registerBusinessIntelligenceRoutes} from './routes-business-intelligence.js';
import {registerBusinessGraphRoutes} from './routes-business-graph.js';
import {registerBusinessOnboardingRoutes} from './routes-business-onboarding.js';
import {registerTemporalIntelligenceRoutes} from './routes-temporal-intelligence.js';
import {registerAdminIntelligenceRoutes} from './routes-admin-intelligence.js';
import {registerAdminBenchmarkRoutes} from './routes-admin-benchmark.js';
import {registerCommandRoutes} from './routes-command.js';
import {registerCommandIntelligenceRoutes} from './routes-command-intelligence.js';
import {registerRuntimeRoutes} from './routes-runtime.js';
import {registerCapabilityRoutes} from './routes-capabilities.js';
import {registerDocumentIntelligenceRoutes} from './routes-document-intelligence.js';
import {registerAssistantRoutes} from './routes-assistant.js';
import {registerNexaAgenticsRoutes} from './routes-nexa-agentics.js';
import {registerCollectionsRoutes} from './routes-collections.js';
import {registerReconciliationRoutes} from './routes-reconciliation.js';
import {registerStatementImportRoutes} from './routes-statement-import.js';
import {registerConnectSpreadsheetRoutes} from './routes-connect-spreadsheet.js';
import {registerWorkspaceContextRoutes} from './routes-workspace-context.js';
import {registerGoogleConnectRoutes} from './routes-connect-google.js';
import {registerMicrosoftConnectRoutes} from './routes-connect-microsoft.js';
import {registerErpConnectRoutes} from './routes-connect-erp.js';
import {registerCrmConnectRoutes} from './routes-connect-crm.js';
import {registerCrossSystemIntelligenceRoutes} from './routes-cross-system-intelligence.js';
import {registerCustomer360Routes} from './routes-customer-360.js';
import {registerDecisionPatternRoutes} from './routes-decision-patterns.js';
import {registerExecutiveDecisionWorkspaceRoutes} from './routes-executive-decisions.js';
import {registerStaffRoutes} from './routes-staff.js';
import {registerSmartBotsRoutes} from './routes-smartbots.js';
import {registerFiscalRoutes} from './routes-fiscal.js';
import {registerVerticalRoutes} from './routes-vertical.js';
import {registerFlexibleRoutes} from './routes-flexible.js';
import {registerMarketingRoutes} from './routes-marketing.js';
import {registerMaterialsRoutes} from './routes-materials.js';
import {registerCatalogRoutes} from './routes-catalog.js';
import {registerProfitabilityRoutes} from './routes-profitability.js';
import {registerRecurrenceIntelligenceRoutes} from './routes-recurrence-intelligence.js';
import {registerRelationshipIntelligenceRoutes} from './routes-relationship-intelligence.js';
import {registerInventoryRoutes} from './routes-inventory.js';
import {registerOperations360Routes} from './routes-operations-360.js';
import {registerBusinessActionRoutes} from './routes-business-actions.js';
import {registerPlaybookRoutes} from './routes-playbooks.js';
import {registerMayaPlaybookRoutes} from './routes-maya-playbooks.js';
import {registerCommercialGrowthRoutes} from './routes-commercial-growth.js';
import {registerPlatformRoutes} from './routes-platform.js';
import {registerPlatformHealthRoutes} from './routes-platform-health.js';
import {registerPlatformLegalRoutes} from './routes-platform-legal.js';
import {registerPlatformCondoRoutes} from './routes-platform-condo.js';
import {registerPlatformDocumentRoutes} from './routes-platform-documents.js';
import {registerPlatformCommerceRoutes} from './routes-platform-commerce.js';
import {registerSignalRoutes} from './routes-signals.js';
import {registerAutomationRoutes} from './routes-automation.js';
import {registerUsageRoutes} from './routes-usage.js';
import {registerStandaloneRoutes} from './routes-standalone.js';
import {ensureWooviBillingWebhooks,registerBillingRoutes} from './routes-billing.js';

if(String(process.env.AUTO_MIGRATE||'false').toLowerCase()==='true')await runMigrations();

const app=Fastify({logger:true,bodyLimit:30*1024*1024});
await app.register(multipart,{limits:{files:1,fileSize:25*1024*1024}});
const port=Number(process.env.PORT||4000);
const allowedOrigins=String(process.env.ALLOWED_ORIGINS||'*').split(',').map(x=>x.trim()).filter(Boolean);

app.addHook('onSend',async(req,reply,payload)=>{
  const origin=String(req.headers.origin||'');
  if(allowedOrigins.includes('*'))reply.header('access-control-allow-origin','*');
  else if(origin&&allowedOrigins.includes(origin))reply.header('access-control-allow-origin',origin);
  reply.header('access-control-allow-headers','content-type, authorization, x-workspace-id, x-nexoffice-key');
  reply.header('access-control-allow-methods','GET,POST,PATCH,PUT,DELETE,OPTIONS');
  reply.header('access-control-max-age','86400');
  return payload;
});
app.addHook('onResponse',async(req,reply)=>{
  if(req.method!=='GET'||!req.url.startsWith('/v1/dashboard')||reply.statusCode>=300)return;
  const workspaceId=String(req.headers['x-workspace-id']||'').trim();
  if(!workspaceId)return;
  void ensureDailyFinancialIntelligence(workspaceId).then(async financialResult=>{
    if(financialResult.created)app.log.info({workspaceId,snapshotId:financialResult.snapshotId},'Daily financial intelligence captured');
    const businessResult=await ensureDailyBusinessIntelligence(workspaceId);
    if(businessResult.created)app.log.info({workspaceId,snapshotId:businessResult.snapshotId},'Daily business intelligence captured');
  }).catch(error=>app.log.warn({workspaceId,error:error instanceof Error?error.message:String(error)},'Daily intelligence capture failed'));
});
app.options('*',async(_req,reply)=>reply.code(204).send());

app.get('/health',async()=>({status:'ok',service:'nexoffice-api',version:'0.44.0',database:Boolean(db),autoMigrate:String(process.env.AUTO_MIGRATE||'false').toLowerCase()==='true'}));

await registerAuthRoutes(app);
await registerCrmRoutes(app);
await registerOpsRoutes(app);
await registerFinanceRoutes(app);
await registerFinancialIntelligenceRoutes(app);
await registerBusinessIntelligenceRoutes(app);
await registerBusinessGraphRoutes(app);
await registerBusinessOnboardingRoutes(app);
await registerTemporalIntelligenceRoutes(app);
await registerAdminIntelligenceRoutes(app);
await registerAdminBenchmarkRoutes(app);
await registerCommandRoutes(app);
await registerCommandIntelligenceRoutes(app);
await registerRuntimeRoutes(app);
await registerCapabilityRoutes(app);
await registerDocumentIntelligenceRoutes(app);
await registerAssistantRoutes(app);
await registerNexaAgenticsRoutes(app);
await registerStaffRoutes(app);
await registerSmartBotsRoutes(app);
await registerFiscalRoutes(app);
await registerFlexibleRoutes(app);
await registerVerticalRoutes(app);
await registerMarketingRoutes(app);
await registerMaterialsRoutes(app);
await registerCatalogRoutes(app);
await registerProfitabilityRoutes(app);
await registerRecurrenceIntelligenceRoutes(app);
await registerRelationshipIntelligenceRoutes(app);
await registerInventoryRoutes(app);
await registerOperations360Routes(app);
await registerBusinessActionRoutes(app);
await registerPlaybookRoutes(app);
await registerMayaPlaybookRoutes(app);
await registerCommercialGrowthRoutes(app);
await registerPlatformRoutes(app);
await registerPlatformHealthRoutes(app);
await registerPlatformLegalRoutes(app);
await registerPlatformCondoRoutes(app);
await registerPlatformDocumentRoutes(app);
await registerPlatformCommerceRoutes(app);
await registerSignalRoutes(app);
await registerAutomationRoutes(app);
await registerUsageRoutes(app);
await registerCollectionsRoutes(app);
await registerReconciliationRoutes(app);
await registerStatementImportRoutes(app);
await registerConnectSpreadsheetRoutes(app);
await registerWorkspaceContextRoutes(app);
await registerGoogleConnectRoutes(app);
await registerMicrosoftConnectRoutes(app);
await registerErpConnectRoutes(app);
await registerCrmConnectRoutes(app);
await registerCrossSystemIntelligenceRoutes(app);
await registerCustomer360Routes(app);
await registerDecisionPatternRoutes(app);
await registerExecutiveDecisionWorkspaceRoutes(app);
await registerStandaloneRoutes(app);
await registerBillingRoutes(app);

app.setErrorHandler((error,_req,reply)=>{
  app.log.error(error);
  const anyError=error as any;
  const status=Number(anyError?.statusCode||anyError?.status||(anyError?.issues?400:500));
  reply.code(status).send({error:anyError?.code||'request_failed',message:error instanceof Error?error.message:String(error),issues:anyError?.issues,payload:anyError?.payload});
});

await app.listen({port,host:'0.0.0.0'});

if(String(process.env.NEXOFFICE_INTELLIGENCE_DAILY_ENGINE||'true').toLowerCase()==='true'){
  const runDailyLearning=()=>void runDailyIntelligenceEngine(false).then(result=>{
    if(result.claimed)app.log.info({intelligence:'daily-engine',...result},'Daily intelligence learning sweep completed');
  }).catch(error=>app.log.error({intelligence:'daily-engine',error:error instanceof Error?error.message:String(error)},'Daily intelligence learning sweep FAILED'));
  const firstIntelligenceSweep=setTimeout(runDailyLearning,30_000);firstIntelligenceSweep.unref();
  const intelligenceSweepInterval=setInterval(runDailyLearning,60*60_000);intelligenceSweepInterval.unref();
}else app.log.warn({intelligence:'daily-engine'},'Daily intelligence learning engine disabled');

if(String(process.env.NEXOFFICE_BILLING_ENABLED||'false').toLowerCase()==='true'){
  void ensureWooviBillingWebhooks().then(result=>{app.log.info({integration:'woovi',...result},'Woovi billing webhook setup OK')}).catch(error=>app.log.error({integration:'woovi',error:error instanceof Error?error.message:String(error)},'Woovi billing webhook setup FAILED'));
  const reconcileBilling=()=>void reconcileWooviBillingSubscriptions().then(result=>{app.log.info({integration:'woovi',mode:'polling_fallback',configured:result.configured,scanned:result.scanned,updated:result.updated,errors:result.errors},'Woovi billing reconciliation OK')}).catch(error=>app.log.error({integration:'woovi',mode:'polling_fallback',error:error instanceof Error?error.message:String(error)},'Woovi billing reconciliation FAILED'));
  const firstBillingSync=setTimeout(reconcileBilling,5_000);firstBillingSync.unref();const billingSyncInterval=setInterval(reconcileBilling,15*60_000);billingSyncInterval.unref();
}

const smartBotsConfigured=Boolean(String(process.env.SMARTBOTS_BASE_URL||'').trim()&&String(process.env.SMARTBOTS_API_KEY||'').trim());
if(smartBotsConfigured&&String(process.env.NEXOFFICE_SMARTBOTS_ADDON_SYNC||'true').toLowerCase()==='true'){
  const reconcileSmartBots=()=>void reconcileSmartBotsAddonEntitlements().then(result=>app.log.info({integration:'smartbots',mode:'addon_eligibility',...result},'SmartBots add-on reconciliation OK')).catch(error=>app.log.error({integration:'smartbots',mode:'addon_eligibility',error:error instanceof Error?error.message:String(error)},'SmartBots add-on reconciliation FAILED'));
  const firstSmartBotsSync=setTimeout(reconcileSmartBots,60_000);firstSmartBotsSync.unref();
  const smartBotsSyncInterval=setInterval(reconcileSmartBots,60*60_000);smartBotsSyncInterval.unref();
}

const staffBase=String(process.env.STAFF_BASE_URL||'').replace(/\/$/,'');const staffKey=String(process.env.STAFF_API_KEY||'');
if(staffBase&&staffKey){
  void fetch(`${staffBase}/.netlify/functions/nexoffice-assistant`,{headers:{Authorization:`Bearer ${staffKey}`,'X-NexOffice-Workspace-ID':'nexoffice-system-health',accept:'application/json'},signal:AbortSignal.timeout(8000)}).then(async response=>{const payload=await response.json().catch(()=>({} as any)) as any;const privacyOk=payload?.privacyMode==='workspace_context_only'&&payload?.personalMemoryAccess===false&&payload?.externalActions===false;if(!response.ok||!privacyOk)throw new Error(`HTTP ${response.status}; privacy_contract=${privacyOk?'ok':'invalid'}`);app.log.info({integration:'staff',service:payload?.service||null,privacyMode:payload?.privacyMode||null,personalMemoryAccess:payload?.personalMemoryAccess,externalActions:payload?.externalActions,capabilities:Array.isArray(payload?.capabilities)?payload.capabilities:[]},'Staff business bridge health OK')}).catch(error=>app.log.error({integration:'staff',error:error instanceof Error?error.message:String(error)},'Staff business bridge health FAILED'));
  if(String(process.env.NEXOFFICE_STAFF_DEEP_PROBE||'false').toLowerCase()==='true'){
    const probeWorkspaceId='nexoffice-deep-probe';
    void fetch(`${staffBase}/.netlify/functions/nexoffice-assistant`,{method:'POST',headers:{Authorization:`Bearer ${staffKey}`,'X-NexOffice-Workspace-ID':probeWorkspaceId,accept:'application/json','content-type':'application/json'},body:JSON.stringify({message:'Responda em uma frase curta confirmando que o contexto empresarial está disponível.',agentRole:'controller',conversationHistory:[],context:{workspace:{id:probeWorkspaceId,name:'NexOffice Deep Probe'},pulse:{probe:true},priorities:[]},correlationId:`staff-deep-probe-${Date.now()}`}),signal:AbortSignal.timeout(30000)}).then(async response=>{const payload=await response.json().catch(()=>({} as any)) as any;const contractOk=payload?.privacyMode==='workspace_context_only'&&payload?.personalMemoryAccess===false&&payload?.externalActions===false&&typeof payload?.response==='string'&&payload.response.trim().length>0;if(!response.ok||!contractOk)throw new Error(`HTTP ${response.status}; deep_contract=${contractOk?'ok':'invalid'}; error=${String(payload?.error||'unknown')}`);app.log.info({integration:'staff',deepProbe:true,privacyMode:payload?.privacyMode,personalMemoryAccess:payload?.personalMemoryAccess,externalActions:payload?.externalActions,hasResponse:true},'Staff business bridge deep probe OK')}).catch(error=>app.log.error({integration:'staff',deepProbe:true,error:error instanceof Error?error.message:String(error)},'Staff business bridge deep probe FAILED'));
  }
}else app.log.warn({integration:'staff'},'Staff business bridge not configured');

if(modoMarketingConfigured()){
  void modoMarketingRequest<any>('system-health','health').then(result=>{app.log.info({integration:'modo',contract:result?.contract||null,workflow:result?.workflow||[],googleAds:result?.googleAds||null,prospecting:result?.prospecting||null,marketRadar:result?.marketRadar||null,content:result?.content||null,externalCampaignActivation:result?.externalCampaignActivation,externalProspectingOutreach:result?.externalProspectingOutreach},'MODO marketing bridge health OK')}).catch(error=>{app.log.error({integration:'modo',error:error instanceof Error?error.message:String(error)},'MODO marketing bridge health FAILED')});
}else app.log.warn({integration:'modo'},'MODO marketing bridge not configured');
