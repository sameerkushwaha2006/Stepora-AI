import { infer, toolbarGoal } from './search';
import { identifyButton, resolveControl, type Label } from './controls';
import type { Saved } from './paths';

const targets = ['Dark','Light','Grid','List','Language','Accessibility','Help','Filters','Enable · High contrast','Enable · Reduced motion'] as const;
type Goal = typeof targets[number];
export type Plan = {steps:Label[],source:'Visible control'|'Saved sequence'|'Practice template'};
const languages = {
  Hindi:['hindi','हिंदी','हिन्दी','হিন্দি'],
  Bengali:['bengali','bangla','বাংলা','बंगाली'],
  English:['english','अंग्रेजी','ইংরেজি']
};
const aliases:Record<string,string>={
  darkmode:'dark',darktheme:'dark',drak:'dark',dakr:'dark',nightmode:'dark',
  lightmode:'light',lighht:'light',bhasa:'language',bhasha:'language',
  'भाषा':'language','ভাষা':'language','फिल्टर':'filter'
};
const negative=/^(?:off|stop|disable|remove|delete|pay|send|submit|cancel|no|not|never|without|don|dont|nahi|nahin|nhi|mat|band|नहीं|मत|बंद|বন্ধ|না)$/u;

export function understand(text:string){
  if(!text.trim() || text.length>160 || /[@:/0-9]/.test(text))return;
  const tokens:string[]=text.normalize('NFC').toLowerCase().match(/[\p{L}\p{M}]+/gu)??[];
  if(tokens.some(t=>negative.test(t)))return;
  const langs=(Object.keys(languages) as (keyof typeof languages)[])
    .filter(k=>languages[k].some(t=>tokens.includes(t)));
  if(langs.length>1)return;
  const terms=tokens.filter(t=>!langs.length || !languages[langs[0]].includes(t))
    .map(t=>Object.hasOwn(aliases,t)?aliases[t]:t);
  const hints=new Set(terms.map(t=>toolbarGoal(t)).filter(Boolean));
  if(langs.length)hints.add('Language');
  if(hints.size>1)return;
  if(langs.length)terms.push("language");
  const goal=infer(terms.join(" "));
  if(!goal || !targets.some(t=>t===goal.target) || (hints.size && !hints.has(goal.target)))return;
  return {target:goal.target as Goal,language:langs[0] as keyof typeof languages|undefined};
}

// Use a recorded prefix, never splice unrelated guides. Recheck the starting control
// against the current DOM. Playback checks subsequent targets as they appear.
export function proposals(text:string, url:URL, saved:Saved[], nodes:Element[]):Plan[]{
  const request=understand(text);
  if(!request)return [];
  const {target,language}=request;
  const end=language??target;
  const results:Plan[]=[];
  function add(steps:Label[],source:Plan['source']){
    if(!results.some(p=>p.steps.join('|')===steps.join('|')))results.push({steps,source});
  }
  const direct=resolveControl(end,nodes);
  if(direct.count>1)return [];
  if(direct.target)add([end],'Visible control');
  if(!direct.target && !language){
    const candidates:Label[]=[];
    for(const node of nodes){
      const action=identifyButton(node);
      if(!action)continue;
      const positive=action.replace(/^Disable · /,'Enable · ').replace(/^Close · /,'Open · ');
      if(toolbarGoal(positive)!==target)continue;
      const label=identifyButton(node,positive as Label);
      if(label===positive)candidates.push(label);
    }
    if(candidates.length>1)return [];
    if(candidates.length===1)add(candidates,'Visible control');
  }
  for(const item of saved){
    if(item.origin!==url.origin)continue;
    const last=item.buttons.findIndex(b=>b===end||toolbarGoal(b)===end);
    if(last<0)continue;
    const steps=item.buttons.slice(0,last+1);
    if(resolveControl(steps[0],nodes).target)add(steps,'Saved sequence');
  }
  if(url.origin==='http://127.0.0.1:4173' && url.pathname==='/practice'){
    const route:Label[]=language?['Language',language]:
      target==='Dark'||target==='Light'?['Settings','Appearance',target]:[];
    if(route.length && !direct.target){
      for(let i=route.length-2;i>=0;i--){
        const first=resolveControl(route[i],nodes);
        if(first.count>1)break;
        if(first.target){add(route.slice(i),'Practice template');break}
      }
    }
  }
  return results.sort((a,b)=>a.steps.length-b.steps.length).slice(0,4);
}
