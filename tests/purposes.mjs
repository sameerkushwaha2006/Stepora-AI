import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

export async function purposes(browser,worker){
  const p=await browser.newPage();
  p.setDefaultTimeout(5500);
  const url='https://isolated.example/purposes';
  const panel=p.getByLabel('Stepora button guide',{exact:true});
  const click=name=>panel.getByRole('button',{name,exact:true}).click();
  const visible=name=>panel.getByText(name,{exact:true}).waitFor();
  const html=`
    <nav><a href="/project/items?author=fixture-reader" onclick="event.preventDefault()">Agents</a></nav>
    <button id="open" aria-haspopup="dialog" aria-expanded="false"
      onclick="this.setAttribute('aria-expanded','true');document.querySelector('dialog').show()">Branches</button>
    <dialog aria-label="Switch branches/tags">
      <span id="dismiss" hidden>Cancel</span><button type="button" aria-labelledby="dismiss"><svg width="18" height="18"><path d="M1 1L17 17" stroke="black"/></svg></button>
      <input type="search" placeholder="Find a branch">
    </dialog>
    <form method="get"><input placeholder="Job title or skill"><input placeholder="City, State/Province or Country"></form>
    <button id="show" onclick="document.querySelector('#details').hidden=false">Job details</button>
    <style>label{display:block}</style><form id="details" hidden method="post">
      <label>First Name *<input autocomplete="given-name"></label>
      <label>Last Name *<input autocomplete="family-name"></label>
      <label>Email *<input type="email" autocomplete="email"></label>
      <label>Mobile *</label><div><custom-field><template></template><div><dial-picker></dial-picker><div><input type="text" id="contact"></div></div></custom-field></div>
    </form>
    <form><input aria-label="First Name"><input aria-label="Last Name"><input type=email aria-label="Email" id="blocked"><input type=password></form>
    <button id="leave">Leave Page</button>
    <button id="cancel">Cancel</button>
    <script>document.querySelector('dialog button').onclick=()=>document.querySelector('dialog').close()</script>`;
  await p.route(url,r=>r.fulfill({contentType:'text/html',body:html}));
  try{
    await p.goto(url);await click('Record buttons');
    for(const selector of ['#blocked','#cancel','#leave'])await p.click(selector);
    await visible('Recording · 0/20');
    const steps=['nav a','#open','dialog svg','[placeholder^=Job]','[placeholder^=City]','#show',
      '[autocomplete=given-name]','[autocomplete=family-name]','[autocomplete=email]','#contact'];
    for(const [i,selector] of steps.entries()){
      await p.click(selector);await visible('Recording · '+(i+1)+'/20');
      if(i>=6)await p.keyboard.type('CANARY_FORM_'+i);
    }
    await click('Review steps');await click('Save guide');await visible('Guide saved on this device.');
    const proof=await browser.newPage();
    await proof.goto(new URL('dashboard.html',worker.url()).href);
    const data=await proof.evaluate(async()=>JSON.stringify([await chrome.storage.local.get(null),await chrome.storage.session.get(null)]));
    assert.doesNotMatch(data,/CANARY_FORM_|fixture-reader/);
    proof.once('dialog',d=>d.accept());
    const download=proof.waitForEvent('download');
    await proof.locator('article').filter({hasText:'Focus text field'}).filter({hasText:'Follow link'}).filter({hasText:'Focus search'}).first().getByText('Export toolbar JSON').click();
    const json=await readFile(await (await download).path(),'utf8');
    assert.doesNotMatch(json,/CANARY_FORM_|fixture-reader/);
    const labels=JSON.parse(json).buttons;
    assert.equal(labels.length,10);
    assert.equal(new Set(labels.slice(-4)).size,4);
    await proof.close();
    await p.reload();await click('Start guide');
    for(const [i,selector] of steps.entries()){
      await visible('Step '+(i+1)+' of 10');
      if(i===6){
        await p.click('[autocomplete=family-name]');await p.waitForTimeout(150);await visible('Step 7 of 10');
      }
      await p.click(selector);
    }
    await visible('Guide complete');
    console.log('PASS PURPOSE 10 steps, scoped dismissal, filtered link, search, contact focus, wrong field, privacy and replay');
  }finally{await p.close()}
}
