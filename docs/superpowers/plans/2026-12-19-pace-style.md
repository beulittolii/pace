# PACE style Implementation Plan
> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox syntax for tracking.

**Goal:** Complete the existing PACE theme across roles.

**Architecture:** Keep the original DOM and logic. Use existing apple.css tokens and version its link in index.html.

**Tech Stack:** CSS, HTML, Playwright

**Spec:** docs/superpowers/specs/2026-12-19-pace-style-design.md

## Global Constraints
Keep grading, storage, authentication, status colors and paper typography intact. Preserve staged and unstaged edits.

## Review Focus
Mobile overflow; dark panel contrast; admin table readability; active control visibility; disabled action contrast.

### Task 1: Shared visual rules
- [x] Add computed style assertions to tests/pace-browser.cjs alongside existing mobile overflow checks for admin controls, reports and test panels.
- [x] Run `node tests/pace-browser.cjs` and identify remaining legacy colors.
- [x] Update apple.css with #272729 panels, #b6e343 actions, #e0e0e0 borders and responsive rules. Refresh the index.html stylesheet URL.
- [x] Run `node tests/pace-browser.cjs` and `npm test`; inspect mobile and desktop captures and review git diff without staging user edits.
