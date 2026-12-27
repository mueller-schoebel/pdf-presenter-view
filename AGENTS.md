# AGENTS.md

Rules for AI agents and humans in this repository.

## The project

A small open-source VS Code extension that presents PDF slides. It is a showcase of how we build software: small, clear and honest. Prefer removing a feature over adding one that we cannot maintain.

## Principles

1. **Spec before code.** Every change starts from an issue with acceptance criteria.
2. **Acceptance criteria become tests.** Write the test first and watch it fail.
3. **A rule without a check is a wish.** What matters runs in `make ci`.
4. **Never weaken a check to turn a run green.** If a rule is wrong, change it in its own pull request and say why.
5. **Nothing disappears silently.** No swallowed errors. Reject invalid input with a clear message instead of guessing.
6. **Private by default.** Speaker notes never reach the audience view. No telemetry, no network access at runtime.
7. **No invented facts.** Claim only what you have tested. Say which platforms and versions are untested.
8. **Few dependencies, small files.** No runtime dependency without a reason. Keep files under 200 lines and delete unused code.
9. **Respect licenses.** Ship the notices of bundled code.
10. **Ask a human only for what only a human can do** (accounts, tokens, payments, tests on real screens).

## Working rules

- English everywhere in the repository (simple, short sentences). Translate a touched file completely.
- One branch per change, pull request into `main`, no direct pushes to `main`, no force pushes. Conventional Commits.
- `make ci` is the single gate, locally and in CI.
- No secrets in the repository or in logs.
- Before you say "done": run `make ci` and report the real result.

## Agent work

- One orchestrator reviews and merges. One implementer at a time, with a written brief.
- Issue first, on the board "PDF Presenter View: first release" (org mueller-schoebel).
- The board status follows the real state of the work.
- Merge only when all three CI jobs report success.
- Never open test windows on a developer's desktop.
