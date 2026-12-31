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

const {wikiFixture,menuId}=await import('./wiki-fixture.mjs');
const wiki=new JSDOM(wikiFixture,{url:'https://en.wikipedia.org/wiki/Main_Page',runScripts:'outside-only'}).window;
wiki.HTMLElement.prototype.getClientRects=()=>[{}];
const wc=wiki.eval(bundle.outputFiles[0].text+';controls');
const wd=wiki.document;
const get=id=>wd.getElementById(id), main=get(menuId('main')), tools=get(menuId('tools'));
const setMenu=(input,on)=>{input.checked=on;input.setAttribute('aria-expanded',String(on));input.parentElement.querySelector('.vector-dropdown-content').style.visibility=on?'visible':'hidden'};
setMenu(main,false);setMenu(tools,false);
assert.equal(wc.resolveControl('Open · Main menu',[main,tools]).target,main);
assert.equal(wc.resolveControl('Open · Main menu',[main,tools]).satisfied,false);
setMenu(main,true);
assert.equal(wc.identifyButton(main),'Open · Main menu');
assert.equal(wc.resolveControl('Open · Main menu',[main,tools]).satisfied,true);
assert.equal(wc.resolveControl('Close · Main menu',[main,tools]).satisfied,false);
setMenu(main,false);
assert.equal(wc.identifyButton(main),'Close · Main menu');
assert.equal(wc.resolveControl('Close · Main menu',[main,tools]).satisfied,true);
setMenu(tools,true);
assert.equal(wc.resolveControl('Open · Tools',[main,tools]).satisfied,true);
const mainLabel=main.labels[0];
mainLabel.textContent='Unreviewed';assert.equal(wc.identifyButton(main),undefined);mainLabel.textContent='Main menu';
const duplicate=main.parentElement.cloneNode(true);wd.body.append(duplicate);
assert.equal(wc.resolveControl('Open · Main menu',[main,duplicate.querySelector('input')]).target,null);
duplicate.remove();
main.parentElement.style.visibility='hidden';assert.equal(wc.identifyButton(main),undefined);main.parentElement.style.visibility='visible';
main.parentElement.remove();assert.equal(wc.resolveControl('Open · Main menu',[tools]).target,null);
wd.body.prepend(main.parentElement);
const mainNew=get(menuId('main'));setMenu(mainNew,true);
const links=()=>[...wd.querySelectorAll('a[href]')];
const find=(label)=>links().find(a=>wc.identifyButton(a)===label);
for(const name of ['Main menu · Help','Main menu · Contents','Main menu · Contact us','Main menu · Current events','Main menu · Random article','Main menu · About Wikipedia','Main menu · Main page','Main page','Tools · What links here','Tools · Related changes','Tools · Permanent link','Tools · Page information','Tools · View history','Tools · View source','View history','View source','Read']){
  assert.ok(find('Link · '+name),name);
}
assert.equal(wc.resolveControl('Link · Help',links()).target,find('Link · Main menu · Help'));
const outside=wd.createElement('a');outside.href='/wiki/Wikipedia:Contents';outside.textContent='Contents';wd.body.append(outside);
assert.equal(wc.resolveControl('Link · Main menu · Contents',links()).target,find('Link · Main menu · Contents'));
assert.equal(wc.resolveControl('Link · Contents',links()).count,2);
outside.remove();
assert.equal(wc.resolveControl('Link · View history',links()).target,get('ca-history').firstElementChild);
assert.equal(wc.resolveControl('Link · Tools · View history',links()).target,get('ca-history-more').firstElementChild);
const hist=get('ca-history').firstElementChild;
const dup=hist.cloneNode(true);hist.after(dup);
assert.equal(wc.resolveControl('Link · View history',links()).count,2);
dup.remove();
for(const href of ['/w/index.php?title=PRIVATE_ARTICLE&action=delete','/w/index.php?title=PRIVATE_ARTICLE&action=history&token=PRIVATE','/w/index.php?title=PRIVATE_ARTICLE&action=history&action=edit','https://other.test/w/index.php?title=PRIVATE_ARTICLE&action=history','/w/index.php?title=Special:UserLogin&action=history']){
  hist.href=href;assert.equal(wc.identifyButton(hist),undefined,href);
}
hist.href='/w/index.php?title=PRIVATE_ARTICLE&action=history';
const source=get('ca-viewsource').firstElementChild;source.title='Edit this page';assert.equal(wc.identifyButton(source),undefined);
source.title='This page is protected.\nYou can view its source [alt-e]';assert.equal(wc.identifyButton(source),'Link · View source');source.textContent='Edit';assert.equal(wc.identifyButton(source),undefined);
assert.ok(!links().some(a=>a.textContent==='Upload file'&&wc.identifyButton(a)));
assert.equal(wc.identifyButton(wd.querySelector('form input')),undefined);
assert.equal(wc.identifyButton(wd.querySelector('form a')),undefined);
console.log('PASS Wiki menu state, moved/missing/duplicate/renamed controls, scoped navigation, query restrictions, rejected edit and form actions');

