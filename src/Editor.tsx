import { useState } from 'react';
import { fields, type Step } from './steps';

type Props = {steps:Step[]; save:(steps:Step[])=>void; cancel:()=>void};

export function Editor({steps,save,cancel}: Props) {
  const [order,setOrder] = useState(steps.slice(1,-1));
  function move(i:number, delta:number) {
    const updated = [...order];
    [updated[i],updated[i+delta]] = [updated[i+delta],updated[i]];
    setOrder(updated);
  }
  const changed = order.join() !== steps.slice(1,-1).join();
  return <div className="editor">
    <h2>Edit steps</h2>
    <p>Apply and Preview stay at the ends. District is required. Save a new order to keep both versions.</p>
    <small>START · APPLY</small>
    {order.map((field,i)=><div className="row" key={field}>
      <strong>{field}</strong>
      <button className="light" aria-label={'Move '+field+' up'} disabled={!i} onClick={()=>move(i,-1)}>↑</button>
      <button className="light" aria-label={'Move '+field+' down'} disabled={i===order.length-1} onClick={()=>move(i,1)}>↓</button>
      {field!=='District' && <button className="light" aria-label={'Remove '+field} onClick={()=>setOrder(order.filter(f=>f!==field))}>×</button>}
    </div>)}
    {fields.filter(f=>!order.includes(f)).map(f=>
      <button key={f} className="light" onClick={()=>setOrder([...order,f])}>Add {f}</button>)}
    <small>FINISH · PREVIEW</small>
    <button disabled={!changed} onClick={()=>save(['Apply',...order,'Preview'])}>Save as copy</button>
    <button className="link" onClick={cancel}>Cancel edit</button>
  </div>;
}
