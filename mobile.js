// The desktop grid and the phone agenda share the same selected month and editors.
Object.assign(App, {
  mobileWeek(date) {
    const start = new Date(`${date}T12:00:00`);
    start.setDate(start.getDate() - start.getDay());
    return Array.from({length:7}, (_, i) => this.formatDate(new Date(start.getFullYear(), start.getMonth(), start.getDate() + i)));
  },

  mobileEvents(studentId, tests, assessments) {
    const days = new Map();
    const add = (date, entry) => {
      if (!date) return;
      if (!days.has(date)) days.set(date, []);
      days.get(date).push(entry);
    };
    for (const item of assessments) {
      if (Number(item.studentId) !== Number(studentId)) continue;
      if (item.isMultiSchedule && item.sessions?.length) {
        item.sessions.forEach((session, i) => add(session.date, {item, session, number:i+1}));
      } else add(item.dueDate, {item, session:item});
    }
    for (const item of tests) {
      if (item.status === 'REVIEW_DATA_NEEDED') continue;
      add(item.date, {item});
      if (item.retestDate && item.retestDate !== item.date && item.type === 'REGULAR') {
        add(item.retestDate, {item, retest:true});
      }
    }
    return days;
  },

  addMobileAssessment() {
    if (this.state.view === 'student' && !this.isCalendarOnlyStudent()) {
      AcademicManager.openAssessmentModal(null, false, this.state.mobileDate);
    }
  },

  mobileTab(tab) {
    this.state.mobileTab = tab;
    this.switchStudentViewTab('calendar');
    window.scrollTo({top:0, behavior:'instant'});
  },

  showMobileDay(date) {
    const fromHome = this.state.mobileTab !== 'schedule';
    this.state.calendarDate = new Date(`${date}T12:00:00`);
    if (fromHome) this.mobileTab('schedule');
    else this.renderCalendar();
  },

  renderMobileSchedule() {
    const dashboard = document.getElementById('studentDashboardView');
    if (!dashboard || this.state.view !== 'student') return;
    const mobile = window.matchMedia('(max-width: 640px)').matches;
    const home = document.getElementById('mobileHome');
    const nav = document.getElementById('mobileNav');
    const agenda = document.getElementById('mobileAgenda');
    const schedule = this.state.mobileTab === 'schedule';
    home.hidden = !mobile || schedule;
    nav.hidden = !mobile;
    agenda.hidden = !mobile || !schedule || this.state.studentViewTab !== 'calendar';
    for (const panel of [home, agenda]) {
      if (panel.hidden) {
        panel.replaceChildren();
        panel.onclick = null;
      }
    }
    if (!mobile) return;

    const studentId = this.state.selectedStudentId;
    const tests = AppData.getTestsByStudentId(studentId);
    const days = this.mobileEvents(studentId, tests, AcademicManager.getAssessments());
    const today = this.getTodayDateString();
    const selected = this.formatDate(this.state.calendarDate);
    this.state.mobileDate = selected;
    const limited = this.isCalendarOnlyStudent();
    const e = value => this.escapeHtml(value);
    const label = date => new Date(`${date}T12:00:00`).toLocaleDateString('ko-KR', {month:'long',day:'numeric',weekday:'short'});
    const entries = date => days.get(date) || [];
    const dayButton = (date, active) => {
      const items = entries(date);
      const types = new Set(items.map(row => row.session ? 'assessment' : 'test'));
      const dots = Array.from(types, type => `<i class="dot-${type}"></i>`).join('');
      return `<button type="button" class="mobile-day" data-date="${date}" aria-pressed="${active}" aria-label="${label(date)}, 일정 ${items.length}건" ${date===today?'aria-current="date"':''}>
        <span>${Number(date.slice(-2))}</span><small aria-hidden="true">${dots}</small></button>`;
    };
    const eventRows = (date, withDate = false) => entries(date).map(({item, session, number, retest}, index) => {
      const title = item.title || (session ? '수행평가' : '시험');
      const period = session ? session.period || item.period || '3교시' : retest ? '재시험' : item.time && !['00:00','18:00'].includes(item.time) ? item.time : '종일';
      const details = session ? [item.subject, '수행평가', number && (session.title || `${number}차`)]
        : [this.getTestBadgeStyle(item, retest).tag];
      if (withDate) details.unshift(label(date));
      return `<button type="button" class="mobile-event" data-event="${index}" data-on="${date}">
        <span class="${session?'period':'exam'}">${e(period)}</span><strong>${e(title)}<small>${e(details.filter(Boolean).join(' · '))}</small></strong><span aria-hidden="true">›</span></button>`;
    }).join('');
    const open = event => {
      const button = event.target.closest('[data-event]');
      if (button) {
        const row = entries(button.dataset.on)[button.dataset.event];
        if (row.session) AcademicManager.openAssessmentDetailModal(row.item.id);
        else this.openTestDetailModal(row.item.id);
      }
      const day = event.target.closest('.mobile-day');
      if (day) this.showMobileDay(day.dataset.date);
    };
    dashboard.dataset.mobileTab = schedule ? 'schedule' : 'home';
    nav.children[0].setAttribute('aria-pressed', String(!schedule));
    nav.children[1].setAttribute('aria-pressed', String(schedule));
    const review = this.paceReview(tests);
    nav.children[2].disabled = !review;
    if (!schedule) {
      home.onclick = open;
      const week = this.mobileWeek(today);
      const upcoming = week.filter(date => date > today && days.has(date));
      const count = entries(today).filter(row => row.session).length;
      home.innerHTML = `<section class="phone-card"><div class="phone-heading"><h3>오늘의 일정</h3>${count ? `<span>수행평가 ${count}건</span>` : ''}</div>
        ${eventRows(today) || '<p>오늘은 예정된 일정이 없어요.</p>'}</section>
        <section class="phone-card"><div class="phone-heading"><h3>이번 주</h3><button type="button" onclick="App.showMobileDay('${today}')">월간 보기 ›</button></div>
          <div class="phone-week">${Array.from('일월화수목금토', d=>`<span>${d}</span>`).join('')}${week.map(date=>dayButton(date,date===today)).join('')}</div>
          ${upcoming.map(date=>eventRows(date,true)).join('') || '<p>이번 주 남은 일정이 없어요.</p>'}</section>
        <section class="phone-card phone-heading"><h3>복습</h3>${review ? `<button type="button" onclick="App.openPaceReview()">${e(this.paceReviewLabel(review))}</button>` : '<small>아직 배정된 복습이 없어요.</small>'}</section>`;
      return;
    }
    if (agenda.hidden) return;
    agenda.onclick = open;
    const grid = document.getElementById('calendarDaysGrid');
    for (const cell of grid.querySelectorAll('[data-day]')) {
      cell.querySelector('.mobile-day')?.remove();
      cell.insertAdjacentHTML('beforeend', dayButton(cell.dataset.day, cell.dataset.day === selected));
    }
    grid.onclick = event => {
      const day = event.target.closest('.mobile-day');
      if (day && document.getElementById('academicAssessmentModal').classList.contains('hidden')) this.showMobileDay(day.dataset.date);
    };
    agenda.innerHTML = `<section class="phone-card"><div class="phone-heading"><h3>${label(selected)}</h3>
      ${limited ? '' : '<button type="button" class="phone-add" onclick="App.addMobileAssessment()">＋ 일정 추가</button>'}</div>
      ${eventRows(selected) || '<p>등록된 일정이 없어요.</p>'}</section>
      ${limited ? '' : '<p class="phone-tip">날짜를 길게 눌러도 수행평가를 추가할 수 있어요.</p>'}
      <button type="button" class="phone-card phone-heading" onclick="App.switchStudentViewTab('list');window.scrollTo(0,0)">전체 시험 목록 <span aria-hidden="true">›</span></button>`;
  }
});

window.matchMedia?.('(max-width: 640px)').addEventListener('change', () => {
  if (App.state.view === 'student') App.renderStudentDashboard();
});
