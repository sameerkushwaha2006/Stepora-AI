import {findGuides} from './search';
import {useState,useEffect} from 'react';
import {createRoot} from 'react-dom/client';
import {library,removeGuide} from './library';
import {origin} from './steps';
import {linkFor} from './share';
import {unpack} from './controls';

const prefix='stepora.buttons.v1:';
type Card={id:string,title:string,steps:string[],link?:string};
async function readCards(){
  const cards:Card[]=(await library()).map(({id,steps})=>({
    id,title:'Merit scholarship',steps,link:linkFor(steps)
  }));
  for(const [id,value] of Object.entries(await chrome.storage.local.get(null))){
    if(!id.startsWith(prefix))continue;
    const title=id.slice(prefix.length);
    try{
      const url=new URL(title);
      if(url.origin!==title || (url.protocol!=='https:' && title!==origin))continue;
    }catch{continue;}
    const steps=unpack(value,title);
    if(steps.length)cards.push({id,title,steps});
  }
  return cards;
}
function Guide({card}:{card:Card}){
  const [action,set]=useState('');
  const [feedback,say]=useState('');
  const link=card.link;
  async function erase(){
    try{
      if(link) await removeGuide(card.id);
      else await chrome.storage.local.remove(card.id);
    }catch{say('Could not remove the guide. Try again.')}
  }
  return <article>
    <small>{link?'Scholarship':'Toolbar'} · {card.steps.length} steps</small>
    <h2>{card.title}</h2>
    <ol>{card.steps.map((s,i)=><li key={i}><b>{i+1}</b>{s}</li>)}</ol>
    <footer>{link?<><a className="primary" href={link} target="_blank" rel="noreferrer">Open for review</a>
      <button onClick={()=>{set(action==='share'?'':'share');say('')}}>Share link</button></>:
      <small>Open the starting page, then choose Stepora in the toolbar.</small>}
      <button className="danger" onClick={()=>{set('delete');say('')}}>Remove</button></footer>
    {link && action==='share' && <aside>Only step names are included. The recipient needs Stepora and the local demo running.
      <input readOnly aria-label="Practice link" value={link} onFocus={e=>e.target.select()}/>
      <button onClick={async()=>{try{await navigator.clipboard.writeText(link);say('Link copied.')}catch{say('Select the link above and copy it manually.')}}}>Copy link</button></aside>}
    {action==='delete' && <aside>Remove this guide from this device? <button onClick={erase}>Confirm removal</button> <button onClick={()=>set('')}>Cancel</button></aside>}
    <div role="status">{feedback}</div>
  </article>
}
function App(){
  const [cards,show]=useState<Card[]>([]);
  const [status,tell]=useState('Loading guides…');
  const [smart,toggle]=useState(true);
  const [query,search]=useState('');
  const [filter,choose]=useState('All guides');
  useEffect(()=>{
    let revision=0;
    function refresh(){
      const id=++revision;
      readCards().then(data=>{if(id===revision){show(data);tell('')}})
        .catch(()=>{if(id===revision)tell('Storage unavailable. Reload to retry.')});
    }
    refresh();
    chrome.storage.local.onChanged.addListener(refresh);
    return ()=>{revision++;chrome.storage.local.onChanged.removeListener(refresh)};
  },[]);
  const pool=cards.filter(c=>filter==='All guides'||filter===(c.link?'Scholarship':'Toolbar'));
  const {matches:results,reason}=findGuides(pool,query,smart);
  return <><header><nav><strong>✦ Stepora AI</strong><small>Saved on this device</small></nav></header>
    <main><h1>My guides</h1><p>Review your steps or share a scholarship walkthrough.</p>
    <section><input type="search" aria-label="Find guides" autoComplete="off" spellCheck={false} maxLength={160} placeholder="Search steps or ask how to do something" value={query} onChange={e=>search(e.target.value)}/>
      <select aria-label="Guide type" value={filter} onChange={e=>choose(e.target.value)}>{['All guides','Scholarship','Toolbar'].map(x=><option key={x}>{x}</option>)}</select>
      <a className="primary" href={origin+'/'} target="_blank" rel="noreferrer">Open practice portal ↗</a></section>
    <section className="searchTools">
      <button aria-pressed={smart} onClick={()=>toggle(!smart)}>Smart search {smart?'on':'off'}</button>
      {smart && !query && <><small>Try</small>{['Night mode','छात्रवृत्ति','জেলা'].map(x=><button key={x} onClick={()=>search(x)}>{x}</button>)}</>}
      {query && <button onClick={()=>{search('');choose('All guides')}}>Reset search</button>}
      <small>Runs on this device</small>
    </section>
    <aside role="status">{reason && <div>{reason}</div>}{status||(!cards.length?'Record a walkthrough in the practice portal or use Stepora on a trusted page.':
      results.length?results.length+' of '+cards.length+' guides':'No matching guides. Try another step or filter.')}</aside>
    {results.map(c=><Guide key={c.id+JSON.stringify(c.steps)} card={c}/>)}</main></>;
}
createRoot(document.getElementById('root')!).render(<App/>);
