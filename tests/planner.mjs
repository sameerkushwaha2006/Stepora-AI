import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {JSDOM} from 'jsdom';
const bundle=await build({entryPoints:['src/planner.ts'],bundle:true,write:false,format:'iife',globalName:'planner'});
const win=new JSDOM('<main></main>',{runScripts:'outside-only'}).window;
win.HTMLElement.prototype.getClientRects=()=>[{}];
const {proposals,understand}=win.eval(bundle.outputFiles[0].text+';planner');
const practice=new URL('http://127.0.0.1:4173/practice');
const other=new URL('https://example.org/');
const btn=text=>{const el=win.document.createElement('button');el.textContent=text;win.document.body.append(el);return el};
const settings=btn('Settings'),dark=btn('Dark'),language=btn('Language settings');
const saved=[{origin:other.origin,buttons:['Settings','Appearance','Night mode','Back']}];
const plans=(q,buttons,url=practice,items=[])=>JSON.parse(JSON.stringify(proposals(q,url,items,buttons)));
for(const q of ['dark mode kaise lagaye','nightmode','drak mode','डार्क मोड चालू करें','কালো থিম চাই']){
  assert.deepEqual(plans(q,[settings])[0]?.steps,['Settings','Appearance','Dark'],q);
}
for(const q of ['dark and light','dark mode nahi','dark mode off','night mode मत लगाओ','dark mode delete','unknown','submit payment','dark mode 1234','dark mode मदद','not dark mode','dark mode help','Hindi Bengali','mode']){
  assert.equal(understand(q),undefined,q);
}
assert.deepEqual(plans('language hindi',[language])[0].steps,['Language','Hindi']);
assert.deepEqual(plans('ভাষা বাংলা',[language])[0].steps,['Language','Bengali']);
assert.deepEqual(plans('dark',[settings],other),[]);
assert.deepEqual(plans('dark',[settings],other,saved)[0].steps,['Settings','Appearance','Night mode']);
assert.deepEqual(plans('dark',[settings],new URL('https://other.example/'),saved),[]);
assert.deepEqual(plans('dark',[dark,dark],other,saved),[]);
assert.deepEqual(plans('dark',[dark],other)[0].steps,['Dark']);
assert.deepEqual(plans('dark',[settings,settings]),[]);
assert.deepEqual(plans('dark',[btn('PRIVATE_NAME')],other),[]);
assert.deepEqual(plans('dark',[btn('Appearance')])[0].steps,['Appearance','Dark']);
const contrast=btn('High contrast');
contrast.setAttribute('role','switch');
contrast.setAttribute('aria-checked','true');
for(const q of ['turn on high contrast','हाई कॉन्ट्रास्ट','হাই কনট্রাস্ট']){
  assert.deepEqual(plans(q,[contrast],other)[0]?.steps,['Enable · High contrast'],q);
}
assert.deepEqual(plans('disable high contrast',[contrast],other),[]);
assert.deepEqual(plans('high contrast',[contrast,contrast],other),[]);
const advanced=btn('Advanced');
advanced.setAttribute('aria-controls','options');
advanced.setAttribute('aria-expanded','false');
advanced.insertAdjacentHTML('afterend','<div id="options" hidden></div>');
const route=['Open · Advanced','Enable · High contrast','Disable · High contrast'];
assert.deepEqual(plans('high contrast',[advanced],other,[{origin:other.origin,buttons:route}])[0]?.steps,route.slice(0,2));
assert.deepEqual(plans('high contrast',[advanced],other,[{origin:other.origin,buttons:[route[0],route[2]]}]),[]);
assert.deepEqual(plans('high contrast',[advanced],other),[]);
assert.deepEqual(plans('reduce motion',[btn('Reduced motion')],other),[]);
win.close();
console.log('PASS multilingual goals, corrections, exclusions, scope, saved prefixes and current view');
