# Assessment and progress Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans.

**Goal:** 수행평가 A안, 연속된 헤더와 영작 진도 표시.

**Architecture:** 기존 test-split과 WritingProgress.sync 응답을 재사용한다. 데이터 쓰기는 변경하지 않는다.

**Tech Stack:** JS, CSS, HTML, Playwright

**Spec:** docs/superpowers/specs/2026-12-17-assessment-progress-design.md

## Global Constraints
모바일 한 열, 기존 점수·영작 판정·자료 동작 보존.

## Review Focus
- 긴 과제명, 복수 차시
- PDF 유지
- 2회차 부분 진도
- 조회 실패와 저장 지연
- 응시 마감 시 잠금

### Task 1: 시험과 수행평가 모달
**Files:** index.html, pace.css, app.js, tests/{pace,passage-study}-browser.cjs

**Interfaces:** openAssessmentDetailModal / openAssessmentModal / openTextMemorizeScheduleModal 유지.

- [ ] `assert.equal(await schedule.locator('progress').count(),2)`와 수행평가 요약·날짜·점수 검사를 추가해 기존 화면에서 실패 확인.
- [ ] 헤더와 일정 배치, 영작 진행 상태 전환 구현.
- [ ] 두 브라우저 검사 및 PDF, `npm test` 통과 확인 후 커밋.
- [ ] 검토 후 배포 및 공개 파일 대조.
