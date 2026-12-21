const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');

function fixture(now = '2026-11-11T12:00:00') {
  let instant = new Date(now).getTime();
  class Clock extends Date {
    constructor(...args) { super(...(args.length ? args : [instant])); }
    static now() { return instant; }
  }
  const context = vm.createContext({ console: { log() {}, warn() {}, error: console.error },
    Date: Clock, Math, setTimeout, clearTimeout,
    localStorage: { getItem: () => null, setItem() {} } });
  const run = code => vm.runInContext(code, context);
  run(read('data.js'));
  run(`const window = {}; const elements = {}; let formType = 'VOCAB';
    const element = id => elements[id] || (elements[id] = {
      value: '', checked: false, innerHTML: '', innerText: '',setAttribute(name,value){this[name]=value},replaceChildren(){this.innerHTML=''},
      classList: { values: new Set(), add(c) { this.values.add(c); },
        remove(c) { this.values.delete(c); }, contains(c) { return this.values.has(c); },
        toggle(c, force) { const on = force ?? !this.contains(c); on ? this.add(c) : this.remove(c); return on; } }
    });
    const document = { addEventListener() {}, getElementById: element,
      querySelector: selector => selector.includes('formTestType') ? { value: formType }
        : selector.includes('formRetestStatus') ? { value: 'NONE' } : element(selector),
      querySelectorAll: selector => selector.includes('formStudentCheckbox') ? [{ value: '1' }]
        : selector === '.form-time-applicable' ? [element('formTimeSection'), element('formEndTimeSection')] : [] };
  `);
  run(read('app.js'));
  run(`const notices = []; const saved = [];
    App.toast = (message, type) => notices.push({ message, type });
    ['closeAdminTestFormModal', 'renderAdminDashboard', 'renderAdminTestsTab', 'renderStudentDashboard',
      'closeTestDetailModal', 'showModal', 'hideModal', 'renderGrammarAssignmentParts'].forEach(k => App[k] = () => {});
    AppData.saveOrUpdateTest = async t => { saved.push(t); return t; };
    FirebaseStore.studentsLoaded = true; FirebaseStore.students = [{ id: 1, name: '학생' }];
    const set = { id: 'set', title: 'Day 1', words: Array.from({ length: 50 }, (_, i) => ({ en: 'word' + i, ko: '뜻' + i })) };
    AppData.getVocabSets = () => [set];
    const exam = { id: 'exam', title: '단어 테스트', type: 'VOCAB', studentId: 1,
      date: '2026-11-11', time: '18:00', endTime: '19:00', vocabSetId: 'set',
      vocabQuestionCounts: { 2: 10, 3: 0, 4: 0 }, status: 'SCHEDULED' };
    FirebaseStore.tests = [exam]; FirebaseStore.vocabTestResults = [];
    element('formTitle').value = '단어 테스트'; element('formDate').value = '2026-11-11';
    element('formTime').value = '18:00'; element('formEndTime').value = '19:00';
    element('formVocabSetId').value = 'set';
    [2, 3, 4, 5].forEach(d => element('formVocabCutoff_' + d).value = '80');
    const status = () => App.getTestTimeStatus(exam);
    const save = () => App.handleSaveTestForm({ preventDefault() {} });
  `);
  return { run, at: value => { instant = new Date(value).getTime(); } };
}

test('vocabulary opens on assignment and closes at next-day 05:00 ignoring legacy times', () => {
  const f = fixture();
  for (const [time, expected] of [
    ['2026-10-10T12:00:00', 'IN_PROGRESS'],
    ['2026-11-11T04:59:59.999', 'IN_PROGRESS'],
    ['2026-11-11T05:00:00', 'IN_PROGRESS'],
    ['2026-11-11T23:59:59.999', 'IN_PROGRESS'],
    ['2026-11-12T00:00:00', 'IN_PROGRESS'],
    ['2026-11-12T04:59:59.999', 'IN_PROGRESS'],
    ['2026-11-12T05:00:00', 'EXPIRED']
  ]) {
    f.at(time);
    assert.equal(f.run('status().status'), expected, time);
    assert.equal(f.run('status().canStart'), expected === 'IN_PROGRESS', time);
  }
});

