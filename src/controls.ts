import {editor,unsafeRoute,descriptor,matchSemantic,extraSelector,type Descriptor} from './semantic';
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
const wikiMainPaths = {
  'Help':'Help:Contents','Contents':'Wikipedia:Contents','Main page':'Main_Page',
  'Current events':'Portal:Current_events','Random article':'Special:Random',
  'About Wikipedia':'Wikipedia:About','Contact us':'Wikipedia:Contact_us',
  'Learn to edit':'Help:Introduction','Community portal':'Wikipedia:Community_portal',
  'Recent changes':'Special:RecentChanges','Special pages':'Special:SpecialPages'
} as const;
const wikiToolNames=['Read','View source','View history','What links here','Related changes','Permanent link','Page information'] as const;
type WikiLinkLabel = `Link · ${keyof typeof wikiMainPaths|'Read'|'View source'|'View history'|`Main menu · ${keyof typeof wikiMainPaths}`}`|
  `Link · Tools · ${typeof wikiToolNames[number]}`;
const wikiLinks = [
  ...Object.keys(wikiMainPaths).map(name=>'Link · '+name),...Object.keys(wikiMainPaths).map(name=>'Link · Main menu · '+name),
  'Link · Read','Link · View source','Link · View history',
  ...wikiToolNames.map(name=>'Link · Tools · '+name)
] as WikiLinkLabel[];
type LinkLabel = `Link · ${typeof navigationNames[number]}`|WikiLinkLabel;
const navigation=new Map<string,LinkLabel>();
for(const name of navigationNames)navigation.set(name.toLowerCase(),`Link · ${name}`);
const sections=['Settings','Preferences','Details','Help','Help center','Filters','Advanced','General','Language','Appearance','Accessibility','सेटिंग्स','সেটিংস','मदद','সাহায্য','भाषा','ভাষা'] as const;
type SectionLabel=`${'Open'|'Close'} · ${typeof sections[number]|'Main menu'|'Tools'}`;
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

