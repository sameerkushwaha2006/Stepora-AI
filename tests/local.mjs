import { JSDOM } from 'jsdom';
import { readFileSync } from 'node:fs';
import { build } from 'esbuild';
import assert from 'node:assert/strict';
const demoRules=JSON.parse(readFileSync("dist/manifest.json","utf8")).content_scripts.filter(rule=>rule.js.includes("guide.js"));
assert.equal(demoRules.length,1);
assert.deepEqual(demoRules[0].matches,["http://127.0.0.1/*"]);
assert.deepEqual(demoRules[0].include_globs,["http://127.0.0.1:4173/*"]);

// JSDOM has neither layout nor trusted user clicks. Adapt only this in-memory test bundle.
const code = readFileSync('src/guide.tsx','utf8').replace('!event.isTrusted || ', '');
const bundle = await build({stdin:{contents:code,loader:'tsx',resolveDir:process.cwd()+'/src'},
  jsx:'automatic',bundle:true,write:false,define:{'process.env.NODE_ENV':'"production"'}});
const db = {};
const tick = () => new Promise(resolve=>setTimeout(resolve,70));
async function until(check) {
  for(let i=0; i<25; i++) {
    if(check()) return;
    await tick();
  }
  assert.ok(check(), 'Timed out waiting for '+check);
}
async function mount(url='http://127.0.0.1:4173/') {
  const win = new JSDOM(readFileSync('demo/index.html','utf8'),{url,runScripts:'dangerously'}).window;
  win.HTMLElement.prototype.getClientRects = function(){return this.closest('[hidden]')?[]:[{}]};
  win.HTMLElement.prototype.scrollIntoView = ()=>{};
  win.chrome = {storage:{local:{
    get:async()=>structuredClone(db),set:async v=>Object.assign(db,structuredClone(v)),
    remove:async k=>delete db[k]
  }}};
  win.eval(bundle.outputFiles[0].text);
  await tick();
  const page = win.document;
  const panel = page.body.lastElementChild.shadowRoot;
  if(panel)await until(()=>panel.querySelector('aside'));
  const press = async text=>{
    const button = [...panel.querySelectorAll('button')].find(b=>b.textContent===text);
    assert.ok(button,text+' missing: '+panel.querySelector('aside').textContent);
    button.click(); await tick();
  };
  const select = async (id,value)=>{
    const el = page.querySelector(id);
    el.value=value;
    el.dispatchEvent(new win.Event('change',{bubbles:true}));
    await tick();
  };
  return {win,page,panel,press,select};
}
const foreign = await mount('http://127.0.0.1:4174/');
assert.equal(foreign.panel,null);
foreign.win.close();
const a = await mount();
await a.press('Record walkthrough');
await a.press('Stop');
assert.deepEqual(db,{});
await a.press('Record walkthrough');
await until(()=>a.page.querySelector('#apply[data-stepora-target]'));
a.page.querySelector('#apply').click();
await tick();
a.page.querySelector('input').value='PRIVATE_SAMPLE';
await a.select('#district','Kolkata');
await until(()=>a.page.querySelector('#preview[data-stepora-target]'));
a.page.querySelector('#preview').click();
await until(()=>db['stepora.recent']);
assert.deepEqual(JSON.parse(JSON.stringify(db)),{
  'stepora.recent':'stepora.local.v1.Apply.District.Preview',
  'stepora.local.v1.Apply.District.Preview':{
  origin:'http://127.0.0.1:4173',version:1,steps:['Apply','District','Preview']
}});
a.win.close();
console.log('PASS origin, stop, recording and storage allowlist');
const b=await mount();
await b.press('Start guide');
await until(()=>b.page.querySelector('#apply[data-stepora-target]'));
b.page.querySelector('#apply').click();
await tick();
await b.select('#district','Howrah');
const current=()=>b.page.querySelector('[data-stepora-target]');
await until(()=>current()?.id==='preview');
await b.select('#layout','Moved');
await until(()=>current()?.id==='next-0');
for(const variant of ['Duplicate','Missing','Renamed']){
  await b.select('#layout',variant);
  await until(()=>b.panel.querySelector('h2').textContent==='Guide paused');
  assert.equal(current(),null);
  assert.equal(b.panel.querySelector('h2').textContent,'Guide paused');
}
await until(()=>b.panel.querySelector('button').textContent==='Confirm new label');
await b.press('Confirm new label');
await until(()=>current()?.textContent==='Review application');
assert.equal(b.panel.querySelector('p').textContent,'Click “Review application” to check your details.');
await b.select('#layout','Original');
await until(()=>current()?.textContent==='Preview' && b.panel.querySelector('p').textContent.includes('Click Preview'));
assert.equal(b.panel.querySelector('p').textContent,'Click Preview to check the application.');
await b.select('#layout','Renamed');
await until(()=>b.panel.querySelector('button').textContent==='Confirm new label');
await b.press('Confirm new label');
await until(()=>current()?.textContent==='Review application');
await b.select('#district','');
assert.equal(current()?.id,'district','Cleared district must regain focus before preview');
await b.select('#district','Kolkata');
await until(()=>b.panel.querySelector('button').textContent==='Confirm new label');
assert.equal(current(),null);
await b.press('Confirm new label');
await until(()=>current()?.textContent==='Review application');
current().click();
await tick();
assert.equal(b.panel.querySelector('h2').textContent,'Guide complete');
b.win.close();
const c=await mount();
await c.press('Delete local guide');
await c.press('Confirm delete');
assert.deepEqual(db,{});
c.win.close();
console.log('PASS reloaded playback, moved, duplicate, missing, renamed, confirmation and deletion');
const d=await mount();
await d.press('Record walkthrough');
await until(()=>d.page.querySelector('#apply[data-stepora-target]'));
d.page.querySelector('#apply').click();
await until(()=>d.page.querySelector('#district[data-stepora-target]'));
d.page.querySelector('#form').insertAdjacentHTML('beforeend','<input type="password" value="PRIVATE"><input autocomplete="one-time-code" value="123456"><input type="file">');
await d.select('#year','First');
await d.select('#programme','Arts');
await d.select('#year','Second');
await d.select('#district','Howrah');
await until(()=>d.page.querySelector('#preview[data-stepora-target]'));
d.page.querySelector('#preview').click();
await until(()=>db['stepora.recent']);
assert.deepEqual(JSON.parse(JSON.stringify(db)),{
  'stepora.recent':'stepora.local.v1.Apply.Year.Programme.District.Preview',
  'stepora.local.v1.Apply.Year.Programme.District.Preview':{
  origin:'http://127.0.0.1:4173',version:1,steps:['Apply','Year','Programme','District','Preview']
}});
d.win.close();
console.log('PASS optional steps, deduplication, sensitive input exclusion');
const old = {origin:'http://127.0.0.1:4173',version:1,steps:['Apply','District','Preview']};
db['stepora.local.v1']=old;
const e=await mount();
await until(()=>e.panel.querySelector('#saved')?.options.length===2);
await e.press('Edit steps');
await e.press('Cancel edit');
await e.press('Start guide');
await e.press('Voice off');
await until(()=>e.panel.querySelector('[role=status]'));
assert.match(e.panel.querySelector('[role=status]').textContent,/unavailable/);
await e.press('Voice on');
const spoken=[];
const engine = new e.win.EventTarget();
engine.getVoices=()=>[{localService:false,lang:'en-US'},{localService:true,lang:'en-IN'}];
engine.cancel=()=>{};
engine.speak=line=>spoken.push([line.voice.lang,line.text]);
e.win.speechSynthesis=engine;
e.win.SpeechSynthesisUtterance=class {constructor(text){this.text=text;}};
await e.press('Voice off');
await until(()=>spoken.length===1);
assert.deepEqual(spoken[0],['en-IN','Click Apply to open the form.']);
await e.press('Repeat');
await until(()=>spoken.length===2);
await e.press('Stop');
assert.deepEqual(db['stepora.local.v1'],old);
e.win.close();
console.log('PASS legacy library, edit cancel, local-only speech selection, repeat and unsupported fallback');

