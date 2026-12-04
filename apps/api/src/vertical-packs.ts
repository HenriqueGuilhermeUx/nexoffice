import type {NichePackId} from './niche-kits.js';

export type VerticalPackId=NichePackId;

const CORE_MODULES=['crm','agenda','tasks','erp','collections','documents','service','command-center','agents','growth','usage','flexible-modules'];

export const VERTICAL_PACKS:Record<VerticalPackId,any>={
  general:{
    id:'general',label:'NexOffice',description:'Sistema operacional horizontal para serviços e operações empresariais.',modules:CORE_MODULES,
    terminology:{contact:'Cliente',deal:'Oportunidade',appointment:'Compromisso',receivable:'Recebível'},
    recommendedIntegrations:['docwallet','staff','smartbots','nextgen','modo','taxagent'],
    domainOwner:null,excludedObjects:[],privacy:{sensitiveDomainData:false},plannedCapabilities:['flexible-modules','contact-360']
  },
  legal:{
    id:'legal',label:'NexOffice Legal',description:'Camada operacional e comercial conectável ao NexJud, sem duplicar o domínio jurídico.',modules:[...CORE_MODULES,'legal-pack'],
    terminology:{contact:'Cliente',deal:'Honorários / oportunidade',appointment:'Agenda',receivable:'Honorário a receber'},
    recommendedIntegrations:['docwallet','staff','smartbots','nextgen','modo','taxagent','nexjud'],
    domainOwner:'nexjud',excludedObjects:['processo judicial','prazo processual','petição','jurimetria'],privacy:{sensitiveDomainData:false},plannedCapabilities:['matter-link','flexible-modules','contact-360']
  },
  health:{
    id:'health',label:'NexOffice Health',description:'Camada administrativa e empresarial para organizações de saúde, conectável ao MyDataMed/Health Wallet sem armazenar identidade de paciente ou dado clínico vindo da integração.',modules:[...CORE_MODULES,'health-pack'],
    terminology:{contact:'Contato / atendido',deal:'Oportunidade / contrato',appointment:'Agenda operacional',receivable:'Recebível'},
    recommendedIntegrations:['docwallet','staff','smartbots','nextgen','modo','taxagent','mydatamed'],
    domainOwner:'mydatamed',
    excludedObjects:['identidade de paciente via bridge MyDataMed','CPF/CNS de paciente via bridge','prontuário','diagnóstico','prescrição','medicação','exame clínico bruto','nota clínica','genética','dado de wearable','dados Health Connect'],
    privacy:{sensitiveDomainData:true,forbidRawHealthData:true,forbidPatientIdentity:true,forbidRawHealthDataFromBridge:true,forbidPatientIdentityFromBridge:true,aggregateOperationalSignalsOnly:true,standaloneAdministrativeRecordsAllowed:true},
    plannedCapabilities:['organization-link','aggregate-ops-signals','administrative-service-history','flexible-modules']
  },
  condo:{
    id:'condo',label:'NexOffice Condo',description:'Camada administrativa, financeira e de relacionamento conectável ao SindCopilot.',modules:[...CORE_MODULES,'condo-pack'],
    terminology:{contact:'Morador / fornecedor',deal:'Demanda / contrato',appointment:'Agenda condominial',receivable:'Cobrança'},
    recommendedIntegrations:['docwallet','staff','smartbots','nextgen','modo','taxagent','sindcopilot'],
    domainOwner:'sindcopilot',excludedObjects:['unidade condominial canônica','assembleia canônica','ocorrência condominial canônica'],privacy:{sensitiveDomainData:false},plannedCapabilities:['condo-link','flexible-modules','contact-360']
  },
  commerce:{
    id:'commerce',label:'NexOffice Commerce',description:'Operação comercial para lojas e e-commerce, com CRM, cobrança, atendimento, growth e fiscal no mesmo plano de controle.',modules:[...CORE_MODULES,'commerce-pack'],
    terminology:{contact:'Cliente',deal:'Venda / oportunidade',appointment:'Agenda',receivable:'Pedido / venda a receber'},
    recommendedIntegrations:['smartbots','nextgen','modo','taxagent','docwallet','staff'],
    domainOwner:null,excludedObjects:[],privacy:{sensitiveDomainData:false},plannedCapabilities:['orders','catalog-sync','inventory-signals','commerce-channel-connectors','flexible-modules','contact-360']
  },
  creator:{
    id:'creator',label:'NexOffice Creator',description:'Escritório digital para creators, influenciadores e microinfluenciadores: marcas, campanhas, entregáveis, agenda, financeiro e growth no mesmo fluxo.',modules:[...CORE_MODULES,'creator-pack'],
    terminology:{contact:'Marca / parceiro',deal:'Campanha / oportunidade',appointment:'Gravação / entrega',receivable:'Cachê a receber'},
    recommendedIntegrations:['modo','smartbots','docwallet','staff','taxagent','nextgen'],
    domainOwner:null,excludedObjects:[],privacy:{sensitiveDomainData:false},plannedCapabilities:['brand-deals','editorial-calendar','deliverables','media-kit','campaign-performance','google-ads-via-modo','contact-360']
  },
  agency:{
    id:'agency',label:'NexOffice Agência',description:'Back-office para agências pequenas, social medias e publicitários autônomos que atendem várias marcas pelo MODO: contratos, aprovações, relatórios e cobrança mensal.',modules:[...CORE_MODULES,'agency-pack'],
    terminology:{contact:'Cliente / marca',deal:'Proposta / contrato',appointment:'Reunião / entrega',receivable:'Fee a receber'},
    recommendedIntegrations:['modo','docwallet','nextgen','smartbots','staff','taxagent'],
    domainOwner:'modo',excludedObjects:['conteúdo e criativos canônicos do MODO','credenciais de redes sociais do cliente'],privacy:{sensitiveDomainData:false},plannedCapabilities:['modo-brand-link','approval-links','monthly-report-from-modo','recurring-pix','contact-360']
  },
  education:{
    id:'education',label:'NexOffice Educação',description:'Gestão para professores particulares, tutores e pequenas escolas: alunos, aulas, reposições e mensalidades.',modules:[...CORE_MODULES,'education-pack'],
    terminology:{contact:'Responsável / aluno',deal:'Matrícula / proposta',appointment:'Aula',receivable:'Mensalidade'},
    recommendedIntegrations:['mindsteps','nextgen','smartbots','docwallet','staff','taxagent'],
    domainOwner:'mindsteps',excludedObjects:['desempenho pedagógico detalhado de menores','dados escolares sensíveis'],privacy:{sensitiveDomainData:true,minorsAdministrativeOnly:true},plannedCapabilities:['lesson-attendance','parent-report','recurring-pix','contact-360']
  },
  compliance:{
    id:'compliance',label:'NexOffice Compliance',description:'Operação para consultorias de SST, RH e NR-1: empresas atendidas, projetos, plano de ação, evidências e cobrança.',modules:[...CORE_MODULES,'compliance-pack'],
    terminology:{contact:'Empresa cliente',deal:'Projeto / proposta',appointment:'Visita / entrevista',receivable:'Parcela do projeto'},
    recommendedIntegrations:['nr1check','docwallet','nextgen','smartbots','staff','taxagent'],
    domainOwner:'nr1check',excludedObjects:['respostas individuais de colaboradores','dados de saúde de colaboradores'],privacy:{sensitiveDomainData:true,aggregateOnlyFromBridge:true},plannedCapabilities:['nr1check-project-link','action-plan-evidence','renewal-alerts','contact-360']
  },
  advisory:{
    id:'advisory',label:'NexOffice Assessoria',description:'Rotina de relacionamento para assessores e escritórios de investimento conectados ao F-Insight: clientes, revisões, perfil e documentos.',modules:[...CORE_MODULES,'advisory-pack'],
    terminology:{contact:'Cliente',deal:'Captação / proposta',appointment:'Reunião de revisão',receivable:'Fee / honorário'},
    recommendedIntegrations:['f-insight','docwallet','smartbots','staff','nextgen'],
    domainOwner:'f-insight',excludedObjects:['posição detalhada de carteira','recomendação de investimento'],privacy:{sensitiveDomainData:true},plannedCapabilities:['review-cadence','suitability-expiry','f-insight-portfolio-link','contact-360']
  }
};

export function verticalPack(id:string){return VERTICAL_PACKS[id as VerticalPackId]||VERTICAL_PACKS.general}