const wikiMenus={'vector-main-menu-dropdown-checkbox':'Main menu','vector-page-tools-dropdown-checkbox':'Tools'} as const;
type WikiMenuName=typeof wikiMenus[keyof typeof wikiMenus];
const wikiMenuLabels:SectionLabel[]=['Open · Main menu','Close · Main menu','Open · Tools','Close · Tools'];
// Recognize only the two reviewed Vector dropdowns; never generic form checkboxes.
export function wikiMenu(el:Element):{title:WikiMenuName,content:HTMLElement}|undefined{
  if(!preferenceOrigin()||!(el instanceof HTMLInputElement)||el.type!=='checkbox'||
    el.getRootNode()!==document||!Object.hasOwn(wikiMenus,el.id)||el.form||
    el.matches(':disabled,[form],[aria-disabled="true"]')||
    el.closest('form,[hidden],[inert],[aria-hidden="true"],[contenteditable]')||
    !el.getClientRects().length||getComputedStyle(el).visibility!=='visible')return;
  const title=wikiMenus[el.id as keyof typeof wikiMenus];
  const parent=el.parentElement, label=el.labels?.[0], rootId=el.id.slice(0,-'-checkbox'.length);
  if(!parent||parent.id!==rootId||el.getAttribute('role')!=='button'||
    el.getAttribute('aria-haspopup')!=='true'||el.getAttribute('aria-label')!==title||
    !el.classList.contains('vector-dropdown-checkbox')||
    document.querySelectorAll('#'+el.id).length!==1||document.querySelectorAll('#'+rootId).length!==1||
    el.labels?.length!==1||!label||label.parentElement!==parent||label.id!==rootId+'-label'||
    !label.classList.contains('vector-dropdown-label')||!label.getClientRects().length||
    getComputedStyle(label).visibility!=='visible'||label.textContent?.trim()!==title)return;
  const children=parent.querySelectorAll(':scope > .vector-dropdown-content');
  const content=children[0];
  if(children.length!==1||!(content instanceof HTMLElement)||content.closest('form,[contenteditable]'))return;
  return {title,content};
}
const approved=new Set<string>([...names,...navigation.values(),...sectionActions.values(),...switches.values(),...preferenceLabels,...wikiMenuLabels,...wikiLinks]);
export type Label = Descriptor|typeof names[number]|LinkLabel|SectionLabel|SwitchLabel|PreferenceLabel;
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
export const selector = extraSelector+',input[type=radio],input[type=checkbox],[role="switch"],details > summary,a[href],button,[role="button"],[role="tab"],[role="menuitem"]';
const excluded='form,[contenteditable],[inert],[hidden],[aria-hidden="true"],[aria-disabled="true"],[data-private],[data-sensitive],input,textarea,select';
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
// Narrow Wikipedia navigation policy: identify a reviewed portlet and verify
// the actual destination. Only transient URL comparisons; never save routes.
function wikiLink(el:HTMLAnchorElement, text:string, desired?:Label):Label|undefined{
  if(!preferenceOrigin())return;
  const url=new URL(el.href);
  const path=decodeURIComponentSafe(url.pathname);
  if(!path||url.hash)return;
  const main=el.closest('#vector-main-menu-dropdown,#vector-main-menu-pinned-container');
  const tools=el.closest('#vector-page-tools-dropdown,#vector-page-tools-pinned-container');
  const item=el.parentElement?.id??'';
  const wikiMain=Object.keys(wikiMainPaths).find(name=>name.toLowerCase()===text) as keyof typeof wikiMainPaths|undefined;
  if(main&&wikiMain&&!url.search&&path==='/wiki/'+wikiMainPaths[wikiMain]){
    // New recordings retain the portlet context. Old Help/Contents guides
    // may still match their legacy label, with the usual ambiguity pause.
    if((wikiMain==='Help'||wikiMain==='Contents')&&desired===`Link · ${wikiMain}`)return desired;
    return `Link · Main menu · ${wikiMain}`;
  }
  // Keep the already supported public page tabs and Help link.
  if(!url.search&&path.startsWith('/wiki/')){
    if(text==='help'&&path==='/wiki/Help:Contents')return 'Link · Help';
    if(text==='contents'&&path==='/wiki/Wikipedia:Contents')return 'Link · Contents';
    if(text==='main page'&&path==='/wiki/Main_Page')return 'Link · Main page';
    if(text==='talk'&&/^\/wiki\/(?:Talk:|[A-Za-z_]+_talk:)[^/]+/.test(path))return 'Link · Talk';
    if(text==='help page'&&path.startsWith('/wiki/Help:'))return 'Link · Help page';
  }
  const top=el.closest('#p-views');
  const title=url.searchParams.get('title');
  const keys=[...url.searchParams.keys()];
  const unique=new Set(keys).size===keys.length;
  const only=(...allowed:string[])=>unique&&keys.length===allowed.length&&keys.every(k=>allowed.includes(k));
  const queryTitle=!!title&&title.length<=512&&!/[\x00-\x1f]/.test(title)&&!/^Special:/i.test(title);
  const action=(name:string)=>path==='/w/index.php'&&queryTitle&&only('title','action')&&url.searchParams.get('action')===name;
  if((top||tools)&&text==='read'&&/^ca-view(?:-more)?$/.test(item)&&!url.search&&path.startsWith('/wiki/')&&!/^\/wiki\/Special:/i.test(path))return tools?'Link · Tools · Read':'Link · Read';
  if((top||tools)&&text==='view history'&&/^ca-history(?:-more)?$/.test(item)&&action('history'))return tools?'Link · Tools · View history':'Link · View history';
  // MediaWiki labels a protected page's source link action=edit. Do not accept
  // an ordinary Edit link, unprotected editor, or arbitrary action query.
  if((top||tools)&&text==='view source'&&/^ca-viewsource(?:-more)?$/.test(item)&&
    /^this page is protected\.\s+you can view its source(?:\s+\[[\w-]+\])?$/i.test(el.title)&&action('edit'))
    return tools?'Link · Tools · View source':'Link · View source';
  if(tools){
    if(text==='what links here'&&item==='t-whatlinkshere'&&!url.search&&path.startsWith('/wiki/Special:WhatLinksHere/'))return 'Link · Tools · What links here';
    if(text==='related changes'&&item==='t-recentchangeslinked'&&!url.search&&path.startsWith('/wiki/Special:RecentChangesLinked/'))return 'Link · Tools · Related changes';
    if(text==='page information'&&item==='t-info'&&action('info'))return 'Link · Tools · Page information';
    if(text==='permanent link'&&item==='t-permalink'&&path==='/w/index.php'&&queryTitle&&only('title','oldid')&&/^\d+$/.test(url.searchParams.get('oldid')??''))return 'Link · Tools · Permanent link';
  }
}
function decodeURIComponentSafe(path:string){try{return decodeURIComponent(path)}catch{return null}}
// Resolve the local state only. References and panel contents never enter a guide.
export function controlState(el:Element){
  if(el instanceof HTMLInputElement){
    if(preference(el))return {owner:el,on:el.checked};
    const menu=wikiMenu(el);
    if(!menu)return;
    const css=getComputedStyle(menu.content);
    const shown=!menu.content.hidden&&css.visibility==='visible'&&css.display!=='none'&&!!menu.content.getClientRects().length;
    const expanded=el.getAttribute('aria-expanded');
    if(shown!==el.checked||(expanded!==null&&expanded!==String(el.checked)))return;
    return {owner:menu.content,on:shown};
  }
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
  if(descriptor(desired))return el?matchSemantic(desired,[el]).label:undefined;
  if(el&&editor(el))return;
  if(el instanceof HTMLInputElement){
    const menu=wikiMenu(el);
    if(menu){
      if(!controlState(el))return;
      return `${desired?.startsWith('Close · ')||(!desired&&!el.checked)?'Close':'Open'} · ${menu.title}`;
    }
    return preference(el);
  }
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
    if(preferenceOrigin()){
      const wiki=wikiLink(el,available[0],desired);
      if(wiki)return wiki;
      // On Wikipedia, do not fall through from a rejected reviewed label.
      if(location.origin==='https://en.wikipedia.org'&&wikiLinks.some(label=>label.split(' · ').at(-1)?.toLowerCase()===available[0]))return;
      if(location.origin==='https://en.wikipedia.org'&&['Link · Talk','Link · Help page'].includes(name??''))return;
    }
    if(name&&['Link · Talk','Link · Help page','Link · Contents','Link · Main page'].includes(name)&&!preferenceOrigin())return;
    if(unsafeRoute(el))return;
    return name;
  }
  return lookup.get(available[0]);
}
export function resolveControl(name:Label, nodes:Element[]) {
  if(descriptor(name))return matchSemantic(name,nodes);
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
    !obj.buttons.every(v=>approved.has(v)||descriptor(v))) return [];
  return [...obj.buttons];
}
