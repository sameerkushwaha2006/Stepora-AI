import { useEffect, useState } from 'react';
import type { Language } from './steps';

type Props = {lang:Language; text:string; localized?:boolean};
export function Voice({lang,text,localized=false}: Props) {
  const t=(en:string,hi:string,bn:string)=>localized?({en,hi,bn})[lang]:en;
  const [on,setOn] = useState(false);
  const [retry,setRetry] = useState(0);
  const [status,setStatus] = useState('');
  useEffect(()=>{
    setStatus('');
    if (!on || !text) return;
    const engine = window.speechSynthesis;
    if (!engine || !window.SpeechSynthesisUtterance) {
      setStatus(t('Speech unavailable. Follow the written steps.','आवाज़ उपलब्ध नहीं है। लिखे निर्देश पढ़ें।','আওয়াজ পাওয়া যাচ্ছে না। লেখা নির্দেশ পড়ুন।'));
      return;
    }
    let reading = false;
    let disposed = false;
    function speak() {
      if (reading || disposed) return;
      const voices = engine.getVoices().filter(v=>v.localService && v.lang.split(/[-_]/)[0]===lang);
      const voice = voices.find(v=>v.lang.toLowerCase()===lang+'-in') ?? voices[0];
      if (!voice) {
        setStatus(t('No matching local voice. Follow the written steps or change language.','इस भाषा की आवाज़ उपलब्ध नहीं है। निर्देश पढ़ें या भाषा बदलें।','এই ভাষায় আওয়াজ নেই। নির্দেশ পড়ুন বা ভাষা বদলান।'));
        return;
      }
      const line = new SpeechSynthesisUtterance(text);
      line.lang = voice.lang;
      line.voice = voice;
      line.rate = 0.95;
      line.onerror = () => { if(!disposed) setStatus(t('Speech interrupted. Press Repeat or use the text.','आवाज़ रुक गई। फिर सुनें या निर्देश पढ़ें।','আওয়াজ থেমেছে। আবার শুনুন বা নির্দেশ পড়ুন।')); };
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
  },[on,lang,text,retry,localized]);
  return <>
    <div className="tools">
      <button className="light" aria-pressed={on} onClick={()=>setOn(!on)}>{on?t('Voice on','आवाज़ चालू','আওয়াজ চালু'):t('Voice off','आवाज़ बंद','আওয়াজ বন্ধ')}</button>
      {on && text && <button className="link" onClick={()=>setRetry(r=>r+1)}>{t('Repeat','फिर सुनें','আবার শুনুন')}</button>}
    </div>
    {status && <div className="hint" role="status">{status}</div>}
  </>;
}
