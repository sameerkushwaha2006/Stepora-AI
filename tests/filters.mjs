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
  for(const [i,label] of labels.entries()){
    await page.locator('#f'+i+' span').click();
    await page.waitForTimeout(850);
    console.log('FILTER',label,await panel.locator('h2').innerText());
  }
}