// Verify popup permission boundaries against a mocked active tab.
for(const [url,allowed] of [
  ['chrome://settings', false], ['file:///tmp/example',false],['http://example.test/',false],
  ['https://example.test/start',true], ['http://127.0.0.1:4173/',false],
  ['http://127.0.0.1:4173/practice',true]
]){
  const popup=new JSDOM(readFileSync('extension/popup.html','utf8'),{runScripts:'outside-only'}).window;
  let calls=0;
  popup.chrome={storage:{local:{get:async()=>({
    'stepora.buttons.v1:https://example.test':{version:1,origin:'https://example.test',buttons:['Language']},
    'stepora.buttons.v1:https://other.test':{version:1,origin:'https://other.test',buttons:['Help']}
  })}},tabs:{query:async()=>[{id:17,url}]},scripting:{executeScript:async options=>{
    assert.equal(options.target.tabId,17);assert.equal(options.files[0],'site.js');calls++;
  }}};
  popup.eval(readFileSync('dist/popup.js','utf8'));
  await tick();
  if(url.startsWith('https:')){
    assert.equal(popup.document.querySelector('#site').textContent,'example.test');
    assert.equal(popup.document.querySelector('#summary').textContent,'1 saved button guide');
  }
  assert.equal(popup.document.querySelector('#follow').checked,false);
  popup.document.querySelector('button').click();
  await tick();
  assert.equal(calls,Number(allowed),url);
  popup.close();
}
console.log('PASS popup activation boundaries');
