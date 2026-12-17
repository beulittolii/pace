const {chromium} = require('playwright');
const fs = require('node:fs');
const assert = require('node:assert/strict');

async function check(browser, width) {
  const page = await browser.newPage({viewport:{width,height:800}});
  page.setDefaultTimeout(3000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**/*', route => route.abort());
  await page.setContent(fs.readFileSync('index.html','utf8').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,''));
  for (const path of ['style.css','pace.css']) await page.addStyleTag({content:fs.readFileSync(path,'utf8').replace(/^@import.*$/gm,'')});
  await page.addStyleTag({content:'.hidden{display:none!important} *{box-sizing:border-box}'});
  await page.addScriptTag({path:'app.js'});
  await page.evaluate(() => {
    document.getElementById('initialLoadingSkeleton')?.remove();
    window.AppData = { getTests: () => [{id:'demo',studentId:7,title:'Lesson 3',textMemorizeMode:'FULL_SENTENCE'}], getTextMemorizeResult:()=>null };
    App.getAllTextMemorizePassages = () => [{id:'one',partTitle:'Lesson 3 · Part 1',sentences:[
      {en:'Small habits can make a big difference.',ko:'작은 습관이 모이면 큰 변화를 만들 수 있다.'},
      {en:'Long sentence. '.repeat(45),ko:'긴 문장입니다.'}
    ]}];
    App.bindEvents();
    App.openTextMemorizeStudyModal('demo');
  });
  const modal = page.locator('#textMemorizeStudyModal');
  const examMatches = await page.evaluate(()=>{
    const same = (a,b)=>App.normalizeSentence(a)===App.normalizeSentence(b);
    return [same('It shows ― and this','It shows - and this'),same('a-b','a―b'),same('a-b','a―c')];
  });
  assert.deepEqual(examMatches,[true,true,false],'영작 시험의 가로줄 비교');
  const more = modal.locator('#tmStudyMore summary');
  assert.equal(await more.count(),1,'시험 더보기 메뉴');
  assert.equal(await modal.locator('#tmStudyMore[open]').count(),0);
  await more.click();
  assert.ok(await modal.getByText('시험 응시하기').isVisible());
  await page.keyboard.press('Escape');
  assert.ok(await modal.isVisible());
  assert.ok(!await modal.getByText('시험 응시하기').isVisible());
  const search = modal.locator('#tmStudySearchInput');
  assert.ok(await modal.locator('#tmStudyModalFooter').evaluate(el=>el.offsetHeight<=1));
  for (const mode of ['Mask','Scramble','Practice','Card']) {
    await modal.locator(`#tmStudyMode${mode}Btn`).click();
    assert.equal(await page.evaluate(()=>App.state.textMemorizeStudy.viewMode),mode.toLowerCase());
    if (mode==='Mask') assert.doesNotMatch(await modal.locator('.tms-tools').innerText(),/단어 힌트/);
    if (mode==='Practice') assert.match(await modal.locator('.tms-progress').innerText(),/1 \/ 2/);
    await search.fill('small');
    await search.press('ArrowRight');
    assert.ok(await search.evaluate(el=>el===document.activeElement));
    assert.ok(await modal.locator('#tmStudyModalBody').evaluate(el=>el.scrollWidth<=el.clientWidth));
    await search.fill('no match');
    assert.equal(await modal.locator('#tmStudySubToolbar button:visible').count(),0);
    await search.fill('');
  }
  await modal.locator('#tmStudyModeMaskBtn').click();
  const row = modal.locator('.tms-reading-row').first();
  assert.equal(await modal.locator('.tms-reading-row').count(),2);
  const part = row.locator('.tms-reading-head').getByText('Lesson 3 · Part 1');
  assert.equal(await part.count(),1,'지문 제목은 첫 문장 번호 옆에 표시');
  assert.equal(await modal.locator('.tms-reading h4').count(),0);
  assert.ok(await part.evaluate(el=>el.offsetHeight<=22));
  assert.equal(await modal.locator('.tms-reading-row').last().getByText('Lesson 3 · Part 1').count(),0);
  await row.getByText('영어 보기').click();
  assert.match(await row.innerText(),/Small habits/);
  await row.getByText('다시 가리기').click();
  assert.doesNotMatch(await row.innerText(),/Small habits/);
  await row.getByText('어순 배열').click();
  assert.match(await modal.locator('.tms-progress').innerText(),/1 \/ 2/);
  const bank = modal.locator('.tms-bank');
  const answer = modal.locator('.tms-answer');
  await bank.getByText('Small',{exact:true}).click();
  await answer.getByText('Small').click();
  assert.equal(await bank.locator('button').count(),7);
  await modal.getByText('단어 힌트').click();
  assert.match(await answer.innerText(),/Small/);
  for (const word of ['habits','can','make','a','big','difference.']) await bank.getByText(word,{exact:true}).click();
  assert.match(await answer.innerText(),/정답/);
  assert.equal(await modal.getByText('다음 문장').count(),1);
  await modal.locator('#tmStudyModePracticeBtn').click();
  const input = modal.getByRole('textbox',{name:'영작 답안'});
  await input.fill('Small habits');
  await input.press('Enter');
  assert.match(await modal.locator('.tms-result').innerText(),/Small habits can make/);
  await input.fill('Small habits can make a big difference.');
  assert.equal(await modal.locator('.tms-result:visible').count(),0);
  await input.press('Enter');
  await modal.getByText('다음 문장').click();
  assert.match(await modal.locator('.tms-progress').innerText(),/2 \/ 2/);
  await modal.locator('#tmStudyModeCardBtn').click();
  await modal.getByText('단어 힌트').click();
  assert.match(await modal.locator('.tms-hint').innerText(),/Small habits/);
  await modal.getByText('한글 → 영어').click();
  assert.match(await modal.locator('.tms-card').ariaSnapshot(),/영어 질문.*Small habits/);
  assert.match(await modal.locator('.tms-main').innerText(),/Small habits/);
  await modal.locator('.tms-card').press('Space');
  assert.match(await modal.locator('.tms-card').ariaSnapshot(),/한글 정답.*작은 습관/);
  assert.ok(await modal.locator('.tms-card').evaluate(el=>el===document.activeElement));
  assert.match(await modal.locator('.tms-main').innerText(),/작은 습관/);
  await modal.locator('.tms-btn-yes').click();
  assert.match(await modal.locator('.tms-main').innerText(),/Long sentence/);
  assert.ok(await modal.locator('.pace-dialog-shell').evaluate(el=>el.scrollWidth<=el.clientWidth && el.clientWidth<=innerWidth));
  await modal.locator('.tms-btn-yes').click();
  assert.equal(await modal.getByText(/응시하기/).count(),1);
  await modal.locator('#tmStudyModePracticeBtn').click();
  for (const [target,typed,correct] of [['A ― B.','A - B.',true],['A-B.','A―B.',true],['A-B.','A―C.',false]]) {
    await page.evaluate(en=>{
      const study = App.state.textMemorizeStudy;
      study.filteredSentences[study.practiceIndex].en = en;
    },target);
    await input.fill(typed);
    await input.press('Enter');
    assert.equal(await modal.locator('.tms-result.is-ok').isVisible(),correct,'영작 연습의 가로줄 비교');
  }
  await more.click();
  await page.evaluate(()=>App.openTextMemorizeStudyModal('demo'));
  assert.equal(await modal.locator('#tmStudyMore[open]').count(),0);
  await page.evaluate(()=>App.openTextMemorizeStudyModal('missing'));
  assert.ok(!await more.isVisible());
  await page.evaluate(()=>App.openTextMemorizeStudyModal('demo'));
  await more.click();
  await modal.getByText('시험 응시하기').click();
  await modal.waitFor({state:'hidden'});
  assert.ok(await page.locator('#textMemorizeExamModal').isVisible());
  assert.ok(!await page.locator('#textMemorizeScheduleModal').isVisible());
  assert.deepEqual(errors,[]);
  console.log(`${width}px OK`);
  await page.close();
}
(async()=>{
  const browser = await chromium.launch(fs.existsSync(chromium.executablePath())?{}:{channel:'chrome'});
  try { for(const width of [1280,375]) await check(browser,width); }
  finally { await browser.close(); }
})();
