# PACE · Apple

Source: [Apple — getdesign.md](https://getdesign.md/apple/design-md). PACE uses the utility-card layout for study and account pages, and dark tiles for focused tasks and results.

- Canvas: white on parchment `#f5f5f7`, pearl `#fafafc`, ink `#1d1d1f`, dark tiles `#272729`, hairlines `#e0e0e0`.
- Use the PACE wordmark alone in navigation. Its first P is the standalone mark for app icons and the notebook.
- Lime `#b6e343` with ink `#171b10` for primary buttons, `#c5ed67` for progress on dark cards, deep olive `#44610f` for links on white. Reserve distinct status colors for learning outcomes, warnings and errors.
- SF Pro via the system font stack, Pretendard as Korean fallback. Display 56/40/34 px, weight 600; body 17/1.47, caption 14, metadata 12. Preserve IPA and exam typefaces.
- Use KBL Jump Bold for the login slogan and learning headings, including punctuation, numbers and English. Set “앞으로.” in KBL Jump EB Extended at matching visual height. Keep names, account controls and body copy in system type. [KBL](https://kbl.or.kr/intro/font) owns the Jump fonts and permits redistribution and commercial use; do not sell the fonts separately. Serve the original WOFF2 files locally.
- On student home, place the date, name, first-choice university and major, horizontal progress bar and shortcuts to the left of today's agenda. Stack them above the agenda on phones. Keep the university and major on one line in the body typeface. Use Barlow Condensed ExtraBold Italic (SIL OFL 1.1) for home progress, exam times, the English report headline and average score. Keep Korean units upright.
- Spacing: 4, 8, 12, 17, 24, 32, 48, 80 px. Utility controls 8/11 px radius, cards 18 px, pill actions and search. Aim for 44 px touch targets.
- Flat cards, no decorative gradients or UI shadows. Depth belongs to product imagery. Use translucent blurred navigation, thin dividers and generous whitespace. Stack account panels on phones.
- Shared variables and component rules: `apple.css`. Tailwind CDN utility equivalents: `index.html`.
