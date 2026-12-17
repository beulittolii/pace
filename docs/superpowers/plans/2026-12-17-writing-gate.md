# 영작 연습 응시 조건 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 관리자 선택에 따라 학생이 두 회차를 완료한 뒤 본문암기시험에 응시한다.

**Architecture:** 시험에 관리자 전용 설정을 두고 진도는 학생과 시험에 연결된 Firestore 문서에 저장한다. 트랜잭션으로 중복 정답을 막고 시험 시작 직전 최신 진도를 조회한다.

**Tech Stack:** HTML, CSS, JavaScript, Firestore, Node, Playwright

**Spec:** docs/superpowers/specs/2026-12-17-writing-gate-design.md

## Global Constraints
기본 해제, 시험 범위 전체 기준 2회, 재시험 인정, 기존 점수·시간·재시험 권한 유지.

## Review Focus
- 검색 결과 한 문장 반복 시 전체 완료 금지
- 두 기기에서 동일 회차 중복 처리 방지
- 저장 실패 후 다시 시도
- 다른 학생 진도 접근 금지 및 관리자의 미리보기 분리
- 서술형 필터와 출제 범위 변경 반영

### Task 1: 응시 조건과 화면
**Files:** `app.js`, `index.html`, `pace.css`, `firestore.rules`, `tests/auth-rules.test.cjs`, `tests/passage-study-browser.cjs`

- [ ] 두 문장으로 첫 문장 반복, 오답 후 정정, 회차 1·2, 저장 실패와 다시 열기, 필수 해제, 서술형 범위, 권한 검사를 추가하고 기존 코드에서 실패를 확인한다.
- [ ] `formTextMemorizeRequireWriting` 체크박스와 시험별 저장·편집을 연결한다. 본문 가리기와 연결 동작을 제거한다.
- [ ] `startTextMemorizeExam(testId, studentId)`와 일정·더보기에서 조건을 확인한다. 학생 진도 저장 시 회차와 범위를 검증하고 결과를 표시한다.
- [ ] `node tests/passage-study-browser.cjs`, `npm test`, `npm run test:auth-rules` 통과 확인 후 검토한다.
- [ ] 승인된 배포 범위에서 Firestore 규칙과 GitHub Pages를 순서대로 적용하고 공개 버전을 확인한다.
