# AGENTS.md

Rules for AI agents and humans in this repository.

## The project

A small open-source VS Code extension that presents PDF slides. It is a showcase of how we build software: small, clear and honest. Prefer removing a feature over adding one that we cannot maintain.

## Principles

1. **Spec before code.** Every change starts from an issue with acceptance criteria. No check.
2. **Acceptance criteria become tests.** Write the test first and watch it fail. No check.
3. **A rule without a check is a wish.** What matters runs in `make ci`. Check: `test/ci.test.js` proves that CI runs `make ci` with the end-to-end run.
4. **Never weaken a check to turn a run green.** If a rule is wrong, change it in its own pull request and say why. No check.
5. **Nothing disappears silently.** No swallowed errors. Reject invalid input with a clear message instead of guessing. Check: in part, `test/notes.test.js`, `test/failed.test.js` and `test/render-error.test.js`.
6. **Private by default.** Speaker notes never reach the audience view. No telemetry, no network access at runtime. Check: `test/rules.test.js` (no network API in `extension.js` and `lib/`) and `e2e/scenarios/notes.js` (notes). The views rely on their content security policy.
7. **No invented facts.** Claim only what you have tested. Say which platforms and versions are untested. No check.
8. **Few dependencies, small files.** No runtime dependency without a reason. Keep files under 200 lines and delete unused code. Check: `test/rules.test.js` (200 lines) and `test/ci.test.js` (no runtime dependency). Unused code has no check.
9. **Respect licenses.** Ship the notices of bundled code. Check: `test/vsix.test.js`.
10. **Ask a human only for what only a human can do** (accounts, tokens, payments, tests on real screens). No check.

## Working rules

- English everywhere in the repository (simple, short sentences). Translate a touched file completely. Check: `test/english.test.js` finds umlauts and common German words in tracked files.
- One branch per change, pull request into `main`, no direct pushes to `main`, no force pushes. Conventional Commits. Check: a GitHub ruleset (not in `make ci`) asks for a pull request and green CI and forbids force pushes to `main`. Branch names and commit messages have no check.
- `make ci` is the single gate, locally and in CI. Check: `test/ci.test.js`.
- No secrets in the repository or in logs. Check: in part, GitHub secret scanning with push protection for token formats it knows (a repository setting, not in `make ci`).
- Before you say "done": run `make ci` and report the real result. No check.

## Agent work (maintainers)

The rules in this section are for maintainers and their agents. Contributors can skip them. All other rules apply to everyone.

- One orchestrator reviews and merges. One implementer at a time, with a written brief. No check.
- Issue first, on the board "PDF Presenter View: first release" (org mueller-schoebel). No check.
- The board status follows the real state of the work. No check.
- Merge only when all three CI jobs report success. Check: the same GitHub ruleset requires them.
- Never open test windows on a developer's desktop. Check: `test/display.test.js`.
