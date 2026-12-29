import {display} from './semantic';
import {Intro,PathEditor} from './Studio';
import {findGuides} from './search';
import {useState,useEffect} from 'react';
import {createRoot} from 'react-dom/client';
import {library,removeGuide} from './library';
import {origin} from './steps';
import {linkFor} from './share';
import {paths,deletePath} from './paths';
import {Transfer,exportPath} from './Transfer';


type Card={id:string,title:string,steps:string[],link?:string};
async function readCards(){
  const cards:Card[]=(await library()).map(({id,steps})=>({
    id,title:'Merit scholarship',steps,link:linkFor(steps)
  }));
  for(const p of await paths())cards.push({id:p.id,title:p.origin,steps:p.buttons});
  return cards;
}
function Guide({card}:{card:Card}){
  const [action,set]=useState('');
  const [feedback,say]=useState('');
  const link=card.link;
  async function erase(){
    try{
      if(link) await removeGuide(card.id);
      else await deletePath(card.id);
    }catch{say('Could not remove the guide. Try again.')}
  }
  return <article>
    <small>{link?'Scholarship':'Toolbar'} · {card.steps.length} steps</small>
    <h2>{link?card.title:display(card.steps.at(-1)!)}</h2>
    {!link && <p className="domain">{card.title}</p>}
    <ol>{card.steps.map((s,i)=><li key={i}><b>{i+1}</b>{display(s)}</li>)}</ol>
    <footer>{link?<><a className="primary" href={link} target="_blank" rel="noreferrer">Open for review</a>
      <button onClick={()=>{set(action==='share'?'':'share');say('')}}>Share link</button></>:
      <><button className="primary" onClick={()=>{set('edit');say('')}}>Edit steps</button>
      <button onClick={()=>exportPath({origin:card.title,version:1,buttons:card.steps})}>Export toolbar JSON</button>
      </>}
      <button className="danger" onClick={()=>{set('delete');say('')}}>Remove</button></footer>
    {!link && action==='edit' && <PathEditor origin={card.title} steps={card.steps} close={()=>set('')}
      done={()=>{set('');say('Path saved. The original is still available.')}}/>}
    {link && action==='share' && <aside><strong>Share this guide</strong><p>Choose cloud sharing for another device. The practice link and temporary local reader require your demo server.</p>
      <input readOnly aria-label="Practice link" value={link} onFocus={e=>e.target.select()}/>
      <section><a className="primary" target="_blank" rel="noreferrer" href={'https://stepora-guides.vercel.app/share'+new URL(link).hash}>Review for cloud sharing ↗</a>
      <a target="_blank" rel="noreferrer" href={origin+"/share"+new URL(link).hash}>Temporary link &amp; QR · local ↗</a>
      <button onClick={async()=>{try{await navigator.clipboard.writeText(link);say('Link copied.')}catch{say('Select the link above and copy it manually.')}}}>Copy practice link</button></section></aside>}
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
  return <><header><nav><strong><span className="mark">✦</span> Stepora AI</strong><small className="local">Saved on this device</small></nav></header>
    <main><div className="hero">
      <small>PERSONAL LIBRARY</small>
      <h1>My guides</h1>
      <p>Record a path once. Follow it at your own pace.</p><Intro/>
      <svg aria-hidden="true" viewBox="0 0 320 180" fill="none">
        <path d="M30 144H132Q154 144 154 122V56Q154 34 176 34H284" stroke="#c7baff" strokeWidth="3" strokeDasharray="6 7"/>
        <circle cx="38" cy="144" r="17" fill="#c8bbff"/><circle cx="38" cy="144" r="7" fill="#46339b"/>
        <g transform="rotate(-7 154 92)"><rect x="76" y="62" width="156" height="60" rx="15" fill="#fff"/>
        <rect x="90" y="76" width="32" height="32" rx="10" fill="#e8e1ff"/><path d="M100 86L112 92L100 99Z" fill="#634ac5"/>
        <path d="M136 87H209M136 98H180" stroke="#b7a7ef" strokeWidth="6" strokeLinecap="round"/></g>
        <circle cx="279" cy="34" r="24" fill="#9af3d7"/><path d="M269 34l7 7 13-15" stroke="#215c58" strokeWidth="4" strokeLinecap="round"/>
        <path d="M194 105l38 16-16 5-6 16Z" fill="#30235d" stroke="white" strokeWidth="3" strokeLinejoin="round"/>
      </svg>
    </div>
    <div className="tools">
    <section><input type="search" aria-label="Find guides" autoComplete="off" spellCheck={false} maxLength={160} placeholder="Search steps or ask how to do something" value={query} onChange={e=>search(e.target.value)}/>
      <select aria-label="Guide type" value={filter} onChange={e=>choose(e.target.value)}>{['All guides','Scholarship','Toolbar'].map(x=><option key={x}>{x}</option>)}</select>
      <a className="primary" href={origin+'/'} target="_blank" rel="noreferrer">Open practice portal ↗</a></section>

    <section className="searchTools">
      <button aria-pressed={smart} onClick={()=>toggle(!smart)}>Smart search {smart?'on':'off'}</button>
      {smart && !query && <><small>Try</small>{['Night mode','छात्रवृत्ति','জেলা'].map(x=><button key={x} onClick={()=>search(x)}>{x}</button>)}</>}
      {query && <button onClick={()=>{search('');choose('All guides')}}>Reset search</button>}
      <small>Runs on this device</small>
    </section>
    </div>
    <Transfer/>
    <aside role="status">{reason && <div>{reason}</div>}{status||(!cards.length?'Record a walkthrough in the practice portal or use Stepora on a trusted page.':
      results.length?results.length+' of '+cards.length+' guides':'No matching guides. Try another step or filter.')}</aside>
    {results.map(c=><Guide key={c.id+JSON.stringify(c.steps)} card={c}/>)}</main></>;
}
createRoot(document.getElementById('root')!).render(<App/>);
