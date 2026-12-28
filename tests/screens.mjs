import {chromium} from 'playwright';
import {server} from '../demo/server.mjs';
import assert from 'node:assert/strict';
const base='http://127.0.0.1:4173';
let browser;
const failures=[];
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  const p=await browser.newPage();
  p.setDefaultTimeout(3500);
  p.on('pageerror',e=>failures.push(e.message));
  await p.addInitScript(()=>{
    window.chrome={runtime:{sendMessage:async()=>({ok:true})},storage:{local:{get:async()=>({})}}};
  });
  for(const [width,height] of [[320,568],[360,800],[390,844],[768,1024],[1024,600],[1280,720],[1366,768],[1440,900],[1920,1080]]){
    await p.setViewportSize({width,height});
    for(const path of ['/welcome','/share','/practice','/forms','/']){
      await p.goto(base+path);
      if(path==='/share')await p.locator('article h1').waitFor();
      if(path==='/forms'||path==='/practice'||path==='/'){
        await p.addScriptTag({path:path==='/'?'dist/guide.js':'dist/site.js'});
        const panel=p.locator('aside');
        await panel.getByRole('button',{name:path==='/'?'Record walkthrough':path==='/forms'?'Guide form fields':'Record buttons'}).click();
        if(path==='/forms'){
          await panel.getByRole('button',{name:'Required fields only · 1/4'}).click();
          for(const lang of ['hi','bn','en']){
            await panel.locator('section select').selectOption(lang);
            if(await panel.evaluate(el=>el.scrollWidth-el.clientWidth)>1)failures.push([width,lang,'required fields overflow']);
          }
          await panel.getByRole('button',{name:'Finish guidance'}).click();
          await panel.getByText('Missing · Job title',{exact:true}).waitFor();
          for(const lang of ['hi','bn','en']){
            await panel.locator('section select').selectOption(lang);
            if(await panel.evaluate(el=>el.scrollWidth-el.clientWidth)>1)failures.push([width,lang,'review overflow']);
          }
          await panel.getByRole('button',{name:'Restart with all supported fields'}).click();
        }
        if(path==='/forms'){
          for(const lang of ['hi','bn','en']){
            await panel.locator('section select').selectOption(lang);
            const box=await panel.evaluate(el=>el.scrollWidth-el.clientWidth);
            if(box>1)failures.push([width,lang,'form controls overflow',box]);
          }
        }
        const bounds=await panel.boundingBox();
        if(bounds.x<0 || bounds.x+bounds.width>width || bounds.y<0 || bounds.y+bounds.height>height)failures.push([width,path,'panel']);
        const target=path==='/forms'?p.locator('#role'):p.getByRole('button',{name:path==='/'?'Apply':'Settings',exact:true});
        if(!await target.evaluate(el=>{
          el.scrollIntoView({block:'center'});
          const r=el.getBoundingClientRect();
          return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
        })) failures.push([width,path,'covered']);
      }
      const overflow=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
      if(overflow>1)failures.push([width,path,overflow]);
    }
  }
  assert.deepEqual(failures,[]);
  console.log('PASS 9 viewport sizes x 5 pages with simulated extension APIs');
}finally{await browser?.close();server.close()}
