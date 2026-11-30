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
  codex-commands/     Codex-only commands, listed in `codexCommands` (e.g. plan.md; Claude Code uses plan mode)
  agents/             reusable agent instructions
  workflows/          Workflow-tool scripts (Claude Code only; e.g. 5-implement.js)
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
| Planning engine | Native plan mode, shaped by the "Planning" section of the generated `AGENTS.md` block; no plan command. `/5:configure` sets `plansDirectory` so the plan file lands in `.5/planning/` | `$5-plan` from `src/codex-commands/plan.md`, which writes `.5/planning/{name}.md` itself, + the "Guard Rules" block in `getCodexSkillAdapterHeader()` (no plan mode) |
| Implement orchestration | `.claude/workflows/5-implement.js` (Workflow tool) when available, else the prose loop in `implement.md`. A parallel step with several components runs its executors without build and test, then one step verifier runs the verify commands | prose loop only (no Workflow tool) |
| Review + fix after implement | inside `5-implement.js`. The bug review runs in parallel with verification, then a fix round follows. The standards review and the refactor round run only when the run is green. `/5:implement` writes the findings file and asks only about `decide` findings | `$5-review bugs` → `$5-address-review-findings` → build and test green → `$5-review standards` → `$5-address-review-findings`, called by the prose loop. Claude Code's prose loop does the same with `/5:review bugs\|standards` |
| Review engine | Built-in `code-review` skill via the `Skill` tool when available, else the prose fallback in `review.md`; plus `security-review` for security-sensitive diffs and `review-style`. Inside `5-implement.js`, three bug-hunt lens reviewers replace `code-review` | prose fallback only (no `Skill` tool); `review-style` by reading its SKILL.md |
| Standards review | `Skill(review-style)` in `/5:review`, which `/5:implement` runs once the run is green. It reads repository standards and user-level rules (`~/.claude/CLAUDE.md`, `~/.claude/rules/`, Codex `~/.codex/AGENTS.md`). `convertClaudeToCodexMarkdown` leaves `~/` home paths unchanged | `Skill(skill="review-style")` row in the "Tool Mapping" of `getCodexSkillAdapterHeader()` |
| Model mapping (haiku/sonnet/opus) | real model names inline | centralized in `getCodexSkillAdapterHeader()` "Model Mapping" |
| Hooks | `src/hooks/*.cjs` via `settings.json` (`statusline`, `check-updates`, `check-reconfig`, `dependency-guard`) | Embedded as instructions in skill adapter preamble; the `dependency-guard` Stop hook becomes the dependency rule under "Surgical Changes" in the `AGENTS.md` template, because it must apply outside the workflow skills too |
| Statusline | `src/hooks/statusline.cjs` | Not available |
| Update notice | Statusline reads `.5/.update-cache.json` | Skill adapter preamble reads `.5/.update-cache.json` at startup |
| Migration notice | Statusline reads `.5/.migration-v*` | Skill adapter preamble reads `.5/.migration-v*` at startup |
| Generated rules | `.claude/rules/*.md` from `configure-rules`, path-scoped per code pattern | Rule files in `.5/rules/` (the installer's conversion maps `.claude/rules` to `.5/rules`, before its general `.claude/` → `.codex/` rewrite) plus an index in the `File-Scoped Rules` section of the foifi block in `AGENTS.md` (path-scoped rules as one line each, project-wide rules in full text) — Codex reads only `AGENTS.md` and has no path scoping; `/5:synchronize-agents` writes the same index from `.claude/rules/` |
| Generated project skills | `.claude/skills/{name}/` from `configure-project-skills` | `.codex/skills/{name}/` (path rewritten by the installer's conversion); `/5:synchronize-agents` syncs them like any user skill |
| Security review | `Skill(security-review)` in `/5:review` when the diff is security-sensitive | `Skill(skill="security-review")` row in the "Tool Mapping"; the prose review fallback covers security |
| Advisor (opt-in, `advisor: true` in `.5/config.json`) | Executors planned as `opus` run on `sonnet` and get the advisor rule. Retries run on `opus` without the advisor. Every other agent is told `Do not call the advisor tool.`. Needs the advisor turned on in Claude Code (`/advisor <model>`, a model stronger than `sonnet`); without the tool in the session, `/5:implement` warns and runs with it disabled | Not available; the setting is ignored and opus-planned executors stay on `opus` |
| Upgrade migrations | `performUpdate()` in `install.js` | `performCodexUpdate()` in `install.js` — must mirror all migrations |

**Rule:** When adding a hook, statusline indicator, or upgrade migration for Claude Code, add an equivalent for Codex. The most common Codex equivalent is an instruction in `getCodexSkillAdapterHeader()`.

## Workflow Model

Primary commands:

1. Plan mode / `$5-plan` — on Claude Code there is no plan command: the "Planning" section of the `AGENTS.md` template asks Claude, in native plan mode, for a diagram where it helps, what the repository standards require, and the ticket handling, and to run `/5:implement {plan-path}` after approval. It prescribes no plan structure and no save location; plan mode saves the plan where `plansDirectory` points (`.5/planning/`). Codex has no plan mode and runs `$5-plan` (`src/codex-commands/plan.md`), which ends with the same hand-off.
2. `/5:implement {name}` / `$5-implement {name}` — takes a plan path, or finds the plan in `.5/planning/` by file name or `feature` frontmatter (newest plan without an argument), derives the execution graph (inline for a compact plan, via the orchestrator otherwise), executes components in parallel waves (a component groups one coherent change to one or a few tightly coupled files, and carries acceptance criteria), verifies that it was built and works, reviews the run's files for bugs, fixes them, and only then reviews standards and refactors, all before any auto-commit. On Claude Code it runs `.claude/workflows/5-implement.js` via the Workflow tool when available (the orchestrator/executor/verifier prompts in that script are the schema-validated form of `src/agents/*-agent.md`, the reviewer prompts that of `review.md`, and the fixer prompt and `TRIAGE_RULE` that of `address-review-findings.md` — keep them in sync); the workflow reviews and fixes itself and returns only the findings that need a user decision. Functionality comes first. After Execute, verification and the bug review run at the same time. One fix round handles verification failures and confirmed bug findings, and Checks run again. Only a green run gets the standards review, then a refactor round that must keep behaviour the same, and a final Checks run. A failed step that skips later steps gets verification only. It falls back to the prose loop in `implement.md` otherwise. That loop runs `/5:review bugs`, then `/5:address-review-findings`, then `/5:review standards` once build and test are green, then `/5:address-review-findings` again with a behaviour-preserving brief. Codex always uses the prose loop. A step whose component still fails after its retries stops the run before the remaining steps. Then verify and report still run. In the workflow, a Sonnet skeptic per reviewer tries to refute each finding, and one fixer handles all clear findings. The workflow does not call `code-review`. Its correctness review runs three Sonnet bug-hunt lens reviewers (logic, integration, edge-cases) instead. The reason is that `code-review` at `high` runs in the background and ends a subagent's turn. Each lens has its own skeptic. The workflow also returns a compact `report` string that `/5:implement` reads first. In a parallel step with several components, executors run no build and no test. One step verifier then runs the step's verify commands one after another and fixes only the step's files. If it stays red, the step fails and the run stops. A component that needs a project file not created yet reports `blocked`; it is rerun after the next step (and once more after the last), never retried.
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

The plan file that native plan mode saves in `.5/planning/` is the only planning artifact. Plans have no prescribed structure or template — Claude or Codex shapes each one as the change needs. `step-orchestrator-agent` derives components from whatever the plan describes. There is no codebase index and no `codebase-scan.md`; agents explore on demand.

## Execution State

Nothing about a run is persisted. A compact plan (1-2 files, no migration, security/auth, or public API change) is implemented inline in the `/5:implement` session. A full plan's execution graph — steps, component wiring, model choices, `patternRefs`, verify commands — is derived on every run; a rerun starts over, and executors see already-done work in the files. There is no `state.json` and no task list.

Model tiers: the orchestrator runs on `opus` at effort `medium`. Executors use `haiku` for mechanical work, `sonnet` for ordinary logic, `opus` at effort `medium` for complex logic, cross-module, security/auth, migrations, public API, and every retry. With the advisor on, opus-planned executors run on `sonnet` instead. Retries always run on `opus` at effort `medium`. Step verifiers run on `sonnet`, or on `opus` at effort `medium` when the step had an opus component. Keep the tiers in sync across `step-orchestrator-agent.md`, `orchestratorPrompt()` / `modelOpts()` in `5-implement.js`, `implement.md`, and the Codex "Model Mapping" in `getCodexSkillAdapterHeader()`.

Advisor (opt-in, Claude Code only): `.5/config.json` `advisor: true` (default `false`) makes `/5:implement` add the advisor rule only to executors planned as `opus`. Those executors run on `sonnet`. Every other agent (non-opus executors, orchestrator, verifier, reviewers, skeptics, fixer, checks) gets the line `Do not call the advisor tool.`. Every retry runs on `opus` at effort `medium`, without the advisor. The advisor tool itself is a Claude Code setting (`/advisor <model>`), which subagents inherit; foifi never turns it on and never picks its model. The downgrade to `sonnet` assumes the configured advisor model is stronger than `sonnet`. `/5:implement` enables the advisor only when the session actually has the tool, and warns otherwise. Keep the rule in sync across `ADVISOR_RULE` in `5-implement.js`, the "Advisor" section of `step-executor-agent.md`, and the advisor line and retry paragraph in `implement.md`. Codex has no advisor and ignores the setting.

## Agents

- `step-orchestrator-agent.md` reads the plan, then returns a short approach summary and the execution graph.
- `step-executor-agent.md` implements assigned components and reports a strict `---RESULT---` block.
- `verification-agent.md` verifies that the plan was built and works — completeness, build/tests, acceptance criteria, scope — then returns a `---VERIFICATION---` block. Code quality and correctness are `/5:review`'s job; keep each check in exactly one place.

None of the three writes files outside its assigned component.

The scope contract is shared across runtimes and workflows: executors report deliberate omissions under `SKIPPED`, the verifier reports `SCOPE: passed | drift`, and outside the workflow the same rules live in the generated project `AGENTS.md` ("Simplicity First", "Surgical Changes") plus `/5:lean-check`, plus the `dependency-guard` Stop hook (Claude Code) that makes Claude justify any dependency the uncommitted diff adds, once per session. Keep the simplicity ladder in `src/templates/AGENTS.md`, `step-executor-agent.md`, `executorPrompt()` in `5-implement.js`, and the executor contract in `implement.md` in sync.

Usage examples:

- `step-orchestrator-agent.md`: input plan -> output summary + steps + components (files, acceptance criteria).
- `step-executor-agent.md`: input one assigned component -> output `---RESULT--- STATUS: success ...`.
- `verification-agent.md`: input plan + component results + baseline + repository standards -> output `---VERIFICATION---`.

## Standards and Review Styles

Code quality follows one order everywhere: the target repository's own standards win, then user-level rules (`~/.claude/CLAUDE.md`, `~/.claude/rules/`, Codex `~/.codex/AGENTS.md`), then the style skills, then the workflow rules in the generated `AGENTS.md`. Which files count as repository standards is defined once, in step 2 of `src/skills/review-style/SKILL.md`; everything else points there. Keep the precedence wording in sync across `src/templates/AGENTS.md`, `step-executor-agent.md`, `executorPrompt()` in `5-implement.js`, and the executor contract in `implement.md`.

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
