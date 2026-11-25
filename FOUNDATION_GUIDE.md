# Volunteer Hours Tracker: Repo Foundation Guide

**Team Group 2 · SET 312 Agile Software Engineering**
Read this fully before touching the repo. It explains *what* goes in the repo, *why*, and *how we work in it*.

---

## 0. How to use this guide

| Who | What you do |
|---|---|
| **Foundation owner** (one person, the strongest in TypeScript) | Follow sections 3 to 8 in one sitting (about 1–2 hours) and push the scaffold |
| **Everyone else** (while the scaffold is built) | Create your Jira access, read sections 9 to 11, and draft stories |
| **Everyone** (after the scaffold is pushed) | Clone, run `npm run setup`, run `npm run test:all`, and only then start your stories |

> **Rule:** nobody starts coding features until the scaffold is merged, `npm run test:all` passes on at least two different laptops, and `main` is protected.

---

## 1. Stack decisions

| Layer | Choice | Why |
|---|---|---|
| Language | **TypeScript everywhere** | One language, shared types between front and back |
| Backend | **Node 22 LTS + Express** | Familiar, minimal, easy to test |
| Validation | **Zod** | Validates request bodies, with types inferred for free |
| Database | **SQLite via Prisma (pinned to v6)** | Zero setup on a clean machine. Prisma 7 changed its configuration, so we pin v6 to match this guide |
| Auth | **JWT + bcryptjs** | `bcryptjs` is pure JS, so there are no native build problems on Windows |
| Frontend | **React + Vite + React Router** | Fast dev server, thin UI (forms and tables) |
| Unit tests (TDD) | **Vitest** | Fast, TypeScript-native |
| API tests | **Supertest** | Calls Express without opening a port |
| BDD | **Cucumber.js** (Gherkin) | Official Gherkin runner for JS/TS |
| Lint / format | **ESLint (typescript-eslint) + Prettier** | One style, enforced by CI |
| CI | **GitHub Actions** | Required in Sprint 1 |
| Delivery (Sprint 2) | **Docker Compose** | Required for CD, added later |

**Heads-up:** this is already many tools for a 4-week project. Do not add more (no Redux, no UI framework, no extra libraries) without a note in `docs/project/decisions.md`.

---

## 2. Repository structure

This matches the structure required by the course brief.

```
volunteer-hours-tracker/
├── README.md                      # how to install, run, test
├── package.json                   # root: workspaces + scripts
├── package-lock.json              # COMMIT this
├── .nvmrc                         # Node version (22)
├── .gitignore
├── .gitattributes                 # line endings (Windows vs Mac)
├── .editorconfig
├── .env.example                   # copy to .env (never commit .env)
├── tsconfig.base.json
├── tsconfig.json                  # typechecks tests/ and features/
├── eslint.config.js
├── .prettierrc.json
├── .prettierignore
├── vitest.config.ts
├── cucumber.mjs
├── CODEOWNERS                     # in .github/ (see section 9)
├── .github/
│   ├── workflows/ci.yml           # CI pipeline (required)
│   ├── pull_request_template.md
│   └── CODEOWNERS
├── src/
│   ├── shared/                    # types and constants used by BOTH sides
│   │   ├── package.json
│   │   ├── index.ts
│   │   └── roles.ts
│   ├── backend/
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   ├── app.ts                 # builds the Express app (testable)
│   │   ├── server.ts              # starts listening
│   │   ├── routes/                # thin HTTP layer
│   │   ├── services/              # business logic (the key rule lives here)
│   │   ├── repositories/          # database access only
│   │   ├── middleware/
│   │   └── prisma/schema.prisma
│   └── frontend/
│       ├── package.json
│       ├── tsconfig.json
│       ├── vite.config.ts
│       ├── index.html
│       └── src/                   # pages/, components/, api/
├── tests/                         # unit + API tests (TDD)
│   ├── api/
│   └── unit/
├── features/                      # Gherkin .feature files + step definitions
│   ├── *.feature
│   └── steps/
└── docs/project/
    ├── vision.md
    ├── definition-of-done.md
    ├── working-agreement.md
    ├── decisions.md
    ├── sprint-N-review.md         # one per Sprint
    ├── retro-N.md                 # one per Sprint
    └── feedback.md                # Sprint 3
```

