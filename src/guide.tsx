import {ProgressMeter} from './ProgressMeter';
import {readLink} from './share';
import { useLayoutEffect } from "react";
import { library, storeGuide, removeGuide, type Entry } from './library';
import { Editor } from './Editor';
import { Voice } from './Voice';
const empty: Step[] = [];
import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { decode, encode, identify, origin, promptFor, recovery, type Language, type Step } from './steps';

type Mode = 'loading' | 'idle' | 'record' | 'play' | 'saving' | 'saved' | 'done';

function download(steps: Step[]) {
  const content = JSON.stringify(encode(steps), null, 2);
  const url = URL.createObjectURL(new Blob([content], {type:'application/json'}));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'stepora-guide.json';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url), 1000);
}

function Panel({portal}: {portal: HTMLElement}) {
  const [mode, setMode] = useState<Mode>('loading');
  const [entries, setEntries] = useState<Entry[]>([]);
  const [selected, select] = useState('');
  const entry = entries.find(item=>item.id===selected) ?? entries[0];
  const guide = entry?.steps ?? empty;
  const [editing, edit] = useState(false);
  const [deleting, confirmDelete] = useState(false);
  const [draft, setDraft] = useState<Step[]>([]);
  const [pending, setPending] = useState<Step[] | null>(null);
  // Keep only step identities. A learner may clear an earlier field during playback.
  const [completed, setCompleted] = useState<Step[]>([]);
  const index = Math.max(0, guide.findIndex(step => !completed.includes(step)));

  const [message, setMessage] = useState('');
  const [paused, setPaused] = useState<''|'renamed'|'duplicate'|'missing'>('');
  const [approved, approve] = useState<HTMLElement | null>(null);
  const [candidate, suggest] = useState<HTMLElement | null>(null);
  const [revision, refresh] = useState(0);
  const [lang, language] = useState<Language>('en');
  const copy = recovery[lang];
  const recording = mode === 'record';
  const active = mode === 'play' || recording;
  const expected: Step = recording ? !draft.length ? 'Apply' :
    draft.includes('District') ? 'Preview' : 'District' : guide[index] ?? 'Apply';

  useEffect(() => {
    if(location.hash.startsWith("#stepora=")){
      const shared=readLink(location.hash);
      if(shared)setPending(shared);else setMessage("Invalid guide link. Nothing was saved.");
      history.replaceState(history.state,"",location.pathname+location.search);
    }
    library().then(setEntries).catch(() => setMessage('Storage unavailable. Reload to retry.')).finally(()=>setMode('idle'));
    const observer = new MutationObserver(() => refresh(n => n + 1));
    observer.observe(portal, {subtree:true, childList:true, characterData:true, attributes:true,
      attributeFilter:['hidden','disabled','class','style']});
    return () => observer.disconnect();
  }, [portal]);

  function change(next: Mode) {
    setMode(next);
    edit(false);
    confirmDelete(false);
    setCompleted([]);
    setDraft([]);
    setPending(null);
    setMessage('');
    setPaused('');
    suggest(null);
    approve(null);
  }

  async function save(steps: Step[]) {
    change('saving');
    try {
      const updated = await storeGuide(steps);
      setEntries(updated);
      select(updated[0].id);
      change('saved');
    } catch {
      change('idle');
      setMessage('Save failed. Reload and try again.');
    }
  }

  async function remove() {
    change('loading');
    try {
      setEntries(await removeGuide(entry.id));
      select('');
    } catch {
      setMessage('Could not refresh your library. Reload to retry.');
    } finally {
      setMode('idle');
    }
  }

  async function loadFile(file: File) {
    change('loading');
    try {
      if (file.size > 4096) throw Error();
      const steps = decode(JSON.parse(await file.text()));
      if (!steps) throw Error();
      setPending(steps);
    } catch {
      setMessage('Invalid guide. Choose a Stepora demo JSON file under 4 KB.');
    } finally {
      setMode('idle');
    }
  }

  useLayoutEffect(() => {
    if (!active) return;
    const visible = (el: HTMLElement) => !el.matches(':disabled') && el.getClientRects().length > 0 &&
      getComputedStyle(el).visibility !== 'hidden';
    const controls = Array.from(portal.querySelectorAll<HTMLElement>('button,select')).filter(visible);
    const matches = controls.filter(el => identify(el) === expected);
    const alternatives = controls.filter(el => identify(el) === 'alternative');
    const possible = expected === 'Preview' && !matches.length && alternatives.length === 1
      ? alternatives[0] : null;
    const target = matches.length === 1 ? matches[0] : (possible === approved ? possible : null);
    suggest(possible);
    if(approved && approved!==possible)approve(null);
    if (!target) {
      setPaused(possible ? 'renamed' : matches.length > 1 || alternatives.length > 1 ? 'duplicate' : 'missing');
    } else {
      setPaused('');
      target.dataset.steporaTarget = 'true';
      target.focus({preventScroll:true});
      target.scrollIntoView({block:'center',behavior:'instant'});
    }
    let advancing = false;
    function observe(event: Event) {
      if (advancing || !event.isTrusted || !(event.target instanceof HTMLElement)) return;
      const el = event.target.closest<HTMLElement>('button,select');
      if (!el || event.type !== (el.matches('select') ? 'change' : 'click')) return;
      // Record approved field identities in encounter order. Never read selected values.
      if (recording && draft.length && el instanceof HTMLSelectElement && controls.includes(el)) {
        const field = identify(el);
        if (!field || field === 'alternative') return;
        setDraft(previous => {
          if (el.selectedIndex < 1) return previous.filter(step=>step !== field);
          return previous.includes(field) ? previous : [...previous,field];
        });
        setMessage('');
        return;
      }
      if (!recording && el instanceof HTMLSelectElement && controls.includes(el)) {
        const field = identify(el);
        if (field && field !== 'alternative' && completed.includes(field)) {
          if (el.selectedIndex < 1) setCompleted(done => done.filter(step => step !== field));
          setMessage('');
          return;
        }
      }
      if (!target) return;
      if (el !== target) {
        setMessage('retry');
        return;
      }
      if (el instanceof HTMLSelectElement && el.selectedIndex < 1) return;
      advancing = true;
      setMessage('');
      if (recording) {
        if (expected === 'Apply') setDraft(['Apply']);
        else if (expected === 'Preview') void save([...draft, 'Preview']);
      } else if (index + 1 < guide.length) {
        setCompleted(done => [...done, expected]);
      } else change('done');
    }
    portal.addEventListener('click', observe, true);
    portal.addEventListener('change', observe, true);
    return () => {
      if(target) delete target.dataset.steporaTarget;
      portal.removeEventListener('click', observe, true);
      portal.removeEventListener('change', observe, true);
    };
  }, [mode, completed, index, portal, revision, approved, expected, draft, guide]);

  const instruction = promptFor(lang, candidate && candidate === approved ? 'alternative' : expected);
  const finished = mode === 'done' || mode === 'saved';
  const busy = mode === 'loading' || mode === 'saving';
  const path = pending ?? (recording ? draft : guide);
  const title = active ? paused ? copy.paused : recording ? 'Recording walkthrough' :
    'Step '+(index+1)+' of '+guide.length : finished ? mode === 'done' ? 'Guide complete' : 'Saved on this device' :
    busy ? mode === 'saving' ? 'Saving…' : 'Loading…' : pending ? 'Review imported guide' : 'Merit scholarship';

  return <aside aria-label="Stepora guide">
    <header><strong>✦ Stepora AI</strong><small>{recording ? '● RECORDING' : 'LOCAL DEMO'}</small></header>
    {editing ? <Editor steps={guide} save={save} cancel={()=>edit(false)}/> : deleting ? <>
      <h2>Delete this guide?</h2>
      <p>{guide.join(' → ')}</p>
      <button onClick={remove}>Confirm delete</button>
      <button className="light" onClick={()=>confirmDelete(false)}>Keep guide</button>
    </> : <>
    <div aria-live="polite">
      <h2>{title}</h2>
      <p lang={active ? lang : 'en'}>{active ? (paused ? copy[paused] : instruction) :
        finished ? 'Reload to practice again. Nothing was submitted.' :
        pending ? 'Check the steps before saving. Identical paths share one entry.' :
        guide.length ? 'Ready to practice. Your answers stay out of the guide.' :
        'Record a path from Apply to Preview. Only step names are saved.'}</p>
      {recording && draft.length>0 && !paused && <div className="hint">Add Programme or Year in any order before Preview. District is required.</div>}
      {message && !paused && <p lang={active ? lang : 'en'} role="alert">{message==='retry' ? copy.retry : message}</p>}
    </div>
    {(mode==='play'||mode==='done') && <ProgressMeter lang={lang} total={guide.length} count={mode==='done'?guide.length:completed.length}/>}
    {mode==='idle' && !pending && entries.length>0 && <div className="library">
      <label htmlFor="saved">Saved guides · {entries.length}</label>
      <select id="saved" aria-label="Saved guides" value={entry.id} onChange={e=>select(e.target.value)}>
        {entries.map(item=><option key={item.id} value={item.id}>{item.steps.slice(1,-1).join(' → ')}</option>)}
      </select>
    </div>}
    {path.length>0 && <ol>{path.map((step,i)=>
      <li key={step} aria-current={mode==='play' && i===index ? 'step' : undefined}>
        {recording || finished || (mode==='play' && completed.includes(step)) ? '✓ ' : (i+1)+'. '}{step}
      </li>)}</ol>}
    {!busy && !finished && !pending && <label>Instructions
      <select value={lang} onChange={e=>language(e.target.value as Language)}>
        <option value="en">English</option><option value="hi">हिन्दी</option><option value="bn">বাংলা</option>
      </select>
    </label>}
    {active ? <>
      {paused && candidate && <button lang={lang} onClick={()=>approve(candidate)}>{copy.confirm}</button>}
      <Voice text={paused ? copy[paused] : instruction} lang={lang}/>
      <button className="light" onClick={()=>change('idle')}>Stop</button>
    </> : finished ? <button onClick={()=>location.reload()}>Reload demo</button> :
      mode === 'idle' && (pending ? <>
        <button onClick={()=>void save(pending)}>Save imported guide</button>
        <button className="light" onClick={()=>change('idle')}>Cancel</button>
      </> : <>
        {guide.length>0 && <button onClick={()=>change('play')}>Start guide</button>}
        <button className={guide.length?'light':''} onClick={()=>change('record')}>Record walkthrough</button>
        <div className="tools">
          <button className="link" onClick={e=>e.currentTarget.parentElement?.querySelector('input')?.click()}>Import JSON</button>
          <input type="file" hidden accept=".json" onChange={e=>{
            const file = e.target.files?.[0];
            e.target.value = '';
            if (file) void loadFile(file);
          }}/>
          {guide.length>0 && <button className="link" onClick={()=>download(guide)}>Export JSON</button>}
        </div>
        {guide.length>0 && <div className="tools">
          <button className="link" onClick={()=>edit(true)}>Edit steps</button>
          <button className="link" onClick={()=>confirmDelete(true)}>Delete local guide</button>
        </div>}
      </>)}
    </>}
  </aside>;
}

