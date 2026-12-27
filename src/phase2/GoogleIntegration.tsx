import { useEffect, useState, type FormEvent } from 'react';
import { exportSettings, type NexusData } from './store';

type Service = 'calendar' | 'drive';
type GoogleEvent = { id:string; summary?:string; start?:{dateTime?:string;date?:string}; htmlLink?:string };
type GoogleFile = { id:string; name:string; webViewLink?:string; createdTime?:string };

async function request<T>(path:string, body?:unknown):Promise<T> {
  const response = await fetch(`/api/google/${path}`, { credentials:'same-origin',
    ...(body === undefined ? {} : { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body) }) });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || `Erro HTTP ${response.status}`);
  return data as T;
}

export function GoogleIntegration({service,data}:{service:Service;data:NexusData}) {
  const [configured,setConfigured] = useState(false);
  const [connected,setConnected] = useState(false);
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState('');
  const [events,setEvents] = useState<GoogleEvent[]>([]);
  const [files,setFiles] = useState<GoogleFile[]>([]);
  const [title,setTitle] = useState('');
  const [start,setStart] = useState('');
  const [end,setEnd] = useState('');
  useEffect(() => {
    let alive=true;
    const outcome=new URLSearchParams(location.search).get('google');
    if (outcome && outcome !== 'connected') setMessage({denied:'Autorização recusada.',state_error:'Sessão de autorização expirada. Tente conectar novamente.',code_error:'O Google não retornou um código de autorização.',token_error:'Falha ao concluir a autorização. Confira as credenciais e o URI de redirecionamento.'}[outcome] || 'Falha na autorização Google.');
    request<{configured:boolean;connected:boolean}>('status').then(result=>{
      if (!alive) return;
      setConfigured(result.configured); setConnected(result.connected);
    }).catch(()=>{if(alive)setMessage('Servidor Google indisponível.');});
    return ()=>{alive=false;};
  },[]);
  const run=async(fn:()=>Promise<void>)=>{setBusy(true);setMessage('');try{await fn();}catch(e){setMessage(e instanceof Error?e.message:'Falha na integração.');}finally{setBusy(false);}};
  const load=()=>run(async()=>{
    if(service==='calendar') {
      const result=await request<{events:GoogleEvent[]}>('calendar/events');
      setEvents(result.events); setMessage(`${result.events.length} evento(s) carregado(s) do Google Calendar.`);
    } else {
      const result=await request<{files:GoogleFile[]}>('drive/files');
      setFiles(result.files); setMessage(`${result.files.length} arquivo(s) disponíveis para o NEXUS no Drive.`);
    }
  });
  const create=async(e:FormEvent)=>{e.preventDefault();await run(async()=>{
    await request('calendar/events',{title,start:new Date(start).toISOString(),end:new Date(end).toISOString()});
    setTitle('');setStart('');setEnd('');
    const result=await request<{events:GoogleEvent[]}>('calendar/events');
    setEvents(result.events);setMessage('Evento criado no Google Calendar.');
  });};
  const backup=()=>run(async()=>{
    const result=await request<{file:GoogleFile}>('drive/backup',{backup:JSON.parse(exportSettings(data))});
    setMessage(`Backup salvo no Drive: ${result.file.name}`);
    const list=await request<{files:GoogleFile[]}>('drive/files');setFiles(list.files);
  });
  const disconnect=()=>run(async()=>{
    await request('disconnect',{});setConnected(false);setEvents([]);setFiles([]);setMessage('Conta desconectada.');
  });
  return <div className="nx-google">
    <strong>{service==='calendar'?'Google Calendar':'Google Drive'}</strong>
    <small>{connected?'Conectado nesta sessão':configured?'Pronto para conectar':'Credenciais pendentes no servidor'}</small>
    {configured&&!connected&&<button className="nx-primary" onClick={()=>location.assign('/api/google/start')}>Conectar conta Google</button>}
    {connected&&<div className="nx-actions"><button onClick={load} disabled={busy}>{service==='calendar'?'Carregar eventos':'Ver arquivos'}</button><button onClick={disconnect} disabled={busy}>Desconectar</button></div>}
    {!configured&&<p>Configure o ID e o segredo do cliente OAuth no servidor para ativar esta conexão.</p>}
    {connected&&service==='calendar'&&<>
      <form className="nx-form" onSubmit={create}>
        <h3>Novo evento no Google Calendar</h3>
        <label>Título<input required maxLength={180} value={title} onChange={e=>setTitle(e.target.value)}/></label>
        <label>Início<input required type="datetime-local" value={start} onChange={e=>setStart(e.target.value)}/></label>
        <label>Fim<input required type="datetime-local" min={start} value={end} onChange={e=>setEnd(e.target.value)}/></label>
        <button className="nx-primary" disabled={busy}>Criar evento</button>
      </form>
      <div className="nx-list">{events.map(event=><div className="nx-record" key={event.id}><strong>{event.summary||'Sem título'}</strong><small>{event.start?.dateTime?new Date(event.start.dateTime).toLocaleString('pt-BR'):event.start?.date||''}</small>{event.htmlLink&&<a href={event.htmlLink} target="_blank" rel="noopener noreferrer">Abrir no Calendar</a>}</div>)}</div>
    </>}
    {connected&&service==='drive'&&<>
      <p>Salve os registros e configurações locais como JSON no Drive. Arquivos anexados no navegador não entram neste backup.</p>
      <button className="nx-primary" onClick={backup} disabled={busy}>Salvar backup no Drive</button>
      <div className="nx-list">{files.map(file=><div className="nx-record" key={file.id}><strong>{file.name}</strong><small>{file.createdTime?new Date(file.createdTime).toLocaleString('pt-BR'):''}</small>{file.webViewLink&&<a href={file.webViewLink} target="_blank" rel="noopener noreferrer">Abrir no Drive</a>}</div>)}</div>
    </>}
    {message&&<p role="status">{message}</p>}
  </div>;
}
