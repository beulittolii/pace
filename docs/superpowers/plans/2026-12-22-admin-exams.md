# PACE Admin Exams Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 관리자 프로필의 회원 재연결 기능을 제거하고 시험·성적 관리를 승인된 A안으로 바꾼다.

**Architecture:** 기존 초대 코드와 학생 계정은 유지한다. 관리자 표에서 조회 조건만 별도로 관리하고 기존 시험별 표시·저장 함수를 재사용한다. 조회와 저장은 단계별로 검증한다.

**Tech Stack:** HTML, CSS, JavaScript, Node test, Ego Lite

**Spec:** [관리자 시험·성적 관리와 학생 프로필 정리](../specs/2026-12-22-admin-exams-design.md)

## Global Constraints

실제 데이터 변경·배포 없음. 계정 소유권과 잠금 검사 유지. 기존 시험별 기능과 권한 유지. 브라우저 검증은 Ego Lite와 가상 데이터만 사용한다.

## Review Focus

- 회원 재연결 제거 후에도 초대 코드 사용자 이름이 표시된다.
- 전체 학생 조회가 다른 탭의 학생 선택을 바꾸지 않는다.
- 마감 연장·문법 영역별 재시험·주간 복습 잠금을 미응시로 잘못 집계하지 않는다.
- 빠른 연속 입력과 실패 시 다른 학생 성적을 덮어쓰지 않는다.
- 모바일에서 마지막 행의 메뉴가 잘리지 않고 대기 전환 취소 시 기록이 보존된다.

### Task 1: 가입 회원 재연결 제거

**Files:** `auth.js`, `auth.css`, `index.html`, `AUTH_SETUP.md`, `tests/auth.test.cjs`, `tests/auth-integration.cjs`

**Interfaces:** `PaceAuth.renderAdmin()`의 초대 코드 표시 유지. `PaceAuth.linkStudent` 제거.

- [ ] `tests/auth.test.cjs`에 `assert.equal(typeof auth.linkStudent, 'undefined')`와 사용한 초대 코드의 이름 표시, 연결 선택창 부재 검증을 추가한다. 통합 테스트에서 이전 프로필로 옮기는 부분을 원래 계정의 기록 유지 확인으로 바꾼다.
- [ ] `node --test --test-name-pattern='초대 코드' tests/auth.test.cjs`에서 연결 함수가 존재해 실패함을 확인한다.
- [ ] 연결 UI·트랜잭션·전용 스타일·안내 문구를 제거하고 초대 코드에 필요한 이름만 지역 변수로 조회한다. 가입·프로필 편집·저장된 연결 정보와 보안 규칙은 유지한다.
- [ ] 같은 명령으로 통과를 확인하고 관련 파일만 커밋한다.

### Task 2: 학생별 표와 조회

**Files:** `index.html`, `app.js`, `apple.css`, `pace.css`, `mobile.css`, `tests/cleanup.test.cjs`, `tests/pace-browser.cjs`

**Interfaces:** `App.renderAdminTestsTab()`, `App.renderAdminExamRow(test, options)` 유지. `App.adminExamGroup(test, tests)`는 `scheduled`, `completed`, `retest`, `missed` 또는 특수 진행 상태를 위한 `null`을 반환한다.

- [ ] `tests/cleanup.test.cjs`에서 `assert.equal(App.adminExamGroup(extended, tests), 'scheduled')` 등으로 마감 연장, 영역별 재시험 통과, 주간 복습 잠금, 미응시, 완료를 검증한다. 전체 조회 후 선택 ID 보존, 복합 검색과 빈 목록, 우선순위와 요약 수 일치를 검증한다.
- [ ] `node --test tests/cleanup.test.cjs`에서 새 분류·필터 부재로 실패함을 확인한다.
- [ ] `app.js`에서 현재 학생 ID와 전체 조회 여부를 분리한다. 기존 마감·문법·주간 복습 판정을 재사용하고 진행 중·잠김·채점 대기는 전체에서 실제 상태를 그대로 표시한다. 검색·종류·날짜 필터 후 요약을 계산하고 상태별 필터를 적용한다. 재시험·미응시 우선 표시, 전체 조회 시 이름 표시, 필터 초기화를 구현한다.
- [ ] `index.html`과 세 CSS 파일에 A안 학생 검색 사이드바, 상태 카드 5개, 표와 모바일 세로 목록을 적용한다. `tests/pace-browser.cjs`의 순서 가정을 확인하며 기존 추가·미리보기와 5열 구조를 보존한다.
- [ ] `node --test tests/cleanup.test.cjs` 통과와 Ego Lite에서 320px 및 PC의 학생 전환·검색·필터·빈 목록을 확인하고 커밋한다.

### Task 3: 빠른 채점과 관리 메뉴

**Files:** `app.js`, `index.html`, `apple.css`, `tests/cleanup.test.cjs`, `tests/weekly-review-browser.cjs`, `tests/pace-browser.cjs`

**Interfaces:** `App.saveAdminScore(testId, value)`는 일반 시험만 저장한다. `App.quickUpdateTestStatus(testId, newStatus)`와 기존 시험별 관리 동작을 사용한다.

- [ ] `tests/cleanup.test.cjs`에 `assert.equal(saved.score, '0')`, 자동 채점 편집 차단, 저장 실패 및 연속 입력 시 값 보존, 초기화 취소 시 삭제·저장 호출 0건을 검증한다.
- [ ] `node --test tests/cleanup.test.cjs`에서 빠른 저장과 초기화 확인 부재로 실패함을 확인한다.
- [ ] 일반 시험은 기존 점수 형식을 유지하고 Enter·포커스 이동당 한 번만 저장한다. 실패한 행의 값을 복원하고 오류를 알린다. 상태를 대기로 돌려 결과를 지울 때는 먼저 확인한다. 시험별 상세·변경·연장·삭제는 해당 행의 ‘···’에서 실행하고 Esc로 닫는다.
- [ ] 기존 브라우저 테스트에 메뉴 열기 단계를 반영한다. Ego Lite로 연속 입력·저장 실패·필터 유지·마지막 행 메뉴·키보드 조작·삭제 취소를 검증한다. `index.html`의 변경 자원 버전을 갱신한다.
- [ ] `git diff --check`와 `npm test`를 실행한다. 로컬의 기존 `firestore-rules.html` 누락 외 회귀가 없는지 확인하고 관련 파일만 커밋한다. 별도 커밋 복사본에서 전체 테스트 통과를 확인한다.
