# Vocabulary date-only scheduling

Approved by the user on 2026-11-12.

## Intent and scope
- Vocabulary tests use their assigned date only: 05:00 on that date through 04:59:59.999 the next day. No early access.
- Apply at read time to existing records as well as new assignments; ignore legacy `time` and `endTime` for vocabulary availability.
- Remove vocabulary time assignment controls only; keep the surrounding design and all other exam types unchanged. Do not add announcements or explanatory copy anywhere on the site.
- Preserve explicit administrator extensions, late-access overrides, completed states, mode prerequisites, and retry cooldowns.

## Approaches
- Selected: change the shared availability helper and vocabulary assignment/reschedule handling. Existing records work immediately without rewriting stored data.
- Rejected: bulk-migrate existing records; unnecessary writes and would not alone fix the current early-access rule.
- Rejected: display-only changes; these do not enforce the requested window.

## Implementation decisions
Use the existing local-date parsing convention. Compute the next local calendar day's 05:00 as an exclusive endpoint to include the whole 04:59 minute and handle month/year rollover. Keep explicit extension timestamps as exceptions rather than silently deleting administrator settings. Implementation stays in the existing JavaScript architecture with regression tests.
