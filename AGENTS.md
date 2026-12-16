# Repository Guide

This repository publishes the `foifi` npm package for Claude Code and Codex.

## Development

```bash
npm test
bash test/verify-install-js.sh
bash test/test-check-updates-hook.sh
bash test/test-dependency-guard.sh
bash test/test-update-system.sh
```

Do not manually bump `package.json` version for workflow refactors unless the release process explicitly asks for it.

## Layout

```text
bin/
  install.js          installer, updater, Codex conversion, upgrade migrations
  sync-agents.cjs     Claude/Codex user-content sync
src/
  commands/5/         workflow commands (both runtimes)
  hooks/              Claude Code hooks (statusline, check-updates, check-reconfig, dependency-guard)
  skills/             setup generators and review styles (review-style + one skill per style)
  templates/workflow/ workflow artifact templates
test/                 shell verification scripts
```

## Runtime Parity

Every feature must work for both Claude Code and Codex. The two runtimes share `.5/` state but have separate install targets (`.claude/` vs `.codex/`).

| Concern | Claude Code | Codex |
|---|---|---|
| Commands | `/5:*` slash commands | `$5-*` skills (auto-converted by installer) |
| Planning engine | `/5:plan` from `src/commands/5/plan.md`. Native plan mode stays available, shaped by the "Planning" section of the generated `AGENTS.md` block. `/5:configure` sets `plansDirectory` so its plan file lands in `.5/planning/` too | `$5-plan`, converted from the same `plan.md`. `AskUserQuestion` maps to asking in conversation, one question per message |
| Implement flow | The prose flow in `implement.md`. The session builds the plan itself and may start subagents for clearly independent parts | The same prose flow, converted to a `$5-implement` skill |
| Review + fix after implement | `/5:review bugs` → `/5:address-review-findings` → build and test green → `/5:review standards` → `/5:address-review-findings`, chained by `implement.md`. After the background `code-review`, `/5:review` resumes from `.review-handoff.json` and returns to `/5:implement` | The same chain with `$5-review` and `$5-address-review-findings`. The prose review fallback has no background run |
| Review engine | Built-in `code-review` skill via the `Skill` tool when available, else the prose fallback in `review.md`; plus `security-review` for security-sensitive diffs and `review-style` | prose fallback only (no `Skill` tool); `review-style` by reading its SKILL.md |
| Standards review | `Skill(review-style)` in `/5:review`, which `/5:implement` runs once the run is green. It reads repository standards and user-level rules (`~/.claude/CLAUDE.md`, `~/.claude/rules/`, Codex `~/.codex/AGENTS.md`). `convertClaudeToCodexMarkdown` leaves `~/` home paths unchanged | `Skill(skill="review-style")` row in the "Tool Mapping" of `getCodexSkillAdapterHeader()` |
| Model mapping (haiku/sonnet/opus) | real model names inline | the "Tool Mapping" in `getCodexSkillAdapterHeader()` |
| Hooks | `src/hooks/*.cjs` via `settings.json` (`statusline`, `check-updates`, `check-reconfig`, `dependency-guard`) | Embedded as instructions in skill adapter preamble; the `dependency-guard` Stop hook becomes the dependency rule under "Surgical Changes" in the `AGENTS.md` template, because it must apply outside the workflow skills too |
| Statusline | `src/hooks/statusline.cjs` | Not available |
| Update notice | Statusline reads `.5/.update-cache.json` | Skill adapter preamble reads `.5/.update-cache.json` at startup |
| Migration notice | Statusline reads `.5/.migration-v*` | Skill adapter preamble reads `.5/.migration-v*` at startup |
| Generated rules | `.claude/rules/*.md` from `configure-rules`, path-scoped per code pattern | Rule files in `.5/rules/` (the installer's conversion maps `.claude/rules` to `.5/rules`, before its general `.claude/` → `.codex/` rewrite) plus an index in the `File-Scoped Rules` section of the foifi block in `AGENTS.md` (path-scoped rules as one line each, project-wide rules in full text) — Codex reads only `AGENTS.md` and has no path scoping; `/5:synchronize-agents` writes the same index from `.claude/rules/` |
| Generated project skills | `.claude/skills/{name}/` from `configure-project-skills` | `.codex/skills/{name}/` (path rewritten by the installer's conversion); `/5:synchronize-agents` syncs them like any user skill |
| Security review | `Skill(security-review)` in `/5:review` when the diff is security-sensitive | `Skill(skill="security-review")` row in the "Tool Mapping"; the prose review fallback covers security |
| Upgrade migrations | `performUpdate()` in `install.js` | `performCodexUpdate()` in `install.js` — must mirror all migrations |

**Rule:** When adding a hook, statusline indicator, or upgrade migration for Claude Code, add an equivalent for Codex. The most common Codex equivalent is an instruction in `getCodexSkillAdapterHeader()`.

## Workflow Model

Primary commands:

1. `/5:plan` / `$5-plan` — explores the code, then interviews the user one question at a time until both understand the feature the same way. It writes what to build and why to `.5/planning/{name}.md` (Goal, Requirements, Decisions, Out of scope, Context, Open questions), not the implementation steps. It shows the plan and asks whether to save it and start `/5:implement`. On Claude Code it also offers to plan the approach in native plan mode first, for large or risky changes. The plan mode plan starts with `Builds on {plan-path}.`, so `/5:implement` also reads the `/5:plan` file and checks its requirements. On Claude Code, native plan mode also works on its own as an alternative. The "Planning" section of the `AGENTS.md` template shapes both: a diagram where it helps, what the repository standards require, the ticket handling, and `/5:implement {plan-path}` after approval. Plan mode saves its plan where `plansDirectory` points (`.5/planning/`).
2. `/5:implement {name}` / `$5-implement {name}` — takes a plan path, or finds the plan in `.5/planning/` by file name or `feature` frontmatter (newest plan without an argument). The session records the fixed point and any files that were already dirty, then builds the plan itself. It may start subagents for clearly independent parts. It runs build and tests and checks its work against the plan for completeness, acceptance criteria and scope drift. Then the review chain runs without a manual trigger: `/5:review bugs`, `/5:address-review-findings`, `/5:review standards` once build and test are green, and `/5:address-review-findings` again with a behaviour-preserving brief. On Claude Code the bug review runs `code-review` in the background, which ends the turn. `/5:review` then resumes from `.review-handoff.json` and returns to `/5:implement` for the next step. Auto-commit and the report come last, so the fixes land in the same commit. Both runtimes share this flow.
3. `/5:review [bugs|standards] [low|medium|high|max]` / `$5-review` — reviews code and writes review findings. On Claude Code it delegates to the built-in `code-review` skill (default effort `high`), adds the built-in `security-review` skill when the diff is security-sensitive and a flow reviewer (fresh install, interrupted update, missing directories, ordering across files) when it touches install/update/ordering paths, and maps their reported findings onto `REVIEW-FINDINGS.md`; Codex uses the condensed prose fallback in `review.md`. Both then run `review-style` in report-only mode and map its findings too. The optional pass argument limits the run. `bugs` runs only `code-review`, `security-review` and the flow review. `standards` runs only `review-style`. Without it, both run in one pass. Before it calls `code-review`, `/5:review` writes `.review-handoff.json`. It reads that file when it is re-invoked after the background run.

Helpers:

- `/5:lean-check [base-branch|feature-name] [request]` checks any diff — with or without a plan — for scope drift and over-engineering, and can revert the drift.
- `/5:address-review-findings {name} [--interactive]` runs after every `/5:review`, without asking first: it fixes clear findings — including a clearly better way a reviewer points out — on its own, checks uncertain ones against the code, asks the user one question at a time only for real decisions, and verifies the result. Keep user questions to a minimum everywhere.
- `/5:analyze-feature {topic}` documents a feature or dataflow with diagrams.
- `/5:configure` finds rule and project-skill candidates, lets the user pick them one by one, writes config and the CONFIGURE plan, then runs `/5:implement CONFIGURE` itself.
- `/5:reconfigure` refreshes the foifi block and every marked rule and skill, analyzes all other project skills and rules, and applies only the proposals the user selects (skill↔rule migration, stale, outdated, duplicate, trim, new).
- `/5:update`, `/5:eject`, and `/5:synchronize-agents` are maintenance commands.

All commands have `$5-*` Codex equivalents unless noted otherwise.

## Project Instructions

`/5:configure` never owns a project's `AGENTS.md` or `CLAUDE.md`. `configure-agents-md` writes the workflow rules into `AGENTS.md` as one block between `<!-- foifi:start` and `<!-- foifi:end -->`, and appends `@AGENTS.md` to `CLAUDE.md` when that line is missing. Everything outside the block belongs to the repository, ranks as a repository standard, and is never changed. `review-style` uses the markers to tell the two apart.

Rules carry how code looks; skills carry how to run a procedure. `configure-rules` generates `.claude/rules/*.md` — one rule per recurring code pattern (DTO, entity, mapper, component, ...) scoped by its globs, plus at most `architecture.md` and `dependencies.md` project-wide — and says only what an example file does not show: obligations across files, conventions tooling does not enforce, a reference file. `configure-project-skills` generates `.claude/skills/{name}/` only for procedures that take more than one plain command (variants, prerequisites, a fixed order); a one-liner stays under "Build & Run Commands" in the foifi block. Both mark their files with `<!-- foifi:generated -->`, and only marked files are refreshed or removed without asking. `/5:reconfigure` changes any other skill or rule — the user's own, and the pattern and `run-*` skills from earlier versions — only through a proposal the user selects; afterwards that file carries the marker.

The installer merges `src/settings.json` into an existing `settings.json` without overriding any value the user already set, such as their own `statusLine`.

Skills must not include `context: fork` — this causes skills to loop by re-invoking themselves in a fresh context. The upgrade migration in `performUpdate` / `performCodexUpdate` strips `context: fork` from existing skills and renames legacy `create-*` directories to bare pattern names.

## Planning Artifact

The plan file in `.5/planning/` is the only planning artifact. `/5:plan` gives it fixed sections. A plan from native plan mode has no prescribed structure. `/5:implement` accepts both. There is no codebase index and no `codebase-scan.md`. Agents explore on demand.

## Execution State

Nothing about a run is persisted. A rerun of `/5:implement` starts over, and the session sees work already done in the files. There is no `state.json` and no task list.

## Workflow Agents

There are no workflow agents. The session implements the plan itself and may start subagents when parts are clearly independent. Code quality and correctness are `/5:review`'s job.

The scope rules live in the generated project `AGENTS.md` ("Simplicity First", "Surgical Changes") and in `implement.md`. `/5:lean-check` covers them for any diff. The `dependency-guard` Stop hook (Claude Code) makes Claude justify any dependency the uncommitted diff adds, once per session. Keep the simplicity ladder in `src/templates/AGENTS.md` and `implement.md` in sync.

## Standards and Review Styles

Code quality follows one order everywhere: the target repository's own standards win, then user-level rules (`~/.claude/CLAUDE.md`, `~/.claude/rules/`, Codex `~/.codex/AGENTS.md`), then the style skills, then the workflow rules in the generated `AGENTS.md`. Which files count as repository standards is defined once, in step 2 of `src/skills/review-style/SKILL.md`; everything else points there. Keep the precedence wording in sync across `src/templates/AGENTS.md` and `implement.md`.

The style list lives in the `## Styles` section of `review-style/SKILL.md`. To add a style:

- add `src/skills/{style}/SKILL.md` and list it under `## Styles` in `review-style/SKILL.md`
- add it to `getWorkflowManagedFiles()` and to `WORKFLOW_MANAGED_SKILLS` in `bin/sync-agents.cjs` (`test/verify-install-js.sh` checks both lists match)
- name it in the `## Standards` section of `src/templates/AGENTS.md`

`/5:configure` no longer generates architecture, testing, concerns, or conventions docs. Existing `.5/*.md` docs in a project stay untouched and linked, because a team may maintain them.

## Installer Rules

When adding or deleting workflow-owned files, update:

- `bin/install.js` `LEGACY_REMOVED_FILES` and `getWorkflowManagedFiles()`
- `bin/sync-agents.cjs` managed skills/agents if applicable
- `test/verify-install-js.sh` only if its extraction logic no longer matches the manifest shape

`LEGACY_REMOVED_FILES` must include old v1 command names so upgrades remove stale installed commands.

When adding an upgrade migration, add it to **both** `performUpdate()` and `performCodexUpdate()`.