### Layering rule (this is what keeps us from stepping on each other)

```
HTTP request → routes/ → services/ → repositories/ → database
                  ↑          ↑
            thin, no logic   ALL business rules, unit-tested
```

- **No business logic in `routes/`.** The rule "only confirmed hours count, max 8 hours per day per student" lives in `services/` so it can be tested with no database and no HTTP.
- **Name files by feature, not by person.** For example `routes/opportunities.ts`, `services/opportunityService.ts`, `repositories/opportunityRepository.ts`. Each member's slice then lives in different files, which means far fewer merge conflicts.
- **Time-based logic gets an injected clock** (a function `now: () => Date`), so tests can fake time.

---

## 3. Prerequisites (every member)

- **Node.js 22 LTS** (check with `node -v`). Use nvm or nvm-windows if you need to switch.
- **Git** and a GitHub account.
- **VS Code** (recommended) with the ESLint and Prettier extensions.
- Windows users: use **Git Bash or WSL**, and do not use `cmd.exe` for the commands in this guide.

---

## 4. Foundation owner: create the scaffold

> The commands below were written to be correct, but versions move. The first thing to do after the scaffold is run `npm run test:all` on a clean clone. Fix anything that breaks before announcing it to the team.

### 4.1 Create the repo and root files

Create an empty GitHub repo (add the **instructor and TA as collaborators** now). Then:

```bash
git clone <repo-url> volunteer-hours-tracker
cd volunteer-hours-tracker
echo "22" > .nvmrc
mkdir -p src/shared src/backend/{routes,services,repositories,middleware,prisma} src/frontend \
         tests/api tests/unit features/steps docs/project .github/workflows
```

Root `package.json`:

```json
{
  "name": "volunteer-hours-tracker",
  "private": true,
  "type": "module",
  "workspaces": ["src/shared", "src/backend", "src/frontend"],
  "scripts": {
    "setup": "npm install && npm run db:generate && npm run db:push",
    "dev": "concurrently -n api,web -c blue,green \"npm run dev -w @vht/backend\" \"npm run dev -w @vht/frontend\"",
    "build": "npm run build --workspaces --if-present",
    "lint": "eslint .",
    "format": "prettier --write .",
    "format:check": "prettier --check .",
    "typecheck": "tsc -p tsconfig.json && npm run typecheck --workspaces --if-present",
    "test": "vitest run",
    "test:watch": "vitest",
    "test:bdd": "cross-env NODE_OPTIONS=--import=tsx cucumber-js",
    "test:all": "npm run lint && npm run format:check && npm run typecheck && npm test && npm run test:bdd",
    "db:generate": "prisma generate --schema src/backend/prisma/schema.prisma",
    "db:push": "prisma db push --schema src/backend/prisma/schema.prisma"
  }
}
```

### 4.2 Install root dev tools

```bash
npm install -D typescript tsx vitest supertest @types/supertest @types/node \
  eslint @eslint/js typescript-eslint eslint-config-prettier prettier \
  @cucumber/cucumber concurrently cross-env prisma@6
```

### 4.3 Shared package (types used by front and back)

`src/shared/package.json`:

```json
{
  "name": "@vht/shared",
  "private": true,
  "type": "module",
  "main": "./index.ts",
  "types": "./index.ts"
}
```

`src/shared/roles.ts`:

```ts
export const ROLES = ['STUDENT', 'NGO', 'COORDINATOR'] as const;
export type Role = (typeof ROLES)[number];

export const MAX_HOURS_PER_DAY = 8;
```

`src/shared/index.ts`:

```ts
export * from './roles';
```

### 4.4 Config files

`tsconfig.base.json`:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "noEmit": true,
    "resolveJsonModule": true,
    "forceConsistentCasingInFileNames": true
  }
}
```

Root `tsconfig.json` (typechecks tests and features):

```json
{
  "extends": "./tsconfig.base.json",
  "compilerOptions": { "types": ["node"] },
  "include": ["tests", "features", "vitest.config.ts"]
}
```

`eslint.config.js`:

```js
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import prettier from 'eslint-config-prettier';

