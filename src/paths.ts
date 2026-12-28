import {unpack,type Label} from './controls';
import {origin as practice} from './steps';

export type Path={version:1;origin:string;buttons:Label[]};
export type Saved=Path & {id:string};
const prefix='stepora.buttons.v1:';
const recent=(site:string)=>'stepora.latest:'+site;
const key=(path:Path)=>prefix+path.origin+'|'+path.buttons.join('|');
export function validatePath(value:unknown):Path|null{
  if(!value || typeof value!=='object')return null;
  const origin=(value as Partial<Path>).origin;
  if(typeof origin!=='string'||origin.length>1024)return null;
  try{
    const url=new URL(origin);
    if(url.origin!==origin || (url.protocol!=='https:' && origin!==practice))return null;
  }catch{return null}
  const buttons=unpack(value,origin);
  return buttons.length?{origin,version:1,buttons}:null;
}
export async function paths(site?:string):Promise<Saved[]>{
  const data=await chrome.storage.local.get(null);
  const items:Saved[]=[];
  for(const [id,value] of Object.entries(data)){
    if(!id.startsWith(prefix))continue;
    const path=validatePath(value);
    if(!path || (site && site!==path.origin))continue;
    if(id===prefix+path.origin || id===key(path))items.push({...path,id});
  }
  return items.sort((a,b)=>Number(data[recent(b.origin)]===b.id)-Number(data[recent(a.origin)]===a.id));
}
export async function savePath(value:unknown){
  const path=validatePath(value);
  if(!path)throw Error('Invalid path');
  const existing=(await paths(path.origin)).find(p=>key(p)===key(path));
  const id=existing?.id??key(path);
  await chrome.storage.local.set({[id]:path,[recent(path.origin)]:id});
  return {...path,id};
}
export async function deletePath(id:string){
  const path=(await paths()).find(p=>p.id===id);
  if(!path)return;
  const pointer=recent(path.origin);
  // A stale pointer after simultaneous writes is harmless. It never selects a missing path.
  const data=await chrome.storage.local.get(pointer);
  await chrome.storage.local.remove(data[pointer]===id?[id,pointer]:[id]);
}
