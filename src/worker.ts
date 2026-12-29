import {queueKey,queueCommand} from './queue';
import {checked} from './checkpoint';

const lifetime=15*60*1000;
const slot=(tabId:number)=>'stepora-progress:'+tabId;
const followSlot=(tabId:number)=>'stepora-follow:'+tabId;
type Follow={origin:string,expires:number};
let pending=Promise.resolve();

// Serialize writes so a navigation cannot overtake a checkpoint or a discard.
function enqueue(task:()=>Promise<void>){
  pending=pending.then(task).catch(()=>{});
}

chrome.tabs.onRemoved.addListener(id=>enqueue(async()=>{
  await chrome.storage.session.remove(slot(id));
  await chrome.storage.session.remove(queueKey(id));
  await chrome.storage.session.remove(followSlot(id));
}));
// Reattach only after an explicit popup opt-in, in that tab and origin, while
// Chrome still grants activeTab access. No global content-script registration.
chrome.tabs.onUpdated?.addListener((id,change,tab)=>{
  if(change.status!=='complete')return;
  enqueue(async()=>{
    const key=followSlot(id);
    const follow=(await chrome.storage.session.get(key))[key] as Follow|undefined;
    if(!follow)return;
    const url=(()=>{try{return new URL(tab.url??'')}catch{return null}})();
    if(!url || url.origin!==follow.origin || follow.expires<=Date.now() ||
      (url.origin==='http://127.0.0.1:4173' && url.pathname==='/')){
      await chrome.storage.session.remove(key);
      return;
    }
    // Guard against navigation racing the tab event. Inject into the checked
    // document only; a stale document ID cannot target a later page.
    try{
      const [proof]=await chrome.scripting.executeScript({
        target:{tabId:id},func:(origin:string)=>location.origin===origin &&
          !(origin==='http://127.0.0.1:4173'&&location.pathname==='/'),args:[follow.origin]
      });
      if(proof?.result!==true || !proof.documentId)return;
      await chrome.scripting.executeScript({target:{tabId:id,documentIds:[proof.documentId]},files:['site.js']});
    }catch{
      // Browser restrictions or revoked temporary access: stop following.
      await chrome.storage.session.remove(key);
    }
  });
});
chrome.runtime.onMessage.addListener((request,sender,respond)=>{
  if(request?.channel==='stepora-follow'){
    if(sender.id!==chrome.runtime.id || sender.url!==chrome.runtime.getURL('popup.html') ||
      !Number.isInteger(request.tab) || request.tab<0)return false;
    enqueue(async()=>{
      try{
        const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
        const url=new URL(tab?.url??'');
        if(tab?.id!==request.tab || url.origin!==request.origin ||
          !(url.protocol==='https:'||url.origin==='http://127.0.0.1:4173') ||
          (url.origin==='http://127.0.0.1:4173'&&url.pathname==='/'))throw Error();
        if(request.action==='enable')await chrome.storage.session.set({[followSlot(request.tab)]:{origin:url.origin,expires:Date.now()+lifetime}});
        else if(request.action==='disable')await chrome.storage.session.remove(followSlot(request.tab));
        else throw Error();
        respond({ok:true});
      }catch{respond({ok:false})}
    });
    return true;
  }
  if(request?.channel==='stepora-queue'){
    if(sender.id!==chrome.runtime.id || sender.url!==chrome.runtime.getURL('popup.html') ||
      !Number.isInteger(request.tab) || request.tab<0)return false;
    enqueue(async()=>{
      try{respond({ok:true,result:await queueCommand(request,slot(request.tab))})}
      catch{respond({ok:false})}
    });
    return true;
  }
  const tabId=sender.tab?.id;
  const origin=sender.origin;
  if(request?.channel!=='stepora-progress' || sender.id!==chrome.runtime.id ||
    sender.frameId!==0 || tabId===undefined || !origin ||
    !(origin.startsWith('https://') || origin==='http://127.0.0.1:4173')) return false;

  enqueue(async()=>{
    const key=slot(tabId);
    try {
      if(request.action==='close'){
        await chrome.storage.session.remove(followSlot(tabId));
        await chrome.storage.session.remove(key);
        respond({ok:true});
        return;
      }
      if(request.action==='write'||request.action==='pause'){
        const value=checked(request.value,origin);
        if(!value) throw Error();
        // Bind activity to the existing opt-in window. A new opt-in must
        // never silently activate an older draft, paused guide or queue item.
        const state={origin,value,expires:Date.now()+lifetime};
        if(request.action==='write'&&['record','play','try'].includes(value.mode)){
          const followKey=followSlot(tabId);
          const follow=(await chrome.storage.session.get(followKey))[followKey] as Follow|undefined;
          if(follow?.origin===origin&&follow.expires>Date.now()){
            await chrome.storage.session.set({[key]:{...state,followUntil:follow.expires}});
            respond({ok:true});
            return;
          }
        }
        await chrome.storage.session.set({[key]:state});
        respond({ok:true});
        return;
      }
      const state=(await chrome.storage.session.get(key))[key] as
        {origin:string;expires:number;value:unknown;followUntil?:number}|undefined;
      if(state && (state.origin!==origin || !(state.expires>Date.now()) || request.action==='clear')){
        await chrome.storage.session.remove(key);
        respond({ok:true});
        return;
      }
      const value=checked(state?.value,origin);
      if(request.action==='read'&&value&&state?.followUntil&&state.followUntil>Date.now()&&
         ['record','play','try'].includes(value.mode)){
        const followKey=followSlot(tabId);
        const follow=(await chrome.storage.session.get(followKey))[followKey] as Follow|undefined;
        if(follow?.origin===origin&&follow.expires===state.followUntil&&follow.expires>Date.now()){
          respond({ok:true,value,continuing:true});
          return;
        }
      }
      respond({ok:true,value});
    } catch {
      respond({ok:false});
    }
  });
  return true;
});