const semanticBundle=await build({entryPoints:['src/semantic.ts'],bundle:true,write:false,format:'iife',globalName:'semantic'});
const {targetLabel,matchSemantic,descriptor,isSearch}=win.eval(semanticBundle.outputFiles[0].text+';semantic');
function render(markup){
  win.document.body.innerHTML=markup;
  return [...win.document.querySelectorAll('button,a,input,select,summary')];
}
for(const html of [
  '<form><input type=password><input type=search></form>',
  '<form method=post><input type=checkbox aria-label=Display></form>',
  '<a href="https://foreign.example/">Docs</a>', '<a href="/quit?token=abc">Docs</a>',
  '<a href="/delete">Read</a>', '<button aria-label="Delete"><svg/></button>',
  '<button>Run workflow</button>', '<input type=search autocomplete="one-time-code">',
  '<input type=text aria-label=Search autocomplete=username>', '<button data-private>Feed</button>'
]){
  const nodes=render(html);
  for(const node of nodes)assert.equal(targetLabel(node,nodes),undefined,html);
}
const twins=render('<nav><button>Feed</button></nav><aside><button>Feed</button></aside>');
const scoped=targetLabel(twins[1],twins);
assert.ok(descriptor(scoped));
assert.equal(matchSemantic(scoped,twins.reverse()).target,twins[0]);
assert.equal(matchSemantic(scoped,twins.slice(1)).target,null);
const same=render('<button>Feed</button><button>Feed</button>');
assert.equal(targetLabel(same[0],same),undefined);
const dynamic=render('<button aria-expanded="false" aria-label="Topics"><svg></svg></button>');
const open=targetLabel(dynamic[0],dynamic);
assert.match(open,/^~Open:/);
const replacement=render('<button aria-label="Topics" aria-expanded="true"></button>');
assert.ok(matchSemantic(open,replacement).satisfied);
const search=render('<form role=search><input type=text value=HIDDEN></form>');
assert.ok(isSearch(search[0]));
const typed=targetLabel(search[0],search,'Type');
assert.match(typed,/^~Type:/);
assert.equal(unpack({version:1,origin,buttons:[open,typed]},origin).length,2);
assert.ok(!descriptor(typed+'HIDDEN'));
console.log('PASS generic controls, scope, replacement, search consent descriptor and protected actions');
const iconMenu=render('<button aria-label="Open navigation" aria-expanded="false"><svg/></button>');
const opening=targetLabel(iconMenu[0],iconMenu);
iconMenu[0].setAttribute('aria-label','Close navigation');
iconMenu[0].setAttribute('aria-expanded','true');
assert.ok(matchSemantic(opening,iconMenu).satisfied);
assert.match(targetLabel(iconMenu[0],iconMenu),/^~Close:/);
iconMenu[0].setAttribute('aria-label','Close a different panel');
assert.equal(matchSemantic(opening,iconMenu).target,null);
assert.equal(matchSemantic(opening,[]).target,null);
const languages=render('<a hreflang="fr" href="https://fr.example.test/doc">Français</a>');
assert.equal(targetLabel(languages[0],languages),undefined);
win.document.head.insertAdjacentHTML('beforeend','<link rel="alternate" hreflang="fr" href="https://fr.example.test/doc">');
assert.match(targetLabel(languages[0],languages),/^~Language:/);
languages[0].href='https://fr.example.test/logout';
assert.equal(targetLabel(languages[0],languages),undefined);
for(const path of ['/delete','/profile?action=delete','/login?token=abc','/payment/submit']){
  const [link]=render('<a href="'+path+'">Help</a>');
  assert.equal(identifyButton(link),undefined);
  assert.equal(targetLabel(link,[link]),undefined);
}
console.log('PASS changing menu state, renamed and missing targets, alternate language boundary and unsafe legacy routes');

