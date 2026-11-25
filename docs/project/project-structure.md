## Repository structure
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