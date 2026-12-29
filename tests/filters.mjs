import assert from 'node:assert/strict';
export async function filters(page){
  const url='https://isolated.example/filters';
  const labels=['Jobs','Date posted','Company','Workplace type','Experience level','Employment type','All filters'];
  await page.route(url,r=>r.fulfill({contentType:'text/html',body:`
    <div role="toolbar" aria-label="Search filters">
    ${labels.map((name,i)=>`<button id="f${i}" type="button" aria-haspopup="menu" aria-expanded="false"
      aria-label="${name} filter. Clicking this button displays the available options for the ${name} filter.">
      <span>${name}</span><svg width="14" height="14" aria-hidden="true"><path d="M0 0L7 8L14 0Z"/></svg>
    </button>`).join('')}
    </div>
    <ul role="menu" hidden><li role="menuitem">Sample</li></ul>
    <script>
    document.addEventListener('click',e=>{
      const button=e.target.closest('button');
      if(!button)return;
      const next=button.cloneNode(true);
      next.setAttribute('aria-expanded',String(button.getAttribute('aria-expanded')==='false'));
      button.replaceWith(next);
      document.querySelector('ul').hidden=next.getAttribute('aria-expanded')!=='true';
    });
    </script>`}));
  const panel=page.getByLabel('Stepora button guide',{exact:true});
  const click=name=>panel.getByRole('button',{name,exact:true}).click();
  const visible=text=>panel.getByText(text,{exact:true}).waitFor({timeout:4500});
  await page.goto(url);await click('Record buttons');
  const steps=labels.flatMap((name,i)=>[true,false].map(open=>async()=>{
    const button=page.locator('#f'+i);
    await button.locator(open?'span':'svg').click();
    assert.equal(await button.getAttribute('aria-expanded'),String(open),name);
  }));
  for(const [i,step] of steps.entries()){
    await step();
    await visible('Recording · '+(i+1)+'/20');
    console.log('FILTER',labels[Math.floor(i/2)],i+1);
  }
  await page.reload();
  await click('Continue recording');
  await visible('Recording · 14/20');
  await click('Review steps');await click('Save guide');await visible('Guide saved on this device.');
  await click('Start guide');
  for(const [i,step] of steps.entries()){
    await visible('Step '+(i+1)+' of '+steps.length);
    await step();
  }
  await visible('Guide complete');await click('Back to guide');await visible('Record buttons');
  console.log('PASS FILTER 14 open and close steps, reload, save and replay');
}