const portal = document.querySelector<HTMLElement>('section[data-stepora-demo="v1"]');
if (location.origin === origin && location.pathname === '/' && portal) {
  const host = document.createElement('div');
  const shadow = host.attachShadow({mode:'open'});
  const styles = document.createElement('style');
  styles.textContent = `
    aside{position:fixed;right:4%;top:16%;width:min(300px,83vw);padding:24px;background:#fff;
      border:1px solid #e1ddf4;border-radius:20px;box-shadow:0 14px 44px #2016421a;
      font:15px/1.45 system-ui;color:#221e39;z-index:100}
    header{display:flex;align-items:center;justify-content:space-between;color:#6039ca}
    small{font-size:10px;letter-spacing:1px;font-weight:700}
    h2{font-size:21px;margin:18px 0 6px} p{color:#5b5674;margin:6px 0 14px}
    button{font:600 14px system-ui;cursor:pointer;width:100%;padding:12px;background:#623cce;
      border:0;border-radius:10px;color:white;margin-top:6px}
    .light{background:#f1edff;color:#4e30aa}.link{color:#514a68;background:white}
    aside{box-sizing:border-box;width:min(346px,90vw);max-height:76vh;overflow:auto;overscroll-behavior:contain}
    select{max-width:100%}
    label,.tools{display:flex;justify-content:space-between;align-items:center;font-size:13px}
    label{margin:12px 0}
    select{font:inherit;padding:6px;border-radius:8px;border:1px solid #d8d2ea;background:white}
    ol{list-style:none;display:flex;gap:6px;flex-wrap:wrap;padding:0}
    li,.hint{font-size:13px;color:#595276;background:#f5f3fb;padding:6px 9px;border-radius:8px}
    li[aria-current]{background:#6139ca;color:white}
    .link{padding:7px;font-size:13px}
    .library label,.editor small{display:block;letter-spacing:1px;font-weight:700;color:#6046a3;font-size:11px;margin:16px 0 6px}
    .library select{width:100%;font-size:14px;padding:10px}
    .editor .row{display:flex;gap:5px;align-items:center;font-size:14px}
    .editor strong{margin-right:auto}
    .editor .row button{width:36px;padding:7px;font-size:17px}
    button:disabled{opacity:.45;cursor:default}
    button:hover:enabled{filter:brightness(.96)}
    button:focus-visible,select:focus-visible{outline:3px solid #7042d2;outline-offset:2px}
    button[aria-pressed=true]{background:#e0f6eb;color:#17584f}
    @media(max-width:850px){aside{top:auto;bottom:8px;right:50%;transform:translateX(50%);padding:14px;max-height:40vh;overflow:auto}}
  `;
  shadow.append(styles);
  const highlight = document.createElement('style');
  highlight.textContent='[data-stepora-target]{outline:3px solid #7346ee!important;outline-offset:4px;box-shadow:0 0 0 11px #7346ee24}';
  document.head.append(highlight);
  document.body.append(host);
  createRoot(shadow).render(<Panel portal={portal}/>);
}
