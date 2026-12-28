import {paths} from './paths';
import {checked} from './checkpoint';
import type {Language} from './steps';

export const queueKey=(id:number)=>'stepora-queue:'+id;
export const limit=5;
const lifetime=15*60*1000;
export type Queue={ids:string[],lang:Language,expires:number};
export type Command='list'|'add'|'remove'|'up'|'clear'|'prepare';

export async function readQueue(tab:number){
  const key=queueKey(tab);
  const data=(await chrome.storage.session.get(key))[key] as Queue|undefined;
  if(data && Array.isArray(data.ids) && data.ids.length<=limit &&
    data.ids.every(id=>typeof id==='string') && new Set(data.ids).size===data.ids.length &&
    ['hi','bn','en'].includes(data.lang) && data.expires>Date.now())return data;
  if(data)await chrome.storage.session.remove(key);
  return {ids:[],lang:'en',expires:0} as Queue;
}

// Only the extension popup can request this operation. The worker serializes
// queue changes with checkpoint writes. Never send the queue to the page panel.
export async function queueCommand(request:{tab:number,action:Command,id?:string,lang?:Language},progressKey:string){
  const {tab,action,id,lang}=request;
  const active=async()=>{
    const [current]=await chrome.tabs.query({active:true,currentWindow:true});
    if(current?.id!==tab)throw Error('Tab changed');
    return new URL(current.url??'');
  };
  await active();
  const queue=await readQueue(tab);
  const key=queueKey(tab);
  const {ids}=queue;
  const index=id?ids.indexOf(id):-1;
  if(action==='list')return queue;
  if(action==='clear'){
    await chrome.storage.session.remove(key);
    return {...queue,ids:[],expires:0};
  }
  if(action==='remove' && index>=0)ids.splice(index,1);
  else if(action==='up' && index>0)[ids[index-1],ids[index]]=[ids[index],ids[index-1]];
  else if(action==='add' && id && index<0 && ids.length<limit){
    if(!(await paths()).some(p=>p.id===id))throw Error('Missing guide');
    ids.push(id);
  }else if(action==='prepare' && id && index===0 && lang && ['en','hi','bn'].includes(lang)){
    const guide=(await paths()).find(p=>p.id===id);
    const prior=(await chrome.storage.session.get(progressKey))[progressKey] as {origin:string,expires:number,value:unknown}|undefined;
    const url=await active();
    if(!guide || guide.origin!==url.origin ||
      (url.origin==='http://127.0.0.1:4173' && url.pathname==='/'))throw Error('Wrong site');
    if(prior && prior.expires>Date.now() && checked(prior.value,prior.origin)?.mode!=='done')return {busy:true};
    const expires=Date.now()+lifetime;
    await chrome.storage.session.set({
      [progressKey]:{origin:guide.origin,expires,value:{mode:'play',buttons:guide.buttons,cursor:0,lang}},
      [key]:{ids:ids.slice(1),lang,expires}
    });
    return {ready:true};
  }else throw Error('Invalid queue command');
  queue.expires=Date.now()+lifetime;
  await chrome.storage.session.set({[key]:queue});
  return queue;
}
