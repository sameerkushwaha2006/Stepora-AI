import {checked} from './checkpoint';

const lifetime=15*60*1000;
const slot=(tabId:number)=>'stepora-progress:'+tabId;
let pending=Promise.resolve();

// Serialize writes so a navigation cannot overtake a checkpoint or a discard.
function enqueue(task:()=>Promise<void>){
  pending=pending.then(task).catch(()=>{});
}

chrome.tabs.onRemoved.addListener(id=>enqueue(()=>chrome.storage.session.remove(slot(id))));
chrome.runtime.onMessage.addListener((request,sender,respond)=>{
  const tabId=sender.tab?.id;
  const origin=sender.origin;
  if(request?.channel!=='stepora-progress' || sender.id!==chrome.runtime.id ||
    sender.frameId!==0 || tabId===undefined || !origin ||
    !(origin.startsWith('https://') || origin==='http://127.0.0.1:4173')) return false;

  enqueue(async()=>{
    const key=slot(tabId);
    try {
      if(request.action==='write'){
        const value=checked(request.value,origin);
        if(!value) throw Error();
        await chrome.storage.session.set({[key]:{origin,value,expires:Date.now()+lifetime}});
        respond({ok:true});
        return;
      }
      const state=(await chrome.storage.session.get(key))[key] as
        {origin:string;expires:number;value:unknown}|undefined;
      if(state && (state.origin!==origin || !(state.expires>Date.now()) || request.action==='clear')){
        await chrome.storage.session.remove(key);
        respond({ok:true});
        return;
      }
      respond({ok:true,value:checked(state?.value,origin)});
    } catch {
      respond({ok:false});
    }
  });
  return true;
});