for(const query of ['?hl=de','?locale=en-US','?language=zh-Hant']){
  const nodes=render('<a href="/stories'+query+'">Journal</a>');
  const id=targetLabel(nodes[0],nodes);
  assert.match(id,/^Link · ~Follow:/);
  assert.equal(matchSemantic(id,nodes).target,nodes[0]);
  assert.equal(id.includes(query),false);
}
for(const query of ['?hl=de&hl=it','?hl=private@example.org','?hl=en&token=t','?locale=../../delete']){
  const nodes=render('<a href="/stories'+query+'">Journal</a>');
  assert.equal(targetLabel(nodes[0],nodes),undefined);
}
const queryFields=[
  '<form action="/results"><input name=q type=text aria-label="Find"></form>',
  '<form method=get action="/find"><input type=text name=query role=combobox aria-autocomplete=list></form>'
];
for(const markup of queryFields){
  const nodes=render(markup);
  const id=targetLabel(nodes[0],nodes,'Type');
  assert.match(id,/^~Type:/);
  nodes[0].value='PRIVATE_TYPED_TEXT';
  assert.equal(targetLabel(nodes[0],nodes,'Type'),id);
}
for(const html of [
  '<form method=post action="/search"><input type=text name=q></form>',
  '<form action="/search"><input type=text name=q><input type=password></form>',
  '<form action="https://other.example/search"><input type=text name=q></form>',
  '<form action="/search"><input type=text name=q autocomplete="one-time-code"></form>',
  '<form action="/profile"><input type=text name=q placeholder="Search"></form>',
  '<form action="/search"><input type=text name=q><input type=email></form>'
]){
  const nodes=render(html);
  assert.equal(targetLabel(nodes[0],nodes,'Type'),undefined,html);
}
console.log('PASS localized destinations, query markers, private, foreign and mixed form exclusions');
for(const [path,allowed] of [
  ['/docs/6.0/getting-started/install/',true],
  ['/action/install/',false],['/docs/delete/install/',false],
  ['/docs/chapter/install/?action=run',false]
]){
  const nodes=render('<a href="'+path+'">Docs</a>');
  assert.equal(!!targetLabel(nodes[0],nodes),allowed,path);
}
const external=render('<form id=search-form action="https://provider.example/find"><input type=text name=q><button>Search</button></form>');
assert.match(targetLabel(external[0],external,'Focus'),/^~Focus:/);
assert.equal(targetLabel(external[1],external),undefined);
external[0].form.method='post';
assert.equal(targetLabel(external[0],external,'Type'),undefined);
win.HTMLElement.prototype.getBoundingClientRect=()=>({width:40,height:40});
for(const [href,allowed] of [['javascript:void(0)',true],['javascript:deleteAccount()',false],['/delete',false]]){
  const nodes=render('<nav><a style="cursor:pointer" href="'+href+'"><i class="icon-menu">&#xf012;</i></a></nav>');
  const label=targetLabel(nodes[0],nodes);
  assert.equal(!!label,allowed,href);
  if(label){
    assert.equal(matchSemantic(label,nodes).target,nodes[0]);
    nodes[0].firstChild.className='icon-close';
    assert.equal(matchSemantic(label,nodes).target,null);
  }
}
render('<header><locale-menu></locale-menu></header><footer><locale-menu></locale-menu></footer>');
const menus=[...win.document.querySelectorAll('locale-menu')].map(host=>{
  const root=host.attachShadow({mode:'open'});
  root.innerHTML='<button aria-haspopup=true>Language</button>';
  return root.firstChild;
});
const headerId=targetLabel(menus[0],menus);
assert.ok(headerId);
assert.equal(matchSemantic(headerId,menus.reverse()).target,menus[1]);
console.log('PASS shadow menu scopes, icon changes, delegated search and documentation navigation');
for(const button of menus){
  button.getRootNode().host.setAttribute('aria-label','Select a display language');
  button.setAttribute('aria-controls','locale-menu');
}
const picker=targetLabel(menus[1],menus);
assert.ok(picker);
menus.forEach(button=>button.textContent='Deutsch');
assert.equal(matchSemantic(picker,menus).target,menus[1]);
menus[1].textContent='Delete';
assert.equal(matchSemantic(picker,menus).target,null);
menus[1].textContent='Deutsch';
menus[1].setAttribute('aria-controls','font-menu');
assert.equal(matchSemantic(picker,menus).target,null);
for(const markup of ['<input type=text aria-label=Search>','<input placeholder=Search>',
  '<div role=searchbox tabindex=0></div>','<div contenteditable=true role=textbox aria-label="Search messages"></div>',
  '<input role=combobox aria-label="Search topics">']){
  render(markup);
  const node=win.document.body.firstChild;
  for(const op of ['Type','Focus']){
    const id=targetLabel(node,[node],op);
    assert.ok(descriptor(id),markup);
    assert.equal(matchSemantic(id,[node]).target,node);
  }
}
for(const markup of ['<textarea>PRIVATE_BODY</textarea>','<input type=text>',
  '<div role=textbox contenteditable=true><p>PRIVATE_BODY</p></div>']){
  render(markup);
  const node=win.document.body.firstChild;
  const id=targetLabel(node,[node],'Field');
  assert.ok(descriptor(id));
  assert.equal(targetLabel(node,[node],'Type'),undefined);
  node.textContent='Different';
  assert.equal(targetLabel(node,[node],'Field'),id);
}
for(const markup of ['<input type=password role=searchbox>', '<textarea data-private></textarea>',
  '<input id=otp>', '<input autocomplete=username>', '<input type=email role=textbox>',
  '<div contenteditable=true data-sensitive></div>', '<input readonly>', '<input disabled>',
  '<input type=text aria-label="Credit card">']){
  render(markup);
  const node=win.document.body.firstChild;
  for(const op of ['Type','Focus','Field'])assert.equal(targetLabel(node,[node],op),undefined,markup);
}
console.log('PASS text field focus markers, contextual search and sensitive exclusions');
const iconOnly=render('<button><svg aria-label="Open search"></svg></button>');
assert.match(targetLabel(iconOnly[0],iconOnly),/^~Press:/);
iconOnly[0].querySelector('svg').setAttribute('aria-label','Send');
assert.equal(targetLabel(iconOnly[0],iconOnly),undefined);
const overlay=render('<div role=button><form role=search><input type=search autocomplete=off></form></div>');
assert.match(targetLabel(overlay[0],overlay,'Focus'),/^~Focus:/);
assert.match(targetLabel(overlay[0],overlay,'Type'),/^~Type:/);
const fragment=render('<a href="#" role="button"><span>Courses</span></a><a href="/courses">Courses</a>');
const press=targetLabel(fragment[0],fragment);
assert.match(press,/^~Press:/);
assert.equal(matchSemantic(press,fragment).target,fragment[0]);
fragment[0].setAttribute('aria-expanded','false');
const disclosure=targetLabel(fragment[0],fragment);
assert.match(disclosure,/^~Open:/);
fragment[0].setAttribute('aria-expanded','true');
assert.equal(matchSemantic(disclosure,fragment).satisfied,true);
for(const attrs of ['target=_blank','download','data-action=delete','title="Transfer"','data-method=POST']){
  const nodes=render('<a role=button href="#" '+attrs+'>Courses</a>');
  assert.equal(targetLabel(nodes[0],nodes),undefined);
}
const bars=render('<input placeholder="Search..."><input placeholder="Filter...">');
for(const op of ['Focus','Type']){
  const searchId=targetLabel(bars[0],bars,op),filterId=targetLabel(bars[1],bars,op);
  assert.ok(searchId&&filterId&&filterId!==searchId);
  assert.equal(matchSemantic(filterId,bars).target,bars[1]);
  assert.equal(matchSemantic(filterId,[bars[0]]).target,null);
}
console.log('PASS fragment menu buttons, state transitions and independent filter/search identities');
render('<div class="catalog-grid"><div class="topic-card" style="cursor:pointer"><h4>Geometry</h4></div></div>');
const tile=win.document.querySelector('.topic-card');
const tileId=targetLabel(tile,[tile]);
assert.match(tileId,/^~Card:/);
assert.ok(!tileId.includes('Geometry'));
const clone=tile.cloneNode(true);
tile.after(clone);
assert.equal(matchSemantic(tileId,[tile,clone]).target,null);
clone.remove();
assert.equal(matchSemantic(tileId,[]).target,null);
assert.equal(matchSemantic(tileId,[tile]).target,tile);
tile.firstChild.textContent='Other';
assert.equal(matchSemantic(tileId,[tile]).target,null);
tile.firstChild.textContent='Delete';
assert.equal(targetLabel(tile,[tile]),undefined);
tile.firstChild.textContent='Geometry';
for(const attr of ['https://other.example/','/delete','javascript:alert(1)']){
  tile.setAttribute('data-url',attr);
  assert.equal(targetLabel(tile,[tile]),undefined);
}
tile.removeAttribute('data-url');
tile.innerHTML+='<textarea>PRIVATE</textarea>';
assert.equal(targetLabel(tile,[tile]),undefined);
console.log('PASS bounded card matching, ambiguous and missing targets, private fields and unsafe destinations');

