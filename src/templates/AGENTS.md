<!-- foifi:start — Managed by foifi. /5:reconfigure rewrites everything up to foifi:end. Everything outside this block belongs to the repository and ranks above it: it is part of the repository's own standards. -->

# Workflow Rules (foifi)

## Build & Run Commands

{BUILD_RUN_COMMANDS}

## Commit Messages

{COMMIT_MESSAGE_RULE}

## Standards

Code here follows these standards, in this order. A higher one wins over a lower one.

1. **This repository's own standards.** They are everything in `AGENTS.md` and `CLAUDE.md` outside this block, plus these files:

{REPO_STANDARDS_LINKS}

2. **The developer's user-level rules.** They are `~/.claude/CLAUDE.md` and the files in `~/.claude/rules/` (Codex: `~/.codex/AGENTS.md`). A missing file is fine.
3. **The style skills.** They fill the gaps the first two leave: `fowler-code-smells`, `cognitive-load`, `documentation-style`, and `baseline-conventions`.
4. **The workflow rules below.** If a repository standard asks for more, such as a changelog entry or a test, do what it asks.

Run the `review-style` skill to check a change against all of them.

## Planning

Plan non-trivial changes with `/5:plan` (Codex: `$5-plan`). On Claude Code, native plan mode works too. Add a diagram when a flow, state machine, or component relationships explain the change better than text. Plan what the repository standards require, such as tests or a changelog entry.

When the request names a ticket, fetch it (Jira MCP or `gh issue view`) and confirm its content with the user before planning.

After the user approves a plan, run `/5:implement {plan-path}` (Codex: `$5-implement {plan-path}`). That command runs the checks, the review, and the commit. Implementing the plan by hand skips them.

## Simplicity First

Pick the simplest solution that works. Go down this list and stop at the first step that solves the problem:

1. Skip it if the requirement is speculative.
2. Reuse what already exists in this codebase. Search before you write.
3. Use the language, the standard library, or a native framework feature.
4. Use a dependency that is already installed.
5. Write the minimum implementation. Prefer a single clear expression to a new abstraction.

Read the code you touch before you choose a step. Simplicity shortens the solution, not the reading. Security, data integrity, correctness, and accessibility are not traded for brevity.

- Build what was asked and no more. Extra features, flexibility, and abstractions for single-use code add reading cost.
- Skip error handling for scenarios that cannot happen.
- Fix a bug at its root cause. When you change shared code, check its callers and fix the shared path once.
- For a large or ambiguous request, build the smallest version and ask about the rest.
- At the end, name what you left out in one line each (`skipped: X, add when Y`).

## Testing

- Add unit tests for business logic where they give real value. Trivial code does not need them.
- Cover new features with e2e or integration tests where practical.
- Add a regression test for a bug fix where practical.

## Surgical Changes

Every changed line should trace back to the request. This keeps the diff easy to review.

- Leave adjacent code, comments, and formatting alone. Match the existing style.
- Mention unrelated dead code instead of deleting it.
- Remove imports, variables, functions, and files that your own change made unused.

A new dependency is a long-term cost for the project. So add one only when the user asked for it. Otherwise use existing code, the standard library or an installed dependency. Name every dependency you add in your reply. On Claude Code, the `dependency-guard` hook also asks about new ones.

Before you report a task as done, look at your diff (`git status --short` and `git diff --stat`). Revert what does not trace to the request. For a deeper pass, run `/5:lean-check` (Codex: `$5-lean-check`).

## Goal-Driven Execution

Define success criteria and loop until they are verified. Strong criteria let you work on your own. Weak ones ("make it work") need constant clarification.

- "Add validation" -> write tests for invalid inputs, then make them pass.
- "Fix the bug" -> write a test that reproduces it, then make it pass.
- "Refactor X" -> make sure tests pass before and after.

For multi-step tasks, state a short plan with a check per step.

## Project Documentation

{PROJECT_DOCUMENTATION_LINKS}

<!-- foifi:end -->
