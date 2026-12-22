# Admin tabs Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Apply the exam workflow and visual language to the other three admin screens.

**Architecture:** Reuse exam layout styles and App renderers. Keep persistence, authentication and destructive confirmations in existing handlers.

**Tech Stack:** HTML, JS, CSS, Node tests, Ego Lite.

**Spec:** docs/superpowers/specs/2026-12-22-admin-tabs-design.md

## Global Constraints

Preserve student views, invitations, result grading and storage formats. Use in-memory browser fixtures only.

## Review Focus

- No students: invitations remain available.
- Changing student: action targets follow selection.
- Quoted book names: filters still work.
- No matching sets: calendar remains usable.
- Narrow screens: destructive controls stay distinct and readable.

---

### Task 1: Profiles

Files: `app.js`, `index.html`, `auth-data.js`, `auth.css`, `apple.css`, `mobile.css`, `tests/cleanup.test.cjs`. Consume `AppData.getStudents()`, retain `App.renderAdminStudentsTab()`.

- [ ] Add fixture assertions `assert.match(html,/paceAccountAdmin/)` for empty roster and `assert.match(editor,/editStudentName_2/)` after selecting student 2. Verify search does not discard edits.
- [ ] Run `node --test tests/cleanup.test.cjs` and observe failure.
- [ ] Reuse exam heading and roster; separate invitation mount from profile updates. Bind save and deletion menu to selected ID. Stack on mobile.
- [ ] Rerun suite and check selection, deletion cancellation and invites in Ego Lite.
- [ ] Commit profile files and tests.

### Task 2: Vocabulary

Files: `app.js`, `index.html`, `apple.css`, `mobile.css`, `tests/cleanup.test.cjs`. Retain `App.renderAdminVocabTab()` and `App.setVocabBookFilter(bookName)`.

- [ ] Test quoted book selection and Day sorting with `assert.deepEqual(titles,['Day 2','Day 10'])`; verify zero matches preserve `App.selectVocabResultDate` controls.
- [ ] Run `node --test tests/cleanup.test.cjs` and observe failure.
- [ ] Replace accordion with book list, global counts and searchable rows, one create action and existing preview/audio/study/edit/delete handlers. Keep calendar and grading below.
- [ ] Rerun suite and check mobile cards, preview and date switching in Ego Lite.
- [ ] Commit vocabulary files and tests.

### Task 3: Data management and integration

Files: `index.html`, `apple.css`, `mobile.css`, `tests/cleanup.test.cjs`. Preserve `App` export/import/reset and `AcademicManager` cloud/clear/sample handlers.

- [ ] Assert `assert.match(danger,/confirmResetData/)` and check all seven actions appear once in their groups.
- [ ] Run `node --test tests/cleanup.test.cjs` and observe failure.
- [ ] Group file and cloud actions, isolate dangerous actions, retain file input and warnings. Update asset versions.
- [ ] Verify `npm test` against clean tracked files and `git diff --check`. In Ego Lite check all tabs at 320, 390, 768 and 1280px with `assert.ok(scrollWidth <= innerWidth)` and inspect danger grouping.
- [ ] Commit data screen and tests.
