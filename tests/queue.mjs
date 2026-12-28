import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {JSDOM} from 'jsdom';

const popupURL='chrome-extension://test/popup.html';
let receive,close,now=5000;
const data={},memory={};
const a='https://one.example',b='https://two.example';
const tab={id:7,url:a+'/private?user=PRIVATE'};
function add(origin,button){
  const id='stepora.buttons.v1:'+origin+'|'+button;
  data[id]={version:1,buttons:[button],origin};
  return id;
}
const first=add(a,'Grid'),second=add(b,'Help');
const chrome={
  tabs:{query:async()=>[tab],onRemoved:{addListener:f=>close=f}},
  runtime:{id:'test',getURL:path=>'chrome-extension://test/'+path,onMessage:{addListener:f=>receive=f}},
  storage:{local:{get:async()=>structuredClone(data)},session:{
    get:async key=>({[key]:structuredClone(memory[key])}),
    set:async patch=>Object.assign(memory,structuredClone(patch)),
    remove:async key=>delete memory[key]
  }}
};
runInNewContext(readFileSync('dist/worker.js','utf8'),{chrome,URL,Date:{now:()=>now}});
function message(req,sender={id:'test',url:popupURL}){
  return new Promise(resolve=>{
    if(!receive(req,sender,value=>resolve(structuredClone(value))))resolve(false);
  });
}
chrome.runtime.sendMessage=req=>message(req);
const cmd=(action,id,lang='hi')=>message({channel:'stepora-queue',tab:7,action,id,lang});
const panel=(origin,action='read')=>message({channel:'stepora-progress',action},{id:'test',origin,frameId:0,tab:{id:7}});
assert.equal(await message({channel:'stepora-queue',tab:7,action:'list'},{id:'test',url:a}),false);
assert.equal((await cmd('add','PRIVATE')).ok,false);
assert.equal((await cmd('add',first)).ok,true);
assert.equal((await cmd('add',first)).ok,false);
await cmd('add',second);
assert.equal((await cmd('prepare',second)).ok,false);
assert.deepEqual((await cmd('up',second)).result.ids,[second,first]);
assert.equal((await cmd('prepare',second)).ok,false);
assert.ok(!(await panel(a)).value);
tab.id=8;
assert.equal((await cmd('list')).ok,false);
tab.id=7;
tab.url=b+'/path?PRIVATE';
assert.equal((await cmd('prepare',second,'invalid')).ok,false);
assert.deepEqual((await cmd('prepare',second)).result,{ready:true});
assert.deepEqual((await panel(b)).value,{mode:'play',cursor:0,lang:'hi',buttons:['Help']});
assert.ok(!JSON.stringify(memory).includes('PRIVATE'));
tab.url=a;
assert.ok((await cmd('prepare',first)).result.busy);
assert.ok(!(await panel(a)).value);
// A completed navigation receipt is not active progress and must not block the next item.
const receipt={mode:'done',buttons:['Link · Help'],cursor:1,lang:'hi'};
assert.ok((await message({channel:'stepora-progress',action:'write',value:receipt},{id:'test',origin:b,frameId:0,tab:{id:7}})).ok);
assert.deepEqual((await cmd('prepare',first)).result,{ready:true});
assert.equal((await panel(a)).value.mode,'play');
await panel(a,'clear');
await cmd('add',first);
delete data[first];
assert.equal((await cmd('prepare',first)).ok,false);
await cmd('remove',first);
add(a,'Grid');
for(const label of ['Grid','Help','Settings','Language','Dark'])await cmd('add',add(a,label));
assert.equal((await cmd('add',second)).ok,false);
now+=900001;
assert.deepEqual((await cmd('list')).result.ids,[]);
await cmd('add',first);
close(7);
assert.deepEqual((await cmd('list')).result.ids,[]);
console.log('PASS worker queue scope, race guards, isolation, expiry, removal, missing path and limit');

const until=async fn=>{
  for(let n=0;n<100;n++){
    if(fn())return;
    await new Promise(resolve=>setTimeout(resolve,10));
  }
  throw Error('Popup did not update');
};
const open=async()=>{
  const popup=new JSDOM(readFileSync('extension/popup.html','utf8'),{url:popupURL,runScripts:'outside-only'}).window;
  popup.chrome=chrome;
  popup.eval(readFileSync('dist/popup.js','utf8'));
  const el=id=>popup.document.getElementById(id);
  await until(()=>!el('queue').hidden);
  return {popup,el};
};
const {popup,el}=await open();
for(const id of [first,second]){
  el('choice').value=id;
  el('add').click();
  await until(()=>![...el('choice').options].some(o=>o.value===id));
}
el('queue-list').querySelector('[aria-label="Move up guide 2"]').click();
await until(()=>el('prepare').hidden);
assert.ok(el('destination').textContent.includes(b));
assert.equal(el('queue-list').children.length,2);
popup.close();
tab.url=b;
const next=await open();
next.el('language').value='bn';
next.el('prepare').click();
await until(()=>next.el('feedback').textContent.includes('Ready'));
assert.equal((await panel(b)).value.lang,'bn');
assert.deepEqual((await cmd('list')).result.ids,[first]);
next.popup.close();
const last=await open();
last.el('clear').click();
await until(()=>last.el('feedback').textContent.includes('cleared'));
assert.ok(data[first]&&data[second]);
last.popup.close();
console.log('PASS popup queue order, matching site, explicit preparation, Bengali playback and clear');
const buttons=Array.from({length:20},(_,i)=>i%2?'Grid':'Settings');
const longId='stepora.buttons.v1:'+a+'|'+buttons.join('|');
data[longId]={version:1,origin:a,buttons};
await cmd('add',longId);
const full=await open();
const inspect=full.el('queue-list').querySelector('button[aria-expanded]');
assert.equal(inspect.getAttribute('aria-expanded'),'false');
inspect.click();
assert.equal(inspect.getAttribute('aria-expanded'),'true');
assert.equal(full.el('steps-0').textContent,buttons.join(' → '));
inspect.click();
assert.ok(full.el('steps-0').hidden);
full.popup.close();
console.log('PASS long path inspection and collapse');