export default tseslint.config(
  { ignores: ['**/dist/**', '**/node_modules/**', 'reports/**', 'coverage/**'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  prettier,
  {
    languageOptions: {
      parserOptions: { tsconfigRootDir: import.meta.dirname },
    },
  },
);
```

`.prettierrc.json`:

```json
{ "singleQuote": true, "trailingComma": "all", "printWidth": 100 }
```

`.prettierignore`:

```
node_modules
dist
reports
coverage
package-lock.json
src/backend/prisma/*.db
```

`vitest.config.ts`:

```ts
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
  },
});
```

`cucumber.mjs`:

```js
export default {
  paths: ['features/**/*.feature'],
  import: ['features/steps/**/*.ts'],
  format: ['progress-bar', 'html:reports/cucumber.html'],
};
```

`.gitignore`:

```
node_modules/
dist/
coverage/
reports/
.env
*.db
*.db-journal
.DS_Store
```

`.gitattributes` (prevents Windows/Mac line-ending fights):

```
* text=auto eol=lf
```

`.editorconfig`:

```
root = true
[*]
indent_style = space
indent_size = 2
end_of_line = lf
insert_final_newline = true
```

`.env.example`:

```
DATABASE_URL="file:./dev.db"
JWT_SECRET="change-me-in-your-local-env"
PORT=3000
```

> Everyone copies it: `cp .env.example .env`. **Never commit `.env`.** Test data only: no real names, emails, or phone numbers.

### 4.5 Backend

```bash
npm install -w @vht/backend express cors zod jsonwebtoken bcryptjs @prisma/client@6
npm install -D -w @vht/backend @types/express @types/cors @types/jsonwebtoken
```

`src/backend/package.json` (merge these fields in after the install):

```json
{
  "name": "@vht/backend",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "tsx watch server.ts",
    "start": "tsx server.ts",
    "typecheck": "tsc --noEmit"
  }
}
```

`src/backend/tsconfig.json`:

```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": { "types": ["node"] },
  "include": ["."],
  "exclude": ["node_modules", "dist"]
}
```

`src/backend/routes/health.ts`:

```ts
import { Router } from 'express';

export const healthRouter = Router();

healthRouter.get('/', (_req, res) => {
  res.json({ status: 'ok' });
});
```

`src/backend/app.ts`:

```ts
import express from 'express';
import cors from 'cors';
import { healthRouter } from './routes/health';

export function createApp() {
  const app = express();
  app.use(cors());
  app.use(express.json());
  app.use('/api/health', healthRouter);
  return app;
}
```

`src/backend/server.ts`:

```ts
import { createApp } from './app';

const port = Number(process.env.PORT ?? 3000);
createApp().listen(port, () => {
  console.log(`API listening on http://localhost:${port}`);
});
```

`src/backend/prisma/schema.prisma` (a *starting point*, which will evolve through PRs):

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "sqlite"
  url      = env("DATABASE_URL")
}

model User {
  id           Int           @id @default(autoincrement())
  email        String        @unique
  passwordHash String
  name         String
  role         String        // STUDENT | NGO | COORDINATOR (validated with Zod)
  opportunities Opportunity[]
  applications Application[]
}

model Opportunity {
  id          Int           @id @default(autoincrement())
  ngoId       Int
  ngo         User          @relation(fields: [ngoId], references: [id])
  title       String
  description String
  date        DateTime
  places      Int
  applications Application[]
}

model Application {
  id            Int          @id @default(autoincrement())
  studentId     Int
  student       User         @relation(fields: [studentId], references: [id])
  opportunityId Int
  opportunity   Opportunity  @relation(fields: [opportunityId], references: [id])
  status        String       @default("APPLIED") // APPLIED | ACCEPTED | REJECTED
  hours         HoursRecord[]
  @@unique([studentId, opportunityId])
}

model HoursRecord {
  id            Int          @id @default(autoincrement())
  applicationId Int
  application   Application  @relation(fields: [applicationId], references: [id])
  date          DateTime
  hours         Float
  confirmedAt   DateTime?    // null = pending, set = confirmed by the NGO
}
```

