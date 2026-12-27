import { unpack, type Label } from './controls';
import type { Language } from './steps';

export type Progress = {
  mode:'record'|'play';
  buttons:Label[];
  cursor:number;
  lang:Language;
};

export function checked(value:unknown, origin:string):Progress|null {
  if (!value || typeof value!=='object') return null;
  const {mode, buttons, cursor, lang}=value as Partial<Progress>;
  if(mode!=='record' && mode!=='play') return null;
  if(lang!=='en' && lang!=='hi' && lang!=='bn') return null;
  const safe=unpack({version:1,buttons,origin}, origin);
  if(!safe.length || typeof cursor!=='number' || !Number.isInteger(cursor) || cursor<0 ||
     cursor>=safe.length || (mode==='record' && cursor!==0)) return null;
  return {mode,buttons:safe,cursor,lang};
}

export async function session(action:'read'|'clear'|'write', value?:Progress){
  const reply = await chrome.runtime.sendMessage({channel:'stepora-progress',action,value});
  if (!reply?.ok) throw new Error('Session unavailable');
  return checked(reply.value,location.origin);
}
