# Remove Admin Profile Creation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 어드민의 새 학생 생성 UI만 제거하고 기존 프로필 관리를 보존한다.

**Architecture:** `app.js`의 생성 카드와 전용 핸들러만 삭제한다. 기존 Node VM 테스트 방식으로 실제 렌더 결과를 확인하고 데이터 계층은 유지한다.

**Tech Stack:** JavaScript, Node.js built-in test runner.

**Spec:** `docs/superpowers/specs/2026-11-09-remove-admin-profile-creation-design.md`

## Global Constraints
- 기존 프로필 수정·저장·삭제와 가입·계정 연결 흐름을 변경하지 않는다.
- 데이터 계층과 사용자 소유의 미추적 파일을 변경하지 않는다.

## Review Focus
- 학생 목록이 비어 있어도 생성 입력과 버튼이 나타나지 않아야 한다.
- 기존 학생의 이름·목표·권한 입력, 저장·삭제 버튼을 유지한다.
- 생성 전용 핸들러는 제거하며 다른 데이터 API는 보존한다.

### Task 1: 생성 UI와 전용 핸들러 제거

**Files:** Modify `app.js`; Test `tests/cleanup.test.cjs`.

**Interfaces:** Consumes `AppData.getStudents()`; preserves `App.renderAdminStudentsTab()`, `App.handleSaveStudentProfile(studentId)`, `App.confirmDeleteStudentProfile(studentId)`.

- [x] 기존 VM fixture로 학생 1명/0명 렌더 테스트 추가. `newStudentName`, `newStudentTarget`, `newStudentAccessMode`, `handleAddStudentProfile`, 생성 문구가 렌더 결과에 없음을 확인한다. 기존 학생 입력 ID와 저장·삭제 호출은 유지하고 생성 핸들러는 `undefined`인지 확인한다.
- [x] `node --test tests/cleanup.test.cjs` 실행: 새 테스트 2개가 기존 생성 UI 때문에 실패함을 확인했다.
- [x] `app.js`에서 생성 카드와 `handleAddStudentProfile()`만 제거했다.
- [x] `npm test` 72/72 통과, `node --check app.js`, `git diff --check` 성공.
- [x] 별도 리뷰에서 기존 프로필 관리·데이터 API 보존 확인, 지적 사항 없음.
