import {infer} from './search';
import {createRoot} from 'react-dom/client';
import {useEffect,useRef,useState} from 'react';
import qrcode from 'qrcode-generator';
import {readLink} from './share';
import {decode,origin,promptFor,type Language,type Step} from './steps';

const cloud=!!document.querySelector('meta[name="stepora-cloud"]');
const local=location.origin===origin;
const hash=location.hash;
const viewer=hash.startsWith('#view=');
const draft=readLink(hash);
const unavailable='This guide is unavailable. It may have expired or been revoked.';
type Owner={id:string;owner?:string;steps?:Step[];expires:number;opens:number};
async function request(action:string,body:object){
  const response=await fetch(cloud?'/api/guide':'/api/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(cloud?{action,...body}:body)});
  if(!response.ok)throw Error(String(response.status));
  return response.json();
}

function Code({value}:{value:string}){
  const ref=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    const qr=qrcode(0,'M');
    qr.addData(value);qr.make();
    const canvas=ref.current!, size=qr.getModuleCount(), cell=8;
    canvas.width=canvas.height=(size+8)*cell;
    const ctx=canvas.getContext('2d')!;
    ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle='#13102a';
    for(let row=0;row<size;row++)for(let col=0;col<size;col++)
      if(qr.isDark(row,col))ctx.fillRect((col+4)*cell,(row+4)*cell,cell,cell);
  },[value]);
  return <canvas ref={ref} aria-label="Walkthrough QR code"/>;
}
function Coach({steps,lang}:{steps:Step[],lang:Language}){
  const [query,ask]=useState('');
  const text=query.trim().toLowerCase();
  const target=steps.find(s=>s.toLowerCase()===text)??infer(text)?.target;
  const position=steps.findIndex(s=>s===target);
  return <aside><label htmlFor="ask">Find a step</label>
    <input id="ask" value={query} maxLength={120} autoComplete="off" spellCheck={false} placeholder="Try district, कोर्स or জেলা" onChange={e=>ask(e.target.value)}/>
    <div role="status">{!text?'Matches run on this device.':position<0?'No clear match in this guide. Try a step name.':
      <><strong>Step {position+1}</strong><p lang={lang}>{promptFor(lang,steps[position])}</p>
      {position+1<steps.length && <small>Next → {steps[position+1]}</small>}</>}</div>
  </aside>;
}

function App(){
  const [steps,show]=useState<Step[]|null>(draft);
  const [owner,set]=useState<Owner|null>(null);
  const [lang,choose]=useState<Language>('en');
  const [busy,lock]=useState(viewer);
  const [note,say]=useState('');
  const [items,remember]=useState<Owner[]>([]);
  const [paste,update]=useState('');
  useEffect(()=>{
    if(!viewer){
      if(cloud)request('list',{}).then(d=>remember(d.items)).catch(()=>say('Could not check active links.'));
      return;
    }
    request('read',{id:hash.slice(6)}).then(data=>{
      const valid=decode({origin,version:1,steps:data.steps});
      if(!valid)throw Error();
      show(valid);
    }).catch(()=>say(unavailable)).finally(()=>lock(false));
  },[]);
  async function act(action:'create'|'stats'|'revoke'){
    lock(true);say('');
    try{
      const result=await request(action,action==='create'?{steps}:{id:owner?.id,owner:owner?.owner});
      if(action==='create'){set(result);if(cloud)remember(prev=>[result,...prev])}
      if(action==='stats'&&owner)set({...owner,opens:result.opens});
      if(action==='revoke'){remember(prev=>prev.filter(x=>x.id!==owner?.id));set(null);say('Link revoked. Previously copied steps remain available.')}
    }catch(e){say(e instanceof Error && e.message==='429'?'Active link limit reached. Revoke an old link or wait for expiry.':action==='create'?'Could not create a link. Try again later.':'Could not verify link status. Check the server or expiry.')}
    finally{lock(false)}
  }
  const link=owner?location.origin+'/share#view='+owner.id:'';
  return <>
    <h1>{viewer?'Merit scholarship':'Share a walkthrough'}</h1>
    {cloud && !viewer && !owner && items.length>0 && <details><summary>Manage this browser’s links ({items.length})</summary>
      {items.map(item=><p key={item.id}><button onClick={()=>{set(item);show(item.steps!);say('')}}>{item.steps?.join(' → ')} · {new Date(item.expires).toLocaleTimeString()}</button></p>)}</details>}
    {steps?<><header><small>{steps.length} steps · Scholarship demo</small>
      <select aria-label="Guide language" value={lang} onChange={e=>choose(e.target.value as Language)}>
        <option value="en">English</option><option value="hi">हिन्दी</option><option value="bn">বাংলা</option>
      </select></header>
      <ol lang={lang}>{steps.map(s=><li key={s}>{promptFor(lang,s)}</li>)}</ol>
      {viewer?<><p>Read-only instructions. Opening this page counts as a view.</p><Coach steps={steps} lang={lang}/></>:<>
        {!owner?<><p>{cloud?'Anyone with the link can read these step names for 30 minutes. A browser cookie lets you manage your links here for one hour. Each reload counts as an open.':'Anyone with the link can read these steps for 30 minutes or until the server restarts. Keep this tab open to revoke access. Only step names are sent.'}</p>
          <button className="primary" disabled={busy} onClick={()=>act('create')}>Create 30-minute link</button></>:
          <aside><label htmlFor="url">Temporary guide link</label>
            <input id="url" value={link} readOnly onFocus={e=>e.target.select()}/>
            <section><button className="primary" onClick={async()=>{try{await navigator.clipboard.writeText(link);say('Link copied.')}catch{say('Select the link and copy it manually.')}}}>Copy link</button>
              <a href={link} target="_blank" rel="noreferrer">Open reader ↗</a></section>
            <p>Expires at {new Date(owner.expires).toLocaleTimeString()} · Opens {owner.opens}{cloud&&owner.opens>=500?'+':''}</p>
            <section><button disabled={busy} onClick={()=>act('stats')}>Refresh opens</button>
              <button className="danger" disabled={busy} onClick={()=>act('revoke')}>Revoke link</button></section>
            {cloud && <button disabled={busy} onClick={()=>{set(null);show(null);say('')}}>Back to my links</button>}
            {!local && <><p>Scan to open the temporary reader.</p><Code value={link}/></>}
          </aside>}
        {local && <><p>This link works on this computer while the demo runs.</p>
          <details><summary>Show offline QR for a phone</summary>
          <p>Scanning copies the step names as text. This copy cannot expire or be revoked.</p>
          <Code value={'Stepora | Merit scholarship | '+steps.join(' > ')}/></details></>}
      </>}
    </>:viewer?(busy?<p>Opening guide…</p>:null):<>
      {cloud && <button className="primary" onClick={()=>{show(['Apply','Year','District','Preview']);say('')}}>Try a sample guide</button>}
      <p>Paste a scholarship practice link from Stepora to review its steps before sharing.</p>
      <input aria-label="Practice link" autoComplete="off" value={paste} maxLength={160} onChange={e=>update(e.target.value)}/>
      <button onClick={()=>{
        const path=paste.startsWith(origin+'/#stepora=')?readLink(paste.slice(origin.length+1)):null;
        if(path){show(path);update('');say('')}else say('Invalid scholarship link.');
      }}>Review steps</button></>}
    <div role="status">{note}</div>
  </>;
}
createRoot(document.getElementById('root')!).render(<App/>);