render('<iframe src="/demo"></iframe>');
const embedded=win.document.querySelector('iframe'),innerDoc=embedded.contentDocument;
innerDoc.open();
innerDoc.write('<h3 role="tab" aria-expanded="false" aria-controls="detail">Section 2</h3><div id="detail"></div>');
innerDoc.close();
const heading=innerDoc.querySelector('h3');
heading.getClientRects=()=>[{}];
const sectionId=targetLabel(heading,[heading]);
assert.match(sectionId,/^~Open:/);
heading.setAttribute('aria-expanded','true');
assert.equal(matchSemantic(sectionId,[heading]).satisfied,true);
assert.match(targetLabel(heading,[heading]),/^~Close:/);
embedded.setAttribute('sandbox','');
assert.equal(matchSemantic(sectionId,[heading]).target,null);
console.log('PASS embedded disclosure open, close, state check and sandbox exclusion');

const {optionList}=win.eval(semanticBundle.outputFiles[0].text+';semantic');
const combos=render(`
  <input role="combobox" aria-autocomplete="list" id="_R_12a_" aria-expanded="true" aria-controls="choices">
  <input role="combobox" aria-autocomplete="list" id="another">
  <ul role="listbox" id="choices"><li role="option">FIRST_CHOICE</li></ul>`);
