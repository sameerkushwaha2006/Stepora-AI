import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

export async function trackedLinks(browser,worker){
  const p=await browser.newPage();
  p.setDefaultTimeout(6000);
  const url='https://isolated.example/tracked';
  const panel=p.getByLabel('Stepora button guide',{exact:true});
  const click=name=>panel.getByRole('button',{name,exact:true}).click();
  const visible=name=>panel.getByText(name,{exact:true}).waitFor();
  let seq=0;
  await p.route(url,r=>{
    const impression=encodeURIComponent('urn:li:page:d_flagship3_feed;CANARY+PAGE/000'+(++seq)+'==');
    const links=['Network','Jobs','Notifications'].map(name=>
      '<a href="/'+name.toLowerCase()+'/?lipi='+impression+'"><svg width="18" height="18"><rect width="18" height="18"/></svg><span>'+name+'</span></a>');
    return r.fulfill({contentType:'text/html',body:`<header><nav>${links.join(' ')}
      <button>Messaging</button></nav></header>
      <script>document.querySelector('nav').onclick=e=>{
        const link=e.target.closest('a');
        if(link){e.preventDefault();history.pushState({},'',link.href)}
      }</script>`});
  });
  const press=i=>i===3?p.click('nav button'):p.locator('nav rect').nth(i).click();
  try{
    await p.goto(url);await click('Record buttons');
    for(let i=0;i<4;i++){
      await press(i);await visible('Recording · '+(i+1)+'/20');
    }
    assert.deepEqual(await panel.locator('li').allInnerTexts(),
      ['1. Follow link','2. Follow link','3. Follow link','4. Press button']);
    await click('Review steps');await click('Save guide');await visible('Guide saved on this device.');
    const proof=await browser.newPage();
    await proof.goto(new URL('dashboard.html',worker.url()).href);
    const stored=await proof.evaluate(async()=>JSON.stringify([await chrome.storage.local.get(null),await chrome.storage.session.get(null)]));
    const privateData=/CANARY|flagship3_feed|lipi=|urn:li:page/;
    assert.doesNotMatch(stored,privateData);
    const card=proof.locator('article').filter({hasText:'isolated.example'}).filter({hasText:'Toolbar · 4 steps'}).filter({hasText:'Follow link'}).filter({hasText:'Press button'}).first();
    proof.once('dialog',d=>d.accept());
    const download=proof.waitForEvent('download');
    await card.getByText('Export toolbar JSON').click();
    const raw=await readFile(await (await download).path(),'utf8');
    assert.doesNotMatch(raw,privateData);
    assert.deepEqual(JSON.parse(raw).buttons.map(b=>b.split(':')[0]),['Link · ~Follow','Link · ~Follow','Link · ~Follow','~Press']);
    await proof.close();
    await p.goto(url);assert.equal(seq,2);await click('Start guide');
    for(let i=0;i<4;i++){
      await visible('Step '+(i+1)+' of 4');await press(i);
    }
    await visible('Guide complete');
    console.log('PASS TRACKED Network, Jobs, Notifications, Messaging 4/4, rotated IDs, replay and private export');
  }finally{await p.close()}
}
