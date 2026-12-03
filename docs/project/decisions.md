
- 2026-12-03: MVP 3 (confirm hours) lives in `routes/hours.ts`, `services/hoursService.ts` (+ `hoursRules.ts`) and `repositories/hoursRepository.ts`; the router is registered in `app.ts` under `/api`.
- 2026-12-03: Hours can be confirmed on the day of the activity itself (only a future date is refused). To confirm with the PO.
- 2026-12-03: Several confirmed entries on the same day add up to the 8-hour cap; pending entries do not count.
- 2026-12-03: "Today" and the opportunity day are calculated in UTC (`toDay`). Cairo is UTC+2, so between 00:00 and 02:00 Cairo time the day can be off by one. Open decision.
- 2026-12-03: `errors.ts` gained NotFoundError (404), ForbiddenError (403) and RuleViolationError (422, stable `error` code + backlog message).
