// A closed vocabulary prevents storing arbitrary page text, user names or form values.
const names = [
  'Menu','Settings','Preferences','Options','More','Home','Help','Help center',
  'Appearance','Theme','Display','Light','Dark','System','Language','English','Hindi','Bengali',
  'Filters','Filter','Sort','Sort by','List','Grid','Details','Show details','Hide details',
  'Expand','Collapse','Next','Back','Previous','Preview','Review','Review application',
  'Overview','Profile','Notifications','Accessibility','Account','Library','Search','Close',
  'Show more','Show less','View details','All','General','Advanced','Show filters'
] as const;
export type Label = typeof names[number];
const lookup = new Map(names.map(n=>[n.toLowerCase(), n]));
const groups: Label[][] = [
  ['Settings','Preferences','Options'], ['Appearance','Theme','Display'],
  ['Filters','Filter','Show filters'], ['Details','Show details','View details'],
  ['Back','Previous'], ['Review','Preview','Review application'], ['Help','Help center']
];
export const selector = 'button,[role="button"],[role="tab"]';
export function identifyButton(el: Element | null): Label | undefined {
  if (!(el instanceof HTMLElement) || !el.matches(selector) ||
    el.closest('form,[contenteditable],[inert],[hidden],[aria-hidden="true"],[aria-disabled="true"],a,input,textarea,select') ||
    el.matches(':disabled,[type="submit"],[type="reset"],[form]') ||
    el.querySelector('input,textarea,select,[contenteditable]') ||
    !el.getClientRects().length || getComputedStyle(el).visibility !== 'visible') return;
  const available = [el.getAttribute('aria-label'), el.innerText ?? el.textContent]
    .map(t=>t?.trim().replace(/\s+/g,' ').toLowerCase()).filter((t):t is string=>!!t);
  if (new Set(available).size!==1) return;
  return lookup.get(available[0]);
}
export function resolveControl(name:Label, nodes:Element[]) {
  const similar = groups.find(g=>g.includes(name)) ?? [];
  const exact:Element[]=[], related:Element[]=[];
  for(const node of nodes){
    const label=identifyButton(node);
    if(label===name) exact.push(node);
    else if(label && similar.includes(label)) related.push(node);
  }
  const pool=exact.length ? exact : related;
  return {count:pool.length,target:pool.length===1 ? pool[0] : null, renamed:!exact.length && pool.length===1};
}
export function unpack(data: unknown, origin:string):Label[] {
  if (!data || typeof data!=='object') return [];
  const obj=data as Record<string,unknown>;
  if(obj.origin!==origin || obj.version!==1 || Object.keys(obj).length!==3 ||
    !Array.isArray(obj.buttons) || !obj.buttons.length || obj.buttons.length>20 ||
    !obj.buttons.every(v=>names.includes(v))) return [];
  return [...obj.buttons];
}
