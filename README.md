# Volunteer Hours Tracker

A web app where NGOs post volunteering opportunities, students apply, NGOs confirm
hours, and students get a trusted record of verified hours.

## Live app

- Deployed app: **https://volunteer-hours-tracker-production.up.railway.app**
- Health check: https://volunteer-hours-tracker-production.up.railway.app/api/health
- Jira board: https://volunterhourstrack.atlassian.net/jira/software/projects/VHT/summary

Demo accounts (password `volunteer2026` for all, created by `npm run db:seed`):

| Role         | Email                                                                                                        |
| ------------ | ------------------------------------------------------------------------------------------------------------ |
| Organisation | `ngo@demo.vht`, `foodbank@demo.vht`                                                                          |
| Student      | `sara@demo.vht` (Engineering), `omar@demo.vht`, `aya@demo.vht`, `karim@demo.vht` (Business), `nour@demo.vht` |
| Coordinator  | `coordinator@demo.vht`                                                                                       |

## Quick start

1. Install Node.js 22 LTS and Git
2. `git clone <repo-url> && cd volunteer-hours-tracker`
3. `cp .env.example .env`
4. `npm run setup` (install, generate the Prisma client, create the database)
5. `npm run db:seed` (optional demo data)
6. `npm run dev` → web app http://localhost:5173, API http://localhost:3000

## Test

- `npm test` unit and API tests
- `npm run test:coverage` the same with coverage; fails below 80% (report in `coverage/`)
- `npm run test:bdd` Gherkin scenarios
- `npm run test:all` everything CI runs

## Deploy

One Docker image runs everything: the API serves the built web app on the same port.

- Locally: `docker compose up --build`, then open http://localhost:3000
- Railway (live): New Project > Deploy from GitHub repo > this repository. Railway builds the `Dockerfile`.
  Variables: `JWT_SECRET` (random secret) and `SEED_DEMO=true`. Settings > Networking > Generate Domain.
  Every push to `main` deploys again. The SQLite file lives in the container, so each deploy starts from the demo data.
- Render also works: New > Blueprint > choose this repository (`render.yaml`). Render asks for card verification.
- Roll back: in Railway, open the service > Deployments > pick the last good deploy > Redeploy. Or `git revert` the
  bad commit on `main` and let it deploy.

## Release

`v1.0` is an annotated tag on `main`: `git tag -a v1.0 -m "Volunteer Hours Tracker v1.0" && git push origin v1.0`.

## Docs

- `docs/project/vision.md` product vision
- `docs/project/working-agreement.md` API contract and how we change it
- `docs/project/definition-of-done.md`
- `docs/project/decisions.md`
- `docs/project/feedback.md` user feedback
- `docs/project/retro-sprint-4.md` Sprint 4 retrospective
- `docs/ai-log.md` where we used AI and how we checked it

## Team

| Name                  | Student ID | Role      | GitHub                                                   |
| --------------------- | ---------- | --------- | -------------------------------------------------------- |
| Mohamed Zaghloul      | 192300513  | Developer | [@mo-zaghloul](https://github.com/mo-zaghloul)           |
| Mohamed Hossam        | 192300320  | Developer | [@Mohamed1782](https://github.com/Mohamed1782)           |
| Aser Ahmed Sayed      | 192300397  | Developer | [@AserAhmed-sup](https://github.com/AserAhmed-sup)       |
| Omar Sayed            | 192300382  | Developer | [@omarsayedkamal](https://github.com/omarsayedkamal)     |
| Youssef Mohamed Ahmed | 192300329  | Developer | [@YoussefMokhtar16](https://github.com/YoussefMokhtar16) |

## Test data

All data is fictional. No real student records, payments, or phone numbers.
