import {useLayoutEffect, useState} from 'react';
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
const labels=new Map<string,Key>();
for(const key of Object.keys(prompts) as Key[])labels.set(key.toLowerCase(),key);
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
function sameStep(a:Field,b:Field){
  return a.node===b.node&&a.key===b.key&&a.required===b.required;
}
function unchanged(choice:Choice){
  const next=fields(choice.form);
  return choice.form.isConnected && next.length===choice.steps.length && next.every((f,i)=>
    sameStep(f,choice.steps[i]));
}

export function FormCoach({exit}:{exit:()=>void}){
  const [choices,update]=useState(scan);
  const [choice,choose]=useState<Choice|null>(null);
  const [index,move]=useState(0);
  const [lang,setLang]=useState<Language>('en');
  const [changed,warn]=useState(false);
  const [resume,setResume]=useState<{target:Choice;at:number}|null>(null);
  const current=choice?.steps[index];
  const text=current?prompts[current.key][{en:0,hi:1,bn:2}[lang]]:'';
  function reset(stale=false){
    const available=scan();
    const target=stale&&choice?available.find(item=>item.form===choice.form):undefined;
    // Only keep the consecutive, unchanged steps the learner already passed.
    let at=0;
    if(target&&choice){
      while(at<index&&at<target.steps.length&&sameStep(target.steps[at],choice.steps[at]))at++;
    }
    setResume(target&&at>0&&at<target.steps.length?{target,at}:null);
    choose(null);move(0);warn(stale);update(available);
  }
  function begin(target:Choice,at=0){
    if(!unchanged(target)){reset(true);return}
    setResume(null);warn(false);move(at);choose(target);
  }
  useLayoutEffect(()=>{
    if(!choice||!current)return;
    if(!unchanged(choice)){reset(true);return}
    const el=current.node;
    const ring=document.createElement('div');
    ring.setAttribute('aria-hidden','true');
    ring.style.cssText='position:fixed;pointer-events:none;z-index:2147483646;box-sizing:border-box;border:3px solid #6741d9;border-radius:10px;box-shadow:0 0 0 4px #805eee33';
    document.body.append(ring);
    let frame=0;
    function draw(){
      frame=0;
      if(!unchanged(choice!)){reset(true);return}
      const r=el.getBoundingClientRect();
      Object.assign(ring.style,{top:r.top-4+'px',left:r.left-4+'px',width:r.width+8+'px',height:r.height+8+'px'});
    }
    function schedule(){if(!frame)frame=requestAnimationFrame(draw)}
    const observer=new MutationObserver(records=>{if(records.some(r=>r.target!==ring))schedule()});
    observer.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,
      attributeFilter:['for','form','id','class','style','required','aria-required','hidden','type','autocomplete','aria-label','aria-labelledby','inert','disabled','readonly','aria-disabled','aria-hidden','contenteditable']});
    const size=new ResizeObserver(schedule);
    size.observe(el);
    window.addEventListener('scroll',schedule,true);
    window.addEventListener('resize',schedule);
    el.scrollIntoView({block:'center',behavior:'instant'});
    draw();
    return ()=>{
      observer.disconnect();size.disconnect();cancelAnimationFrame(frame);ring.remove();
      window.removeEventListener('scroll',schedule,true);window.removeEventListener('resize',schedule);
    };
  },[choice,current]);
  return <section>
    <h2>Form guidance</h2>
    {!choice?<><p>Choose a form by its supported fields. Stepora leaves answers and submission to you.</p>
      {changed&&<p role="alert">The form changed. Review the fields again.</p>}
      {!choices.length&&<p>No supported fields found. Open a form and scan again.</p>}
      {choices.map(({steps},i)=><div className="help" key={i}>
        <b>Form {i+1}</b><p>{steps.map(f=>f.key).join(' → ')}</p>
        {resume?.target===choices[i]&&<>
          <p>Keep {resume.at} unchanged {resume.at===1?'step':'steps'} or start again.</p>
          <button className="primary" onClick={()=>begin(choices[i],resume.at)}>Resume at {steps[resume.at].key}</button>
        </>}
        <button className={resume?.target===choices[i]?'':'primary'} onClick={()=>begin(choices[i])}>{resume?.target===choices[i]?'Restart form':'Guide form'} {i+1}</button>
      </div>)}
      <button onClick={()=>reset()}>Scan again</button>
    </>:current?<>
      <ProgressMeter count={index} total={choice.steps.length} lang={lang}/>
      <div className="help" aria-live="polite">
        <b>{current.key}{current.required?' · Required':''}</b><p lang={lang}>{text}</p>
      </div>
      <select aria-label="Guidance language" value={lang} onChange={e=>setLang(e.target.value as Language)}>
        <option value="en">English</option><option value="hi">हिन्दी</option><option value="bn">বাংলা</option>
      </select>
      <Voice lang={lang} text={text}/>
      <button onClick={()=>unchanged(choice)?current.node.focus():reset(true)}>Focus field</button>
      <div className="tools"><button disabled={!index} onClick={()=>move(index-1)}>Previous field</button>
      <button className="primary" onClick={()=>unchanged(choice)?move(index+1):reset(true)}>
        {index+1===choice.steps.length?'Finish guidance':'Next field'}</button></div>
    </>:<><h2>Guidance complete</h2><p>Check your answers and any other fields yourself. Stepora did not submit the form.</p>
      <button onClick={()=>reset()}>Review fields again</button></>}
    <button onClick={exit}>Stop guidance</button>
  </section>;
}
