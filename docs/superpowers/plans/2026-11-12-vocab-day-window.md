# Vocabulary Date Window Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make vocabulary scheduling date-only, available from 05:00 to the next day's 04:59 inclusive.

**Architecture:** Update `App.getTestTimeStatus(test)` for vocabulary records, keeping existing overrides and other exam behavior. Hide vocabulary-only time controls and discard their values on save/reschedule, without changing design or adding copy.

**Tech Stack:** Plain JavaScript, Node test runner, existing VM fixtures.

**Spec:** `docs/superpowers/specs/2026-11-12-vocab-day-window-design.md`

## Global Constraints
- No early vocabulary access; existing assignments use the same new window.
- No site announcement, explanation, redesign, or unrelated exam changes.
- Preserve administrator extensions, late access, completed states and retry rules.
- No dependency additions, deployment, or automatic git commits.

## Review Focus
- Exact boundaries: 04:59:59.999 before opening, 05:00 opening, next-day 04:59:59.999 allowed, next-day 05:00 closed.
- Legacy custom time fields must not override the date window.
- Month/year rollover uses calendar-day arithmetic.
- Completed, extended and late-enabled vocabulary records retain their overrides.
- Regular/practice exams retain their previous availability behavior.

### Task 1: Enforce and save date-only vocabulary schedules

**Files:** Modify `app.js`, `index.html`, `package.json`; create `tests/vocab-schedule.test.cjs`.

**Interfaces:** Consume existing `App.parseDateTime(dateStr, timeStr, isEnd)`, `App.getTestTimeStatus(test)`, form save/reschedule methods, and VM test fixtures. Preserve the existing availability return shape `{status,label,canStart,message}`.

- [x] Add clock-controlled VM regression tests for all five Review Focus cases; assert NOT_STARTED before opening, IN_PROGRESS within the window, and EXPIRED at next-day 05:00. Test direct start cannot bypass these results.
- [x] Add form tests asserting vocabulary time controls are hidden (other types visible), vocabulary save/edit/reschedule ignores stale time inputs and saves blank `time`/`endTime`, and moved dates determine the new window. Use existing tests' data/DOM stubs.
- [x] Run `node --test tests/vocab-schedule.test.cjs`; confirm failures demonstrate the old behavior.
- [x] Update `getTestTimeStatus(test)` in `app.js`: vocabulary start is date 05:00; default deadline is next calendar date 05:00 exclusive; explicit extension timestamps retain their current inclusive semantics. Require vocabulary start before granting access. Preserve completed/late rules and all non-vocabulary paths.
- [x] In `toggleTestFormType()`, hide `.form-time-applicable` only for vocabulary. In `handleSaveTestForm()`, use blank time fields for vocabulary. In `openRescheduleModal()` and `confirmRescheduleTest()`, hide the existing time-control wrapper for vocabulary, show it for other types, and clear vocabulary times when moving. Add an ID to that wrapper in `index.html`; no new visible copy or styling.
- [x] Register the regression test in `package.json`. Run `npm test`, `node --check app.js`, and `git diff --check`; require all to pass. Review the diff for accidental design/copy changes and unrelated files.
- [x] Report verified results and leave changes uncommitted for the user.
