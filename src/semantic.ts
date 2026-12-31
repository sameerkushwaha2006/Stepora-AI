// Additional user-performed actions. Descriptors never contain selectors, values,
// text, URLs or executable instructions. A fingerprint is for matching, not secrecy.
const verbs = ['Activate','Launch','Pick','Card','Press','Open','Close','Check','Uncheck','Choose','Select','Focus','Field','Type','Follow','Language'] as const;
type Verb=typeof verbs[number];
export type Descriptor = `~${Verb}:${string}` | `Link · ~Follow:${string}`;
export function descriptor(value:unknown): value is Descriptor {
  return typeof value==='string' && /^(?:Link · ~Follow|~(?:Activate|Launch|Pick|Card|Press|Open|Close|Check|Uncheck|Choose|Select|Focus|Field|Type|Language)):[0-9a-f]{16}(?::[0-9a-f]{16})?$/.test(value);
}
export function verb(value:string){return value.slice(value.indexOf('~')+1).split(':')[0] as Verb}
const captions:Record<Verb,string>={Activate:'Activate control',Launch:'Press menu button',Pick:'Choose your own option',Card:'Choose card',Press:'Press button',Open:'Open menu',Close:'Close menu',Check:'Check option',Uncheck:'Uncheck option',Choose:'Choose option',Select:'Change selection',Focus:'Focus search',Field:'Focus text field',Type:'Type your own search',Follow:'Follow link',Language:'Language link · site change'};
export function display(value:string, target?:Element|null){
  if(!descriptor(value))return value;
  if(['Pick','Field','Focus','Type','Select'].includes(verb(value)))return captions[verb(value)];
  const text=target&&nameOf(target);
  return captions[verb(value)]+(text?' · '+text:'');
}
function fingerprint(s:string){
  let a=2166136261,b=5381;
  for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,16777619);b=Math.imul(b,33)^c}
  return [a,b].map(n=>(n>>>0).toString(16).padStart(8,'0')).join('');
}
const norm=(s:string|null|undefined)=>s?.normalize('NFKC').replace(/\s+/g,' ').trim()||'';
const sensitive=/(?:password|passcode|pin code|credential|secret|one.time|otp|token|private|credit.card|billing|payment|bank|recovery.code|security.code|address|phone|e.?mail|passport|ssn|cvv|autofill|api.key|two.factor)/i;
const risk=/\b(?:leave page|discard changes|consent|agree|terms|remember me|trust|share|subscribe|authorise|checkout|purchase|unsubscribe|trash|reject|deny|withdraw|close account|wipe|terminate|delete|remove|erase|destroy|transfer|send|publish|post|submit|upload|download|install|unsubscribe|subscribe|buy|cart|checkout|order|pay|purchase|donate|confirm|approve|authorize|consent|accept|grant|revoke|sign[ -]?(?:in|out|up)|log[ -]?(?:in|out)|register|authentication|oauth|edit|save|commit|merge|deploy|execute|dispatch|run|rerun|cancel|reset|disable|enable|invite|block|report|archive|billing|credentials?|passwords?|tokens?|account|settings\/security|sessions?|logout|disconnect|connect|start workflow|create|fork|star|follow|unfollow|subscribe|disable|credentials)\b|हटाएँ|मिटाएँ|भुगतान|पुष्टि|लॉग इन|মুছুন|পেমেন্ট/i;
function risky(s:string){return risk.test(s.replace(/([a-z])([A-Z])/g,'$1 $2').replace(/[_-]/g,' '))||sensitive.test(s)}
const restricted='[aria-autocomplete] [role=option],[data-action*=delete i],[data-action*=submit i],[inert],[hidden],[aria-hidden=true],[aria-disabled=true],:disabled,[role=application] [data-private],[data-sensitive],[data-private]';
const blocked=restricted+',textarea,[contenteditable],[role=textbox]';
function excluded(el:Element,editor=false){
  for(let n:Element|null=el;n;){
    if((n!==el&&n.matches('form,[role=form]')&&!el.closest('form,[role=form]'))||n.matches(editor&&n===el?restricted:blocked)||(n.assignedSlot&&n.assignedSlot.closest(blocked+',form,[role=form]'))||n.id==='stepora-button-panel')return true;
    const root:Node|null=n.parentNode;
    n=root instanceof ShadowRoot?root.host:n.parentElement;
  }
  return false;
}
function labelled(el:Element){
  const ids=el.getAttribute('aria-labelledby')?.trim().split(/\s+/);
  if(!ids)return '';
  const root=el.getRootNode();
  if(!(root instanceof ShadowRoot||root instanceof Document)||ids.length>3)return null;
  const labels=[];
  for(const id of ids){
    if(!/^[\w:.-]{1,100}$/.test(id))return null;
    const refs=root.querySelectorAll('[id="'+id+'"]');
    if(refs.length!==1||refs[0].matches('input,textarea,select')||refs[0].closest('[contenteditable],[data-private],[data-sensitive]')||refs[0].querySelector('input,textarea,select,[contenteditable],[data-private],[data-sensitive]'))return null;
    labels.push(norm(refs[0].textContent));
  }
  return labels.join(' ');
}
// An icon-only trigger can have no button role. Only accept a small,
// visible navigation control with a single recognizable glyph. Never
// interpret a script URL or classify a real destination as a button.
export function iconCommand(el:Element){
  if(!(el instanceof HTMLElement)||!el.matches('div,span,a,i')||
     el.matches('[role]:not([role=button])')||el.closest('form,[role=form],label,[contenteditable]')||
     el.parentElement?.closest('a,button,[role=button]'))return;
  if(el instanceof HTMLAnchorElement&&(!/^(?:#|javascript:void\(0\);?)$/i.test(el.getAttribute('href')?.trim()??'')||
    el.matches('[target],[download],[ping],[attributionsrc]')))return;
  if(el.childElementCount>1||el.querySelector('a,button,input,select,textarea,[contenteditable]'))return;
  const glyph=el.firstElementChild??el;
  if(!glyph.matches('i,span,svg')||!/^([\s\uE000-\uF8FF×✕☰⋮…]|[xX])*$/.test(el.textContent??''))return;
  const tokens=[el.id,el.className,el.title,el.getAttribute('aria-label'),glyph.getAttribute('class')].join(' ');
  const dismiss=el instanceof HTMLAnchorElement&&el.matches('[class*="close" i]')&&glyph.matches('[class*="close" i],[class*="cancel" i]');
  if(!dismiss&&!el.closest('nav,header,[role=navigation],[role=dialog],[role=menu]'))return;
  if(risky(dismiss?tokens.replace(/icon-cancel/ig,''):tokens))return;
  if(getComputedStyle(el).cursor!=='pointer'&&getComputedStyle(glyph).cursor!=='pointer'&&
    !(/search/i.test(el.className)&&glyph.matches('[class*="search" i]')))return;
  const rect=el.getBoundingClientRect();
  if(rect.width>112||rect.height>112||!rect.width||!rect.height)return;
  const cls=glyph.getAttribute('class')??'';
  if(dismiss||/(?:^|[ _-])(?:times|xmark|close|dismiss)(?:$|[ _-])/i.test(cls)||/[×✕]/.test(el.textContent??''))return 'Close panel';
  if(/(?:^|[ _-])(?:menu|hamburger|bars|ellipsis)(?:$|[ _-])/i.test(cls))return 'Menu';
  if(/(?:^|[ _-])(?:search|magnify|magnifying-glass)(?:$|[ _-])/i.test(cls))return 'Search';
}
// Some public navigation widgets are non-semantic div/span/list elements.
// Use the same narrow inference at capture and matching time. Never infer
// arbitrary clickable page content, read event handlers, or persist selectors.
const nativeControl='a,button,input,textarea,select,summary,[contenteditable],[role=button],[role=link],[role=tab],[role=menuitem],[role=checkbox],[role=radio],[role=switch],[role=option],[role=combobox]';
const words=(s:string)=>s.replace(/([a-z0-9])([A-Z])/g,'$1 $2').replace(/[^a-z0-9]+/gi,' ').toLowerCase();
function classWords(el:Element){return words(el.getAttribute('class')||'')}
function navContext(el:Element){
  for(let n:Element|null=el;n;n=parentAcrossRoots(n)){
    if(n.matches('header,nav,aside,[role=navigation],[role=menu],[role=menubar],[role=tablist]'))return n.localName;
    const cls=classWords(n);
    if(/\b(?:sidebar|leftbar|rightbar|side bar|left bar|right bar)\b/.test(cls))return 'sidebar';
    if(/\b(?:header|topbar|top bar|navbar|nav bar|navigation)\b/.test(cls))return 'navigation';
  }
  return '';
}
function inferCaption(el:HTMLElement){
  // Decorative glyphs and floating badges are not the control's name.
  const parts:string[]=[];
  function read(n:Node){
    if(n.nodeType===Node.TEXT_NODE){parts.push(n.textContent||'');return}
    if(!(n instanceof Element)||n!==el&&(n.matches('svg,i,img,script,style,[aria-hidden=true],[hidden]')||
       /\b(?:badge|counter)\b/.test(classWords(n))||getComputedStyle(n).position==='absolute'))return;
    for(const c of n.childNodes)read(c);
  }
  read(el);
  return norm(parts.join(' '));
}
function inferredName(el:Element):string|undefined{
  if(!(el instanceof HTMLElement)||!el.matches('div,span,li,section')||
     el.matches(nativeControl+', [role]:not([role=link]),[data-href],[data-url],[data-link],[formaction],[data-method],[data-turbo-method]')||
     el.closest(nativeControl+',form,[role=form],[data-private],[data-sensitive]')||
     excluded(el))return;
  const context=navContext(el),cls=classWords(el);
  const explicit=el.matches('[aria-haspopup]:not([aria-haspopup=false]),[aria-expanded=true],[aria-expanded=false]')||
    el.matches('[role=link][tabindex]');
  if(!explicit&&!context)return;
  const pointer=getComputedStyle(el).cursor==='pointer'||[...el.children].some(g=>g.matches('svg,i,img')&&getComputedStyle(g).cursor==='pointer');
  // Keyboard/mouse frameworks sometimes omit pointer styling on the
  // text wrapper while naming a compact disclosure affordance in markup.
  // Require a compound control cue, not merely a generic container name.
  const controlShape=/\b(?:dropdown|drop down|accordion|disclosure)\b.*\b(?:heading|header|trigger|toggle|button)\b|\b(?:menu|tab)\b.*\b(?:trigger|toggle|button)\b/.test(cls);
  if(!explicit&&!pointer&&!controlShape)return;
  const rect=el.getBoundingClientRect();
  // Disclosure rows may span the viewport in responsive layouts. Keep
  // the compact height, structural evidence and descendant safety checks;
  // use a viewport-relative bound only for that specific control shape.
  const widthLimit=controlShape?Math.max(720,window.innerWidth):720;
  if(rect.width>widthLimit||rect.height>120||rect.width<=0||rect.height<=0||
     !el.getClientRects().length||getComputedStyle(el).visibility!=='visible'||
     el.querySelector(nativeControl+',form,[data-private],[data-sensitive]'))return;
  const glyphs=[...el.querySelectorAll('svg,i,img')];
  const glyphWords=words(glyphs.map(g=>[g.getAttribute('class'),g.getAttribute('aria-label'),g.getAttribute('alt'),g.querySelector('title')?.textContent].join(' ')).join(' '));
  const meta=cls+' '+glyphWords+' '+words(el.id+' '+el.getAttribute('aria-label')+' '+el.title);
  const trigger=/\b(?:dropdown|drop down|menu|tab|accordion|disclosure|toggle|filter|search|notification|notifications|bell)\b/.test(cls);
  if(!explicit&&(!trigger&&!/\b(?:search|notification|notifications|bell|menu|hamburger|magnify|caret|chevron|carrot|arrow)\b/.test(glyphWords)))return;
  // Inspect only compact controls, not navigation containers or content lists.
  if(glyphs.length>3||
     risky(meta)||risky(el.getAttribute('onclick')||'')||el.matches('[data-action]'))return;
  const ref=labelled(el);if(ref===null)return;
  const caption=inferCaption(el);
  const named=ref||norm(el.getAttribute('aria-label'))||norm(el.title);
  if(ref&&el.hasAttribute('aria-label')&&ref.toLowerCase()!==norm(el.getAttribute('aria-label')).toLowerCase())return;
  let name=named||caption;
  // A notification count is volatile and may be personal. Never use it
  // as identity or label; recognize the generic bell/search affordance.
  if(!named&&(!caption||/^\d{1,4}\+?$/.test(caption))){
    if(/\b(?:notification|notifications|bell)\b/.test(meta))name='Notifications';
    else if(/\b(?:search|magnify)\b/.test(meta))name='Search';
    else if(/\b(?:menu|hamburger)\b/.test(meta))name='Menu';
  }
  if(!name||name.length>64||/@|https?:|\d{5}|[\u202a-\u202e\u2066-\u2069]/i.test(name)||risky(name)||risky(caption))return;
  // Notification and message lists can contain private text. Only their
  // compact, generic launcher is eligible, never content-item captions.
  for(let n:Element|null=el;n;n=parentAcrossRoots(n)){
    if(/\b(?:notification|notifications|messages|inbox)\b/.test(classWords(n))&&
       !/^(?:notifications?|menu|search)$/i.test(name))return;
  }
  return name;
}
export function inferredControl(el:Element):string|undefined{
  const name=inferredName(el);
  if(!name)return;
  // A nested decoration and its enclosing clickable area can both expose
  // the same affordance. Canonicalize to the enclosing compact control.
  for(let n=el.parentElement,depth=0;n&&depth<4;n=n.parentElement,depth++){
    const parent=inferredName(n);
    if(parent?.toLowerCase()===name.toLowerCase())return;
    if(n.matches(nativeControl))break;
  }
  return name;
}
// Filter pills often expose the applied state as aria-pressed. Opening the
// popup need not change that state. Never infer this from pressed alone.
function popupButton(el:Element){
  if(!el.matches('button,[role=button]')||el.closest('a'))return false;
  return el.matches('[aria-haspopup=true],[aria-haspopup=menu],[aria-haspopup=listbox],[aria-haspopup=dialog],[aria-expanded=true],[aria-expanded=false]')||
    (el.hasAttribute('aria-pressed')&&/\bfilters?\b/i.test(el.getAttribute('aria-label')||'')&&
      !!el.querySelector('svg,[aria-hidden=true]'));
}
// A navigation picker may call its icon-only dismissal “Cancel”. Never
// extend that exception to ordinary cancel buttons or confirmation dialogs.
function pickerDismiss(el:Element){
  if(!(el instanceof HTMLButtonElement)||el.form||el.closest('form,[role=form]')||
     !/^cancel$/i.test(norm(labelled(el)||el.getAttribute('aria-label')))||norm(el.textContent)||
     risky(el.getAttribute('aria-label')?.replace(/^cancel$/i,'')||'')||
     !el.querySelector('svg')||el.matches('[onclick],[data-action],[formaction],[popovertarget]'))return false;
  const dialog=el.closest('dialog,[role=dialog]');
  if(!dialog||dialog.querySelector('form,[role=form],textarea,[contenteditable],input:not([type=search],[type=text]),[role=alertdialog]'))return false;
  const fields=dialog.querySelectorAll('input');
  return fields.length===1&&isSearch(fields[0])&&!risky(el.id+' '+el.title);
}
export function nameOf(el:Element){
  if(pickerDismiss(el))return 'Close picker';
  const tile=tileTitle(el);if(tile)return tile;
  const icon=iconCommand(el);if(icon)return icon;
  const inferred=inferredControl(el);if(inferred)return inferred;
  const ref=labelled(el);
  if(ref===null)return '';
  const aria=norm(el.getAttribute('aria-label'));
  const field=el instanceof HTMLInputElement||el instanceof HTMLSelectElement;
  const label=field&&el.labels?.length===1?el.labels[0]:null;
  const own=field?(label?norm([...label.childNodes].filter(n=>!(n instanceof Element&&n.matches('select,input,textarea'))).map(n=>n.textContent).join(' ')):''):norm((el as HTMLElement).innerText??el.textContent);
  // A short caption plus verbose accessible instructions can exceed the
  // name limit. Keep checking the entire instruction before using the caption.
  if(aria.length>88&&aria.length<=256&&own&&own.length<=60&&popupButton(el)&&
     (!ref||ref===own)&&aria.toLowerCase().startsWith(own.toLowerCase())&&
     /^[\s.,:;-]/.test(aria.slice(own.length))&&!risky(aria)&&!risky(own)&&
     !/@|https?:|\d{5}|[\u202a-\u202e\u2066-\u2069]/i.test(aria+own))return own;
  if(ref&&[own,aria].some(s=>s&&s.toLowerCase()!==ref.toLowerCase()))return '';
  const iconLabel=el.querySelectorAll('svg[aria-label]:not([aria-hidden=true])');
  const result=ref||aria||own||norm(el.getAttribute('title'))||norm(el.querySelector('svg title')?.textContent)||norm(el.querySelector('img[alt]')?.getAttribute('alt'))||
    (iconLabel.length===1?norm(iconLabel[0].getAttribute('aria-label')):'');
  if(!result||result.length>88||/@|https?:|\d{5}|[\u202a-\u202e\u2066-\u2069]/i.test(result)||risky(result)||risky(own))return '';
  if(/^(?:\d{1,4}\+?\s+notifications?|notifications?\s*\(?\d{1,4}\+?\)?)$/i.test(result))return 'Notifications';
  return result;
}
// Allow unambiguous GET query fields, including text comboboxes, without
// inferring the purpose of an ordinary text field from its placeholder.
function searchField(input:HTMLInputElement){
  if(input.type==='search')return true;
  if(input.type!=='text')return false;
  if(input.matches('[role=searchbox]')||input.closest('search,[role=search]'))return true;
  const form=input.form;
  if(!form||form.method.toLowerCase()!=='get'||!input.matches('[name=q i],[name=query i],[name=search i]'))return false;
  try{
    const url=new URL(form.action,document.baseURI);
    return delegatedSearch(input,form)||url.origin===location.origin&&(
      input.matches('[role=combobox][aria-autocomplete]')||
      /(?:^|\/)(?:search|results)(?:\.(?:html?|php|aspx?))?(?:\/|$)/i.test(url.pathname));
  }catch{return false}
}
// Some public sites delegate a simple GET search to a separate provider.
// This is a field-only marker. No submit button or destination is eligible.
function delegatedSearch(input:HTMLInputElement,form:HTMLFormElement){
  const url=new URL(form.action,document.baseURI);
  return url.protocol==='https:'&&!url.username&&!url.password&&!url.search&&!url.hash&&
    form.method==='get'&&input.matches('input[name=q i],input[name=query i]')&&
    /search/i.test(form.id+' '+form.className+' '+form.getAttribute('role'))&&
    form.querySelectorAll('input:not([type=hidden],[type=submit],[type=button]),textarea,select').length===1;
}
// Only disclosure triggers inside same-origin GET filters. Never read a
// field value or treat a submit/reset control as an opener.
function filterDisclosure(el:HTMLElement){
  if(!(el instanceof HTMLButtonElement)||!el.matches('button[type=button][aria-label][aria-expanded]')||
     !/^(true|false)$/.test(el.getAttribute('aria-expanded')||'')||
     el.matches('[form],[formtarget],[formaction],[formmethod],[data-action],[onclick]')||
     el.closest('a,[contenteditable],[role=form]')||!el.form||el.form!==el.closest('form'))return false;
  const form=el.form;
  const label=norm(el.getAttribute('aria-label'));
  if(!/\bfilters?\b/i.test(label)||/\b(apply|save|reset|clear|submit)\b/i.test(label+' '+el.innerText)||
     risky(label+' '+el.id+' '+el.name)||form.method!=='get'||form.hasAttribute('target')||
     risky(form.getAttribute('action')||'')||form.querySelector('textarea,[contenteditable],[data-private],[data-sensitive]'))return false;
  try{if(new URL(form.action).origin!==location.origin)return false}catch{return false}
  return [...form.querySelectorAll('input')].every(input=>
    ['hidden','checkbox','radio','search','text','button','submit'].includes(input.type)&&
    !sensitive.test(input.name+' '+input.id+' '+input.autocomplete)&&
    !/username|login|pass.?word|verification/i.test(input.name+' '+input.id+' '+input.autocomplete));
}

function safeGroup(el:HTMLElement){
  const form=el.closest('form')||el.closest('[role=form]');
  if(el.hasAttribute('form')||el.closest('[autocomplete*=password]'))return false;
  if(!form)return true;
  if(!(el instanceof HTMLInputElement||el instanceof HTMLSelectElement))return false;
  if(form instanceof HTMLFormElement){
    try{if(new URL(form.action,document.baseURI).origin!==location.origin&&!(el instanceof HTMLInputElement&&delegatedSearch(el,form)))return false}catch{return false}
  }
  if(form.getAttribute('method')?.toLowerCase()==='post'||risky(form.getAttribute('action')||'')||form.hasAttribute('target'))return false;
  if(form.querySelector('textarea,[contenteditable],[autocomplete*=password i],[autocomplete=one-time-code i]'))return false;
  return [...form.querySelectorAll('input')].every(input=>
    ['hidden','search','checkbox','radio','submit','button'].includes(input.type)||
    searchField(input));

}
// Never derive a field identity from editable descendants, selected text,
// the placeholder itself, or a form value. Only persist a coarse purpose.
export const editorSelector='input[type=email i],input[type=tel i],input:not([type]),input[type=text i],input[type=search i],textarea,[contenteditable]:not([contenteditable=false]),[role=textbox],[role=searchbox],[role=combobox]';
export function editor(el:Element){
  return el instanceof HTMLElement&&el.matches(editorSelector)&&
    !el.matches('button,select,a,[role=button]')&&
    !el.querySelector('input,textarea,select')&&
    (el.matches('textarea,input,[contenteditable]:not([contenteditable=false])')||
      el.tabIndex>=0&&!el.matches('[role=combobox][aria-haspopup]:not([aria-autocomplete])'));
}
function filterField(el:Element){
  return ['aria-label','placeholder','aria-placeholder'].some(k=>
    /^filter(?:\b|[.…])/i.test(norm(el.getAttribute(k))));
}
// Inspect static label text only. Never use an editable descendant, an
// input value or a listbox suggestion as the identity of a search field.
function fieldLabels(el:Element){
  const titles:string[]=[];
  function read(node:Node){
    if(node===el)return;
    if(node.nodeType===Node.TEXT_NODE){titles.push(node.textContent||'');return}
    if(node instanceof Element&&node.matches('input,select,textarea,[contenteditable],[role=textbox],[role=searchbox],[role=listbox],script,style'))return;
    for(const child of node.childNodes)read(child);
  }
  if(el instanceof HTMLInputElement||el instanceof HTMLTextAreaElement){
    for(const label of el.labels??[])read(label);
  }
  const root=el.getRootNode();
  if(root instanceof Document||root instanceof ShadowRoot){
    for(const id of (el.getAttribute('aria-labelledby')||'').split(/\s+/)){
      const label=id&&root.getElementById(id);
      if(label&&label!==el)read(label);
    }
  }
  return norm(titles.join(' '));
}
function searchIdentity(el:Element){
  const label=norm(el.getAttribute('aria-label'))||fieldLabels(el)||
    norm(el.getAttribute('placeholder'))||norm(el.getAttribute('aria-placeholder'));
  // Keep generated identifiers out of the ordinary labelled path.
  const fallback=el.getAttribute('name')||(/^[a-z][a-z_-]{1,48}$/i.test(el.id)?el.id:'');
  const key=label||fallback;
  return key?'|named|'+key.toLowerCase():'';
}
// Classify explicit field metadata into a closed vocabulary. Never inspect
// input values, autofill suggestions or the contents of an editable node.
// Custom field wrappers often use a visual label next to the input subtree.
// Only a label immediately preceding the field wrapper is eligible.
// Ignore layout templates and an auxiliary picker beside a telephone box.
function nearbyCaption(input:HTMLInputElement){
  if(!input.form||input.labels?.length||input.hasAttribute('aria-label')||input.hasAttribute('aria-labelledby'))return '';
  let node:Element|null=input;
  for(let depth=0;node&&node!==input.form&&depth<8;depth++,node=node.parentElement){
    const sibling:Element|null=node.previousElementSibling;
    if(!sibling||sibling.matches('template'))continue;
    if(sibling instanceof HTMLLabelElement){
      if(sibling.control||sibling.hasAttribute('for')||sibling.matches('[contenteditable],[hidden]')||
         sibling.querySelector('input,select,textarea,[contenteditable],[role=textbox],button,a')||
         !sibling.getClientRects().length)return '';
      const peers=node.querySelectorAll('input:not([type=hidden])');
      if([...peers].some(n=>n!==input&&n.getClientRects().length))return '';
      const text=norm(sibling.innerText);
      return text.length<=48?text:'';
    }
    if(!sibling.matches('[role=combobox],[aria-haspopup]')&&!sibling.localName.includes('-'))break;
  }
  return '';
}
function purposeOf(input:HTMLInputElement){
  const labels=[nearbyCaption(input),fieldLabels(input),input.getAttribute('aria-label'),input.placeholder,
    input.name,input.id,input.autocomplete];
  const found=new Set<string>();
  for(const label of labels){
    const text=norm(label).toLowerCase().replace(/[\s_*.,:…\/-]/g,'');
    if(/^(first|given)name$/.test(text))found.add('given');
    if(/^(last|family|sur)name$/.test(text))found.add('family');
    if(/^(fullname|name)$/.test(text))found.add('full');
    if(/^email(address)?$/.test(text))found.add('mail');
    if(/^(tel|mobile|phone)(number)?$/.test(text))found.add('tel');
    if(/^(jobtitle(orskill[s]?)?|keywords?|jobsearch|jobtitleorkeywords)$/.test(text))found.add('keywords');
    if(/^(city(?:state)?(?:province)?(?:or)?country|joblocation|searchlocation|location)$/.test(text))found.add('location');
  }
  return found.size===1?[...found][0]:undefined;
}
const credential=/password|passcode|login|log[ _-]?in|sign[ _-]?(?:in|up)|username|auth|verif|otp|one.?time|token|secret|credential|\bpin\b|payment|billing|bank|credit|card|cvv|cvc|ssn|passport|secure|recovery|two.?step|ओटीपी|ওটিপি/i;
function reviewedPurpose(el:Element){
  if(!(el instanceof HTMLInputElement)||!['text','search','email','tel'].includes(el.type))return;
  const key=purposeOf(el);
  if(!key||el.type==='email'&&key!=='mail'||el.type==='tel'&&key!=='tel')return;
  const search=key==='keywords'||key==='location';
  if(!search&&(el.type==='search'||el.matches('[role=searchbox]')||el.closest('[role=search],search')))return;
  if(!/^(on|off|given-name|family-name|name|email|tel)?$/i.test(el.autocomplete))return;
  const form=el.closest('form,[role=form]');
  const root=form??el.closest('fieldset,[role=group],dialog,[role=dialog],main,section')??el.getRootNode();
  if(!(root instanceof Element||root instanceof Document||root instanceof ShadowRoot))return;
  if(form){
    if(credential.test([form.id,form.getAttribute('name'),form.getAttribute('aria-label'),form.getAttribute('action')].join(' '))||form.hasAttribute('target'))return;
    if(form instanceof HTMLFormElement){
      try{if(new URL(form.action,document.baseURI).origin!==location.origin||search&&form.method!=='get')return}catch{return}
    }
  }
  if(credential.test(location.pathname)||credential.test([el.id,el.name,el.placeholder,el.title,el.autocomplete,
    el.getAttribute('aria-label'),el.getAttribute('aria-labelledby'),fieldLabels(el)].join(' ')))return;
  const group=new Set<string>();
  const boxes=root instanceof HTMLFormElement?Array.from(root.elements):root.querySelectorAll('input');
  for(const box of boxes){
    if(!(box instanceof HTMLInputElement)||box.type==='hidden')continue;
    if(box.type==='password'||credential.test([box.id,box.name,box.placeholder,box.title,box.autocomplete,box.getAttribute('aria-label'),
        box.getAttribute('aria-labelledby'),fieldLabels(box),nearbyCaption(box)].join(' ')))return;
    if(box.matches(':disabled,[readonly]')||excluded(box,true)||!box.getClientRects().length)continue;
    const purpose=purposeOf(box);
    if(purpose)group.add(purpose);
  }
  // A lone email or telephone field may be an authentication identifier.
  if(search)return group.has('keywords')&&group.has('location')?key:undefined;
  if(!group.has('mail')||!(group.has('full')||group.has('given')&&group.has('family')))return;
  return key;
}
export function fieldAction(el:Element):'Field'|'Focus'|undefined{
  if(!(el instanceof HTMLElement)||!editor(el)||excluded(el,true)||
     el.matches('[readonly],[aria-readonly=true],[list],[form],[inputmode=numeric],[inputmode=decimal],[contenteditable=false]')||
     el.closest('a,button'))return;
  const purpose=reviewedPurpose(el);
  if(purpose)return purpose==='keywords'||purpose==='location'?'Focus':'Field';
  if(el instanceof HTMLInputElement&&['given','family','full','mail','tel'].includes(purposeOf(el)??''))return;
  if(el instanceof HTMLInputElement&&!['text','search'].includes(el.type))return;
  const hints=['aria-label','aria-placeholder','placeholder','name','id','aria-labelledby','autocomplete'].map(k=>el.getAttribute(k)||'').join(' ');
  const context=hints+' '+fieldLabels(el)+' '+(el.getAttribute('title')||'');
  if(sensitive.test(context)||/username|login|pass.?word|\bpin\b|verification|auth.?code|secure|card.?number|cvc|two[ -]?step|authenticator|ओटीपी|ওটিপি/i.test(context)||
     !/^(?:on|off)?$/i.test(el.getAttribute('autocomplete')||''))return;
  const form=el.closest('form,[role=form]');
  if(form&&(!(el instanceof HTMLInputElement)||!safeGroup(el)||!searchField(el)))return;
  const hint=['aria-label','aria-placeholder','placeholder'].some(k=>
    /^(?:search|find|suche|खोजें|खोज|অনুসন্ধান)(?:\b|\s|[.…]|$)/i.test(norm(el.getAttribute(k))));
  const search=el.matches('[role=searchbox]')||!!el.closest('search,[role=search]')||
    el instanceof HTMLInputElement&&searchField(el)||hint||filterField(el);
  return search?'Focus':'Field';
}
export function isSearch(el:Element){return fieldAction(el)==='Focus'}
function fieldDescriptor(el:Element,desired?:Verb){
  const purpose=fieldAction(el);
  if(!purpose||desired&&desired!==purpose&&!(desired==='Type'&&purpose==='Focus'))return;
  const action=desired??purpose;
  const kind=purpose==='Focus'?(filterField(el)?'filter':'search'):el.localName+'-'+(el.getAttribute('role')||'plain');
  const reviewed=reviewedPurpose(el);
  const identity=reviewed?'purpose:'+reviewed:purpose==='Focus'?'search'+searchIdentity(el):'field';
  const key=fingerprint(location.origin+'|'+kind+'|'+identity);
  return {base:'~'+action+':'+key,action};
}
// Non-native tiles have no verifiable href. Recognize a bounded heading in
// a repeated collection. Never infer a link from scripts or invoke a handler.
export function tileTitle(el:Element){
  if(!(el instanceof HTMLElement)||!el.matches('div,article,li')||!el.parentElement||
    !/(?:^|[-_ ])(?:card|tile)(?:$|\s)/i.test(el.className)||
    el.closest('a,button,form,[role=form],[role=button],[contenteditable],[data-private],[data-sensitive]')||
    el.matches('[role]:not([role=listitem]),[data-method],[data-turbo-method],[formaction]')||
    el.querySelector('input,textarea,select,button,a,[contenteditable],[role=button],[role=textbox]'))return;
  const headings=el.querySelectorAll('h1,h2,h3,h4,h5,h6,[role=heading]');
  if(headings.length!==1||getComputedStyle(el).cursor!=='pointer'||
    getComputedStyle(el.parentElement).cursor==='pointer')return;
  const heading=headings[0] as HTMLElement;
  if(!heading.getClientRects().length||getComputedStyle(heading).visibility!=='visible')return;
  const name=norm(heading.innerText??heading.textContent);
  if(!name||name.length>55||/@|https?:|\d{5}|[\u202a-\u202e\u2066-\u2069]/i.test(name)||
    risky(name)||risky([el.id,el.title,el.getAttribute('aria-label'),el.getAttribute('onclick'),
      el.getAttribute('data-action'),el.innerText??el.textContent].join(' ')))return;
  const group=el.parentElement;
  if(!group.matches('[role=grid],[role=list],ul,ol')&&!/(?:^|[-_ ])(?:grid|tiles|cards|list)(?:$|[-_ ])/i.test(group.className))return;
  for(const attr of ['data-href','data-url','data-link']){
    const path=el.getAttribute(attr);
    if(path!==null){
      const a=document.createElement('a');a.href=path;
      if(linkKind(a)!=='Follow')return;
    }
  }
  return name;
}
// A fragment-only anchor with button semantics delegates its behavior to
// the page. Never infer a navigation step or follow a handler ourselves.
function fragmentButton(el:Element){
  return el instanceof HTMLAnchorElement&&el.matches('[href="#"]')&&
    (el.matches('[role=button]')||(
      !el.matches('[role],[onclick],[data-action],[data-href],[data-url],[data-link]')&&
      /(?:^|[ _-])(?:button|btn)(?:$|[ _-])/i.test(el.className)&&!risky(el.className)&&
      !!norm(el.getAttribute('aria-label'))&&!norm(el.textContent)&&el.childElementCount===1&&
      el.firstElementChild?.matches('i,svg,span')&&!el.querySelector('a,button,[role=button],[tabindex]')))&&
    !el.matches('[target],[ping],[download],[attributionsrc],[data-method],[data-turbo-method]')&&
    el.origin===location.origin&&el.pathname===location.pathname&&el.search===location.search&&
    !risky([el.id,el.title,el.getAttribute('data-action'),el.getAttribute('onclick')].join(' '));
}
// In-page launchers may be fragment links or keyboard-accessible link roles.
function searchTrigger(el:Element){
  if(!el.matches('a[href="#"],[role=link]:not([href])[tabindex]')||
     el.matches('[target],[download],[ping],[attributionsrc],[onclick]')||
     el.closest('form,[role=form]'))return false;
  return /^(?:open )?search$/i.test(nameOf(el));
}
// Apply the same destructive route checks to legacy navigation labels.
export function unsafeRoute(a:HTMLAnchorElement){
  try{
    const u=new URL(a.href);
    if(a.matches('[data-method],[data-turbo-method]')||/(?:^|[/#_\-])(?:delete|logout|signout|remove|destroy|transfer|send|publish|purchase|checkout|submit|approve|revoke|execute|run|deploy|dispatch|reset|unsubscribe|password|credentials|tokens?)(?:$|[/#_\-])/i.test(decodeURIComponent(u.pathname+u.hash)))return true;
    for(const [key,v] of u.searchParams){
      if((v&&sensitive.test(key))||/^(?:action|redirect|returnto|next|url|destination|continue)$/i.test(key)||risk.test(v))return true;
    }
    return false;
  }catch{return true}
}
// A page impression is transient metadata. Validate it before dropping it
// from the matching identity. Never rewrite the actual link or its destination.
function pageImpression(key:string,value:string){
  return key==='lipi'&&/^urn:[a-z0-9-]{1,24}:page:[a-z0-9_.-]{1,100};[a-z0-9_+\/-]{8,96}={0,2}$/i.test(value)&&!risky(value);
}
function linkIdentity(a:HTMLAnchorElement){
  const url=new URL(a.href);
  if(!url.searchParams.has("lipi"))return url.origin+url.pathname+url.search+url.hash;
  const parts=url.search.slice(1).split('&').filter(part=>{
    const param=new URLSearchParams(part);
    return !pageImpression('lipi',param.get('lipi')??'');
  });
  const query=parts.join('&');
  return url.origin+url.pathname+(query?'?'+query:'')+url.hash;
}
function linkKind(a:HTMLAnchorElement):Verb|undefined{
  if(a.matches('[download],[ping],[attributionsrc],[data-method],[data-turbo-method],[form]')||
    (a.getAttribute('target')??document.querySelector('base[target]')?.getAttribute('target')??'_self').toLowerCase()!=='_self'||
    !a.getAttribute('href')?.trim()||a.getAttribute('href')==='#')return;
  try{
    const url=new URL(a.href);
    // A static documentation chapter about installing is read-only.
    const path=decodeURIComponent(url.pathname);
    const chapter=!url.search&&!url.hash&&/^\/(?:[a-z-]+\/)?(?:docs|documentation|manual|guide)\/(?:[\w.-]+\/)+install\/?$/i.test(path);
    if(!/^https?:$/.test(url.protocol)||url.username||url.password||
       risky(chapter?path.replace(/install\/?$/i,''):path)||risky(decodeURIComponent(url.hash)))return;
    for(const [k,v] of url.searchParams){
      if(url.searchParams.getAll(k).length!==1)return;
      if(url.origin===location.origin&&pageImpression(k,v)&&
         a.closest('header,nav,[role=banner],[role=navigation],[role=tablist]'))continue;
      if(/^author$/i.test(k)&&/^[a-z0-9][a-z0-9_.-]{0,38}$/i.test(v)&&!risky(v)&&
         a.closest('nav,[role=navigation],[role=tablist]')&&url.origin===location.origin)continue;
      if(/^(?:hl|locale|language)$/i.test(k)&&/^[a-z]{2,3}(?:[-_][a-z0-9]{2,8}){0,3}$/i.test(v))continue;
      if(!/^(?:page|lang|tab|sort|order|view|section|category|version|ref|type|filter|utm_[a-z]+)$/i.test(k)||!/^[\w.~-]{1,60}$/.test(v)||risky(v))return;
    }
    if(url.origin===location.origin&&!unsafeRoute(a))return 'Follow';
    // A language switch is an exit marker only. No destination or cross-site access.
    if(url.protocol==='https:'&&!url.search&&/^[a-z]{2,3}(-[a-z0-9]+)*$/i.test(a.hreflang)&&
      [...document.querySelectorAll<HTMLAnchorElement|HTMLLinkElement>('a[lang][hreflang],link[rel~=alternate][hreflang]')].some(other=>
        other!==a&&other.hreflang===a.hreflang&&other.href===a.href&&
        (other instanceof HTMLLinkElement||other.lang===a.hreflang)))return 'Language';
  }catch{return}
}
export const extraSelector=editorSelector+',[role=listbox],[role=link][tabindex],select,form input[name=q i],form input[name=query i],form input[name=search i],input[type=search],input[role=searchbox],search input,[role=search] input,[role=checkbox],[role=radio],[role=menuitemcheckbox],[role=menuitemradio],[role=option],[role=combobox],[aria-haspopup][tabindex],[aria-expanded][tabindex]';
export function expanded(el:Element){
  if(el.localName==='summary'&&el.parentElement instanceof HTMLDetailsElement)return el.parentElement.open;
  if(el instanceof HTMLInputElement&&el.type==='checkbox')return el.checked;
  for(const attr of ['aria-expanded','aria-checked','aria-pressed']){
    const value=el.getAttribute(attr);
    if(value==='true'||value==='false')return value==='true';
  }
  return undefined;
}
// Only top-level, same-origin embedded disclosures. No frame injection or
// listeners for input, navigation, forms or nested browsing contexts.
export const disclosure='[role=tab][aria-expanded][aria-controls],button[type=button][aria-expanded][aria-controls]';
export function embeddedDocument(frame:HTMLIFrameElement){
  const doc=frame.contentDocument;
  if(!doc||frame.ownerDocument!==document||!frame.isConnected||frame.matches('[sandbox],[srcdoc]')||
     !frame.hasAttribute('src')||frame.closest('form,[role=form]')||excluded(frame)||
     doc.location.origin!==location.origin||!/^https?:$/.test(doc.location.protocol)||
     risky(doc.location.pathname)||doc.location.search||!frame.getClientRects().length||
     getComputedStyle(frame).visibility!=='visible')return;
  return doc;
}
function embeddedInfo(el:Element,desired?:Verb){
  if(desired&&desired!=='Open'&&desired!=='Close')return;
  const doc=el.ownerDocument,frame=doc.defaultView?.frameElement;
  if(!(frame instanceof HTMLIFrameElement)||embeddedDocument(frame)!==doc||!el.matches(disclosure)||
     !el.isConnected||excluded(el)||el.closest('form,[role=form],a,[form],[data-action],[onclick]')||
     el.querySelector('a,input,textarea,button,select,[contenteditable],[role=textbox]')||
     !el.getClientRects().length||doc.defaultView?.getComputedStyle(el).visibility!=='visible')return;
  const panel=doc.getElementById(el.getAttribute('aria-controls')||'');
  const name=nameOf(el),on=expanded(el);
  if(!panel||panel===el||!name||on===undefined||panel.closest('form,[role=form],[data-private],[data-sensitive]'))return;
  const action=desired??(on?'Close':'Open');
  const key=fingerprint(location.origin+'|embedded|'+doc.location.pathname+'|'+name.toLowerCase());
  return {action,base:'~'+action+':'+key};
}

// A list can be portalled outside the field. Bind only to its unique
// non-search owner, never to an option's text, value, index or ID.
function pickerInfo(list:Element){
  if(!list.matches('[role=listbox][id]')||!/^[-a-z0-9_:]{1,100}$/i.test(list.id)||list.getRootNode()!==document||
     !list.getClientRects().length||getComputedStyle(list).visibility!=='visible'||excluded(list)||
     list.closest('form,[role=form],search,[role=search],a,button')||
     document.querySelectorAll('[id="'+list.id+'"]').length!==1)return;
  const owners=[...document.querySelectorAll('[aria-controls]')].filter(n=>n.getAttribute('aria-controls')===list.id);
  const owner=owners[0];
  if(owners.length!==1||!owner.matches('input[role=combobox][aria-autocomplete=list][aria-expanded=true]')||
     !comboKey(owner)||fieldAction(owner)!=='Field'||owner.closest('form,[role=form]')||
     !owner.getClientRects().length||getComputedStyle(owner).visibility!=='visible')return;
  return {action:'Pick' as const,base:'~Pick:'+fingerprint(location.origin+'|picker|'+comboKey(owner))};
}
export function optionList(el:Element){
  const list=el.closest('[role=listbox]');
  if(list&&el.matches('[role=option]')&&!excluded(el)&&!el.closest('a,button,form,[role=form],[data-action]')&&
     !el.querySelector('a,button,input,textarea,select,[contenteditable]')&&
     !risky(el.getAttribute('aria-label')||'')&&!risky(el.textContent||'')&&pickerInfo(list))return list;
}
function comboKey(el:Element){
  if(el.matches('input[role=combobox][aria-autocomplete=list]')&&
     /^[a-z_][a-z0-9_:-]{0,63}$/i.test(el.id)&&!risky(el.id)&&el.getRootNode()===document&&
     document.querySelectorAll('[id="'+el.id+'"]').length===1)return el.id;
}

function describe(el:Element,desired?:Verb){
  if(el.ownerDocument!==document)return embeddedInfo(el,desired);
  if(desired==='Pick')return pickerInfo(el);
  if(el.matches('[role=listbox]'))return;
  if(editor(el)){
    if(desired&&!['Field','Focus','Type'].includes(desired))return;
    if(!el.isConnected||!el.getClientRects().length||getComputedStyle(el).visibility!=='visible')return;
    return fieldDescriptor(el,desired);
  }
  if(desired&&['Field','Focus','Type'].includes(desired))return;
  if(desired==='Language'&&(!el.hasAttribute('hreflang')||!(el instanceof HTMLAnchorElement)))return;
  if(desired&&['Follow','Language'].includes(desired)&&!(el instanceof HTMLAnchorElement))return;
  if(desired&&el instanceof HTMLAnchorElement&&!['Follow','Language'].includes(desired)&&
     !(fragmentButton(el)&&['Open','Close','Press'].includes(desired))&&
     (desired!=='Press'||(!iconCommand(el)&&!searchTrigger(el))))return;

  const filter=el instanceof HTMLButtonElement&&filterDisclosure(el);
  if(!(el instanceof HTMLElement)||!el.isConnected||excluded(el)||!el.getClientRects().length||getComputedStyle(el).visibility!=='visible'||
    el.matches('[formaction],[formmethod],[type=submit],[type=reset],[data-method],[data-turbo-method]')||
    el.querySelector('input,textarea,select,[contenteditable],[role=textbox],[role=searchbox]')||el.parentElement?.closest('a,button')||(!filter&&!safeGroup(el)))return;
  const role=el.getAttribute('role')||el.localName;
  let action:Verb|undefined;
  let name='';
  if(searchTrigger(el)){action='Press';name='Search'}
  else{
    if(el.matches('[role=option]')){
      const list=el.closest('[role=listbox]');
      if(!list||el.closest('[role=search],search,form,[role=combobox]'))return;
      if(list.id&&[...document.querySelectorAll('input[aria-controls],input[aria-owns]')].some(input=>
        [input.getAttribute('aria-controls'),input.getAttribute('aria-owns')].join(' ').split(/\s+/).includes(list.id)))return;
    }
    if(el.matches('input,select')&&sensitive.test([el.id,el.getAttribute('name'),el.getAttribute('autocomplete')].join(' ')))return;
    name=nameOf(el);if(!name)return;
    if(tileTitle(el))action='Card';
    else if(iconCommand(el))action='Press';
    else if(inferredControl(el))action=expanded(el)===undefined?'Activate':'Open';
    else if(fragmentButton(el))action=expanded(el)===undefined?'Press':'Open';
    else if(el instanceof HTMLAnchorElement)action=linkKind(el);
    else if(el instanceof HTMLInputElement){
      if(sensitive.test(el.name+' '+el.id)||el.form?.method.toLowerCase()==='post')return;
      if(el.type==='radio')action='Choose';
      if(el.type==='checkbox'){
        const launcher=el.matches('[role=button][aria-haspopup]:not([aria-expanded]):not([aria-controls])');
        action=launcher?'Press':el.matches('[role=button],[aria-haspopup]')?'Open':'Check';
      }
    }else if(el instanceof HTMLSelectElement){if(!el.multiple)action='Select'}
    else if(filter)action='Open';
    else if(el.closest('form,[role=form]'))return;
    else if(el.hasAttribute('aria-pressed')&&popupButton(el))action=el.hasAttribute('aria-expanded')?'Open':'Press';
    else if(el.matches('[role=checkbox],[role=switch],[role=menuitemcheckbox],[aria-pressed]'))action='Check';
    else if(el.matches('[role=radio],[role=menuitemradio],[role=option]'))action='Choose';
    else if(el.matches('details > summary,[aria-expanded]')&&expanded(el)!==undefined)action='Open';
    else if(el.matches('button,[role=button],[role=tab],[role=menuitem],[role=combobox],[aria-haspopup][tabindex],[role=link][tabindex]'))action='Press';
  }
  if(!action)return;
  if(action==='Press'&&el.matches('[aria-expanded]')&&expanded(el)===undefined)return;
  const on=expanded(el);
  if(action==='Open'||action==='Check'){
    if(on===undefined)return;
    const reverse=action==='Open'?'Close':'Uncheck';
    if(desired===reverse||(!desired&&on))action=reverse;
  }
  // A navigation checkpoint may prove the click but not the final state.
  if(desired==='Launch'&&action==='Open'&&on===false&&!(el instanceof HTMLInputElement)&&
     el.matches('button[aria-haspopup][aria-expanded=false],[role=button][aria-haspopup][aria-expanded=false]'))action='Launch';
  if(desired&&desired!==action)return;
  const kind=el instanceof HTMLInputElement?el.type:inferredControl(el)?'inferred-'+(navContext(el)||'explicit'):role;
  // Accessible names often alternate between 'Open …' and 'Close …'.
  // A picker can swap its initial caption for the selected value during
  // hydration. Bind to its named host and popup, still validating the live
  // caption above and requiring a unique match within the component scope.
  const tree=el.getRootNode();
  const popup=el.getAttribute('aria-controls')||'';
  const context=tree instanceof ShadowRoot?norm(tree.host.getAttribute('aria-label')):'';
  const picker=action==='Press'&&tree instanceof ShadowRoot&&context&&context.length<=88&&
    !risky(context)&&!risky(popup)&&/^[a-z][a-z_-]{1,63}$/i.test(popup)&&
    el.matches('button[aria-haspopup=true],button[aria-haspopup=menu],button[aria-haspopup=listbox]')
    ?['popup',tree.host.localName,context,popup].join('|'):'';
  const identity=picker||((action==='Open'||action==='Close')?name.replace(/^(open|close|show|hide|expand|collapse)\s+/i,''):name);
  const route=el instanceof HTMLAnchorElement&&['Language','Follow'].includes(action)?'|'+linkIdentity(el):'';
  const language=action==='Language'?'|'+el.getAttribute('hreflang'):'';
  // Bind even a unique button to its explicit region. A later page may
  // contain exactly one identically named action in a different section.
  let region='';
  if(['Activate','Press','Launch','Open','Close'].includes(action)){
    for(let n=parentAcrossRoots(el);n;n=parentAcrossRoots(n)){
      if(!n.matches('section,[role=region],dialog,[role=dialog]')||!n.matches('[aria-labelledby],[aria-label]'))continue;
      const title=norm(n.hasAttribute('aria-labelledby')?labelled(n):n.getAttribute('aria-label'));
      if(!title||title.length>100||risky(title))return;
      region='|region:'+fingerprint(title.toLowerCase());
      break;
    }
  }
  const key=fingerprint(location.origin+'|'+kind+'|'+identity.toLowerCase()+route+language+region);
  const base=(action==='Follow'?'Link · ':'')+'~'+action+':'+key;
  return {base,action};
}
function parentAcrossRoots(el:Element){
  const root=el.getRootNode();
  return el.parentElement??(root instanceof ShadowRoot?root.host:null);
}
function scope(el:Element){
  const parts:string[]=[];
  for(let n=parentAcrossRoots(el);n&&parts.length<4;n=parentAcrossRoots(n)){
    if(n.localName.includes('-')||n.matches('header,footer,main,nav,aside,details,fieldset,dialog,[role=region],[role=group],[role=menu],[role=navigation],[role=dialog],[role=radiogroup],[role=listbox]')){
      const title=n.getAttribute('aria-label')||n.querySelector(':scope > summary,:scope > legend')?.textContent||'';
      parts.push((n.getAttribute('role')||n.localName)+'-'+norm(title).toLowerCase());
    }
  }
  const combo=comboKey(el);
  if(combo)parts.push('combo-'+combo);
  if(el instanceof HTMLAnchorElement)parts.push(el.pathname);
  return fingerprint(parts.join('|'));
}
export function targetLabel(el:Element,nodes:Element[],desired?:Verb){
  const info=describe(el,desired);
  if(!info)return;
  const matches=nodes.filter(n=>describe(n,info.action)?.base===info.base);
  if(matches.length===1&&matches[0]===el&&!comboKey(el))return info.base as Descriptor;
  const key=scope(el),same=matches.filter(n=>scope(n)===key);
  if(same.length===1&&same[0]===el)return (info.base+':'+key) as Descriptor;
}
export function matchSemantic(label:Descriptor,nodes:Element[]){
  const action=verb(label),parts=label.split(':');
  const pool=nodes.filter(n=>describe(n,action)?.base===parts.slice(0,2).join(':')&&(!parts[2]||scope(n)===parts[2]));
  const target=pool.length===1?pool[0]:null;
  const on=target instanceof HTMLInputElement?target.checked:target?expanded(target):undefined;
  const satisfied=!!target&&(['Open','Check','Choose'].includes(action)?on===true:['Close','Uncheck'].includes(action)&&on===false);
  return {target,count:pool.length,label:target?label:undefined,satisfied,renamed:false,suggestion:undefined};
}
