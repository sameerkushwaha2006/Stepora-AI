import assert from 'node:assert/strict';

// Keep site-specific selectors in the public test harness, outside the extension.
export const cases={
  'https://thehackernews.com/':({press,focus,type})=>[
    press('.menu-more .icon-menu'),press('a.btn-close .close-m-i:visible'),
    press('nav .icon-search:visible'),focus('#s'),type('#s')
  ],
  'https://web.dev/?hl=de':({press,focus,type,navigate,p})=>[
    focus('devsite-search input:visible'),type('devsite-search input:visible'),
    async()=>{
      const button='devsite-header button.devsite-tabs-dropdown-only:visible';
      await press(button)();
      await p.locator(button+'[aria-expanded=true]').first().waitFor();
      await p.keyboard.press('Escape');
    },
    async()=>{
      await press('devsite-header devsite-language-selector button:visible')();
      await p.locator('a[role=menuitem][lang=en]:visible').first().waitFor({timeout:4000});
      await p.keyboard.press('Escape');
    },
    navigate('devsite-header a[href*="/blog"]:visible')
  ],
  'https://www.python.org/':({focus,type,navigate})=>[focus('#id-search-field'),type('#id-search-field'),navigate('nav a[href="/about/"]:visible')],
  'https://www.rust-lang.org/':({navigate})=>[navigate('a[href="/learn/get-started"]:visible')],
  'https://vuejs.org/':({press,focus,type})=>[press('button.DocSearch'),focus('#docsearch-input'),type('#docsearch-input')],
  'https://nodejs.org/en':({press})=>[press('button[aria-label="Choose Language"]')],
  'https://getbootstrap.com/':({press,navigate})=>[press('#bd-theme'),press('#bd-theme'),navigate('a[href*="/getting-started/install"]:visible')]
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
  const navigate=css=>async replay=>{
    const link=selector(css);
    assert.ok(await link.evaluate(e=>e.origin===location.origin&&e.href!==location.href));
    const here=p.url();
    await link.click();
    await p.waitForURL(u=>u.href!==here,{timeout:18000,waitUntil:'domcontentloaded'});
    assert.equal(new URL(p.url()).origin,new URL(start).origin);
    if(!replay){
      await panel.waitFor({timeout:14000});
      await panel.locator('h2').filter({hasText:/Continue recording|Recording ·/}).waitFor();
      if(await panel.getByText('Continue recording?',{exact:true}).isVisible())await click('Continue recording');
    }
  };
  const inspect=async()=>{if(url.includes('web.dev'))console.log('LANG',await p.locator('devsite-language-selector button:visible').evaluateAll(nodes=>nodes.map(el=>{
    const path=[];
    for(let n=el;n;n=n.parentElement||n.getRootNode().host)path.push([n.localName,n.getAttribute('aria-hidden'),n.getAttribute('aria-label')]);
    return [el.innerText,el.getAttribute('aria-expanded'),path];
  })).then(JSON.stringify))};
  const steps=cases[url]({p,press,focus,type,navigate,selector});
  await click('Allow search typing step');
  for(const [i,act] of steps.entries()){
    if(i===3)await inspect();
    await act(false);await p.waitForTimeout(450);
    console.log('ACT',url,i+1,await panel.locator('h2').innerText({timeout:3000}));
    await count(i+1);
  }
  await p.reload({waitUntil:'domcontentloaded',timeout:20000});
  await click('Continue recording');await count(steps.length);
  await click('Review steps');await click('Save guide');await visible('Guide saved on this device.');
  assert.ok(await dashboard.evaluate(async()=>!JSON.stringify([await chrome.storage.local.get(null),await chrome.storage.session.get(null)]).includes('galaxy')));
  await p.goto(start,{waitUntil:'domcontentloaded',timeout:25000});await p.waitForTimeout(1700);
  await click('Start guide');
  for(const [i,act] of steps.entries()){
    if(i===3)await inspect();
    await visible('Step '+(i+1)+' of '+steps.length);
    await act(true);
  }
  await visible('Guide complete');
  console.log('ENTRY PASS',url,'verified reload, save and replay',steps.length);
}
