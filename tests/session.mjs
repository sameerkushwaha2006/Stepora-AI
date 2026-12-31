import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

let receive,close,now=0;
const memory=new Map();
const chrome={
  runtime:{id:'test',onMessage:{addListener:fn=>receive=fn}},
  tabs:{onRemoved:{addListener:fn=>close=fn}},
  storage:{session:{
    get:async k=>({[k]:memory.get(k)}),
    set:async obj=>Object.entries(obj).forEach(([k,v])=>memory.set(k,v)),
    remove:async k=>memory.delete(k)
  }}
};
runInNewContext(readFileSync('dist/worker.js','utf8'),{chrome, Date:{now:()=>now}});
const site='https://practice.example';
function call(action,value,origin=site,id=7,frameId=0){
  return new Promise(resolve=>{
    const ok=receive({channel:'stepora-progress',action,value},
      {id:'test',origin,tab:{id},frameId},response=>resolve(JSON.parse(JSON.stringify(response))));
    if(!ok)resolve(false);
  });
}
const item={mode:'record',buttons:['Settings'],cursor:0,lang:'en'};
assert.equal(await call('write',item,site,7,1),false);
assert.equal(await call('write',item,'http://practice.example'),false);
for(const bad of [{buttons:['secret@example.com']},{mode:'bad'},{cursor:1},{cursor:-1},{lang:'bad'},{buttons:Array(21).fill('Grid')}]){
  assert.equal((await call('write',{...item,...bad})).ok,false);
}
const empty={...item,buttons:[]};
assert.ok((await call('write',empty)).ok);
assert.deepEqual((await call('read')).value,empty);
assert.equal((await call('write',{...empty,mode:'play'})).ok,false);
assert.equal((await call('write',{...empty,buttons:['PRIVATE']})).ok,false);
await call('clear');
const [write,read]=await Promise.all([call('write',{...item,secret:'SECRET'}),call('read')]);
assert.ok(write.ok);
assert.deepEqual(read.value,item);
assert.equal(JSON.stringify([...memory.values()]).includes('SECRET'),false);
assert.ok(!(await call('read',null,site,8)).value);
assert.ok(!(await call('read',null,'https://different.example')).value);
assert.equal(memory.size,0);
const play={...item,mode:'play',buttons:['Settings','Grid'],cursor:1,lang:'bn'};
await call('write',play);
assert.deepEqual((await call('read')).value,play);
now=900000;
assert.ok(!(await call('read')).value);
await call('write',play);
close(7);
assert.ok(!(await call('read')).value);
await call('write',play);
await call('clear');
assert.equal(memory.size,0);
const trial={mode:'try',cursor:1,buttons:['Link · Settings','Grid'],lang:'hi',copy:true};
for(const state of [trial,{...trial,mode:'review',cursor:0}]){
  await call('write',{...state,url:'PRIVATE',answer:'PRIVATE'});
  assert.deepEqual((await call('read')).value,state);
  assert.ok(!(await call('read',null,site,8)).value);
  assert.ok(!(await call('read',null,'https://other.example')).value);
  await call('write',state);
  now+=900001;
  assert.ok(!(await call('read')).value);
}
for(const invalid of [{cursor:2},{mode:'review'},{buttons:['Grid','PRIVATE']}]){
  assert.equal((await call('write',{...trial,...invalid})).ok,false);
}
const receipt={mode:'done',buttons:['Link · Settings'],cursor:1,lang:'hi'};
for(const bad of [{cursor:0},{cursor:2},{buttons:['Grid']},{buttons:['Link · PRIVATE']}])
  assert.equal((await call('write',{...receipt,...bad})).ok,false);
const cardReceipt={...receipt,buttons:['~Card:0123456789abcdef']};
await call('write',cardReceipt);
assert.deepEqual((await call('read')).value,cardReceipt);
assert.equal((await call('write',{...receipt,buttons:['~Card:PRIVATE']})).ok,false);
await call('write',{...receipt,href:'PRIVATE_DESTINATION',copy:true});
assert.deepEqual((await call('read')).value,receipt);
assert.ok(!JSON.stringify([...memory.values()]).includes('PRIVATE_DESTINATION'));
assert.ok(!(await call('read',null,site,8)).value);
assert.ok(!(await call('read',null,'https://other.example')).value);
await call('write',receipt);
now+=900001;
assert.ok(!(await call('read')).value);
await call('write',receipt);
await call('clear');
assert.ok(!(await call('read')).value);
console.log('PASS final-link receipt validation, privacy, origin isolation, expiry and dismissal');
console.log('PASS draft and trial isolation, cursor bounds, sanitized fields and expiry');
console.log('PASS session order, validation, tab isolation, cross-origin rejection, expiry and removal');
await import('./search.mjs');
await import('./paths.mjs');
await import('./links.mjs');
await import('./cloud.mjs');
await import('./navigation.mjs');
await import('./queue.mjs');
await import('./follow.mjs');
await import('./genericControls.mjs');
