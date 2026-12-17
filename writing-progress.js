// One progress document per assignment and student. Filters never change the assigned scope.
const WritingProgress = (() => {
  function scopeFor(passages, ids, descriptiveOnly) {
    return passages.filter(p => ids.includes(p.id)).flatMap(p =>
      (p.sentences || []).flatMap((s, i) => descriptiveOnly && !s.isDescriptiveTarget ? [] : [`tm_sent_${p.id}_${i}`])
    );
  }

  function status(scope, saved) {
    const same = JSON.stringify(scope) === JSON.stringify(saved?.scope);
    const first = same ? saved.first : [];
    const second = same ? saved.second : [];
    const total = scope.length;
    const rounds = first.length < total ? 0 : second.length < total ? 1 : 2;
    const done = rounds === 0 ? first : second;
    const label = rounds === 2 ? '영작 연습 2회 완료' : `영작 연습 ${rounds + 1}회차 · ${done.length}/${total}문장`;
    return { first, second, rounds, done, label };
  }

  // Keep the expected round when Firestore retries, so two devices cannot count
  // the final answer of one round as the first answer of the next.
  async function transact(test, step) {
    const {doc,runTransaction} = window.firebaseFns;
    const ref = doc(window.firebaseDB, 'tests', test.id);
    const progress = doc(window.firebaseDB, 'tests', test.id, 'writingProgress', String(test.studentId));
    return runTransaction(window.firebaseDB, async tx => {
      const current = (await tx.get(ref)).data();
      if (!current || current.studentId !== test.studentId || current.type !== 'TEXT_MEMORIZE' ||
          JSON.stringify(current.writingScope ?? null) !== JSON.stringify(test.writingScope ?? null)) {
        throw Error('시험 설정이 변경되었습니다. 일정을 다시 열어 주세요.');
      }
      const scope = current.writingScope;
      if (!scope) return null;
      if (!scope.length) throw Error('영작 연습 범위를 확인해 주세요.');
      const saved = (await tx.get(progress)).data();
      const state = status(scope, saved);
      if (!step || state.rounds === 2 || state.rounds !== step.round || state.done.includes(step.id)) return state;
      if (!scope.includes(step.id)) throw Error('출제 범위가 변경되었습니다.');
      const next = {scope, first:state.first, second:state.second};
      next[state.rounds === 0 ? 'first' : 'second'] = [...state.done,step.id];
      tx.set(progress, next);
      return status(scope, next);
    });
  }
  // A newly opened screen must not read the state from before a pending save.
  const pending = new Map();
  async function sync(test, step = null) {
    const key = `${test.id}/${test.studentId}`;
    const previous = pending.get(key);
    if (previous) await previous.catch(() => {}); // Read the last confirmed state after a failed save.
    const result = transact(test, step);
    if (!step) return result;
    pending.set(key, result);
    try { return await result; }
    finally { if (pending.get(key) === result) pending.delete(key); }
  }
  return {scopeFor, sync};
})();