const options=win.document.querySelector('ul'),choice=options.firstElementChild;
const fieldId=targetLabel(combos[0],combos,'Field');
assert.match(fieldId,/^~Field:/);
assert.equal(matchSemantic(fieldId,[...combos].reverse()).target,combos[0]);
assert.equal(optionList(choice),options);
const pickId=targetLabel(options,[...combos,options],'Pick');
assert.match(pickId,/^~Pick:[a-f0-9]{16}$/);
assert.equal(descriptor(pickId),true);
choice.textContent='OTHER_CHOICE';
combos[0].value='MY_QUERY';
assert.equal(targetLabel(options,[options],'Pick'),pickId);
assert.equal(matchSemantic(pickId,[options]).target,options);
choice.textContent='Delete account';
assert.equal(optionList(choice),undefined);
choice.textContent='Option';
combos[1].setAttribute('aria-controls','choices');
assert.equal(optionList(choice),undefined);
combos[1].removeAttribute('aria-controls');
combos[0].setAttribute('aria-label','Search messages');
assert.equal(optionList(choice),undefined);
combos[0].removeAttribute('aria-label');
combos[1].id=combos[0].id;
assert.equal(targetLabel(combos[0],combos,'Field'),undefined);
assert.equal(matchSemantic(fieldId,combos).target,null);
assert.equal(optionList(choice),undefined);
console.log('PASS scoped combobox reorder, ambiguous owners, search and private choice exclusion');

