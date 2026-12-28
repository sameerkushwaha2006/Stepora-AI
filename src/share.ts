import { decode, origin, type Step } from './steps';
const prefix='#stepora=1.';
export function linkFor(steps:Step[]){
  return origin+'/'+prefix+steps.join('.');
}
export function readLink(hash:string){
  if(!hash.startsWith(prefix)||hash.length>100)return null;
  return decode({origin,version:1,steps:hash.slice(prefix.length).split('.')});
}
