# Passage paper Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox syntax for tracking.

**Goal:** Publish the approved desktop and mobile paper viewer.

**Architecture:** Keep scope selection in App. Render a single paper from stored results in a dedicated JS module and use scoped CSS for screen and print.

**Tech Stack:** Web platform, Node test runner, GitHub Pages.

**Spec:** [Paper design](../specs/2026-12-18-passage-paper-design.md)

## Global Constraints
No grading or database changes. Use the existing study and exam routes.

## Review Focus
Repeated words, multiple mistakes, blank submissions, no errors, and missing snapshots. Keep answer strings escaped.

### Task 1: Presentation and navigation
- [x] Add `tests/passage-paper.test.cjs` for cloze IDs, totals, writing answers, legacy and blank papers. Confirm failure with `node --test tests/passage-paper.test.cjs`.
- [x] Implement `PassagePaper.render` and `mount` in `passage-paper.js`, replace old presentation in `app.js`, register resources in `index.html` and style `passage-paper.css`.
- [x] Exercise desktop, mobile dialog, highlight and print with synthetic results in the browser.
- [x] Run `npm test`, review, commit the release and push main. Confirm the live assets match. 181 tests, v2.1.52, 47f61d6.