const [plus,minus]=render('<a href="#" class="icon-button" aria-label="Zoom In"><i></i></a><a href="#" class="icon-button" aria-label="Zoom Out"><i></i></a>');
const zoomId=targetLabel(plus,[plus,minus]);
assert.match(zoomId,/^~Press:/);
assert.equal(matchSemantic(zoomId,[minus,plus]).target,plus);
for(const attr of ['download','ping','data-method','target']){
  plus.setAttribute(attr,'x');
  assert.equal(matchSemantic(zoomId,[plus]).target,null);
  plus.removeAttribute(attr);
}
plus.href='https://other.example/';
assert.equal(matchSemantic(zoomId,[plus]).target,null);
console.log('PASS zoom direction, modified anchors and foreign links');

const filterMarkup='<button type="button" aria-pressed="false" aria-haspopup="listbox" aria-label="Industry filter"><span>Industry</span><svg></svg></button>';
const [pill]=render(filterMarkup);
const pillId=targetLabel(pill,[pill]);
assert.match(pillId,/^~Press:/);
assert.equal(matchSemantic(pillId,[]).target,null);
const [otherPill,movedPill]=render('<button>Recent</button>'+filterMarkup);
assert.equal(matchSemantic(pillId,[otherPill,movedPill]).target,movedPill);
otherPill.replaceWith(pill);
assert.equal(matchSemantic(pillId,[pill,movedPill]).target,null);
movedPill.setAttribute('aria-label','Occupation filter');
assert.equal(matchSemantic(pillId,[movedPill]).target,null);
movedPill.setAttribute('aria-expanded','false');
assert.match(targetLabel(movedPill,[movedPill]),/^~Open:/);
movedPill.setAttribute('aria-label','Industry filter. '+ 'Options '.repeat(12)+'Delete account');
assert.equal(targetLabel(movedPill,[movedPill]),undefined);
for(const markup of ['<form>'+filterMarkup+'</form>',filterMarkup.replace('type="button"','type="submit"')]){
  const [blockedPill]=render(markup);
  assert.equal(targetLabel(blockedPill,[blockedPill]),undefined);
}
const [ordinaryToggle]=render('<button aria-pressed="false">Contrast</button>');
assert.match(targetLabel(ordinaryToggle,[ordinaryToggle]),/^~Check:/);
console.log('PASS FILTER popup state, moved, missing, duplicate, unsafe and ordinary toggle');
const formPill='<button type="button" aria-label="Company filter" aria-expanded="false">Company</button>';
const [safeFilter]=render('<form method="get" action="/results">'+formPill+'</form>');
assert.match(targetLabel(safeFilter,[safeFilter]),/^~Open:/);
for(const html of ['<form method="post">','<form action="https://other.example">','<form><input type=password>','<form><input autocomplete="one-time-code">']){
  render(html+formPill+'</form>');
  const denied=win.document.querySelector('button');
  assert.equal(targetLabel(denied,[denied]),undefined);
}

for(const op of ['Focus','Type']){
  const pair=render('<input type=search aria-label="Search jobs"><input type=search aria-label="Search cities">');
  const job=targetLabel(pair[0],pair,op);
  assert.ok(job&&job!==targetLabel(pair[1],pair,op));
  pair[0].value='CANARY_QUERY';
  assert.equal(targetLabel(pair[0],pair,op),job);
  assert.equal(matchSemantic(job,[pair[1],pair[0]]).target,pair[0]);
  assert.equal(matchSemantic(job,[pair[1]]).target,null);
  pair[1].setAttribute('aria-label','Search jobs');
  assert.equal(matchSemantic(job,pair).target,null);
  pair[0].setAttribute('aria-label','Search people');
  assert.equal(matchSemantic(job,[pair[0]]).target,null);
}
for(const html of [
  '<label>Verification code <input type=text></label>',
  '<label for="a"><span>OTP</span></label><input type=search id="a">',
  '<span id="b">Passcode</span><input aria-labelledby="b" type=search>',
  '<label for="c">One-time password</label><textarea id="c"></textarea>'
]){
  render(html);
  const field=win.document.querySelector('input,textarea');
  for(const op of ['Field','Focus','Type'])assert.equal(targetLabel(field,[field],op),undefined);
}
console.log('PASS EDGE field identity independent of value and protected label variants');

