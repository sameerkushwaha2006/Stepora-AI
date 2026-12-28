import {display} from './semantic';
import {useEffect,useRef,useState,type ReactNode} from 'react';
import {savePath} from './paths';

function Sheet({title,close,children}:{title:string;close:()=>void;children:ReactNode}){
  const ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    const dialog=ref.current!;
    dialog.showModal();
    return ()=>dialog.close();
  },[]);
  return <dialog ref={ref} aria-label={title} onCancel={close}>
    <section className="sheetTitle"><h2>{title}</h2><button aria-label="Close dialog" onClick={close}>×</button></section>
    {children}
  </dialog>;
}
const trial=[
  ['Settings','Home','Help'],
  ['Appearance','Account','Language'],
  ['Dark','System','Light']
];
export function Intro(){
  const [index,step]=useState(-1);
  const [hint,say]=useState('');
  const focus=useRef<HTMLButtonElement>(null);
  useEffect(()=>{if(index>=0)focus.current?.focus()},[index]);
  function go(next:number){say('');step(next)}
  return <><button className="tour" onClick={()=>go(0)}>Try a 3-step tour <span aria-hidden="true">→</span></button>
    {index>=0 && <Sheet title="Try a guided task" close={()=>go(-1)}>
      <p>Switch this sample workspace to dark mode. Nothing here changes your browser settings.</p>
      <div className="meter">{trial.map((_,i)=><i key={i} className={i<=index?'lit':''}/>)}</div>
      <div aria-live="polite">{index<3?<h3>Step {index+1} of 3 · Choose {trial[index][0]}</h3>:<h3>Tour complete</h3>}</div>
      <div className={'sample'+(index===3?' night':'')}>
        <div><span aria-hidden="true">● ● ●</span> &nbsp; Sample workspace</div>
        {index<3?<section key={index}>{[1,0,2].map(i=><button key={i} ref={i===0?focus:null} className={i===0?'target':''}
          onClick={()=>i===0?go(index+1):say('Try the outlined button to continue.')}>{trial[index][i]}</button>)}</section>:
          <section>✓ Dark mode is on in this example.</section>}
      </div>
      <p role="status">{hint || (index===3?'To make your own guide, open a trusted page and choose Stepora → Open on this page → Record buttons.':'Follow the purple outline. You control every click.')}</p>
      <footer>{index>0 && index<3 && <button onClick={()=>go(index-1)}>Previous step</button>}
        {index===3?<><button onClick={()=>go(0)}>Replay tour</button><button ref={focus} className="primary" onClick={()=>go(-1)}>Finish tour</button></>:
          <button onClick={()=>go(-1)}>Exit tour</button>}</footer>
    </Sheet>}
  </>;
}

export function PathEditor({origin,steps,close,done}:{origin:string;steps:string[];close:()=>void;done:()=>void}){
  const [history,set]=useState([steps]);
  const [busy,lock]=useState(false);
  const [error,say]=useState('');
  const items=history[history.length-1];
  function change(next:string[]){
    say('');
    set(prev=>[...prev.slice(-49),next]);
  }
  function move(i:number,d:number){
    const next=items.slice();
    [next[i],next[i+d]]=[next[i+d],next[i]];
    change(next);
  }
  async function save(){
    lock(true);
    try{await savePath({version:1,origin,buttons:items});done()}
    catch{lock(false);say('Could not save. Check storage and try again.')}
  }
  return <Sheet title="Edit toolbar steps" close={close}>
    <p className="domain">{origin}</p>
    <p>Keep steps in a working order. Saving preserves the original and reuses any identical path.</p>
    <fieldset disabled={busy}>
      <ol className="ordering">{items.map((label,i)=><li key={i}>
        <span><b>{i+1}</b>{display(label)}</span>
        <button aria-label={'Move step '+(i+1)+' up'} disabled={!i} onClick={()=>move(i,-1)}>↑</button>
        <button aria-label={'Move step '+(i+1)+' down'} disabled={i===items.length-1} onClick={()=>move(i,1)}>↓</button>
        <button aria-label={'Remove step '+(i+1)} disabled={items.length===1} onClick={()=>change(items.filter((_,j)=>j!==i))}>×</button>
      </li>)}</ol>
      <div role="status">{error||items.map(s=>display(s)).join(' → ')}</div>
      <footer><button disabled={history.length===1} onClick={()=>set(history.slice(0,-1))}>Undo</button>
        <button onClick={close}>Cancel edit</button>
        <button className="primary" disabled={items.join()===steps.join()} onClick={save}>Save as copy</button></footer>
    </fieldset>
  </Sheet>;
}