test('vocabulary without stored times remains open throughout the final 04:59 minute across calendar rollovers', () => {
  const f = fixture();
  f.run("exam.time = ''; exam.endTime = ''");
  for (const [date, next] of [['2026-11-30', '2026-12-01'], ['2026-12-31', '2027-01-01'], ['2028-02-29', '2028-03-01']]) {
    f.run(`exam.date = '${date}'`);
    f.at(`${next}T04:59:59.999`);
    assert.equal(f.run('status().canStart'), true, date);
    f.at(`${next}T05:00:00`);
    assert.equal(f.run('status().status'), 'EXPIRED', date);
  }
});

test('administrator extensions, late permission and completed states keep their existing behavior', () => {
  const f = fixture('2026-11-12T06:00:00');
  f.run("exam.extendedDate = '2026-11-13'; exam.extendedEndTime = '10:30'");
  assert.equal(f.run('status().canStart'), true);
  f.at('2026-11-13T10:30:59');
  assert.equal(f.run('status().canStart'), true);
  f.at('2026-11-13T10:31:00');
  assert.equal(f.run('status().status'), 'EXPIRED');
  f.run('exam.allowLate = true');
  assert.equal(f.run('status().canStart'), true);
  f.at('2026-11-11T04:59:59');
  assert.equal(f.run('status().status'), 'IN_PROGRESS');
  for (const update of ["exam.status = 'PASS'", "exam.status = 'SCHEDULED'; exam.retestStatus = 'RETEST_PASS'"]) {
    f.run(update);
    assert.equal(f.run('status().status'), 'COMPLETED');
    assert.equal(f.run('status().canStart'), false);
  }
});

test('regular and practice tests keep their configured deadline and existing early-access rules', () => {
  const f = fixture('2026-11-11T17:59:59');
  f.run("exam.type = 'REGULAR'; exam.time = '17:00'");
  assert.equal(f.run('status().canStart'), true);
  f.at('2026-11-11T16:59:59');
  assert.equal(f.run('status().status'), 'NOT_STARTED');
  f.run("exam.type = 'PRACTICE'");
  assert.equal(f.run('status().canStart'), true);
  f.at('2026-11-11T19:01:00');
  assert.equal(f.run('status().status'), 'EXPIRED');
});

test('vocabulary buttons are available early, direct starts are blocked from the cutoff', () => {
  const f = fixture();
  f.at('2026-11-01T00:00:00');
  assert.match(f.run("App.renderVocabTestButton(set, 1, 2, '객관식', '', 'exam')"), /테스트 시작/);
  f.at('2026-11-12T05:00:00');
  assert.match(f.run("App.renderVocabTestButton(set, 1, 2, '객관식', '', 'exam')"), /응시 기한 종료/);
  f.run("App.startVocabTest('set', 1, 2, 'exam')");
  assert.equal(f.run('App.state.vocabTest'), null);
  assert.equal(f.run('notices.length > 0'), true);
  f.at('2026-11-12T04:59:59.999');
  assert.match(f.run("App.renderVocabTestButton(set, 1, 2, '객관식', '', 'exam')"), /테스트 시작/);
});

test('vocabulary deadline has a superscript only on the default next-day cutoff',()=>{
  const {run}=fixture();
  const rail="App.testRail(exam,'VOCABULARY','Day 1','단어')";
  assert.match(run(rail), /05:00<sup[^>]*>\(\+1\)<\/sup>까지/);
  assert.doesNotMatch(run(rail), /05:00 –/);
  run("exam.extendedDate='2026-11-15';exam.extendedEndTime='13:30'");
  assert.match(run(rail), /2026-11-15 13:30까지/);
  assert.doesNotMatch(run(rail), /<sup/);
});

test('the extension dialog and schedule list report the vocabulary deadline instead of a legacy time',()=>{
  const {run}=fixture();
  run(`exam.date='2026-12-31';App.openExtendTestModal('exam')`);
  assert.equal(run("element('extendCurrentDeadline').innerText"),'2027-01-01 05:00');
  run(`App.state.selectedStudentId=1;App.state.studentListFilter='ALL';App.renderStudentTestsList()`);
  assert.match(run("element('studentTestsListContent').innerHTML"),/05:00<sup[^>]*>\(\+1\)<\/sup>까지/);
});

