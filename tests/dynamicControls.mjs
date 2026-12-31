import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

export async function dynamicControls(browser,worker){
  const p=await browser.newPage();p.setDefaultTimeout(8000);
  const url='https://isolated.example/dynamic-controls';
  const panel=p.getByLabel('Stepora button guide',{exact:true});
  const click=name=>panel.getByRole('button',{name,exact:true}).click();
  const visible=text=>panel.getByText(text,{exact:true}).waitFor({timeout:7000});
  const target=css=>p.locator(css);
  await p.route(url,r=>r.fulfill({contentType:'text/html',body:`
<style>header,aside{width:400px} .trigger,.toggle,.dropdownHeading,.notification-container{cursor:pointer;display:block;padding:5px;width:170px;height:30px} .notification-bell{width:20px;height:20px;display:inline-block;background:#aaa} svg{width:18px;height:18px}</style>
<header>
 <div class="notification-container" id="notice"><span class="notification-bell"></span><span class="badge">24</span></div>
 <span class="trigger" id="menu"><span>Topics</span><svg class="down-chevron"><path d="M1 1H15V15H1Z"/></svg></span>
 <span class="toggle" id="search"><img alt="search icon" width="18" height="18"></span>
 <div id="popup" hidden><a href="#topics">Articles</a></div>
 <div id="searcharea" hidden><input type=search aria-label="Search library"></div>
</header><aside>
 <div class="dropdownHeading" id="topic"><span>Fundamentals</span><i></i></div>
 <button id="more" type=button aria-expanded=false>More topics</button>
 <button id="next">Browse library</button>
 <div data-private class="dropdownHeading" id="private">PRIVATE_CONTENT</div>
 <div class="dropdownHeading" id="unsafe">Delete records</div>
 <input type=password id="pw"><input type=text autocomplete=one-time-code id="otp">
</aside><main><a href="/dynamic-destination" id="link">Read documentation</a></main>
<script>
 notice.onclick=()=>notice.querySelector('.badge').textContent=String(Number(notice.querySelector('.badge').textContent)+1);
 menu.onclick=()=>popup.hidden=!popup.hidden;
 search.onclick=()=>searcharea.hidden=!searcharea.hidden;
 topic.onclick=()=>topic.replaceWith(topic.cloneNode(true));
 more.onclick=()=>setTimeout(()=>more.setAttribute('aria-expanded','true'),200);
</script>`}));
  await p.route('https://isolated.example/dynamic-destination',r=>r.fulfill({contentType:'text/html',body:'<h1>Documentation</h1>'}));
  try{
    await p.goto(url);
    await click('Record buttons');
    await target('#private').click();await target('#unsafe').click();
    await target('#pw').fill('PRIVATE_PASSWORD');await target('#otp').fill('PRIVATE_OTP');
    await visible('Recording · 0/20');
    const steps=['#notice .notification-bell','#menu svg path','#search img','#searcharea input','#topic span','#more','#next','#link'];
    for(let i=0;i<steps.length;i++){
      await target(steps[i]).click();
      if(i===steps.length-1){await p.waitForURL('**/dynamic-destination');await click('Continue recording')}
      await visible('Recording · '+(i+1)+'/20');
    }
    const names=await panel.locator('li').allInnerTexts();
    assert.deepEqual(names,['1. Activate control','2. Activate control','3. Activate control','4. Focus search','5. Activate control','6. Open menu','7. Press button','8. Follow link']);
    await click('Review steps');await click('Save guide');await visible('Guide saved on this device.');
    const saved=await worker.evaluate(async()=>JSON.stringify(await chrome.storage.local.get(null)));
    assert.doesNotMatch(saved,/PRIVATE_PASSWORD|PRIVATE_OTP|PRIVATE_CONTENT|Fundamentals|dynamic-destination/);
    const proof=await browser.newPage();
    await proof.goto(new URL('dashboard.html',worker.url()).href);
    const download=proof.waitForEvent('download');
    proof.once('dialog',d=>d.accept());
    await proof.locator('article').filter({hasText:'Activate control'}).getByText('Export toolbar JSON').click();
    const exported=await readFile(await (await download).path(),'utf8');
    assert.doesNotMatch(exported,/PRIVATE_|Fundamentals|dynamic-destination/);
    assert.equal(JSON.parse(exported).buttons.length,steps.length);await proof.close();
    await p.goto(url);await click('Start guide');
    for(let i=0;i<steps.length;i++){
      await visible('Step '+(i+1)+' of '+steps.length);
      await p.waitForFunction(css=>{for(let n=document.querySelector(css);n;n=n.parentElement)if(n.style?.outlineColor==='rgb(112, 71, 235)')return true;return false},steps[i]);
      await target(steps[i]).click();
    }
    await visible('Guide complete');
    console.log('PASS GENERIC BROWSER 8 recorded and saved actions, exact highlights, dynamic DOM replacement, credential exclusion, export and replay');
  }finally{await p.close()}
}
