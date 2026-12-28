import { chromium } from 'playwright';
import { readFile } from 'node:fs/promises';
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
  const manifest=JSON.parse(await readFile(resolve(dir,'manifest.json'),'utf8'));
  for(const size of [16,32,48,128]){
    const file=manifest.icons[size];
    if(size<=32)assert.equal(manifest.action.default_icon[size],file);
    const bytes=await readFile(resolve(dir,file));
    assert.deepEqual(await page.evaluate(async data=>{
      const image=await createImageBitmap(new Blob([Uint8Array.from(data)],{type:'image/png'}));
      return [image.width,image.height];
    },Array.from(bytes)),[size,size]);
  }
  console.log('PASS Chrome icon decoding at 16, 32, 48 and 128 pixels');
  page.on('pageerror', e => errors.push(e.message));
  await page.goto('http://127.0.0.1:4173/welcome?lang=hi');
  assert.equal(await page.locator('#hint').getAttribute('lang'),'hi');
  for(const width of [360,768,1280]){
    await page.setViewportSize({width,height:800});
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  }
  await page.getByRole('button',{name:'Library',exact:true}).click();
  await page.getByText(/आउटलाइन वाला/).waitFor();
  await page.locator('#lang').selectOption('bn');
  await page.locator('#buttons .target').press('Enter');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  await page.getByText(/হয়ে গেছে/).waitFor();
  assert.equal(await page.locator('#work').getAttribute('class'),'workspace night');
  await page.locator('#reset').click();
  await page.getByText('Step 1 of 3',{exact:true}).waitFor();
  console.log('PASS landing widths, language, wrong turn, keyboard and restart');
  await page.goto('http://127.0.0.1:4173/');
  const click = name => page.getByRole('button',{name,exact:true}).click();
  const visible = name => page.getByText(name,{exact:true}).waitFor();
  const layout = name => page.locator('#layout').selectOption(name);
  await click('Record walkthrough');
  await page.locator('#apply[data-stepora-target]').click();
  await page.fill('input[autocomplete=off]','PRIVATE_SAMPLE');
  await layout('Missing');
  await page.locator('#district').press('ArrowDown');
  await visible('Guide paused');
  await page.locator('#district').press('ArrowUp');
  await page.locator('#district[data-stepora-target]').waitFor();
  await layout('Original');
  console.log('PASS recording detects cleared district during a missing Preview');
  await page.locator('#district[data-stepora-target]').press('ArrowDown');
  await page.locator('button[data-stepora-target]').waitFor();
  await click('Preview');
  await visible('Saved on this device');
  console.log('PASS record');
  const worker=context.serviceWorkers()[0] ?? await context.waitForEvent('serviceworker',{timeout:8000});
  const dashboard=await context.newPage();
  dashboard.setDefaultTimeout(5000);
  await dashboard.goto('chrome-extension://'+new URL(worker.url()).host+'/dashboard.html');
  await dashboard.getByText('Merit scholarship').waitFor();
  await dashboard.getByLabel('Find guides').fill('unknown');
  await dashboard.getByText(/No matching guides/).waitFor();
  await dashboard.getByLabel('Find guides').fill('district');
  await dashboard.getByText('Share link').click();
  assert.equal(await dashboard.getByText(/Review for cloud sharing/).getAttribute('href'),
    'https://stepora-guides.vercel.app/share#stepora=1.Apply.District.Preview');
  const link=await dashboard.getByLabel('Practice link').inputValue();
  assert.equal(link,'http://127.0.0.1:4173/#stepora=1.Apply.District.Preview');
  const shareUrl=await dashboard.getByText(/Temporary link/).getAttribute('href');
  const creator=await context.newPage();
  creator.setDefaultTimeout(6000);
  await creator.goto(shareUrl);
  await creator.getByText('Show offline QR for a phone').click();
  await creator.locator('canvas').waitFor();
  assert.ok(await creator.locator('canvas').evaluate(el=>el.width>200));
  await creator.getByText('Create 30-minute link').click();
  const url=await creator.getByLabel('Temporary guide link').inputValue();
  assert.match(url,/\/share#view=[a-f0-9]{48}$/);
  const plain=await chromium.launch({channel:'chromium',headless:true});
  try{
    const guest=await plain.newPage();
    guest.setDefaultTimeout(6000);
    await guest.goto(url);
    await guest.getByText('Choose a district from the list.').waitFor();
    await guest.getByLabel('Find a step').fill('জেলা');
    await guest.getByText('Step 2',{exact:true}).waitFor();
    await guest.getByLabel('Find a step').fill('unrelated');
    await guest.getByText(/No clear match/).waitFor();
    await guest.getByLabel('Guide language').selectOption('bn');
    assert.equal(await guest.locator('ol[lang="bn"] li').count(),3);
    await creator.getByText('Refresh opens').click();
    await creator.getByText(/Opens 1/).waitFor();
    await creator.getByText('Revoke link').click();
    await creator.getByText(/Link revoked/).waitFor();
    await guest.reload();
    await guest.getByText(/This guide is unavailable/).waitFor();
    assert.equal(await guest.locator('li').count(),0);
  }finally{await plain.close();await creator.close()}
  console.log('PASS QR rendering, extension-free reader, Bengali steps, count and revoked reload');
  await dashboard.getByText('Remove',{exact:true}).click();
  await dashboard.getByText('Confirm removal').click();
  await dashboard.getByText(/Record a walkthrough/).waitFor();
  await page.goto('http://127.0.0.1:4173/practice');
  await page.goto(link+'.PRIVATE_SAMPLE');
  await visible('Invalid guide link. Nothing was saved.');
  await page.goto('http://127.0.0.1:4173/practice');
  await page.goto(link);
  await visible('Review imported guide');
  assert.equal(await dashboard.locator('article').count(),0);
  await click('Save imported guide');
  await visible('Saved on this device');
  await dashboard.getByText('Merit scholarship').waitFor();
  await dashboard.close();
  console.log('PASS dashboard, filter, removal, invalid link, explicit import and sync');
  await click('Reload demo');
  await layout('Moved');
  await click('Start guide');
  await visible('Step 1 of 3');
  await visible('0 of 3 steps completed');
  await page.locator('button[data-stepora-target]').press('Enter');
  await visible('Step 2 of 3');
  await page.locator('#district[data-stepora-target]').press('ArrowDown');
  await visible('Step 3 of 3');
  await page.locator('button[data-stepora-target]').press('Enter');
  await visible('Guide complete');
  console.log('PASS reload, changed IDs, keyboard navigation');
  await click('Reload demo');
  await click('Start guide');
  await page.locator('#apply[data-stepora-target]').click();
  await page.locator('#district[data-stepora-target]').press('ArrowDown');
  await page.locator('button[data-stepora-target]').waitFor();
  for(const name of ['Duplicate','Missing','Renamed']){
    await layout(name);
    await visible('Guide paused');
    if(name==='Renamed') await visible('Confirm new label');
    assert.equal(await page.locator('[data-stepora-target]').count(),0);
    console.log('PASS pause on '+name);
  }
  const instructions = page.getByLabel('Instructions');
  await instructions.selectOption('hi');
  await visible('गाइड रुकी है');
  await visible('नए नाम की पुष्टि करें');
  await instructions.selectOption('bn');
  await visible('নতুন নাম নিশ্চিত করুন');
  await page.locator('#district').press('ArrowUp');
  await page.locator('#district[data-stepora-target]').waitFor();
  await instructions.selectOption('en');
  await page.locator('#district').press('ArrowDown');
  await click('Confirm new label');
  await page.locator('button[data-stepora-target]').waitFor();
  await visible('Step 3 of 3');
  await visible('Click “Review application” to check your details.');
  await click('Review application');
  await visible('Guide complete');
  await click('Reload demo');
  await click('Delete local guide');
  await click('Confirm delete');
  await page.getByText('Start guide',{exact:true}).waitFor({state:'detached'});
  await page.reload();
  await visible('Record walkthrough');
  assert.equal(await page.getByText('Start guide',{exact:true}).count(),0);
  await click('Record walkthrough');
  await page.locator('#apply[data-stepora-target]').click();
  await page.fill('input[autocomplete=off]', 'secret@example.test');
  await page.evaluate(()=>{
    for (const type of ['password','file','text']){
      const el=document.createElement('input');
      el.type=type;
      el.id='fake-'+type;
      document.querySelector('#form').append(el);
    }
  });
  await page.fill('#fake-password','SECRET_PASSWORD');
  await page.fill('#fake-text','321098');
  await page.locator('#fake-file').setInputFiles({name:'private.txt',mimeType:'text/plain',buffer:Buffer.from('PRIVATE')});
  for(const id of ['year','programme','district']) {
    await page.locator('#'+id).press('ArrowDown');
    await page.locator('aside li').filter({hasText:new RegExp(id,'i')}).waitFor();
  }
  await page.locator('#preview[data-stepora-target]').click();
  await visible('Saved on this device');
  await click('Reload demo');
  const pendingDownload = page.waitForEvent('download');
  await click('Export JSON');
  const file = await (await pendingDownload).path();
  const data = JSON.parse(await readFile(file,'utf8'));
  assert.deepEqual(data,{origin:'http://127.0.0.1:4173',version:1,steps:['Apply','Year','Programme','District','Preview']});
  await click('Delete local guide');
  await click('Confirm delete');
  await page.getByText('Start guide',{exact:true}).waitFor({state:'detached'});
  await visible('Record walkthrough');
  const upload = page.locator('aside input[type=file]');
  for(const bad of [{...data,origin:'https://example.org'}, {...data,steps:['Apply','Submit','Preview']},
    {...data,private:'SECRET'}, {...data,version:2}, {...data,steps:['Apply','District','District','Preview']}]){
    await upload.setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(bad))});
    await page.getByRole('alert').waitFor();
    assert.equal(await page.getByText('Start guide',{exact:true}).count(),0);
  }
  await upload.setInputFiles(file);
  await visible('Review imported guide');
  await click('Save imported guide');
  await visible('Saved on this device');
  await click('Reload demo');
  const language = page.getByLabel('Instructions');
  await language.selectOption('hi');
  await click('Start guide');
  await visible('फॉर्म खोलने के लिए Apply दबाएँ।');
  await page.locator('#apply[data-stepora-target]').click();
  await language.selectOption('bn');
  await visible('Year থেকে আপনার শিক্ষাবর্ষ বেছে নিন।');
  for(const id of ['year','programme','district']) {
    await page.locator('#'+id+'[data-stepora-target]').press('ArrowDown');
  }
  await page.locator('#preview[data-stepora-target]').waitFor();
  await page.locator('#year').press('ArrowUp');
  await page.locator('#district').press('ArrowUp');
  await page.locator('#year[data-stepora-target]').press('ArrowDown');
  await page.locator('#district[data-stepora-target]').press('ArrowDown');
  await page.locator('#preview[data-stepora-target]').click();
  await visible('Guide complete');
  console.log('PASS custom order, redaction, import validation, Hindi and Bengali replay');
  await click('Reload demo');
  await click('Edit steps');
  await click('Move District up');
  await click('Remove Year');
  await click('Save as copy');
  await visible('Saved on this device');
  await click('Reload demo');
  const saved=page.getByLabel('Saved guides',{exact:true});
  await visible('Saved guides · 2');
  assert.equal(await saved.locator('option:checked').textContent(),'District → Programme');
  await saved.selectOption({label:'Year → Programme → District'});
  await click('Delete local guide');
  await click('Keep guide');
  await visible('Saved guides · 2');
  await click('Delete local guide');
  await click('Confirm delete');
  await visible('Saved guides · 1');
  await click('Start guide');
  await visible('Step 1 of 4');
  await click('Voice off');
  await visible('Voice on');
  await click('Repeat');
  await click('Voice on');
  await click('Apply');
  for(const id of ['district','programme']) await page.locator('#'+id+'[data-stepora-target]').press('ArrowDown');
  await page.locator('#preview[data-stepora-target]').click();
  await visible('Guide complete');
  console.log('PASS edit, library selection, cancel/delete, voice controls and edited playback');
  assert.deepEqual(errors,[]);
  console.log('PASS confirmed rename and deletion');
} finally {
  await context?.close();
  server.close();
}
