# Working agreement: the API contract

The team works against one shared contract so the four MVP epics and the stretch features can be built in parallel.
The rules below are how we change it; section 8 says what is on `main` at v1.0.

The contract is the shared package from the foundation guide (`src/shared`, imported as `@vht/shared`), filled in
from the Jira backlog (VHT-1 to VHT-23) and the INVEST stretch stories. Frontend and backend code against it, so
the four MVP epics and the stretch features can be built in parallel and the whole app never has to be finished first.

**This replaces the earlier `@vht/contracts` draft.** That draft used its own folder, Node's test runner, string ids
and different names. This version follows the repo guide: integer ids (Prisma), `STUDENT | NGO | COORDINATOR`,
`APPLIED | ACCEPTED | REJECTED`, one `date` per opportunity, Vitest in `tests/unit`, no build step.

## 1. Put it in the repo

1. Copy `src/shared/*` over the guide's `src/shared` (`roles.ts` is unchanged) and `tests/unit/shared/*` into `tests/unit/`.
2. `npm install -w @vht/shared zod`. The guide installs Zod in the backend only; the contract needs it too.
3. Add `src/shared` to `include` in the root `tsconfig.json`.
4. Add two lines to `docs/project/decisions.md`: "Zod is also a dependency of `@vht/shared`" and "`features.ts` holds the stretch feature flags".
5. Run `npm run test:all`. Expected: the 50 contract and rule tests pass.

## 2. How each side uses it

```ts
// backend: routes/applications.ts (thin) -> services/hoursService.ts (rules) -> repositories/
const input = endpoints.confirmHours.input.parse({ ...req.body, applicationId: Number(req.params.applicationId) });

// services/hoursService.ts: the rule is shared, the data comes from the repository
const check = checkHourConfirmation({ applicationStatus, opportunityDay, entryDay: input.date,
  hours: input.hours, alreadyConfirmedHours, today: toDay(now()) });
if (!check.ok) throw new ApiError(check.code);   // error middleware: HTTP_STATUS[code] + { code, message }

// frontend: pages call `api.confirmHours(...)`; the stub works before the backend exists
const api = createStubApi({ confirmHours: async () => { throw new ApiError('DAILY_LIMIT_EXCEEDED'); } });
```

- The whole backend is one type, `Api`. `ApiFor<'MVP3'>` gives one epic's slice to one team.
- `fixtures.ts` has an answer for every operation; adding an endpoint without a fixture does not compile.
- Business errors are `ApiError(code)`. The messages are the exact texts from the backlog (`ERROR_MESSAGES`), and the frontend switches on `code`.
- Time-based rules take `today` / `now` as arguments, which is the guide's injected-clock rule.

## 3. Operations (generated from the code)

