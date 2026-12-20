# Calendar and goals implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Register assessments from dates and retire student learning goals.

**Architecture:** Reuse AcademicManager's assessment editor and validation. Remove goal writers before a field-only Firestore cleanup.

**Tech Stack:** Browser JS, CSS, Node, Firebase Firestore.

**Spec:** docs/superpowers/specs/2026-12-20-calendar-goals-design.md

## Global Constraints
Preserve calendar-only restrictions, student identity, scores, university choices, and unrelated `target` fields.

## Review Focus
Existing event clicks open details. Calendar-only accounts cannot register. Expanding settings retains input. Empty university data leaves no label. Cleanup never replaces a document.

### Task 1: Calendar
- [ ] In `tests/pace-browser.cjs` click a non-today date, assert `formAssessDate`, save subject/title, check event details, expanded fields and restricted access. Run `node tests/pace-browser.cjs` to see the missing date button.
- [ ] In `app.js`, `index.html`, `apple.css` add date buttons and extend `openAssessmentModal(id, isAdmin, date)` with compact mode and a details toggle. Preserve full edit mode.
- [ ] Rerun the browser suite at mobile and desktop sizes and commit calendar changes.

### Task 2: Profile and permissions
- [ ] Update `tests/auth.test.cjs`, `tests/auth-browser.cjs`, `tests/auth-rules.test.cjs`, `tests/pace-browser.cjs` to expect two tabs, no goal writes, university text only if set and signup without target. Verify failures with `npm test` and `npm run test:auth-rules`.
- [ ] Remove goal editor, state and writes in `auth.js`, `app.js`, `data.js`, `index.html`, `pace.js`, `apple.css`, `auth.css`. Update `firestore.rules` to accept signup without target and prevent goal updates.
- [ ] Rerun auth, browser and unit tests; check signup compatibility before release and commit.

### Task 3: Cleanup
- [ ] Test that each Firestore write masks only `target`, rejects other paths and skips absent fields in `tests/remove-goals.test.cjs` with `node --test tests/remove-goals.test.cjs`.
- [ ] Implement `scripts/remove-goals.cjs` using a projection of `students` in `english-mastery-d4427`, update masks and existence preconditions. Run tests before applying changes.
- [ ] Compare dry-run count with applied count, verify zero remaining and report any access or rollout blockers. Commit the utility and tests.
