export async function audit(browser){
 const menu='<button id="trigger" aria-haspopup="menu" aria-expanded="false" onclick="setTimeout(()=>this.setAttribute(\'aria-expanded\',\'true\'),550)">Topics</button>';
 const next='<button id="next">Browse topics</button>';
 const link='<a id="link" href="/audit-extra-result">Browse topics</a>';
 const seed='<button id="seed">Browse library</button>';
 const combo=`<input id="cities" role="combobox" aria-controls="options" aria-autocomplete="list" aria-expanded="false" onclick="this.setAttribute('aria-expanded','true');document.querySelector('ul').hidden=false">
 <ul hidden id="options" role="listbox"><li id="choice" role="option">Sample</li></ul>
 <script>
 const input=document.querySelector('input'),item=document.querySelector('li');
 function choose(){input.value='Sample';input.setAttribute('aria-expanded','false');document.querySelector('ul').hidden=true}
 item.onclick=choose;
 input.onkeydown=e=>{if(e.key==='ArrowDown')input.setAttribute('aria-activedescendant','choice');if(e.key==='Enter')choose()};
 </script>`;
 for(const key of ['normalNav','fastNav','slowReview','fastReview','discard','checkAfter','checkFast','mousePick','keyboardPick','nativeSelect','scopeSame','scopeChanged','namedPair','genericPair']){
 const p=await browser.newPage();p.setDefaultTimeout(4500);
 try{
 const panel=p.getByLabel('Stepora button guide',{exact:true});
 const click=name=>panel.getByRole('button',{name,exact:true}).click();
 const log=async()=>console.log('OBS',key,await panel.locator('h2').innerText(),JSON.stringify(await panel.locator('li').allInnerTexts()));
 const url='https://isolated.example/audit-extra';
 const body=key.endsWith('Pick')?combo:key==='nativeSelect'?'<select aria-label="Choice"><option>A</option><option>B</option></select>':
 key.startsWith('scope')?'<section role="region" aria-label="Products">'+next+'</section>':
 key.endsWith('Pair')?['Products','Locations'].map(name=>'<input type=search id="'+name+'" aria-label="'+(key==='namedPair'?name:'Search')+'">').join(''):
 seed+menu+next+link+'<input type=checkbox aria-label="Large icons">';
 await p.route(url,r=>r.fulfill({contentType:'text/html',body}));
 await p.route(url+'-result',r=>r.fulfill({contentType:'text/html',body:'<h1>Topics</h1>'}));
 await p.goto(url);await click('Record buttons');
 if(key.endsWith('Pick')){
  await p.click('input');
  if(key==='mousePick')await p.click('#choice');
  else {await p.keyboard.press('ArrowDown');await p.keyboard.press('Enter')}
  console.log('OBS selected',key,await p.locator('input').evaluate(e=>e.value==='Sample'));
 }else if(key==='nativeSelect'){
  await p.locator('select').press('ArrowDown');console.log('OBS selected',key,await p.locator('select').evaluate(e=>e.selectedIndex===1));
 }else if(key.endsWith('Pair')){
  await p.click('#Products');await p.click('#Locations');
 }else if(key.startsWith('scope')){
  await p.click('#next');await click('Review steps');await click('Save guide');await panel.getByText('Guide saved on this device.').waitFor();
  if(key==='scopeChanged')await p.locator('section').evaluate(el=>el.outerHTML='<section role="region" aria-label="Locations"><button id="other">Browse topics</button></section>');
  await click('Start guide');await p.waitForTimeout(300);await log();await p.locator('section button').click();
 }else{
  await p.click('#seed');await panel.getByText('Recording · 1/20').waitFor();
  await p.click('#trigger');await p.waitForTimeout(['normalNav','slowReview','checkAfter'].includes(key)?750:60);
  if(key.endsWith('Nav')){
   await p.click('#link');await p.locator('h1').waitFor();await panel.locator("h2").waitFor();console.log("OBS nav",key,await panel.locator("h2").innerText());await click('Continue recording');
  }else if(key.startsWith('check')){
   await p.click('input');console.log('OBS checked',key,await p.isChecked('input'));
  }else{
   await p.click('#next');await click(key==='discard'?'Discard':'Review steps');
  }
 }
 await p.waitForTimeout(850);await log();
 }catch(e){console.log('OBS ERROR',key,e.message.slice(0,180))}finally{await p.close()}
 }
}
