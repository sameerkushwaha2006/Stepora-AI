import {display} from './semantic';
import {useRef,useState} from 'react';
import {savePath,validatePath,type Path} from './paths';

export function exportPath(value:unknown){
  const path=validatePath(value);
  if(!path || !confirm('This file includes '+path.origin+' and the visible steps. Share only with someone you trust. Export?'))return;
  const url=URL.createObjectURL(new Blob([JSON.stringify(path,null,2)],{type:'application/json'}));
  const link=document.createElement('a');
  link.href=url;
  link.download='stepora-buttons.json';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1500);
}

export function Transfer(){
  const [draft,preview]=useState<Path|null>(null);
  const [status,say]=useState('');
  const [busy,lock]=useState(false);
  const input=useRef<HTMLInputElement>(null);
  async function review(file:File){
    lock(true);preview(null);say('');
    try{
      if(file.size>8192)throw Error();
      const safe=validatePath(JSON.parse(await file.text()));
      if(!safe)throw Error();
      preview(safe);
    }catch{say('Invalid toolbar guide. Nothing was saved.')}
    finally{lock(false)}
  }
  async function save(){
    if(!draft)return;
    lock(true);
    try{
      await savePath(draft);
      preview(null);say('Toolbar guide saved. Identical paths share one entry.');
    }catch{say('Unable to save. Try again.')}
    finally{lock(false)}
  }
  return <div style={{marginTop:16}}>
    <input hidden type="file" ref={input} accept=".json" aria-label="Toolbar guide file"
      onChange={e=>{const file=e.target.files?.[0];e.target.value='';if(file)void review(file)}}/>
    <button disabled={busy} onClick={()=>input.current?.click()}>Import toolbar JSON</button>
    {draft && <article>
      <small>Review before saving</small>
      <h2>{draft.origin}</h2>
      <ol>{draft.buttons.map((s,i)=><li key={i}><b>{i+1}</b>{display(s)}</li>)}</ol>
      <p>Check the domain and every step. Only follow instructions from someone you trust. Saving does not open the website.</p>
      <footer><button className="primary" disabled={busy} onClick={save}>Save toolbar guide</button>
        <button disabled={busy} onClick={()=>{preview(null);say('')}}>Cancel import</button></footer>
    </article>}
    <div role="status">{status}</div>
  </div>;
}