| Epic | Operation | Route | Who | Stories | Status |
|---|---|---|---|---|---|
| AUTH | `register` | POST `/api/auth/register` | PUBLIC | VHT-4 | mvp |
| AUTH | `login` | POST `/api/auth/login` | PUBLIC | VHT-5 | mvp |
| MVP1 | `createOpportunity` | POST `/api/opportunities` | NGO | VHT-7 | mvp |
| MVP1 | `listOpportunities` | GET `/api/opportunities` | STUDENT, NGO, COORDINATOR | VHT-8 | mvp |
| MVP1 | `updateOpportunity` | PATCH `/api/opportunities/:opportunityId` | NGO | VHT-9 | mvp |
| MVP2 | `applyToOpportunity` | POST `/api/opportunities/:opportunityId/applications` | STUDENT | VHT-10 | mvp |
| MVP2 | `listApplicants` | GET `/api/opportunities/:opportunityId/applications` | NGO | VHT-11a, VHT-11b | mvp |
| MVP2 | `decideApplication` | POST `/api/applications/:applicationId/decision` | NGO | VHT-11a, VHT-11b | mvp |
| MVP2 | `listMyApplications` | GET `/api/me/applications` | STUDENT | VHT-12 | mvp |
| MVP3 | `listVolunteers` | GET `/api/opportunities/:opportunityId/volunteers` | NGO | VHT-13, VHT-17 | mvp |
| MVP3 | `confirmHours` | POST `/api/applications/:applicationId/hours` | NGO | VHT-14a, VHT-14b, VHT-15, VHT-16, VHT-18 | mvp |
| MVP4 | `getMyProfile` | GET `/api/me/profile` | STUDENT | VHT-19 | mvp |
| MVP4 | `getMyHistory` | GET `/api/me/history` | STUDENT | VHT-20 | mvp |
| MVP4 | `lookupStudent` | GET `/api/students/lookup` | COORDINATOR | VHT-21 | mvp |
| STRETCH | `getMyCertificate` | GET `/api/me/certificate` | STUDENT | CERT-1, CERT-2, VHT-22 | stretch |
| STRETCH | `issueCertificate` | POST `/api/me/certificates` | STUDENT | CERT-3 | stretch |
| STRETCH | `verifyCertificate` | GET `/api/certificates/:code` | PUBLIC | CERT-3 | stretch |
| STRETCH | `getFacultyLeaderboard` | GET `/api/leaderboards/faculty` | STUDENT, COORDINATOR | LEAD-1, LEAD-2, LEAD-4 | stretch |
| STRETCH | `setLeaderboardOptOut` | PUT `/api/me/leaderboard-opt-out` | STUDENT | LEAD-3 | stretch |
| STRETCH | `getFacultyRanking` | GET `/api/leaderboards/faculties` | COORDINATOR | VHT-23 | stretch |
| STRETCH | `listMyReminders` | GET `/api/me/reminders` | STUDENT | REM-1 | stretch |
| STRETCH | `getReminderSettings` | GET `/api/me/reminder-settings` | STUDENT | REM-2 | stretch |
| STRETCH | `updateReminderSettings` | PUT `/api/me/reminder-settings` | STUDENT | REM-2 | stretch |

VHT-6 (role-based access) is the `roles` column: a wrong role gets 403 and no token gets 401. `VHT-1` to `VHT-3` are enablers, not operations.

## 4. Rules in code (`rules.ts`)

| Rule | Backlog | Function | Error code |
|---|---|---|---|
| Only the owning NGO confirms hours | VHT-18 | service checks ownership | `FORBIDDEN` (403) |
| Only ACCEPTED students get hours | VHT-16 | `checkHourConfirmation` | `APPLICATION_NOT_ACCEPTED` |
| No hours before the activity | VHT-16 | `checkHourConfirmation` | `ACTIVITY_NOT_HAPPENED` |
| Only the opportunity date | VHT-16 | `checkHourConfirmation` | `DATE_NOT_OPPORTUNITY_DATE` |
| Hours above 0, decimals allowed | VHT-14b | Zod `positive()` + `checkHourConfirmation` | `VALIDATION_FAILED` |
| At most 8 hours per student per day per opportunity, entries add up | VHT-15 | `checkHourConfirmation` | `DAILY_LIMIT_EXCEEDED` |
| Remaining allowance | VHT-17 | `remainingAllowance` | |
| Only confirmed hours count | VHT-19 | `verifiedTotal` | |
| Ties share a rank (1, 2, 2, 4) | LEAD-1, VHT-23 | `rankByHours` | |
| Reminder window and lead time | REM-1, REM-2 | `isReminderDue` | |

The checks run in a fixed order (table order above, after ownership), so the same input always gives the same error.

## 5. Changes the stretch features need in `schema.prisma`

The MVP needs nothing beyond the guide's schema. The stretch stories need a **small, announced schema PR** (the guide's schema rule):

- `User`: `faculty String?`, `leaderboardOptOut Boolean @default(false)`, `remindersEnabled Boolean @default(true)`, `reminderLeadTimeHours Int @default(24)`
- A `Certificate` model (code, snapshot of the hours, `issuedAt`) for CERT-3

## 6. Decisions to confirm with the Product Owner

