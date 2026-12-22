# PACE Loading Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** C-2 ‘앞으로.’ 로딩을 모든 초기 진입 경로에 적용한다.

**Architecture:** 기존 로딩 컨테이너와 인증 호출을 유지한다. CSS로 움직임을 처리하고 화면 준비 시 동기적으로 숨긴다.

**Tech Stack:** HTML, CSS, JavaScript, Node test, Ego Lite

**Spec:** [승인된 디자인](../specs/2026-12-22-pace-loading-design.md)

## Global Constraints

최소 대기 0ms. 로그인 버튼 스피너, 상태 문구와 인증 동작 유지. 새 의존성 없음.

## Review Focus

- 빠른 응답: 첫 착지 전에도 즉시 종료한다.
- 역할 변경: 반복 중인 애니메이션이 초기화되지 않는다.
- 오류와 재시도: 이전 종료 타이머가 새 화면을 가리지 않는다.
- 동작 줄이기: 정지한 마침표가 보인다.
- 좁은 화면: 공과 상태 문구가 잘리지 않는다.

### Task 1: 공통 로딩 화면

**Files:** `index.html`, `style.css`, `apple.css`, `app.js`, `tests/auth.test.cjs`, `tests/auth-browser.cjs`

**Interfaces:** `App.showLoadingSkeleton(role = 'login', message = '')`, `App.finishInitialLoading()` 및 `#initialLoadingSkeleton` 유지.

- [ ] `tests/auth.test.cjs`에 C-2 마크업, 즉시 종료 `assert.equal(loader.hidden, true)`, 다시 표시한 직후 `assert.equal(loader.hidden, false)` 검증을 추가한다. 기존 브라우저 테스트의 shimmer 및 퇴장 대기 조건을 공과 hidden 상태로 갱신한다.
- [ ] `node --test tests/auth.test.cjs`에서 새 검증이 기존 구현에 실패함을 확인한다.
- [ ] `index.html`에서 역할별 모형을 세 글자와 공, 기존 상태 문구로 교체한다. `style.css`, `apple.css`에서 모형 전용 규칙을 정리하고 1.8초 주기, 0/20/40% 글자 접촉, 63~79% 마침표, 동작 줄이기 정지 상태를 구현한다.
- [ ] `app.js`에서 역할 변경 시 동일 요소를 유지하고 종료 시 220ms 타이머 없이 `hidden = true`를 설정한다.
- [ ] `npm test` 결과를 확인한다. Ego Lite에서 빠른 종료, 역할 전환 시 재생 연속성, 실패 후 재시도, 동작 줄이기, 320px 화면과 자동 로그인 안내를 검증한다.
- [ ] `git diff --check`와 변경 범위를 확인하고 관련 파일만 커밋한다.
