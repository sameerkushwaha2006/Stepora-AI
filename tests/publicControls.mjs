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
  'https://www.cricbuzz.com/':({navigate,focus})=>[
    navigate('a[href*="/cricket-schedule/series"]:visible',true),
    focus('input[placeholder*="Search Series" i]:visible')
  ],
  'https://github.com/microsoft/vscode':({p,press})=>[
    press('button[aria-label*="branch" i]:visible'),
    async()=>{
      const dialog=p.getByRole('dialog',{name:/branch/i});
      await dialog.getByRole('button',{name:'Cancel',exact:true}).click();
      await dialog.waitFor({state:'hidden'});
    }
  ],
  'https://vinsol.zohorecruit.in/jobs/Careers':({focus})=>[
    focus('input[placeholder^="Job title"]:visible'),focus('input[placeholder^="City"]:visible')
  ],
  'https://www.linkedin.com/jobs/search/?keywords=software':({p})=>
    ['Date posted','Company'].flatMap(name=>[true,false].map(open=>async()=>{
      const trigger=p.locator('button[aria-label^="'+name+' filter" i]:visible').first();
      await trigger.waitFor();
      // Let the previous dropdown animation settle before the next
      // activation. Verify the precondition without a second click.
      await p.waitForTimeout(650);
      assert.equal(await trigger.getAttribute('aria-expanded'),String(!open));
      await trigger.click();
      await p.locator('button[aria-label^="'+name+' filter" i][aria-expanded='+open+']:visible').first().waitFor();
    })),
  'https://mui.com/material-ui/react-autocomplete/':({p})=>[
    async()=>{
      const boxes=p.locator('main input[role=combobox]:visible');
      assert.ok(await boxes.count()>1);
      await boxes.first().click();
      await p.locator('[role=option]:visible').first().waitFor();
    },
    async replay=>{
      await p.locator('[role=option]:visible').nth(replay?1:0).click();
      await p.locator('[role=option]:visible').first().waitFor({state:'hidden'});
    }
  ],
  'https://www.openstreetmap.org/':({press})=>[
    press('[aria-label="Zoom In" i]:visible'),
    press('[aria-label="Zoom Out" i]:visible')
  ],
  'https://jqueryui.com/accordion/':({p})=>[2,3].map(index=>async()=>{
    const tab=p.frameLocator('iframe.demo-frame').getByText('Section '+index,{exact:true});
    await tab.click();
    assert.equal(await tab.getAttribute('aria-expanded'),'true');
    await p.waitForTimeout(450);
  }),
  'https://www.w3schools.com/':({p,press,focus,navigate,click,panel})=>[
    focus('#tnb-google-search-input'),
    async()=>{
      await p.keyboard.press('Escape');
      await press('#navbtn_certified')();
      await p.locator('.certnav-close-btn:visible').waitFor();
    },
    press('.certnav-close-btn:visible'),
    press('#navbtn_exercises'),
    press('.exnav-close-btn:visible'),
    focus('#tnb-google-search-input'),
    async replay=>{
      await p.keyboard.press('Escape');
      if(!replay)await click('Allow search typing step');
      await press('#navbtn_exercises')();
    },
    focus('#filter-exercises-input'),
    async()=>{
      assert.ok(await p.locator('#filter-exercises-input').evaluate(el=>el.matches(':focus')));
      await p.keyboard.type('html',{delay:90});
      await p.waitForTimeout(300);
    },
    async replay=>{
      const title=p.locator('.exnav-card-title:visible').filter({hasText:/^HTML$/});
      await title.click();
      await p.waitForURL('**/html/html_exercises.asp',{waitUntil:'domcontentloaded'});
      await panel.waitFor({timeout:14000});
      assert.equal(await panel.getByText(/Continue recording\?|Resume your guide\?/).count(),0);
    },
    navigate('#subtopnav a[href*="/css/default.asp"]:visible',true),
    navigate('#subtopnav a[href*="/js/default.asp"]:visible')
  ],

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
  const navigate=(css,intermediate=false)=>async replay=>{
    const link=selector(css);
    assert.ok(await link.evaluate(e=>e.origin===location.origin&&e.href!==location.href));
    const here=p.url();
    await link.click();
    await p.waitForURL(u=>u.href!==here,{timeout:18000,waitUntil:'domcontentloaded'});
    assert.equal(new URL(p.url()).origin,new URL(start).origin);
    if(replay&&intermediate)await panel.waitFor({timeout:14000});
    if(!replay){
      await panel.waitFor({timeout:14000});
      await panel.locator('h2').filter({hasText:/Recording ·/}).waitFor();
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
  await count(steps.length);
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
    await act(true);
  }
  await visible('Guide complete');
  console.log('ENTRY PASS',url,'verified reload, save and replay',steps.length);
}
