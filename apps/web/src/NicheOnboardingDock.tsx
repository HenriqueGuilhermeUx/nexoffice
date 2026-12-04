import {useEffect,useState} from 'react';
import {api,patch,post,session} from './api';
import './niche-onboarding.css';

type NicheTask={id:string;key:string;title:string;status:string;dueAt?:string;target?:string|null};
type NicheState={
  workspace:{id:string;name:string;vertical:string};
  pack:{id:string;label:string;description:string;domainOwner?:string|null;recommendedIntegrations:string[]};
  kit:{headline:string;promise:string;firstWin:{title:string;description:string;steps:string[]};comingSoon:string[]};
  seeded:boolean;progress:{done:number;total:number;percent:number};
  tasks:NicheTask[];modules:Array<{key:string;name:string|null;active:boolean}>;
  linkedProducts:Array<{product:string}>;
};

const productLabel:Record<string,string>={nexjud:'NexJud',sindcopilot:'SindCopilot',mydatamed:'MyDataMed','health-wallet':'Health Wallet',modo:'MODO',mindsteps:'MindSteps',nr1check:'NR1Check',mindcompliance:'MindCompliance','f-insight':'F-Insight',smartbots:'SmartBots',docwallet:'DocWallet',taxagent:'TaxAgent',nextgen:'NextGen',staff:'Staff'};
const dismissKey=(workspace:string)=>`nexoffice.niche-onboarding.hidden:${workspace}`;

/** Day-one card: the niche kit the workspace received from its product (or can activate). */
export default function NicheOnboardingDock(){
  const [state,setState]=useState<NicheState|null>(null);
  const [open,setOpen]=useState(true);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [hidden,setHidden]=useState(false);
  const [sessionKey,setSessionKey]=useState(()=>`${session.token()}|${session.workspace()}`);

  useEffect(()=>{const timer=setInterval(()=>{const next=`${session.token()}|${session.workspace()}`;setSessionKey(prev=>prev===next?prev:next)},800);return()=>clearInterval(timer)},[]);
  useEffect(()=>{
    const workspace=session.workspace();
    if(!session.token()||!workspace){setState(null);return}
    try{setHidden(localStorage.getItem(dismissKey(workspace))==='1')}catch{setHidden(false)}
    let disposed=false;
    api<NicheState>('/v1/workspace/niche-onboarding').then(data=>{if(!disposed)setState(data)}).catch(()=>{if(!disposed)setState(null)});
    return()=>{disposed=true};
  },[sessionKey]);

  if(!state||hidden)return null;
  const isNiche=state.pack.id!=='general'||state.seeded;
  if(!isNiche||(state.seeded&&state.progress.total>0&&state.progress.done>=state.progress.total))return null;

  async function activate(){setBusy(true);setError('');try{setState(await post<NicheState>('/v1/workspace/niche-onboarding/activate',{}))}catch(e:any){setError(e?.message||'Não foi possível ativar o kit agora.')}finally{setBusy(false)}}
  async function toggle(task:NicheTask){setBusy(true);setError('');try{await patch(`/v1/tasks/${task.id}`,{status:task.status==='done'?'todo':'done'});setState(await api<NicheState>('/v1/workspace/niche-onboarding'))}catch(e:any){setError(e?.message||'Não foi possível atualizar a tarefa.')}finally{setBusy(false)}}
  function dismiss(){try{localStorage.setItem(dismissKey(state!.workspace.id),'1')}catch{}setHidden(true)}

  const linked=state.linkedProducts.map(p=>productLabel[p.product]||p.product);
  if(!open)return <button className="nicheDockPill" onClick={()=>setOpen(true)}><b>{state.pack.label}</b><span>{state.seeded?`${state.progress.done}/${state.progress.total}`:'Kit disponível'}</span></button>;

  return <aside className="nicheDock" aria-label="Primeiros passos do seu nicho">
    <header><div><small>{state.pack.label}{linked.length?` · conectado ao ${linked.join(', ')}`:''}</small><h3>{state.kit.headline}</h3></div><div className="nicheDockHeadActions"><button title="Minimizar" onClick={()=>setOpen(false)}>–</button><button title="Não mostrar mais" onClick={dismiss}>×</button></div></header>
    <p className="nicheDockPromise">{state.kit.promise}</p>
    {state.seeded?<>
      <div className="nicheDockProgress"><div style={{width:`${state.progress.percent}%`}}/></div>
      <small className="nicheDockCount">{state.progress.done} de {state.progress.total} passos concluídos</small>
      <ul className="nicheDockTasks">{state.tasks.map(task=><li key={task.id} className={task.status==='done'?'done':''}><label><input type="checkbox" checked={task.status==='done'} disabled={busy} onChange={()=>toggle(task)}/><span>{task.title}</span></label></li>)}</ul>
    </>:<div className="nicheDockActivate"><p>Ative o kit para receber os módulos e os primeiros passos pensados para o seu tipo de negócio.</p><button className="primary" disabled={busy} onClick={activate}>{busy?'Ativando…':'Ativar kit do meu negócio'}</button></div>}
    <div className="nicheDockWin"><b>Primeira vitória: {state.kit.firstWin.title}</b><ol>{state.kit.firstWin.steps.map(step=><li key={step}>{step}</li>)}</ol></div>
    {state.modules.some(m=>m.active)&&<div className="nicheDockModules">{state.modules.filter(m=>m.active).map(m=><span key={m.key}>{m.name||m.key}</span>)}</div>}
    {state.kit.comingSoon.length>0&&<small className="nicheDockSoon">Em breve: {state.kit.comingSoon.join(' · ')}</small>}
    {error&&<small className="nicheDockError">{error}</small>}
  </aside>;
}
