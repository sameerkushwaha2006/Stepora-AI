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
  'Language','Appearance','Accessibility','Filters','Search','सेटिंग्स','সেটিংস','मदद','সাহায্য','भाषा','ভাষা'] as const;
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
const approved=new Set<string>([...names,...navigation.values(),...sectionActions.values()]);
export type Label = typeof names[number]|LinkLabel|SectionLabel;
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
export const selector = 'details > summary,a[href],button,[role="button"],[role="tab"],[role="menuitem"]';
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
export function identifyButton(el: Element | null, desired?:Label): Label | undefined {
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
  if(el.localName==='summary'){
    const parent=el.parentElement;
    if(!(parent instanceof HTMLDetailsElement)||parent.querySelector(':scope > summary')!==el||
      el.hasAttribute('role')||el.querySelector('a,button,[role=button],[role=menuitem],[role=tab]'))return;
    const close=desired?desired.startsWith('Close · '):parent.open;
    return sectionActions.get((close?'Close':'Open')+' · '+available[0]);
  }
  return el instanceof HTMLAnchorElement?navigation.get(available[0]):lookup.get(available[0]);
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
  const satisfied=target?.localName==='summary'&&target.parentElement instanceof HTMLDetailsElement&&
    target.parentElement.open===name.startsWith('Open · ');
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
