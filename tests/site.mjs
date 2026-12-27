import { chromium } from 'playwright';
import { resolve, join } from 'node:path';
import { tmpdir } from 'node:os';
import { cp, mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { server } from '../demo/server.mjs';
import assert from 'node:assert/strict';

// Headless Chromium cannot click toolbar icons. Only the disposable test copy
// injects automatically, and only on the local practice page.
const dir=await mkdtemp(join(tmpdir(),'stepora-'));
let browser;
try {
  await cp(resolve('dist'),dir,{recursive:true});
  const manifest=JSON.parse(await readFile(join(dir,'manifest.json'),'utf8'));
  assert.deepEqual(manifest.permissions,['storage','activeTab','scripting']);
  assert.equal(manifest.host_permissions,undefined);
  assert.equal(manifest.content_scripts.some(item=>item.js.includes('site.js')),false);
  manifest.content_scripts.push({matches:['http://127.0.0.1/practice'],js:['site.js']});
  await writeFile(join(dir,'manifest.json'),JSON.stringify(manifest));
  browser=await chromium.launchPersistentContext('',{channel:'chromium',headless:true,
    args:['--disable-extensions-except='+dir,'--load-extension='+dir]});
  const page=await browser.newPage();
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(6000);
  const button=name=>page.getByRole('button',{name,exact:true});
  const click=name=>button(name).click();
  const visible=text=>page.getByText(text,{exact:true}).waitFor();
  await page.goto('http://127.0.0.1:4173/practice');
  await click('Settings');
  await click('Appearance');
  await click('Dark');
  assert.equal(await button('Start guide').count(),0);
  await page.reload();
  await click('Record buttons');
  await page.evaluate(()=>{
    document.querySelector('main').insertAdjacentHTML('beforeend',
      '<form><button type="button">Next</button></form><button>private@example.test</button>');
  });
  await click('Next');
  await page.getByRole('status').waitFor();
  await click('private@example.test');
  await visible('Recording · 0/20');
  await click('Settings');
  await click('Appearance');
  await click('Light');
  await click('Undo last');
  await click('Dark');
  await click('Review steps');
  await visible('3. Dark');
  await click('Save guide');
  await visible('Guide saved on this device.');
  console.log('PASS explicit recording, form exclusion, unknown label rejection, undo and save');
  await page.reload();
  await page.selectOption('#layout','Duplicate');
  await click('Start guide');
  await visible('Multiple matches for “Settings”. Waiting for one visible button.');
  await page.selectOption('#layout','Missing');
  await visible('Waiting for “Settings”. Return to the correct view.');
  await page.selectOption('#layout','Renamed');
  await click('Confirm new label');
  await visible('Choose “Preferences”.');
  await click('Preferences');
  await visible('Choose “Appearance”.');
  await click('Appearance');
  await visible('Choose “Dark”.');
  await click('Light');
  await visible('Step unchanged. Check the current button and return if needed.');
  await click('Dark');
  await visible('Guide complete');
  assert.equal(await page.locator('article').getAttribute('class'),'dark');
  await click('Back to guide');
  page.once('dialog',d=>d.accept());
  await click('Delete guide');
  await visible('Guide deleted.');
  await click('Close Stepora');
  await page.locator('#stepora-button-panel').waitFor({state:'detached'});
  await page.reload();
  await visible('Teach a workflow');
  assert.deepEqual(errors,[]);
  console.log('PASS persistence, missing, ambiguous, alias confirmation, wrong step, completion and deletion');
} finally {
  await browser?.close();
  server.close();
  await rm(dir,{recursive:true,force:true});
}
