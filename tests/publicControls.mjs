import assert from 'node:assert/strict';

// Keep site-specific selectors in the public test harness, outside the extension.
export async function prepareFilters(p){
  const dismiss=p.locator('[role=dialog] button[aria-label="Dismiss" i]:visible').first();
  await dismiss.waitFor({timeout:4500}).catch(()=>{});
  if(await dismiss.isVisible()){
    await dismiss.click();
    await dismiss.waitFor({state:'hidden'});
  }
  const button=p.locator('button[aria-label^="Date posted filter" i]:visible').first();
  await p.getByRole('button',{name:/^Date posted filter/i}).first().waitFor();
  await button.click({trial:true});
  console.log('FILTER ready',await button.evaluate(el=>[el.getAttribute('aria-expanded'),!!el.closest('[inert],[aria-hidden=true]'),el.form?.method]));
}
export const cases={
  'https://pypi.org/':({p,focus,type,navigate})=>[focus('input[name=q]:visible'),type('input[name=q]:visible'),async replay=>{
     const links=await p.locator('a[href]:visible').evaluateAll(nodes=>nodes.filter(n=>n.origin===location.origin&&!n.target&&!n.search&&!n.hash&&n.pathname!=='/'&&/^\/(help|search|project|classifiers|security|sponsors|about|stats)\//.test(n.pathname)).map(n=>[n.innerText.trim().slice(0,40),n.getAttribute('href')]));
     console.log('PYPI LINKS',JSON.stringify(links.slice(0,6)));
     const target=links.find(([name])=>/^Help$/i.test(name))||links.find(([,url])=>url.endsWith('/help/'))||links.find(([name])=>name.length&&name.length<50);
     assert.ok(target);
     console.log('PYPI LINK',target);
     await navigate('a[href='+JSON.stringify(target[1])+']:visible')(replay);
   }],
  'https://vite.dev/':({press,focus,type})=>[press('button.DocSearch:visible,button.VPNavBarSearchButton:visible,button[aria-label="Search"]:visible'),focus('input[type=search]:visible'),type('input[type=search]:visible')],
  'https://jqueryui.com/resources/demos/tabs/default.html':({p})=>[2,3,1].map(i=>async()=>{
    await p.locator('a[href="#tabs-'+i+'"]').click();await p.locator('#tabs-'+i).waitFor();
  }),
  'https://docs.djangoproject.com/en/stable/':({focus,type})=>[focus('input[name=q]:visible'),type('input[name=q]:visible')]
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
    await count(i+1);
    if(url.includes('linkedin.com/'))assert.match(await panel.locator('li').last().innerText(),i%2?/Close menu/:/Open menu/);
  }
  await p.reload({waitUntil:'domcontentloaded',timeout:20000});
  if(url.includes('linkedin.com/'))await prepareFilters(p);
  await click('Continue recording');await count(steps.length);
  await click('Review steps');await click('Save guide');await visible('Guide saved on this device.');
  assert.ok(await dashboard.evaluate(async()=>!JSON.stringify([await chrome.storage.local.get(null),await chrome.storage.session.get(null)]).includes('galaxy')));
  // Filters start closed on the page just reloaded for the persistence
  // check. Avoid issuing a third identical job search before playback.
  if(url.includes('linkedin.com/')){
    console.log('FILTER after reload',new URL(p.url()).pathname,await p.locator('button[aria-label^="Date posted filter" i]:visible').count());
  }else{
    await p.goto(start,{waitUntil:'domcontentloaded',timeout:25000});await p.waitForTimeout(1700);
  }
  await click('Start guide');
  for(const [i,act] of steps.entries()){
    await visible('Step '+(i+1)+' of '+steps.length);
    await act(true);console.log('REPLAY',url,i+1);
  }
  await visible('Guide complete');
  console.log('ENTRY PASS',url,'verified reload, save and replay',steps.length);
}
