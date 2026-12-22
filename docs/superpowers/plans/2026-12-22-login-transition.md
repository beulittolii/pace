# Login Transition Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 로그인 성공 시 C-2 화면에서 대시보드로 300ms 동안 자연스럽게 전환한다.

**Architecture:** `PaceAuth.enter`가 홈 표시 성공을 알리고 `App.finishInitialLoading`은 즉시 로딩 상태를 해제한다. CSS로 사라지는 로딩 화면과 대시보드의 진입을 겹친다.

**Tech Stack:** HTML, CSS, JavaScript, Node test, Ego Lite

**Spec:** [로그인 완료 전환](../specs/2026-12-22-login-transition-design.md)

## Global Constraints

최소 대기 0ms. 전환 중 입력 가능. C-2 반복과 로그인 버튼 유지.

## Review Focus

- 학생과 관리자 모두 성공 시 한 번만 전환한다.
- 자동 로그인 종료가 중복 호출돼도 전환이 끊기지 않는다.
- 전환 중 새 요청이 시작되면 이전 효과가 종료된다.
- 오류·초대 코드·비로그인 상태에서는 홈이 보이지 않는다.
- 동작 줄이기 설정에서는 즉시 전환한다.

### Task 1: 로그인 성공 전환

**Files:** `auth.js`, `app.js`, `style.css`, `index.html`, `tests/auth.test.cjs`

**Interfaces:** `App.finishInitialLoading(dashboardId = null)`에 성공한 경우에만 `studentDashboardView` 또는 `adminDashboardView`를 전달한다.

- [ ] `tests/auth.test.cjs`에서 학생·관리자 성공 시 전달한 ID, 오류·초대 코드에서 ID 없음, 즉시 `assert.equal(loader.hidden, true)`를 검증한다.
- [ ] `node --test tests/auth.test.cjs`에서 성공 경로 ID 누락으로 실패하는지 확인한다.
- [ ] `auth.js`에서 `home()` 성공 후 ID를 정한다. `app.js`에서 중복 완료는 무시하고 새 로딩 시작 시 이전 전환을 취소한다.
- [ ] `style.css`에서 로딩 화면의 불투명도를 300ms 동안 낮추고 입력을 통과시킨다. 홈은 6px 아래에서 제자리로 이동한다. 동작 줄이기에서는 효과를 끈다. `index.html`의 변경 자원 버전을 갱신한다.
- [ ] Ego Lite에서 다섯 검토 항목과 전환 중 클릭을 확인한다. `npm test`로 기존 로컬 누락 파일 관련 실패 외 회귀가 없는지 확인하고 깨끗한 복사본에서 전체 통과를 검증한다.
- [ ] `git diff --check` 통과 후 관련 파일만 커밋한다.
