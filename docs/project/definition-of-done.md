# Definition of Done

A story is Done when:

- [ ] Its acceptance criteria (Given / When / Then) are met and the PO accepted it in the Sprint Review
- [ ] Unit or API tests cover its logic, written first or alongside the code
- [ ] A Gherkin scenario exists for every story that changes a business rule
- [ ] The pull request title starts with the Jira key and at least one other member reviewed and approved it
- [ ] CI is green: lint, format, typecheck, tests with coverage 80% or more, Gherkin scenarios
- [ ] No secrets or real personal data are in the repository
- [ ] The README or docs are updated when setup, usage or a decision changed
- [ ] It works in the deployed app, not only on a laptop
- [ ] The Jira story is moved to Done and links to its pull request
