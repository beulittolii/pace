# 본문 암기학습 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** B안의 도구 배치를 적용하고 시험 관련 동작은 더보기로 옮긴다.

**Architecture:** 기존 모달과 학습 상태를 사용한다. 모달 안에서만 스타일을 변경한다.

**Tech Stack:** HTML, JavaScript, CSS, Node, Playwright

**Spec:** `docs/superpowers/specs/2026-12-17-passage-study-design.md`

## Global Constraints
네 가지 모드와 단축키 유지. 시험 및 기록 처리 변경 없음.

## Review Focus
- 시험 연결 없이 열면 더보기 숨김.
- 다시 열 때 메뉴 닫힘.
- 학습 완료 시에도 응시 버튼 중복 없음.
- 작은 화면에서 긴 문장 읽기 가능.
- 검색 중 단축키로 카드가 넘어가지 않음.

---

### Task 1: 암기학습 창 재구성
**Files:** `index.html`, `app.js`, `pace.css`, `tests/passage-study-browser.cjs` (신규)

**Interfaces:** `App.openTextMemorizeStudyModal(testId, focusPassageId)` 및 `renderTmStudySubToolbar()`, `renderTmStudyContent()`, `renderTmStudyFooter()` 유지.

- [ ] `tests/passage-study-browser.cjs`에 로컬 예문으로 위 다섯 조건과 네 탭 전환, 힌트, 방향 전환, 카드 뒤집기, 평가를 검증한다. `assert.equal(await page.locator('#tmStudyMore[open]').count(), 0)`으로 초기 상태를, `assert.equal(await page.locator('#tmStudyMore summary').count(), 1)`로 시험용 메뉴를 확인한다.
- [ ] `node tests/passage-study-browser.cjs`에서 기존 메뉴 부재로 실패 확인.
- [ ] `index.html`에 지문 선택, 시험용 `details#tmStudyMore`, 닫기, 탭, 검색과 모드별 도구 순으로 배치한다. `app.js`에서 시험 동작을 메뉴로 통합하고 중복 안내를 제거한다.
- [ ] `pace.css`에 흰 바탕, 청록색 활성 탭과 진행률, 중앙 문장과 하단 평가 버튼을 적용한다. 375px과 1280px에서 가로 넘침이 없는지 확인한다.
- [ ] `node tests/passage-study-browser.cjs` 및 `npm test` 통과 확인, 브라우저에서 시안과 비교.
- [ ] `git add index.html app.js pace.css tests/passage-study-browser.cjs` 후 `git commit -m 'Simplify passage study and group exam actions'`.
