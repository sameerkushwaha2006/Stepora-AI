import assert from 'node:assert/strict';

export async function checkPlacement(page){
  const panel=page.getByLabel('Stepora button guide',{exact:true});
  const click=name=>panel.getByRole('button',{name,exact:true}).click();
  await page.setViewportSize({width:360,height:640});
  await page.evaluate(()=>{
    const f=document.createElement('form');
    f.id='edge-test';
    f.style.cssText='position:fixed;inset:auto 8px 10px auto;margin:0;padding:0;z-index:100;width:240px';
    f.innerHTML='<label>District<input required></label>';
    document.body.append(f);
  });
  const field=page.locator('#edge-test input');
  async function exposed(){
    await page.waitForFunction(()=>{
      const el=document.querySelector('#edge-test input');
      const r=el.getBoundingClientRect();
      return [r.left+2,r.right-2].every(x=>[r.top+2,r.bottom-2].every(y=>
        document.elementFromPoint(x,y)===el||document.elementFromPoint(x,y)===el.parentElement));
    },null,{timeout:2000});
    const rect=await field.boundingBox(),box=await panel.boundingBox();
    assert.ok(box.y>=0&&box.y+box.height<=page.viewportSize().height+1);
    assert.ok(rect.y>=box.y+box.height||rect.y+rect.height<=box.y||
      rect.x>=box.x+box.width||rect.x+rect.width<=box.x,'field intersects panel');
  }
  await click('Guide form fields');
  await click('Guide form 3');
  await exposed();
  await click('Focus field');
  await field.fill('SYNTHETIC_TEST_ROLE');
  await page.locator('#edge-test').evaluate(f=>Object.assign(f.style,{top:'8px',bottom:'auto'}));
  await exposed();
  assert.ok(await field.evaluate(el=>document.activeElement===el));
  await page.setViewportSize({width:1024,height:600});
  await page.locator('#edge-test').evaluate(f=>Object.assign(f.style,{top:'auto',bottom:'16px'}));
  await exposed();
  await page.setViewportSize({width:360,height:340});
  await page.locator('#edge-test').evaluate(f=>Object.assign(f.style,{top:'94px',bottom:'auto'}));
  await exposed();
  assert.equal(await field.inputValue(),'SYNTHETIC_TEST_ROLE');
  const before=await panel.boundingBox();
  await click('Move');
  const after=await panel.boundingBox();
  assert.ok(Math.abs(after.y-before.y)>50);
  await click('Move');
  await click('Stop guidance');
  assert.equal(await panel.getAttribute('data-manual'),null);
  assert.equal(await panel.getAttribute('data-dock'),null);
  await page.locator('#edge-test').evaluate(f=>f.remove());
  await page.setViewportSize({width:1280,height:720});
  console.log('PASS panel clearance, fixed fields, focus, resize and cleanup');
}
