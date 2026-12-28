import {display} from './semantic';
import {paths} from './paths';

const siteName=document.querySelector('#site')!;
const summary=document.querySelector('#summary')!;
async function describeTab(){
  try{
    const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
    const url=new URL(tab.url ?? '');
    const local=url.origin==='http://127.0.0.1:4173';
    if(!local && url.protocol!=='https:'){
      summary.textContent='Choose an HTTPS page or the practice portal.';
      return;
    }
    siteName.textContent=url.host;
    if(local && url.pathname==='/'){
      summary.textContent='The scholarship guide is built into this demo.';
      return;
    }
    const count=(await paths(url.origin)).length;
    summary.textContent=count===0?'No button guides here yet':
      count===1?'1 saved button guide':count+' saved button guides';
  }catch{
    summary.textContent='Guide count unavailable';
  }
}
void describeTab();
const openButton = document.querySelector('button')!;
const statusLine = document.querySelector('small')!;
openButton.addEventListener('click',async()=>{
  openButton.disabled=true;
  try {
    const [tab] = await chrome.tabs.query({active:true,currentWindow:true});
    const url = new URL(tab.url ?? '');
    if (!tab.id || !(url.protocol==='https:' || url.origin==='http://127.0.0.1:4173')) {
      statusLine.textContent='Choose a regular HTTPS page or the Stepora practice portal.';
      return;
    }
    if (url.origin==='http://127.0.0.1:4173' && url.pathname==='/') {
      statusLine.textContent='The scholarship page already has its own guide. Use /practice for the button recorder.';
      return;
    }
    await chrome.scripting.executeScript({target:{tabId:tab.id},files:['site.js']});
    if(document.querySelector<HTMLInputElement>('#follow')?.checked){
      const reply=await chrome.runtime.sendMessage({channel:'stepora-follow',action:'enable',tab:tab.id,origin:url.origin});
      if(!reply?.ok){
        statusLine.textContent='Panel open. Could not enable keep-open; reopen after navigation.';
        return;
      }
    }
    window.close();
  } catch {
    statusLine.textContent='Chrome could not open Stepora here. Try a regular website in a fresh tab.';
  } finally {openButton.disabled=false;}
});
document.querySelector('#library')!.addEventListener('click',()=>void chrome.runtime.openOptionsPage());

import type {Command,Queue} from './queue';
import type {Saved} from './paths';

async function setupQueue(){
  const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
  if(!tab?.id || !tab.url)return;
  const url=new URL(tab.url);
  if(url.protocol!=='https:' && url.origin!=='http://127.0.0.1:4173')return;
  const panel=document.querySelector<HTMLDetailsElement>('#queue')!;
  const button=(id:string)=>document.querySelector<HTMLButtonElement>('#'+id)!;
  const select=document.querySelector<HTMLSelectElement>('#choice')!;
  const language=document.querySelector<HTMLSelectElement>('#language')!;
  const feedback=document.querySelector('#feedback')!;
  const list=document.querySelector('#queue-list')!;
  const describe=(guide:Saved)=>guide.origin+' · '+guide.buttons.map(s=>display(s)).join(' → ');
  async function askPanel(action:'probe'|'refresh'){
    try{
      return await chrome.tabs.sendMessage(tab.id!,{channel:'stepora-panel',action,origin:url.origin},{frameId:0});
    }catch{return undefined} // A tab without an injected panel has no receiver.
  }
  let busy=false;
  async function run(action:Command,id?:string){
    if(busy)return;
    busy=true;
    feedback.textContent='';
    try{
      if(action==='prepare' && (await askPanel('probe'))?.available===false){
        feedback.textContent='Finish or discard the current activity in the Stepora panel first.';
        return;
      }
      const reply=await chrome.runtime.sendMessage({channel:'stepora-queue',action,id,tab:tab.id,lang:language.value});
      if(!reply?.ok)throw Error();
      if(reply.result.busy){
        feedback.textContent='Finish or discard the active guide or draft in this tab first.';
        return;
      }
      if(reply.result.ready){
        document.querySelector<HTMLElement>('#launch')!.hidden=true;
        list.replaceChildren();
        select.hidden=button('add').hidden=true;
        panel.querySelector('summary')!.textContent='Queued guide ready';
        panel.open=false;
        const refreshed=await askPanel('refresh');
        statusLine.textContent=feedback.textContent=refreshed?.available?
          'Ready. Close this popup and choose Resume guide in the page panel.':
          'Ready. Choose Open on this page, then Resume guide.';
        openButton.focus();
        return;
      }
      const {ids,lang,expires}=reply.result as Queue;
      const guides=await paths();
      const lookup=(key:string)=>guides.find(p=>p.id===key);
      panel.hidden=!guides.length&&!ids.length;
      panel.querySelector('summary')!.textContent='Guide queue · '+ids.length+'/5';
      select.replaceChildren();
      for(const guide of guides.filter(p=>!ids.includes(p.id))){
        select.add(new Option(describe(guide),guide.id));
      }
      select.hidden=button('add').hidden=!select.length||ids.length>=5;
      list.replaceChildren();
      ids.forEach((key,i)=>{
        const row=document.createElement('li');
        const guide=lookup(key);
        const title=document.createElement('b');
        title.textContent=(i+1)+'. '+(guide?guide.origin:'Guide removed from library');
        row.append(title);
        if(guide){
          const short=document.createElement('span');
          const n=guide.buttons.length;
          short.textContent=n===1?display(guide.buttons[0]):n+' steps · '+display(guide.buttons[0])+' → '+display(guide.buttons[n-1]);
          row.append(short);
          if(n>2){
            const see=document.createElement('button');
            const all=document.createElement('div');
            all.id='steps-'+i;
            all.hidden=true;
            all.textContent=guide.buttons.map(s=>display(s)).join(' → ');
            see.setAttribute('aria-controls',all.id);
            see.setAttribute('aria-expanded','false');
            see.textContent='All steps';
            see.onclick=()=>{
              all.hidden=!all.hidden;
              see.setAttribute('aria-expanded',String(!all.hidden));
              see.textContent=all.hidden?'All steps':'Hide steps';
            };
            row.append(see,all);
          }
        }
        for(const command of ['up','remove'] as const){
          if(!i&&command==='up')continue;
          const btn=document.createElement('button');
          btn.textContent=command==='up'?'Move up':'Remove';
          btn.setAttribute('aria-label',btn.textContent+' guide '+(i+1));
          btn.onclick=()=>void run(command,key);
          row.append(btn);
        }
        list.append(row);
      });
      document.querySelector<HTMLElement>('#launch')!.hidden=!ids.length;
      if(action==='list')language.value=lang;
      const first=lookup(ids[0]);
      const matches=first && first.origin===url.origin && !(url.origin==='http://127.0.0.1:4173'&&url.pathname==='/');
      language.hidden=button('prepare').hidden=!matches;
      button('prepare').onclick=()=>void run('prepare',ids[0]);
      document.querySelector('#destination')!.textContent=(!first?'Remove the unavailable guide.':
        matches?'Check the starting page. Prepare removes the first guide from this queue.':
        'Visit '+first.origin+' in this tab and reopen Stepora.')+' Expires at '+new Date(expires).toLocaleTimeString()+'.';
      if(action==='clear')feedback.textContent='Queue cleared. Saved guides are unchanged.';
    }catch{feedback.textContent='Queue unavailable or changed. Reopen Stepora to refresh.'}
    finally{busy=false}
  }
  button('add').onclick=()=>void run('add',select.value);
  button('clear').onclick=()=>void run('clear');
  await run('list');
}
void setupQueue().catch(()=>{});
