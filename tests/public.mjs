// Opt-in public smoke checks in an empty temporary browser profile.
// Never use personal cookies, create cloud records, complete forms or submit data.
import {chromium} from 'playwright';
import {mkdtemp,cp,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import assert from 'node:assert/strict';

const sites=[
  'https://stepora-ai-demo.vercel.app/',
  'https://stepora-guides.vercel.app/',
  'https://www.selenium.dev/selenium/web/web-form.html',
  'https://playwright.dev/docs/intro',
  'https://en.wikipedia.org/wiki/Main_Page'
];
const dir=await mkdtemp(join(tmpdir(),'stepora-smoke-'));
let context,passed=0;
try{
  await cp('dist',dir,{recursive:true});
  const file=join(dir,'manifest.json');
  const m=JSON.parse(await readFile(file,'utf8'));
  m.content_scripts.push({matches:sites.map(url=>url===sites[4]?'https://en.wikipedia.org/*':url),js:['site.js']});
  await writeFile(file,JSON.stringify(m));
  context=await chromium.launchPersistentContext('',{headless:true,channel:'chromium',viewport:{width:1600,height:1000},
    args:['--disable-extensions-except='+dir,'--load-extension='+dir]});
  for(const url of sites){
    const p=await context.newPage();
    p.setDefaultTimeout(5500);
    const panel=p.getByLabel('Stepora button guide',{exact:true});
    const click=name=>panel.getByRole('button',{name,exact:true}).click();
    const visible=text=>panel.getByText(text,{exact:true}).waitFor();
    try{
      const response=await p.goto(url,{waitUntil:'domcontentloaded',timeout:15000});
      if(!response?.ok()||new URL(p.url()).origin!==new URL(url).origin)throw Error('Navigation '+response?.status());
      await visible('Teach a workflow');
      if(url===sites[0]){
        const steps=['Settings','Appearance','Dark'];
        const choose=name=>p.locator('#buttons').getByRole('button',{name,exact:true}).click();
        await click('Record buttons');
        for(const step of steps)await choose(step);
        await click('Review steps');await click('Save guide');await visible('Guide saved on this device.');
        await p.reload({waitUntil:'domcontentloaded',timeout:15000});await click('Start guide');
        for(const step of steps){await visible('Choose “'+step+'”.');await choose(step)}
        await visible('Guide complete');
        assert.equal(await p.locator('#work').getAttribute('class'),'workspace night');
        console.log('PASS hosted record and replay',url);
      }else if(url===sites[4]){
        // Anonymous, local-only appearance change; no edits, accounts, forms or submissions.
        const group=p.locator('input[name="skin-client-pref-vector-feature-custom-font-size-group"]');
        await group.first().waitFor({state:'attached'});
        const small=p.locator('label').filter({hasText:/^Small$/}).first();
        const large=p.locator('label').filter({hasText:/^Large$/}).first();
        const smallId=await small.getAttribute('for');
        const largeId=await large.getAttribute('for');
        assert.ok(smallId&&largeId);
        const isSmall=await p.locator('input[id="'+smallId+'"]').isChecked();
        const option=isSmall?'Large':'Small';
        const label=isSmall?large:small;
        const id=isSmall?largeId:smallId;
        await click('Record buttons');
        await label.click();
        await visible('Recording · 1/20');
        await click('Review steps');
        await visible('1. Preference · Text · '+option);
        await click('Save guide');
        await visible('Guide saved on this device.');
        await p.reload({waitUntil:'domcontentloaded',timeout:15000});
        await click('Start guide');
        if(await p.locator('input[id="'+id+'"]').isChecked()){
          await visible('Already selected. Continue without changing it.');
          await click('Continue');
        }else{
          await visible('Choose “'+option+'” under Text.');
          await label.click();
        }
        await visible('Guide complete');
        console.log('PASS Wikipedia appearance record and replay',url);
        await click('Back to guide');
        const mainMenu=p.locator('#vector-main-menu-dropdown-checkbox');
        const toolsMenu=p.locator('#vector-page-tools-dropdown-checkbox');
        const mainLink=name=>p.locator('#vector-main-menu-dropdown').getByRole('link',{name,exact:true});
        const toolsLink=name=>p.locator('#vector-page-tools-dropdown').getByRole('link',{name,exact:true});
        const recordNav=async(locator,n)=>{
          console.log('Wiki nav step',n,await locator.evaluate(a=>({label:a.textContent.trim(),path:new URL(a.href).pathname,query:new URL(a.href).search,visible:getComputedStyle(a).visibility})));
          await locator.click();await click('Continue recording');await visible('Recording · '+n+'/20');
        };
        await click('Record buttons');
        // Restrict diagnostics to the reviewed menu semantics and trusted event flags.
        await p.evaluate(()=>{
          document.addEventListener('change',e=>{
            if(e.target?.id==='vector-main-menu-dropdown-checkbox')console.log('STEPORA menu change',e.isTrusted,e.target.checked);
          },true);
        });
        p.on('console',m=>{if(m.text().startsWith('STEPORA menu change'))console.log(m.text())});
        const menuState=()=>mainMenu.evaluate(el=>({checked:el.checked,role:el.getAttribute('role'),name:el.getAttribute('aria-label'),popup:el.getAttribute('aria-haspopup'),expanded:el.getAttribute('aria-expanded'),parent:el.parentElement.id,label:el.labels?.[0]?.textContent?.trim(),labelId:el.labels?.[0]?.id,labelCount:el.labels?.length,labelClass:el.labels?.[0]?.className,labelRects:el.labels?.[0]?.getClientRects().length,contentRects:el.parentElement.querySelector('.vector-dropdown-content')?.getClientRects().length,contentVisibility:getComputedStyle(el.parentElement.querySelector('.vector-dropdown-content')).visibility}));
        console.log('Wiki main menu before',await menuState());
        await mainMenu.click();console.log('Wiki main menu after',await menuState());await visible('Recording · 1/20');
        await mainMenu.click();await visible('Recording · 2/20');
        await mainMenu.click();await visible('Recording · 3/20');
        await recordNav(mainLink('Help'),4);
        await mainMenu.click();await visible('Recording · 5/20');
        await recordNav(mainLink('Contents'),6);
        await toolsMenu.click();await visible('Recording · 7/20');
        await recordNav(toolsLink('Page information'),8);
        await click('Review steps');await visible('8. Link · Tools · Page information');
        await click('Save guide');await visible('Guide saved on this device.');
        await p.goto(url,{waitUntil:'domcontentloaded',timeout:15000});
        await click('Start guide');await visible('Open “Main menu”.');
        await mainMenu.click();await visible('Close “Main menu”.');
        await mainMenu.click();await visible('Open “Main menu”.');
        await mainMenu.click();await visible('Choose “Link · Main menu · Help”.');
        await mainLink('Help').click();await click('Resume guide');await visible('Open “Main menu”.');
        await mainMenu.click();await visible('Choose “Link · Main menu · Contents”.');
        await mainLink('Contents').click();await click('Resume guide');await visible('Open “Tools”.');
        await toolsMenu.click();await visible('Choose “Link · Tools · Page information”.');
        await toolsLink('Page information').click();await visible('Guide complete');
        console.log('PASS Wikipedia Main menu open/close, Help, Contents, Tools and Page information record/replay');
        await click('Back to guide');
        for(const [id,name] of [['ca-history','View history'],['ca-viewsource','View source']]){
          await p.goto(url,{waitUntil:'domcontentloaded',timeout:15000});
          const link=p.locator('#'+id+' a');
          await click('Record buttons');await recordNav(link,1);
          await click('Review steps');await visible('1. Link · '+name);
          await click('Save guide');await visible('Guide saved on this device.');
          await p.goto(url,{waitUntil:'domcontentloaded',timeout:15000});
          await click('Start guide');await visible('Choose “Link · '+name+'”.');
          await link.click();await visible('Guide complete');await click('Back to guide');
          console.log('PASS Wikipedia '+name+' read-only navigation record/replay');
        }

      }else{
        const marker=['','button.primary','form','article'][sites.indexOf(url)];
        await p.locator(marker).first().waitFor();
        await click('Record buttons');await visible('Recording · 0/20');
        await click('Discard');await visible('Teach a workflow');
        await click('Close Stepora');await panel.waitFor({state:'detached'});
        console.log('PASS panel open, start, discard and close only',url);
      }
      passed++;
    }catch(error){
      console.log('INCOMPLETE',url,error.message, error.stack?.split('\n').filter(line=>line.includes('public.mjs')).join('\n'));
    }finally{await p.close()}
  }
}finally{
  await context?.close();await rm(dir,{recursive:true,force:true});
}
console.log('Public checks',passed,'of',sites.length);
if(passed!==sites.length)process.exitCode=1;

import {spawnSync} from 'node:child_process';
const entry=spawnSync('xvfb-run',['-a','-s','-screen 0 1600x1100x24',process.execPath,'tests/entry.mjs'],{stdio:'inherit'});
if(entry.status!==0)process.exitCode=1;
