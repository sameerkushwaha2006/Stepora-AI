import { unpack, type Label } from './controls';
import type { Language } from './steps';

export type Progress = {
  mode:'record'|'play'|'try'|'review'|'done';
  copy?:true;
  buttons:Label[];
  cursor:number;
  lang:Language;
};

export function mayNavigate(label:Label|undefined){
  return !!label&&(label.startsWith('Link · ')||label.startsWith('~Card:')||label.startsWith('~Activate:'));
}

export function checked(value:unknown, origin:string):Progress|null {
  if (!value || typeof value!=='object') return null;
  const {mode, buttons, cursor, lang}=value as Partial<Progress>;
  if(mode!=='record' && mode!=='play' && mode!=='try' && mode!=='review' && mode!=='done') return null;
  if(lang!=='en' && lang!=='hi' && lang!=='bn') return null;
  // A just-started recording can survive a reload before its first supported action.
  if(mode==='record' && Array.isArray(buttons) && buttons.length===0 && cursor===0)return {mode,buttons:[],cursor,lang};
  const safe=unpack({version:1,buttons,origin}, origin);
  if(!safe.length || typeof cursor!=='number' || !Number.isInteger(cursor) || cursor<0 ||
     (mode==='done' ? cursor!==safe.length || !mayNavigate(safe.at(-1)) : cursor>=safe.length) || ((mode==='record'||mode==='review') && cursor!==0)) return null;
  const result:Progress={mode,buttons:safe,cursor,lang};
  if((mode==='try'||mode==='review') && (value as Partial<Progress>).copy===true)result.copy=true;
  return result;
}

export async function session(action:'read'|'clear'|'write'|'close'|'pause', value?:Progress){
  const reply = await chrome.runtime.sendMessage({channel:'stepora-progress',action,value});
  if (!reply?.ok) throw new Error('Session unavailable');
  return {progress:checked(reply.value,location.origin),continuing:reply.continuing===true};
}
