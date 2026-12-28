import assert from 'node:assert/strict';
export async function checkForms(page){
  const panel=page.getByLabel('Stepora button guide',{exact:true});
  const click=name=>panel.getByRole('button',{name,exact:true}).click();
  const visible=text=>panel.getByText(text,{exact:true}).waitFor();
  await page.evaluate(()=>{
    window.submissions=0;
    window.invalidEvents=0;
    document.addEventListener('invalid',()=>window.invalidEvents++,true);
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
  await click('Required fields only · 2/3');
  await visible('0 of 2 steps completed');
  await click('Next field');
  await visible('Time slot · Required');
  await page.locator('#toggle-location').click();
  await visible('The form changed. Review the fields again.');
  await click('Resume at Time slot');
  await visible('1 of 2 steps completed');
  await click('Finish guidance');
  await visible('Guidance complete');
  await visible('Missing · Workshop');
  await click('Missing · Time slot');
  assert.equal(await page.evaluate(()=>document.activeElement===document.forms[0].querySelectorAll('select')[1]),true);
  const controls=page.locator('form').first().locator('select');
  await controls.nth(1).selectOption({index:1});
  await click('Back to review');
  await visible('Missing · Workshop');
  assert.equal(await panel.getByText('Missing · Time slot').count(),0);
  await controls.first().selectOption({index:1});
  await visible('No issues reported for the fields in this guide.');
  await page.evaluate(()=>document.forms[0].reset());
  await visible('Missing · Time slot');
  await controls.nth(1).evaluate(el=>el.selectedIndex=1);
  await click('Check again');
  assert.equal(await panel.getByText('Missing · Time slot').count(),0);
  await click('Restart with all supported fields');
  await visible('0 of 4 steps completed');
  await click('Stop guidance');
  await page.locator('#toggle-location').click();
  await page.locator('#city').evaluate(el=>el.setAttribute('aria-required','true'));
  await click('Guide form fields');
  await click('Required fields only · 2/4');
  await click('Next field');
  await visible('City · Required');
  await click('Finish guidance');
  await visible('Missing · Job title');
  await click('Check manually · City');
  await click('Back to review');
  await page.locator('#city').evaluate(el=>el.removeAttribute('aria-required'));
  await visible('The form changed. Review the fields again.');
  assert.equal(await panel.getByRole('button',{name:/^Resume at/}).count(),0);
  await panel.getByLabel('Guidance language').selectOption('hi');
  await click('सिर्फ़ अनिवार्य फ़ील्ड · 1/4');
  await visible('1 में से 0 चरण पूरे');
  await panel.getByLabel('निर्देशों की भाषा').selectOption('bn');
  await visible('শুধু আবশ্যক ঘর');
  await click('নির্দেশ শেষ করুন');
  await visible('নির্দেশ শেষ');
  await visible('খালি · পদের নাম');
  await panel.getByLabel('নির্দেশের ভাষা').selectOption('hi');
  await visible('खाली · पद का नाम');
  await panel.getByLabel('निर्देशों की भाषा').selectOption('bn');
  assert.equal(await page.evaluate(()=>window.invalidEvents),0);
  console.log('PASS missing field review, direct focus, corrections, reset, manual ARIA and zero invalid events');
  await click('নির্দেশ বন্ধ করুন');
  assert.equal(await page.evaluate(()=>window.submissions),0);
  console.log('PASS required-only guidance, filtered resume, full restart and ARIA changes');
  await click('Guide form fields');
  await click('Guide form 2');
  await page.locator('#role').fill('X');
  const city=page.locator('#city');
  await city.evaluate(el=>el.pattern='[A-Za-z]+');
  await city.fill('SYNTHETIC_TEST_ROLE');
  for(let i=0;i<3;i++)await click('Next field');
  await click('Finish guidance');
  await visible('Check format · City');
  await click('Too short · Job title');
  await visible('Minimum length · 2');
  await page.locator('#role').fill('Developer');
  await click('Back to review');
  await panel.getByLabel('Guidance language').selectOption('hi');
  await visible('फ़ॉर्मैट जाँचें · शहर');
  await panel.getByLabel('निर्देशों की भाषा').selectOption('bn');
  await visible('বিন্যাস দেখুন · শহর');
  await panel.getByLabel('নির্দেশের ভাষা').selectOption('en');
  await city.evaluate(el=>el.removeAttribute('pattern'));
  await visible('No issues reported for the fields in this guide.');
  await city.evaluate(el=>el.maxLength=3);
  await visible('Too long · City');
  await click('Too long · City');
  await visible('Maximum length · 3');
  await city.evaluate(el=>el.removeAttribute('maxlength'));
  await click('Back to review');
  await city.evaluate(el=>el.setCustomValidity('HIDDEN_TEST'));
  await click('Check again');
  await visible('Flagged by site · City');
  assert.doesNotMatch(await panel.innerText(),/SYNTHETIC_TEST_ROLE|HIDDEN_TEST/);
  await city.evaluate(el=>{el.setCustomValidity('');el.setAttribute('aria-invalid','true')});
  await click('Check again');
  await visible('Flagged by site · City');
  await city.evaluate(el=>el.removeAttribute('aria-invalid'));
  await visible('No issues reported for the fields in this guide.');
  assert.equal(await page.evaluate(()=>window.invalidEvents+window.submissions),0);
  await click('Stop guidance');
  await city.fill('');
  await page.locator('#role').fill('');
  console.log('PASS length, optional pattern, translated flags, custom error privacy and ARIA changes');
  await click('Guide form fields');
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