test('mobile week spans years and only includes the selected student’s sessions',()=>{
  const {run}=fixture();
  run(read('mobile.js'));
  assert.equal(run(`App.mobileWeek('2027-01-01').join()`),'2026-12-27,2026-12-28,2026-12-29,2026-12-30,2026-12-31,2027-01-01,2027-01-02');
  run(`const items = [{id:'x',studentId:1,isMultiSchedule:true,dueDate:'2027-01-01',sessions:[{date:'2026-12-31',title:'초안'},{date:'2027-01-01',title:'발표'}]}, {id:'y',studentId:2,dueDate:'2027-01-01'}];
    const events=App.mobileEvents(1,[exam],items)`);
  assert.equal(run(`events.get('2027-01-01').length`),1);
  assert.equal(run(`events.get('2026-12-31')[0].session.title`),'초안');
  assert.equal(run(`App.mobileEvents(2,[],items).get('2027-01-01')[0].item.id`),'y');
  assert.equal(run(`events.get(exam.date)[0].item.id`),'exam');
});

test('mobile day add respects calendar-only access',()=>{
  const {run}=fixture();
  run(read('mobile.js'));
  run(`let added;const AcademicManager={openAssessmentModal:(_,admin,date)=>added=date};
    Object.assign(App.state,{view:'student',isStudentLoggedIn:true,selectedStudentId:1,mobileDate:'2026-12-21'});
    FirebaseStore.students[0].accessMode='CALENDAR_ONLY';App.addMobileAssessment()`);
  assert.equal(run('added'),undefined);
  assert.equal(run(`FirebaseStore.students[0].accessMode='FULL';App.addMobileAssessment();added`),'2026-12-21');
});

test('calendar opens the full assessment editor for the selected date',()=>{
  const html=read('index.html');
  assert.doesNotMatch(html,/quick-assessment|assessment-expand|expandAssessment|addCalendarAssessment|vocabStudyDeadline/);
  assert.match(html,/getElementById\('formAssessDate'\).value = date \|\| this.getTodayDateString\(\)/);
});

test('calendar adds only via plus or a stationary long touch, never via taps, scrolls or events',()=>{
  const {run}=fixture();
  run(`const handlers={}, opened=[];
    const grid={addEventListener:(name,fn)=>handlers[name]=fn,setPointerCapture(){}};
    const add={dataset:{date:'2026-12-21'},isConnected:true,getClientRects:()=>[{}]};
    const cell={querySelector:selector=>selector==='.assessment-date'?add:null,closest:selector=>selector==='.calendar-day-cell'?cell:null};
    const pill={closest:selector=>selector==='.test-event-pill'?pill:cell};
    const plus={closest:selector=>selector==='.assessment-date'?add:cell};
    const AcademicManager={openAssessmentModal:(id,admin,date)=>opened.push(date)};
    let delayed=null,delay;
    setTimeout=(fn,ms)=>{delayed=fn;delay=ms;return 1};clearTimeout=()=>{delayed=null};
    const send=(name,target=cell,extra={})=>handlers[name]({target,pointerType:'touch',isPrimary:true,button:0,pointerId:1,clientX:20,clientY:30,detail:1,...extra});
    App.bindCalendarRegistration(grid);`);
  run(`send('click',cell,{pointerType:'mouse'});send('pointerdown');send('pointerup');send('click');delayed?.()`);
  assert.equal(run('opened.length'),0);
  run(`send('pointerdown');send('pointermove',cell,{clientX:40});delayed?.();send('pointerdown');send('pointercancel');delayed?.();send('pointerdown',pill);delayed?.()`);
  assert.equal(run('opened.length'),0);
  run(`send('pointerdown');delayed();send('pointerup');send('click',plus)`);
  assert.equal(run('delay'),550);
  assert.equal(run('opened.join()'),'2026-12-21');
  run(`send('click',plus,{pointerType:'mouse'});send('click',plus,{pointerType:'',detail:0})`);
  assert.equal(run('opened.length'),3);
});

