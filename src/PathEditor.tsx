import {display} from './semantic';
import {useState} from 'react';
import type {Label} from './controls';

type Snapshot={steps:Label[],index:number};

export function PathEditor({steps,apply,cancel}:{
  steps:Label[],apply:(steps:Label[])=>void,cancel:()=>void
}){
  const [current,set]=useState<Snapshot>({steps,index:0});
  const [past,remember]=useState<Snapshot[]>([]);
  const [future,keep]=useState<Snapshot[]>([]);
  const [message,say]=useState('');
  const {steps:items,index}=current;
  const changed=items.length!==steps.length||items.some((item,i)=>item!==steps[i]);
  function change(offset:-1|0|1){
    const next=items.slice();
    const [item]=next.splice(index,1);
    if(offset)next.splice(index+offset,0,item);
    remember([...past.slice(-39),current]);
    keep([]);
    set({steps:next,index:Math.min(index+offset,next.length-1)});
    say(offset?'Moved '+display(item)+' to step '+(index+offset+1)+'.':'Removed '+display(item)+'.');
  }
  return <section className="path-editor">
    <h2>Edit steps</h2>
    <p>Choose a step to move or remove. Check the order before saving. Some controls only appear after earlier steps.</p>
    <label>Selected step
      <select aria-label="Selected step" value={index} onChange={event=>{
        set({steps:items,index:Number(event.target.value)});say('');
      }}>
        {items.map((item,i)=><option key={i} value={i}>{i+1}. {display(item)}</option>)}
      </select>
    </label>
    <div className="tools">
      <button disabled={!index} onClick={()=>change(-1)}>Move up</button>
      <button disabled={index===items.length-1} onClick={()=>change(1)}>Move down</button>
    </div>
    <button disabled={items.length===1} onClick={()=>change(0)}>Remove step</button>
    <div className="tools">
      <button disabled={!past.length} onClick={()=>{
        keep([...future,current]);set(past.at(-1)!);remember(past.slice(0,-1));say('Edit undone.');
      }}>Undo edit</button>
      <button disabled={!future.length} onClick={()=>{
        remember([...past,current]);set(future.at(-1)!);keep(future.slice(0,-1));say('Edit restored.');
      }}>Redo edit</button>
    </div>
    <div role="status">{message}</div>
    <button className="primary" disabled={!changed} onClick={()=>apply(items)}>Apply to draft</button>
    <button onClick={cancel}>Cancel edits</button>
  </section>;
}
