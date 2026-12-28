import {useLayoutEffect, useState, useRef} from 'react';
import {ProgressMeter} from './ProgressMeter';
import {Voice} from './Voice';
import type {Language} from './steps';

const prompts={
  City:['Enter your city.','अपना शहर लिखें।','আপনার শহরের নাম লিখুন।'],
  District:['Choose or enter your district.','अपना ज़िला चुनें या लिखें।','আপনার জেলা বেছে নিন বা লিখুন।'],
  State:['Choose or enter your state.','अपना राज्य चुनें या लिखें।','আপনার রাজ্য বেছে নিন বা লিখুন।'],
  Language:['Choose your preferred language.','अपनी पसंद की भाषा चुनें।','আপনার পছন্দের ভাষা বেছে নিন।'],
  Programme:['Choose your programme of study.','अपना कोर्स चुनें।','আপনার কোর্স বেছে নিন।'],
  'Job title':['Enter the role you are looking for.','जिस पद की तलाश है उसका नाम लिखें।','যে পদ খুঁজছেন তার নাম লিখুন।'],
  'Work mode':['Choose remote, hybrid or on-site work.','काम करने का तरीका चुनें।','কীভাবে কাজ করতে চান বেছে নিন।'],
  'Experience level':['Choose the closest experience level.','अपने अनुभव का स्तर चुनें।','আপনার অভিজ্ঞতার স্তর বেছে নিন।'],
  Workshop:['Choose the workshop you want to attend.','अपनी पसंद की वर्कशॉप चुनें।','পছন্দের কর্মশালা বেছে নিন।'],
  'Time slot':['Choose a convenient time slot.','अपने लिए सही समय चुनें।','আপনার সুবিধামতো সময় বেছে নিন।']
} as const;
type Key=keyof typeof prompts;
const translated:Record<Key,[string,string]>={
  City:['शहर','শহর'],District:['ज़िला','জেলা'],State:['राज्य','রাজ্য'],
  Language:['भाषा','ভাষা'],Programme:['कोर्स','কোর্স'],'Job title':['पद का नाम','পদের নাম'],
  'Work mode':['काम का तरीका','কাজের ধরন'],'Experience level':['अनुभव का स्तर','অভিজ্ঞতার স্তর'],
  Workshop:['कार्यशाला','কর্মশালা'],'Time slot':['समय का स्लॉट','সময়ের স্লট']
};
const labels=new Map<string,Key>();
for(const key of Object.keys(prompts) as Key[]){
  labels.set(key.toLowerCase(),key);
  for(const name of translated[key])labels.set(name,key);
}
for(const [label,key] of Object.entries({
  'शहर':'City','শহর':'City','जिला':'District','জেলা':'District','राज्य':'State','রাজ্য':'State',
  'भाषा':'Language','ভাষা':'Language','Preferred language':'Language','Course':'Programme',
  'Job role':'Job title','Work arrangement':'Work mode','Workshop session':'Workshop'
} as const))labels.set(label.toLowerCase(),key);

// Accept static formatting only. A nested qualifier must not silently
// turn "City of birth" into "City". Never descend into answer controls.
function staticLabel(root:Element,field:Element,depth=0):string|null{
  if(depth>6||root.closest('[contenteditable]'))return null;
  let text='';
  for(const child of root.childNodes){
    if(child===field)continue;
    if(child.nodeType===Node.TEXT_NODE)text+=child.textContent;
    else if(child instanceof Element){
      if(child.matches('[aria-hidden=true], [hidden]'))continue;
      if(!child.matches('span,strong,b,em,i,small,abbr')||child.hasAttribute('aria-label'))return null;
      const part=staticLabel(child,field,depth+1);
      if(part===null)return null;
      text+=part;
    }
    if(text.length>100)return null;
  }
  return depth?text:text.trim();
}
function identify(field:HTMLInputElement|HTMLSelectElement){
  const names=Array.from(field.labels??[],label=>staticLabel(label,field));
  if(field.hasAttribute('aria-label'))names.push(field.getAttribute('aria-label'));
  const refs=field.getAttribute('aria-labelledby');
  if(refs!==null){
    const ids=refs.trim().split(/\s+/);
    if(!ids[0]||ids.length>4||new Set(ids).size!==ids.length)return;
    const parts=[];
    for(const id of ids){
      const matches=document.querySelectorAll('#'+CSS.escape(id));
      const source=matches[0];
      if(matches.length!==1||!source.matches('span,label,p,strong,b,div,small,abbr'))return;
      const part=staticLabel(source,field);
      if(!part)return;
      parts.push(part);
    }
    names.push(parts.join(' '));
  }
  const keys=names.map(name=>labels.get(name?.trim().toLowerCase().replace(/\s+/g,' ')
    .replace(/(?:\s*[:*]|\s*\((?:required|optional)\))+$/g,'')??''));
  if(keys[0]&&keys.every(key=>key===keys[0]))return keys[0];
}

