import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';

const origin = 'http://127.0.0.1:4173';
const steps = ['Apply', 'District', 'Preview'] as const;
const prompts = ['Click Apply to open the form.', 'Choose a district from the list.', 'Click Preview to check the application.'];
const key = 'stepora.local.v1';
type Mode = 'idle' | 'record' | 'play' | 'saved' | 'done' | 'saving';
type Step = typeof steps[number];

// Only return canonical labels. The recording never includes field values or page text.
function label(el: HTMLElement): Step | 'alternative' | undefined {
  if (el.matches('select#district')) return 'District';
  if (!el.matches('button')) return;
  switch (el.textContent?.trim()) {
    case 'Apply': return 'Apply';
    case 'Preview': return 'Preview';
    case 'Review application': return 'alternative';
  }
}

function Panel({portal}: {portal: HTMLElement}) {
  const [mode, setMode] = useState<Mode>('idle');
  const [hasGuide, setHasGuide] = useState(false);
  const [index, setIndex] = useState(0);
  const [message, setMessage] = useState('');
  const [paused, setPaused] = useState('');
  const [approved, approve] = useState<HTMLElement | null>(null);
  const [candidate, suggest] = useState<HTMLElement | null>(null);
  const [revision, refresh] = useState(0);
  const active = mode === 'play' || mode === 'record';

  useEffect(() => {
    chrome.storage.local.get(key).then(data => {
      const guide = data[key] as Record<string, unknown> | undefined;
      setHasGuide(guide?.origin === origin && guide.version === 1 &&
        JSON.stringify(guide.steps) === JSON.stringify(steps));
    }).catch(() => setMessage('Could not read the saved guide. Reload to retry.'));
    const observer = new MutationObserver(() => refresh(n => n + 1));
    observer.observe(portal, {subtree:true, childList:true, attributes:true, attributeFilter:['hidden','disabled','class']});
    return () => observer.disconnect();
  }, [portal]);

  function change(next: Mode) {
    setMode(next);
    setIndex(0);
    setMessage('');
    setPaused('');
    suggest(null);
    approve(null);
  }

  useEffect(() => {
    if (!active) return;
    const expected = steps[index];
    const controls = Array.from(portal.querySelectorAll<HTMLElement>('button,select'))
      .filter(el => !el.matches(':disabled') && el.getClientRects().length > 0);
    const matches = controls.filter(el => label(el) === expected);
    const alternatives = controls.filter(el => label(el) === 'alternative');
    const possible = expected === 'Preview' && !matches.length && alternatives.length === 1
      ? alternatives[0] : null;
    const target = matches.length === 1 ? matches[0] : (possible === approved ? possible : null);
    suggest(possible);
    if (!target) {
      setPaused(possible ? 'Preview may now be called “Review application”. Is that correct?' :
        matches.length > 1 ? 'Two controls match. Restore Original layout to continue.' :
        'Target missing. Restore Original layout or reload the demo.');
      return;
    }
    setPaused('');
    target.dataset.steporaTarget = 'true';
    target.focus({preventScroll:true});
    target.scrollIntoView({block:'center',behavior:'instant'});
    let advancing = false;
    function observe(event: Event) {
      if (advancing || !event.isTrusted || !(event.target instanceof HTMLElement)) return;
      const el = event.target.closest<HTMLElement>('button,select');
      if (!el || event.type !== (el.matches('select') ? 'change' : 'click')) return;
      if (el !== target) {
        setMessage('Try the highlighted control to continue.');
        return;
      }
      if (el instanceof HTMLSelectElement && el.selectedIndex < 1) return;
      advancing = true;
      setMessage('');
      if (index + 1 < steps.length) {
        setIndex(index + 1);
      } else if (mode === 'play') {
        change('done');
      } else {
        change('saving');
        chrome.storage.local.set({[key]:{origin, version:1, steps:[...steps]}})
          .then(() => {setHasGuide(true); change('saved');})
          .catch(() => {change('idle'); setMessage('Save failed. Reload the page and try again.');});
      }
    }
    portal.addEventListener('click', observe, true);
    portal.addEventListener('change', observe, true);
    return () => {
      delete target.dataset.steporaTarget;
      portal.removeEventListener('click', observe, true);
      portal.removeEventListener('change', observe, true);
    };
  }, [mode, index, portal, revision, approved]);

  const instruction = candidate && candidate === approved && steps[index] === 'Preview'
    ? 'Click “Review application” to check your details.'
    : prompts[index];
  const finished = mode === 'done' || mode === 'saved';
  return <aside aria-label="Stepora guide">
    <header><strong>✦ Stepora AI</strong><small>{mode === 'record' ? '● RECORDING' : 'LOCAL DEMO'}</small></header>
    <div aria-live="polite">
      <h2>{active ? paused ? 'Guide paused' : 'Step '+(index+1)+' of 3' :
        finished ? mode === 'done' ? 'Guide complete' : 'Saved on this device' :
        mode === 'saving' ? 'Saving…' : 'Merit scholarship'}</h2>
      <p>{active ? paused || instruction : finished ? 'Reload to practice again. Nothing was submitted.' :
        'Practice Apply → District → Preview. Only step names are saved.'}</p>
      {message && <p>{message}</p>}
    </div>
    {active ? <>
      {paused && candidate && <button onClick={()=>approve(candidate)}>Confirm new label</button>}
      <button className="light" onClick={()=>change('idle')}>Stop</button>
    </> : finished ? <button onClick={()=>location.reload()}>Reload demo</button> :
      mode === 'idle' && <>
        {hasGuide && <button onClick={()=>change('play')}>Start guide</button>}
        <button className={hasGuide?'light':''} onClick={()=>change('record')}>Record walkthrough</button>
        {hasGuide && <button className="link" onClick={()=>chrome.storage.local.remove(key).then(()=>setHasGuide(false))}>Delete local guide</button>}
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
    @media(max-width:850px){aside{top:auto;bottom:8px;right:50%;transform:translateX(50%);padding:14px;max-height:40vh;overflow:auto}}
  `;
  shadow.append(styles);
  const highlight = document.createElement('style');
  highlight.textContent='[data-stepora-target]{outline:3px solid #7346ee!important;outline-offset:4px;box-shadow:0 0 0 11px #7346ee24}';
  document.head.append(highlight);
  document.body.append(host);
  createRoot(shadow).render(<Panel portal={portal}/>);
}
