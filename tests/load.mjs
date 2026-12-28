import assert from 'node:assert/strict';
import {once} from 'node:events';
if(process.env.STEPORA_PUBLIC_ORIGIN)throw Error('Local mode required');
const {server}=await import('../demo/server.mjs');
const origin='http://127.0.0.1:4173';
async function call(action,data){
  const res=await fetch(origin+'/api/'+action,{method:'POST',redirect:'error',
    headers:{origin,'content-type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(8000)});
  assert.equal(res.status,200);
  return res.json();
}
try{
  if(!server.listening)await once(server,'listening');
  const steps=['Apply','District','Preview'];
  for(const concurrency of [1,10,50,100]){
    const {id,owner}=await call('create',{steps});
    const samples=[],start=performance.now();
    await Promise.all(Array.from({length:concurrency},async()=>{
      for(let i=0;i<10;i++){
        const before=performance.now();
        const read=await call('read',{id});
        assert.deepEqual(read.steps,steps);
        assert.equal('owner' in read,false);
        samples.push(performance.now()-before);
      }
    }));
    const seconds=(performance.now()-start)/1000;
    assert.equal((await call('stats',{id,owner})).opens,concurrency*10);
    assert.equal((await call('revoke',{id,owner})).removed,true);
    samples.sort((a,b)=>a-b);
    console.log({concurrency,reads:samples.length,perSecond:Math.round(samples.length/seconds),
      p95ms:+samples[Math.ceil(samples.length*.95)-1].toFixed(1)});
  }
}finally{server.close();server.closeAllConnections()}
