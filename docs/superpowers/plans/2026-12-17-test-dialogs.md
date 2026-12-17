# Test dialogs Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** PC 테스트 모달의 가로 공간을 활용하고 제출 결과를 기존 단어 시험과 통일한다.

**Architecture:** 기존 DOM ID와 이벤트를 유지하고 모달 단위로 CSS를 적용한다. 결과는 단어 테스트의 HTML 구조와 CSS를 재사용한다.

**Tech Stack:** HTML, CSS, JavaScript, Node, Playwright

**Spec:** docs/superpowers/specs/2026-12-17-test-dialogs-design.md

## Global Constraints
- 단어·문법·주간 복습 독립 페이지, 학사 관리, 저장·채점 동작 유지. 공통 문제풀이 코드는 문법에 영향이 없도록 적용한다.
- PC 대형 창 최대 1,000~1,200px, 모바일 한 열. 경고·진도·시간·주요 동작 보존.

## Review Focus
- 긴 영어 답안이 모바일에서 넘치지 않는다.
- 시험 유형 전환 시 숨김 설정이 다시 나타나지 않는다.
- 짧은 화면에서 저장과 닫기에 접근 가능하다.
- 오답 개수 기준의 합격 판정을 점수로 재계산하지 않는다.
- 만점일 때 빈 오답 링크가 없다.

### Task 1: 등록·일정·학습·응시·채점 모달
**Files:** index.html, pace.css, app.js, grammar.js, tests/passage-study-browser.cjs

**Interfaces:** 기존 App.openAddTestModal(), App.toggleTestFormType()와 모달 ID를 유지한다.

- [ ] 375/1280px에서 `assert.ok(width < 1000 || formWidth >= 1000)`, `assert.ok(shell.scrollWidth <= shell.clientWidth)`, `assert.ok(!await inactive.isVisible())`와 저장·닫기 클릭 검사를 추가한다.
- [ ] `node tests/passage-study-browser.cjs`에서 기존 등록 폭 실패 확인.
- [ ] 등록은 학생·일정과 출제 설정, 채점은 답안과 판정을 분리한다. 상세·일정·단어장·문법 배정 및 답안·본문 학습과 응시·연습 응시의 내부 폭 제한과 중복 안내를 정리한다. 날짜 변경과 연장은 작게 유지한다.
- [ ] `node tests/passage-study-browser.cjs`에서 두 화면 OK 확인.
- [ ] `git commit -m 'Widen and simplify responsive test dialogs'` (해당 파일만 스테이징).

### Task 2: 제출 결과
**Files:** app.js, index.html, pace.css, tests/passage-study-browser.cjs

**Interfaces:** App.renderTextMemorizeResult(result,testId,studentId)와 기존 연습 시험 제출 함수의 반환 및 복귀 동작 유지.

- [ ] `assert.equal(title,'본문암기 테스트를 마쳤어요.')`, `assert.equal(verdict,result.passed?'PASS':'FAIL')`, `assert.equal(perfectLinks,0)` 및 긴 답안 폭 검사. 영작·빈칸, 점수·오답 개수 기준을 포함한다.
- [ ] `node tests/passage-study-browser.cjs`에서 기존 제목 실패 확인.
- [ ] 단어 테스트의 grammar-result-heading, vocab-single-result, grammar-completion-verdict, 통계·기준·복귀 버튼 구조를 그대로 적용한다. 실제 판정과 시험별 단위를 사용한다. 합격 판정이 없는 연습은 제출 완료를 표시하고 해설과 특별 시험 회차를 보존한다.
- [ ] `npm test` 및 `node tests/passage-study-browser.cjs` 모두 실패 0, `git diff --check` 출력 없음 확인.
- [ ] `git commit -m 'Match test completion screens to existing vocabulary results'` (해당 파일만 스테이징).
