import {iconCommand,tileTitle} from './semantic';
import {selector} from './controls';

function candidate(el:Element){
  return el.matches(selector)||!!tileTitle(el)||el.childElementCount===1&&el.matches('div,span')&&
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
      if (candidate(el)) nodes.push(el);
    }
  }
  return nodes;
}

export function clickedControl(event: MouseEvent, panel: HTMLElement) {
  const path = event.composedPath();
  if (path.includes(panel)) return;
  return path.find((node): node is Element => node instanceof Element && candidate(node));
}
