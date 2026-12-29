import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

export async function semanticFlow(page,browser,worker){
  const url='https://isolated.example/components';
  await page.route(url,r=>r.fulfill({contentType:'text/html',body:`
    <form><input type=password><input type=search id=unsafe></form>
    <button id=run>Run workflow</button>
    <div><button id="popup" aria-haspopup="menu" aria-expanded="false" aria-label="Categories"
      onpointerdown="this.setAttribute('aria-expanded','true');this.parentNode.setAttribute('aria-hidden','true')">Categories</button></div>
    <button id="unchanged" aria-haspopup="menu" aria-expanded="false">Widgets</button>
    <input type=search id=find>
    <button aria-label="Topics" aria-expanded="false" onclick="this.setAttribute('aria-expanded','true');document.querySelector('nav').hidden=false"><span>☰</span></button>
    <nav hidden><details><summary>Resources</summary>
    <a href="/topics" onclick="event.preventDefault();history.pushState({},'',this.href)">Feed</a></details></nav>
    <aside><button>Charts</button></aside><main><button>Charts</button></main>
    <label><input type=checkbox value=PRIVATE_CHECK>Patterns</label>
    <label><input type=radio value=PRIVATE_RADIO>Stripes</label>
    <select aria-label="Palette"><option>Default</option><option value=PRIVATE_OPTION>PRIVATE_CHOICE</option></select>`}));
  const panel=page.getByLabel('Stepora button guide',{exact:true});
  const click=name=>panel.getByRole('button',{name,exact:true}).click();
  const visible=text=>panel.getByText(text,{exact:true}).waitFor({timeout:5000});
  const field=page.locator('#find');
  await page.goto(url);await click('Record buttons');
  await page.locator('#unsafe').click();await page.locator('#run').click();
  await visible('Recording · 0/20');
  await page.locator('#unchanged').click();await page.waitForTimeout(850);
  await visible('Recording · 0/20');
  await field.click();await field.pressSequentially('PRIVATE_DENIED');await visible('Recording · 1/20');
  await click('Undo last');await click('Allow search typing step');
  const actions=[
    ()=>page.locator('#popup').click(),()=>field.click(),()=>field.pressSequentially('PRIVATE_SEARCH',{delay:15}),
    ...['button span','summary','nav a','aside button','input[type=checkbox]','input[type=radio]'].map(s=>()=>page.locator(s).first().click()),
    ()=>page.locator('body > select').press('ArrowDown')
  ];
  for(const [i,action] of actions.entries()){
    await action();await visible('Recording · '+(i+1)+'/20');
  }
  await click('Review steps');await click('Save guide');await visible('Guide saved on this device.');
  const proof=await browser.newPage();
  await proof.goto(new URL('dashboard.html',worker.url()).href);
  const storage=await proof.evaluate(async()=>JSON.stringify([await chrome.storage.local.get(null),await chrome.storage.session.get(null)]));
  assert.doesNotMatch(storage,/PRIVATE_(?:SEARCH|CHECK|RADIO|OPTION|CHOICE|DENIED)/);
  proof.once('dialog',d=>d.accept());
  const download=proof.waitForEvent('download',{timeout:6000});
  await proof.locator('article').filter({hasText:'Type your own search'}).getByText('Export toolbar JSON').click();
  const exported=JSON.parse(await readFile(await (await download).path(),'utf8'));
  assert.equal(exported.buttons.length,actions.length);
  assert.doesNotMatch(JSON.stringify(exported),/PRIVATE_|Charts|Topics|Resources/);
  await proof.close();await page.goto(url);await click('Start guide');
  for(const [i,action] of actions.entries()){
    await visible('Step '+(i+1)+' of '+actions.length);await action();
  }
  await visible('Guide complete');
  console.log('PASS consent, sensitive denial, nested icon and menu, SPA link, scoped duplicate, choices, replay, storage and JSON');
}
