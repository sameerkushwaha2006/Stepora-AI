import {toolbarGoal} from './search';
// A closed vocabulary prevents storing arbitrary page text, user names or form values.
const names = [
  'Accessibility settings','Ease of access','सुगम्यता','অ্যাক্সেসিবিলিটি',
  'Language settings','Choose language','भाषा','ভাষা','Help centre','Support center',
  'Search filters','Filter options','फ़िल्टर','ফিল্টার',
  'Night mode','Night theme','Day mode','Light theme','Tile view','List view','Show rows',
  'डार्क मोड','लाइट मोड','কালো থিম','সাদা থিম','ग्रिड व्यू','গ্রিড ভিউ',
  'मदद','সাহায্য','अगला','পরবর্তী',
  'Menu','Settings','Preferences','Options','सेटिंग्स','সেটিংস','More','Home','Help','Help center',
  'Appearance','Theme','Display','थीम','থিম','Light','Dark','System','Language','English','Hindi','Bengali',
  'Filters','Filter','Sort','Sort by','List','Grid','Details','Show details','Hide details',
  'Expand','Collapse','Next','Back','Previous','पीछे','পিছনে','Preview','Review','Review application',
  'Overview','Profile','Notifications','Accessibility','Account','Library','Search','Close',
  'Show more','Show less','View details','All','General','Advanced','Show filters'
] as const;
const navigationNames=['Settings','Preferences','Help','Help center','Home','Library','Overview',
  'Language','Appearance','Accessibility','Filters','Search','Talk','Help page','Contents','Main page','सेटिंग्स','সেটিংস','मदद','সাহায্য','भाषा','ভাষা'] as const;