> **Schema rule:** `schema.prisma` is a conflict hot spot. Any change goes in its **own small PR**, announced in the group chat before it is merged. Until Sprint 2 we use `db:push` (no migration files).

### 4.6 Frontend

```bash
npm create vite@latest src/frontend -- --template react-ts
```

Then align it with the workspace:

- In `src/frontend/package.json` set `"name": "@vht/frontend"` and make sure the `scripts` include `"dev": "vite"`, `"build": "vite build"` and `"typecheck": "tsc -b"`. (Use `tsc -b`, not `tsc --noEmit`: the template's `tsconfig.json` only holds project references, so `--noEmit` would check nothing.)
- **Delete `src/frontend/eslint.config.js`** (the template creates its own). We use **one** ESLint config at the repo root. Two configs make ESLint unable to decide which folder is the TypeScript root, which causes the `No tsconfigRootDir was set` parsing error.
- Delete the demo content (`App.css`, the logo assets, and the counter in `App.tsx`).
- Make the app call the API through a proxy. In `src/frontend/vite.config.ts`:

```ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: { proxy: { '/api': 'http://localhost:3000' } },
});
```

Minimal proof that front and back are connected, in `src/frontend/src/App.tsx`:

```tsx
import { useEffect, useState } from 'react';

export default function App() {
  const [status, setStatus] = useState('loading...');
  useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json())
      .then((d) => setStatus(d.status))
      .catch(() => setStatus('API unreachable'));
  }, []);
  return <h1>Volunteer Hours Tracker: API status: {status}</h1>;
}
```

### 4.7 Prove the test pipeline works (one test of each kind)

`tests/api/health.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/backend/app';

describe('GET /api/health', () => {
  it('returns status ok', async () => {
    const res = await request(createApp()).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });
});
```

`features/health.feature`:

```gherkin
Feature: API health check
  As a developer
  I want to know the API is up
  So that I can trust the environment

  Scenario: Health endpoint reports ok
    Given the API is running
    When I request the health endpoint
    Then the status is "ok"
```

`features/steps/health.steps.ts`:

```ts
import { Given, When, Then } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from '../../src/backend/app';

let body: { status?: string } = {};

Given('the API is running', function () {
  // createApp() builds the app in memory; nothing to start
});

When('I request the health endpoint', async function () {
  const res = await request(createApp()).get('/api/health');
  body = res.body;
});

Then('the status is {string}', function (expected: string) {
  assert.equal(body.status, expected);
});
```

### 4.8 CI pipeline

`.github/workflows/ci.yml`:

```yaml
name: CI

on:
  pull_request:
  push:
    branches: [main]

jobs:
  verify:
    runs-on: ubuntu-latest
    env:
      DATABASE_URL: "file:./ci.db"
      JWT_SECRET: "ci-secret"
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version-file: .nvmrc
          cache: npm
      - run: npm ci
      - run: npm run db:generate
      - run: npm run lint
      - run: npm run format:check
      - run: npm run typecheck
      - run: npm test
      - run: npm run test:bdd
```

> The pipeline runs the same checks as `npm run test:all`. **If it passes on your laptop, it passes in CI.**

### 4.9 First commit, then protect `main`

```bash
cp .env.example .env
npm run setup
npm run format        # fix formatting once
npm run test:all      # must be green
git add .
git commit -m "chore: project scaffold (TypeScript monorepo, CI, test pipeline)"
git push origin main
```

This is the **only** commit that goes straight to `main`. Right after it, turn on protection (section 9.4).

---

## 5. Working rules in the repo

### 5.1 Branching

- `main` is always green and demo-able. **Nobody pushes to it directly.**
- One branch per Jira ticket, named: `feature/VHT-12-post-opportunity` (or `fix/VHT-30-...`, `chore/VHT-3-...`).
- Branches live **at most 2 to 3 days**. Long-lived branches are where conflicts come from.
- Sync daily:

```bash
git checkout main && git pull
git checkout feature/VHT-12-post-opportunity
git rebase main        # or: git merge main
```

### 5.2 Commits

- Small and frequent, with the Jira key: `VHT-12: add opportunity model and repository`.
- Commit history is graded evidence. **No "upload everything" commits.**
- Everyone commits under their **own GitHub account**. Never share an account.

### 5.3 Pull requests

- Title starts with the Jira key: `VHT-12: NGO posts an opportunity`.
- **Keep PRs under about 300 changed lines.** If it is bigger, split the story.
- **At least 1 approval from a teammate.** The reviewer actually reads and runs the code.
- **Review within 24 hours.** Don't let PRs sit.
- CI must be green before merging.
- Merge with **Squash and merge** so `main` history stays readable, then delete the branch.

`.github/pull_request_template.md`:

```markdown
## What does this PR do?
<!-- Link the Jira ticket: VHT-XX -->

## How to test
<!-- Steps or commands for the reviewer -->

## Checklist
- [ ] Tests written first / alongside (TDD) and passing
- [ ] `npm run test:all` passes locally
- [ ] Gherkin scenario added/updated (if the story changes behaviour)
- [ ] No secrets, no real personal data
- [ ] Docs/README updated if setup changed
```

### 5.4 Conflict hot spots (announce before you touch)

- `src/backend/prisma/schema.prisma`
- `src/backend/app.ts` (router registration: one line per feature, so add yours in your own PR)
- `src/shared/*`
- `package.json` / `package-lock.json` (adding dependencies: tell the group first)
- `.github/workflows/ci.yml` (CI owner only)

If you add a dependency: install it **in the right workspace** (`npm install -w @vht/backend <pkg>`), commit the updated `package-lock.json`, and mention it in the PR.

---

## 6. Everyday commands

| Command | What it does |
|---|---|
| `npm run setup` | First-time install, generate Prisma client, create the DB |
| `npm run dev` | Starts API (port 3000) and frontend (port 5173) |
| `npm test` | Unit and API tests (Vitest) |
| `npm run test:watch` | Re-runs tests on save (great for TDD) |
| `npm run test:bdd` | Gherkin scenarios (Cucumber) |
| `npm run lint` / `npm run format` | Check / fix code style |
| `npm run test:all` | **Everything CI runs. Run this before every PR.** |

### TDD in practice (Red → Green → Refactor)

1. Write a failing test in `tests/unit/...` (**red**).
2. Write the least code that makes it pass (**green**).
3. Clean up while the tests stay green (**refactor**).

Example shape for the key rule, with an injected clock/repository:

```ts
// tests/unit/hoursService.test.ts  (shape only, the owner writes the real tests)
it('rejects confirming more than 8 hours for one student on one day', async () => {
  // Given a student already has 6 confirmed hours on 2026-12-01
  // When the NGO confirms 3 more hours that day
  // Then it is rejected with a "daily limit" error
});
```

---

## 7. `docs/project/` (graded evidence, so create these early)

| File | When | Contents |
|---|---|---|
| `vision.md` | Sprint 0 | One paragraph: for whom, what problem, what outcome |
| `definition-of-done.md` | Sprint 0 | Team checklist (draft below) |
| `working-agreement.md` | Sprint 0 | How we communicate, review SLA, what to do when blocked |
| `decisions.md` | Ongoing | Dated one-liners: *"2026-11-19: chose Express + Prisma because…"* |
| `sprint-N-review.md` | End of each Sprint | Sprint goal, stories accepted/rejected by PO, demo notes |
| `retro-N.md` | End of each Sprint | Start / Stop / Continue + **one** action item for next Sprint |
| `feedback.md` | Sprint 3 | Real-user sessions and resulting backlog changes |

**Draft Definition of Done** (edit it as a team):

```markdown
A story is Done when:
- [ ] Acceptance criteria are met and the PO has accepted it in the Sprint Review
- [ ] Unit tests cover the logic (written test-first where possible)
- [ ] Gherkin scenario exists for any story that changes a business rule
- [ ] PR reviewed and approved by at least one other member
- [ ] CI is green on main after merge
- [ ] Lint and format checks pass
- [ ] No secrets or real personal data in the repo
- [ ] README/docs updated if setup or usage changed
- [ ] It runs from the README on a clean machine
```

---

## 8. README.md template

```markdown
# Volunteer Hours Tracker

A web app where NGOs post volunteering opportunities, students apply, NGOs confirm
hours, and students get a trusted record of verified hours.

## Quick start
1. Install Node.js 22 LTS and Git
2. `git clone <repo-url> && cd volunteer-hours-tracker`
3. `cp .env.example .env`
4. `npm run setup`
5. `npm run dev` → frontend http://localhost:5173, API http://localhost:3000

## Test
- `npm test`        unit/API tests
- `npm run test:bdd` Gherkin scenarios
- `npm run test:all` everything CI runs

## Project structure
See docs/project/ and FOUNDATION_GUIDE.md.

## Team
(names, roles, GitHub usernames)

## Test data
All data is fictional. No real student records, payments, or phone numbers.
```

---

## 9. GitHub settings (foundation owner)

### 9.1 Collaborators
Settings → Collaborators → add all 5 members, the **instructor, and the TA**.


### 9.3 Labels (optional)
`backend`, `frontend`, `bug`, `chore`, `docs`

### 9.4 Branch protection for `main`
Settings → Branches → add a rule (or a Ruleset) for `main`:

- Require a pull request before merging, with **1 approval**
- Require status checks to pass, selecting **verify** (the CI job)
- Require branches to be up to date before merging
- Block force pushes and deletions

> **Note:** on GitHub Free, protection rules on a **private** repo may not be enforced. Either make the repo public (test data only, so it's safe), or use GitHub Education / the Student Developer Pack. If it can't be enforced, follow the rules by agreement and let the Scrum Master watch for violations.

---

## 10. Jira ↔ GitHub

- Jira project key: **VHT** (Scrum template). Add the instructor and TA.
- Install **GitHub for Jira** (Jira Apps) and connect the repo. Branch names and PR titles that contain `VHT-12` link automatically.
- Board columns: **To Do → In Progress → In Review → Done**.
- WIP limits: In Progress at most 5, In Review at most 3.
- Epics: Auth, Opportunities, Applications, Hours, Profile, DevOps.
- Every story has: user-story sentence, acceptance criteria (Given/When/Then), story points.

---

## 11. Foundation checklist (copy into Jira as a Task)

- [ ] Repo created, instructor and TA added
- [ ] Scaffold pushed (section 4)
- [ ] `npm run test:all` green on 2 different laptops from a **fresh clone**
- [ ] CI green on `main`
- [ ] Branch protection on (or the manual-agreement fallback written in working-agreement.md)
- [ ] CODEOWNERS and PR template committed
- [ ] `.env.example` committed, `.env` ignored
- [ ] Jira project + GitHub link working (a test PR shows the Jira key)
- [ ] `docs/project/` files created with at least vision and definition of done
- [ ] README quick start verified by someone who did not write it

---

## 12. Common problems

| Symptom | Likely fix |
|---|---|
| `prisma generate` fails or `@prisma/client` not found | Run `npm run db:generate`, then restart your editor's TS server |
| Everyone's files show as fully changed | Line endings: make sure `.gitattributes` is committed, then `git add --renormalize .` |
| "It works on my machine" | Run from a fresh clone, and check the Node version against `.nvmrc` |
| Merge conflict in `package-lock.json` | Accept `main`'s version, then run `npm install` again and commit |
| CI fails on formatting | Run `npm run format` and commit |
| Port 3000/5173 already in use | Close the old process or change `PORT` in `.env` |
| Cucumber can't load `.ts` steps | Check you ran `test:bdd` via the npm script (it sets `NODE_OPTIONS=--import=tsx`) |
| `Parsing error: No tsconfigRootDir was set, and multiple candidate TSConfigRootDirs...` | Delete `src/frontend/eslint.config.js` (Vite template leftover) and make sure the root `eslint.config.js` has `tsconfigRootDir: import.meta.dirname` (section 4.4) |

---

*Keep this file in the repo root. If we change a decision, update it in the same PR and add a line to `docs/project/decisions.md`.*