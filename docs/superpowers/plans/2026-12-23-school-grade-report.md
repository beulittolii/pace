# School grade report Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 결합안의 요약과 추이, 1안의 과목 표를 학생과 관리자에게 제공한다.

**Architecture:** 기존 AcademicManager가 두 역할의 학기와 학생을 선택한다. 공용 렌더러가 기존 gradeStatistics로 요약과 SVG 추이를 계산하고 과목별 상세와 기존 모달을 연결한다.

**Tech Stack:** HTML, CSS, JavaScript, SVG, Ego Lite

**Spec:** [내신 성적표](../specs/2026-12-23-school-grade-report-design.md)

## Global Constraints
기존 산식과 저장 형식, 모달, 수행평가 연결을 유지한다. 단어 성적·모의고사 제외.

## Review Focus
- 미등록 학기에는 등급을 만들어내지 않는다.
- 0점과 F가 표시된다.
- 필터링 후 수정 대상이 일치한다.
- 관리자 학생 변경 시 다른 학생 성적이 남지 않는다.
- 320px에서 긴 과목명과 상세가 넘치지 않는다.

### Task 1: 공용 성적표
**Files:** index.html, apple.css, tests/ego-school-grade.cjs

**Interfaces:** `renderSchoolReport(studentId, isAdmin)`을 두 역할의 기존 렌더 함수에서 호출한다.

- [ ] Ego 테스트에 요약 4개, 6학기 중 누락된 점, 0점·F, 필터 수정, 학생 전환, 긴 과목명의 `scrollWidth <= clientWidth`를 추가한다.
- [ ] `node tests/ego-school-grade.cjs`에서 기존 화면의 실패를 확인한다.
- [ ] 중복된 내신 표와 렌더링을 공용 보고서로 바꾸고 반응형 스타일을 추가한다.
- [ ] Ego 테스트와 깨끗한 배포 복사본의 `npm test`, `git diff --check`를 확인한다.
- [ ] 대상 파일만 커밋하고 변경 검토 후 main에 반영해 푸시하고 GitHub Pages의 버전과 정적 자산을 확인한다.
