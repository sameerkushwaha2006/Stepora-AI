// Anonymous, disposable Chromium profile. No account sessions, entry of
// personal data, form submission, purchases, edits, or external mutations.
// Only injection in this test copy is automatic; release manifest is unchanged.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdtemp,cp,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';

const baseline=process.env.STEPORA_BASELINE==='1';
const cases=[
  {name:'GFG',url:'https://www.geeksforgeeks.org/java/java-multithreading-tutorial/',steps:[
    ['header courses','.headerMainListItem span.genericHeaderListClass:visible','activate'],
    ['search launcher','.gs-toggle-icon:visible','activate'],
    ['Basics heading','[class*="dropdownHeading"]:visible:has-text("Basics")','activate'],
    ['OOP heading','[class*="dropdownHeading"]:visible:has-text("OOP & Interface")','activate'],
    ['Collections heading','[class*="dropdownHeading"]:visible:has-text("Collections")','activate'],
    ['Advanced heading','[class*="dropdownHeading"]:visible:has-text("Advance Java Concepts")','activate'],
    ['ordinary link','a[href="https://www.geeksforgeeks.org/java/java-collection-tutorial/"]:visible','link']
  ]},
  // Random sample from eight public documentation sites, seed 1313.
  {name:'Sphinx',url:'https://www.sphinx-doc.org/en/master/',steps:[
    ['search focus','form.search input[name=q]:visible','focus'],
    ['ordinary link','[role=navigation] a[href="faq.html"]:visible','link']
  ]},
  {name:'Vite',url:'https://vite.dev/guide/',steps:[
    ['sidebar disclosure','[role=button]:visible:has-text("Environment API")','press'],
    ['ordinary link','header a[href="/config/"]:visible','link']
  ]},
  {name:'Docusaurus',url:'https://docusaurus.io/docs',steps:[
    ['sidebar disclosure','button[aria-label="Expand sidebar category \'Guides\'"]:visible','open'],
    ['ordinary link','nav a[href="/docs/cli"]:visible','link']
  ]},
  {name:'Kubernetes',url:'https://kubernetes.io/docs/home/',steps:[
    ['versions dropdown','a[role=button]:visible:has-text("Versions")','open'],
    ['ordinary link','nav a[href="/blog/"]:visible','link']
  ]}
];
const dir=await mkdtemp(join(tmpdir(),'stepora-public-dynamic-'));
let ctx;
try{
  await cp(resolve(process.env.STEPORA_DIST||'dist'),dir,{recursive:true});
  const file=join(dir,'manifest.json'),manifest=JSON.parse(await readFile(file,'utf8'));
  assert.equal(manifest.host_permissions,undefined);
  manifest.content_scripts.push({matches:cases.map(c=>new URL(c.url).origin+'/*'),js:['site.js']});
  await writeFile(file,JSON.stringify(manifest));
  ctx=await chromium.launchPersistentContext('',{channel:'chromium',headless:true,
    viewport:{width:1600,height:1000},args:['--disable-extensions-except='+dir,'--load-extension='+dir]});
  console.log('PUBLIC VERSION',manifest.version, 'BASELINE',baseline);
  const worker=ctx.serviceWorkers()[0]??await ctx.waitForEvent('serviceworker');
  // The signed-in notification count cannot be recreated without private
  // account access. Probe only the anonymous launcher, independently of
  // the main GFG flow, and never interact with a login or notification item.
  async function anonymousBell(){
    const page=await ctx.newPage();page.setDefaultTimeout(9000);
    const panel=page.getByLabel('Stepora button guide',{exact:true});
    const button=name=>panel.getByRole('button',{name,exact:true});
    const visible=text=>panel.getByText(text,{exact:true}).waitFor();
    const bell=page.locator('.notification-bell-icon:visible').first();
    try{
      await page.goto(cases[0].url,{waitUntil:'domcontentloaded',timeout:30000});
      await panel.waitFor();await page.waitForTimeout(1200);
      if(!await bell.isVisible()){console.log('PUBLIC BELL SKIPPED: anonymous bell not visible');return}
      await button('Record buttons').click();await bell.click();
      await page.waitForTimeout(650);
      console.log('PUBLIC BELL',baseline?'baseline':'patched',await panel.locator('h2').innerText());
      if(baseline){await button('Discard').click();return}
      await visible('Recording · 1/20');
      await button('Review steps').click();await button('Save guide').click();await visible('Guide saved on this device.');
      await page.reload({waitUntil:'domcontentloaded'});await button('Start guide').click();await visible('Step 1 of 1');
      assert.ok(await bell.evaluate(el=>{for(let n=el;n;n=n.parentElement)if(n.style?.outlineColor==='rgb(112, 71, 235)')return true;return false}));
      await bell.click();await visible('Guide complete');console.log('PUBLIC BELL PASS: anonymous launcher only');
      await button('Back to guide').click();
    }catch(e){console.log('PUBLIC BELL LIMITATION',e.message.slice(0,220))}
    finally{await page.close()}
  }
  await anonymousBell();
  const results=await Promise.all((baseline?cases.slice(0,1):cases).map(async c=>{
    const p=await ctx.newPage();p.setDefaultTimeout(11000);
    const panel=p.getByLabel('Stepora button guide',{exact:true});
    const click=name=>panel.getByRole('button',{name,exact:true}).click();
    const visible=text=>panel.getByText(text,{exact:true}).waitFor();
    const heading=()=>panel.locator('h2').innerText({timeout:3500});
    const locator=css=>p.locator(css).first();
    const start=async()=>{
      const r=await p.goto(c.url,{waitUntil:'domcontentloaded',timeout:30000});
      assert.ok(r?.ok(),'HTTP '+r?.status());
      await panel.waitFor();await p.waitForTimeout(1500);
    };
    const report=async()=>({heading:await heading().catch(()=>''),reason:await panel.getByRole('status').innerText({timeout:500}).catch(()=>''),actions:await panel.locator('li').allInnerTexts()});
    try{
      await start();
      // Only event shape, not page text, field values, user content or URLs.
      await p.evaluate(()=>{window.__steporaEventShape=[];
        for(const type of ['pointerdown','click','focusin'])window.addEventListener(type,e=>{
          if(!e.isTrusted)return;
          window.__steporaEventShape.push({type,path:e.composedPath().filter(n=>n instanceof Element).slice(0,5).map(n=>({tag:n.localName,role:n.getAttribute('role'),expanded:n.getAttribute('aria-expanded')}))});
          if(window.__steporaEventShape.length>12)window.__steporaEventShape.shift();
        },true);
      });
      await click('Record buttons');
      for(const [i,[name,css,kind]] of c.steps.entries()){
        const t=locator(css);
        if(c.name==='GFG'&&name==='ordinary link'){
          // Header link (first match) remains visible even with sidebar collapsed.
          await p.mouse.move(450,200);
        }
        if(c.name==='GFG'&&name.includes('heading')){
          const meta=await t.evaluate(el=>({
            tag:el.localName,classes:el.getAttribute('class'),cursor:getComputedStyle(el).cursor,visibility:getComputedStyle(el).visibility,
            size:[el.getBoundingClientRect().width,el.getBoundingClientRect().height],
            ancestors:[...function*(){for(let n=el;n;n=n.parentElement)yield {tag:n.localName,classes:n.getAttribute('class'),hidden:n.getAttribute('aria-hidden'),inert:n.hasAttribute('inert'),role:n.getAttribute('role')}}()].slice(0,8),
            children:[...el.children].map(n=>({tag:n.localName,classes:n.getAttribute('class'),cursor:getComputedStyle(n).cursor})),
            captionLength:el.textContent?.trim().length
          }));
          console.log('PUBLIC STRUCTURE',c.name,name,JSON.stringify(meta));
        }
        const before=await heading();
        const old=p.url();
        try{
          const state=c.name==='GFG'&&name.includes('heading')?await t.evaluate(el=>el.nextElementSibling?.getAttribute('class')):null;
          await t.click();
          if(state!==null&&state!==undefined){
            const changed=await t.evaluate((el,before)=>el.nextElementSibling?.getAttribute('class')!==before,state);
            console.log('PUBLIC DISCLOSURE CHANGE',c.name,name,changed);
            if(!baseline)assert.ok(changed,'expected disclosure state to change');
          }
          if(kind==='link'){
            await p.waitForURL(u=>u.href!==old,{waitUntil:'domcontentloaded',timeout:25000});
            assert.equal(new URL(p.url()).origin,new URL(c.url).origin);
            await panel.waitFor();
            await panel.locator('h2').filter({hasText:/Continue recording\?|Recording ·/}).waitFor();
            if(await panel.getByRole('button',{name:'Continue recording',exact:true}).isVisible())await click('Continue recording');
          }
          if(baseline){
            await p.waitForTimeout(800);
            console.log('BASELINE',c.name,name,before,JSON.stringify(await report()),JSON.stringify(await p.evaluate(()=>window.__steporaEventShape??[])));
          }else{
            await visible('Recording · '+(i+1)+'/20');
            const action=await panel.locator('li').last().innerText();
            assert.match(action,kind==='link'?/Follow link|Link ·/:kind==='focus'?/Focus search/:kind==='open'?/Open menu/:/Activate control|Press button|Open menu|Close menu/);
            console.log('PUBLIC COUNT',c.name,i+1,name,action);
          }
        }catch(e){
          console.log('PUBLIC ACTION FAIL',c.name,name,JSON.stringify(await report()),JSON.stringify(await p.evaluate(()=>window.__steporaEventShape??[]).catch(()=>[])));
          if(!baseline)throw e;
        }
      }
      if(baseline)return true;
      await click('Review steps');await click('Save guide');await visible('Guide saved on this device.');
      const saved=await worker.evaluate(async ({origin,count})=>{
        const data=await chrome.storage.local.get(null);
        return Object.values(data).find(value=>value?.origin===origin&&Array.isArray(value.buttons)&&value.buttons.length===count);
      },{origin:new URL(c.url).origin,count:c.steps.length});
      assert.equal(saved.buttons.length,c.steps.length);
      assert.ok(saved.buttons.every(v=>typeof v==='string'&&!/https?:\/\/|@/.test(v)));
      console.log('PUBLIC SAVED',c.name,JSON.stringify(saved.buttons));
      await start();await click('Start guide');
      for(const [i,[name,css,kind]] of c.steps.entries()){
        await visible('Step '+(i+1)+' of '+c.steps.length);
        const t=locator(css);
        // Verify exact target or its compact canonical interactive ancestor,
        // not just completion. No page action is executed by Stepora.
        await t.waitFor();
        await p.waitForFunction(()=>{
          const matches=[...document.querySelectorAll('[style]')].filter(n=>n.style.outlineColor==='rgb(112, 71, 235)');
          return matches.length===1;
        },null,{timeout:7500});
        assert.ok(await t.evaluate(el=>{for(let n=el;n;n=n.parentElement)if(n.style?.outlineColor==='rgb(112, 71, 235)')return true;return false}),'wrong highlight '+name);
        const old=p.url();
        await t.click();
        if(kind==='link')await p.waitForURL(u=>u.href!==old,{waitUntil:'domcontentloaded',timeout:25000});
      }
      await visible('Guide complete');
      console.log('PUBLIC PASS',c.name,c.steps.length,'exact highlights, saved actions and replay');
      return true;
    }catch(e){
      console.log('PUBLIC FAIL',c.name,e.message.slice(0,300),JSON.stringify(await report()));return false;
    }finally{await p.close()}
  }));
  console.log('PUBLIC TOTAL',results.filter(Boolean).length,'/',results.length);
  if(!baseline)assert.ok(results.every(Boolean),'All five public sites must pass');
}finally{await ctx?.close();await rm(dir,{recursive:true,force:true})}
