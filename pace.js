/** PACE presentation: read existing student data without changing grading or storage. */
Object.assign(App, {
  paceStudent() {
    if (!this.state.isAdminLoggedIn && !this.state.isStudentLoggedIn) return null;
    return AppData.getStudentById(this.state.selectedStudentId) || null;
  },
  paceReview(tests) {
    const monday = WeeklyReviewLogic.monday(this.getTodayDateString());
    const reviews = tests.filter(test => test.type === 'VOCAB_REVIEW');
    const current = reviews.filter(test => test.weekStart === monday);
    return (current.length ? current : reviews.filter(test => test.date <= this.getTodayDateString()))
      .sort((a, b) => Number(Boolean(a.isPreview)) - Number(Boolean(b.isPreview)) || String(b.date).localeCompare(String(a.date)))[0] || null;
  },
  renderPaceHome() {
    const student = this.paceStudent(), banner = document.getElementById('studentBanner');
    if (!student || !banner) return;
    const e = value => this.escapeHtml(String(value ?? ''));
    const tests = AppData.getTestsByStudentId(student.id), review = this.paceReview(tests);
    const grammar = this.grammarStatistics(tests);
    const regular = tests.filter(test => test.type !== 'GRAMMAR');
    const total = regular.length + grammar.total;
    const done = regular.filter(test => test.status === 'PASS' || test.retestStatus === 'RETEST_PASS' || (test.type === 'PRACTICE' && test.practiceResult)).length + grammar.passed;
    const finished = review && (AppData.getWeeklyReviewResult(review.id)?.completed || ['NO_ERRORS', 'EXCLUDED'].includes(review.reviewStage));
    const reviewLabel = !review ? '아직 배정된 복습이 없어요' : finished ? '복습 결과 확인하기' : review.reviewStage === 'LOCKED' ? '복습 준비 현황 보기' : '주간 복습 시작하기';
    const university = (AcademicManager.getTargetUnivs()[student.id] || []).find(item => item.rank === 1);
    const goal = student.target?.trim();
    const universityGoal = university?.name ? `${university.name}${university.major ? ' · ' + university.major : ''}` : '';
    const today = this.getTodayDateString();
    const agenda = tests.filter(test => test.date === today)
      .sort((a, b) => String(a.time || '').localeCompare(String(b.time || '')));
    const percent = total ? Math.round(done / total * 100) : 0;
    const date = new Date(`${today}T12:00:00+09:00`).toLocaleDateString('ko-KR', {
      timeZone: 'Asia/Seoul', month: 'long', day: 'numeric', weekday: 'long'
    });
    const rows = agenda.map((test, index) => {
      const badge = this.getTestBadgeStyle(test);
      const time = test.time && !['00:00', '18:00'].includes(test.time) ? test.time : '종일';
      return `<button class="home-task" type="button" data-task="${index}">
        <time>${e(time)}</time><strong>${e(test.title || '시험')}</strong>
        <span class="${badge.class}">${e(badge.tag)}</span><i aria-hidden="true" class="fa-solid fa-chevron-right"></i>
      </button>`;
    }).join('');
    banner.innerHTML = `<div class="home-welcome">
      <div class="home-identity"><span>${e(student.name)}님</span><time datetime="${today}">${date}</time></div>
      <h2>오늘도, <em>내 페이스로.</em></h2>
        ${goal || universityGoal ? `<dl>
          ${goal ? `<dt>나의 목표</dt><dd>${e(goal)}</dd>` : ''}
          ${universityGoal ? `<dt>목표 대학</dt><dd>${e(universityGoal)}</dd>` : ''}
        </dl>` : ''}
    </div>
    <div class="pace-home-panels home-grid">
      <section class="home-agenda"><h3>오늘의 시험 <span>${agenda.length}</span></h3>
        ${rows ? `<div class="home-tasks">${rows}</div>` : `<div class="home-empty"><p>오늘은 예정된 시험이 없어요.</p></div>`}
      </section>
      <section class="home-summary">
        <div class="home-stats"><div><h3>전체 학습 진도</h3><p><b>${done}</b> / ${total} 완료</p></div>
          <div class="home-ring"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44"/><circle cx="50" cy="50" r="44" pathLength="100" stroke-dasharray="${percent} 100"/></svg><strong>${total ? percent + '%' : '—'}</strong></div>
        </div>
        <button type="button" onclick="App.showPaceLearningReport()">나의 성적 살펴보기 <i aria-hidden="true" class="fa-solid fa-chevron-right"></i></button>
        <div class="home-review"><h3>주간 복습</h3><button type="button" ${review ? '' : 'disabled'} onclick="App.openPaceReview()">${reviewLabel} ${review ? '<i aria-hidden="true" class="fa-solid fa-chevron-right"></i>' : ''}</button></div>
      </section>
    </div>`;
    banner.onclick = event => {
      const button = event.target.closest('[data-task]');
      if (button) this.openTestDetailModal(agenda[button.dataset.task].id);
    };
  },
  openPaceReview() {
    const student = this.paceStudent();
    if (!student) return;
    const review = this.paceReview(AppData.getTestsByStudentId(student.id));
    if (review) this.openWeeklyReviewModal(review.id);
  },
  paceScoreRecords(studentId) {
    const tests = AppData.getTestsByStudentId(studentId).filter(test => test.type === 'VOCAB');
    const byId = new Map(tests.map(test => [test.id, test]));
    const latest = new Map(), hasResult = new Set();
    const timestamp = result => String(result.updatedAt || result.completedAt || '');
    for (const result of AppData.getVocabTestResults()) {
      if (Number(result.studentId) !== Number(studentId) || !byId.has(result.testId)) continue;
      hasResult.add(result.testId);
      const key = `${result.testId}:${result.direction}`;
      if (!latest.has(key) || timestamp(result) >= timestamp(latest.get(key))) latest.set(key, result);
    }
    const records = [];
    for (const result of latest.values()) {
      if (result.waitingGrading && !result.gradedByAdmin) continue;
      if (result.score === null || result.score === undefined || String(result.score).trim() === '') continue;
      const score = Number(result.score);
      if (!Number.isFinite(score) || score < 0 || score > 100) continue;
      const test = byId.get(result.testId);
      records.push({ title: `${test.title} · ${this.getVocabDirectionShortLabel(Number(result.direction))}`, date: test.date, score, timestamp: timestamp(result) || test.date });
    }
    // Legacy manually graded schedules have no structured result. Only a single
    // unambiguous score is eligible; combined display strings are not averaged.
    for (const test of tests) {
      if (hasResult.has(test.id) || !['PASS', 'FAIL'].includes(test.status)) continue;
      const match = String(test.score ?? '').match(/^\s*(\d+(?:\.\d+)?)\s*(?:점)?(?:\s*\([^)]*\))?\s*$/);
      if (match && Number(match[1]) <= 100) records.push({ title: test.title, date: test.date, score: Number(match[1]), timestamp: test.date });
    }
    return records.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  },
  async showPaceLearningReport() {
    if (!this.paceStudent()) return;
    if (!(await this.checkAndConfirmVocabTestExit())) return;
    this.closeAllModals();
    this.clearVocabQuestionTimer();
    for (const id of ['landingView', 'studentDashboardView', 'adminDashboardView', 'vocabTestView', 'practiceTestView', 'textMemorizePaperView', 'grammarTestView', 'weeklyReviewView']) document.getElementById(id)?.classList.add('hidden');
    this.state.view = 'paceReport';
    this.state.reportKind = 'vocab';
    this.updateHeaderActions();
    this.renderPaceReport();
    window.scrollTo({ top: 0 });
  },
  switchReport(kind) {
    if (this.state.view !== 'paceReport') return;
    this.state.reportKind = kind === 'school' && !this.isCalendarOnlyStudent() ? 'school' : 'vocab';
    this.renderPaceReport();
  },
  renderPaceReport() {
    const student = this.paceStudent();
    if (!student) return;
    const limited = this.isCalendarOnlyStudent();
    const school = !limited && this.state.reportKind === 'school';
    document.querySelector('#paceReportView .report-switch').hidden = limited;
    document.getElementById('reportDate').textContent = `LEARNING REPORT / ${this.getTodayDateString()}`;
    document.getElementById('reportSubtitle').textContent = school
      ? `${student.name}님의 학기별 내신 성적입니다.` : `${student.name}님의 채점이 완료된 단어 학습 기록입니다.`;
    document.getElementById('reportVocab').setAttribute('aria-pressed', String(!school));
    document.getElementById('reportSchool').setAttribute('aria-pressed', String(school));
    document.getElementById('stuContentSchoolGrade').classList.toggle('hidden', !school);
    const vocab = document.getElementById('vocabReport');
    vocab.hidden = school;
    if (school) return AcademicManager.renderStudentSchoolGrades();
    const records = this.paceScoreRecords(student.id), e = value => this.escapeHtml(String(value ?? ''));
    const average = records.length ? Math.round(records.reduce((sum, result) => sum + result.score, 0) / records.length) : null;
    vocab.innerHTML = `<div class="grammar-result-panels">
      <section class="grammar-result-panel pace-report-primary">
        <div class="pace-panel-top"><span>01 / AVERAGE</span><span>채점 완료 결과 평균</span></div>
        <div class="grammar-result-main">
          <h2>${records.length ? 'YOUR RECORD.' : 'YOUR NEXT STEP.'}</h2>
          <div class="pace-report-score">${average ?? '—'}${average === null ? '' : '<span>점</span>'}</div>
          <p>${records.length ? '꾸준함이 만든 오늘의 결과.' : '첫 번째 학습 기록을 기다리고 있어요.'}</p>
        </div>
        <div class="grammar-result-panel-bottom"><span>시험 유형별 최신 채점 결과 ${records.length}건 기준</span><span>KEEP YOUR PACE.</span></div>
      </section>
      <section class="grammar-result-panel pace-report-history">
        <div class="pace-panel-top"><span>02 / HISTORY</span><span>한 걸음씩 쌓은 기록</span></div>
        <div class="pace-history">${records.length ? records.map((result, index) => `<div><span class="pace-history-index">${String(index + 1).padStart(2, '0')}</span><div><h3>${e(result.title)}</h3><p>${e(result.date)}</p></div><strong>${result.score}<small>점</small></strong></div>`).join('') : '<p class="pace-report-empty">아직 채점이 완료된 단어 시험이 없습니다.<br>학습을 마치면 이곳에 기록이 쌓입니다.</p>'}</div>
        <div class="grammar-result-panel-bottom"><span>다음 한 걸음도 나의 속도로.</span></div>
      </section>
    </div>`;
  }
});
