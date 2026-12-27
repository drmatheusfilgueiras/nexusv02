import { useEffect, useState } from 'react';
import { deleteSiteFile, getSiteFile, isSiteConnected, setSiteItem, uploadSiteFile } from '../siteSync';

export type ModuleId = 'os'|'core'|'map'|'planning'|'calendar'|'library'|'trajectory'|'memories'|'lab'|'printer'|'microscope'|'telescope'|'cinema'|'audio'|'origo'|'viewer'|'storage'|'lights'|'object'|'resources'|'app';
export type RecordKind = 'project'|'event'|'book'|'milestone'|'memory'|'experiment'|'print'|'sample'|'observation'|'media'|'audio'|'document'|'note';
export type NexusRecord = { id:string; kind:RecordKind; title:string; createdAt:string; updatedAt:string; fields:Record<string,string>; fileId?:string; fileName?:string; fileType?:string; favorite?:boolean };
export type ObjectConfig = { name?:string; description?:string; action?:ModuleId; resourceIds?:string[]; enabled?:boolean; url?:string; launchMode?:'workspace'|'direct' };
export type IntegrationId = 'googleCalendar'|'googleDrive'|'notion'|'origo'|'astronomy'|'audio'|'video'|'scientific';
export type IntegrationConfig = { publicUrl?:string; publicId?:string; note?:string; status:'not_configured'|'configured'|'connected'|'unavailable'|'error'; checkedAt?:string; error?:string };
export type NexusApp = { id:string; name:string; category:string; icon:string; module?:ModuleId; url?:string; method:'internal'|'same_origin'|'official_embed'|'unavailable'; favorite?:boolean };
export type NexusData = { version:2; records:NexusRecord[]; objects:Record<string,ObjectConfig>; integrations:Record<IntegrationId,IntegrationConfig>; apps:NexusApp[]; prefs:{ catName:string; ambientAudioUrl:string; lightScene:string; compactWindows:boolean } };
const KEY='nexus_phase2_local_v2';
const integrationIds:IntegrationId[]=['googleCalendar','googleDrive','notion','origo','astronomy','audio','video','scientific'];
const builtinApps:NexusApp[]=[
  {id:'planning',name:'Planejamento',category:'Produtividade',icon:'▦',module:'planning',method:'internal',favorite:true},
  {id:'calendar',name:'Calendário',category:'Produtividade',icon:'◫',module:'calendar',method:'internal',favorite:true},
  {id:'library',name:'Biblioteca',category:'Pesquisa',icon:'▤',module:'library',method:'internal',favorite:true},
  {id:'origo',name:'ORIGO 3D',category:'Odontologia',icon:'◇',module:'origo',method:'same_origin',favorite:true},
  {id:'viewer',name:'Visualizador 3D',category:'Odontologia',icon:'⬡',module:'viewer',method:'same_origin',favorite:true},
  ...['Notion','Google Drive','Google Docs','Google Sheets','Google Calendar','ChatGPT','GitHub','Canva','PubMed','Google Scholar','SciELO','Zotero'].map((name,i)=>({id:`external-${i}`,name,category:i<5?'Produtividade':'Pesquisa',icon:'◻',method:'unavailable' as const})),
];
export function initialData():NexusData {return {version:2,records:[],objects:{},integrations:Object.fromEntries(integrationIds.map(id=>[id,{status:'not_configured'}])) as Record<IntegrationId,IntegrationConfig>,apps:builtinApps,prefs:{catName:'Gatinho',ambientAudioUrl:'',lightScene:'Trabalho',compactWindows:false}};}
function isRecord(v:unknown):v is NexusRecord {return !!v&&typeof v==='object'&&typeof (v as NexusRecord).id==='string'&&typeof (v as NexusRecord).title==='string'&&typeof (v as NexusRecord).kind==='string'&&typeof (v as NexusRecord).fields==='object';}
function cleanData(raw:unknown):NexusData {const def=initialData();if(!raw||typeof raw!=='object')return def;const v=raw as Partial<NexusData>;return {version:2,records:Array.isArray(v.records)?v.records.filter(isRecord).slice(0,2000):[],objects:v.objects&&typeof v.objects==='object'?v.objects:{},integrations:{...def.integrations,...v.integrations},apps:Array.isArray(v.apps)?v.apps.filter(app=>app&&typeof app.name==='string'&&typeof app.id==='string').slice(0,200):def.apps,prefs:{...def.prefs,...v.prefs}};}
export function useNexusData(){const [data,setData]=useState<NexusData>(()=>{try{return cleanData(JSON.parse(localStorage.getItem(KEY)||'null'));}catch{return initialData();}});useEffect(()=>{try{setSiteItem(KEY,JSON.stringify(data));}catch{console.warn('NEXUS: armazenamento local indisponível');}},[data]);return [data,setData] as const;}
export function objectConfig(id:string):ObjectConfig|undefined {try{return cleanData(JSON.parse(localStorage.getItem(KEY)||'null')).objects[id];}catch{return undefined;}}
export function createRecord(kind:RecordKind,title:string,fields:Record<string,string>,file?:{id:string;name:string;type:string}):NexusRecord {const now=new Date().toISOString();return {id:crypto.randomUUID(),kind,title:title.trim().slice(0,180),createdAt:now,updatedAt:now,fields:Object.fromEntries(Object.entries(fields).map(([key,value])=>[key,String(value).slice(0,5000)])),...(file?{fileId:file.id,fileName:file.name,fileType:file.type}:{})};}
export function safeUrl(value:string){try{const u=new URL(value.trim());return u.protocol==='https:'?u.href:null;}catch{return null;}}
export function sameOriginPath(value:string){try{const u=new URL(value,location.origin);return u.origin===location.origin&&(u.protocol==='https:'||u.protocol==='http:')?u.pathname+u.search:null;}catch{return null;}}
export function exportSettings(data:NexusData){const {records,objects,integrations,apps,prefs}=data;return JSON.stringify({version:2,records:records.map(({fileId,fileName,fileType,...record})=>record),objects,integrations:Object.fromEntries(Object.entries(integrations).map(([id,config])=>[id,{publicUrl:config.publicUrl,publicId:config.publicId,note:config.note,status:config.status==='connected'?'configured':config.status}])),apps,prefs},null,2);}
export function importSettings(text:string){const parsed=JSON.parse(text) as unknown;if(!parsed||typeof parsed!=='object'||(parsed as {version?:number}).version!==2)throw new Error('Arquivo de backup incompatível.');if(text.length>2_000_000)throw new Error('Backup muito grande.');return cleanData(parsed);}

