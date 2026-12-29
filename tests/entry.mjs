import { chromium } from 'playwright';
import { mkdtemp,cp,readFile,writeFile,rm } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';
// Headed Chrome, native shortcut for the extension action, no host permission overrides.
const dir=await mkdtemp(join(tmpdir(),'stepora-entry-'));
await cp('dist',dir,{recursive:true});
const file=join(dir,'manifest.json'),manifest=JSON.parse(await readFile(file,'utf8'));
assert.equal(manifest.host_permissions,undefined);
manifest.commands={_execute_action:{suggested_key:{default:'Ctrl+Shift+Y'}}};
await writeFile(file,JSON.stringify(manifest));
const ctx=await chromium.launchPersistentContext('',{channel:'chromium',headless:false,viewport:{width:1440,height:900},
 args:['--disable-extensions-except='+dir,'--load-extension='+dir,'--window-size=1500,1000']});
const worker=ctx.serviceWorkers()[0]??await ctx.waitForEvent('serviceworker');
const keys=(...names)=>execFileSync('python3',['-c',`
import ctypes as c, sys,time
x=c.CDLL("libX11.so.6")
t=c.CDLL("libXtst.so.6")
x.XOpenDisplay.restype=c.c_void_p
d=c.c_void_p(x.XOpenDisplay(None))
for name in sys.argv[1:]:
 codes=[x.XKeysymToKeycode(d,x.XStringToKeysym(k.encode())) for k in name.split('+')]
 for code in codes:t.XTestFakeKeyEvent(d,code,1,0)
 for code in reversed(codes):t.XTestFakeKeyEvent(d,code,0,0)
 x.XFlush(d)
 time.sleep(.16)
`,...names]);
const dashboard=await ctx.newPage();await dashboard.goto(new URL('dashboard.html',worker.url()).href);
import {cases,exercise} from './publicControls.mjs';
const sites=['https://developer.mozilla.org/en-US/','https://github.com/','https://en.wikipedia.org/wiki/JavaScript','https://playwright.dev/',...Object.keys(cases)];
let passed=0;
try{
for(const url of sites){
 const p=await ctx.newPage();p.setDefaultTimeout(8000);
 const panel=p.getByLabel('Stepora button guide',{exact:true});
 const click=name=>panel.getByRole('button',{name,exact:true}).click();
 try{
 const response=await p.goto(url,{waitUntil:'domcontentloaded',timeout:25000});
 console.log('SITE',url,response.status());await p.waitForTimeout(1700);
 async function activate(){
   for(let attempt=0;attempt<3;attempt++){
     await p.bringToFront();keys('Control_L+Shift_L+y');
     try{
       await dashboard.waitForFunction(()=>!!chrome.extension.getViews({type:'popup'})[0]?.document.querySelector('#open'),null,{timeout:3500,polling:80});
       await dashboard.evaluate(()=>{
         const doc=chrome.extension.getViews({type:'popup'})[0].document;
         doc.querySelector('#follow').click();doc.querySelector('#open').click();
       });
       await panel.waitFor();return;
     }catch(e){if(attempt===2)throw e;keys('Escape')}
   }
 }
 await activate();await click('Record buttons');
 console.log('ENTRY',url,await panel.locator('h2').innerText(),await worker.evaluate(async()=>Object.keys(await chrome.storage.session.get(null)).some(k=>k.startsWith('stepora-follow:'))));
 if(url.includes('thehackernews')){
   const dump=async()=>console.log('ICON',await p.evaluate(()=>[...document.querySelectorAll('i,[class*=menu i],[class*=search i],[id*=menu i],[id*=search i],[onclick]')].filter(e=>e.getBoundingClientRect().top<260&&e.getClientRects().length).slice(0,26).map(e=>[e.outerHTML.split('>')[0].slice(0,150),e.parentElement.outerHTML.split('>')[0].slice(0,120),e.getBoundingClientRect().x].join(' ')).join('|')));
   await dump();
   console.log('FORM',await p.locator('#s').evaluate(n=>n.form?.outerHTML.split('>')[0]));
   const icon=async pattern=>{
     const test=p.locator('i:visible, [class*=menu i]:visible,[class*=search i]:visible');
     for(const el of await test.all()){
       if(!await el.evaluate((e,pattern)=>new RegExp(pattern,'i').test(e.className)&&e.getBoundingClientRect().top<250&&e.getBoundingClientRect().width<100&&!e.closest('a[href],form'),pattern))continue;
       console.log('TRY',await el.evaluate(e=>e.outerHTML.slice(0,120)));await el.click({timeout:1500});await p.waitForTimeout(300);console.log('ICON COUNT',await panel.locator('h2').innerText());await dump();return;
     }
   };
   for(const name of ['menu|bars|ellipsis','close|times','search'])await icon(name).catch(()=>{});
   passed++;continue;
 }
 if(url.includes('web.dev')){
   await p.setViewportSize({width:1900,height:1000});await p.waitForTimeout(1000);
   const sample=async()=>console.log('SHADOW',await p.locator('devsite-language-selector button:visible,devsite-header button:visible,devsite-search input:visible,devsite-search [role=button]:visible,devsite-language-selector [role=menuitem]:visible,devsite-language-selector a:visible').evaluateAll(ns=>ns.slice(0,10).map(n=>[n.outerHTML.slice(0,330),n.getRootNode().host?.tagName,n.assignedSlot?.tagName].join(' ')).join('|')));
   await sample();
   for(const css of ['devsite-search input:visible','devsite-language-selector button:visible','devsite-header a[href*="/blog"]:visible']){
     const el=p.locator(css).first();await el.click();await p.waitForTimeout(800);await sample();
     console.log('WEB COUNT',css,await panel.innerText());await p.keyboard.press('Escape');
   }
   passed++;continue;
 }
 if(cases[url]){
   await exercise({p,url,panel,click,dashboard});
   passed++;continue;
 }
 const site=sites.indexOf(url);
 const target=p.locator(["header button:visible","header button[aria-expanded]:visible","#p-lang-btn-checkbox","button.DocSearch:visible"][site]).first();
 const link=p.locator(['header a[href="/en-US/docs/Web/HTML"]:visible','header a[href="https://github.com/features/actions"]:visible','header input[type=search]:visible','#docsearch-input'][site]).first();
 const visible=text=>panel.getByText(text,{exact:true}).waitFor();
 async function count(n){
   await visible('Recording · '+n+'/20');
   console.log('COUNT',url,n,await panel.locator('li').last().textContent());
 }
 async function typeSearch(example){
   // The search widget can replace the original input when its JS loads.
   await p.waitForTimeout(750);
   if(!await link.evaluate(e=>e.matches(':focus')))await link.click();
   assert.ok(await link.evaluate(e=>e.matches(':focus')&&e.type==='search'));
   await p.keyboard.type(example,{delay:70});
 }
 async function dismissLanguages(){
   const language=p.locator('a[hreflang="hi"]:visible').first();
   await language.waitFor();await p.keyboard.press('Escape');
   if(await language.isVisible())await p.locator('h1').first().click();
   await language.waitFor({state:'hidden'});
 }
 if(site>=2)await click('Allow search typing step');
 await target.click();
 await p.waitForTimeout(650);
 await count(1);
 if(site<2){
   await link.click();await p.waitForTimeout(1300);
   if(await panel.getByText('Continue recording?').isVisible())await click('Continue recording');
   await count(2);
 }else{
   if(site===2)await dismissLanguages();
   await link.click();await count(2);
   await typeSearch('planet');await count(3);
   await p.keyboard.press('Escape');
 }
 await p.reload({waitUntil:'domcontentloaded'});await click('Continue recording');await count(site<2?2:3);
 await click('Review steps');await click('Save guide');await visible('Guide saved on this device.');
 assert.ok(await dashboard.evaluate(async()=>!JSON.stringify([await chrome.storage.local.get(null),await chrome.storage.session.get(null)]).includes('planet')));
 await p.goto(url,{waitUntil:'domcontentloaded'});await p.waitForTimeout(1500);
 await click('Start guide');
 const total=site<2?2:3;
 await visible('Step 1 of '+total);
 await target.click();await visible('Step 2 of '+total);
 if(site===2)await dismissLanguages();
 await link.click();
 if(site>=2){await visible('Step 3 of 3');await typeSearch('moon')}
 await visible('Guide complete');
 console.log('ENTRY PASS',url,'refresh, save, replay',total);
 if(site===0||site===1){
   await click('Back to guide');
   if(site===1)await p.setViewportSize({width:800,height:900});
   await p.goto(url,{waitUntil:'domcontentloaded'});await p.waitForTimeout(1500);
   const controls=site===0?[1,2,3].map(i=>p.locator('header button.menu__tab-button:visible').nth(i)):
     [p.locator('header button[aria-label="Toggle navigation"]:visible').first()];
   await click('Record buttons');
   for(const [i,button] of controls.entries()){
     if(site===0)assert.equal((await button.innerText()).trim(),['CSS','JavaScript','Web APIs'][i]);
     if(site===1)assert.match(await button.evaluate(b=>b.getAttribute('aria-label')||b.innerText),/menu|navigation/i);
     await button.click();await count(i+1);
   }
   await p.reload({waitUntil:'domcontentloaded'});await click('Continue recording');await count(controls.length);
   await click('Review steps');await click('Save guide');await visible('Guide saved on this device.');
   await click('Start guide');
   for(const [i,button] of controls.entries()){
     await visible('Step '+(i+1)+' of '+controls.length);await button.click();
   }
   await visible('Guide complete');console.log('ENTRY PASS',site===0?'CSS JavaScript Web APIs':'mobile navigation');
 }
 if(site===1){
   await click('Back to guide');
   await p.goto('https://github.com/microsoft/vscode',{waitUntil:'domcontentloaded',timeout:25000});
   await p.waitForTimeout(1400);
   const more=p.locator('button[aria-expanded]:visible').filter({hasText:/more\s+items/i}).first();
   await more.waitFor();
   console.log('Repository menu',await more.evaluate(e=>e.outerHTML.slice(0,420)));
   await click('Record buttons');await more.click();await count(1);
   await p.reload({waitUntil:'domcontentloaded'});await click('Continue recording');await count(1);
   await click('Review steps');await click('Save guide');await visible('Guide saved on this device.');
   await click('Start guide');await visible('Step 1 of 1');await more.click();await visible('Guide complete');
   console.log('ENTRY PASS repository More items');
 }
 if(site===2){
   await click('Back to guide');
   await p.goto(url,{waitUntil:'domcontentloaded'});await p.waitForTimeout(1200);
   const hindi=p.locator('a[hreflang="hi"]:visible').first();
   const exit=async()=>{
     await hindi.waitFor();
     assert.equal(new URL(await hindi.getAttribute('href'),url).origin,'https://hi.wikipedia.org');
     await hindi.click();await p.waitForURL('https://hi.wikipedia.org/**',{waitUntil:'domcontentloaded',timeout:15000});
     assert.equal(await panel.count(),0);
   };
   await click('Record buttons');await target.click();await count(1);await exit();
   await p.goto(url,{waitUntil:'domcontentloaded'});await p.waitForTimeout(1400);
   await activate();await click('Continue recording');await count(2);
   await click('Review steps');await click('Save guide');await visible('Guide saved on this device.');
   await click('Start guide');await visible('Step 1 of 2');await target.click();await visible('Step 2 of 2');
   await exit();
   await dashboard.waitForFunction(async()=>!Object.values(await chrome.storage.session.get(null)).some(x=>x?.origin==='https://en.wikipedia.org'&&x?.value?.mode==='play'),null,{timeout:5000,polling:100});
   console.log('ENTRY PASS language menu and Hindi exit, 2 steps, no destination injection');
 }
 passed++;
 }catch(e){console.log('ENTRY FAIL',url,e.message.slice(0,500),e.stack.split('\n').filter(s=>s.includes('entry.mjs')).slice(-2),await panel.innerText({timeout:1000}).catch(()=>''))}finally{await p.close()}
}
}finally{await ctx.close();await rm(dir,{recursive:true,force:true})}
console.log('ENTRY checks',passed,'of',sites.length);
assert.equal(passed,sites.length);
