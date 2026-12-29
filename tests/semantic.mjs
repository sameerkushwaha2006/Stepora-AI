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
    <select aria-label="Palette"><option>Default</option><option value=PRIVATE_OPTION>PRIVATE_CHOICE</option></select>
    <input id="firstPicker" role="combobox" aria-autocomplete="list" aria-controls="colors" aria-expanded="false"
      onclick="this.setAttribute('aria-expanded','true');document.querySelector('#colors').hidden=false">
    <input id="secondPicker" role="combobox" aria-autocomplete="list">
    <ul role="listbox" id="colors" hidden><li role="option">CANARY_CHOICE</li></ul>
    <input id="code" autocomplete="one-time-code">
    <a href="#" id="launch"><svg width="32" height="32" aria-label="Search"><circle cx="14" cy="14" r="12"/></svg></a>
    <template><section role="dialog">
      <input id="global" type="text" placeholder="Search">
      <aside><input role="combobox" aria-label="Search messages" id="inbox"></aside>
      <div role="textbox" aria-label="Message" contenteditable="true" id="chat"><p>Draft</p></div>
      <textarea aria-label="Notes"></textarea>
    </section></template>
    <script>
      document.querySelector('#launch').addEventListener('click',e=>{
        e.preventDefault();
        document.querySelector('#find').remove();
        setTimeout(()=>document.body.append(document.querySelector('template').content.cloneNode(true)),75);
      });
    </script>`}));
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
  for(const css of ['#code','input[type=password]']){
    await page.locator(css).click();await page.keyboard.type('PRIVATE_CREDENTIAL');
  }
  await visible('Recording · 0/20');
  const actions=[
    ()=>page.locator('#popup').click(),()=>field.click(),()=>field.pressSequentially('PRIVATE_SEARCH',{delay:15}),
    ...['button span','summary','nav a','aside button','input[type=checkbox]','input[type=radio]'].map(s=>()=>page.locator(s).first().click()),
    ()=>page.locator('body > select').press('ArrowDown'),
    ()=>page.locator('#firstPicker').click(),
    ()=>page.locator('#colors li').click(),
    ()=>page.locator('#launch circle').click(),
    ()=>page.locator('#global').click(),
    ()=>page.keyboard.type('PRIVATE_QUERY'),
    ()=>page.locator('#inbox').click(),
    ()=>page.keyboard.type('PRIVATE_INBOX'),
    async()=>{
      await page.locator('#chat p').click();await page.keyboard.type('PRIVATE_MESSAGE');
      await page.locator('#chat').click();
    },
    async()=>{await page.keyboard.press('Tab');await page.keyboard.type('PRIVATE_NOTES')},
    ()=>page.keyboard.press('Shift+Tab')

  ];
  for(const [i,action] of actions.entries()){
    await action();await visible('Recording · '+(i+1)+'/20');
  }
  await click('Review steps');await click('Save guide');await visible('Guide saved on this device.');
  const proof=await browser.newPage();
  await proof.goto(new URL('dashboard.html',worker.url()).href);
  const storage=await proof.evaluate(async()=>JSON.stringify([await chrome.storage.local.get(null),await chrome.storage.session.get(null)]));
  assert.doesNotMatch(storage,/CANARY_CHOICE|PRIVATE_(?:SEARCH|CHECK|RADIO|OPTION|CHOICE|DENIED|MESSAGE|NOTES|CREDENTIAL|QUERY|INBOX)/);
  proof.once('dialog',d=>d.accept());
  const download=proof.waitForEvent('download',{timeout:6000});
  await proof.locator('article').filter({hasText:'Type your own search'}).getByText('Export toolbar JSON').click();
  const exported=JSON.parse(await readFile(await (await download).path(),'utf8'));
  assert.equal(exported.buttons.length,actions.length);
  assert.deepEqual(exported.buttons.slice(10,12).map(x=>x.split(':')[0]),['~Field','~Pick']);
  assert.deepEqual(exported.buttons.slice(-7).map(x=>x.split(':')[0]),['~Focus','~Type','~Focus','~Type','~Field','~Field','~Field']);
  assert.doesNotMatch(JSON.stringify(exported),/CANARY_CHOICE|PRIVATE_|Charts|Topics|Resources/);
  await proof.close();await page.goto(url);await click('Start guide');
  for(const [i,action] of actions.entries()){
    await visible('Step '+(i+1)+' of '+actions.length);await action();
  }
  await visible('Guide complete');
  console.log('PASS',actions.length,'steps, mounted search, inbox, composer, textarea, repeated focus, credentials and export');
  console.log('PASS consent, sensitive denial, nested icon and menu, SPA link, scoped duplicate, choices, replay, storage and JSON');
}