{
  const original=render('<section aria-label="Products"><button>Browse topics</button></section>');
  const label=targetLabel(original[0],original);
  assert.ok(descriptor(label));
  const moved=render('<section aria-labelledby="heading"><h2 id="heading">Products</h2><div><button>Browse topics</button></div></section>');
  assert.equal(matchSemantic(label,moved).target,moved[0]);
  for(const html of [
    '', '<button>Browse topics</button>',
    '<section aria-label="Locations"><button>Browse topics</button></section>',
    '<section aria-label="Products"><button>Browse categories</button></section>',
    '<section aria-label="Products"><button>Browse topics</button><button>Browse topics</button></section>'
  ])assert.equal(matchSemantic(label,render(html)).target,null);
}

{
  const make=(name,extra='')=>render('<form><input aria-label="First Name"><input aria-label="Last Name"><input type=email aria-label="'+name+'">'+extra+'</form>');
  const initial=make('Email');
  const label=targetLabel(initial[2],initial);
  assert.ok(descriptor(label));
  assert.equal(targetLabel(initial[2],initial,'Type'),undefined);
  const moved=make('Email').reverse();
  assert.equal(matchSemantic(label,moved).target,moved[0]);
  assert.equal(matchSemantic(label,[]).target,null);
  assert.equal(matchSemantic(label,make('Other')).target,null);
  for(const extra of ['<input aria-label="Email" type=email>','<input type=password>','<input autocomplete="one-time-code">']){
    assert.equal(matchSemantic(label,make('Email',extra)).target,null);
  }
  for(const tail of ['?author=delete','?author=person&action=send','?author=user%40example.org','?author=a&author=b']){
    const links=render('<nav><a href="/items'+tail+'">Agents</a></nav>');
    assert.equal(targetLabel(links[0],links),undefined);
  }
}

{
  const tracking='lipi='+encodeURIComponent('urn:li:page:d_flagship3_feed;CANARY+PAGE/0001==');
  const anchor=(query,title='Network',path='/network/')=>'<a href="'+path+'?'+query+'">'+title+'</a>';
  const links=render('<nav>'+anchor(tracking+'&tab=grow')+'</nav>');
  const step=targetLabel(links[0],links);
  assert.match(step,/^Link · ~Follow:/);
  for(const query of ['tab=grow','tab=grow&'+tracking.replace('0001','0002')]){
    const moved=render('<header><ul><li>'+anchor(query)+'</li></ul></header>');
    assert.equal(matchSemantic(step,moved).target,moved[0]);
  }
  for(const markup of ['',anchor('tab=grow','People'),anchor('tab=grow','Network','/other/'),
    anchor('tab=other'),anchor('tab=grow')+anchor(tracking+'&tab=grow')]){
    assert.equal(matchSemantic(step,render('<nav>'+markup+'</nav>')).target,null);
  }
  for(const bad of [anchor(tracking+'&'+tracking),anchor(tracking+'&token=sample'),
    anchor('lipi=arbitrary'),anchor(tracking+'&redirect=external'),anchor(tracking,'Network','/delete/'),
    anchor(tracking,'Network','https://elsewhere.test/network/'),anchor(tracking.replace('CANARY','delete%3F'))]){
    const candidates=render('<nav>'+bad+'</nav>');
    assert.equal(targetLabel(candidates[0],candidates),undefined);
  }
  const outside=render(anchor(tracking));
  assert.equal(targetLabel(outside[0],outside),undefined);
  console.log('PASS tracking metadata rotation, destination changes, duplicates and exclusions');
}
