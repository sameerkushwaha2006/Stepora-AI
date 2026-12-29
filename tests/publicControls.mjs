import assert from 'node:assert/strict';

// Keep site-specific selectors in the public test harness, outside the extension.
export const cases={
'https://www.openstreetmap.org/':({p})=>[async()=>{const z=p.locator('[aria-label="Zoom In" i]:visible').first();console.log('MAPINFO',await z.evaluate(el=>el.parentElement.outerHTML.slice(0,850)));await z.click()}],
'https://mui.com/material-ui/react-autocomplete/':({p})=>[async()=>{const b=p.locator('main input[role=combobox]:visible').first();await b.click();console.log('MUIINFO',await b.evaluate(el=>{let a=[el.outerHTML];for(let i=0;i<7;i++){el=el.parentElement;a.push([el.tagName,el.id,el.className])}return JSON.stringify(a)}));console.log('MUIINFO',await p.locator('[role=option]:visible').first().evaluate(el=>el.parentElement.outerHTML.slice(0,490)))}],
'https://jqueryui.com/accordion/':({p})=>[async()=>{console.log('FRAMEINFO',await p.locator('iframe.demo-frame').evaluate(el=>el.outerHTML));const h=p.frameLocator('iframe.demo-frame').getByText('Section 2',{exact:true});console.log('FRAMEINFO',await h.evaluate(el=>el.outerHTML));await h.click()}]
};

export async function exercise({p,url,panel,click,dashboard}){
  const visible=text=>panel.getByText(text,{exact:true}).waitFor({timeout:10000});
  const count=async n=>{
    await visible('Recording · '+n+'/20');
    console.log('MEASURE',url,n,await panel.locator('li').last().innerText());
  };
  const start=p.url();
  const selector=css=>p.locator(css).first();
  const press=css=>()=>selector(css).click();
  const focus=css=>async()=>{
    await selector(css).click();
    await p.waitForTimeout(300);
  };
  const type=css=>async replay=>{
    const box=selector(css);
    if(!await box.evaluate(e=>e.matches(':focus')))await box.click();
    assert.ok(await box.evaluate(e=>e.matches(':focus')&&e.matches('input[type=search],input[type=text],input:not([type])')));
    await p.keyboard.type(replay?'planet':'galaxy',{delay:65});
    await p.keyboard.press('Escape');
  };
  const navigate=(css,intermediate=false)=>async replay=>{
    const link=selector(css);
    assert.ok(await link.evaluate(e=>e.origin===location.origin&&e.href!==location.href));
    const here=p.url();
    await link.click();
    await p.waitForURL(u=>u.href!==here,{timeout:18000,waitUntil:'domcontentloaded'});
    assert.equal(new URL(p.url()).origin,new URL(start).origin);
    if(replay&&intermediate)await click('Resume guide');
    if(!replay){
      await panel.waitFor({timeout:14000});
      await panel.locator('h2').filter({hasText:/Continue recording|Recording ·/}).waitFor();
      if(await panel.getByText('Continue recording?',{exact:true}).isVisible())await click('Continue recording');
    }
  };
  const steps=cases[url]({p,press,focus,type,navigate,selector,click,panel});
  if(!url.includes('w3schools'))await click('Allow search typing step');
  for(const [i,act] of steps.entries()){
    await act(false);
    await p.waitForTimeout(500);console.log('AFTER',url,i+1,await panel.locator('h2').innerText());await count(i+1);
  }
  await p.reload({waitUntil:'domcontentloaded',timeout:20000});
  await click('Continue recording');await count(steps.length);
  await click('Review steps');await click('Save guide');await visible('Guide saved on this device.');
  assert.ok(await dashboard.evaluate(async()=>!JSON.stringify([await chrome.storage.local.get(null),await chrome.storage.session.get(null)]).includes('galaxy')));
  await p.goto(start,{waitUntil:'domcontentloaded',timeout:25000});await p.waitForTimeout(1700);
  await click('Start guide');
  for(const [i,act] of steps.entries()){
    await visible('Step '+(i+1)+' of '+steps.length);
    await act(true);console.log('REPLAY',url,i+1);
  }
  await visible('Guide complete');
  console.log('ENTRY PASS',url,'verified reload, save and replay',steps.length);
}
