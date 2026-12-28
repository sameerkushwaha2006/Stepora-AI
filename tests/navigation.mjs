import {build} from 'esbuild';
import {JSDOM} from 'jsdom';
import assert from 'node:assert/strict';
const bundle=await build({entryPoints:['src/controls.ts'],bundle:true,write:false,format:'iife',globalName:'controls'});
const win=new JSDOM('<button>Settings</button><a href="/preferences">Settings</a>',{url:'https://example.test/',runScripts:'outside-only'}).window;
win.HTMLElement.prototype.getClientRects=()=>[{}];
const {identifyButton,resolveControl,unpack}=win.eval(bundle.outputFiles[0].text+';controls');
const a=win.document.querySelector('a'),b=win.document.querySelector('button');
assert.equal(resolveControl('Settings',[a,b]).target,b);
assert.equal(resolveControl('Link · Settings',[a,b]).target,a);
assert.equal(resolveControl('Link · Settings',[b]).target,null);
for(const attrs of ['href="https://other.example/"','href="mailto:test@example.org"','href="/test" download','href="/test" target="_blank"','href="/test" ping="/track"','href="/test" role="button"','href="/test" aria-label="Search"']){
  const area=win.document.createElement('section');
  area.innerHTML='<a '+attrs+'>Settings</a>';
  win.document.body.append(area);
  assert.equal(identifyButton(area.firstChild),undefined,attrs);
}
const form=win.document.createElement('form');
win.document.body.append(form);
form.append(a);
assert.equal(identifyButton(a),undefined);
const origin=win.location.origin;
for(const name of ['Link · Pay','Link · Delete','Link · https://example.test','Link · PRIVATE_LINK']){
  assert.equal(unpack({origin,version:1,buttons:[name]},origin).length,0);
}
console.log('PASS link and button isolation, destination restrictions and imported link labels');
