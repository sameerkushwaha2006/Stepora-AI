import {dispatch} from '../cloud/state.mjs';
import assert from 'node:assert/strict';
let rows=[],version=0;
const store={
  async load(){return {rows:structuredClone(rows),etag:version}},
  async save(next,etag){if(etag!==version)return false;rows=next;version++;return true}
};
const create={action:'create',steps:['Apply','District','Preview']};
const run=(input,sid,t=1)=>dispatch(store,input,sid,t);
assert.equal(await run({...create,email:'PRIVATE'}),undefined);
assert.equal(await run({...create,steps:['Apply','Submit','Preview']}),undefined);
const {session,data:{id}}=await run(create);
assert.ok(!JSON.stringify(rows).includes(session));
const other=(await run(create)).session;
assert.equal(await run({action:'stats',id},other),undefined);
assert.equal(await run({action:'revoke',id},other),undefined);
assert.equal((await run({action:'list'},session)).data.items.length,1);
const views=await Promise.all([1,2,3].map(()=>run({action:'read',id})));
assert.deepEqual(Object.keys(views[0].data),['steps','expires']);
assert.equal((await run({action:'stats',id},session)).data.opens,3);
assert.equal(await run({action:'read',id},null,1800001),undefined);
await Promise.all([run({action:'revoke',id},session),run({action:'read',id})]);
assert.equal(await run({action:'read',id}),undefined);
for(let i=0;i<5;i++)await run(create,other);
assert.equal((await run(create,other)).limited,true);
console.log('PASS creator isolation, quota, concurrent opens, expiry and revoke race');
