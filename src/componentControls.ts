import {embeddedDocument,disclosure,iconCommand,tileTitle,inferredControl} from './semantic';
import {selector} from './controls';

function candidate(el:Element){
  return el.matches(selector)||!!inferredControl(el)||!!tileTitle(el)||el.childElementCount===1&&el.matches('div,span')&&
    !!el.firstElementChild?.matches('i,svg')&&!!iconCommand(el);
}

// Query each open tree once, including nested components. Never inspect Stepora's UI.
export function pageControls(panel: HTMLElement, observer?: MutationObserver) {
  const roots: (Document | ShadowRoot)[] = [document];
  const nodes: Element[] = [];
  observer?.disconnect();
  for (const root of roots) {
    observer?.observe(root, {
      childList:true, subtree:true, characterData:true, attributes:true,
      attributeFilter:['open','aria-controls','aria-expanded','aria-haspopup','aria-pressed','aria-checked','href','target','download','ping','attributionsrc','type','form','contenteditable','class','style','disabled','hidden',
        'aria-label','aria-labelledby','id','aria-disabled','aria-hidden','inert','role','slot','name','for','checked','action','aria-selected','hreflang','lang','autocomplete','readonly','data-sensitive','data-private','placeholder','title','alt','method','tabindex','aria-placeholder','aria-readonly','inputmode','aria-autocomplete','data-href','data-link','data-url','data-action','onclick']
    });
    for (const el of root.querySelectorAll('*')) {
      if (el === panel) continue;
      if (el.shadowRoot) roots.push(el.shadowRoot);
      if(el instanceof HTMLIFrameElement){
        const doc=embeddedDocument(el);
        if(doc){
          observer?.observe(doc,{subtree:true,childList:true,attributes:true,characterData:true});
          nodes.push(...doc.querySelectorAll(disclosure));
        }
      }
      if (candidate(el)) nodes.push(el);
    }
  }
  return nodes;
}

export function clickedControl(event: MouseEvent, panel: HTMLElement) {
  const path = event.composedPath();
  if (path.includes(panel)) return;
  const elements=path.filter((node):node is Element=>node instanceof Element);
  // Explicit interactive ancestors own nested icon/text clicks. Inferred
  // wrappers must never steal a click from an actual control.
  return elements.find(node=>node instanceof HTMLElement&&node.matches(selector))??elements.find(candidate);
}

export function watchDisclosures(activate:(el:Element)=>void,refresh:()=>void){
  const bound=new Set<Document>();
  function click(e:MouseEvent){
    if(!e.isTrusted||e.button!==0||e.altKey||e.metaKey||e.shiftKey||e.ctrlKey)return;
    const el=(e.target as Element)?.closest?.(disclosure);
    if(el)activate(el);
  }
  function sync(){
    const current=new Set<Document>();
    for(const frame of document.querySelectorAll('iframe')){
      const doc=embeddedDocument(frame);
      if(!doc)continue;
      current.add(doc);
      if(!bound.has(doc)){doc.addEventListener('click',click,true);bound.add(doc)}
    }
    for(const doc of bound)if(!current.has(doc)){doc.removeEventListener('click',click,true);bound.delete(doc)}
  }
  function load(e:Event){
    if(e.target instanceof HTMLIFrameElement){sync();refresh()}
  }
  // A previously hidden frame can become usable without another load.
  // Only recheck changes affecting a frame or one of its ancestors.
  const containsFrame=(n:Node)=>n instanceof Element&&(n.matches('iframe')||!!n.querySelector('iframe'));
  const observer=new MutationObserver(records=>{
    if(records.some(r=>r.type==='attributes'?containsFrame(r.target):
      [...r.addedNodes,...r.removedNodes].some(containsFrame))){
      sync();refresh();
    }
  });
  observer.observe(document,{subtree:true,childList:true,attributes:true,
    attributeFilter:['hidden','inert','aria-hidden','aria-disabled','open','style','class','sandbox','srcdoc','data-private','data-sensitive']});
  window.addEventListener('resize',sync);
  document.addEventListener('transitionend',sync,true);
  document.addEventListener('load',load,true);
  sync();
  return ()=>{
    observer.disconnect();
    window.removeEventListener('resize',sync);
    document.removeEventListener('transitionend',sync,true);
    document.removeEventListener('load',load,true);
    for(const doc of bound)doc.removeEventListener('click',click,true);
  };
}
