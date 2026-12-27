import {get,put,BlobPreconditionFailedError} from '@vercel/blob';
import {dispatch} from '../state.mjs';

const key='stepora/active-v1.json';
const store={
  async load(){
    const file=await get(key,{access:'private',useCache:false});
    if(!file)return {rows:[]};
    if(file.statusCode!==200)throw Error('Storage unavailable');
    return {rows:await new Response(file.stream).json(),etag:file.blob.etag};
  },
  async save(rows,etag){
    try{
      await put(key,JSON.stringify(rows),{access:'private',addRandomSuffix:false,contentType:'application/json',
        ttlDays:1,...(etag?{ifMatch:etag,allowOverwrite:true}:{allowOverwrite:false})});
      return true;
    }catch(e){
      if(e instanceof BlobPreconditionFailedError||(!etag&&e.message?.includes('already exists')))return false;
      throw e;
    }
  }
};

export default async function handler(req,res){
  res.setHeader('Cache-Control','private, no-store');
  if(req.method!=='POST'||req.headers.origin!=='https://'+req.headers.host||
    req.headers['content-type']!=='application/json')return res.status(403).end();
  if(!req.body||JSON.stringify(req.body).length>1024)return res.status(400).end();
  const sid=req.headers.cookie?.match(/(?:^|;\s*)__Host-stepora=([a-f0-9]{48})(?:;|$)/)?.[1];
  try{
    const result=await dispatch(store,req.body,sid);
    if(!result)return res.status(404).end();
    if(result.limited)return res.status(429).end();
    if(result.session)res.setHeader('Set-Cookie','__Host-stepora='+result.session+'; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=3600');
    return res.status(200).json(result.data);
  }catch(e){
    console.error('Guide store unavailable',e.name);
    return res.status(503).end();
  }
}
