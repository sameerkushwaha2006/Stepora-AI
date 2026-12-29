export async function audit(browser,worker){
  const button='<button id="popup" aria-haspopup="menu" aria-expanded="false" onclick="setTimeout(()=>this.setAttribute(\'aria-expanded\',\'true\'),300)">Topics</button><button id="items">Archives list</button>';
  const frame='<iframe src="/embedded"></iframe>';
  for(const [key,markup,run] of [
    ['popupSlow',button,async p=>{await p.click('#popup');await p.waitForTimeout(500);await p.click('#items')}],
    ['popupFast',button,async p=>{await p.click('#popup');await p.waitForTimeout(60);await p.click('#items')}],
    ['popupFastAgain',button,async p=>{await p.click('#popup');await p.waitForTimeout(100);await p.click('#items')}],
    ['popupLongHold','<button aria-haspopup="menu" aria-expanded="false" onclick="this.setAttribute(\'aria-expanded\',\'true\')">Topics</button>',p=>p.click('button',{delay:980})],
    ['searchPair','<input type=search aria-label="Search products"><input type=search aria-label="Search locations">',async p=>{await p.locator('input').first().click();await p.locator('input').last().click()}],
    ['separateSearch','<header><input type=search aria-label="Search products"></header><main><input type=search aria-label="Search locations"></main>',async p=>{await p.locator('input').first().click();await p.locator('input').last().click()}],
    ['labelledCode','<label for="x">One-time password</label><input id="x" type=text>',p=>p.click('#x')],
    ['ariaCode','<input type=text aria-label="One-time password">',p=>p.click('input')],
    ['linkedCode','<span id="hint">One-time password</span><input type=text aria-labelledby="hint">',p=>p.click('input')],
    ['password','<input type=password>',p=>p.click('input')],
    ['repeat','<input type=search><p>Spacer</p>',async p=>{await p.click('input');await p.click('p');await p.click('input')}],
    ['frameVisible',frame,p=>p.frameLocator('iframe').locator('button').click()],
    ['frameRevealed','<div hidden>'+frame+'</div>',async p=>{await p.evaluate(()=>document.querySelector('div[hidden]').hidden=false);await p.waitForTimeout(200);await p.frameLocator('iframe').locator('button').click()}],
    ['frameMounted','<main></main>',async p=>{await p.evaluate(()=>document.querySelector('main').innerHTML='<iframe src="/embedded"></iframe>');await p.waitForTimeout(250);await p.frameLocator('iframe').locator('button').click()}],
    ['wrongReplay','<input type=search aria-label="Search jobs" id="jobs">',p=>p.click('#jobs')],
    ['sameReplay','<input type=search aria-label="Search jobs" id="jobs">',p=>p.click('#jobs')]
  ]){
    const p=await browser.newPage();p.setDefaultTimeout(3800);
    try{
      await p.route('https://isolated.example/embedded',r=>r.fulfill({contentType:'text/html',body:'<button type=button aria-controls="panel" aria-expanded="false">Topics</button><div id="panel"></div><script>document.querySelector("button").addEventListener("click",function(){this.setAttribute("aria-expanded","true")})</script>'}));
      await p.route('https://isolated.example/audit',r=>r.fulfill({contentType:'text/html',body:'<script>window.clicks=0;document.addEventListener("click",e=>{if(e.target.matches("button"))window.clicks++})</script>'+markup}));
      await p.goto('https://isolated.example/audit');
      const panel=p.getByLabel('Stepora button guide',{exact:true});
      const click=name=>panel.getByRole('button',{name,exact:true}).click();
      await click('Record buttons');await run(p);await p.waitForTimeout(950);
      console.log('AUDIT',key,await panel.locator('h2').innerText(),JSON.stringify(await panel.locator('li').allInnerTexts()),await p.evaluate(()=>window.clicks),await p.locator('#popup').count()?await p.locator('#popup').getAttribute('aria-expanded'):'');
      if(key.startsWith('frame'))console.log('AUDIT expanded',key,await p.frameLocator('iframe').locator('button').getAttribute('aria-expanded'));
      if(key.endsWith('Replay')){
        await click('Review steps');await click('Save guide');await panel.getByText('Guide saved on this device.').waitFor();
        if(key==='wrongReplay')await p.evaluate(()=>document.querySelector('#jobs').outerHTML='<input id="cities" type=search aria-label="Search cities">');
        await click('Start guide');await p.waitForTimeout(400);
        console.log('AUDIT before',key,await panel.locator('h2').innerText(),await p.locator('input').evaluate(e=>[e.id,e.style.outline]));
        await p.locator('input').click();await p.waitForTimeout(500);
        console.log('AUDIT after',key,await panel.locator('h2').innerText());
      }
    }catch(e){console.log('AUDIT ERROR',key,e.message.slice(0,210))}finally{await p.close()}
  }
}
