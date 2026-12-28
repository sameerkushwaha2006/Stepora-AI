import {randomBytes} from 'node:crypto';
const token=()=>randomBytes(24).toString('hex');
const valid=id=>typeof id==='string' && /^[a-f0-9]{48}$/.test(id);
const ttl=30*60*1000;
export function links(now=Date.now){
  const rows=new Map();
  function purge(){
    for(const [key,row] of rows)if(row.expires<=now())rows.delete(key);
  }
  const timer=setInterval(purge,60000);
  timer.unref();
  function run(action,body){
    purge();
    if(!body||Array.isArray(body)||typeof body!=='object')return null;
    if(action==='create'){
      const {steps}=body;
      if(Object.keys(body).length!==1 || !Array.isArray(steps)||steps.length<3||steps.length>5||
        steps[0]!=='Apply'||steps.at(-1)!=='Preview'||!steps.includes('District')||
        new Set(steps).size!==steps.length||!steps.slice(1,-1).every(s=>['Year','Programme','District'].includes(s)))return null;
      if(rows.size>=500)return null;
      const id=token(),owner=token(),expires=now()+ttl;
      rows.set(id,{steps:[...steps],owner,expires,opens:0});
      return {id,owner,expires,opens:0};
    }
    if(!valid(body.id))return null;
    const row=rows.get(body.id);
    if(!row)return null;
    if(action==='read'){
      row.opens++;
      return {steps:row.steps,expires:row.expires};
    }
    if(!valid(body.owner)||body.owner!==row.owner)return null;
    if(action==='stats')return {opens:row.opens,expires:row.expires};
    if(action==='revoke'){rows.delete(body.id);return {removed:true}}
    return null;
  }
  return {run,close:()=>clearInterval(timer)};
}