type LinkLabel = `Link · ${typeof navigationNames[number]}`;
const navigation=new Map<string,LinkLabel>();
for(const name of navigationNames)navigation.set(name.toLowerCase(),`Link · ${name}`);
const sections=['Settings','Preferences','Details','Help','Help center','Filters','Advanced','General','Language','Appearance','Accessibility','सेटिंग्स','সেটিংস','मदद','সাহায্য','भाषा','ভাষা'] as const;
type SectionLabel=`${'Open'|'Close'} · ${typeof sections[number]}`;
const sectionActions=new Map<string,SectionLabel>();
for(const title of sections){
  for(const verb of ['Open','Close'] as const){
    sectionActions.set(verb+' · '+title.toLowerCase(),`${verb} · ${title}`);
  }
}
const switchNames=['Night mode','Dark','Light','डार्क मोड','কালো থিম','High contrast','Reduced motion'] as const;
type SwitchLabel=`${'Enable'|'Disable'} · ${typeof switchNames[number]}`;
const switches=new Map<string,SwitchLabel>();
for(const title of switchNames){
  for(const verb of ['Enable','Disable'] as const){
    switches.set(verb+' · '+title.toLowerCase(),`${verb} · ${title}`);
  }
}
// Only reviewed, non-submitting appearance preferences on Wikipedia and its local test fixture.
const preferences = {
  'skin-client-pref-vector-feature-custom-font-size-group': ['Text','Small','Standard','Large'],
  'skin-client-pref-vector-feature-limited-width-group': ['Width','Standard','Wide'],
  'skin-client-pref-skin-theme-group': ['Color','Automatic','Light','Dark'],
} as const;
type PreferenceLabel = `Preference · ${'Text'|'Width'|'Color'} · ${'Small'|'Standard'|'Large'|'Wide'|'Automatic'|'Light'|'Dark'}`;
const preferenceLabels=Object.values(preferences).flatMap(([group,...options])=>options.map(option=>`Preference · ${group} · ${option}` as PreferenceLabel));
function preferenceOrigin(){return location.origin==='https://en.wikipedia.org'||location.origin==='http://127.0.0.1:4173';}
function preference(el:Element):PreferenceLabel|undefined{
  if(!preferenceOrigin()||!(el instanceof HTMLInputElement)||el.type!=='radio'||el.getRootNode()!==document||
    el.matches(':disabled,[form],[aria-disabled="true"]')||el.closest('[hidden],[inert],[aria-hidden="true"],[contenteditable]')||
    !el.getClientRects().length||getComputedStyle(el).visibility!=='visible')return;
  const group=Object.hasOwn(preferences,el.name)?preferences[el.name as keyof typeof preferences]:undefined;
  if(!group)return;
  const form=el.form;
  if(form&&(form.getAttribute('action')||form.getAttribute('target')||[...form.elements].some(control=>
    !(control instanceof HTMLInputElement)||control.type!=='radio'||control.name!==el.name)))return;
  const labels=el.labels;
  if(!labels||labels.length!==1)return;
  const label=labels[0];
  if(label.closest('[hidden],[inert],[aria-hidden="true"],[contenteditable]')||
    !label.getClientRects().length||getComputedStyle(label).visibility!=='visible'||
    label.querySelector('a,button,input:not([type=radio]),select,textarea,[contenteditable]'))return;
  const title=label.textContent?.trim().replace(/\s+/g,' ');
  return preferenceLabels.find(option=>option===`Preference · ${group[0]} · ${title}`);
}
const approved=new Set<string>([...names,...navigation.values(),...sectionActions.values(),...switches.values(),...preferenceLabels]);
export type Label = typeof names[number]|LinkLabel|SectionLabel|SwitchLabel|PreferenceLabel;
const lookup = new Map(names.map(n=>[n.toLowerCase(), n]));
const groups: Label[][] = [
  ['Link · Settings','Link · Preferences','Link · सेटिंग्स','Link · সেটিংস'],
  ['Link · Help','Link · Help center','Link · मदद','Link · সাহায্য'],
  ['Link · Language','Link · भाषा','Link · ভাষা'],
  ['Settings','Preferences','Options','सेटिंग्स','সেটিংস'], ['Appearance','Theme','Display','थीम','থিম'],
  ['Filters','Filter','Show filters'], ['Details','Show details','View details'],
  ['Next','अगला','পরবর্তী'], ['Back','Previous','पीछे','পিছনে'], ['Review','Preview','Review application'], ['Help','Help center','मदद','সাহায্য']
];
// Only classify reviewed labels, never raw page text. Do this once per bundle.
const intents=new Map<string,string>();
for(const name of names){
  const target=toolbarGoal(name);
  if(target)intents.set(name,target);
}
export const selector = 'input[type=radio],[role="switch"],details > summary,a[href],button,[role="button"],[role="tab"],[role="menuitem"]';
const excluded='form,[contenteditable],[inert],[hidden],[aria-hidden="true"],[aria-disabled="true"],input,textarea,select';
function blocked(el: Element, allowAnchor=false) {
  // closest() alone stops at a shadow boundary. Check each surrounding host too.
  let node: Element | null=el;
  while(node){
    if(node.matches(excluded) || (node.matches('a')&&!(node===el&&allowAnchor)) || node.assignedSlot)return true;
    const parent: Node | null=node.parentNode;
    node=parent instanceof ShadowRoot ? parent.host : node.parentElement;
  }
  return false;
}
function eligibleLink(el:HTMLAnchorElement){
  const href=el.getAttribute('href')?.trim();
  if(!href||href==='#'||el.matches('[download],[ping],[attributionsrc],[role]:not([role=link])')||
    el.querySelector('button,a,[role=button],[role=tab],[role=menuitem]'))return false;
  const target=el.getAttribute('target')??document.querySelector('base[target]')?.getAttribute('target')??'_self';
  if(target.toLowerCase()!=='_self')return false;
  try{
    const url=new URL(href,el.baseURI);
    return url.origin===location.origin&&['https:','http:'].includes(url.protocol)&&!url.username&&!url.password;
  }catch{return false}
}
// Resolve the local state only. References and panel contents never enter a guide.
export function controlState(el:Element){
  if(el instanceof HTMLInputElement && preference(el))return {owner:el,on:el.checked};
  if(el.localName==='summary' && el.parentElement instanceof HTMLDetailsElement){
    return {owner:el.parentElement,on:el.parentElement.open};
  }
  if(el.matches('[aria-haspopup]:not([aria-haspopup="false"]),[aria-pressed]') ||
    el.querySelector('button,a,[role=button],[role=menuitem],[role=tab],[role=switch]'))return;
  if(el.matches('[role=switch]')){
    if(el.hasAttribute('aria-expanded'))return;
    const flag=el.getAttribute('aria-checked');
    if(flag==='true'||flag==='false')return {owner:el,on:flag==='true'};
    return;
  }
  if(!el.matches('button:not([role]),[role=button]'))return;
  const flag=el.getAttribute('aria-expanded');
  const id=el.getAttribute('aria-controls')?.trim();
  const root=el.getRootNode();
  if((flag!=='true'&&flag!=='false')||!id||!/^[a-zA-Z0-9_:.~-]{1,128}$/.test(id)||
    !(root instanceof Document||root instanceof ShadowRoot))return;
  const panels=root.querySelectorAll('[id="'+id+'"]');
  const panel=panels[0];
  if(panels.length!==1||!(panel instanceof HTMLElement)||panel.contains(el)||el.contains(panel)||
    !panel.matches('div,section,article,aside,ul,ol,p')||
    panel.matches('[role]:not([role=region]):not([role=group])')||
    panel.closest('form,[contenteditable]'))return;
  const style=getComputedStyle(panel);
  const shown=!panel.hidden && style.display!=='none' && style.visibility==='visible' && !!panel.getClientRects().length;
  if(shown!==(flag==='true') || (shown && blocked(panel)))return;
  return {owner:panel,on:shown};
}
export function stateStep(label:Label){
  return /^(Open|Close|Enable|Disable|Preference) · /.test(label);
}
export function identifyButton(el: Element | null, desired?:Label): Label | undefined {
  if(el instanceof HTMLInputElement)return preference(el);
  if (!(el instanceof HTMLElement) || !el.matches(selector) ||
    (el instanceof HTMLAnchorElement?(!eligibleLink(el)||blocked(el,true)):blocked(el)) ||
    el.matches(':disabled,[type="submit"],[type="reset"],[form]') ||
    el.querySelector('input,textarea,select,[contenteditable]') ||
    !el.getClientRects().length || getComputedStyle(el).visibility !== 'visible') return;
  // Resolve one explicit text label only. Refuse ambiguous IDs and editable sources.
  let referenced:string|undefined;
  if(el.hasAttribute('aria-labelledby')){
    const id=el.getAttribute('aria-labelledby')!.trim();
    if(!id || /\s/.test(id) || id.length>128)return;
    const root=el.getRootNode();
    if(!(root instanceof Document || root instanceof ShadowRoot))return;
    const refs=root.querySelectorAll('#'+CSS.escape(id));
    const ref=refs[0];
    if(refs.length!==1 || !(ref instanceof HTMLElement) ||
      !ref.matches('span,div,p,label,strong,small,b') || ref.childElementCount ||
      blocked(ref) || !ref.textContent?.trim())return;
    referenced=ref.textContent;
  }
  const available = [referenced, el.getAttribute('aria-label'), el.innerText ?? el.textContent]
    .map(t=>t?.trim().replace(/\s+/g,' ').toLowerCase()).filter((t):t is string=>!!t);
  if (new Set(available).size!==1) return;
  if(el.matches('[role=switch]')){
    const state=controlState(el);
    if(!state)return;
    const disable=desired?desired.startsWith('Disable · '):state.on;
    return switches.get((disable?'Disable':'Enable')+' · '+available[0]);
  }
  if(el.localName==='summary'){
    const parent=el.parentElement;
    if(!(parent instanceof HTMLDetailsElement)||parent.querySelector(':scope > summary')!==el||
      el.hasAttribute('role')||el.querySelector('a,button,[role=button],[role=menuitem],[role=tab]'))return;
  }
  if(el.localName==='summary'||(el.hasAttribute('aria-expanded')&&sectionActions.has('Open · '+available[0]))){
    const state=controlState(el);
    if(!state)return;
    const close=desired?desired.startsWith('Close · '):state.on;
    return sectionActions.get((close?'Close':'Open')+' · '+available[0]);
  }
  if(el instanceof HTMLAnchorElement){
    const name=navigation.get(available[0]);
    if(name&&['Link · Talk','Link · Help page','Link · Contents','Link · Main page'].includes(name)){
      if(!preferenceOrigin())return;
      const url=new URL(el.href);
      if(location.origin==='https://en.wikipedia.org'&&(!url.pathname.startsWith('/wiki/')||url.search))return;
    }
    return name;
  }
  return lookup.get(available[0]);
}
export function resolveControl(name:Label, nodes:Element[]) {
  const similar = groups.find(g=>g.includes(name)) ?? [];
  const exact:Element[]=[], related:Element[]=[];
  const intent=intents.get(name);
  for(const node of nodes){
    const label=identifyButton(node,name);
    if(label===name) exact.push(node);
    else if(label && (similar.includes(label) || (intent && intents.get(label)===intent))) related.push(node);
  }
  const pool=exact.length ? exact : related;
  const target=pool.length===1?pool[0]:null;
  const satisfied=!!target && stateStep(name) &&
    controlState(target)?.on===/^(Open|Enable|Preference) · /.test(name);
  return {satisfied,suggestion:!exact.length && pool.length===1 ? intent : undefined,label:identifyButton(target,name),count:pool.length,target, renamed:!exact.length && pool.length===1};
}
export function unpack(data: unknown, origin:string):Label[] {
  if (!data || typeof data!=='object') return [];
  const obj=data as Record<string,unknown>;
  if(obj.origin!==origin || obj.version!==1 || Object.keys(obj).length!==3 ||
    !Array.isArray(obj.buttons) || !obj.buttons.length || obj.buttons.length>20 ||
    !obj.buttons.every(v=>approved.has(v))) return [];
  return [...obj.buttons];
}
