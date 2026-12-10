# AI log

Where we used AI tools, what for, and how we checked what they produced. Each member adds their own rows.
An AI suggestion is only kept when its tests pass in CI and a teammate reviewed the pull request.

| Date | Member | Tool | What it was used for | How we checked it |
|---|---|---|---|---|
| 2026-12-02 | Mohamed Hossam | Claude | Writing the INVEST user stories and Given / When / Then criteria for the stretch features from the requirements | Read every criterion against the requirements; removed or parked what was not testable (email reminder) |
| 2026-12-06 | Mohamed Hossam | Claude | Code for the stretch features: certificate (VHT-12, VHT-14, VHT-15), leaderboard (VHT-43 to VHT-46), reminders (VHT-47, VHT-48) and the additive schema change (VHT-9) | Tests written first for every rule (ties share a rank, reminder window, only confirmed hours count); `npm run test:all` locally and green CI on every PR; schema checked to be additive only |
| 2026-12-08 | Mohamed Hossam | Claude | Web pages for the merged features (VHT-51) and their design | Unit tests for the page logic; ran the app with `npm run dev` and tried each role; checked every page in the browser |
| 2026-12-08 | Mohamed Hossam | Claude | Tidying the Jira board: sprint dates and goals, story statuses matched to merged pull requests | Compared every status with the commit history on `main` before changing it |
| 2026-12-10 | Mohamed Hossam | Claude | Student opportunity list, Docker and Render deployment, demo seed data, coverage in CI | New API tests and Gherkin scenarios; coverage measured at 88%; built web app served by the API and checked locally; Docker build and the public URL checked by the team after deploying |
|  | Mohamed Zaghloul |  |  |  |
|  | Omar Sayed |  |  |  |
|  | Aser Ahmed |  |  |  |
|  | Youssef Mokhtar |  |  |  |

## What we learned

- AI output is a draft. The tests and the review decide, not the tool.
- Every member must be able to explain the code in their own pull requests, whoever typed it first.
