const PassagePaper = (() => {
  const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({
    '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
  })[c]);
  const number = n => String(n).padStart(2, '0');
  const button = (label, action, attrs = '') => `<button type="button" data-pp="${action}" ${attrs}>${label}</button>`;
  const icon = name => `<i aria-hidden="true" class="fa-solid fa-${name}"></i>`;

  // Prefer saved identities. Older papers can lack IDs; consume each legacy error only once.
  function errorLookup(result, reconstructed) {
    const byId = new Map(), bySentence = new Map(), legacy = [];
    for (const error of result?.wrongList || []) {
      if (error.blank?.id && !reconstructed) byId.set(error.blank.id, error);
      else if (error.sentIndex != null && !error.blank) bySentence.set(error.sentIndex, error);
      else legacy.push(error);
    }
    return (s, blank) => {
      const match = blank ? byId.get(blank.id) : bySentence.get(s.sentIndex);
      if (match) return match;
      const idx = legacy.findIndex(e => {
        if (!blank) return e.correctEn?.trim().toLowerCase() === s.en.trim().toLowerCase();
        const sent = e.blank?.sentIndex ?? e.sentIndex;
        const word = e.blank?.cleanWord || e.blank?.word || e.correctWord;
        return (sent == null || sent === s.sentIndex) && word?.toLowerCase() === blank.word.toLowerCase();
      });
      return idx < 0 ? null : legacy.splice(idx, 1)[0];
    };
  }

  function clozeRow(s, result, errorFor) {
    const fixes = [];
    let total = 0;
    const text = s.tokens.map(token => {
      if (!token.isBlank) return escape(token.text);
      const b = token.blankObj;
      total++;
      const error = errorFor(s, b);
      let word;
      if (!result) {
        const length = b.length || b.word.length;
        word = `<span class="pp-blank">${'_'.repeat(Math.min(40, Math.max(4, length)))} <small>(${escape(length)}자)</small></span>`;
      } else if (error) {
        const mine = escape(result.userAnswers?.[b.id]?.trim() || error.userAns || '(미입력)');
        fixes.push(`<span><del>${mine}</del> → <b>${escape(b.word)}</b></span>`);
        word = `<mark>${mine}</mark>`;
      } else {
        word = `<u>${escape(result.userAnswers?.[b.id] || b.word)}</u>`;
      }
      return escape(b.prefix) + word + escape(b.suffix);
    }).join(' ');
    const correction = fixes.length ? `<div class="pp-fixes"><small>교정</small>${fixes.join('')}</div>` : '';
    return { total, wrong: fixes.length, body: `<p lang="en" class="pp-en">${text}</p>${correction}` };
  }

  // Align words so one omitted word doesn't highlight the rest of a long sentence.
  function writingDiff(mine, model) {
    const a = mine.split(/\s+/), b = model.split(/\s+/);
    const equal = (i,j) => a[i].toLowerCase() === b[j].toLowerCase();
    if (a.length * b.length > 40000) return [escape(mine), escape(model)];
    const lengths = Array.from({length:a.length+1}, () => new Uint16Array(b.length+1));
    for (let i=a.length-1; i>=0; i--) {
      for (let j=b.length-1; j>=0; j--) {
        lengths[i][j] = equal(i,j) ? lengths[i+1][j+1]+1 : Math.max(lengths[i+1][j], lengths[i][j+1]);
      }
    }
    const left = [], right = [];
    let i=0, j=0;
    while (i<a.length || j<b.length) {
      if (i<a.length && j<b.length && equal(i,j)) {
        left.push(escape(a[i++]));
        right.push(escape(b[j++]));
      } else if (j===b.length || (i<a.length && lengths[i+1][j]>=lengths[i][j+1])) {
        left.push(`<mark>${escape(a[i++])}</mark>`);
      } else right.push(`<ins>${escape(b[j++])}</ins>`);
    }
    return [left.join(' '), right.join(' ')];
  }

  function writingRow(s, result, errorFor) {
    if (!result) return { total:1, wrong:0, body:`<div class="pp-lines"></div>
      <details class="pp-model"><summary>모범 답안 보기</summary><p lang="en">${escape(s.en)}</p></details>` };
    const error = errorFor(s);
    const mine = result.userAnswers?.[`sent_${s.sentIndex}`]?.trim() || error?.userAns || (error ? '(미입력)' : s.en);
    const [answer, model] = error ? writingDiff(mine, s.en) : [escape(mine)];
    const line = (label, text) => `<div class="pp-writing"><small>${label}</small><p class="pp-en" lang="en">${text}</p></div>`;
    return { total:1, wrong:Number(!!error), body:line('내 답',answer)+(error ? line('정답',model) : '') };
  }

  function render({test, studentName, sentences, full, result, reconstructed = false}) {
    const errorFor = errorLookup(result, reconstructed);
    const rows = sentences.map((s,i) => ({
      n:i+1, sentence:s, group:s.passageId || s.partTitle || s.lessonTitle,
      ...(full ? writingRow : clozeRow)(s, result, errorFor)
    }));
    const errors = rows.filter(r => r.wrong);
    const total = result?.total ?? rows.reduce((n,r) => n+r.total,0);
    const correct = result?.correct ?? total - (result?.wrongCount ?? rows.reduce((n,r) => n+r.wrong,0));
    const score = Number(result?.score) || 0;
    const mode = full ? '문장 영작' : '빈칸 채우기';
    const byCount = (result?.cutoffType || test.textMemorizeCutoffType) === 'WRONG_COUNT';
    const criterion = byCount ? `오답 ${result?.maxWrong ?? test.textMemorizeMaxWrong ?? 3}개 이하`
      : `${result?.cutoffScore ?? test.textMemorizeCutoff ?? test.cutoffScore ?? 80}점 이상`;
    const summary = result ? `<div class="pp-summary">
      <div class="pp-ring"><svg viewBox="0 0 110 110" aria-hidden="true"><circle cx="55" cy="55" r="49"/>
      <circle cx="55" cy="55" r="49" pathLength="100" stroke-dasharray="${Math.min(100,Math.max(0,score))} 100"/></svg>
      <strong>${score}<small>점</small></strong><span class="${result.passed?'pp-good':'pp-bad'}">${result.passed?'통과':'미통과'}</span></div>
      <div class="pp-counts"><div>전체 ${full?'문장':'빈칸'}<b>${escape(total)}</b></div><div>정답<b class="pp-good">${escape(correct)}</b></div><div>오답<b class="pp-bad">${total-correct}</b></div></div></div>`
      : `<p class="pp-ungraded">미응시 · ${escape(total)}${full?'문장':'개 빈칸'}</p>`;
    const state = r => !result || !r.total ? '' : r.wrong ? (full?'오답':`오답 ${r.wrong}개`) : (full?'정답':'모두 정답');
    const board = rows.map(r => button(r.n, 'jump', `data-index="${r.n}" aria-label="${r.n}번 문장 ${state(r)}" class="${!result||!r.total?'pp-neutral':r.wrong?'pp-miss':''}"`)).join('');
    const articles = rows.map(r => {
      const s = r.sentence;
      const part = s.partTitle?.replace(/\s*\(\d+문장\)$/, '') || s.lessonTitle;
      return `<article class="pp-row" tabindex="-1" data-n="${r.n}">
        <div class="pp-meta"><b>${number(r.n)}번 문장</b>${part?`<span title="${escape(s.lessonTitle)}">${escape(part)}</span>`:''}
        ${full?'':`<span>빈칸 ${r.total}개</span>`}${s.isDescriptiveTarget?'<span>서술형</span>':''}
        <strong class="${r.wrong?'pp-bad':'pp-good'}">${state(r)}</strong></div>
        <h2>${escape(s.ko)}</h2>${r.body}
        ${s.grammarPoint?`<details class="pp-grammar"><summary>문법 포인트</summary><p>${escape(s.grammarPoint)}</p></details>`:''}
      </article>`;
    }).join('');
    const html = `<div class="pp-scroll">
      <div class="pp-top"><nav><b><img src="pace-wordmark.svg?v=5" width="86" height="23" alt="PACE"></b>${button(`${icon('chevron-left')}<span>학습공간</span>`,'back','aria-label="학습공간으로 돌아가기"')}
      <strong>본문암기 · ${mode}</strong>${button(`${icon('print')}<span>인쇄</span>`,'print','aria-label="시험지 인쇄"')}</nav></div>
      <div class="pp-layout"><aside class="pp-rail">
        <div class="pp-kind">본문암기　·　${mode}${test.textMemorizeDescriptiveOnly?' · 서술형 엄선':''}</div>
        <h1>${escape(test.title || test.passageBook || '본문암기 시험지')}</h1>
        <div class="pp-info">${escape(studentName)}　·　${escape(test.date || '지정일')}　·　${rows.length}문장</div>
        ${summary}<div class="pp-board-head"><strong>${result?'문장별 채점':'문장 번호'}</strong>${errors.length?button('오답만 보기','board','aria-pressed="false"'):''}</div>
        <div class="pp-board">${board}</div></aside>
        <div class="pp-list"><div class="pp-tabs">
          ${button(`전체 문장 <span>${rows.length}</span>`,'all','aria-pressed="true"')}
          ${result?button(`오답 문장 <span>${errors.length}</span>`,'wrong',`aria-pressed="false" ${errors.length?'':'disabled'}`):''}
          <small>${escape(test.passageBook)}</small></div>
          ${reconstructed?'<p class="pp-info">저장된 원본이 없어 현재 본문으로 복원했습니다. 실제 출제 위치와 다를 수 있습니다.</p>':''}
          ${articles}<p class="pp-end">${escape(test.passageBook)} · 합격 기준 ${escape(criterion)}</p></div></div></div>
        <div class="pp-dock">${button(`${icon('list-ul')}문장 목록`, 'menu','aria-haspopup="dialog"')}
        ${errors.length?button(`다음 오답 ${icon('arrow-right')}`,'next'):''}</div>
        <dialog class="pp-sheet" aria-label="문장 바로가기"><div class="pp-sheet-top"><div>문장 바로가기${button('×','close','aria-label="닫기"')}</div>
        <div class="pp-switch">${button(`전체 ${rows.length}`,'menu-all')}${errors.length?button(`오답 문장 ${errors.length}`,'menu-wrong'):''}</div></div><div class="pp-groups"></div></dialog>`;
    return {html, rows, errors};
  }

  function mount(root, options, onBack) {
    const {html, rows, errors} = render(options);
    root.innerHTML = html;
    const get = selector => root.querySelector(selector);
    const scroll = get('.pp-scroll'), tabs = get('.pp-tabs'), dialog = get('.pp-sheet');
    const articles = [...root.querySelectorAll('.pp-row')];
    const numbers = [...get('.pp-board').children];
    let active = 0, filtered = false, boardOnly = false, menuOnly = !!errors.length;
    const groups = new Map();
    for (const row of rows) {
      if (!groups.has(row.group)) groups.set(row.group, []);
      groups.get(row.group).push(row);
    }
    function pressed(action, value) {
      get(`[data-pp="${action}"]`)?.setAttribute('aria-pressed', String(value));
    }
    function menu() {
      pressed('menu-all', !menuOnly);
      pressed('menu-wrong', menuOnly);
      get('.pp-groups').innerHTML = [...groups.values()].map((group,i) => {
        const visible = group.filter(r => !menuOnly || r.wrong);
        if (!visible.length) return '';
        const s = group[0].sentence;
        const count = group.reduce((n,r) => n+r.wrong,0);
        const entries = visible.map(r => button(`${number(r.n)}번 문장<small class="${r.wrong?'pp-bad':'pp-good'}">${!options.result || !r.total?'':r.wrong?`오답 ${r.wrong}개`:'정답'}</small>`, 'jump', `data-index="${r.n}" aria-current="${r.n===active}"`)).join('');
        return `<details ${i<2 || group.some(r=>r.n===active)?'open':''}><summary>${escape(s.partTitle || s.lessonTitle || `${i+1}문단`)}${count?`<small class="pp-bad">오답 ${count}개</small>`:''}</summary>${entries}</details>`;
      }).join('');
      dialog.scrollTop = 0;
    }
    function select(n) {
      if (active===n) return;
      numbers[active-1]?.removeAttribute('aria-current');
      active=n;
      const current=numbers[n-1];
      current.setAttribute('aria-current','true');
      const board=current.parentElement;
      if (!current.hidden && board.clientHeight && board.scrollHeight>board.clientHeight) {
        const bounds=board.getBoundingClientRect(), rect=current.getBoundingClientRect();
        if (rect.top<bounds.top) board.scrollTop+=rect.top-bounds.top-5;
        if (rect.bottom>bounds.bottom) board.scrollTop+=rect.bottom-bounds.bottom+5;
      }
    }
    function filter(only) {
      filtered=only;
      pressed('wrong',only);
      pressed('all',!only);
      articles.forEach((el,i)=>el.classList.toggle('pp-filtered',only && !rows[i].wrong));
      select(only?errors[0].n:1);
    }
    function jump(n) {
      if (dialog.open) dialog.close();
      if (filtered && !rows[n-1].wrong) filter(false);
      if (boardOnly && !rows[n-1].wrong) toggleBoard();
      const target=articles[n-1];
      select(n);
      target.focus({preventScroll:true});
      target.scrollIntoView({block:'start',behavior:'instant'});
      root.querySelector('.pp-arrival')?.classList.remove('pp-arrival');
      void target.offsetWidth;
      target.classList.add('pp-arrival');
    }
    function toggleBoard() {
      boardOnly=!boardOnly;
      pressed('board',boardOnly);
      get('[data-pp="board"]').textContent=boardOnly?'전체 보기':'오답만 보기';
      numbers.forEach((b,i)=>b.hidden=boardOnly && !rows[i].wrong);
    }
    root.onclick = event => {
      if (event.target===dialog && event.clientY<dialog.getBoundingClientRect().top) dialog.close();
      const b=event.target.closest('[data-pp]');
      if (!b) return;
      switch (b.dataset.pp) {
        case 'back': onBack(); break;
        case 'print': window.print(); break;
        case 'jump': jump(Number(b.dataset.index)); break;
        case 'next': jump((errors.find(r=>r.n>active) || errors[0]).n); break;
        case 'board': toggleBoard(); break;
        case 'all': case 'wrong':
          filter(b.dataset.pp==='wrong');
          if (boardOnly!==filtered && errors.length) toggleBoard();
          menuOnly=filtered;
          scroll.scrollTop=0;
          break;
        case 'menu': menu(); dialog.showModal(); break;
        case 'close': dialog.close(); break;
        case 'menu-all': case 'menu-wrong': menuOnly=b.dataset.pp==='menu-wrong'; menu(); break;
      }
    };
    select(1);
    scroll.onscroll = () => {
      // Sample inside the row, past the gap between its scroll margin and the sticky tabs.
      const edge=tabs.getBoundingClientRect().bottom+12;
      const current=articles[active-1].getBoundingClientRect();
      if (current.top<=edge && current.bottom>edge) return;
      // Preserve an explicit jump to a short final sentence at the end of the page.
      if (scroll.scrollTop+scroll.clientHeight>=scroll.scrollHeight-1 && current.bottom>edge) return;
      const visible=articles.find(el=>!el.classList.contains('pp-filtered') && el.getBoundingClientRect().bottom>edge);
      if (visible) select(Number(visible.dataset.n));
    };
  }
  return {render, mount};
})();
if (typeof module !== 'undefined') module.exports = PassagePaper;
