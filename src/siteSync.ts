const PREFIX = 'nexus_';
const API = '/api/google/nexus';
const ACCOUNT_KEY = 'site_sync_account';
const PENDING_KEY = 'site_sync_pending';
let connected = false;
let status: 'local' | 'synced' | 'saving' | 'error' = 'local';
let pending: Record<string,string> = {};
let timer: number | undefined;
let saving = false;

export function siteSyncStatus() { return status; }
export function isSiteConnected() { return connected; }
function setStatus(next:typeof status) {
  status=next;
  window.dispatchEvent(new CustomEvent('nexus-site-sync', {detail:next}));
}
async function json<T>(path:string, body?:unknown):Promise<T> {
  const response=await fetch(API+path, {credentials:'same-origin',
    ...(body===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})});
  const result=await response.json();
  if(!response.ok)throw new Error(result.error||`HTTP ${response.status}`);
  return result as T;
}
function localKeys():Record<string,string> {
  const keys:Record<string,string>={};
  for(let i=0;i<localStorage.length;i++) {
    const key=localStorage.key(i);
    if(key?.startsWith(PREFIX)) {
      const value=localStorage.getItem(key);
      if(value!==null)keys[key]=value;
    }
  }
  return keys;
}
function dirtyKeys():Record<string,string> {
  try {const data=JSON.parse(localStorage.getItem(PENDING_KEY)||'{}');return data&&typeof data==='object'?data:{};}
  catch{return {};}
}
async function migrateFiles() {
  if(!('indexedDB' in window))return;
  const db=await new Promise<IDBDatabase>((resolve,reject)=>{
    const req=indexedDB.open('nexus_phase2_files',1);
    req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('files'))req.result.createObjectStore('files');};
    req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
  });
  try {
    const entries=await new Promise<Array<[string,Blob]>>((resolve,reject)=>{
      const result:Array<[string,Blob]>=[];
      const req=db.transaction('files','readonly').objectStore('files').openCursor();
      req.onsuccess=()=>{const cursor=req.result;if(cursor){if(cursor.value instanceof Blob)result.push([String(cursor.key),cursor.value]);cursor.continue();}else resolve(result);};
      req.onerror=()=>reject(req.error);
    });
    for(const [id,blob] of entries) await uploadSiteFile(blob,id);
  } finally {db.close();}
}
export async function bootstrapSiteSync() {
  try {
    const auth=await fetch('/api/google/status',{credentials:'same-origin'}).then(r=>r.json()) as {connected:boolean;account_id?:string};
    if(!auth.connected)return;
    if(!auth.account_id)throw new Error('Identidade Google ausente.');
    const priorAccount=localStorage.getItem(ACCOUNT_KEY);
    const dirty=priorAccount===auth.account_id?dirtyKeys():{};
    if(priorAccount && priorAccount!==auth.account_id)clearSiteCache();
    const remote=await json<{keys:Record<string,string>}>('/data');
    connected=true;
    const keys=remote.keys||{};
    if(Object.keys(keys).length===0) {
      await migrateFiles();
      const current=localKeys();
      if(Object.keys(current).length)await json('/data',{changes:current});
    } else {
      clearSiteCache();
      for(const [key,value] of Object.entries(keys))if(key.startsWith(PREFIX)&&typeof value==='string')localStorage.setItem(key,value);
      for(const [key,value] of Object.entries(dirty))if(key.startsWith(PREFIX)&&typeof value==='string')localStorage.setItem(key,value);
      if(Object.keys(dirty).length)await json('/data',{changes:dirty});
    }
    localStorage.setItem(ACCOUNT_KEY,auth.account_id);
    localStorage.removeItem(PENDING_KEY);
    setStatus('synced');
  } catch(e) {
    connected=false;
    setStatus('error');
    console.error('NEXUS: falha ao carregar dados do servidor',e);
  }
}
export function clearSiteCache() {
  for(const key of Object.keys(localKeys()))localStorage.removeItem(key);
  localStorage.removeItem(PENDING_KEY);
}
async function flush() {
  if(!connected||saving||Object.keys(pending).length===0)return;
  saving=true;setStatus('saving');
  const changes=pending;pending={};
  try {
    await json('/data',{changes});
    const dirty=dirtyKeys();
    for(const [key,value] of Object.entries(changes))if(dirty[key]===value)delete dirty[key];
    if(Object.keys(dirty).length)localStorage.setItem(PENDING_KEY,JSON.stringify(dirty));
    else localStorage.removeItem(PENDING_KEY);
    setStatus('synced');
  }
  catch(e){pending={...changes,...pending};setStatus('error');console.error('NEXUS: falha ao salvar dados no servidor',e);}
  finally {saving=false;if(Object.keys(pending).length)timer=window.setTimeout(flush,3000);}
}
export async function flushSiteSync() { await flush(); }
export function scheduleSiteSync(key:string) {
  if(!connected||!key.startsWith(PREFIX))return;
  const value=localStorage.getItem(key);
  if(value===null)return;
  pending[key]=value;
  setStatus('saving');
  if(timer)window.clearTimeout(timer);
  timer=window.setTimeout(flush,350);
}
export function setSiteItem(key:string,value:string) {
  localStorage.setItem(key,value);
  if(key.startsWith(PREFIX))localStorage.setItem(PENDING_KEY,JSON.stringify({...dirtyKeys(),[key]:value}));
  scheduleSiteSync(key);
}
export async function uploadSiteFile(file:Blob,id?:string) {
  const form=new FormData();form.append('file',file,file instanceof File?file.name:'arquivo.pdf');if(id)form.append('id',id);
  const response=await fetch(API+'/file',{method:'POST',credentials:'same-origin',body:form});
  const result=await response.json();
  if(!response.ok)throw new Error(result.error||'Falha ao enviar arquivo.');
  return result as {id:string;name:string;type:string};
}
export async function getSiteFile(id:string):Promise<Blob|null> {
  const response=await fetch(`${API}/file?id=${encodeURIComponent(id)}`,{credentials:'same-origin'});
  if(response.status===404)return null;
  if(!response.ok)throw new Error(`Falha ao buscar arquivo: ${response.status}`);
  return response.blob();
}
export async function deleteSiteFile(id:string) {
  const response=await fetch(`${API}/file?id=${encodeURIComponent(id)}`,{method:'DELETE',credentials:'same-origin'});
  if(!response.ok)throw new Error(`Falha ao remover arquivo: ${response.status}`);
}
