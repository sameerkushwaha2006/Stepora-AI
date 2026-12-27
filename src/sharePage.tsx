import {createRoot} from 'react-dom/client';
import {useEffect,useRef,useState} from 'react';
import qrcode from 'qrcode-generator';
import {readLink} from './share';
import {decode,origin,promptFor,type Language,type Step} from './steps';

const local=location.origin===origin;
const hash=location.hash;
const viewer=hash.startsWith('#view=');
const draft=readLink(hash);
const unavailable='This guide is unavailable. It may have expired or been revoked.';
type Owner={id:string;owner:string;expires:number;opens:number};
async function request(action:string,body:object){
  const response=await fetch('/api/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  if(!response.ok)throw Error();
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
function App(){
  const [steps,show]=useState<Step[]|null>(draft);
  const [owner,set]=useState<Owner|null>(null);
  const [lang,choose]=useState<Language>('en');
  const [busy,lock]=useState(viewer);
  const [note,say]=useState('');
  const [paste,update]=useState('');
  useEffect(()=>{
    if(!viewer)return;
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
      if(action==='create')set(result);
      if(action==='stats'&&owner)set({...owner,opens:result.opens});
      if(action==='revoke'){set(null);say('Link revoked. Previously copied steps remain available.')}
    }catch{say(action==='create'?'Could not create a link. Try again later.':'Could not verify link status. Check the server or expiry.')}
    finally{lock(false)}
  }
  const link=owner?location.origin+'/share#view='+owner.id:'';
  return <>
    <h1>{viewer?'Merit scholarship':'Share a walkthrough'}</h1>
    {steps?<><header><small>{steps.length} steps · Scholarship demo</small>
      <select aria-label="Guide language" value={lang} onChange={e=>choose(e.target.value as Language)}>
        <option value="en">English</option><option value="hi">हिन्दी</option><option value="bn">বাংলা</option>
      </select></header>
      <ol lang={lang}>{steps.map(s=><li key={s}>{promptFor(lang,s)}</li>)}</ol>
      {viewer?<p>Read-only instructions. No information is submitted here.</p>:<>
        {!owner?<><p>Anyone with the link can read these steps for 30 minutes or until the server restarts. Keep this tab open to revoke access. Only step names are sent.</p>
          <button className="primary" disabled={busy} onClick={()=>act('create')}>Create 30-minute link</button></>:
          <aside><label htmlFor="url">Temporary guide link</label>
            <input id="url" value={link} readOnly onFocus={e=>e.target.select()}/>
            <section><button className="primary" onClick={async()=>{try{await navigator.clipboard.writeText(link);say('Link copied.')}catch{say('Select the link and copy it manually.')}}}>Copy link</button>
              <a href={link} target="_blank" rel="noreferrer">Open reader ↗</a></section>
            <p>Expires at {new Date(owner.expires).toLocaleTimeString()} · Opens {owner.opens}</p>
            <section><button disabled={busy} onClick={()=>act('stats')}>Refresh opens</button>
              <button className="danger" disabled={busy} onClick={()=>act('revoke')}>Revoke link</button></section>
            {!local && <><p>Scan to open the temporary reader.</p><Code value={link}/></>}
          </aside>}
        {local && <><p>This link works on this computer while the demo runs.</p>
          <details><summary>Show offline QR for a phone</summary>
          <p>Scanning copies the step names as text. This copy cannot expire or be revoked.</p>
          <Code value={'Stepora | Merit scholarship | '+steps.join(' > ')}/></details></>}
      </>}
    </>:viewer?(busy?<p>Opening guide…</p>:null):<>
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
