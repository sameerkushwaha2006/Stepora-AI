import assert from 'node:assert/strict';

// Keep site-specific selectors in the public test harness, outside the extension.
export const cases={
  'https://www.openstreetmap.org/':({p,focus,type})=>[
    async()=>{console.log('MAP',await p.locator('input:visible,.leaflet-control a:visible,.leaflet-control button:visible').evaluateAll(ns=>JSON.stringify(ns.slice(0,16).map(n=>[n.id,n.className,n.getAttribute('aria-label'),n.title,n.getAttribute('data-bs-title')]))));await focus('input#query:visible')()},
    type('input#query:visible')
  ],
  'https://www.selenium.dev/':({p,navigate})=>[
    async()=>{const el=p.locator('nav .dropdown-toggle:visible').filter({hasText:/About/i}).first();await el.click();await p.locator('nav .dropdown-menu.show:visible').first().waitFor()},
    navigate('nav .dropdown-menu.show a[href*="/about"]:visible')
  ],
  'https://mui.com/material-ui/react-autocomplete/':({p,panel})=>[
    async()=>{const all=p.locator('main input[role=combobox]:visible');console.log('MUI visible',await all.count());await all.first().click();const opt=p.locator('[role=option]:visible').first();await opt.waitFor();await p.waitForTimeout(400);console.log('MUI OPEN',await panel.locator('h2').innerText());await opt.click();await p.locator('[role=listbox]:visible').first().waitFor({state:'hidden'});await p.waitForTimeout(400);console.log('MUI SELECT',await panel.locator('h2').innerText());}
  ],
  'https://react.dev/':({press,focus,type})=>[
    press('button[aria-label*="Search" i]:visible, button:has-text("Search"):visible'),
    focus('input[type=search]:visible'),type('input[type=search]:visible')
  ],
  'https://jqueryui.com/accordion/':({p})=>[
    async()=>{const frame=p.frameLocator('iframe.demo-frame');await frame.getByText('Section 2',{exact:true}).click();await frame.getByText('Section 2',{exact:true}).evaluate(el=>{if(el.getAttribute('aria-expanded')!=='true')throw Error('accordion did not open')})}
  ],
  'https://jqueryui.com/resources/demos/accordion/default.html':({press})=>[
    press('#accordion h3:text-is("Section 2")'),press('#accordion h3:text-is("Section 3")')
  ],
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