type Field={node:HTMLSelectElement|HTMLInputElement;key:Key;required:boolean};
function fields(form:HTMLFormElement):Field[]{
  // A control may belong to this form via form="..." anywhere in the document.
  const controls=Array.from(form.elements);
  if(controls.some(node=>node.matches('input[type=password],[autocomplete*="one-time-code" i],[autocomplete*="cc-" i]')))return [];
  const result:Field[]=[];
  for(const node of controls){
    if(!(node instanceof HTMLInputElement || node instanceof HTMLSelectElement) || node.form!==form ||
      (node instanceof HTMLInputElement && (!['text','search'].includes(node.type)||node.readOnly)) ||
      !['','off','on','address-level1','address-level2'].includes(node.autocomplete) ||
      node.matches(':disabled') || node.closest('[hidden],[inert],[aria-hidden=true],[aria-disabled=true],[contenteditable]') ||
      !node.getClientRects().length || getComputedStyle(node).visibility!=='visible')continue;
    const key=identify(node);
    if(key)result.push({node,key,required:node.required||node.getAttribute('aria-required')==='true'});
  }
  return result.filter(f=>result.every(other=>other===f||other.key!==f.key));
}
function scan(){
  return Array.from(document.forms,form=>({form,steps:fields(form)})).filter(x=>x.steps.length>0);
}
type Choice=ReturnType<typeof scan>[number];
const issueNames={
  missing:['Missing','खाली','খালি'],
  manual:['Check manually','खुद जाँचें','নিজে যাচাই করুন'],
  format:['Check format','फ़ॉर्मैट जाँचें','বিন্যাস দেখুন'],
  short:['Too short','बहुत छोटा','খুব ছোট'],
  long:['Too long','बहुत लंबा','খুব বড়'],
  flagged:['Flagged by site','वेबसाइट ने त्रुटि बताई','সাইটে ত্রুটি দেখাচ্ছে']
} as const;
type Issue={at:number;kind:keyof typeof issueNames};

// Only inspect browser flags. Never read answers or website error messages.
function reason({node,required}:Field):Issue['kind']|undefined{
  if(node.willValidate){
    const flags=node.validity;
    if(flags.valueMissing)return 'missing';
    if(flags.tooShort)return 'short';
    if(flags.tooLong)return 'long';
    if(flags.patternMismatch||flags.typeMismatch||flags.badInput)return 'format';
    if(flags.customError)return 'flagged';
  }
  if(node.getAttribute('aria-invalid')?.toLowerCase()==='true')return 'flagged';
  if(required&&(!node.required||!node.willValidate))return 'manual';
}

function route(target:Choice,requiredOnly:boolean){
  return requiredOnly?target.steps.filter(step=>step.required):target.steps;
}
function sameStep(a:Field,b:Field){
  return a.node===b.node&&a.key===b.key&&a.required===b.required;
}
function unchanged(choice:Choice){
  const next=fields(choice.form);
  return choice.form.isConnected && next.length===choice.steps.length && next.every((f,i)=>
    sameStep(f,choice.steps[i]));
}