test('study list hides meanings, filters and repeats only words marked for review',()=>{
  const {run}=fixture();
  run(`set.words=[{en:"it's",ko:'그것은',ipa:'ɪts',defEn:'it is'},{en:'apple',ko:'사과'}];App.openVocabStudyModal('set','exam')`);
  const body=()=>run("element('vocabStudyModalBody').innerHTML");
  assert.match(body(),/<li class="study-word"/);
  assert.match(body(),/ɪts/);
  run('App.toggleVocabStudyMeaningHidden()');
  assert.doesNotMatch(body(),/그것은|it is/);
  run('App.toggleVocabStudyWordReveal(0)');
  assert.match(body(),/그것은/);
  run("App.filterVocabStudyWords('apple')");
  assert.doesNotMatch(body(),/사과|ɪts/);
  run("App.filterVocabStudyWords('');App.setVocabStudyViewMode('card')");
  assert.doesNotMatch(body(),/그것은/);
  run('App.vocabStudyFlipCard()');
  assert.match(body(),/그것은/);
  assert.match(body(),/다시 볼게요/);
  run('App.vocabStudyMarkWord(false);App.vocabStudyMarkWord(true);App.vocabStudyStartNextRound()');
  assert.equal(run('App.state.vocabStudy.flashcardDeck.length'),1);
  assert.match(body(),/2회차/);
  run('App.vocabStudyMarkWord(true)');
  assert.equal(run('App.state.vocabStudy.isMasteryFinished'),true);
});

test('calendar uses a separate pastel color for each schedule state',()=>{
  const css=read('apple.css');
  for(const color of ['#dff4eb','#fff0d5','#fce6e6','#e4efff','#e2eff1']) assert.ok(css.includes(color),color);
});

test('only vocabulary assignment controls hide times and switching types restores them', () => {
  const f = fixture();
  for (const type of ['REGULAR', 'VOCAB', 'PRACTICE', 'TEXT_MEMORIZE', 'GRAMMAR', 'VOCAB']) {
    // Passage rendering belongs to another form, not the time-control contract.
    f.run(`App.renderTextMemorizePassages = () => {}; formType = '${type}'; App.toggleTestFormType()`);
    for (const id of ['formTimeSection', 'formEndTimeSection']) {
      assert.equal(f.run(`element('${id}').classList.contains('hidden')`), type === 'VOCAB', type);
    }
  }
});

test('new and edited vocabulary assignments discard stale time values when saved', async () => {
  for (const id of ['', 'exam']) {
    const f = fixture();
    f.run(`element('formTestId').value = '${id}'`);
    await f.run('save()');
    assert.equal(f.run('saved.length'), 1, id || 'new');
    assert.equal(f.run('saved[0].date'), '2026-11-11');
    assert.equal(f.run('saved[0].time'), '');
    assert.equal(f.run('saved[0].endTime'), '');
  }
});

test('rescheduling vocabulary uses only the new date while other exam time controls remain available', async () => {
  const f = fixture('2026-11-12T04:59:59.999');
  f.run("App.openRescheduleModal('exam')");
  assert.equal(f.run("element('rescheduleTimeSection').classList.contains('hidden')"), true);
  f.run("element('rescheduleTargetDate').value = '2026-11-12'; element('rescheduleTargetTime').value = '09:00'; element('rescheduleTargetEndTime').value = '10:00'");
  await f.run('App.confirmRescheduleTest()');
  assert.equal(f.run('saved[0].time'), '');
  assert.equal(f.run('saved[0].endTime'), '');
  assert.equal(f.run('status().status'), 'IN_PROGRESS');
  f.at('2026-11-13T04:59:59.999');
  assert.equal(f.run('status().canStart'), true);
  f.run("exam.type = 'REGULAR'; App.openRescheduleModal('exam')");
  assert.equal(f.run("element('rescheduleTimeSection').classList.contains('hidden')"), false);
  f.run("element('rescheduleTargetTime').value = '09:00'; element('rescheduleTargetEndTime').value = '10:00'");
  await f.run('App.confirmRescheduleTest()');
  assert.equal(f.run('saved.at(-1).time'), '09:00');
  assert.equal(f.run('saved.at(-1).endTime'), '10:00');
});
