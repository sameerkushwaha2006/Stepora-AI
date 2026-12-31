import {optionList,descriptor,display,editor,fieldAction,targetLabel,verb} from './semantic';
import {PathEditor} from './PathEditor';
import {FormCoach} from './FormCoach';
import { GoalBuilder } from './GoalBuilder';
import {ProgressMeter,recovery} from './ProgressMeter';
import { session, mayNavigate, type Progress } from './checkpoint';
import { useEffect, useState, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { controlState, stateStep, identifyButton, resolveControl, wikiMenu, type Label } from './controls';
import { Voice } from './Voice';
import type { Language } from './steps';

const site=location.origin;
import {paths,savePath,deletePath,type Saved} from './paths';
type Mode='try'|'edit'|'fields'|'plan'|'resume'|'loading'|'idle'|'record'|'review'|'saving'|'play'|'done';
import {watchDisclosures,pageControls, clickedControl} from './componentControls';
type Match=ReturnType<typeof resolveControl>;
const empty:Match={satisfied:false,suggestion:undefined,label:undefined,count:0,target:null,renamed:false};

function SitePanel({close,host}:{close:()=>void;host:HTMLElement}){
  const focusedField=useRef<Element|null>(null);
  const deferReview=useRef<null|(()=>void)>(null);
  const popupGesture=useRef<Element|null>(null);
  const restoreFormFocus=useRef(false);
  const controls=()=>pageControls(host);
  const [mode,modeTo]=useState<Mode>('loading');
  const [resume,recover]=useState<Progress|null>(null);
  const [draft,recordState]=useState<Label[]>([]);
  const draftRef=useRef<Label[]>([]);
  function record(buttons:Label[]){draftRef.current=buttons;recordState(buttons)}
  const [items,list]=useState<Saved[]>([]);
  const [selected,select]=useState('');
  const current=items.find(p=>p.id===selected)??items[0];
  const previewing=mode==='try';
  const guide=previewing?draft:current?.buttons??[];
  const [index,advance]=useState(0);
  const [match,update]=useState<Match>(empty);
  const [approved,approve]=useState<{node:Element,label:Label}|null>(null);
  const [revision,rescan]=useState(0);
  const [editingCopy,setEditingCopy]=useState(false);
  const [generated,markGenerated]=useState(false);
  const [typing,allowTyping]=useState(false);
  useEffect(()=>{if(mode!=='record')allowTyping(false)},[mode]);
  const [notice,tell]=useState('');
  const [left,move]=useState(false);
  const [lang,setLang]=useState<Language>('en');
  const playing=mode==='play'||previewing;
  const creating=mode==='record'||mode==='review';
  const expected=guide[index];
  const actual=identifyButton(match.target,expected);
  const ready=playing && actual && (!match.renamed || (approved?.node===match.target && approved?.label===actual));
  const section=actual?.startsWith('Open · ')||actual?.startsWith('Close · ');
  const opening=actual?.startsWith('Open · ');
  const title=actual?.split(' · ')[1];
  const enable=actual?.startsWith('Enable · ');
  const toggle=enable||actual?.startsWith('Disable · ');
  const preference=actual?.startsWith('Preference · ');
  const option=actual?.split(' · ')[2];
  const instruction=descriptor(actual)?(match.satisfied?'Already set. Continue without changing it.':display(actual,match.target)):preference?(match.satisfied?
    (lang==='hi'?'यह विकल्प पहले से चुना गया है।':lang==='bn'?'এই বিকল্পটি ইতিমধ্যেই নির্বাচিত।':'Already selected. Continue without changing it.'):
    (lang==='hi'?title+' में “'+option+'” चुनें।':lang==='bn'?title+' থেকে “'+option+'” নির্বাচন করুন।':'Choose “'+option+'” under '+title+'.')):toggle?(match.satisfied?
    (lang==='hi'?'यह सेटिंग पहले से सही है।':lang==='bn'?'এই সেটিং ইতিমধ্যেই ঠিক আছে।':'Already '+(enable?'on':'off')+'. Continue without toggling.'):
    (lang==='hi'?'“'+title+'” '+(enable?'चालू करें।':'बंद करें।'):lang==='bn'?'“'+title+'” '+(enable?'চালু করুন।':'বন্ধ করুন।'):'Turn '+(enable?'on':'off')+' “'+title+'”.')):
    section?(match.satisfied?
    (lang==='hi'?'यह चरण पहले से पूरा है।':lang==='bn'?'এই ধাপটি আগেই সম্পন্ন হয়েছে।':'Already '+(opening?'open':'closed')+'. Continue without toggling.'):
    (lang==='hi'?'“'+title+'” '+(opening?'खोलें।':'बंद करें।'):lang==='bn'?'“'+title+'” '+(opening?'খুলুন।':'বন্ধ করুন।'):(opening?'Open':'Close')+' “'+title+'”.')):
    lang==='hi'?'“'+actual+'” दबाएँ।':lang==='bn'?'“'+actual+'” চাপুন।':'Choose “'+actual+'”.';

  function htmlTarget(el:Element|null):el is HTMLElement{
    const view=el?.ownerDocument.defaultView;
    return !!view&&el instanceof view.HTMLElement;
  }
  function focusTarget(){
    const hit=resolveControl(expected,controls());
    if(!ready || !htmlTarget(hit.target) || hit.target!==match.target || hit.label!==actual){
      approve(null);update(hit);return;
    }
    hit.target.focus({preventScroll:true});
    hit.target.scrollIntoView({block:'center'});
    if(!hit.target.matches(':focus'))tell('Use the highlighted control directly.');
  }
  function draftProgress(mode:'try'|'review',cursor=0,language=lang):Progress{
    return {mode,buttons:draft,cursor,lang:language,copy:generated?true:undefined};
  }
  function saveCursor(cursor:number,language=lang){
    checkpoint(previewing?draftProgress('try',cursor,language):{mode:'play',buttons:guide,cursor,lang:language});
  }
  // Keep capture-time writes synchronous with the click that starts a navigation.
  function completeStep(){
    if(index===guide.length-1){
      if(previewing){checkpoint(draftProgress('review'));transition('review');tell('Draft walkthrough complete. Review before saving.')}
      else {
        // A final navigation can destroy the panel before the completion screen paints.
        if(mayNavigate(expected))checkpoint({mode:'done',buttons:guide,cursor:guide.length,lang});
        else checkpoint();
        transition('done');
      }
    }
    else{
      saveCursor(index+1);
      approve(null);update(empty);tell('');advance(index+1);
    }
  }
  function acceptExisting(){
    const hit=resolveControl(expected,controls());
    if(ready&&hit.target===match.target&&hit.label===actual&&hit.satisfied)completeStep();
    else update(hit);
  }
  function rewind(){
    if(index===0)return;
    const cursor=index-1;
    advance(cursor);approve(null);update(empty);tell('');
    saveCursor(cursor);
  }
  function checkpoint(value?:Progress,paused=false){
    void session(value?(paused?'pause':'write'):'clear',value).catch(()=>tell('Session unavailable. Continue on this page only.'));
  }
  useEffect(()=>{
    if(mode==='review')checkpoint(draft.length?draftProgress('review'):undefined);
  },[mode,draft,lang,generated]);
  function transition(next: Mode){
    if(next==='try')checkpoint(draftProgress('try'));
    if(next==='play')saveCursor(0);
    if(next==='idle') checkpoint();
    if(next==='record')checkpoint({mode:'record',buttons:[],cursor:0,lang});
    if(next!=='review' && next!=='saving' && next!=='edit' && next!=='try')markGenerated(false);
    recover(null);
    modeTo(next); tell(''); approve(null); update(empty); advance(0);
    if(next!=='review' && next!=='saving' && next!=='edit' && next!=='try') record([]);
  }
  async function load(expectedResume?:Progress,backToDraft=false){
    modeTo('loading');
    tell('');
    try {
      const saved=await paths(site);
      list(saved);
      const {progress:state,continuing}=await session('read');
      const previous=saved.find(p=>p.buttons.join()===state?.buttons.join());
      if(state && ((state.mode!=='play' && state.mode!=='done') || previous)){
        if((state.mode==='play'||state.mode==='done') && previous)select(previous.id);
        if(state.mode==='done'){
          // A completion receipt never restarts playback.
          setLang(state.lang);advance(state.cursor);recover(null);modeTo('done');
          tell('All guide actions recorded. Check that the destination meets your goal.');
          return;
        }
        if(!expectedResume&&continuing&&['record','play','try'].includes(state.mode)){
          continueGuide(state,false);
          return;
        }
        if(expectedResume && state.mode===expectedResume.mode && state.cursor===expectedResume.cursor &&
          state.lang===expectedResume.lang && state.copy===expectedResume.copy &&
          state.buttons.join()===expectedResume.buttons.join()){
          continueGuide(backToDraft?{...state,mode:'review',cursor:0}:state);
          return;
        }
        recover(state);
        if(expectedResume)tell('Progress changed. Check the next step before resuming.');
        modeTo('resume');
        return;
      }
      if(state){checkpoint();tell('The saved guide is no longer available.')}
      else if(expectedResume)tell('Progress expired or was cleared. Start again.');
    } catch {tell('Could not restore this session. You can still practice on this page.');}
    recover(null);
    modeTo('idle');
  }
  useEffect(()=>{void load()},[]);
  useEffect(()=>{
    // Popup messages contain no guide content. Read the tab checkpoint via the worker.
    if(!chrome.runtime.onMessage)return;
    const receive:Parameters<typeof chrome.runtime.onMessage.addListener>[0]=(msg,sender,reply)=>{
      if(msg?.channel!=='stepora-panel' || sender.id!==chrome.runtime.id ||
        sender.url!==chrome.runtime.getURL('popup.html') || msg.origin!==site)return;
      const available=mode==='idle'||mode==='done';
      if(available && msg.action==='refresh')void load();
      reply({available});
    };
    chrome.runtime.onMessage.addListener(receive);
    return ()=>chrome.runtime.onMessage.removeListener(receive);
  },[mode]);
  function pause(){
    const state:Progress=mode==='record'?{mode:'record',buttons:draft,cursor:0,lang}:
      previewing?draftProgress('try',index):{mode:'play',buttons:guide,cursor:index,lang};
    checkpoint(state,true);
    recover(state);
    update(empty);approve(null);tell('Progress paused for up to 15 minutes in this tab.');
    modeTo('resume');
  }
  function continueGuide(state:Progress,refresh=true){
    if(state.mode!=='play'){
      record(state.buttons);
      markGenerated(state.copy===true);
    }
    advance(state.cursor);
    setLang(state.lang);
    modeTo(state.mode);
    recover(null);
    if(refresh)checkpoint(state);
  }
  function replaceDraft(buttons:Label[]){
    record(buttons);
    checkpoint({mode:'record',buttons,cursor:0,lang});
  }
  async function persist(remove=false){
    transition('saving');
    try {
      if(remove){
        await deletePath(current.id);
        select('');
      }else{
        const saved=await savePath({version:1,origin:site,buttons:draft});
        select(saved.id);
      }
      list(await paths(site));
      transition('idle');
      tell(remove?'Guide deleted.':'Guide saved on this device.');
    } catch {
      modeTo(remove?'idle':'review');
      tell('Storage unavailable. Try again.');
    }
  }

  useEffect(()=>{
    if(!playing && mode!=='record') return;
    const lookup=()=>resolveControl(expected,controls());
    let frame=0,pending=0;
    // Only pending popup verification can buffer subsequent, independently
    // matched actions. Keep descriptors in memory, never events or values.
    let trailing:Label[]|undefined;
    let reviewRequested=false,clickedLauncher=false;
    let launcher:Label|undefined;
    function finishPopup(opener?:Label){
      const later=trailing??[];
      trailing=undefined;
      deferReview.current=null;
      if(playing){if(opener)capture(opener);return}
      const batch=opener?[opener,...later]:later;
      if(batch.length&&draftRef.current.length<20){
        replaceDraft([...draftRef.current,...batch].slice(0,20));
        tell('');
      }
      if(reviewRequested)transition('review');
    }
    function scan(){
      const next=resolveControl(expected,pageControls(host,observer));
      if(approved && (approved.node!==next.target || approved.label!==next.label))approve(null);
      update(old=>old.satisfied===next.satisfied && old.suggestion===next.suggestion && old.label===next.label && old.target===next.target && old.count===next.count && old.renamed===next.renamed?old:next);
    }
    const observer=new MutationObserver(()=>{
      cancelAnimationFrame(frame);
      frame=requestAnimationFrame(scan);
    });
    if(playing)scan();
    function queueMenu(el:HTMLInputElement, on:boolean){
      const menu=wikiMenu(el);
      if(!menu||pending)return;
      const name:Label=`${on?'Open':'Close'} · ${menu.title}`;
      // Vector may update ARIA and menu visibility after native activation.
      // Confirm the actual state, whether activation arrives through click,
      // keyboard or change. Never change the checkbox ourselves.
      const deadline=performance.now()+750;
      const verify=()=>{
        pending=0;
        const state=controlState(el);
        if(el.isConnected && (!state||state.on!==on) && performance.now()<deadline){
          pending=window.setTimeout(verify,50);
          return;
        }
        const hit=resolveControl(name,controls());
        if(!state||state.owner!==menu.content||hit.target!==el||!hit.satisfied){
          if(playing)scan();tell('Step unchanged. Check the menu state or duplicate controls.');return;
        }
        if(playing){
          if(name!==expected){scan();tell('Step unchanged. Use the highlighted menu.');return;}
          completeStep();
        }else if(draftRef.current.length<20){replaceDraft([...draftRef.current,name]);tell('')}
      };
      pending=window.setTimeout(verify,0);
    }
    function capture(label:Label){
      if(trailing){
        if(draftRef.current.length+trailing.length>=20)return;
        trailing.push(label);
        // Send before the anchor default action can unload this document.
        // On a surviving page finishPopup replaces this with verified state.
        if(mayNavigate(label)){
          const press=clickedLauncher&&launcher?[launcher]:[];
          checkpoint({mode:'record',buttons:[...draftRef.current,...press,...trailing].slice(0,20),cursor:0,lang});
        }
        return;
      }
      if(playing){
        if(expected===label)completeStep();
      }else if(draftRef.current.length<20){replaceDraft([...draftRef.current,label]);tell('')}
    }
    function semantic(el:Element, action?:Parameters<typeof targetLabel>[2]){
      if((pending&&!trailing)||playing&&!descriptor(expected))return;
      const nodes=controls();
      const label=playing&&descriptor(expected)?expected:targetLabel(el,nodes,action);
      if(!label||!descriptor(label)||action&&verb(label)!==action||playing&&resolveControl(label,nodes).target!==el){
        if(!playing)tell('Skipped. Check for unsupported or duplicate controls.');
        return;
      }
      const op=verb(label);
      if(action||['Activate','Launch','Card','Press','Follow','Language','Choose'].includes(op)){
        capture(label);return true;
      }
      if(pending)return;
      if(!['Open','Close','Check','Uncheck'].includes(op)||resolveControl(label,nodes).satisfied)return;
      if(!playing){
        trailing=[];
        launcher=undefined;
        clickedLauncher=false;
        deferReview.current=()=>{reviewRequested=true;tell('Checking control state before review.')};
      }
      const until=performance.now()+750;
      const verify=()=>{
        pending=0;
        const after=resolveControl(label,controls());
        if(after.satisfied&&(after.target===el||!el.isConnected)){if(playing)capture(label);else finishPopup(label)}
        else if(performance.now()<until)pending=window.setTimeout(verify,50);
        else {if(!playing)finishPopup();tell('Step unchanged. Check the control state.')}
      };
      pending=window.setTimeout(verify,0);
    }
    function eventField(e:Event){
      const path=e.composedPath();
      if(!e.isTrusted||path.includes(host))return;
      return path.find((n): n is Element=>n instanceof Element&&editor(n));
    }
    function fieldEvent(e:Event){
      const el=eventField(e);
      if(!el||(!el.matches(':focus')&&!(e.type==='click'&&el instanceof HTMLInputElement&&el.type==='search')))return;
      const op=fieldAction(el);
      if(!op)return;
      if(e.type==='input'){
        if(op!=='Focus'||!(e instanceof InputEvent)||!e.inputType.startsWith('insert')||(!playing&&!typing))return;
        const last=trailing?.at(-1)??draftRef.current.at(-1);
        if(!playing&&descriptor(last)&&verb(last)==='Type'&&identifyButton(el,last)===last)return;
        semantic(el,'Type');return;
      }
      if(focusedField.current===el)return;
      if(semantic(el,op))focusedField.current=el;
    }
    function blurField(e:FocusEvent){
      if(e.isTrusted&&focusedField.current&&e.composedPath().includes(focusedField.current))focusedField.current=null;
    }
    // Some popup libraries open on pointerdown and hide the trigger from
    // accessibility APIs before dispatching (or suppressing) click.
    function popupDown(e:PointerEvent){
      if(pending)return;
      popupGesture.current=null;
      if(!e.isTrusted||!e.isPrimary||e.button!==0||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
      const el=clickedControl(e,host);
      if(el instanceof HTMLInputElement||!el?.matches('button[aria-haspopup][aria-expanded=false],[role=button][aria-haspopup][aria-expanded=false]'))return;
      const nodes=controls();
      const label=targetLabel(el,nodes);
      if(!label||verb(label)!=='Open'||playing&&label!==expected)return;
      popupGesture.current=el;
      if(!playing){
        trailing=[];
        clickedLauncher=false;
        launcher=targetLabel(el,nodes,'Launch');
        deferReview.current=()=>{reviewRequested=true;tell('Checking menu state before review.')};
      }
      const until=performance.now()+750;
      function verify(){
        pending=0;
        if(!el||!label||popupGesture.current!==el)return;
        // The site can replace the trigger before click bubbles. Only accept
        // a unique, revalidated replacement for the original descriptor.
        const current=el.isConnected?el:resolveControl(label,controls()).target;
        if(current?.getAttribute('aria-expanded')==='true')finishPopup(label);
        else if(performance.now()<until)pending=window.setTimeout(verify,32);
        else {popupGesture.current=null;finishPopup()}
      }
      pending=window.setTimeout(verify,0);
    }
    function handle(e:MouseEvent){
      if(!e.isTrusted||e.button!==0||e.ctrlKey||e.altKey||e.metaKey||e.shiftKey) return;
      const el=clickedControl(e,host);
      if(!el) {if(!playing&&e.button===0&&!e.composedPath().includes(host))tell('Skipped. No supported interactive target.');return;}
      if(e.detail&&popupGesture.current===el){if(!pending)popupGesture.current=null;else clickedLauncher=true;return}
      if(editor(el)){fieldEvent(e);return}
      if(el.matches('[role=option]')){
        const list=optionList(el);
        if(list){semantic(list,'Pick');return}
      }
      if(el.matches('[role=listbox]'))return;
      // A checkbox has already toggled at native click dispatch. A cancelled
      // activation is reverted before the deferred state check.
      if(el instanceof HTMLInputElement){
        // Some popup launchers cancel the checkbox default, so no change fires.
        if(el.matches('input[type=checkbox][role=button][aria-haspopup]:not([aria-expanded]):not([aria-controls])')&&!wikiMenu(el)){
          semantic(el,'Press');return;
        }
        if(e.button===0&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.shiftKey)queueMenu(el,el.checked);
        return;
      }
      if(el instanceof HTMLAnchorElement&&(e.button!==0||e.ctrlKey||e.altKey||e.metaKey||e.shiftKey))return;
      const name=identifyButton(el,playing?expected:undefined);
      if(pending&&(!trailing||(name&&stateStep(name)))){tell('Waiting for the previous control to change.');return;}
      if(descriptor(name)||(!playing&&(!name||(!stateStep(name)&&(el.hasAttribute('aria-expanded')||resolveControl(name,controls()).count>1))))){
        semantic(el);return;
      }
      if(name&&stateStep(name)){
        if(resolveControl(name,controls()).target!==el){
          tell('Skipped. Check for duplicate controls.');return;
        }
        if(playing&&(name!==expected||lookup().target!==el)){
          tell('Step unchanged. Check the highlighted control.');return;
        }
        const before=controlState(el);
        if(!before)return;
        // Wait for a deferred state update. Never activate the page control ourselves.
        const deadline=performance.now()+750;
        const verify=()=>{
          pending=0;
          const state=controlState(el);
          if(el.isConnected && (!state||state.on===before.on) && performance.now()<deadline){
            pending=window.setTimeout(verify,50);
            return;
          }
          const after=resolveControl(name,controls());
          if(!state||state.owner!==before.owner||state.on===before.on||after.target!==el||!after.satisfied){
            tell('Step unchanged. Check the '+(el.matches('[role=switch]')?'switch':'section')+' state.');return;
          }
          if(playing)completeStep();
          else if(draftRef.current.length<20){replaceDraft([...draftRef.current,name]);tell('')}
        }
        pending=window.setTimeout(verify,0);
        return;
      }
      if(mode==='record'){
        if(!name) {tell('Skipped. Choose a supported control outside forms.');return;}
        if(resolveControl(name,controls()).target!==el){
          tell('Skipped. Several controls have this label.');return;
        }
        if (draftRef.current.length>=20) return;
        capture(name);
      } else {
        const hit=lookup();
        if(!name || !hit.target || el!==hit.target || (hit.renamed && (approved?.node!==el || approved.label!==name))){
          tell('Step unchanged. Check the current button and return if needed.');
          return;
        }
        completeStep();
      }
    }
    function changed(e:Event){
      if(!e.isTrusted||(pending&&!trailing)||e.composedPath().includes(host))return;
      const el=e.composedPath()[0];
      if(el instanceof HTMLSelectElement){semantic(el,'Select');return;}
      if(!(el instanceof HTMLInputElement))return;
      if(wikiMenu(el)){queueMenu(el,el.checked);return;}
      if(el.type==='checkbox'){
        if(el.matches('[role=button][aria-haspopup]:not([aria-expanded]):not([aria-controls])'))return;
        semantic(el,el.matches('[role=button],[aria-haspopup]')?(el.checked?'Open':'Close'):(el.checked?'Check':'Uncheck'));return;
      }
      if(!el.checked||el.type!=='radio')return;
      const name=identifyButton(el);
      if(!name?.startsWith('Preference · ')){semantic(el,'Choose');return;}
      const hit=resolveControl(name,controls());
      if(hit.target!==el||!hit.satisfied){if(playing)scan();tell('Skipped. Check for duplicate preference options.');return;}
      if(playing){
        if(name!==expected){scan();tell('Step unchanged. Select the highlighted preference.');return;}
        completeStep();
      }else capture(name);
    }
    // A search component can replace its input between focus and click.
    // Only accept focus associated with a trusted Tab or field pointer gesture.
    let tabTime=-Infinity;
    function pointerSearch(e:PointerEvent){
      tabTime=-Infinity;
      if(!e.isTrusted||e.button!==0||e.composedPath().includes(host)||!eventField(e))return;
      tabTime=performance.now();
      fieldEvent(e);
    }
    function focusSearch(e:FocusEvent){
      if(performance.now()-tabTime<300)fieldEvent(e);
      tabTime=-Infinity;
    }
    let pickTimer=0;
    function keyboardPick(e:KeyboardEvent){
      if(!e.isTrusted||e.key!=='Enter'||e.isComposing||e.repeat||e.ctrlKey||e.altKey||e.metaKey||e.shiftKey||
         pickTimer||pending&&!trailing||e.composedPath().includes(host))return;
      const owner=e.target;
      if(!(owner instanceof HTMLInputElement)||owner!==document.activeElement)return;
      const id=owner.getAttribute('aria-activedescendant');
      if(!id||!/^[-a-z0-9_:]{1,100}$/i.test(id))return;
      const options=document.querySelectorAll('[id="'+id+'"]');
      const option=options[0];
      if(options.length!==1||!option.getClientRects().length||getComputedStyle(option).visibility!=='visible')return;
      const list=optionList(option);
      if(!list||owner.getAttribute('aria-controls')!==list.id)return;
      const nodes=controls(),label=targetLabel(list,nodes,'Pick');
      if(!label||playing&&(label!==expected||lookup().target!==list))return;
      const selected=option.getAttribute('aria-selected')==='true';
      // Wait for the site's key handler. Never read the editor or supply an option.
      pickTimer=window.setTimeout(()=>{
        pickTimer=0;
        if(owner.isConnected&&owner.getAttribute('aria-controls')===list.id&&
          (owner.getAttribute('aria-expanded')==='false'||!selected&&option.getAttribute('aria-selected')==='true'&&optionList(option)===list))
          capture(label);
      },0);
    }
    function menuKey(e:KeyboardEvent){
      keyboardPick(e);
      if(e.isTrusted&&e.key==='Tab')tabTime=performance.now();
      if(e.isTrusted&&!e.repeat&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.shiftKey&&
        (e.key===' '||e.key==='Enter')&&e.target instanceof HTMLInputElement&&wikiMenu(e.target))
        queueMenu(e.target,!e.target.checked);
    }
    const unbind=watchDisclosures(el=>semantic(el),()=>{if(playing)scan()});
    document.addEventListener('keydown',menuKey,true);
    window.addEventListener('focusin',focusSearch,true);
    window.addEventListener('pointerdown',popupDown,true);
    window.addEventListener('pointerdown',pointerSearch,true);
    window.addEventListener('focusout',blurField,true);
    window.addEventListener('input',fieldEvent,true);
    window.addEventListener('change',changed,true);
    window.addEventListener('click',handle,true);
    if(playing)window.addEventListener('resize',scan);
    return ()=>{
      unbind();
      deferReview.current=null;clearTimeout(pickTimer);
      window.removeEventListener('resize',scan);
      clearTimeout(pending);observer.disconnect();cancelAnimationFrame(frame);
      document.removeEventListener('keydown',menuKey,true);
      window.removeEventListener('focusin',focusSearch,true);
      window.removeEventListener('pointerdown',popupDown,true);
      window.removeEventListener('pointerdown',pointerSearch,true);
      window.removeEventListener('focusout',blurField,true);
      window.removeEventListener('input',fieldEvent,true);
      window.removeEventListener('change',changed,true);
      window.removeEventListener('click',handle,true);
    };
  },[mode,index,expected,approved,guide,draft,lang,revision,typing]);

  useEffect(()=>{
    const target=match.target;
    const el=target instanceof HTMLInputElement?(target.labels?.[0]??target):target;
    if(!ready || match.satisfied || !htmlTarget(el))return;
    const before=el.style.outline, offset=el.style.outlineOffset;
    el.style.outline='3px solid #7047eb'; el.style.outlineOffset='4px';
    el.scrollIntoView({block:'nearest'});
    return ()=>{el.style.outline=before; el.style.outlineOffset=offset;};
  },[match.target,ready,match.satisfied]);

  const hint=playing && !ready?recovery(lang,match.count,display(guide[index-1]??'')):'';
  const path=resume?.buttons ?? (creating?draft:guide);
  return <aside className={left?'left':''} aria-label="Stepora button guide">
    <header><strong>✦ Stepora AI</strong><button onClick={event=>{
      const panel=event.currentTarget.closest('aside')!;
      const dock=panel.dataset.dock;
      if(mode==='fields'&&panel.querySelector('progress'))panel.dataset.manual='true';
      delete panel.dataset.dock;
      panel.style.removeProperty('--available');
      const narrow=window.matchMedia('(max-width:720px)').matches;
      move(dock?(narrow?dock!=='top':dock!=='left'):!left);
    }}>Move</button>
    <button aria-label="Close Stepora" onClick={()=>{void session('close').catch(()=>{});close();}}>×</button></header>
    <small>{location.host}</small>
    {(playing || mode==='done' || resume?.mode==='play' || resume?.mode==='try') &&
      <ProgressMeter lang={resume?.lang??lang} total={path.length} count={mode==='done'?path.length:resume?.cursor??index}/>}
    <div aria-live="polite">
      {mode==='resume' && resume && <>
        <h2>{resume.mode==='try'?'Resume draft trial?':resume.mode==='review'?'Review your draft?':resume.mode==='record'?'Continue recording?':'Resume your guide?'}</h2>
        <p>{resume.mode==='review'?'Unsaved draft · '+resume.buttons.length+' steps.':resume.mode==='record'?resume.buttons.length+' recorded steps. Recording is paused.':
          'Next: '+display(resume.buttons[resume.cursor])+'. Check you are on the right page.'}</p>
        <button className="primary" onClick={()=>void load(resume)}>{resume.mode==='try'?'Resume trial':resume.mode==='review'?'Review draft':resume.mode==='record'?'Continue recording':'Resume guide'}</button>
        {resume.mode==='try' && <button onClick={()=>void load(resume,true)}>Back to draft</button>}
        <button onClick={()=>transition('idle')}>Discard progress</button>
      </>}
      {mode==='idle' && <><h2>{guide.length?'Your button guide':'Teach a workflow'}</h2>
        <p>Choose a path or record a new one. If the panel closes, reopen Stepora in this tab. Clicks still perform their usual actions.</p></>}
      {mode==='record' && <><h2>Recording · {draft.length}/20</h2>
        <p>{draft.length===20?'Limit reached. Review your steps.':'Click a control or focus a text field. Only search boxes support an optional typing step. No typed text is saved.'}</p>
        <button aria-pressed={typing} onClick={e=>{if(e.isTrusted)allowTyping(!typing)}}>{typing?'Stop search typing steps':'Allow search typing step'}</button></>}
      {mode==='review' && <><h2>Review steps</h2><p>Clicks are real. Start the trial, then return to the first page in this tab. Reopen Stepora if the panel closes.</p></>}
      {previewing && <small>Draft trial · stay in this tab</small>}
      {playing && <><h2>{ready?'Step '+(index+1)+' of '+guide.length:'Guide paused'}</h2>
        <p lang={ready?lang:'en'}>{ready?instruction:match.renamed && actual?
          'Is “'+actual+'” the new label for “'+display(expected)+'”?':
          match.count>1?'Multiple matches for “'+display(expected)+'”. Waiting for one visible '+(expected.startsWith('Link · ')?'link.':expected.startsWith('Preference · ')?'preference option.':/^(Open|Close) · /.test(expected)?'section.':'button.'):
          'Waiting for “'+display(expected)+'”. Return to the correct view.'}</p>
        {ready&&mayNavigate(actual)&&<small>Check the destination before opening. No destination URL was saved.</small>}
        {hint && <div className="help" lang={lang}>{hint}</div>}
        {actual && <small>{match.suggestion?'Offline suggestion · '+match.suggestion:match.renamed?'Related label · check the meaning':'Exact label · one match'}</small>}</>}
      {mode==='done' && <h2>Guide complete</h2>}
      {mode==='saving' && <p>Saving…</p>}
      {mode==='loading' && <p>Loading…</p>}
      {notice && <p role="status">{notice}</p>}
    </div>
    {mode==='edit' && <PathEditor steps={draft}
      apply={steps=>{
        if(generated)record(steps);else replaceDraft(steps);
        modeTo('review');tell('Draft updated. Save to keep this path.');
      }}
      cancel={()=>transition(editingCopy?'idle':'review')}/>}
    {mode==='fields' && <FormCoach exit={()=>{restoreFormFocus.current=true;modeTo('idle')}}/> }
    {mode==='plan' && <GoalBuilder items={items} controls={controls} cancel={()=>transition('idle')}
      choose={steps=>{record(steps);markGenerated(true);transition('review')}}/>}
    {mode==='idle' && items.length>1 && <label>Saved paths · {items.length}
      <select value={current.id} aria-label="Saved paths" onChange={e=>{select(e.target.value);tell('')}}>
        {items.map((p,i)=><option key={p.id} value={p.id}>{i+1}. {display(p.buttons.at(-1)!)} · {p.buttons.map(s=>display(s)).join(' → ')}</option>)}
      </select></label>}
    {mode!=='plan' && mode!=='edit' && mode!=='fields' && path.length>0 && <ol>{path.map((name,i)=><li key={i} aria-current={playing && i===index?'step':undefined}>{i+1}. {display(name)}</li>)}</ol>}
    {mode==='idle' && <>
      {guide.length>0 && <button className="primary" onClick={()=>transition('play')}>Start guide</button>}
      <button ref={node=>{
        if(node&&restoreFormFocus.current){
          restoreFormFocus.current=false;
          node.focus();
        }
      }} onClick={()=>transition('fields')}>Guide form fields</button>
      <button onClick={()=>transition('plan')}>Build from a goal</button>
      <button className={guide.length?'':'primary'} onClick={e=>{if(e.isTrusted)transition('record')}}>Record buttons</button>
      {guide.length>0 && <button onClick={()=>{
        setEditingCopy(true);record([...guide]);markGenerated(true);transition('edit');
      }}>Edit a copy</button>}
      {guide.length>0 && <button onClick={()=>{if(confirm('Delete only the selected guide?')) void persist(true);}}>Delete guide</button>}
    </>}
    {creating && <>
      {mode==='record'?<button className="primary" disabled={!draft.length} onClick={()=>deferReview.current?deferReview.current():transition('review')}>Review steps</button>:
        <button className="primary" disabled={!draft.length} onClick={()=>void persist()}>Save guide</button>}
      {mode==='review' && draft.length>0 &&
        <button onClick={()=>transition('try')}>Try draft</button>}
      {mode==='review' && <button disabled={!draft.length} onClick={()=>{setEditingCopy(false);transition('edit')}}>Edit steps</button>}
      {!generated && <button disabled={!draft.length} onClick={()=>replaceDraft(draft.slice(0,-1))}>Undo last</button>}
      {mode==='review' && !generated && <button onClick={()=>{replaceDraft(draft);modeTo('record')}}>Resume recording</button>}
      {mode==='record' && <button onClick={pause}>Pause recording</button>}
      <button onClick={()=>transition('idle')}>Discard</button>
    </>}
    {playing && <>
      {!ready && match.renamed && <button className="primary" onClick={()=>match.target && actual && identifyButton(match.target,expected)===actual && approve({node:match.target,label:actual})}>Confirm new label</button>}
      <div className="tools">
        {ready&&match.satisfied?<button className="primary" onClick={acceptExisting}>{lang==='hi'?'आगे बढ़ें':lang==='bn'?'এগিয়ে যান':'Continue'}</button>:ready?<button onClick={focusTarget}>Focus target</button>:
          <button onClick={()=>{tell('');rescan(n=>n+1)}}>Retry match</button>}
        {index>0 && <button title="Move the guide back one step without changing the page" onClick={rewind}>Previous step</button>}
      </div>
      <select aria-label="Instructions"  value={lang} onChange={e=>{const next=e.target.value as Language;setLang(next);saveCursor(index,next)}}>
        <option value="en">English</option><option value="hi">हिन्दी</option><option value="bn">বাংলা</option>
      </select>
      <Voice lang={lang} text={ready&&descriptor(actual)?display(actual):ready?instruction:hint}/>
      <button onClick={pause}>{previewing?'Pause trial':'Pause guide'}</button>
      {previewing?<button onClick={()=>transition('review')}>Back to draft</button>:
        <button onClick={()=>transition('idle')}>Stop</button>}
    </>}
    {mode==='done' && <button onClick={()=>transition('idle')}>Back to guide</button>}
  </aside>;
}

function mount(){
  const host=document.createElement('div');
  host.id='stepora-button-panel';
  const shadow=host.attachShadow({mode:'open'});
  const css=document.createElement('style');
  css.textContent=`
    :host{all:initial}
    aside{position:fixed;right:16px;bottom:18px;z-index:2147483647;background:white;color:#221d36;
      width:min(300px,80vw);border:1px solid #ded9ee;border-radius:20px;padding:20px;
      box-shadow:0 12px 42px #22133a26;max-height:77vh;overflow:auto;font:14px/1.5 system-ui}
    aside.left{left:16px;right:auto}
    @media(max-width:720px){
      aside{box-sizing:border-box;right:10px;bottom:8px;width:min(340px,calc(100vw - 20px));
        max-height:42vh;padding:14px;overscroll-behavior:contain}
      aside.left{top:8px;bottom:auto;left:10px}
      .tools{flex-wrap:wrap}
    }
    aside[data-dock="left"]{left:16px;right:auto;top:auto;bottom:18px}
    aside[data-dock="right"]{right:16px;left:auto;top:auto;bottom:18px}
    aside[data-dock="top"],aside[data-dock="bottom"]{
      box-sizing:border-box;width:min(342px,calc(100vw - 20px));left:auto;right:10px;
      max-height:min(77vh,var(--available));top:auto;bottom:8px}
    aside[data-dock="top"]{top:8px;bottom:auto}
    @media(max-width:720px){
      aside[data-dock="top"],aside[data-dock="bottom"]{max-height:min(42vh,var(--available))}
    }
    header,.tools{display:flex;align-items:center;gap:6px}
    strong{margin-right:auto;font-size:16px;color:#633ece}
    header button{width:auto;margin:0}
    small{display:block;margin-top:6px;color:#746996;overflow-wrap:anywhere}
    h2{font-size:21px;margin:14px 0 4px} p{margin:6px 0 12px;color:#57516e}
    button,select{width:100%;padding:10px;border-radius:10px;color:#473773;background:#f3f0ff;
      font:600 13px system-ui;border:0;cursor:pointer;margin-top:6px}
    .path-editor select{margin-bottom:6px}
    .path-editor [role=status]{margin-top:8px;color:#493687}
    .builder input{font:inherit;box-sizing:border-box;width:100%;padding:11px;border:1px solid #c5b8eb;border-radius:10px;background:white;color:#231e37}
    .examples{display:flex;gap:5px;flex-wrap:wrap;margin:3px 0 6px}
    .examples button{width:auto;padding:6px 9px;font-size:12px}
    .builder .help{margin-top:10px;overflow-wrap:anywhere}
    .builder .help small{margin:0 0 4px;color:#57457e}
    .builder .help button{background:white}
    button.primary,li[aria-current]{background:#6037cd;color:white}
    .help{background:#f2efff;color:#392676;padding:10px;border-radius:9px}
    :focus-visible{outline:3px solid #6538d0;outline-offset:2px}
    button:disabled{opacity:.5;cursor:default}
    ol{display:flex;list-style:none;flex-wrap:wrap;gap:5px;padding:0;max-height:130px;overflow:auto}
    li{border-radius:8px;background:#f1f0fa;padding:5px 8px;font-size:12px}
  `;
  shadow.append(css);
  document.body.append(host);
  const root=createRoot(shadow);
  function close(){root.unmount();host.remove();window.removeEventListener('pagehide',close);}
  window.addEventListener('pagehide',close);
  root.render(<SitePanel close={close} host={host}/>);
}

if((location.protocol==='https:' || site==='http://127.0.0.1:4173') &&
  !(site==='http://127.0.0.1:4173' && location.pathname==='/') &&
  !document.getElementById('stepora-button-panel')) mount();
