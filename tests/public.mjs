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
  'https://playwright.dev/docs/intro'
];
const dir=await mkdtemp(join(tmpdir(),'stepora-smoke-'));
let context,passed=0;
try{
  await cp('dist',dir,{recursive:true});
  const file=join(dir,'manifest.json');
  const m=JSON.parse(await readFile(file,'utf8'));
  m.content_scripts.push({matches:sites,js:['site.js']});
  await writeFile(file,JSON.stringify(m));
  context=await chromium.launchPersistentContext('',{headless:true,channel:'chromium',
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
      console.log('INCOMPLETE',url,error.message.split('\n')[0]);
    }finally{await p.close()}
  }
}finally{
  await context?.close();await rm(dir,{recursive:true,force:true});
}
console.log('Public checks',passed,'of',sites.length);
if(passed!==sites.length)process.exitCode=1;
