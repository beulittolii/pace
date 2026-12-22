# PACE 내신 성적 편집 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 학생·관리자 내신 등록과 수정에 승인된 과목별 편집 화면을 적용한다.

**Architecture:** `index.html`의 `.subject-row`를 과목별 편집 패널로 바꾸고 선택한 패널만 표시한다. 기존 DOM 입력값을 계산과 저장에 그대로 사용하고 `apple.css`에서는 `#academicSchoolGradeModal`에만 스타일을 적용한다.

**Tech Stack:** HTML, CSS, JavaScript, Node.js, Ego Lite

**Spec:** [승인된 설계](../specs/2026-12-23-school-grade-editor-design.md)

## Global Constraints
모의고사, 저장 형식, 기존 성적 산식은 변경하지 않는다. 브라우저 검증은 Ego Lite와 메모리의 예시 데이터만 사용한다.

## Review Focus
- 긴 과목명과 320px 화면에서도 입력칸과 저장 버튼에 접근할 수 있다.
- 선택하지 않은 과목의 오류도 해당 과목을 열고 입력칸에 초점을 둔다.
- 마지막 과목을 삭제해도 다시 추가할 수 있다.
- 과목 전환 시 0점과 교양 F가 유지된다.
- 관리자 저장과 학생 취소가 다른 학생의 기록에 영향을 주지 않는다.

### Task 1: 공용 편집기와 회귀 검증
**Files:** `index.html`, `apple.css`, `tests/ego-school-grade.cjs` (신규)

**Interfaces:** `AcademicManager.openSchoolGradeModal(id, isAdmin)`과 `handleSaveSchoolGrade(event)` 유지. `selectGradeSubject(row: HTMLElement | null): void`가 목록·모바일 선택기·패널을 동기화한다.

- [ ] `tests/ego-school-grade.cjs`에 실제 모달을 여는 예시 데이터 테스트를 작성한다. PC 1280px와 모바일 390·320px에서 `assert.equal(body.scrollWidth, body.clientWidth)`와 `assert.equal(visiblePanels.length, 1)`을 검사하고 긴 과목명, 저장 버튼의 화면 내 위치도 확인한다.
- [ ] `node tests/ego-school-grade.cjs`로 기존 표에서 실패를 확인한다.
- [ ] `index.html`의 모달과 `addSchoolGradeSubjectRow`를 바꿔 세 평가 유형의 모든 입력을 유지한다. `selectGradeSubject`를 열기·학기 변경·추가·삭제·오류 이동에 연결하고 `updateGradeModalPreview`에서 목록 결과와 하단 요약을 갱신한다.
- [ ] `apple.css`에 흰색 바탕, 차콜 원점수 영역, 라임 저장 버튼, 고정 상하단과 스크롤 본문을 구현한다. 좁은 폭에서는 왼쪽 목록을 상단 선택기로 전환한다.
- [ ] Ego 테스트에서 숨은 필드 오류의 `document.activeElement`, 전체 삭제 후 재추가, 0점·F 전환, 4개 점수 100점의 원점수 100, 관리자 저장 후 재열기·학생 취소 후 두 학생 기록 일치를 검증한다.
- [ ] `node tests/ego-school-grade.cjs`와 `git diff --check`가 성공하는지 확인하고 PC·모바일 표시를 검토한다.
- [ ] `git add index.html apple.css tests/ego-school-grade.cjs docs/superpowers/plans/2026-12-23-school-grade-editor.md` 후 `git commit -m 'Redesign school grade editing by subject'`로 기록한다.
