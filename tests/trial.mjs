import assert from 'node:assert/strict';

export async function checkTrial(page,storage){
  const panel=page.getByLabel('Stepora button guide',{exact:true});
  const click=name=>panel.getByRole('button',{name,exact:true}).click();
  const visible=text=>panel.getByText(text,{exact:true}).waitFor();
  const language=panel.getByLabel('Instructions',{exact:true});
  const before=await storage();
  await click('Try draft');
  await visible('Guide paused');
  await language.selectOption('hi');
  await page.getByRole('link',{name:'Back to page one'}).click();
  await visible('Resume draft trial?');
  await click('Resume trial');
  await visible('Step 1 of 2');
  assert.equal(await language.inputValue(),'hi');
  const link=page.getByRole('link',{name:'Settings',exact:true});
  await link.evaluate(a=>a.href='/reading/options?sample=PRIVATE_TRIAL');
  await link.click();
  await visible('Resume draft trial?');
  await visible('Next: Grid. Check you are on the right page.');
  const mid=await storage();
  assert.deepEqual(mid.local,before.local);
  assert.doesNotMatch(JSON.stringify(mid.session),/PRIVATE_TRIAL|reading\/options/);
  await click('Resume trial');
  await visible('Step 2 of 2');
  await visible('“Grid” दबाएँ।');
  await language.selectOption('en');
  await page.getByRole('button',{name:'Grid',exact:true}).click();
  await visible('Draft walkthrough complete. Review before saving.');
  await page.reload();
  await click('Review draft');
  await visible('1. Link · Settings');
  await visible('2. Grid');
  assert.deepEqual((await storage()).local,before.local);
  console.log('PASS unsaved multi-page trial, explicit resume, language, URL exclusion and restored draft');
}
