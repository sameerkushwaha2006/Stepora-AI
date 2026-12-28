import {display} from './semantic';
import {useState} from 'react';
import {proposals,type Plan} from './planner';
import type {Saved} from './paths';
import type {Label} from './controls';

export function GoalBuilder({items,controls,choose,cancel}:{
  items:Saved[], controls:()=>Element[], choose:(steps:Label[])=>void,cancel:()=>void
}){
  const [query,edit]=useState('');
  const [plans,show]=useState<Plan[]|null>(null);
  function update(text:string){edit(text);show(null)}
  function generate(text:string){
    edit(text);
    show(proposals(text,new URL(location.href),items,controls()));
  }
  return <section className="builder">
    <h2>What do you want to do?</h2>
    <p>Use a short goal. This page can see typed text. Keep private details out.</p>
    <input aria-label="Guide goal" placeholder="dark mode kaise lagaye" maxLength={160}
      autoComplete="off" spellCheck={false} value={query}
      onChange={e=>update(e.target.value)}
      onKeyDown={e=>{e.stopPropagation();if(e.key==='Enter'&&!e.nativeEvent.isComposing)generate(query)}}/>
    <div className="examples">{['Night mode','High contrast','भाषा बदलें','সাহায্য'].map(text=>
      <button key={text} onClick={()=>generate(text)}>{text}</button>)}</div>
    <button className="primary" disabled={!query.trim()} onClick={()=>generate(query)}>Suggest steps</button>
    <div aria-live="polite">
      {plans?.length===0 && <p>No clear path here. Try one goal, open the starting view or record the steps.</p>}
      {plans?.map(({steps,source})=><div key={steps.join('|')} className="help">
        <small>{source}</small><b>{steps.map(s=>display(s)).join(' → ')}</b>
        <button onClick={()=>choose(steps)}>Review this path</button>
      </div>)}
    </div>
    <button onClick={cancel}>Cancel</button>
  </section>;
}
