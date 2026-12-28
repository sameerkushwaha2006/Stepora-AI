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
const sites=['https://developer.mozilla.org/en-US/','https://github.com/','https://en.wikipedia.org/wiki/JavaScript','https://playwright.dev/'];
let passed=0;
try{
for(const url of sites){
 const p=await ctx.newPage();p.setDefaultTimeout(8000);
 const panel=p.getByLabel('Stepora button guide',{exact:true});
 const click=name=>panel.getByRole('button',{name,exact:true}).click();
 try{
 const response=await p.goto(url,{waitUntil:'domcontentloaded',timeout:25000});
 console.log('SITE',url,response.status());await p.waitForTimeout(1700);
 console.log('NAV',await p.evaluate(()=>Array.from(document.querySelectorAll('header a,header button,nav button,input[type=search],input[role=button],header summary,[role=searchbox]')).filter(e=>e.getClientRects().length).slice(0,32).map(e=>[e.tagName,e.getAttribute('aria-label')||e.innerText?.trim().slice(0,35),e.getAttribute('aria-expanded'),e.getAttribute('href')?.slice(0,60)].join(':')).join('|')));
 await p.bringToFront();keys('Control_L+Shift_L+y');await p.waitForTimeout(800);
 console.log('popup',await worker.evaluate(async()=> (await chrome.runtime.getContexts({})).map(c=>c.contextType)));
 await dashboard.evaluate(()=>{const doc=chrome.extension.getViews({type:'popup'})[0].document;doc.querySelector('#follow').click();doc.querySelector('#open').click()});
 await click('Record buttons');
 console.log('ENTRY',url,await panel.locator('h2').innerText(),await worker.evaluate(async()=>Object.keys(await chrome.storage.session.get(null)).some(k=>k.startsWith('stepora-follow:'))));
 const target=p.locator(["header button:visible","header button[aria-expanded]:visible","#p-lang-btn-checkbox","button.DocSearch:visible"][sites.indexOf(url)]).first();
 await target.click();await p.waitForTimeout(650);console.log("COUNT",url,await panel.locator("h2").innerText(),await target.evaluate(e=>e.outerHTML.slice(0,350)));
 console.log("LINKS",await p.evaluate(()=>Array.from(document.querySelectorAll("header a,nav a,a[lang=hi],input[type=search],input[role=button]")).filter(e=>e.getClientRects().length&&getComputedStyle(e).visibility==="visible").slice(0,16).map(e=>[e.innerText?.slice(0,25),e.id,e.getAttribute("href")?.slice(0,60)].join(":")).join("|")));
 passed++;
 }catch(e){console.log('ENTRY FAIL',url,e.message.slice(0,500),e.stack.split('\n').filter(s=>s.includes('entry.mjs')).slice(-2))}finally{await p.close()}
}
}finally{await ctx.close();await rm(dir,{recursive:true,force:true})}
console.log('ENTRY checks',passed,'of',sites.length);
assert.equal(passed,sites.length);
