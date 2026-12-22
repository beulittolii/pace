// Isolated rendering/data tests: no Firebase SDK or production network requests.
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const inline = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(match => match[1]);
let browser;
const server = http.createServer((req, res) => {
  const pathname = new URL(req.url, 'http://localhost').pathname;
  if (pathname === '/') { res.setHeader('Content-Type', 'text/html; charset=utf-8'); res.end(html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')); }
  else if (['/style.css', '/pace.css', '/apple.css', '/mobile.css', '/auth.css', '/passage-paper.css', '/pace-study.svg', '/pace-symbol.svg', '/pace-wordmark.svg'].includes(pathname)) {
    res.setHeader('Content-Type', pathname.endsWith('.css') ? 'text/css' : 'image/svg+xml');
    res.end(fs.readFileSync(path.join(root, pathname.slice(1))));
  } else if (['/kbl-jump-bold.woff2', '/kbl-jump-eb-extended.woff2', '/barlow-condensed-800-italic.woff2'].includes(pathname)) {
    res.setHeader('Content-Type', 'font/woff2');
    res.end(fs.readFileSync(path.join(root, pathname.slice(1))));
  } else { res.statusCode = 404; res.end(); }
});
(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1050 } });
  const errors = [], externalRequests = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', msg => { if (msg.type() === 'error') console.error(msg.text()); });
  await page.route('**/*', route => {
    if (route.request().url().startsWith('http://127.0.0.1:')) return route.continue();
    if (/firebase|firestore/.test(route.request().url())) externalRequests.push(route.request().url());
    return route.abort();
  });
  await page.goto(`http://127.0.0.1:${server.address().port}`, { waitUntil: 'domcontentloaded' });
  await page.addScriptTag({ content: fs.readFileSync(process.env.TAILWIND_SCRIPT_PATH || '/private/tmp/yem-tailwind-test.js', 'utf8') + '\n' + inline.filter(code => code.includes('tailwind.config')).join('\n') });
  await page.evaluate(() => document.body.classList.add('tailwind-test-ready'));
  await page.waitForFunction(() => getComputedStyle(document.querySelector('header')).position === 'sticky' && getComputedStyle(document.getElementById('vocabTestView')).display === 'none');
  for (const file of ['weekly_review_logic.js', 'grammar_data.js', 'grammar_paper.js', 'data.js', 'grammar_store.js', 'weekly_review_store.js', 'app.js', 'grammar.js', 'weekly_review.js']) await page.addScriptTag({ content: fs.readFileSync(path.join(root, file), 'utf8') });
  await page.addScriptTag({ content: inline.find(code => code.includes('const AcademicManager =')) });
  await page.addScriptTag({ content: fs.readFileSync(path.join(root, 'pace.js'), 'utf8') });
  await page.addScriptTag({ content: fs.readFileSync(path.join(root, 'mobile.js'), 'utf8') });
  await page.addScriptTag({ content: fs.readFileSync(path.join(root, 'passage-paper.js'), 'utf8') });
  await page.evaluate(() => {
    AppData.queueWeeklyReviews = () => {};
    document.getElementById('initialLoadingSkeleton')?.remove();
    FirebaseStore.students = [{ id: 501, name: '검증 학생', target: '나의 목표', loginId: 'pace-test', password: '1234' }, { id: 502, name: '빈 기록 학생', accessMode: 'CALENDAR_ONLY' }];
    FirebaseStore.studentsLoaded = true; FirebaseStore.testsLoaded = true;
    FirebaseStore.tests = [
      { id: 'v1', studentId: 501, type: 'VOCAB', title: '단어 1', date: App.getTodayDateString(), status: 'PASS', score: '객관식 80점 · 스펠링 100점' },
      { id: 'v2', studentId: 501, type: 'VOCAB', title: '단어 2', date: App.getTodayDateString(), status: 'PASS', score: '90점 (9/10)' },
      { id: 'v3', studentId: 501, type: 'VOCAB', title: '미응시', date: App.getTodayDateString(), status: 'SCHEDULED', score: '' },
      { id: 'other', studentId: 502, type: 'VOCAB', title: '다른 학생', date: App.getTodayDateString(), status: 'PASS', score: 100 }
    ];
    FirebaseStore.vocabTestResults = [
      { id: 'a0', testId: 'v1', studentId: 501, direction: 2, score: 20, completedAt: '2026-11-01T00:00:00Z' },
      { id: 'a', testId: 'v1', studentId: 501, direction: 2, score: 80, completedAt: '2026-11-02T00:00:00Z' },
      { id: 'b', testId: 'v1', studentId: 501, direction: 3, score: 100 },
      { id: 'c', testId: 'v1', studentId: 501, direction: 4, score: 10, waitingGrading: true },
      { id: 'd', testId: 'other', studentId: 502, direction: 2, score: 100 }
    ];
    FirebaseStore.vocabSets = [];
    AcademicManager.getTargetUnivs = () => ({501: [{rank: 1, name: '테스트대학교', major: '인공지능융합소프트웨어학과'}]});
    AcademicManager.hookIntoApp();
    App.init();
  });
  assert.equal(await page.title(), 'PACE');
  async function checkTypeface(selector, family) {
    const actual = await page.locator(selector).first().evaluate(async el => {
      const s = getComputedStyle(el);
      const faces = await document.fonts.load(`${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`, el.textContent);
      return faces.map(face => face.family.replace(/["']/g, ''));
    });
    assert.ok(actual.includes(family), `${selector} should load ${family}: ${actual}`);
  }
  await checkTypeface('.pace-intro h1', 'Jump');
  await checkTypeface('.pace-intro h1 em', 'JumpWide');
  assert.equal(await page.getByRole('button', { name: '학생 체험' }).count(), 0);
  for (const width of [390, 639, 768, 1440]) {
    await page.setViewportSize({ width, height: 950 });
    const slogan = await page.locator('.pace-intro h1').evaluate(h => {
      const context = document.createElement('canvas').getContext('2d');
      const measure = (el, text) => {
        const s = getComputedStyle(el);
        context.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
        const m = context.measureText(text);
        return [m.actualBoundingBoxAscent, m.actualBoundingBoxDescent];
      };
      const em = h.querySelector('em');
      const base = measure(h, '달라도');
      return {lines: Math.round(h.offsetHeight / parseFloat(getComputedStyle(h).lineHeight)),
        delta: measure(em, '앞으로').map((v, i) => Math.abs(v - base[i]))};
    });
    assert.equal(slogan.lines, 2);
    assert.ok(slogan.delta.every(d => d < 1));
    assert.equal(await page.locator('#mobileSidebarToggleBtn').isVisible(), false, 'Login hides the menu at every viewport');
    assert.equal(await page.locator('#studentSidebar,#mobileSidebarBackdrop,#mobileSidebarToggleBtn').count(), 0);
  }
  assert.equal(await page.getByText('01 — 시작하기', { exact: true }).count(), 0);
  await page.setViewportSize({ width: 1440, height: 1050 });
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  assert.equal(await page.locator('img[src*="pace-wordmark"]:visible').count(), 1);
  await page.screenshot({ path: '/private/tmp/pace-production-login.png', fullPage: true });
  // Authentication is exercised by auth-integration.cjs; seed the authenticated UI fixture here.
  await page.evaluate(() => { App.state.isStudentLoggedIn = true; App.selectStudent(501); });
  await page.locator('.pace-home-panels').waitFor();
  assert.equal(await page.locator('#landingView').isVisible(), false, 'Login stays hidden after navigation');
  assert.match(await page.locator('#studentBanner').innerText(), /검증 학생/);
  assert.equal(await page.locator('.home-welcome h2').innerText(), '검증 학생 님');
  assert.doesNotMatch(await page.locator('.home-welcome h2').evaluate(el => getComputedStyle(el).fontFamily), /Jump|Paperlogy/);
  const profile = await page.locator('.home-welcome').boundingBox();
  const agenda = await page.locator('.home-agenda').boundingBox();
  assert.ok(profile.x + profile.width < agenda.x && agenda.width > profile.width);
  assert.deepEqual(await page.locator('.pace-profile-tabs button').allTextContents(), ['목표 대학','비밀번호 변경']);
  assert.equal(await page.locator('#examModeDialog, #motionExamView').count(), 0);
  await checkTypeface('.home-grid h3', 'Jump');
  await checkTypeface('.home-agenda h3 span', 'Jump');
  assert.doesNotMatch(await page.locator('.home-welcome').innerText(), /나의 목표|목표 대학/);
  assert.equal(await page.locator('.home-university').innerText(),'테스트대학교 · 인공지능융합소프트웨어학과');
  assert.doesNotMatch(await page.locator('.home-university').evaluate(el => getComputedStyle(el).fontFamily), /Jump|Paperlogy/);
  assert.doesNotMatch(html, /\bYEM\b/);
  for (const file of ['apple.css', 'pace.css']) {
    assert.doesNotMatch(fs.readFileSync(path.join(root,file),'utf8'), /\.pace-(home-heading|home-date|home-goal|progress-body|focus-body|intro-foot)\b/);
  }
  assert.equal(await page.locator('.home-task').count(), 3);
  assert.equal(await page.locator('.home-stats b').innerText(), '67%');
  assert.equal(await page.getByRole('progressbar', {name:'전체 학습 진도'}).evaluate(el => el.value), 67);
  assert.equal(await page.locator('#stuContentNotice,#academicNoticeModal,#stuContentTargetUniv,#stuContentAssessment').count(), 0);
  assert.equal(await page.evaluate(() => typeof AcademicManager.getNotices), 'undefined');
  assert.equal(await page.locator('#homeGradeCard').count(),0);
  const grades = page.locator('#reportSchool');
  await page.locator('#viewTabList').click();
  assert.equal(await page.locator('#addCalendarAssessment').count(),0);
  await page.locator('#viewTabCalendar').click();
  assert.ok(await page.evaluate(()=>Math.abs(document.querySelector('.schedule-legend').getBoundingClientRect().right-document.querySelector('#stuContentSchedule').getBoundingClientRect().right)<2));
  const dateButton = page.locator('.calendar-day-cell:not(.today,.other-month) .assessment-date').first();
  const dateCell = page.locator('.calendar-day-cell:not(.today,.other-month)').first();
  await page.locator('#calendarMonthTitle').hover();
  assert.equal(await dateButton.evaluate(el=>getComputedStyle(el).opacity),'0');
  await dateCell.hover();
  assert.equal(await dateButton.evaluate(el=>getComputedStyle(el).opacity),'1');
  await dateButton.hover();
  assert.equal(await dateButton.evaluate(el=>getComputedStyle(el).backgroundColor),'rgba(0, 0, 0, 0)');
  const selectedDate = await dateButton.getAttribute('data-date');
  await page.evaluate(()=>{AcademicManager.saveAssessments = items => {window.savedItem=items.at(-1)};});
  await dateCell.click();
  assert.ok(await page.locator('#academicAssessmentModal').isHidden());
  await dateButton.click();
  assert.ok(await page.locator('#academicAssessmentModal').isVisible());
  assert.equal(await page.locator('#formAssessDate').inputValue(), selectedDate);
  assert.ok(await page.locator('#formAssessPeriod').isVisible());
  assert.ok(await page.locator('#formAssessRatio').isVisible());
  await page.locator('#formAssessTitle').fill('발표');
  await page.locator('#academicAssessmentModal button[type=submit]').click();
  assert.deepEqual(await page.evaluate(()=>[savedItem.dueDate,savedItem.title,!!savedItem.subject,savedItem.studentScore]),[selectedDate,'발표',true,null]);
  await page.setViewportSize({width:390,height:850});
  await dateCell.hover();
  await dateButton.click();
  await page.locator('#formAssessTitle').fill('독서');
  assert.equal(await page.locator('#formAssessDate').inputValue(),selectedDate);
  assert.ok(await page.locator('#formAssessPeriod').isVisible());
  assert.equal(await page.locator('#formAssessTitle').inputValue(),'독서');
  await page.evaluate(() => AcademicManager.closeAssessmentModal());
  await page.setViewportSize({width:1440,height:1050});
  await page.evaluate(() => {
    AcademicManager.getAssessments = () => [{id:'calendar-assessment',studentId:501,subject:'국어',title:'독서 토론',status:'준비 전',dueDate:App.getTodayDateString(),ratio:20,maxScore:100}];
    App.renderCalendar();
  });
  await page.locator('#studentCalendarContainer .calendar-assessment-pill').first().click({timeout:3000});
  assert.equal(await page.locator('#detailAssessTitle').innerText(), '독서 토론');
  assert.ok(await page.locator('#academicAssessmentModal').isHidden());
  await page.getByRole('button',{name:'수행평가 상세 닫기'}).click();
  await page.evaluate(() => {
    AcademicManager.getSchoolGrades = () => [{studentId:501,term:'1-2',subjects:[
      {name:'국어',unit:3,grade:2,rawScore:90,evalType:'relative'},
      {name:'영어',unit:1,grade:3,rawScore:80,evalType:'relative'},
      {name:'미술',unit:2,grade:1,rawScore:90,evalType:'absolute'}
    ]}];
    AcademicManager.enhanceStudentDashboard();
  });
  await page.getByRole('button', { name: '나의 성적 살펴보기' }).click();
  assert.ok(await page.locator('.pace-report-score').isVisible());
  await grades.click();
  assert.ok(await page.locator('.pace-report-score').isHidden());
  await page.evaluate(()=>AppData.refreshCloudScreens());
  assert.ok(await page.locator('#stuContentSchoolGrade').isVisible());
  assert.ok(await page.locator('#studentBanner').isHidden());
  assert.ok(await page.locator('#stuContentSchedule').isHidden());
  assert.match(await page.locator('#stuGradeSummaryGrid').innerText(), /2\.25/);
  await page.setViewportSize({width: 375, height: 812});
  assert.ok(await page.locator('#stuGradeTermPills').evaluate(el => el.scrollWidth <= el.clientWidth));
  assert.ok(await page.locator('#stuContentSchoolGrade th').evaluateAll(headers => headers.every(th => getComputedStyle(th).whiteSpace === 'nowrap')));
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.setViewportSize({width: 1440, height: 1050});
  await page.locator('#stuGradeTermPills button').first().click();
  await page.locator('#reportVocab').click();
  assert.ok(await page.locator('.pace-report-score').isVisible());
  await grades.click();
  assert.doesNotMatch(await page.locator('#stuGradeSummaryGrid').innerText(),/2\.25/);
  await page.locator('#paceReportView .grammar-result-back').click();
  assert.ok(await page.locator('#stuContentSchedule').isVisible());
  await checkTypeface('.home-stats b', 'Barlow Condensed');
  const style = (selector, property) => page.locator(selector).first().evaluate((el, key) => getComputedStyle(el)[key], property);
  const lime = 'rgb(182, 227, 67)', charcoal = 'rgb(39, 39, 41)';
  assert.equal(await style('.calendar-day-cell.today > div:first-child > span', 'backgroundColor'), lime);
  assert.equal(await style('.calendar-assessment-pill', 'backgroundColor'), 'rgb(226, 239, 241)');
  assert.equal(await style('.schedule-legend .assessment-dot','backgroundColor'), 'rgb(68, 133, 146)');
  assert.equal(await style('.calendar-day-cell .bg-blue-100.test-event-pill', 'backgroundColor'), 'rgb(228, 239, 255)');
  const calendar = await page.evaluate(() => {
    const date = App.getTodayDateString();
    const host = document.createElement('div');
    host.innerHTML = App.buildCalendarCell(19,date,false,[{id:'regular',type:'REGULAR',title:'영어 시험',date,status:'SCHEDULED'}],date);
    const event = host.querySelector('[onclick*="regular"]');
    return [event?.getAttribute('aria-label'),Boolean(event?.querySelector('i'))];
  });
  assert.deepEqual(calendar,['영어 시험 · 예정',true]);
  await page.evaluate(() => {
    const sentences = ['Keep going.', 'Read slowly.'].map((en, sentIndex) => ({sentIndex,en,ko:'연습 문장',partTitle:'1문단',lessonTitle:'1과'}));
    const root = document.getElementById('textMemorizePaperView');
    root.classList.remove('hidden');
    PassagePaper.mount(root, {test:{title:'본문암기',passageBook:'영어'},studentName:'학생',full:true,sentences,
      result:{score:50,total:2,correct:1,passed:false,wrongList:[{sentIndex:1}],userAnswers:{sent_0:'Keep going.',sent_1:'Read quickly.'}}}, () => root.classList.add('hidden'));
  });
  for (const width of [1440,375]) {
    await page.setViewportSize({width,height:850});
    assert.equal(await style('.pp-summary','backgroundColor'),charcoal);
    assert.equal(await style('.pp-ring circle+circle','stroke'),'rgb(197, 237, 103)');
    assert.ok(await page.locator('.pp-scroll').evaluate(el=>el.scrollWidth<=el.clientWidth));
    if(width===375) assert.equal(await style('.pp-dock [data-pp=next]','backgroundColor'),lime);
  }
  await page.locator('.pp-tabs [data-pp=wrong]').click();
  assert.equal(await page.locator('.pp-row:visible').count(),1);
  await page.locator('.pp-top [data-pp=back]').click();
  await page.setViewportSize({width:1440,height:1050});
  assert.equal(await style('#textMemorizeExamModal .test-heading','backgroundColor'),charcoal);
  assert.equal(await style('.home-agenda', 'backgroundColor'), 'rgb(255, 255, 255)');
  assert.ok(await page.locator('.home-review button:disabled').isVisible());
  assert.equal(await page.evaluate(() => {
    const original = App.openTestDetailModal;
    let opened;
    App.openTestDetailModal = id => { opened = id; };
    document.querySelector('.home-task strong').click();
    App.openTestDetailModal = original;
    return opened;
  }), 'v1');
  assert.equal(await page.getByRole('button', { name: '아직 배정된 복습이 없어요' }).isEnabled(), false);
  assert.deepEqual(await page.evaluate(() => App.paceScoreRecords(501).map(r => r.score).sort((a,b)=>a-b)), [80,90,100]);
  await page.getByRole('button', { name: '나의 성적 살펴보기' }).click();
  await page.locator('#paceReportView:not(.hidden)').waitFor();
  assert.equal(await page.locator('.pace-report-score').innerText(), '90점');
  await checkTypeface('.pace-report-primary h2', 'Barlow Condensed');
  await checkTypeface('.pace-report-score', 'Barlow Condensed');
  assert.equal(await style('#paceReportView .grammar-result-back', 'backgroundColor'), 'rgb(182, 227, 67)');
  assert.equal(await style('.pace-report-score', 'color'), 'rgb(197, 237, 103)');
  assert.equal(await page.locator('.pace-history>div').count(), 3);
  await page.evaluate(() => { FirebaseStore.vocabTestResults.find(r => r.id === 'c').gradedByAdmin = true; AppData.refreshCloudScreens(); });
  assert.equal(await page.locator('.pace-report-score').innerText(), '70점', 'Live grading updates report');
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 950 });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    assert.equal(await page.locator('#studentSidebar').isVisible(), false);
    await page.screenshot({ path: `/private/tmp/pace-production-report-${width}.png`, fullPage: true });
    await page.locator('#paceReportView').getByRole('button', { name: '학습공간으로 돌아가기' }).click();
    await page.locator('.pace-home-panels').waitFor();
    assert.equal(await page.locator('#paceReportView').isVisible(), false);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    if (width <= 640) {
      const summary = await page.locator('.home-welcome').boundingBox();
      assert.ok((await page.locator('#mobileHome').boundingBox()).y >= summary.y + summary.height);
      assert.equal(await page.locator('#mobileNav button').count(),4);
      await page.locator('#mobileNav').getByText('일정',{exact:true}).click();
      await page.locator('#calendarDaysGrid .mobile-day[aria-current=date]').click();
      assert.ok(await page.locator('#mobileAgenda .phone-add').isVisible());
      assert.ok(await page.locator('#academicAssessmentModal').isHidden());
      await page.locator('#mobileNav').getByText('홈',{exact:true}).click();
      assert.equal(await page.locator('#mobileAgenda .mobile-event').count(),0);
    }
    await page.screenshot({ path: `/private/tmp/pace-production-home-${width}.png`, fullPage: true });
    await page.getByRole('button', { name: '나의 성적 살펴보기' }).click();
  }
  await page.evaluate(() => { App.state.isAdminLoggedIn = true; App.state.selectedStudentId = 502; FirebaseStore.tests = []; App.renderPaceReport(); });
  assert.equal(await page.locator('.pace-report-score').innerText(), '—');
  assert.match(await page.locator('.pace-history').innerText(), /아직 채점이 완료된/);
  await page.evaluate(async () => { App.state.isAdminLoggedIn = false; await App.selectStudent(502); });
  assert.equal(await page.locator('.pace-home-panels').isVisible(), true, 'English-only students see review and scores');
  assert.ok(await grades.isHidden());
  assert.ok(await page.locator('#addCalendarAssessment').isHidden());
  assert.equal(await page.locator('.assessment-date').count(),0);
  assert.equal(await page.locator('.home-university').count(),0);
  assert.equal(await page.locator('#studentSidebar').isVisible(), false);
  await page.getByRole('button', { name: '나의 성적 살펴보기' }).click();
  assert.equal(await page.locator('#paceReportView').isVisible(), true);
  assert.ok(await grades.isHidden());
  await page.evaluate(() => App.switchReport('school'));
  assert.ok(await page.locator('#stuContentSchoolGrade').isHidden());
  assert.equal(await page.locator('.pace-report-score').innerText(), '—');
  await page.evaluate(() => {
    const date = App.getTodayDateString();
    FirebaseStore.tests = [
      { id: 'other', studentId: 502, type: 'VOCAB', title: '영어 전용 학생 성적', date, status: 'PASS', score: 100 },
      { id: 'english-review', studentId: 502, type: 'VOCAB_REVIEW', date, weekStart: WeeklyReviewLogic.monday(date), reviewStage: 'LOCKED', questions: [], weekdayCompletion: [false,false,false,false,false] }
    ];
    AppData.refreshCloudScreens();
  });
  assert.equal(await page.locator('.pace-report-score').innerText(), '100점', 'English-only report uses own results');
  await page.locator('#paceReportView').getByRole('button', { name: '학습공간으로 돌아가기' }).click();
  await page.getByRole('button', { name: '복습 준비 현황 보기' }).click();
  assert.equal(await page.locator('#testDetailModal').isVisible(), true);
  assert.equal(await page.locator('[data-weekly-review-modal="english-review"]').count(), 1);
  await page.waitForFunction(() => Number(getComputedStyle(document.querySelector('#testDetailModal .modal-content')).opacity) === 1);
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 850 });
    await page.screenshot({ path: `/private/tmp/pace-detail-${width}.png` });
    assert.equal(await style('#detailModalBody .weekly-review-summary', 'backgroundColor'), 'rgb(245, 245, 247)');
    if (width <= 900) assert.equal(await style('#detailModalStudentBadge', 'color'), 'rgb(210, 210, 215)');
    assert.equal(await page.locator('#testDetailModal .modal-content').evaluate(el => el.scrollWidth <= el.clientWidth), true);
  }
  await page.getByRole('button', { name: '상세 닫기', exact: true }).click();
  await page.waitForFunction(() => document.getElementById('testDetailModal').classList.contains('hidden'));
  await page.evaluate(() => {
    const date=App.getTodayDateString(), weekStart=WeeklyReviewLogic.monday(date);
    const tests=[{id:'preview',type:'VOCAB_REVIEW',isPreview:true,date,weekStart},{id:'actual',type:'VOCAB_REVIEW',date,weekStart}];
    window.selectedReview=App.paceReview(tests).id;
  });
  assert.equal(await page.evaluate(() => selectedReview), 'actual');
  await page.evaluate(() => {
    FirebaseStore.vocabSets = [{ id: 'preview-words', title: 'Preview words', words: [{ en: 'apple', ko: '사과' }] }];
    FirebaseStore.tests = [501, 502].flatMap(studentId => ['REGULAR', 'VOCAB', 'PRACTICE', 'VOCAB_REVIEW'].map(type => ({
      id: `parity-${studentId}-${type}`, studentId, type, title: `${type} 일정`, date: App.getTodayDateString(),
      status: 'SCHEDULED', vocabSetId: 'preview-words', questions: [], reviewStage: 'LOCKED',
      weekStart: WeeklyReviewLogic.monday(App.getTodayDateString()), weekdayCompletion: [false, false, false, false, false]
    })));
  });
  // Admin preview shares the student renderer, permissions, and navigation.
  for (const studentId of [501, 502]) {
    await page.evaluate(async id => {
      App.state.isAdminLoggedIn = false;
      App.state.isStudentLoggedIn = true;
      await App.selectStudent(id);
    }, studentId);
    const studentMarkup = await page.locator('#studentDashboardView').innerHTML();
    const readDetails = () => page.evaluate(id => {
      const details = {};
      for (const test of AppData.getTestsByStudentId(id)) {
        App.openTestDetailModal(test.id);
        details[test.type] = document.getElementById('detailModalBody').innerHTML;
        App.closeAllModals();
      }
      return details;
    }, studentId);
    const studentDetails = await readDetails();
    await page.evaluate(async id => {
      App.state.isAdminLoggedIn = true;
      App.state.isStudentLoggedIn = false;
      App.state.adminSelectedStudentId = id;
      await App.selectStudent(id);
    }, studentId);
    assert.equal(await page.locator('#studentDashboardView').innerHTML(), studentMarkup);
    assert.deepEqual(await readDetails(), studentDetails, 'Every schedule detail matches the student view');
    for (const detail of Object.values(await readDetails())) {
      assert.doesNotMatch(detail, /전체 수정|일정 이동|시간 연장|체험 및 풀이|요일 제외 설정/);
    }
    if (studentId === 502) {
      assert.equal(await page.locator('#studentSidebar').isVisible(), false);
      for (const tab of ['Assessment', 'SchoolGrade', 'TargetUniv', 'Notice']) {
        assert.equal(await page.locator(`#stuTab${tab}`).isVisible(), false);
        assert.equal(await page.locator(`#stuContent${tab}`).isVisible(), false);
      }
    }
    assert.equal(await page.locator('#headerNavActions button').count(), 1);
    assert.equal(await page.locator('#headerNavActions').innerText(), '관리자 탭으로 돌아가기');
    assert.equal(await page.evaluate(() => App.state.isAdminLoggedIn), false);
    assert.equal(await page.evaluate(() => App.isCalendarOnlyStudent()), studentId === 502);
    await page.evaluate(() => App.handleLogoClick());
    assert.equal(await page.evaluate(() => App.state.view), 'student');
    await page.locator('#headerNavActions button').click();
    await page.waitForFunction(() => App.state.view === 'admin');
    assert.equal(await page.evaluate(() => App.state.isAdminLoggedIn && !App.state.isStudentLoggedIn && !App.state.isAdminStudentPreview), true);
    assert.equal(await page.evaluate(() => App.state.adminSelectedStudentId), studentId);
  }
  await page.evaluate(async () => { App.state.isAdminLoggedIn = true; await App.showAdminDashboard(); App.openAddTestModal(); });
  assert.equal(await page.getByRole('button', { name: '문법 테스트 추가', exact: true }).count(), 0);
  assert.deepEqual(await page.locator('.test-type-options input').evaluateAll(els => els.map(el => el.value)), ['VOCAB', 'PRACTICE', 'TEXT_MEMORIZE', 'GRAMMAR']);
  assert.equal(await page.locator('[name="formTestType"]:checked').inputValue(), 'VOCAB');
  for (const type of ['GRAMMAR', 'PRACTICE', 'TEXT_MEMORIZE', 'VOCAB', 'GRAMMAR']) {
    await page.locator(`.test-type-options input[value="${type}"]`).check();
    assert.equal(await page.locator('#formGrammarSection').isVisible(), type === 'GRAMMAR');
    assert.equal(await page.locator('#formStudentSection').isVisible(), type !== 'GRAMMAR');
  }
  assert.equal(await page.locator('#grammarAssignmentModal').isVisible(), false);
  assert.equal(await page.locator('[name="formGrammarPart"]:checked').count(), 2);
  await page.locator('#formTeacherNote').fill('통합 창 문법 배정');
  await page.evaluate(() => {
    window.originalAssignGrammarTest = AppData.assignGrammarTest;
    AppData.assignGrammarTest = async input => { window.savedGrammarAssignment = input; };
  });
  await page.locator('#adminTestFormModal button[type="submit"]').click();
  await page.waitForFunction(() => Boolean(window.savedGrammarAssignment));
  assert.deepEqual(await page.evaluate(() => savedGrammarAssignment.parts), ['concept', 'practice']);
  assert.equal(await page.evaluate(() => savedGrammarAssignment.note), '통합 창 문법 배정');
  await page.evaluate(() => { AppData.assignGrammarTest = window.originalAssignGrammarTest; });
  await page.waitForFunction(() => document.getElementById('adminTestFormModal').classList.contains('hidden'));
  const vocabRow = page.locator('#adminTestsTableBody tr').filter({ hasText: 'VOCAB 일정' });
  assert.equal(await vocabRow.locator('.admin-exam-type').innerText(), '단어');
  await vocabRow.locator('.exam-more').click();
  assert.equal(await vocabRow.getByRole('button',{name:'마감 시간 연장'}).isVisible(),true);
  await page.keyboard.press('Escape');
  assert.equal(await vocabRow.locator('dialog').isVisible(),false);
  assert.deepEqual(await page.locator('#adminTestsTableBody tr').evaluateAll(rows => rows.map(row => row.cells.length)), await page.locator('#adminTestsTableBody tr').evaluateAll(rows => rows.map(() => 5)));
  assert.deepEqual(await page.locator('#adminTabContentTests thead th').allTextContents(), ['일시', '시험명 & 범위', '기준 / 점수', '상태', '관리']);
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 950 });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    assert.equal(await vocabRow.locator('.admin-exam-type').evaluate(el => getComputedStyle(el).whiteSpace), 'nowrap');
    await page.screenshot({ path: `/private/tmp/pace-admin-types-${width}.png`, fullPage: true });
    assert.equal(await page.locator('.admin-banner').count(),0);
    assert.equal(await page.locator('header #adminNavigation').isVisible(),true);
    assert.equal(await page.locator('#adminTabBtnTests').getAttribute('aria-pressed'),'true');
    assert.equal(await style('#adminTabBtnTests','borderBottomWidth'),'3px');
    assert.ok(await page.locator('.admin-tabs button').evaluateAll(items => items.every(el => el.offsetHeight >= 44 && el.scrollWidth <= el.clientWidth)));
    assert.equal(await page.locator('header button[onclick="App.logoutAdmin()"]').count(),1);
    assert.ok(await vocabRow.evaluate(row => row.lastElementChild.getBoundingClientRect().right <= innerWidth));
  }
  await page.evaluate(()=>{
    AcademicManager.getAssessments=()=>[{id:'demo',studentId:501,title:'현대시 비평문',subject:'국어',ratio:20,maxScore:100,
      dueDate:'2026-12-18',teacherName:'김민지',status:'준비 후',isMultiSchedule:true,content:'자료'.repeat(150),sessions:[
        {sessionNum:1,date:'2026-12-17',title:'초안',period:'2교시',memo:'길게'.repeat(80)},
        {sessionNum:2,date:'2026-12-18',title:'발표',period:'3교시'}]}];
    App.state.adminSelectedStudentId=501;
  });
  for(const width of [1280,375]) {
    await page.setViewportSize({width,height:720});
    await page.evaluate(()=>AcademicManager.openAssessmentDetailModal('demo',true));
    const detail=page.locator('#academicAssessmentDetailModal');
    assert.equal((await detail.locator('.assessment-subject').innerText()).replace(/\s/g,''),'국어김민지T');
    assert.equal(await detail.locator('.test-rail #detailAssessTitle').count(),1);
    assert.equal(await detail.locator('#detailMultiSessionsList>div').count(),2);
    assert.equal(await detail.locator('.test-heading').evaluate(el=>getComputedStyle(el).borderBottomWidth),'0px');
    assert.equal(await detail.locator('#detailStatusBtnReady').getAttribute('aria-pressed'),'true');
    await page.keyboard.press('Tab');
    const dismiss = detail.getByRole('button',{name:'수행평가 상세 닫기'});
    await dismiss.focus();
    assert.equal(await dismiss.evaluate(el => getComputedStyle(el).outlineColor), width === 375 ? 'rgb(197, 237, 103)' : 'rgb(87, 121, 22)');
    if(width===375){
      const close=detail.getByRole('button',{name:'수행평가 상세 닫기'});
      await close.hover();
      assert.notEqual(await close.evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(223, 236, 230)');
    }
    await detail.locator('#detailScoreInput').fill('95');
    assert.match(await detail.locator('#detailScoreContribResult').innerText(),/19.00점/);
    await detail.getByRole('button',{name:'수행평가 상세 닫기'}).click();
    await page.evaluate(()=>AcademicManager.openAssessmentModal('demo',true));
    const form=page.locator('#academicAssessmentModal');
    assert.equal(await form.locator('.test-rail #formAssessSessionsContainer input[type=date]').count(),2);
    assert.ok(await form.locator('.test-split').evaluate(el=>[el,...el.children].every(x=>x.scrollWidth<=x.clientWidth+1)));
    await form.locator('#btnAssessScheduleSingle').click();
    assert.equal(await form.locator('#formAssessDate').inputValue(),'2026-12-17');
    await form.locator('button[type=submit]').click({trial:true});
    await form.getByText('취소',{exact:true}).click();
  }
  await page.evaluate(() => App.showLanding());
  await page.setViewportSize({ width: 390, height: 950 });
  assert.equal(await page.locator('#mobileSidebarToggleBtn').isVisible(), false, 'Returning to login hides the menu');
  assert.deepEqual(errors, []);
  assert.deepEqual(externalRequests, []);
  console.log('PACE production checks passed: login, student identity, actual grades, pending exclusion, live update, empty state, permissions, review selection, mobile/desktop.');
})().catch(error => { console.error(error); process.exitCode = 1; }).finally(async () => { if (browser) await browser.close(); server.close(); });
