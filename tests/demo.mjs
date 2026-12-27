import { chromium } from 'playwright';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
import { server } from '../demo/server.mjs';

const dir = resolve('dist');
let context;
try {
  context = await chromium.launchPersistentContext('', {
    channel:'chromium', headless:true,
    args:['--disable-extensions-except='+dir,'--load-extension='+dir]
  });
  const page = await context.newPage();
  page.setDefaultTimeout(3500);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto('http://127.0.0.1:4173/');
  const click = name => page.getByRole('button',{name,exact:true}).click();
  const visible = name => page.getByText(name,{exact:true}).waitFor();
  const layout = name => page.locator('#layout').selectOption(name);
  await click('Record walkthrough');
  await click('Apply');
  await page.fill('input','PRIVATE_SAMPLE');
  await page.selectOption('#district','Kolkata');
  await click('Preview');
  await visible('Saved on this device');
  console.log('PASS record');
  await click('Reload demo');
  await layout('Moved');
  await click('Start guide');
  await visible('Step 1 of 3');
  await page.keyboard.press('Enter');
  await visible('Step 2 of 3');
  await page.keyboard.press('ArrowDown');
  await visible('Step 3 of 3');
  await page.keyboard.press('Enter');
  await visible('Guide complete');
  console.log('PASS reload, changed IDs, keyboard navigation');
  await click('Reload demo');
  await click('Start guide');
  await click('Apply');
  await page.selectOption('#district','Howrah');
  for(const name of ['Duplicate','Missing','Renamed']){
    await layout(name);
    await visible('Guide paused');
    if(name==='Renamed') await visible('Confirm new label');
    assert.equal(await page.locator('[data-stepora-target]').count(),0);
    console.log('PASS pause on '+name);
  }
  await click('Confirm new label');
  await visible('Step 3 of 3');
  await click('Review application');
  await visible('Guide complete');
  await click('Reload demo');
  await click('Delete local guide');
  await page.getByText('Start guide',{exact:true}).waitFor({state:'detached'});
  await page.reload();
  await visible('Record walkthrough');
  assert.equal(await page.getByText('Start guide',{exact:true}).count(),0);
  assert.deepEqual(errors,[]);
  console.log('PASS confirmed rename and deletion');
} finally {
  await context?.close();
  server.close();
}
