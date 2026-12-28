import { useEffect, useState } from 'react';
import type { Language } from './steps';

type Props = {lang:Language; text:string};
export function Voice({lang,text}: Props) {
  const [on,setOn] = useState(false);
  const [retry,setRetry] = useState(0);
  const [status,setStatus] = useState('');
  useEffect(()=>{
    setStatus('');
    if (!on || !text) return;
    const engine = window.speechSynthesis;
    if (!engine || !window.SpeechSynthesisUtterance) {
      setStatus('Speech unavailable. Follow the written steps.');
      return;
    }
    let reading = false;
    let disposed = false;
    function speak() {
      if (reading || disposed) return;
      const voices = engine.getVoices().filter(v=>v.localService && v.lang.split(/[-_]/)[0]===lang);
      const voice = voices.find(v=>v.lang.toLowerCase()===lang+'-in') ?? voices[0];
      if (!voice) {
        setStatus('No matching local voice. Follow the written steps or change language.');
        return;
      }
      const line = new SpeechSynthesisUtterance(text);
      line.lang = voice.lang;
      line.voice = voice;
      line.rate = 0.95;
      line.onerror = () => { if(!disposed) setStatus('Speech interrupted. Press Repeat or use the text.'); };
      setStatus('');
      reading = true;
      engine.speak(line);
    }
    engine.addEventListener('voiceschanged',speak);
    speak();
    return ()=>{
      disposed = true;
      engine.removeEventListener('voiceschanged',speak);
      if(reading) engine.cancel();
    };
  },[on,lang,text,retry]);
  return <>
    <div className="tools">
      <button className="light" aria-pressed={on} onClick={()=>setOn(!on)}>{on?'Voice on':'Voice off'}</button>
      {on && text && <button className="link" onClick={()=>setRetry(r=>r+1)}>Repeat</button>}
    </div>
    {status && <div className="hint" role="status">{status}</div>}
  </>;
}
