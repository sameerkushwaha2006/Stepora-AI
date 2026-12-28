import {randomBytes,createHash} from 'node:crypto';
const token=()=>randomBytes(24).toString('hex');
const digest=value=>createHash('sha256').update(value).digest('hex');
const valid=id=>typeof id==='string'&&/^[a-f0-9]{48}$/.test(id);
const summary=({id,steps,expires,opens})=>({id,steps,expires,opens});

export async function dispatch(store,input,credential,now=Date.now()){
  if(!input || typeof input!=='object'||Array.isArray(input))return;
  const {action,id,steps}=input;
  if(!['create','list','stats','revoke','read'].includes(action))return;
  if(action==='create'){
    if(Object.keys(input).length!==2||!Array.isArray(steps)||steps.length<3||steps.length>5||
      steps[0]!=='Apply'||steps.at(-1)!=='Preview'||!steps.includes('District')||
      new Set(steps).size!==steps.length||!steps.slice(1,-1).every(s=>['District','Year','Programme'].includes(s)))return;
  }else if(action!=='list'&&!valid(id))return;
  const session=valid(credential)?credential:token();
  const owner=digest(session);
  if(!valid(credential)&&action==='list')return {data:{items:[]}};
  for(let attempt=0;attempt<4;attempt++){
    const {rows,etag}=await store.load();
    const live=rows.filter(row=>row.expires>now);
    const mine=live.filter(row=>row.owner===owner);
    if(action==='list')return {data:{items:mine.map(summary)}};
    let result;
    if(action==='create'){
      if(live.length>=120||mine.length>=6)return {limited:true};
      const row={id:token(),owner,steps,expires:now+1800000,opens:0};
      live.push(row);
      result={data:summary(row),session};
    }else{
      const row=live.find(row=>row.id===id);
      if(!row)return;
      if(action==='read'){
        if(row.opens>=500)return {data:{steps:row.steps,expires:row.expires}};
        row.opens++;
        result={data:{steps:row.steps,expires:row.expires}};
      }else{
        if(row.owner!==owner)return;
        if(action==='stats')return {data:summary(row)};
        live.splice(live.indexOf(row),1);
        result={data:{removed:true}};
      }
    }
    if(await store.save(live,etag))return result;
  }
  throw Error('Update conflict');
}
