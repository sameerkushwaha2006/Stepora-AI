import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {JSDOM} from 'jsdom';

// Exercise precisely the same inferred candidates as the live recorder,
// including nested icons and duplicate handling. Layout is mocked only here.
const bundle=await build({stdin:{contents:`
  export {pageControls,clickedControl} from './componentControls';
  export {targetLabel,matchSemantic,display,descriptor,nameOf} from './semantic';
`,resolveDir:process.cwd()+'/src'},bundle:true,write:false,format:'iife',globalName:'test'});
const win=new JSDOM('<body></body>',{url:'https://example.test/docs',runScripts:'outside-only'}).window;
win.HTMLElement.prototype.getClientRects=function(){return this.closest('[hidden]')?[]:[{}]};
win.HTMLElement.prototype.getBoundingClientRect=function(){return {width:this.classList.contains('accordionHeading')?928:120,height:30}};
const {pageControls,clickedControl,targetLabel,matchSemantic,display,descriptor}=win.eval(bundle.outputFiles[0].text+';test');
const d=win.document;
d.body.innerHTML=`
<div class="header-shell"><div class="notification-container" style="cursor:pointer"><div class="notification-bell-icon" style="cursor:pointer"></div><span class="badge">24</span></div>
<div class="notification-list"><div class="notification-item" style="cursor:pointer">Meeting reminder</div></div>
<span class="toggle-icon" style="cursor:pointer"><img alt="search icon"></span>
<span class="nav-control" style="cursor:pointer"><div>Topics<span style="position:absolute">New</span></div><i class="down-chevron"></i></span></div>
<div class="sideBar"><div class="dropdownHeading" style="cursor:pointer"><span>Fundamentals</span><i></i></div>
<div class="accordionHeading"><span>Advanced topics</span><i></i></div>
<div class="dropdownHeading" style="cursor:pointer" data-private>Personal content</div>
<div class="dropdownHeading" style="cursor:pointer">Delete project</div>
<div class="dropdownHeading" style="cursor:pointer" data-action="submit">Read more</div>
<div class="dropdownHeading" style="cursor:pointer"><input type=password></div>
<div class="dropdownHeading" style="cursor:pointer"><a href="/docs">Read docs</a></div>
<div style="cursor:pointer">Ordinary content</div></div>
<button aria-label="Search"><svg><path/></svg></button><i id="panel"></i>`;
const panel=d.querySelector('#panel');
const nodes=()=>pageControls(panel);
const query=s=>d.querySelector(s);
const clickOn=el=>clickedControl({composedPath:()=>{const p=[];for(let n=el;n;n=n.parentNode)p.push(n);return p}},panel);
const targets=['.notification-container','.toggle-icon','.nav-control','.sideBar .dropdownHeading','.sideBar .accordionHeading'].map(query);
for(const [i,t] of targets.entries()){
  const child=t.firstElementChild;
  assert.equal(clickOn(child),t,'nested target '+i);
  const label=targetLabel(t,nodes());
  assert.ok(descriptor(label),t.outerHTML);
  assert.match(label,/^~Activate:/);
  assert.equal(matchSemantic(label,nodes()).target,t);
}
assert.equal(clickOn(query('button path')),query('button'));
query('button svg').setAttribute('role','button');
assert.equal(clickOn(query('button path')),query('button'));
assert.equal(targetLabel(query('.notification-item'),nodes()),undefined);
assert.ok(targetLabel(query('.accordionHeading'),nodes()),'viewport-width disclosure');
const bell=targetLabel(targets[0],nodes());
targets[0].querySelector('.badge').textContent='99';
assert.equal(targetLabel(targets[0],nodes()),bell);
const dropdown=targets[3],saved=targetLabel(dropdown,nodes());
const replacement=dropdown.cloneNode(true);dropdown.remove();query('.sideBar').append(replacement);
assert.equal(matchSemantic(saved,nodes()).target,replacement);
const duplicate=replacement.cloneNode(true);query('.sideBar').append(duplicate);
assert.equal(matchSemantic(saved,nodes()).target,null);duplicate.remove();
replacement.querySelector('span').textContent='Changed topic';
assert.equal(matchSemantic(saved,nodes()).target,null);replacement.remove();
assert.equal(matchSemantic(saved,nodes()).target,null);
for(const t of d.querySelectorAll('.sideBar [data-private],.sideBar [data-action],.sideBar div:has(input),.sideBar div:has(a),.sideBar div:last-child')){
  assert.equal(targetLabel(t,nodes()),undefined,t.outerHTML);
}
assert.ok(!JSON.stringify([bell,saved]).includes('Fundamentals'));
assert.equal(display(bell),'Activate control');
win.close();
console.log('PASS GENERIC nested glyphs, public navigation headings, volatile badges, moved, renamed, duplicate, missing and private controls');
