import assert from 'node:assert/strict';

export async function recorderEdges(browser){
  const p=await browser.newPage();
  p.setDefaultTimeout(5500);
  const url='https://isolated.example/edges';
  const panel=p.getByLabel('Stepora button guide',{exact:true});
  const click=name=>panel.getByRole('button',{name,exact:true}).click();
  const visible=text=>panel.getByText(text,{exact:true}).waitFor();
  const count=n=>visible('Recording · '+n+'/20');
  async function start(markup){
    await p.unroute(url);
    await p.route(url,r=>r.fulfill({contentType:'text/html',body:markup}));
    await p.goto(url);await click('Record buttons');
  }
  async function save(){
    await click('Review steps');await click('Save guide');await visible('Guide saved on this device.');
  }
  try{
    for(const delay of [60,100,500]){
      await start(`<button id="popup" aria-haspopup="menu" aria-expanded="false"
        onclick="setTimeout(()=>this.setAttribute('aria-expanded','true'),300)">Topics</button>
        <button id="items">Archives list</button>`);
      await p.click('#popup');await p.waitForTimeout(delay);await p.click('#items');
      await count(2);
      assert.deepEqual(await panel.locator('li').allInnerTexts(),['1. Open menu','2. Press button']);
      await click('Discard');
    }
    await start('<button id="popup" aria-haspopup="menu" aria-expanded="false">Topics</button><button id="items">Archives list</button>');
    await p.click('#popup');await p.click('#items');await p.waitForTimeout(900);await count(1);
    assert.deepEqual(await panel.locator('li').allInnerTexts(),['1. Press button']);
    await click('Discard');
    console.log('PASS EDGE ordered 60/100/500ms clicks and unconfirmed opener');
    await start(`<label for="x">One-time password</label><input id="x" type=text>
      <span id="hint">One-time password</span><input type=text aria-labelledby="hint">
      <input type=text aria-label="One-time password"><input type=password>`);
    for(const field of await p.locator('input').all())await field.click();
    await count(0);await click('Discard');
    console.log('PASS EDGE external, referenced and direct OTP labels and password');
    await start('<input type=search aria-label="Search products"><input type=search aria-label="Search locations">');
    const fields=p.locator('input');
    await fields.first().click();await fields.last().click();await count(2);
    await p.reload();await click('Continue recording');await count(2);
    await save();await click('Start guide');await visible('Step 1 of 2');
    await fields.last().click();await visible('Step 1 of 2');
    await fields.first().click();await visible('Step 2 of 2');await fields.last().click();
    await visible('Guide complete');await click('Back to guide');
    await start('<input type=search aria-label="Search jobs" id="jobs">');
    await fields.click();await count(1);await save();
    await fields.evaluate(el=>el.outerHTML='<input id="cities" type=search aria-label="Search cities">');
    await click('Start guide');await visible('Guide paused');await fields.click();await p.waitForTimeout(200);
    await visible('Guide paused');
    await fields.evaluate(el=>el.outerHTML='<input id="jobs" type=search aria-label="Search jobs">');
    await visible('Step 1 of 1');await fields.click();await visible('Guide complete');await click('Back to guide');
    console.log('PASS EDGE distinct search fields, refresh, wrong target pause and correct replay');
    await p.route('https://isolated.example/embedded',r=>r.fulfill({contentType:'text/html',body:`
      <button type=button aria-controls="panel" aria-expanded="false">Topics</button><div id="panel"></div>
      <script>document.querySelector("button").addEventListener("click",function(){this.setAttribute("aria-expanded","true")})</script>`}));
    await start('<section hidden><iframe src="/embedded"></iframe></section>');
    const reveal=()=>p.locator('section').evaluate(el=>el.hidden=false);
    const tab=p.frameLocator('iframe').locator('button');
    await reveal();await tab.click();await count(1);await save();
    await p.goto(url);await click('Start guide');await visible('Guide paused');await reveal();
    await visible('Step 1 of 1');await tab.click();await visible('Guide complete');
    console.log('PASS EDGE initially hidden embedded disclosure record and replay');
  }finally{await p.close()}
}
