import { JSDOM } from 'jsdom';
import { readFileSync } from 'node:fs';
import { build } from 'esbuild';
import assert from 'node:assert/strict';

// JSDOM has neither layout nor trusted user clicks. Adapt only this in-memory test bundle.
const code = readFileSync('src/guide.tsx','utf8').replace('!event.isTrusted || ', '');
const bundle = await build({stdin:{contents:code,loader:'tsx',resolveDir:process.cwd()},
  jsx:'automatic',bundle:true,write:false,define:{'process.env.NODE_ENV':'"production"'}});
const db = {};
const tick = () => new Promise(resolve=>setTimeout(resolve,40));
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
a.page.querySelector('#apply').click();
await tick();
a.page.querySelector('input').value='PRIVATE_SAMPLE';
await a.select('#district','Kolkata');
a.page.querySelector('#preview').click();
await tick();
assert.deepEqual(JSON.parse(JSON.stringify(db)),{'stepora.local.v1':{
  origin:'http://127.0.0.1:4173',version:1,steps:['Apply','District','Preview']
}});
a.win.close();
console.log('PASS origin, stop, recording and storage allowlist');
const b=await mount();
await b.press('Start guide');
b.page.querySelector('#apply').click();
await tick();
await b.select('#district','Howrah');
const current=()=>b.page.querySelector('[data-stepora-target]');
assert.equal(current().id,'preview');
await b.select('#layout','Moved');
assert.equal(current().id,'next-0');
for(const variant of ['Duplicate','Missing','Renamed']){
  await b.select('#layout',variant);
  assert.equal(current(),null);
  assert.equal(b.panel.querySelector('h2').textContent,'Guide paused');
}
await b.press('Confirm new label');
assert.equal(b.panel.querySelector('p').textContent,'Click “Review application” to check your details.');
await b.select('#layout','Original');
assert.equal(b.panel.querySelector('p').textContent,'Click Preview to check the application.');
await b.select('#layout','Renamed');
await b.press('Confirm new label');
current().click();
await tick();
assert.equal(b.panel.querySelector('h2').textContent,'Guide complete');
b.win.close();
const c=await mount();
await c.press('Delete local guide');
assert.deepEqual(db,{});
c.win.close();
console.log('PASS reloaded playback, moved, duplicate, missing, renamed, confirmation and deletion');
