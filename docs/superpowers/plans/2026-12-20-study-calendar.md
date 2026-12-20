# Study and calendar implementation plan

**Goal:** Implement the approved [study and calendar design](../specs/2026-12-20-study-calendar-design.md).

**Architecture:** Show vocabulary deadlines in the schedule and exam details only. Keep the existing study state machine and the assessment form, replacing the views in place.

**Tech Stack:** Browser JS, CSS, Node tests, Ego Lite.

## Global constraints
Preserve other test types, permissions, existing calendar layout and assessment click targets. Use Ego Lite for browser checks.

## Review focus
Early dates, next-day cutoff, extended deadlines, multiple rounds, mobile overflow.

### Task 1: Schedule and calendar
- [x] Update tests/vocab-schedule.test.cjs and tests/pace-browser.cjs for early access, precise cutoff, superscript, and immediate detailed registration. Confirm old behavior fails.
- [x] Change app.js timing and index.html registration. Change colors only in apple.css for existing schedule elements and legend.
### Task 2: Study
- [x] Add list, filtering, flip, and repeat assertions; redesign app.js study renderer, index.html toolbar and apple.css using A.
- [x] Check npm test, Ego Lite with tests/ego-calendar.cjs at desktop and phone sizes, and git diff --check.
- [x] Verify desktop plus, touch hold, scroll cancellation, pink assessment events, and the removal of the study deadline and list registration button.
