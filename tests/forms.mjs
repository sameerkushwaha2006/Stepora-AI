import assert from 'node:assert/strict';
export async function checkForms(page){
  const panel=page.getByLabel('Stepora button guide',{exact:true});
  const click=name=>panel.getByRole('button',{name,exact:true}).click();
  const visible=text=>panel.getByText(text,{exact:true}).waitFor();
  await page.evaluate(()=>{
    window.submissions=0;
    document.addEventListener('submit',()=>window.submissions++);
    const forms=['type="password"','autocomplete="one-time-code"','autocomplete="cc-number"'];
    for(const attr of forms){
      const f=document.createElement('form');
      f.innerHTML='<label>State<input></label><input '+attr+'>';
      document.body.append(f);
    }
    document.forms[1].insertAdjacentHTML('beforeend','<label>District<input></label><label>District<input></label><label>State<input aria-label="City"></label><label>Private field<input value="HIDDEN_TEST"></label>');
  });
  await click('Guide form fields');
  await visible('Workshop → Time slot → Language');
  await visible('Job title → City → Work mode → Experience level');
  assert.equal(await panel.getByRole('button',{name:/^Guide form \d/}).count(),2);
  await click('Guide form 1');
  await visible('Workshop · Required');
  await click('Next field');
  await click('Previous field');
  await visible('Workshop · Required');
  await click('Next field');
  await click('Next field');
  await page.locator('#toggle-location').click();
  await visible('The form changed. Review the fields again.');
  await click('Resume at District');
  await visible('2 of 4 steps completed');
  await click('Focus field');
  assert.equal(await page.evaluate(()=>document.activeElement.closest('label').id),'location');
  await page.locator('#toggle-location').click();
  await click('Resume at Language');
  await visible('2 of 3 steps completed');
  const time=page.locator('form').first().locator('select').nth(1);
  await time.evaluate(el=>el.required=false);
  await visible('Resume at Time slot');
  // Change again while paused. A stale confirmation must never advance.
  await time.evaluate(el=>el.required=true);
  await click('Resume at Time slot');
  assert.equal(await panel.getByRole('button',{name:/^Resume at/}).count(),0);
  await click('Guide form 1');
  await visible('0 of 3 steps completed');
  await click('Stop guidance');
  console.log('PASS resume after adding and removing a field, changed requirement and stale confirmation');
  await click('Guide form fields');
  await panel.getByLabel('Guidance language').selectOption('hi');
  await visible('पद का नाम → शहर → काम का तरीका → अनुभव का स्तर');
  await click('निर्देश लें · फ़ॉर्म 2');
  await visible('पद का नाम · अनिवार्य');
  await visible('जिस पद की तलाश है उसका नाम लिखें।');
  await visible('आवाज़ बंद');
  await click('फ़ील्ड पर जाएँ');
  assert.equal(await page.evaluate(()=>document.activeElement.id),'role');
  await page.locator('#role').fill('SYNTHETIC_TEST_ROLE');
  await click('अगली फ़ील्ड');
  await panel.getByLabel('निर्देशों की भाषा').selectOption('bn');
  await visible('আপনার শহরের নাম লিখুন।');
  await visible('4টির মধ্যে 1টি ধাপ শেষ');
  await page.locator('#city').evaluate(el=>el.disabled=true);
  await visible('ফর্ম বদলেছে। ঘরগুলো আবার দেখুন।');
  await visible('পদের নাম → কাজের ধরন → অভিজ্ঞতার স্তর');
  await visible('আবার শুরু করুন · ফর্ম 2');
  await click('কাজের ধরন থেকে চালান');
  await visible('3টির মধ্যে 1টি ধাপ শেষ');
  await click('পরের ঘর');
  await click('নির্দেশ শেষ করুন');
  await visible('নির্দেশ শেষ');
  await panel.getByLabel('নির্দেশের ভাষা').selectOption('hi');
  await visible('निर्देश पूरे हुए');
  assert.equal(await page.evaluate(()=>window.submissions),0);
  assert.equal(await page.locator('#role').inputValue(),'SYNTHETIC_TEST_ROLE');
  assert.doesNotMatch(await panel.innerText(),/SYNTHETIC_TEST_ROLE|HIDDEN_TEST/);
  await click('निर्देश बंद करें');
  console.log('PASS localized form selection, language switch, retained progress, Bengali resume and Hindi completion');
  await page.evaluate(()=>{
    document.body.insertAdjacentHTML('beforeend',`
      <form id="external"><span id="place">शहर</span><input aria-labelledby="place"></form>
      <select form="external" aria-label="State"><option>Sample</option></select>
      <form><input aria-label="District" aria-labelledby="place"></form>
      <form><input aria-labelledby="ambiguous"></form>
      <span id="ambiguous">City</span><span id="ambiguous">State</span>`);
  });
  await click('Guide form fields');
  await visible('City → State');
  assert.equal(await panel.getByRole('button',{name:/^Guide form \d/}).count(),3);
  await click('Guide form 3');
  await click('Next field');
  await click('Focus field');
  assert.equal(await page.evaluate(()=>document.activeElement.getAttribute('form')),'external');
  await page.evaluate(()=>document.body.insertAdjacentHTML('beforeend','<input type="password" form="external">'));
  await visible('The form changed. Review the fields again.');
  assert.equal(await panel.getByRole('button',{name:/^Resume at/}).count(),0);
  assert.equal(await panel.getByRole('button',{name:/^Guide form \d/}).count(),2);
  await click('Stop guidance');
  await page.evaluate(()=>{
    document.body.insertAdjacentHTML('beforeend',`
      <form id="nested">
        <label><svg aria-hidden="true"></svg><strong>Job <span>title</span></strong> <small>(required)</small><input required></label>
        <span id="town"><b>শহর</b></span><span id="star">*</span>
        <input aria-labelledby="town star" aria-label="City" id="townField">
        <label>District <span>of birth</span><input></label>
        <label><span>State</span><input aria-label="District"></label>
        <label>Language <input aria-labelledby="town missing"></label>
        <label><span contenteditable="true">Programme</span><input></label>
      </form>`);
  });
  await click('Guide form fields');
  await visible('Job title → City');
  await click('Guide form 3');
  await click('Next field');
  await click('Focus field');
  assert.equal(await page.evaluate(()=>document.activeElement.id),'townField');
  await page.locator('#town b').evaluate(el=>el.textContent='District');
  await visible('The form changed. Review the fields again.');
  await click('Stop guidance');
  assert.equal(await page.evaluate(()=>window.submissions),0);
  console.log('PASS nested markup, multiple label IDs, translated aliases and qualifier rejection');
  console.log('PASS external controls, sensitive form pause, unique accessible labels');
  console.log('PASS form selection, privacy exclusions, bilingual prompts, dynamic field changes, no submission');
}
