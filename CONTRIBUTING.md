# Contributing

Thank you for helping. The rules of the project are in [AGENTS.md](AGENTS.md). They apply to people and to AI agents, except the section for maintainers.

## Requirements

- Node.js 22.13 or later, `make` and `git`
- On Linux, `xvfb` for the end-to-end run

## Setup

Run `make setup` once. Then `make ci` is the single check, on your computer and in CI. See "Development" in the [README](README.md).

## Workflow

1. Open an issue with acceptance criteria before you write code.
2. Make one branch for the change. Write the test first and watch it fail.
3. Run `make ci`.
4. Open a pull request into `main`. Use [Conventional Commits](https://www.conventionalcommits.org/).

The project board is for maintainers. You do not need it.

## Out of scope

Editing slides, rendering Markdown, `.pptx`, animations, video, true full screen, paid features and telemetry. New runtime dependencies need a strong reason.

## Bug report

Give the versions of the extension, VS Code and your system, whether the folder is local or remote, the steps, what you expected and what happened. Attach a small example PDF if you can. Do not attach confidential slides or notes.

## Security

Do not report security problems in public. See [SECURITY.md](SECURITY.md).
