import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const origin='https://practice.example';
const popup={id:'test',url:'chrome-extension://test/popup.html'};
let message,updated,removed,now=1000,deny=false,wrongDocument=false;
const memory={},injections=[];
let active={id:7,url:origin+'/start?PRIVATE_PATH'};
const chrome={
 runtime:{id:'test',getURL:p=>'chrome-extension://test/'+p,onMessage:{addListener:f=>message=f}},
 tabs:{query:async()=>[active],onUpdated:{addListener:f=>updated=f},onRemoved:{addListener:f=>removed=f}},
 storage:{session:{get:async k=>({[k]:structuredClone(memory[k])}),set:async v=>Object.assign(memory,structuredClone(v)),remove:async k=>delete memory[k]}},
 scripting:{executeScript:async req=>{
   if(deny)throw Error('Permission revoked');
   if(req.func){assert.deepEqual(Array.from(req.args),[origin]);return [{result:!wrongDocument,documentId:'checked-doc'}]}
   injections.push(structuredClone(req));return [];
 }}
};
runInNewContext(readFileSync('dist/worker.js','utf8'),{chrome,Date:{now:()=>now},URL});
const send=(req,sender=popup)=>new Promise(resolve=>{if(!message(req,sender,r=>resolve(structuredClone(r))))resolve(false)});
const progress=(action='read',id=7)=>send({channel:'stepora-progress',action},{id:'test',tab:{id},origin,frameId:0});
const follow=(action='enable',tab=7,site=origin,sender=popup)=>send({channel:'stepora-follow',action,tab,origin:site},sender);
const update=async (id=7,url=origin+'/next?PRIVATE_PATH',status='complete')=>{updated(id,{status},{id,url});await progress('read',id)};
await update();assert.equal(injections.length,0);
assert.equal(await follow('enable',7,origin,{id:'test',url:origin}),false);
assert.equal((await follow('enable',8)).ok,false);
assert.equal((await follow('enable',7,'https://wrong.example')).ok,false);
assert.equal((await follow()).ok,true);
assert.doesNotMatch(JSON.stringify(memory),/PRIVATE_PATH|\/start/);
await update(8);await update(7,origin+'/next','loading');assert.equal(injections.length,0);
await update();assert.deepEqual(injections,[{target:{tabId:7,documentIds:['checked-doc']},files:['site.js']}]);
wrongDocument=true;await update();assert.equal(injections.length,1);wrongDocument=false;
await update(7,'https://other.example/');await update();assert.equal(injections.length,1);
await follow();now+=900001;await update();assert.equal(injections.length,1);
await follow();await progress('close');await update();assert.equal(injections.length,1);
await follow();deny=true;await update();deny=false;await update();assert.equal(injections.length,1);
await follow();removed(7);await update();assert.equal(injections.length,1);
await follow();await update(7,null);await update();assert.equal(injections.length,1);
console.log('PASS opt-in follow scope, checked document, expiry, close, revoked access and private URL exclusion');
