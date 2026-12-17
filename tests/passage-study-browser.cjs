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
  await page.addScriptTag({path:'writing-progress.js'});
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
  assert.equal(await modal.locator('.tms-modes button').count(),3);
  assert.equal(await page.locator('#formTextMemorizeRequireWriting:checked').count(),0);
  assert.equal(await page.locator('#formTextMemorizeRequireWriting').count(),1);
  for (const mode of ['Scramble','Practice','Card']) {
    await modal.locator(`#tmStudyMode${mode}Btn`).click();
    assert.equal(await page.evaluate(()=>App.state.textMemorizeStudy.viewMode),mode.toLowerCase());
    if (mode==='Practice') assert.match(await modal.locator('.tms-progress').innerText(),/1 \/ 2/);
    await search.fill('small');
    await search.press('ArrowRight');
    assert.ok(await search.evaluate(el=>el===document.activeElement));
    assert.ok(await modal.locator('#tmStudyModalBody').evaluate(el=>el.scrollWidth<=el.clientWidth));
    await search.fill('no match');
    assert.equal(await modal.locator('#tmStudySubToolbar button:visible').count(),0);
    await search.fill('');
  }
  await modal.locator('#tmStudyModeScrambleBtn').click();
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
  await page.keyboard.type('x');
  assert.equal(await input.inputValue(),'Small habitsx','채점 후 새 글자는 답안 맨 뒤에 입력');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.type('y');
  assert.equal(await input.inputValue(),'Small habitsyx','직접 옮긴 커서 위치는 유지');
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
  await page.evaluate(()=>{
    const test={id:'demo',type:'TEXT_MEMORIZE',studentId:7,title:'Lesson 3',passageIds:['one'],writingScope:['tm_sent_one_0','tm_sent_one_1']};
    AppData.getTests=()=>[test];
    AppData.getStudentById=()=>({name:'학생'});
    App.toast=()=>{};
    App.getAllTextMemorizePassages=()=>[{id:'one',partTitle:'Lesson 3',sentences:[{en:'One',ko:'하나'},{en:'Two',ko:'둘'}]}];
    window.firebaseDB={};
    window.failSave=true;
    window.firebaseFns={doc:(_, ...parts)=>parts.join('/'),runTransaction:async(_,fn)=>fn({
      get:async ref=>{if(window.failRead)throw Error('offline');return {data:()=>ref==='tests/demo'?test:window.saved};},
      set:(_,value)=>{if(window.failSave)throw Error('offline');window.saved=structuredClone(value);}
    })};
    App.openTextMemorizeStudyModal('demo');
  });
  const progress = modal.locator('#tmWritingProgress');
  await page.evaluate(()=>{
    App.state.isAdminStudentPreview=true;
    App.openTextMemorizeStudyModal('demo');
    App.setTmStudyViewMode('practice');
  });
  assert.match(await progress.innerText(),/관리자 미리보기/);
  await input.fill('One');await input.press('Enter');
  assert.ok(await page.evaluate(()=>!App.state.textMemorizeStudy.writingError && !window.saved));
  await page.evaluate(()=>{App.state.isAdminStudentPreview=false;App.openTextMemorizeStudyModal('demo')});
  await page.evaluate(()=>{window.failRead=true;App.closeTextMemorizeStudyModal();});
  const schedule=page.locator('#tmScheduleBody');
  await schedule.waitFor({state:'visible'});
  assert.equal(await schedule.locator('.test-rail').count(),1,'본문암기 일정 요약');
  await schedule.getByText(/확인하지 못했습니다/).waitFor();
  assert.equal(await schedule.locator('[data-start-writing]:visible').count(),0);
  assert.equal(await schedule.getByText('다시 확인').count(),1);
  await page.evaluate(()=>{window.failRead=false;});
  await schedule.getByText('다시 확인').click();
  await schedule.getByText(/1회차.*0\/2문장/).waitFor();
  assert.doesNotMatch(await schedule.locator('.test-copy').innerText(),/응시 가능/);
  assert.equal(await schedule.locator('[data-start-writing]:visible').count(),0);
  const rounds=schedule.locator('progress');
  assert.deepEqual(await rounds.evaluateAll(nodes=>nodes.map(e=>[e.value,e.max])),[[0,2],[0,2]]);
  await schedule.getByRole('button',{name:'영작 시작하기'}).click();
  await modal.locator('#tmStudyPracticeTextarea').waitFor();
  await page.evaluate(()=>App.startTextMemorizeExam('demo',7));
  assert.ok(!await page.locator('#textMemorizeExamModal').isVisible());
  await more.click();
  assert.ok(await modal.getByText('시험 응시하기').isDisabled());
  await more.click();
  const submit=async text=>{await input.fill(text);await input.press('Enter');};
  await search.fill('One');
  await submit('wrong');
  assert.match(await progress.innerText(),/0\/2문장/);
  await submit('One');
  await progress.getByText('다시 저장').waitFor();
  await page.evaluate(()=>{window.failSave=false;});
  await progress.getByText('다시 저장').click();
  await progress.getByText(/1\/2문장/).waitFor();
  assert.deepEqual(await input.evaluate(el=>[el.selectionStart,el.selectionEnd]),[3,3],'진도 저장 후에도 답안 끝에 커서 유지');
  await submit('One');
  assert.match(await progress.innerText(),/1\/2문장/);
  await page.evaluate(()=>App.openTextMemorizeStudyModal('demo'));
  await modal.locator('#tmStudyModePracticeBtn').click();
  await progress.getByText(/1\/2문장/).waitFor();
  await search.fill('Two');await submit('Two');
  await progress.getByText(/2회차.*0\/2문장/).waitFor();
  assert.match(await modal.locator('#tmStudySubmitLabel').innerText(),/2회차 시작/);
  await search.fill('One');await submit('One');
  await progress.getByText(/2회차.*1\/2문장/).waitFor();
  await modal.getByRole('button',{name:'암기학습 닫기'}).click();
  await schedule.getByText(/2회차.*1\/2문장/).waitFor();
  assert.deepEqual(await rounds.evaluateAll(nodes=>nodes.map(e=>e.value)),[2,1]);
  assert.equal(await schedule.locator('[data-start-writing]:visible').count(),0);
  await schedule.getByRole('button',{name:'영작 이어하기'}).click();
  await progress.getByText(/2회차.*1\/2문장/).waitFor();
  await page.waitForFunction(()=>App.state.textMemorizeStudy.practiceIndex===1);
  await page.evaluate(()=>{
    const run=window.firebaseFns.runTransaction;
    window.firebaseFns.runTransaction=(db,fn)=>{
      window.firebaseFns.runTransaction=run;
      return new Promise(resolve=>{window.finishSave=()=>resolve(run(db,fn));});
    };
  });
  await search.fill('Two');await submit('Two');
  await progress.getByText(/저장 중/).waitFor();
  await page.locator('#textMemorizeScheduleModal').waitFor({state:'hidden'});
  await modal.getByRole('button',{name:'암기학습 닫기'}).click();
  await page.locator('#textMemorizeScheduleModal').waitFor({state:'visible'});
  assert.match(await schedule.locator('.tms-requirement').innerText(),/확인 중/);
  await page.evaluate(()=>window.finishSave());
  await schedule.getByText(/2회 완료/).waitFor();
  assert.ok(await schedule.locator('[data-start-writing]').isEnabled());
  assert.ok(await schedule.locator('[data-start-writing]').isVisible());
  assert.equal(await rounds.count(),0);
  await page.evaluate(()=>{
    window.getTime=App.getTestTimeStatus;
    App.getTestTimeStatus=()=>({status:'EXPIRED',canStart:false});
    App.openTextMemorizeScheduleModal('demo');
  });
  await schedule.getByText(/2회 완료/).waitFor();
  assert.equal(await schedule.locator('[data-start-writing]').count(),0);
  await page.evaluate(()=>{App.getTestTimeStatus=window.getTime});
  await page.evaluate(async()=>{App.state.isAdminStudentPreview=true;await App.openTextMemorizeStudyModal('demo')});
  assert.ok(await modal.locator('#tmStudyStartExam').isEnabled(),'완료한 학생의 미리보기 응시 상태');
  await page.evaluate(()=>{App.state.isAdminStudentPreview=false});
  await page.evaluate(()=>App.openTextMemorizeStudyModal('demo'));
  await progress.getByText(/2회 완료/).waitFor();
  await more.click();
  await modal.getByText('시험 응시하기').click();
  await modal.waitFor({state:'hidden'});
  assert.ok(await page.locator('#textMemorizeExamModal').isVisible());
  assert.ok(!await page.locator('#textMemorizeScheduleModal').isVisible());
  const settings=await page.evaluate(async()=>{
    App.state.isAdminLoggedIn=true;
    const saved=window.saved;
    App.openTextMemorizeStudyModal('demo');
    App.setTmStudyViewMode('practice');
    App.state.textMemorizeStudy.practiceUserAnswer='One';
    App.tmStudyPracticeCheck();
    if(window.saved!==saved || App.state.textMemorizeStudy.writingRequired)throw Error('admin preview counted');
    const tests=[];
    AppData.getStudents=()=>[{id:7,name:'A'},{id:8,name:'B'}];
    AppData.getVocabSets=()=>[];
    AppData.getTests=()=>tests;
    AppData.saveOrUpdateTest=async t=>{
      if(t.id)Object.assign(tests.find(x=>x.id===t.id),t);
      else tests.push({...t,id:`test_${t.studentId}`});
    };
    App.getAllTextMemorizePassages=()=>[{id:'p',book:'YBM',lesson:1,partTitle:'Lesson 1',lessonTitle:'Title',sentences:[{en:'A',ko:'가'},{en:'B',ko:'나',isDescriptiveTarget:true}]}];
    App.initUnifiedGrammarForm=()=>{};
    App.renderAdminDashboard=()=>{};
    App.state.isAdminLoggedIn=true;
    App.openAddTestModal();
    document.querySelector('input[name="formTestType"][value="TEXT_MEMORIZE"]').checked=true;
    App.toggleTestFormType();
    document.querySelectorAll('input[name="formStudentCheckbox"],input[name="formPassageCheckbox"]').forEach(el=>el.checked=true);
    const required=document.getElementById('formTextMemorizeRequireWriting');
    required.checked=true;
    document.getElementById('formTextMemorizeDescriptiveOnly').checked=true;
    await App.handleSaveTestForm(new Event('submit'));
    const created=tests.map(t=>t.writingScope);
    required.checked=false;
    App.openEditTestModal('test_7');
    const restored=required.checked;
    required.checked=false;
    await App.handleSaveTestForm(new Event('submit'));
    return {created,restored,updated:tests.map(t=>t.writingScope)};
  });
  assert.deepEqual(settings,{created:[['tm_sent_p_1'],['tm_sent_p_1']],restored:true,updated:[null,null]});
  await page.setViewportSize({width,height:580});
  await page.addStyleTag({content:`.fixed{position:fixed;inset:0}.flex{display:flex}.items-center{align-items:center}.justify-center{justify-content:center}.w-full{width:100%}.max-w-xl{max-width:576px}.grid{display:grid}button,input,select{max-width:100%}`});
  await page.evaluate(()=>App.hideModal('textMemorizeStudyModal'));
  await modal.waitFor({state:'hidden'});
  await page.evaluate(()=>{App.closeAllModals();App.openAddTestModal()});
  const form=page.locator('#adminTestFormModal form');
  const formWidth=await form.evaluate(el=>el.parentElement.clientWidth);
  assert.ok(width<1000 || formWidth>=1000,`시험 등록 창 ${formWidth}px`);
  assert.equal(await form.evaluate(e=>getComputedStyle(e).paddingLeft),'0px');
  await form.locator('[value="TEXT_MEMORIZE"]').check();
  assert.ok(!await form.locator('#formVocabSetSection').isVisible());
  const layout=await form.evaluate(el=>{
    const x=id=>el.querySelector(id).getBoundingClientRect().x;
    return {overflow:el.scrollWidth-el.clientWidth,split:x('#formStudentSection')-x('.test-rail')>200};
  });
  assert.deepEqual(layout,{overflow:0,split:width>=1000});
  await form.locator('button[type=submit]').click({trial:true});
  await form.getByText('취소',{exact:true}).click();
  await page.locator('#adminTestFormModal').waitFor({state:'hidden'});
  await page.evaluate(()=>App.openEditTestModal('test_7'));
  await form.locator('[value="VOCAB"]').check();
  assert.ok(!await form.locator('#formTextMemorizeSection').isVisible());
  await form.getByText('취소',{exact:true}).click();
  await page.locator('#adminTestFormModal').waitFor({state:'hidden'});
  await page.evaluate(()=>App.openEditTestModal('test_7'));
  assert.ok(!await form.locator('#formVocabSetSection').isVisible());
  assert.ok(await form.locator('#formTextMemorizeSection').isVisible());
  assert.equal(await form.locator('.pace-dialog-footer').evaluate(e=>getComputedStyle(e).flexShrink),'0');
  await form.getByText('취소',{exact:true}).click();
  await page.locator('#adminTestFormModal').waitFor({state:'hidden'});
  const result=page.locator('#textMemorizeResultModal');
  for(const [mode,passed,score,correct] of [['FULL_SENTENCE',true,50,1],['BLANK',false,50,1],['BLANK',true,100,2]]){
    await page.evaluate(({mode,passed,score,correct})=>{
      App.renderTextMemorizeResult({mode,passed,score,correct,total:2,cutoffType:mode==='FULL_SENTENCE'?'WRONG_COUNT':'SCORE',maxWrong:1,cutoffScore:80,
        wrongList:correct===2?[]:[{userAns:'x'.repeat(400),correctEn:'A',correctWord:'B',ko:'가'}]},'test_7',7);
    },{mode,passed,score,correct});
    assert.match(await result.innerText(),/본문암기 테스트를 마쳤어요\./);
    assert.equal(await result.locator('h1').evaluate(e=>getComputedStyle(e).wordBreak),'keep-all');
    if(mode==='FULL_SENTENCE')assert.equal(await result.locator('.grammar-result-score-track span').getAttribute('title'),'통과 기준 오답 1개 이하');
    assert.equal(await result.locator('.grammar-completion-verdict').innerText(),passed?'PASS':'FAIL');
    assert.equal(await result.locator('.vocab-single-result').evaluate(e=>getComputedStyle(e).backgroundColor),passed?'rgb(20, 62, 53)':'rgb(115, 58, 59)');
    assert.match(await result.locator('.grammar-result-panel-bottom').innerText(),mode==='FULL_SENTENCE'?/오답 1개 이하/:/80점 이상/);
    assert.equal(await result.locator('.grammar-result-action').count(),correct===2?0:1);
    assert.ok(await result.locator('.grammar-result-page').evaluate(e=>e.scrollWidth<=e.clientWidth));
    await result.getByRole('button',{name:'학습공간으로 돌아가기'}).click();
    await result.waitFor({state:'hidden'});
  }
  await page.evaluate(()=>{
    App.state.practiceTest={isSpecialScience:true,round:2};
    App.renderPracticeResult({score:50,correctCount:1,totalCount:2,passed:true},{});
  });
  assert.equal(await page.locator('#practiceTestContent .grammar-completion-verdict').textContent(),'PASS');
  assert.ok((await page.locator('#practiceTestContent').textContent()).includes('제 3회차'));
  await page.evaluate(()=>{
    App.getVocabCutoffScore=()=>80;
    App._vocabGradingState={test:{},items:[{word:{en:'stay',ko:'남다'},spellingCorrect:true,spellingInput:'stay',meaningInput:'a'.repeat(400),_gradingCorrect:false}]};
    App._renderVocabGradingSummary();App._renderVocabGradingItems();App.showModal('vocabGradingModal');
  });
  const grading=page.locator('#vocabGradingModal');
  await grading.getByRole('button',{name:'정답',exact:true}).click();
  assert.equal(await grading.getByRole('button',{name:'정답',exact:true}).getAttribute('aria-pressed'),'true');
  await grading.getByRole('button',{name:'오답',exact:true}).click();
  assert.equal(await grading.getByRole('button',{name:'정답',exact:true}).getAttribute('aria-pressed'),'false');
  await grading.getByRole('button',{name:'정답',exact:true}).click();
  assert.match(await grading.locator('.test-rail').innerText(),/100점/);
  assert.ok(await grading.locator('.test-work').evaluate(e=>e.scrollWidth<=e.clientWidth));
  assert.notEqual(await grading.evaluate(e=>getComputedStyle(e).backgroundColor),'rgba(0, 0, 0, 0)');
  await page.evaluate(()=>{
    const panel=document.querySelector('#vocabGradingModal .test-split');
    panel.scrollTop=500; panel.querySelector('.test-work').scrollTop=500;
    App.closeAllModals();App.showModal('vocabGradingModal');
  });
  assert.equal(await grading.locator('.test-split').evaluate(e=>e.scrollTop+e.querySelector('.test-work').scrollTop),0);
  assert.deepEqual(errors,[]);
  console.log(`${width}px OK`);
  await page.close();
}
(async()=>{
  const browser = await chromium.launch(fs.existsSync(chromium.executablePath())?{}:{channel:'chrome'});
  try { for(const width of [1280,375]) await check(browser,width); }
  finally { await browser.close(); }
})();
