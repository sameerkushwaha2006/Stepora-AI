import assert from 'node:assert/strict';

// Keep site-specific selectors in the public test harness, outside the extension.
export const cases={
  'https://www.openstreetmap.org/':({press,focus,type})=>[
    press('.leaflet-control-zoom-in:visible, [aria-label="Zoom in"]:visible, [title="Zoom in"]:visible'),
    press('.leaflet-control-zoom-out:visible,[aria-label="Zoom out"]:visible,[title="Zoom out"]:visible'),
    focus('#query:visible'),type('#query:visible')
  ],
  'https://www.w3.org/WAI/ARIA/apg/patterns/menubar/examples/menubar-navigation/':({press})=>[
    press('[role=menubar] [role=menuitem]:has-text("About"):visible'),
    press('[role=menu] [role=menuitem]:has-text("Overview"):visible')
  ],
  'https://mui.com/material-ui/react-autocomplete/':({p})=>[
    async()=>{const box=p.locator('main input[role=combobox]:visible').first();await box.click();await p.locator('[role=listbox]:visible').first().waitFor();},
    async()=>{await p.locator('[role=option]:visible').first().click()}
  ],
  'https://react.dev/':({press,focus,type})=>[
    press('button[aria-label*="Search" i]:visible, button:has-text("Search"):visible'),
    focus('input[type=search]:visible'),type('input[type=search]:visible')
  ],
  'https://jqueryui.com/accordion/':({p})=>[
    async()=>{const frame=p.frameLocator('iframe.demo-frame');await frame.getByText('Section 2',{exact:true}).click();await frame.getByText('Section 2',{exact:true}).evaluate(el=>{if(el.getAttribute('aria-expanded')!=='true')throw Error('accordion did not open')})}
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