| # | Question | What the contract assumes |
|---|---|---|
| 1 | Can an NGO confirm hours on the day of the activity itself? ("date has passed", VHT-14a, is ambiguous) | Yes: only a future date is refused |
| 2 | Several hour entries on the same day for one student (already raised in the backlog) | Yes; the entries add up to the 8-hour cap |
| 3 | VHT-23 ranks **faculties** against each other (coordinator). LEAD-1 to LEAD-4 rank **students** within a faculty | Both exist as separate operations (`getFacultyRanking`, `getFacultyLeaderboard`); pick one or keep both |
| 4 | REM-1 shows the activity location, and its 4th criterion is about a cancelled activity. No story adds location or cancelling | The contract has neither; remove those lines or add stories |
| 5 | CERT-1 shows the student ID. The schema has only the email | The certificate uses the email; add a `universityId` or change the criterion |
| 6 | An NGO needs to list its own opportunities (past ones too) and its applicants. No story says so | Added as `listOpportunities({ mine: true })` and `listApplicants`; add them to VHT-8 and VHT-11a |
| 7 | VHT-4 lets anyone register as COORDINATOR, so anyone can read every student's record (VHT-21) | The contract allows it as written; for the demo, seed the coordinator or protect that role |
| 8 | Dates and time zone (Cairo is UTC+2). `toDay` reads the day exactly as written in the string | Store and compare days in one zone in the service; write the choice in `decisions.md` |

## 7. Changing the contract

1. A change to `src/shared` is its own small PR, announced in the group chat before it merges (same rule as `schema.prisma`).
2. `npm run test:all` must pass, including the fixtures check, which proves every operation still has a valid answer.
3. After Sprint 0, MVP changes are **additive only**: a new optional field or operation is fine; a rename or removal needs a decision at sprint planning.
4. Stretch operations are drafts until the stretch spike is done.

## 8. What is on `main` at v1.0

The contract was written at Sprint 0 with the early story keys. The table maps it to what was delivered and to the
Jira keys now on the board.

| Contract operation | On `main` | Jira |
|---|---|---|
| `register`, `login`, role access | POST `/api/auth/register`, POST `/api/auth/login`, GET `/api/auth/me` | VHT-60, VHT-61, VHT-62 |
| `createOpportunity` | POST `/api/opportunities` | VHT-10 |
| `listOpportunities` | split in two: GET `/api/opportunities/mine` (NGO) and GET `/api/opportunities/open` (student, with places left and own status) | VHT-10, VHT-25 |
| `updateOpportunity` | not built | none |
| `applyToOpportunity` | POST `/api/opportunities/:opportunityId/applications` | VHT-25 |
| `listApplicants`, `decideApplication` | GET `/api/opportunities/:opportunityId/applications`, POST `/api/applications/:applicationId/decision` | VHT-27, VHT-28 |
| `listMyApplications` | GET `/api/me/applications` | VHT-29 |
| `listVolunteers`, `confirmHours` | GET `/api/opportunities/:opportunityId/volunteers`, POST `/api/applications/:applicationId/hours` | VHT-18 to VHT-22, VHT-24, VHT-26 |
| `getMyProfile`, `getMyHistory`, `lookupStudent` | GET `/api/me/profile`, GET `/api/me/history`, GET `/api/students/lookup` | VHT-7 |
| certificate | GET `/api/me/certificate`, POST `/api/me/certificates`, GET `/api/certificates/:code` | VHT-12, VHT-14, VHT-15 |
| leaderboard | GET `/api/leaderboards/faculty`, PUT `/api/me/leaderboard-opt-out` | VHT-43 to VHT-46 |
| `getFacultyRanking` | not built (decision 3: students within a faculty only) | none |
| reminders | GET `/api/me/reminders`, GET and PUT `/api/me/reminder-settings` | VHT-47, VHT-48 |

Decisions 4 and 5 were settled by adding `location`, `cancelledAt` and `universityId` (see `decisions.md`).
