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
    window.close();
  } catch {
    statusLine.textContent='Chrome could not open Stepora here. Try a regular website in a fresh tab.';
  } finally {openButton.disabled=false;}
});
document.querySelector('#library')!.addEventListener('click',()=>void chrome.runtime.openOptionsPage());