const DB_NAME='nexus_phase2_files';
async function openDb():Promise<IDBDatabase>{return new Promise((resolve,reject)=>{const req=indexedDB.open(DB_NAME,1);req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('files'))req.result.createObjectStore('files');};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});}
export async function putFile(file:File){
  if(file.size>25_000_000)throw new Error('Arquivo acima de 25 MB.');
  const allowed=/^(image\/|audio\/|video\/|application\/pdf|model\/)/.test(file.type)||/\.(stl|ply|glb|gltf|obj|pdf)$/i.test(file.name);
  if(!allowed)throw new Error('Formato de arquivo não permitido.');
  if(isSiteConnected())return uploadSiteFile(file);
  const db=await openDb(),id=crypto.randomUUID();
  await new Promise<void>((resolve,reject)=>{const req=db.transaction('files','readwrite').objectStore('files').put(file,id);req.onsuccess=()=>resolve();req.onerror=()=>reject(req.error);});
  db.close();return {id,name:file.name.slice(0,180),type:file.type||'application/octet-stream'};
}
export async function getFile(id:string):Promise<Blob|null>{
  if(isSiteConnected()){const remote=await getSiteFile(id);if(remote)return remote;}
  const db=await openDb();const result=await new Promise<Blob|null>((resolve,reject)=>{const req=db.transaction('files','readonly').objectStore('files').get(id);req.onsuccess=()=>resolve(req.result||null);req.onerror=()=>reject(req.error);});db.close();return result;
}
export async function deleteFile(id:string){
  if(isSiteConnected())await deleteSiteFile(id);
  const db=await openDb();await new Promise<void>((resolve,reject)=>{const req=db.transaction('files','readwrite').objectStore('files').delete(id);req.onsuccess=()=>resolve();req.onerror=()=>reject(req.error);});db.close();
}