export function FormCoach({exit}:{exit:()=>void}){
  const section=useRef<HTMLElement>(null);
  const focusButton=useRef<HTMLButtonElement>(null);
  const reviewHeading=useRef<HTMLHeadingElement>(null);
  const [choices,update]=useState(scan);
  const [choice,choose]=useState<Choice|null>(null);
  const [index,move]=useState(0);
  const [lang,setLang]=useState<Language>('en');
  const [paused,setPaused]=useState(false);
  const [changed,warn]=useState(false);
  const [resume,setResume]=useState<{target:Choice;at:number}|null>(null);
  const [requiredOnly,filterRequired]=useState(false);
  const [reviewing,review]=useState(false);
  const [issues,setIssues]=useState<Issue[]|null>(null);
  const stepsInGuide=choice?route(choice,requiredOnly):[];
  const current=stepsInGuide[index];
  const text=current?prompts[current.key][{en:0,hi:1,bn:2}[lang]]:'';
  function reset(stale=false){
    if(section.current?.matches(':focus-within'))section.current.querySelector('select')?.focus();
    setPaused(false);review(false);setIssues(null);
    const available=scan();
    const target=stale&&choice?available.find(item=>item.form===choice.form):undefined;
    // Only keep the consecutive, unchanged steps the learner already passed.
    let at=0;
    const revised=target?route(target,requiredOnly):[];
    if(target&&choice){
      while(at<index&&at<revised.length&&sameStep(revised[at],stepsInGuide[at]))at++;
    }
    setResume(target&&at>0&&at<revised.length?{target,at}:null);
    choose(null);move(0);warn(stale);update(available);
  }
  function begin(target:Choice,at=0,only=false){
    if(!unchanged(target)){reset(true);return}
    setPaused(false);review(false);setIssues(null);
    filterRequired(only);setResume(null);warn(false);move(at);choose(target);
  }
  function continueFromPause(){
    if(!choice||!unchanged(choice)){reset(true);return}
    setPaused(false);
  }
  function navigate(next:number){
    if(!choice||!unchanged(choice)){reset(true);return}
    if(next>=0&&next<=stepsInGuide.length)move(next);
  }
  useLayoutEffect(()=>{
    if(!choice||paused)return;
    if(!current)reviewHeading.current?.focus();
    else if(!reviewing||document.activeElement!==current.node)focusButton.current?.focus();
  },[choice,index,reviewing,paused]);
  function collectIssues():Issue[]{
    return stepsInGuide.flatMap((field,at)=>{
      const kind=reason(field);
      return kind?[{at,kind}]:[];
    });
  }
  function revisit(at:number){
    if(!choice||!unchanged(choice)){reset(true);return}
    const fresh=collectIssues();
    if(!fresh.some(item=>item.at===at&&issues?.some(old=>old.at===at&&old.kind===item.kind))){setIssues(fresh);return}
    review(true);move(at);
    stepsInGuide[at].node.focus();
  }
  useLayoutEffect(()=>{
    if(!choice||current)return;
    const refresh=()=>{
      if(!unchanged(choice)){reset(true);return}
      setIssues(collectIssues());
    };
    refresh();
    let frame=0;
    const schedule=()=>{if(!frame)frame=requestAnimationFrame(()=>{frame=0;refresh()})};
    const observer=new MutationObserver(schedule);
    observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,
      attributeFilter:['required','aria-required','aria-label','aria-labelledby','aria-hidden','aria-disabled','hidden','class','style','disabled','readonly','type','autocomplete','form','id','for','inert','contenteditable','selected','aria-invalid','pattern','minlength','maxlength','multiple']});
    const events=['input','change','reset'];
    const onEdit=(event:Event)=>{
      if(event.target===choice.form||choice.steps.some(step=>event.target===step.node))schedule();
    };
    for(const event of events)document.addEventListener(event,onEdit,true);
    return ()=>{
      observer.disconnect();cancelAnimationFrame(frame);
      for(const event of events)document.removeEventListener(event,onEdit,true);
    };
  },[choice,current,requiredOnly]);
  useLayoutEffect(()=>{
    if(paused||!choice||!current)return;
    if(!unchanged(choice)){reset(true);return}
    const el=current.node;
    // Listen only on this field and only act on an explicit return shortcut.
    function returnToGuide(event:KeyboardEvent){
      if(!event.ctrlKey||!event.shiftKey||event.altKey||event.metaKey||
        event.defaultPrevented||event.isComposing||event.repeat||event.code!=='Space')return;
      event.preventDefault();
      event.stopPropagation();
      if(!unchanged(choice!)){reset(true);return}
      focusButton.current?.focus();
    }
    el.addEventListener('keydown',returnToGuide as EventListener);
    const panel=section.current?.closest('aside');
    function avoidField(r:DOMRect){
      if(!panel||panel.dataset.manual||r.bottom<0||r.top>innerHeight)return;
      const box=panel.getBoundingClientRect();
      const gap=12;
      if(r.bottom+gap<=box.top||r.top-gap>=box.bottom||
        r.right+gap<=box.left||r.left-gap>=box.right)return;
      // Prefer a full-height lateral position when the field leaves room.
      const side=box.width+16+gap;
      if(innerWidth>720&&Math.max(r.left,innerWidth-r.right)>=side){
        panel.dataset.dock=r.left>=side?'left':'right';
        panel.style.removeProperty('--available');
        return;
      }
      const above=r.top,below=innerHeight-r.bottom;
      const room=Math.floor(Math.max(above,below)-gap-8);
      panel.dataset.dock=above>below?'top':'bottom';
      panel.style.setProperty('--available',Math.max(90,room)+'px');
    }
    const ring=document.createElement('div');
    ring.setAttribute('aria-hidden','true');
    ring.style.cssText='position:fixed;pointer-events:none;z-index:2147483646;box-sizing:border-box;border:3px solid #6741d9;border-radius:10px;box-shadow:0 0 0 4px #805eee33';
    document.body.append(ring);
    let frame=0;
    function draw(){
      frame=0;
      if(!unchanged(choice!)){reset(true);return}
      const r=el.getBoundingClientRect();
      avoidField(r);
      Object.assign(ring.style,{top:r.top-4+'px',left:r.left-4+'px',width:r.width+8+'px',height:r.height+8+'px'});
    }
    function schedule(){if(!frame)frame=requestAnimationFrame(draw)}
    const observer=new MutationObserver(records=>{if(records.some(r=>r.target!==ring))schedule()});
    observer.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,
      attributeFilter:['for','form','id','class','style','required','aria-required','hidden','type','autocomplete','aria-label','aria-labelledby','inert','disabled','readonly','aria-disabled','aria-hidden','contenteditable']});
    const size=new ResizeObserver(schedule);
    size.observe(el);
    if(panel)size.observe(panel);
    window.addEventListener('scroll',schedule,true);
    window.addEventListener('resize',schedule);
    el.scrollIntoView({block:'center',behavior:'instant'});
    draw();
    return ()=>{
      el.removeEventListener('keydown',returnToGuide as EventListener);
      observer.disconnect();size.disconnect();cancelAnimationFrame(frame);ring.remove();
      if(panel){
        delete panel.dataset.dock;
        delete panel.dataset.manual;
        panel.style.removeProperty('--available');
      }
      window.removeEventListener('scroll',schedule,true);window.removeEventListener('resize',schedule);
    };
  },[choice,current,paused]);
  const t=(en:string,hi:string,bn:string)=>({en,hi,bn})[lang];
  const name=(key:Key)=>t(key,...translated[key]);
  const limit=current?.node instanceof HTMLInputElement?current.node:null;
  const requiredTitle=t('Required fields only','सिर्फ़ अनिवार्य फ़ील्ड','শুধু আবশ্যক ঘর');
  const resumeKey=resume?route(resume.target,requiredOnly)[resume.at]?.key:undefined;
  return <section ref={section} lang={lang}>
    <h2>{t('Form guidance','फ़ॉर्म भरने में मदद','ফর্ম পূরণে সহায়তা')}</h2>
      <select autoFocus aria-label={t('Guidance language','निर्देशों की भाषा','নির্দেশের ভাষা')} value={lang} onChange={e=>setLang(e.target.value as Language)}>
        <option value="en">English</option><option value="hi">हिन्दी</option><option value="bn">বাংলা</option>
      </select>
    {!choice?<><p>{t('Choose a form by its supported fields. Stepora leaves answers and submission to you.','फ़ील्ड देखकर फ़ॉर्म चुनें। जवाब आपको भरने हैं और फ़ॉर्म भी आपको ही जमा करना है।','ঘরগুলো দেখে ফর্ম বেছে নিন। উত্তর লিখবেন এবং ফর্ম জমা দেবেন আপনি।')}</p>
      {changed&&<p role="alert">{t('The form changed. Review the fields again.','फ़ॉर्म बदल गया है। फ़ील्ड दोबारा देखें।','ফর্ম বদলেছে। ঘরগুলো আবার দেখুন।')}</p>}
      {!choices.length&&<p>{t('No supported fields found. Open a form and scan again.','कोई परिचित फ़ील्ड नहीं मिली। फ़ॉर्म खोलकर फिर खोजें।','পরিচিত ঘর পাওয়া যায়নি। ফর্ম খুলে আবার খুঁজুন।')}</p>}
      {choices.map(({steps},i)=><div className="help" key={i} role="group" aria-label={t('Form','फ़ॉर्म','ফর্ম')+' '+(i+1)}>
        <b>{t('Form','फ़ॉर्म','ফর্ম')} {i+1}</b><p>{steps.map(f=>name(f.key)).join(' → ')}</p>
        {resume?.target===choices[i]&&resumeKey&&<>
          {requiredOnly&&<b>{requiredTitle}</b>}
          <p>{t('Keep '+resume.at+' unchanged '+(resume.at===1?'step':'steps')+' or start again.', 'पहले '+resume.at+' चरण नहीं बदले। आगे बढ़ें या फिर शुरू करें।','প্রথম '+resume.at+' ধাপ অপরিবর্তিত। এগিয়ে যান বা আবার শুরু করুন।')}</p>
          <button className="primary" onClick={()=>begin(choices[i],resume.at,requiredOnly)}>{t('Resume at '+name(resumeKey),'आगे बढ़ें — '+name(resumeKey),name(resumeKey)+' থেকে চালান')}</button>
        </>}
        <button className={resume?.target===choices[i]?'':'primary'} onClick={()=>begin(choices[i])}>{resume?.target===choices[i]?t('Restart form','फिर शुरू करें · फ़ॉर्म','আবার শুরু করুন · ফর্ম'):t('Guide form','निर्देश लें · फ़ॉर्म','নির্দেশ নিন · ফর্ম')} {i+1}</button>
        {steps.some(f=>f.required)&&steps.some(f=>!f.required)&&
          <button onClick={()=>begin(choices[i],0,true)}>{requiredTitle} · {steps.filter(f=>f.required).length}/{steps.length}</button>}
      </div>)}
      <button onClick={()=>reset()}>{t('Scan again','फिर खोजें','আবার খুঁজুন')}</button>
    </>:paused&&current?<>
      <div className="help" role="status">
        <b>{t('Guidance paused','निर्देश रुके हैं','নির্দেশ স্থগিত')}</b>
        <p>{index+1} / {stepsInGuide.length} · {name(current.key)}</p>
        {requiredOnly&&<small>{requiredTitle}</small>}
      </div>
      <button autoFocus className="primary" onClick={continueFromPause}>
        {t('Resume guidance','जारी रखें','আবার চালান')}
      </button>
    </>:current?<>
      {requiredOnly&&<><b>{requiredTitle}</b>
        <p>{t('Only recognized fields marked as required are shown. Check the rest yourself.','सिर्फ़ पहचानी गई अनिवार्य फ़ील्ड दिख रही हैं। बाकी फ़ॉर्म भी जाँचें।','শুধু চেনা আবশ্যক ঘর দেখানো হচ্ছে। বাকি ফর্মও দেখে নিন।')}</p></>}
      <ProgressMeter count={index} total={stepsInGuide.length} lang={lang}/>
      <div className="help" aria-live="polite">
        {reviewing&&limit&&limit.minLength>0&&<p>{t('Minimum length','न्यूनतम लंबाई','ন্যূনতম দৈর্ঘ্য')} · {limit.minLength}</p>}
        {reviewing&&limit&&limit.maxLength>=0&&<p>{t('Maximum length','अधिकतम लंबाई','সর্বোচ্চ দৈর্ঘ্য')} · {limit.maxLength}</p>}
        <b>{name(current.key)}{current.required?t(' · Required',' · अनिवार्य',' · আবশ্যক'):''}</b><p lang={lang}>{text}</p>
      </div>
      <button onClick={()=>setPaused(true)}>{t('Pause guidance','निर्देश रोकें','নির্দেশ থামান')}</button>
      <Voice localized lang={lang} text={text}/>
      <button ref={focusButton} aria-describedby="stepora-keys"
        aria-keyshortcuts={reviewing?'ArrowRight Escape':'ArrowLeft ArrowRight Escape'}
        onKeyDown={event=>{
          if(event.altKey||event.metaKey||event.shiftKey||event.ctrlKey||event.defaultPrevented||
            event.nativeEvent.isComposing||!['ArrowRight','ArrowLeft','Escape'].includes(event.key))return;
          event.preventDefault();event.stopPropagation();
          if(event.repeat)return;
          if(event.key==='Escape'){setPaused(true);return}
          if(reviewing){
            if(event.key==='ArrowRight')navigate(stepsInGuide.length);
          }else navigate(index+(event.key==='ArrowRight'?1:-1));
        }}
        onClick={()=>unchanged(choice)?current.node.focus():reset(true)}>{t('Focus field','फ़ील्ड पर जाएँ','ঘরে যান')}</button>
      <small id="stepora-keys">{reviewing?t('→ Review','→ समीक्षा','→ পর্যালোচনা'):t('← Previous · → Next or finish','← पिछला · → अगला या समाप्त','← আগের · → পরের বা শেষ')}<br/>
        {t('Esc pauses guidance. ','Esc से निर्देश रोकें। ','Esc দিয়ে নির্দেশ থামান। ')}
        {t('Enter opens the field. Ctrl + Shift + Space returns here.','Enter से फ़ील्ड पर जाएँ। Ctrl + Shift + Space से वापस आएँ।','Enter দিয়ে ঘরে যান। Ctrl + Shift + Space দিয়ে ফিরে আসুন।')}</small>
      {reviewing?<button className="primary" onClick={()=>navigate(stepsInGuide.length)}>
        {t('Back to review','समीक्षा पर लौटें','পর্যালোচনায় ফিরুন')}</button>:
      <div className="tools"><button disabled={!index} onClick={()=>navigate(index-1)}>{t('Previous field','पिछली फ़ील्ड','আগের ঘর')}</button>
      <button className="primary" onClick={()=>navigate(index+1)}>
        {index+1===stepsInGuide.length?t('Finish guidance','निर्देश पूरे करें','নির্দেশ শেষ করুন'):t('Next field','अगली फ़ील्ड','পরের ঘর')}</button></div>}
    </>:<><h2 tabIndex={-1} ref={reviewHeading}>{t('Guidance complete','निर्देश पूरे हुए','নির্দেশ শেষ')}</h2><p>{t('Check your answers and any other fields yourself. Stepora did not submit the form.','अपने उत्तर और बाकी फ़ील्ड जाँचें। Stepora ने फ़ॉर्म जमा नहीं किया है।','আপনার উত্তর ও বাকি ঘরগুলো দেখে নিন। Stepora ফর্ম জমা দেয়নি।')}</p>
      {issues&&<div className="help">
        <b role="status">{issues.length?t('Fields to review','इन फ़ील्ड को जाँचें','এই ঘরগুলো দেখুন'):
          t('No issues reported for the fields in this guide.','इस गाइड की फ़ील्ड में कोई त्रुटि नहीं दिखी।','এই নির্দেশিকার ঘরগুলোতে কোনো ত্রুটি দেখা যায়নি।')}</b>
        {issues.map(({at,kind})=><button key={at} onClick={()=>revisit(at)}>
          {issueNames[kind][{en:0,hi:1,bn:2}[lang]]} · {name(stepsInGuide[at].key)}
        </button>)}
        <button onClick={()=>unchanged(choice)?setIssues(collectIssues()):reset(true)}>{t('Check again','फिर जाँचें','আবার যাচাই করুন')}</button>
      </div>}
      <button onClick={()=>reset()}>{t('Review fields again','फ़ील्ड दोबारा देखें','ঘরগুলো আবার দেখুন')}</button></>}
    {choice&&!paused&&requiredOnly&&<button onClick={()=>begin(choice)}>{t('Restart with all supported fields','सभी उपलब्ध फ़ील्ड से फिर शुरू करें','সব পরিচিত ঘর নিয়ে আবার শুরু করুন')}</button>}
    <button onClick={exit}>{t('Stop guidance','निर्देश बंद करें','নির্দেশ বন্ধ করুন')}</button>
  </section>;
}
