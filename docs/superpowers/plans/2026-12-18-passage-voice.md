# Passage voice Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Play study sentences with Samantha at normal speed.

**Architecture:** Select the voice in `App.speakSentence(text)` on each request. Let the browser resolve en-US when unavailable.

**Tech Stack:** Web Speech API, Node test runner.

**Spec:** [Voice choice](../specs/2026-12-18-passage-voice-design.md)

## Global Constraints
Keep dictionary audio and contractions intact. No network service added.

## Review Focus
Empty lists, late voices, localized names, non-US namesakes and missing getVoices must keep speech working.

### Task 1: Choose the passage voice
- [x] In `tests/passage-speech.test.cjs`, capture utterances across voice list changes. Assert `rate === 1`, `lang === 'en-US'`, matching Samantha identity, and default voice otherwise.
- [x] Run `node --test tests/passage-speech.test.cjs` and confirm the old rate and absent selection fail.
- [x] In `app.js`, update `speakSentence(text)` to choose US Samantha when listed and set rate 1.
- [x] Verify targeted tests, `npm test` and `git diff --check` pass.
