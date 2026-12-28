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
const details=win.document.createElement('details');
details.innerHTML='<summary>Settings</summary><summary>Details</summary><p>PRIVATE_SECTION_TEXT</p>';
win.document.body.append(details);
const summary=details.firstChild;
assert.equal(identifyButton(summary),'Open · Settings');
assert.equal(identifyButton(summary.nextSibling),undefined);
assert.equal(resolveControl('Settings',[summary,b]).target,b);
assert.equal(resolveControl('Open · Settings',[summary,b]).target,summary);
details.open=true;
assert.equal(identifyButton(summary),'Close · Settings');
assert.equal(resolveControl('Open · Settings',[summary]).satisfied,true);
assert.equal(unpack({origin,version:1,buttons:['Open · Delete']},origin).length,0);
summary.innerHTML='<a href="/">Settings</a>';
assert.equal(identifyButton(summary),undefined);
summary.textContent='Settings';
form.append(details);
assert.equal(identifyButton(summary),undefined);
console.log('PASS section action labels, import restrictions and form exclusions');
const box=win.document.createElement('div');
win.document.body.append(box);
box.innerHTML='<button aria-expanded="false" aria-controls="adv">Advanced</button><div id="adv" hidden>PRIVATE_TEXT</div><button role="switch" aria-checked="false">High contrast</button>';
const [trigger,panel,toggle]=box.children;
assert.equal(identifyButton(trigger),'Open · Advanced');
trigger.setAttribute('aria-expanded','true');
assert.equal(identifyButton(trigger),undefined);
panel.hidden=false;
assert.equal(identifyButton(trigger),'Close · Advanced');
assert.equal(resolveControl('Open · Advanced',[trigger]).satisfied,true);
for(const [key,val] of [['aria-haspopup','menu'],['aria-controls','unknown'],['aria-controls','adv other'],['aria-expanded','mixed'],['role','tab']]){
  const clone=trigger.cloneNode(true);
  box.append(clone);clone.setAttribute(key,val);
  assert.equal(identifyButton(clone),undefined);
  clone.remove();
}
assert.equal(identifyButton(toggle),'Enable · High contrast');
toggle.setAttribute('aria-checked','true');
assert.equal(identifyButton(toggle),'Disable · High contrast');
assert.equal(resolveControl('Enable · High contrast',[toggle]).satisfied,true);
toggle.setAttribute('aria-checked','mixed');
assert.equal(identifyButton(toggle),undefined);
for(const name of ['Disable · Pay','Enable · PRIVATE_TEXT','Open · High contrast']){
  assert.deepEqual(unpack({version:1,origin,buttons:[name]},origin).length,0);
}
form.append(box);
assert.equal(identifyButton(trigger),undefined);
console.log('PASS custom disclosure references, visibility, switch states, restricted imports and forms');

const fixture=new JSDOM('<main></main>',{url:'https://en.wikipedia.org/wiki/Main_Page',runScripts:'outside-only'}).window;
fixture.HTMLElement.prototype.getClientRects=()=>[{}];
const pref=fixture.eval(bundle.outputFiles[0].text+';controls');
const doc=fixture.document;
doc.querySelector('main').innerHTML=`
<form id="text"><input type="radio" name="skin-client-pref-vector-feature-custom-font-size-group" id="t1" value="PRIVATE_TEXT" checked><label for="t1">Standard</label><input type="radio" name="skin-client-pref-vector-feature-custom-font-size-group" id="t2"><label for="t2">Small</label></form>
<form id="width"><input type="radio" name="skin-client-pref-vector-feature-limited-width-group" id="w1"><label for="w1">Standard</label></form>
<form id="color"><input type="radio" name="skin-client-pref-skin-theme-group" id="c1"><label for="c1">Dark</label></form>
<a href="/wiki/Help:Contents">Help page</a><a href="/wiki/Talk:Main_Page">Talk</a><a href="/wiki/Talk:Main_Page?action=edit">Talk</a>`;
const t=doc.querySelector('#t1'),w=doc.querySelector('#w1'),c=doc.querySelector('#c1');
const textLabel='Preference · Text · Standard',widthLabel='Preference · Width · Standard';
const nodes=()=>[...doc.querySelectorAll('input')];
assert.equal(pref.identifyButton(t),textLabel);
assert.equal(pref.identifyButton(w),widthLabel);
assert.equal(pref.identifyButton(c),'Preference · Color · Dark');
assert.equal(pref.resolveControl(textLabel,nodes()).target,t);
assert.equal(pref.resolveControl(textLabel,nodes()).satisfied,true);
assert.equal(pref.resolveControl(widthLabel,nodes()).satisfied,false);
doc.querySelector('#text').append(t,t.labels[0]);
assert.equal(pref.resolveControl(textLabel,nodes()).target,t);
t.labels[0].textContent='Renamed';
assert.equal(pref.resolveControl(textLabel,nodes()).target,null);
t.labels[0].textContent='Standard';
const copy=doc.querySelector('#text').cloneNode(true);
copy.querySelector('#t1').id='dup';copy.querySelector('label[for=t1]').htmlFor='dup';
copy.querySelector('#t2').id='dup2';copy.querySelector('label[for=t2]').htmlFor='dup2';
doc.body.append(copy);
assert.equal(pref.resolveControl(textLabel,nodes()).count,2);
copy.remove();
t.disabled=true;
assert.equal(pref.resolveControl(textLabel,nodes()).target,null);
t.disabled=false;
t.form.setAttribute('action','/submit');
assert.equal(pref.identifyButton(t),undefined);
t.form.removeAttribute('action');
const secret=doc.createElement('input');secret.type='password';t.form.append(secret);
assert.equal(pref.identifyButton(t),undefined);secret.remove();
assert.equal(pref.unpack({version:1,origin:fixture.location.origin,buttons:['Preference · Text · PRIVATE_TEXT']},fixture.location.origin).length,0);
assert.deepEqual([...doc.querySelectorAll('a')].map(a=>pref.identifyButton(a)),['Link · Help page','Link · Talk',undefined]);
const unrelated=win.document.createElement('div');
unrelated.innerHTML=doc.querySelector('#width').outerHTML;win.document.body.append(unrelated);
assert.equal(identifyButton(unrelated.querySelector('input')),undefined);
console.log('PASS reviewed preference groups, selected state, moved/renamed/duplicate/missing controls, forms, origins and read-only Wiki links');
