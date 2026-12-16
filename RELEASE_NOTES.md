# Release Notes

## v3.4.0

**Release Date:** 2026-12-16

### /5:plan Interviews You Before Planning

`/5:plan` is back, now for Claude Code and Codex. It explores the code, then asks you one question at a time until you both understand the feature the same way. The plan says what to build and why. `/5:implement` decides how.

`/5:implement` now runs as one flow in the session, without the multi-agent workflow. The advisor mode is gone.

**What's New**
- **`/5:plan`**: asks one question at a time, each with a recommended answer. It writes the plan to `.5/planning/{name}.md` with the sections Goal, Requirements, Decisions, Out of scope, Context and Open questions.
- **Plan the approach in plan mode**: on Claude Code, `/5:plan` can hand the approved plan to native plan mode. That suits large or risky changes. `/5:implement` still checks the result against the requirements.
- **Refine a plan**: `/5:plan {name}` or `/5:plan {path}` starts from the existing plan and asks only about what changes.

**Improvements**
- **`/5:implement`** runs one flow on both runtimes. The session implements the plan, runs build and tests, and checks itself against the plan. Review, fixes and the standards pass still run on their own.
- **Requirements count**: `/5:implement` checks a plan's requirements as well as its acceptance criteria.
- **Softer AGENTS.md rules**: the template is shorter, and its hard rules are now heuristics with a short reason.
- **`/5:review` in a run**: it continues the running `/5:implement` and no longer starts it again. The handoff file survives a compacted context.

**Bug Fixes**
- **Overwrite protection**: `/5:plan` asks before it overwrites an existing plan with the same name.
- **Plan mode already on**: `/5:plan` asks you to leave plan mode first, because plan mode blocks the write.
- **Refined plans outside `.5/planning/`**: the hand-off uses the plan path, so `/5:implement` finds them.
- **Ticket content**: `/5:plan` confirms the fetched ticket content with you before it plans.

**Breaking Changes**
- None need action after upgrading. Upgrades remove the installed multi-agent workflow files, and the `advisor` key in `.5/config.json` is ignored.

**Affected files:**
- `src/commands/5/plan.md` (new)
- `src/codex-commands/plan.md` (removed)
- `src/workflows/5-implement.js` (removed)
- `src/agents/step-executor-agent.md` (removed)
- `src/agents/step-orchestrator-agent.md` (removed)
- `src/agents/verification-agent.md` (removed)
- `src/commands/5/implement.md` (modified)
- `src/commands/5/review.md` (modified)
- `src/commands/5/address-review-findings.md` (modified)
- `src/commands/5/configure.md` (modified)
- `src/templates/AGENTS.md` (modified)
- `src/skills/configure-agents-md/SKILL.md` (modified)
- `src/references/configure-tables.md` (modified)
- `bin/install.js` (modified)
- `bin/sync-agents.cjs` (modified)
- `AGENTS.md` (modified)
- `README.md` (modified)
- `docs/workflow-guide.md` (modified)
- `test/verify-install-js.sh` (modified)
- `test/test-update-system.sh` (modified)

---

## v3.3.1

**Release Date:** 2026-11-30

### Hooks Work in ES Module Projects

Projects with `"type": "module"` in `package.json` no longer break foifi's hooks. The hooks and the sync helper now ship as `.cjs`, and upgrades update the hook commands in `settings.json` and remove the old `.js` files.

**Bug Fixes**
- **ES module projects**: the statusline, update check, reconfig check and dependency guard hooks failed on `require()` because Node loaded the installed `.js` hooks as ES modules. They now run as `.cjs`.

**Improvements**
- **Advisor docs**: the docs say `/advisor <model>` instead of naming Opus. The advisor must be stronger than Sonnet, because opus-planned executors run on Sonnet.

**Affected files:**
- `bin/install.js` (modified)
- `bin/sync-agents.js` (removed)
- `bin/sync-agents.cjs` (new)
- `src/hooks/statusline.js` (removed)
- `src/hooks/statusline.cjs` (new)
- `src/hooks/check-updates.js` (removed)
- `src/hooks/check-updates.cjs` (new)
- `src/hooks/check-reconfig.js` (removed)
- `src/hooks/check-reconfig.cjs` (new)
- `src/hooks/dependency-guard.js` (removed)
- `src/hooks/dependency-guard.cjs` (new)
- `src/settings.json` (modified)
- `.claude/settings.json` (modified)
- `scripts/build-hooks.js` (modified)
- `src/commands/5/eject.md` (modified)
- `src/commands/5/synchronize-agents.md` (modified)
- `src/commands/5/implement.md` (modified)
- `src/commands/5/configure.md` (modified)
- `AGENTS.md` (modified)
- `docs/workflow-guide.md` (modified)
- `test/` hook, update and verification scripts (modified)

---

## v3.3.0

**Release Date:** 2026-11-22

### Working Code First, Standards After

`/5:implement` now gets the code working first and only then reviews standards. Behaviour fixes and refactoring stay apart, and each round is checked before the next one starts.

**What's New**
- **Two-stage implement**: after the run is green, a standards review and a behaviour-preserving refactor run. Before that, bug review and one fix round run on the working code.

**Improvements**
- **Bug review**: three lens reviewers (logic, integration, edge cases) replace the `code-review` subagent in the workflow. Each lens has its own skeptic.
- **Parallel steps**: components in a parallel step run without build and test. One step verifier then runs the verify commands once, so builds such as Gradle no longer run twice at the same time.
- **Advisor mode**: complex components run on Sonnet with the Opus advisor, and retries run on Opus.
- **review-style**: checks `.claude/rules` and user-level rules, quotes each rule it reports, and takes severity from the rule's wording.

**Bug Fixes**
- Bug review no longer comes back empty when `code-review` runs in the background and ends the subagent's turn.

**Affected files:**
- `AGENTS.md` (modified)
- `bin/install.js` (modified)
- `docs/workflow-guide.md` (modified)
- `src/agents/step-executor-agent.md` (modified)
- `src/commands/5/address-review-findings.md` (modified)
- `src/commands/5/configure.md` (modified)
- `src/commands/5/implement.md` (modified)
- `src/commands/5/review.md` (modified)
- `src/skills/documentation-style/SKILL.md` (modified)
- `src/skills/fowler-code-smells/SKILL.md` (modified)
- `src/skills/review-style/SKILL.md` (modified)
- `src/templates/AGENTS.md` (modified)
- `src/workflows/5-implement.js` (modified)
- `test/verify-install-js.sh` (modified)

---

## v3.2.3

**Release Date:** 2026-11-16

### Patterns as Rules, Procedures as Skills

`/5:configure` now keeps code patterns in rules and executable procedures in project skills. `/5:reconfigure` analyzes both and proposes fixes and migrations. It applies only what you select.

**What's New**
- **Pattern rules**: one path-scoped rule per recurring building block (DTO, entity, mapper, component, migration, testing), plus at most `architecture.md` and `dependencies.md`. Each rule states what the example files do not show: obligations across files, conventions tooling does not enforce, a reference file.
- **Project skills**: `configure-project-skills` creates a skill only for a procedure that takes more than one plain command, such as single test runs, lint with autofix, codegen, or starting the app. One-liners stay in AGENTS.md.
- **Reconfigure proposals**: analyzes all project skills and rules and proposes migrations between them (skill to rule, rule to skill), stale, outdated, duplicate, and trimmed entries, and new patterns. Each proposal is a multi-select option. Files you do not select stay unchanged.
- **Ownership marker**: files foifi generates carry `<!-- foifi:generated -->`. Only marked files are refreshed without asking.
- **Codex**: rule files live in `.5/rules/`, and AGENTS.md indexes the path-scoped ones.

**Improvements**
- Plans and `/5:analyze-feature` ask for diagrams without naming a format, so they read in the terminal and the plan preview.

**Bug Fixes**
- The Codex conversion maps `.claude/rules` to `.5/rules` instead of `.codex/rules`.
- `/5:reconfigure` handles the Codex index conversion and rebuilds the index last.

**Affected files:**
- `src/commands/5/configure.md` (modified)
- `src/commands/5/reconfigure.md` (modified)
- `src/skills/configure-rules/SKILL.md` (modified)
- `src/skills/configure-project-skills/SKILL.md` (new)
- `src/references/configure-tables.md` (modified)
- `src/commands/5/analyze-feature.md` (modified)
- `src/templates/AGENTS.md` (modified)
- `bin/install.js` (modified)
- `bin/sync-agents.js` (modified)
- `AGENTS.md`, `README.md`, `docs/workflow-guide.md` (modified)
- `test/verify-install-js.sh`, `test/test-update-system.sh` (modified)

---

## v3.2.2

**Release Date:** 2026-11-04

### Fewer Agents, Fewer False Fixes

`/5:implement` now starts fewer agents and checks review findings before it fixes them. Runs cost fewer tokens, and wrong findings no longer turn into code changes.

**Improvements**
- **Coarser components**: a component now covers one coherent change to one or a few tightly coupled files, instead of one file. Fewer executors run, and each one pays the agent start-up cost only once.
- **Better executor context**: the orchestrator returns a short approach summary and acceptance criteria per component. Executors get both, so they see the bigger picture and know when they are done.
- **Skeptic pass (Claude Code)**: a Sonnet skeptic per reviewer tries to refute each finding by reading the code. Refuted findings are marked skip and are not fixed. Each skeptic starts as soon as its reviewer finishes.
- **One fixer**: a single fixer applies all clear findings, instead of one fixer per file.
- **Advisor only where it pays off**: only executors planned as `opus` get the advisor rule. Every other agent is told not to call the advisor tool. One advisor call costs more than a small component.
- **Stop after a failed step**: when a component still fails after its retries, the remaining steps are skipped. Verify and the report still run. Later steps no longer build on a broken base.
- **Predictable orchestrator cost**: the orchestrator runs on `opus` at effort `medium`, instead of inheriting the session model.

**Affected files:**
- `src/workflows/5-implement.js` (modified)
- `src/commands/5/implement.md` (modified)
- `src/agents/step-executor-agent.md` (modified)
- `src/agents/step-orchestrator-agent.md` (modified)
- `src/agents/verification-agent.md` (modified)
- `docs/workflow-guide.md` (modified)
- `AGENTS.md` (modified)

---

## v3.2.1

**Release Date:** 2026-10-26

### Review and Fix Inside the Workflow, Fewer Questions

`/5:implement` now reviews the run's files and fixes the findings inside the workflow, and asks you only when a finding needs a real decision.

**Improvements**
- **Review and fix in the workflow (Claude Code)**: `5-implement.js` gains Review and Fix phases. The correctness and standards reviewers always run. A security reviewer joins for security-sensitive plans, and a flow reviewer for plans that are security-sensitive or touch install, update, or ordering paths. Each file gets one fixer, then build, test, e2e, and lint run with up to two repair attempts.
- **Flow review**: traces fresh installs, interrupted updates, missing directories, ordering across files, and output before error handling. A file-by-file diff review misses these. Also in `/5:review` for Codex and compact plans.
- **Fewer questions**: clear findings and clearly better approaches are fixed without asking. Uncertain findings are checked against the code first. You are asked only when the plan leaves a product, API, data, or security decision open. `/5:review` hands off to `/5:address-review-findings` without asking first.
- **Blocked components wait instead of retrying**: an executor that needs a project file not created yet reports `blocked`. The component reruns after the next step instead of failing three times on the same model. The orchestrator now puts such dependencies in an earlier step.
- **Advisor only when available**: `/5:implement` warns and runs without the advisor when the session has no advisor tool. The first retry now runs on at least `sonnet`.
- **Unverified runs are flagged**: when build/test cannot run locally (missing tools or network), `/5:implement` says so right away and in the report.

**Bug Fixes**
- **Dependency-guard test**: aborts when its temp repo setup fails instead of committing into the caller's repository, and now runs on macOS (`perl -pi`, bash 3.2 quoting).

**Affected files:**
- `src/workflows/5-implement.js` (modified)
- `src/commands/5/implement.md` (modified)
- `src/commands/5/review.md` (modified)
- `src/commands/5/address-review-findings.md` (modified)
- `src/commands/5/configure.md` (modified)
- `src/agents/step-executor-agent.md` (modified)
- `src/agents/step-orchestrator-agent.md` (modified)
- `docs/workflow-guide.md` (modified)
- `README.md` (modified)
- `AGENTS.md` (modified)
- `test/test-dependency-guard.sh` (modified)
- `test/verify-install-js.sh` (modified)

---

## v3.2.0

**Release Date:** 2026-10-25

### Opt-In Advisor and Smarter Retries

`/5:implement` can now let executors consult Claude Code's advisor at hard decisions, and every retry gets the previous attempt's failure instead of a bare "this is a retry".

**What's New**
- **Advisor during implementation (opt-in)**: `advisor: true` in `.5/config.json` (Claude Code only, off by default) gives every executor the advisor rule. Turn the advisor on with `/advisor opus`. `/5:configure` asks about it. Codex ignores the setting.

**Improvements**
- **Retries see what failed**: a retry receives the previous attempt's status, verify result, error and deviations.
- **Retry right after a failure**: each component is retried as soon as it fails; parallel steps retry concurrently, sequential steps retry before the next component starts.
- **First retry stays on the planned model** when the advisor is on; only the second retry escalates to `opus`.

**Bug Fixes**
- **Crashed attempts are retried with the latest attempt**: a retry gets the most recent attempt's details even when that attempt crashed.
- **Advisor retries no longer skip the mechanical fast path**: retried and escalated components are tracked separately, so an advisor retry on `haiku` still rules out the fast path.

**Affected files:**
- `src/workflows/5-implement.js` (modified)
- `src/commands/5/implement.md` (modified)
- `src/commands/5/configure.md` (modified)
- `src/agents/step-executor-agent.md` (modified)
- `src/references/configure-tables.md` (modified)
- `docs/workflow-guide.md` (modified)
- `AGENTS.md` (modified)
- `test/verify-install-js.sh` (modified)

---

## v3.1.2

**Release Date:** 2026-10-24

### One-Command Setup

`/5:configure` now runs `/5:implement CONFIGURE` itself once the plan is written, so first-time setup is a single command — no `/clear`, no second command.

**Improvements**
- **`/5:configure` implements its own plan**: after the questions it writes `.5/config.json` and the CONFIGURE plan, then hands off to `/5:implement CONFIGURE`, which writes the AGENTS.md block and the rules and reviews the result. Same on Codex with `$5-configure`.
- **Nothing to do, nothing run**: when you skip both AGENTS.md and rules, configure stops after `config.json` and removes a CONFIGURE plan an earlier run left behind.

**Bug Fixes**
- **Skipping AGENTS.md is honored**: the CONFIGURE plan leaves out the AGENTS.md block when you skip it, so only the rules are generated and `AGENTS.md`/`CLAUDE.md` stay untouched. On Codex, where rules live in that block, skipping AGENTS.md skips rules too.

**Affected files:**
- `src/commands/5/configure.md` (modified)
- `README.md` (modified)
- `docs/workflow-guide.md` (modified)
- `AGENTS.md` (modified)

---

## v3.1.1

**Release Date:** 2026-10-24

### Moved Plans Stay Git-Ignored

The 3.1.0 upgrade moved plans from `.5/features/` to `.5/planning/`. Projects that git-ignored `.5/features/` had ignored their plans with it, but `.5/planning/` was not ignored — plans suddenly showed up in `git status`.

**Bug Fixes**
- **Plans ignore carries over**: upgrades add `.5/planning/` to `.gitignore` when it ignores `.5/features/`, for projects that come from the old layout — plans moved by this upgrade, or an install that was upgraded into 3.1.0. Projects already on 3.1.0 get the fix on this upgrade.
- **Deliberate choices are kept**: installs set up fresh on 3.1, an existing `.5/planning` rule, and plans already tracked in git (checked before the move) are left alone. Only effective rules count; comments and look-alikes such as `.5/planning-backups/` do not.
- **`/5:configure`** writes `!.5/planning/` when you choose "Only `.5/features/`", so shared plans stay shared on later upgrades.

**Affected files:**
- `bin/install.js` (modified)
- `src/commands/5/configure.md` (modified)
- `test/test-update-system.sh` (modified)

---

## v3.1.0

**Release Date:** 2026-10-24

### Lean Core: Native Plan Mode, Autonomous Review, Your Standards First

foifi now does only what Claude Code doesn't already do well, and never overrides a project's own standards. Planning happens in native plan mode, `/5:implement` runs the review on its own, and the review fixes clear findings without asking — you only decide what really needs a decision.

**What's New**
- **Plan in native plan mode, no plan command**: on Claude Code, `/5:plan` is gone. A short "Planning" section in the `AGENTS.md` block asks for a mermaid diagram where a flow is worth drawing, plans what the repository standards require, fetches and confirms tickets, and runs `/5:implement {plan-path}` on approval. Plans have no prescribed template or structure. Codex keeps `$5-plan`.
- **Review runs automatically**: `/5:implement` ends with `/5:review` on the files it changed, before any auto-commit. `/5:address-review-findings` fixes confirmed bugs, security issues, standard breaches, and clear style findings on its own and asks one question at a time only for real decisions (`--interactive` for the old per-finding flow). A standalone `/5:review` — e.g. on someone else's branch — asks once before fixing and running build/test.
- **Security review**: `/5:review` adds Claude Code's built-in `security-review` for diffs that touch auth, input handling, secrets, crypto, or SQL/shell/path construction.
- **Review styles**: `review-style` with `fowler-code-smells`, `cognitive-load`, `documentation-style`, and `baseline-conventions`, run as two reviewers (repository standards + all styles together).
- **Opus for complex work**: execution graphs use `haiku` for mechanical work, `sonnet` for ordinary logic, and `opus` at medium effort for complex logic, security/auth, migrations, public APIs, and every retry. Codex maps `opus` to `gpt-5.4` with high reasoning.

**Improvements**
- **Your standards win**: foifi writes its rules into `AGENTS.md` as one `<!-- foifi:start/end -->` block and only appends `@AGENTS.md` to `CLAUDE.md`; nothing outside the block changes. The installer keeps settings you already set, such as your own `statusLine`.
- **Leaner `/5:implement`**: compact plans (1-2 files) are implemented inline in the session; full plans use parallel agents. The fast path now runs build and tests. No `state.json`, resume state, or task list — a rerun starts over, and executors recognize work already done. Verification checks only that the plan was built and works; quality is the review's job, so each check runs once.
- **Safer auto-commit**: commits only after the review left the code green, and never stages files that held your own uncommitted work before the run. Review fixes in those files are always asked, never automatic.
- **Codex rules where Codex reads them**: generated rules go into a `File-Scoped Rules` section of the `AGENTS.md` block; `/5:synchronize-agents` syncs Claude rules there too.
- **Shorter README**: vision, install, workflow, and commands.

**Bug Fixes**
- The installer merged `settings.json` in the wrong direction and overwrote values you had set, such as a custom `statusLine`.
- `/5:reconfigure` rewrote user-created skills; it now touches no skills and only rules marked `foifi:generated`.
- Retiring the guard hooks keeps your own hooks that share the same `PreToolUse` entry.
- Installer cleanup never follows symlinks and never deletes outside the install directory.
- `review-style` adds untracked files only in the modes that include them.

**Breaking Changes**
- Removed, because Claude Code covers them natively: `/5:plan` (Claude Code), `/5:commit` (the commit convention lives in `AGENTS.md`), the PR comment helpers, `generate-readme`, generated pattern and `run-*` skills, the `config-guard` hook, the `PLAN.md`/`PLAN-COMPACT.md`/`FIX-PLAN.md`/`REVIEW-SUMMARY.md` templates, the codebase index, and `.codex/instructions.md` (Codex reads only `AGENTS.md`). Upgrades remove them; skills generated by earlier versions stay untouched.
- `configure-skills` is now `configure-rules` and generates only rules.

Run `/5:reconfigure` after upgrading: it converts a generated `AGENTS.md` into the foifi block (keeping your Custom Documentation), points plan mode at `.5/planning/`, and refreshes the rules.

**Affected files:**
- `src/templates/AGENTS.md`, `src/commands/5/implement.md`, `src/commands/5/review.md`, `src/commands/5/address-review-findings.md`, `src/commands/5/configure.md`, `src/commands/5/reconfigure.md` (modified)
- `src/workflows/5-implement.js`, `src/agents/*.md`, `bin/install.js`, `bin/sync-agents.js`, `README.md` (modified)
- `src/codex-commands/plan.md`, `src/skills/configure-rules/`, `src/skills/review-style/` and the four style skills (new)
- `src/commands/5/plan.md`, `commit.md`, `apply-review-findings.md`, `triage-pr-comments.md`, `reply-pr-comments.md`, `src/hooks/config-guard.js`, `src/skills/generate-readme/`, `src/skills/configure-skills/`, `src/templates/workflow/PLAN*.md` (removed)

---

## v3.0.1

**Release Date:** 2026-09-24

### Scope Discipline Against Drift

Claude tends to build more than it was asked for. This release adapts the anti-drift ideas from [ponytail](https://github.com/dietrichgebert/ponytail) without depending on it, and applies them in every session, not only inside `/5:plan` → `/5:implement` → `/5:review`.

**What's New**
- **`/5:lean-check` / `$5-lean-check`** (`src/commands/5/lean-check.md`): checks any diff, with or without a plan, against what was requested. It reports scope drift, new dependencies, code that re-implements something already in the codebase or the standard library, and speculative abstractions, one line per finding, ending with `net: -N lines, -M dependencies possible`. On request it reverts the drift or applies all cuts. With a feature name or no argument it diffs against the branch base, so commits made by `git.autoCommit` are included.
- **`dependency-guard` Stop hook** (`src/hooks/dependency-guard.js`, Claude Code): whenever Claude finishes, the hook compares the dependencies declared in changed manifests with `HEAD`. Supported manifests: `package.json`, `composer.json`, `requirements*.txt`, `pyproject.toml`, `Pipfile`, `Cargo.toml`, `go.mod`, `Gemfile`, `pom.xml`, `build.gradle` and `*.csproj`. If a dependency was added, Claude must justify it or remove it, once per session and dependency set. Config edits and version bumps of existing packages don't trigger it. On Codex, the same rule is part of the generated `instructions.md` as "Scope Discipline".

**Improvements**
- **Generated `AGENTS.md`** (`src/templates/AGENTS.md`):
  - The Simplicity First ladder gains a "reuse what already exists in this codebase" step.
  - New rules: fix bugs at the root cause; for a large or ambiguous request, ship the smallest version and ask about the rest; list deliberate omissions as `skipped: X — add when Y`.
  - Before reporting done, check your own diff and revert what doesn't trace to the request.
- **`/5:implement` reports scope**:
  - Executors must report `skipped` and the verifier must report `scope: passed | drift`. Both fields are schema-enforced in the Workflow path.
  - On the mechanical fast path, no verifier runs, so `/5:implement` runs the scope check itself. Scope checks also read untracked files, which `git diff HEAD` leaves out.
  - Drift is informational only. It never changes the verification status or `state.json`.
- **Compact plans** implemented inline by `/5:plan` check their scope before `state.json` is written.

**Bug Fixes**
- **Existing user hooks survive updates**: the installer now merges `Stop`, `SubagentStop` and `UserPromptSubmit` hook arrays. Previously, a user's hook under one of these events was dropped when the installer added its own entry for the same event.

Existing projects receive the new `AGENTS.md` rules after running `/5:reconfigure`.

**Affected files:**
- `src/commands/5/lean-check.md` (new)
- `src/hooks/dependency-guard.js` (new)
- `test/test-dependency-guard.sh` (new)
- `src/templates/AGENTS.md` (modified)
- `src/agents/step-executor-agent.md` (modified)
- `src/agents/verification-agent.md` (modified)
- `src/commands/5/implement.md` (modified)
- `src/commands/5/plan.md` (modified)
- `src/workflows/5-implement.js` (modified)
- `src/settings.json` (modified)
- `bin/install.js` (modified)
- `package.json` (modified — test script)
- `README.md` (modified)
- `AGENTS.md` (modified)

---

## v3.0.0

**Release Date:** 2026-09-21

### Wrap Native Capabilities Instead of Reimplementing Them

foifi was built when Claude Code had no plan mode, no task tracking, and no review skill, so it carried hand-rolled equivalents. Those capabilities now exist and are better than the substitutes. v3.0 delegates to them and keeps only what foifi genuinely adds: the durable repo-local artifact, the ticket and config conventions, and the delegation strategy for large plans.

This release stabilizes `3.0.0-beta-1` and `3.0.0-beta-2`, which were only available via `npx foifi@beta`. It is now published to the npm `latest` dist-tag and is what `npx foifi` and `/5:update` serve. Net effect versus 2.1.0: **-628 lines** of workflow prose and hook code.

**What's New**
- **`/5:plan` wraps native plan mode** (`src/commands/5/plan.md`): resolves the ticket and feature name, hands exploration, Q&A and the approval gate to `EnterPlanMode`, then persists the approved plan as `.5/features/{name}/plan.md` + `codebase-scan.md`. The `--github` / `--jira` lookup, folder convention, PLAN.md schema, and necessity gate stay. Codex keeps a prose fallback.
- **Approval now implies execution**: a **compact** plan (1-2 low-risk components) is implemented inline in the session that planned it — the warm context beats orchestration at that size — and writes its own `state.json`. **Full** plans hand off to `/5:implement`, where parallel waves and per-component model routing repay a fresh run.
- **`/5:review` wraps the built-in `code-review` skill** (`src/commands/5/review.md`): default effort `high`, overridable via `/5:review [low|medium|high|max]`. Findings are mapped onto the unchanged `REVIEW-FINDINGS.md` template, so everything downstream is untouched. Codex uses a condensed prose fallback.
- **`/5:plan {name}` is the refine entrypoint**, absorbing `/5:discuss-feature`.

**Improvements**
- **Deterministic resume** (`src/workflows/5-implement.js`, `src/agents/step-orchestrator-agent.md`): component names are now pinned verbatim to the plan's Component Checklist. The execution graph used to be persisted precisely because re-deriving it could rename components and break resume matching; fixing the cause lets resume match on `completedComponents` alone.
- **Prerelease-aware publishing** (`.github/workflows/publish.yml`): `npm publish` defaults to the `latest` dist-tag and does not special-case semver prereleases. Betas now derive `--tag beta`, mark the GitHub Release as a prerelease, and no longer push a version bump to `main`. This is the mechanism that let `3.0.0-beta-1` and `3.0.0-beta-2` ship safely without disturbing the stable line, and now promotes this release to `latest`.
- **Leaner helpers**: `/5:split` 190 → 60 lines and `/5:commit` 112 → 40 lines, keeping the naming conventions and config-driven message logic.
- **Contract tests** (`test/verify-install-js.sh`): a Plan Mode Contract block with 11 assertions guards the wrap, the fallback, the refine mode, and the state shape.

### ⚠️ Breaking Changes

- **`/5:unlock` removed.** It existed only to clear the planning-guard lock. Native plan mode enforces read-only planning at the harness level, so `plan-guard.js` and `.5/.planning-active` are gone with it. Codex keeps a prose guard in its skill adapter, scoped to pre-approval.
- **`/5:discuss-feature` removed.** Use `/5:plan {name}` on an existing feature instead.
- **`state.json` reduced to six fields**: `feature`, `status`, `completedComponents`, `verification`, `startedAt`, `lastUpdated`. The execution graph is derived fresh each run and never persisted. Dropped: `steps`, `pendingComponents`, `baseline`, `latestCommandResults`, `latestCommitResults`, `recentFailures`, `verificationResults`, `eventLog`, `currentStep`, `totalSteps`, `ticket`.
- **`state-events.jsonl` is no longer written.** Nothing read it. Existing files are left on disk and ignored.
- **`templates/workflow/STATE.json` removed.**
- **CodeRabbit support dropped**: the `tools.coderabbit` and `reviewTool` config keys are gone and `/5:review` always reviews.

Finish any in-progress v2.x feature before upgrading. A feature mid-implementation under the old `state.json` will not resume — re-run `/5:implement {name}` to rebuild from `plan.md`.

**Affected files:**
- `src/commands/5/plan.md` (rewritten)
- `src/commands/5/review.md` (rewritten)
- `src/commands/5/implement.md` (modified)
- `src/commands/5/split.md` (modified)
- `src/commands/5/commit.md` (modified)
- `src/commands/5/configure.md` (modified)
- `src/commands/5/reconfigure.md` (modified)
- `src/commands/5/discuss-feature.md` (removed)
- `src/commands/5/unlock.md` (removed)
- `src/hooks/plan-guard.js` (removed)
- `src/templates/workflow/STATE.json` (removed)
- `src/agents/step-orchestrator-agent.md` (modified)
- `src/agents/verification-agent.md` (modified)
- `src/workflows/5-implement.js` (modified)
- `src/settings.json` (modified)
- `src/references/configure-tables.md` (modified)
- `bin/install.js` (modified)
- `.github/workflows/publish.yml` (modified)
- `test/verify-install-js.sh` (modified)
- `AGENTS.md`, `README.md`, `docs/workflow-guide.md` (modified)

---

## v3.0.0-beta-2

**Release Date:** 2026-08-14

> **Prerelease.** Published to the npm `beta` dist-tag. Install with `npx foifi@beta`. `npx foifi` and `/5:update` continue to serve the stable 2.1.0 line.

### Wrap Native Capabilities Instead of Reimplementing Them

foifi was built when Claude Code had no plan mode, no task tracking, and no review skill, so it carried hand-rolled equivalents. Those capabilities now exist and are better than the substitutes. v3.0 delegates to them and keeps only what foifi genuinely adds: the durable repo-local artifact, the ticket and config conventions, and the delegation strategy for large plans.

Net effect across the two commits in this beta: **-628 lines** of workflow prose and hook code.

**What's New**
- **`/5:plan` wraps native plan mode** (`src/commands/5/plan.md`): resolves the ticket and feature name, hands exploration, Q&A and the approval gate to `EnterPlanMode`, then persists the approved plan as `.5/features/{name}/plan.md` + `codebase-scan.md`. The `--github` / `--jira` lookup, folder convention, PLAN.md schema, and necessity gate stay. Codex keeps a prose fallback.
- **Approval now implies execution**: a **compact** plan (1-2 low-risk components) is implemented inline in the session that planned it — the warm context beats orchestration at that size — and writes its own `state.json`. **Full** plans hand off to `/5:implement`, where parallel waves and per-component model routing repay a fresh run.
- **`/5:review` wraps the built-in `code-review` skill** (`src/commands/5/review.md`): default effort `high`, overridable via `/5:review [low|medium|high|max]`. Findings are mapped onto the unchanged `REVIEW-FINDINGS.md` template, so everything downstream is untouched. Codex uses a condensed prose fallback.
- **`/5:plan {name}` is the refine entrypoint**, absorbing `/5:discuss-feature`.

**Improvements**
- **Deterministic resume** (`src/workflows/5-implement.js`, `src/agents/step-orchestrator-agent.md`): component names are now pinned verbatim to the plan's Component Checklist. The execution graph used to be persisted precisely because re-deriving it could rename components and break resume matching; fixing the cause lets resume match on `completedComponents` alone.
- **Prerelease-aware publishing** (`.github/workflows/publish.yml`): `npm publish` defaults to the `latest` dist-tag and does not special-case semver prereleases. Betas now derive `--tag beta`, mark the GitHub Release as a prerelease, and no longer push a version bump to `main`.
- **Leaner helpers**: `/5:split` 190 → 60 lines and `/5:commit` 112 → 40 lines, keeping the naming conventions and config-driven message logic.
- **Contract tests** (`test/verify-install-js.sh`): a Plan Mode Contract block with 11 assertions guards the wrap, the fallback, the refine mode, and the state shape.

### ⚠️ Breaking Changes

- **`/5:unlock` removed.** It existed only to clear the planning-guard lock. Native plan mode enforces read-only planning at the harness level, so `plan-guard.js` and `.5/.planning-active` are gone with it. Codex keeps a prose guard in its skill adapter, scoped to pre-approval.
- **`/5:discuss-feature` removed.** Use `/5:plan {name}` on an existing feature instead.
- **`state.json` reduced to six fields**: `feature`, `status`, `completedComponents`, `verification`, `startedAt`, `lastUpdated`. The execution graph is derived fresh each run and never persisted. Dropped: `steps`, `pendingComponents`, `baseline`, `latestCommandResults`, `latestCommitResults`, `recentFailures`, `verificationResults`, `eventLog`, `currentStep`, `totalSteps`, `ticket`.
- **`state-events.jsonl` is no longer written.** Nothing read it. Existing files are left on disk and ignored.
- **`templates/workflow/STATE.json` removed.**
- **CodeRabbit support dropped**: the `tools.coderabbit` and `reviewTool` config keys are gone and `/5:review` always reviews.

Finish any in-progress v2.x feature before upgrading. A feature mid-implementation under the old `state.json` will not resume — re-run `/5:implement {name}` to rebuild from `plan.md`.

**Affected files:**
- `src/commands/5/plan.md` (rewritten)
- `src/commands/5/review.md` (rewritten)
- `src/commands/5/implement.md` (modified)
- `src/commands/5/split.md` (modified)
- `src/commands/5/commit.md` (modified)
- `src/commands/5/configure.md` (modified)
- `src/commands/5/reconfigure.md` (modified)
- `src/commands/5/discuss-feature.md` (removed)
- `src/commands/5/unlock.md` (removed)
- `src/hooks/plan-guard.js` (removed)
- `src/templates/workflow/STATE.json` (removed)
- `src/agents/step-orchestrator-agent.md` (modified)
- `src/agents/verification-agent.md` (modified)
- `src/workflows/5-implement.js` (modified)
- `src/settings.json` (modified)
- `src/references/configure-tables.md` (modified)
- `bin/install.js` (modified)
- `.github/workflows/publish.yml` (modified)
- `test/verify-install-js.sh` (modified)
- `AGENTS.md`, `README.md`, `docs/workflow-guide.md` (modified)

---

## v2.1.0

**Release Date:** 2026-06-29

### Workflow-tool `/5:implement` with Parallel Waves

v2.1.0 modernizes `/5:implement` on Claude Code to run through the native Workflow tool when available, executing components in parallel waves with inline verification. The prose loop in `implement.md` remains the fallback for Claude Code and the only path for Codex, preserving full runtime parity.

**What's New**
- **Workflow orchestration** (`src/workflows/5-implement.js`): a new Workflow-tool script drives the implement loop — the orchestrator, executor, and verifier prompts are kept in sync with `src/agents/*-agent.md`. Components run in parallel waves and are verified inline.
- **Installer support** (`bin/install.js`): the new `src/workflows/` directory is tracked as a workflow-managed file and installed to `.claude/workflows/5-implement.js` for Claude Code.

**Improvements**
- **Verify-gating, retry, and resume** (`src/workflows/5-implement.js`, `src/commands/5/implement.md`, `src/agents/step-executor-agent.md`, `src/agents/verification-agent.md`): the Workflow path now gates on verification before completion, retries failed steps, and resumes cleanly from existing `state.json`.

**Affected files:**
- `src/workflows/5-implement.js` (new)
- `src/commands/5/implement.md` (modified)
- `src/agents/step-executor-agent.md` (modified)
- `src/agents/step-orchestrator-agent.md` (modified)
- `src/agents/verification-agent.md` (modified)
- `src/commands/5/plan.md` (modified)
- `bin/install.js` (modified)
- `AGENTS.md` (modified)
- `test/verify-install-js.sh` (modified)

---

## v2.0.6

**Release Date:** 2026-06-22

### Commit Command Improvements and Hardened PR Reply Flow

v2.0.6 tightens the `/5:commit` command and makes the PR review reply flow more reliable.

**Improvements**
- **Commit config injected at load time** (`src/commands/5/commit.md`): branch name, commit message pattern, ticket pattern, and extract-from-branch flag are now resolved via shell injections (`!` prefix) when the skill loads rather than being read at runtime. The `Read` tool is removed from the allowed-tools list for this command. The commit body now includes the reason for the change when it is known from chat history.
- **Hardened PR reply flow** (`src/commands/5/reply-pr-comments.md`, `src/commands/5/address-review-findings.md`): `reply-pr-comments` now guards against a missing or invalid `pr-comment-decisions.json` and returns an explicit failure instead of silently succeeding. A zero-decisions case is handled with a clear `POSTED: 0` result. `address-review-findings` enforces that the reply step must complete (or explicitly fail) before the command produces final output — silent omission is now a protocol violation.
- **PR replies section in review summary** (`src/templates/workflow/REVIEW-SUMMARY.md`): the review summary template gains a PR Comment Replies block tracking posted, failed, skipped, and error counts.

**Affected files:**
- `src/commands/5/commit.md` (modified)
- `src/commands/5/reply-pr-comments.md` (modified)
- `src/commands/5/address-review-findings.md` (modified)
- `src/templates/workflow/REVIEW-SUMMARY.md` (modified)
- `test/verify-install-js.sh` (modified)

---

## v2.0.5

**Release Date:** 2026-06-19

### CONVENTIONS.md, Architecture Skills Column, and Minimalism Hierarchy

v2.0.5 adds generated coding conventions to the configure/reconfigure workflow, links architectural layers to their project-specific skills, and embeds a minimalism decision hierarchy into workflow guidance.

**What's New**
- **CONVENTIONS.md generation** (`src/templates/CONVENTIONS.md`, `src/skills/configure-docs-index/SKILL.md`): configure and reconfigure now generate `.5/CONVENTIONS.md` with a strict default convention set (typing, code structure, naming, error handling, testing, documentation) plus project-specific findings derived from codebase analysis. A new step 2n in `/5:configure` lets users opt in (default: yes). AGENTS.md gains a `{CONVENTIONS_REFERENCE}` placeholder pointing agents to the file.
- **Skills column in architecture table** (`src/templates/ARCHITECTURE.md`): the Layers & Data Flow table now includes a Skills column linking each layer to its corresponding project-specific `create-*` skills (e.g., `/controller`, `/service`).
- **Minimalism decision hierarchy** (`src/templates/AGENTS.md`): the Simplicity First section now includes a step-by-step decision hierarchy agents walk before writing code — stops at the first step that solves the problem, from YAGNI through standard library, platform feature, existing dependency, single expression, and finally minimum viable implementation.

**Affected files:**
- `src/templates/CONVENTIONS.md` (new)
- `src/templates/ARCHITECTURE.md` (modified)
- `src/templates/AGENTS.md` (modified)
- `src/commands/5/configure.md` (modified)
- `src/commands/5/reconfigure.md` (modified)
- `src/skills/configure-docs-index/SKILL.md` (modified)
- `src/references/configure-tables.md` (modified)
- `bin/install.js` (modified)

---

## v2.0.4

**Release Date:** 2026-06-12

### Commit Command, Reconfigure Fix, and Statusline Cleanup

v2.0.4 ships the new `/5:commit` command for guided conventional commits, fixes the reconfigure reminder that was silently skipping pre-existing projects, and removes the stale off-peak indicator from the statusline.

**What's New**
- New `/5:commit [short-description]` command (`src/commands/5/commit.md`): generates a commit message following `git.commitMessage.pattern` from project config, stages changes, and creates the commit — works for both Claude Code and Codex via `$5-commit`

**Bug Fixes**
- Reconfigure reminder (`src/hooks/check-reconfig.js`) no longer silently skips projects configured before the `configuredAt` field was introduced; falls back to `config.json` mtime as a proxy and backfills the field during updates

**Improvements**
- Off-peak indicator removed from the statusline (`src/hooks/statusline.js`); the feature was unused and added unnecessary noise

**Affected files:**
- `src/commands/5/commit.md` (new)
- `src/hooks/check-reconfig.js` (modified)
- `src/hooks/statusline.js` (modified)
- `bin/install.js` (modified)
- `src/templates/AGENTS.md` (modified)
- `src/commands/5/configure.md` (modified)
- `src/skills/configure-docs-index/SKILL.md` (modified)
- `docs/workflow-guide.md` (modified)
- `AGENTS.md` (modified)
- `README.md` (modified)
- `test/test-update-system.sh` (modified)

---

## v2.0.3

**Release Date:** 2026-06-05

### Mandatory Post-Fix Verification in address-review-findings

v2.0.3 tightens the `/5:address-review-findings` command so that build, test, e2e, and lint commands always run after applying review fixes — and the command cannot claim success until every available category passes.

**Bug Fixes**
- Post-fix verification is now mandatory: all four categories (build, tests, e2e, lint) are run after fixes are applied; no category is silently skipped just because another category passed
- The command no longer allows marking review findings as fully addressed unless every discovered verification command passes or is explicitly skipped because no command exists

**Improvements**
- Verification results are stored compactly in the result summary: command, status (`passed`/`failed`/`skipped`), and a one-line reason per category
- `REVIEW-SUMMARY.md` template gains a dedicated **Post-Fix Verification** section listing build, tests, e2e, and lint outcomes

**Affected files:**
- `src/commands/5/address-review-findings.md` (modified)
- `src/templates/workflow/REVIEW-SUMMARY.md` (modified)

---

## v2.0.2

**Release Date:** 2026-06-01

### use-index Skill and Index-Aware Commands

v2.0.2 introduces the `use-index` skill — a reusable step-by-step guide for navigating the `.5/index/` codebase index — and wires it into the `plan`, `discuss-feature`, and `analyze-feature` commands so they all use a consistent, freshness-aware index lookup instead of duplicating inline instructions.

**What's New**
- New `use-index` skill (`src/skills/use-index/SKILL.md`): checks index existence, reads the manifest, validates freshness (rebuilds if stale), maps files by task, and gracefully falls back to Glob/Grep when the index is missing
- Skill registered in `getWorkflowManagedFiles()` so it installs for both Claude Code and Codex

**Improvements**
- `plan.md`: Explore agent prompt now reads the `use-index` skill directly instead of carrying verbose inline instructions; stale index is rebuilt before spawning the agent
- `discuss-feature.md`: verbose inline index-shortcut block replaced with a single `use-index` skill invocation
- `analyze-feature.md`: delegates to the `use-index` skill, falling back only when the index is missing
- `AGENTS.md` template: Codebase Index and Index Freshness sections merged and updated with a `use-index` skill reference

**Affected files:**
- `src/skills/use-index/SKILL.md` (new)
- `bin/install.js` (modified)
- `src/commands/5/plan.md` (modified)
- `src/commands/5/discuss-feature.md` (modified)
- `src/commands/5/analyze-feature.md` (modified)
- `src/templates/AGENTS.md` (modified)

---

## v2.0.1

**Release Date:** 2026-05-17

### Generated Skill Fixes and Codex Parity

v2.0.1 fixes a skill-looping bug introduced in v2.0.0, renames generated pattern skills to cleaner bare names, and closes a gap where Codex users never saw update or migration notices.

**Bug Fixes**
- Removed `context: fork` from generated and internal skill frontmatter — skills were re-invoking themselves in the forked context, causing infinite loops
- Auto-migration strips `context: fork` from already-installed skills on the next `npx foifi --upgrade`, so projects don't need a manual reconfigure

**Improvements**
- Generated pattern skills are now named after the pattern itself (e.g. `dto`, `service`, `component`) instead of `create-dto`, `create-service` — they handle both creating and updating; existing `create-*` directories are renamed automatically on upgrade
- Codex skill adapter preamble now checks `.5/.update-cache.json` and `.5/.migration-v2` at startup and prints a one-line notice, matching what the Claude Code statusline already showed
- v1→v2 migration notice added to the Claude Code statusline (red `⚠ v1→v2: /5:reconfigure`) until the user runs `/5:reconfigure`; cleared alongside `.reconfig-reminder` on completion
- `performCodexUpdate` now applies the skill rename migration and major-version migration flag, keeping Claude Code and Codex upgrade paths in sync
- AGENTS.md updated with the runtime parity rules table, generated skill naming conventions, and the rule that upgrade migrations must be added to both `performUpdate` and `performCodexUpdate`
- Removed `npm deprecate` step from the publish workflow (requires a classic token; must be run manually)

**Affected files:**
- `bin/install.js` (modified)
- `src/hooks/statusline.js` (modified)
- `src/skills/configure-skills/SKILL.md` (modified)
- `src/skills/configure-docs-index/SKILL.md` (modified)
- `AGENTS.md` (modified)
- `README.md` (modified)
- `.github/workflows/publish.yml` (modified)

---

## v2.0.0

**Release Date:** 2026-05-17

### Three-Phase Workflow, foifi Package, and Beta Additions

v2.0.0 is a hard-cut major release that replaces the legacy multi-command flow with a clean three-phase workflow (`/5:plan` → `/5:implement` → `/5:review`), ships the package under the new `foifi` npm name, and incorporates all improvements developed during the beta cycle.

**Breaking changes**
- Removed old commands: `plan-feature`, `plan-implementation`, `implement-feature`, `verify`, `verify-implementation`, `review-code`, and `quick-implement`
- Removed `feature.md`; the single planning artifact is now `plan.md`
- Removed `component-executor.md`; execution now uses `step-executor-agent.md`
- Removed `FEATURE-SPEC.md`
- Removed `VERIFICATION-REPORT.md` and generated `verification.md` reports
- Package renamed from `foif` to `foifi` — reinstall via `npx foifi install`
- v1 in-progress features should be finished on v1.9.5 before upgrading

**What's new**
- `/5:plan` writes `plan.md` and `codebase-scan.md`; `/5:implement` derives `state.json` and executes; `/5:review` produces structured findings
- `step-orchestrator-agent` derives `state.json` from a clean human `plan.md`
- `verification-agent` runs from `/5:implement` and records concise verification status directly in `state.json`
- `/5:split` splits an existing `plan.md` into smaller linked plans when scope grows
- `/5:analyze-feature`, `/5:apply-review-findings`, `/5:reply-pr-comments`, `/5:triage-pr-comments` helper commands added
- `bin/sync-agents.js` is now packaged and installed alongside `bin/install.js`
- AGENTS guidance template extracted to `src/templates/AGENTS.md` for consistent project onboarding
- Workflow event log schema defined; history moves from state fields to structured event log
- Compact `PLAN-COMPACT.md` template for smaller features reduces unnecessary tokens
- Auto-commit step added to the implementation workflow
- Risk-based review context in `/5:review` for more targeted findings
- Semver prerelease version comparison fixed so beta versions sort correctly
- `plan-guard.js` now allows only `.planning-active`, `codebase-scan.md`, and `plan.md` during planning

**Improvements**
- Planning consumes fewer tokens because humans no longer fill mechanical columns such as model, step, pattern file, and verify command
- Implementation is more reliable because those details are derived once into `state.json`
- Review addressing is now interactive — findings are confirmed before being applied
- Codex token budgets set for all workflow commands
- PR review comment analysis compacted for lower context cost
- Installer manifest verification strengthened; user edits preserved during review roundtrip
- Codex configure setup guidance fixed
- `sourceFile` handling added for file rename operations

**Affected files:**
- `bin/install.js` (modified)
- `bin/sync-agents.js` (new)
- `src/commands/5/plan.md` (new)
- `src/commands/5/implement.md` (new)
- `src/commands/5/review.md` (new)
- `src/commands/5/split.md` (new)
- `src/commands/5/analyze-feature.md` (new)
- `src/commands/5/apply-review-findings.md` (new)
- `src/commands/5/reply-pr-comments.md` (new)
- `src/commands/5/triage-pr-comments.md` (new)
- `src/commands/5/eject.md` (new)
- `src/commands/5/synchronize-agents.md` (new)
- `src/commands/5/plan-feature.md` (removed)
- `src/commands/5/plan-implementation.md` (removed)
- `src/commands/5/implement-feature.md` (removed)
- `src/commands/5/quick-implement.md` (removed)
- `src/commands/5/review-code.md` (removed)
- `src/commands/5/verify-implementation.md` (removed)
- `src/agents/step-orchestrator-agent.md` (new)
- `src/agents/step-executor-agent.md` (new)
- `src/agents/verification-agent.md` (new)
- `src/agents/component-executor.md` (removed)
- `src/templates/AGENTS.md` (new)
- `src/templates/workflow/PLAN-COMPACT.md` (new)
- `src/templates/workflow/FEATURE-SPEC.md` (removed)
- `src/templates/workflow/VERIFICATION-REPORT.md` (removed)
- `src/hooks/plan-guard.js` (modified)
- `src/hooks/statusline.js` (modified)
- `src/hooks/check-updates.js` (modified)
- `.github/workflows/publish.yml` (modified)
- `AGENTS.md` (new)
- `CLAUDE.md` (modified)

---

## v1.9.5

**Release Date:** 2026-04-27

### Ticket Auto-Fetch and Shell Injection for Static Context

Adds `--github` and `--jira` flags to `/5:plan-feature` for automatic ticket description fetching, and replaces mid-command Bash tool calls with shell injection (`!`) for static context values.

**What's New**
- **`/5:plan-feature --github`**: Detects the current branch name, extracts the issue number, and fetches the GitHub Issue description via `gh` CLI before the planning Q&A
- **`/5:plan-feature --jira`**: Detects the current branch name, extracts the ticket ID, and fetches the Jira issue description via Atlassian MCP before the planning Q&A

**Improvements**
- **Shell injection for static context**: Replaces Bash tool calls for branch name, CodeRabbit status, and commit hash with `!` shell injection in `quick-implement`, `review-code`, and `configure`. Reduces tool call overhead for values known at command start

**Affected files:**
- `src/commands/5/plan-feature.md` (modified)
- `src/commands/5/quick-implement.md` (modified)
- `src/commands/5/review-code.md` (modified)
- `src/commands/5/configure.md` (modified)

---


## v1.9.4

**Release Date:** 2026-04-26

### Rename Task Tool to Agent

Renames the `Task` tool to `Agent` across all commands, guards, hooks, and the Codex adapter to align with the updated Claude Code tool naming.

**Changes**
- All workflow commands (`plan-feature`, `plan-implementation`, `implement-feature`, `quick-implement`, `reconfigure`, `review-code`, `address-review-findings`, `verify-implementation`, `discuss-feature`) updated to reference `Agent` instead of `Task`
- `plan-guard.js` updated to intercept `Agent` tool calls (was `Task`-only)
- `settings.json` hook matchers updated to include `Agent` alongside `Task`
- `sync-agents.js` Codex adapter mapping updated to use `Agent`
- Fixed redundant phrasing "Agent agents" in `plan-feature.md`

**Affected files:**
- `src/commands/5/*.md` (modified)
- `src/hooks/plan-guard.js` (modified)
- `src/settings.json` (modified)
- `bin/sync-agents.js` (modified)

---


## v1.9.3

**Release Date:** 2026-04-17

### Improved PR Review Comment Handling in address-review-findings

Overhauls the per-comment decision flow in `/5:address-review-findings` for clearer, more accurate reply generation and summary reporting.

**Improvements**
- **Per-comment decision flow**: Each PR comment is now presented individually with an AI recommendation (address/defer/decline/discuss). The user decides fix/won't fix/wait per comment with an optional note before any actions are taken
- **Accurate reply templates**: Step 6 now uses explicit template selection logic so implementers know when to use the auto-duplicate template vs the user-chosen won't-fix template. Reply text reflects the actual local action taken (`[FIX]`/`[SKIP]`/`[MANUAL]`) instead of always claiming "fix applied"
- **Cleaner decisions summary**: Removed the ambiguous "{N} manual" count from the User Decisions header; the per-decision breakdown already covers all categories

**Affected files:**
- `src/commands/5/address-review-findings.md` (modified)

---


## v1.9.2

**Release Date:** 2026-04-09

### New Commands for Codebase Analysis and Agent Synchronization

Adds two new commands — `/5:analyze-feature` for generating structured codebase documentation and `/5:synchronize-agents` for bidirectional sync between Claude Code and Codex runtimes — along with a more flexible feature spec format.

**What's New**
- **`/5:analyze-feature`**: New command that spawns Explore agents to read the codebase and produces a comprehensive analysis document (with mermaid diagrams) for any feature, dataflow, or domain concept. Output saved to `.5/analysis/`
- **`/5:synchronize-agents`**: New command backed by `bin/sync-agents.js` that synchronizes user-generated content (skills, commands, agents, rules) between Claude Code and Codex runtimes with appropriate format conversion

**Improvements**
- **Narrative feature spec format**: Feature spec template replaces rigid `Requirements / Problem Statement / Affected Components` sections with a more natural `Overview / What Changes (by logical concern)` structure. Existing classes, entity field tables, and pattern references are now allowed while code and pseudo-code remain prohibited

**Affected files:**
- `src/commands/5/analyze-feature.md` (new)
- `src/commands/5/synchronize-agents.md` (new)
- `bin/sync-agents.js` (new)
- `bin/install.js` (modified)
- `src/commands/5/plan-feature.md` (modified)
- `src/commands/5/plan-implementation.md` (modified)
- `src/templates/workflow/FEATURE-SPEC.md` (modified)
- `README.md` (modified)

---


## v1.9.1

**Release Date:** 2026-04-06

### Index-Aware Explore Agents and Per-Runtime Version Tracking

Reduces redundant codebase scanning by having explore agents consult `.5/index/` first, and improves multi-runtime installs with per-runtime version and manifest tracking.

**Improvements**
- **Index-aware explore agents**: `plan-feature`, `plan-implementation`, `implement-feature`, `discuss-feature`, and `quick-implement` now check `.5/index/` files for structural overview before falling back to broad Glob/Grep scans. Agents report when the index is missing or outdated so users know to run `rebuild-index.sh` or `/5:reconfigure`
- **Per-runtime version tracking**: `install.js` now tracks versions and manifests separately per runtime (Claude Code, Codex, etc.), preserving state across multiple runtimes in `version.json`. Adds `updateOtherRuntime` for silent secondary-runtime updates and improves runtime detection logic

**Affected files:**
- `src/commands/5/plan-feature.md` (modified)
- `src/commands/5/plan-implementation.md` (modified)
- `src/commands/5/implement-feature.md` (modified)
- `src/commands/5/discuss-feature.md` (modified)
- `src/commands/5/quick-implement.md` (modified)
- `bin/install.js` (modified)

---


## v1.9.0

**Release Date:** 2026-04-05

### Improved Planning Phases and Multi-Provider Compatibility

Overhauls both planning phases for more natural, adaptive conversations and adds AGENTS.md as the provider-agnostic instructions file alongside CLAUDE.md.

**What's New**
- **AGENTS.md migration**: Instructions are now written to `AGENTS.md` (provider-agnostic), with `CLAUDE.md` becoming a thin shim containing only `@AGENTS.md`. Works with Claude Code, Codex, and other AI coding tools
- **Adaptive feature planning**: `plan-feature` replaces the rigid 5-question minimum interview with a conversational approach — the agent proposes its understanding first, then discusses naturally until spec clarity is reached
- **Mermaid diagram support**: Feature spec template now supports mermaid diagrams for visualizing architecture and flows
- **Live context detection**: `plan-implementation` detects when Phase 1 context is still active and skips redundant file loading, codebase scanning, and questions — making `/clear` between Phase 1→2 optional
- **Scoped implementation notes**: Plan notes now use `[global]`, `[Step N]`, and `[component-name]` prefixes so agents only see relevant guidance
- **Explicit dependency tracking**: New `Depends On` column in the plan table with pre-step validation that dependency components completed successfully

**Improvements**
- **Strict agent-only orchestration**: The orchestrator never edits code directly, always spawns agents — even for small fixes
- **Auto-upgrade model on retry**: Failed components automatically retry with a higher model tier (simple→sonnet, moderate→sonnet)
- **Conditional technical questions**: Phase 2 asks technical questions only when genuine ambiguity exists (max 2), not by default
- **Review tool renamed**: `reviewTool: "claude"` renamed to `"native"` for multi-provider compatibility

**Bug Fixes**
- **discuss-feature**: Fixed to use Decisions section format instead of Q&A
- **configure-project legacy cleanup**: Fixed `unlinkSync` on directories (now uses proper directory removal)
- **install.js managed file list**: Added `configure-project` to skills list for upgrade detection

**Affected files:**
- `src/commands/5/plan-feature.md` (modified)
- `src/commands/5/plan-implementation.md` (modified)
- `src/commands/5/implement-feature.md` (modified)
- `src/commands/5/configure.md` (modified)
- `src/commands/5/reconfigure.md` (modified)
- `src/commands/5/discuss-feature.md` (modified)
- `src/commands/5/review-code.md` (modified)
- `src/templates/workflow/FEATURE-SPEC.md` (modified)
- `src/templates/workflow/PLAN.md` (modified)
- `src/skills/configure-docs-index/SKILL.md` (modified)
- `src/skills/configure-skills/SKILL.md` (modified)
- `src/skills/generate-readme/SKILL.md` (modified)
- `src/skills/generate-readme/TEMPLATE.md` (modified)
- `bin/install.js` (modified)

---


## v1.8.9

**Release Date:** 2026-04-02

### Fix Upgrade Installation for New Configure Skills

Fixes the installer manifest so upgrading existing projects correctly installs the new split configure skills.

**Bug Fixes**
- **Upgrade-managed skill list**: `bin/install.js` now treats `configure-docs-index` and `configure-skills` as workflow-managed skills, so `--upgrade` installs them into existing Claude and Codex workflow setups
- **Legacy skill cleanup**: The old `configure-project` skill directory is now included in the legacy cleanup list so stale installs can be cleaned up on upgrade

**Affected files:**
- `bin/install.js` (modified)

---


## v1.8.8

**Release Date:** 2026-04-02

### Split Configure Skills and Rebuildable Codebase Index

Splits the configuration generation logic into dedicated skills and adds a rebuildable codebase index flow that configure/reconfigure can generate and refresh for any project.

**What's New**
- **Rebuildable codebase index**: Configure now plans a generated `.5/index/` workspace containing a repo-local `rebuild-index.sh`, multiple focused Markdown index files, and a manifest file for quick AI/project context loading
- **Index freshness guidance**: Generated `CLAUDE.md` instructions now require the index to be regenerated by rerunning the script when the index is older than one day
- **Dedicated docs/index skill**: Added `configure-docs-index` to own `.5/*.md` documentation, `.5/index/*`, and `CLAUDE.md`

**Improvements**
- **Split configure skill responsibilities**: The old all-in-one configure skill is now split so `configure-skills` owns `create-*`, `run-*`, and workflow-generated rules, while `configure-docs-index` owns documentation and indexing
- **Leaner configure prompts**: `configure.md` and `reconfigure.md` now keep the command-level contract concise and delegate detailed index-generation behavior to the dedicated skill
- **Explicit requirement-to-skill mapping**: The generated CONFIGURE feature spec now states which skill handles documentation/indexing versus skills/rules generation, reducing ambiguity during planning and implementation

**Affected files:**
- `src/commands/5/configure.md` (modified)
- `src/commands/5/reconfigure.md` (modified)
- `src/skills/configure-docs-index/SKILL.md` (new)
- `src/skills/configure-skills/SKILL.md` (modified/renamed from `configure-project`)
- `README.md` (modified)
- `CLAUDE.md` (modified)

---


## v1.8.7

**Release Date:** 2026-03-27

### Eject Command, Statusline Enhancements, and Leaner Skills

Adds a destructive eject command to fully decouple projects from the update mechanism, enriches the statusline with cost and usage tracking, and removes generic build/test skills in favour of per-project generation.

**What's New**
- **Eject command** (`/5:eject`): Permanently removes all update infrastructure (hooks, version tracking, update command) from a project, giving teams full ownership of workflow files without ongoing update checks
- **Statusline branch display**: Current git branch is now shown in the status line for quick orientation
- **Statusline cost and usage tracking**: Running session cost, 5-hour usage percentage, and the next usage-reset time are now displayed in the status line
- **Off-peak rocket indicator**: A rocket indicator appears in the status line during off-peak API hours

**Improvements**
- **Removed generic build and run-tests skills**: `build-project` and `run-tests` are no longer shipped as generic skills — they are generated per-project during `/5:configure`, tailored to the actual build system and test runner in use
- **Consolidated configure documentation**: Configure-related reference material reduced from 7 files to 3, cutting noise and making the configure flow easier to follow

**Affected files:**
- `src/commands/5/eject.md` (new)
- `src/hooks/statusline.js` (modified)
- `src/skills/build-project/SKILL.md` (removed)
- `src/skills/run-tests/SKILL.md` (removed)
- `src/commands/5/configure.md` (modified)
- `src/commands/5/reconfigure.md` (modified)
- `src/skills/configure-project/SKILL.md` (modified)
- `bin/install.js` (modified)
- `README.md` (modified)

---

## v1.8.6

**Release Date:** 2026-03-23

### Phase Boundary Enforcement and CLAUDE.md Workflow Rules

Strengthens guardrails that prevent plan-feature from leaking into implementation planning, and adds persistent workflow rules to the generated CLAUDE.md.

**Bug Fixes**
- **Plan-feature phase containment**: Added explicit constraints in the plan-feature command against creating implementation plans, offering to continue into Phase 2, or suggesting next phases — prevents the LLM from jumping into Phase 2 territory mid-command
- **Plan-guard file whitelist**: During Phase 1 (plan-feature), only `.planning-active`, `codebase-scan.md`, and `feature.md` are writable; attempts to create `plan.md` or other implementation artifacts are blocked

**Improvements**
- **Workflow rules in CLAUDE.md**: Configure and reconfigure now include a "Workflow Rules" section in the generated `CLAUDE.md`, instructing the LLM to follow `/5:` command instructions exactly, not skip steps or combine phases, and only create artifacts belonging to the current phase — provides persistent context-level reinforcement against phase breakout

**Affected files:**
- `src/commands/5/plan-feature.md` (modified)
- `src/hooks/plan-guard.js` (modified)
- `src/commands/5/configure.md` (modified)
- `src/skills/configure-project/SKILL.md` (modified)

---

## v1.8.5

**Release Date:** 2026-03-23

### Scoped Rules Generation

Adds support for generating `.claude/rules/` files during configuration — scoped instruction files that automatically load when Claude works with matching file types.

**What's New**
- **Rules generation**: Configure and reconfigure now offer to generate `.claude/rules/` files with project-specific conventions derived from codebase analysis
- **File-type scoping**: Rules use `paths:` frontmatter so they only load when editing relevant files (e.g., testing rules for test files, API rules for controller files)
- **Four rule categories**: `code-style.md`, `testing.md`, `api-patterns.md`, and `dependencies.md` — each generated only when matching patterns are detected

**Improvements**
- **Reconfigure rules support**: Reconfigure detects existing rules, identifies stale ones, and offers to create/refresh/remove as needed
- **Config schema updated**: Added `rules.generate` field to `.5/config.json`
- **Concise directives**: Rules are 15-40 lines of actionable directives, not documentation — documentation stays in `.5/*.md` files

**Affected files:**
- `src/commands/5/configure.md` (modified)
- `src/commands/5/reconfigure.md` (modified)
- `src/skills/configure-project/SKILL.md` (modified)
- `src/references/configure-tables.md` (modified)

---

## v1.8.4

**Release Date:** 2026-03-20

### Explore Caching, Deep Work Enforcement, and Implementation Reliability

Reduces redundant codebase scans across phases, strengthens planning guardrails, and adds regression detection and dependency verification to implementation.

**What's New**
- **Explore caching**: Phase 1 now saves codebase scan results to `codebase-scan.md`. Phase 2 reuses the cache instead of re-scanning, saving significant tokens and time
- **Decision propagation**: Feature specs now tag Q&A answers as `[DECIDED]`, `[FLEXIBLE]`, or `[DEFERRED]`. Phase 2 honors decided items exactly, exercises discretion on flexible ones, and excludes deferred items from the plan
- **Pattern File & Verify columns**: Plan table expanded from 6 to 8 columns — each component now specifies an existing file to read before implementing and a concrete verification command
- **Regression baseline**: Phase 3 runs build/tests before implementation starts, then classifies post-implementation failures as regressions vs. pre-existing
- **Pre-step dependency check**: Before executing each step, the orchestrator verifies prior steps' output files still exist on disk, preventing cascading failures
- **Quick-implement scope gate**: Blocks tasks that exceed 5 files or 3 modules, redirecting to the full workflow

**Improvements**
- **Context budget rules**: Orchestrator now follows strict rules to keep context lean — never reads source files directly, discards full agent output after parsing RESULT blocks
- **Bash blocked in planning**: Plan-guard hook now intercepts file-writing Bash commands (`cat >`, `echo >`, `sed -i`, etc.) that would bypass Write/Edit guards
- **Stronger role checks**: Added `ROLE CHECK` callouts at each planning step to prevent premature implementation
- **Escalating block messages**: Plan-guard now references the specific planning phase and directs back to the Progress Checklist on repeated violations
- **Executor improvements**: Component executor now reads pattern files before writing code, runs verify commands after implementation, reports deviations, and has a 3-attempt auto-fix limit
- **Progress checklists**: Re-added to planning commands for step tracking

**Affected files:**
- `src/commands/5/plan-feature.md` (modified)
- `src/commands/5/plan-implementation.md` (modified)
- `src/commands/5/implement-feature.md` (modified)
- `src/commands/5/quick-implement.md` (modified)
- `src/agents/component-executor.md` (modified)
- `src/hooks/plan-guard.js` (modified)
- `src/settings.json` (modified)
- `src/templates/workflow/FEATURE-SPEC.md` (modified)
- `src/templates/workflow/PLAN.md` (modified)

---

## v1.8.3

**Release Date:** 2026-03-17

### Remove disable-model-invocation from All Commands

Removes the `disable-model-invocation: true` frontmatter property from all 12 workflow commands, allowing model invocation during command execution.

**Affected files:**
- All 12 command files in `src/commands/5/`

---

## v1.8.2

**Release Date:** 2026-03-15

### Orphaned File Cleanup

Automatically removes files from previous versions that are no longer part of the package, keeping user projects clean after updates.

**Improvements**
- **File manifest tracking**: Fresh installs and updates now save a manifest of installed files in `.5/version.json`, enabling precise orphan detection on future updates
- **Manifest-based cleanup**: On update, diffs the old manifest against the current one and deletes files/directories that are no longer managed
- **Legacy upgrade support**: For upgrades from versions without a manifest, a static list of 8 known removed agent files is cleaned up automatically
- **Thorough uninstall**: Uninstall now also removes legacy orphaned files, not just currently managed ones

**Affected files:**
- `bin/install.js` (modified)

---

## v1.8.1

**Release Date:** 2026-03-15

### Streamlined Planning Commands

Inlines agent content directly into planning commands, improves plan-implementation with better test tier guidance and config awareness, and removes task tracking overhead from the planning phases.

**Improvements**
- **Inlined planning agents**: Removed separate `feature-planner.md` and `implementation-planner.md` agent files — their content is now embedded directly in `plan-feature` and `plan-implementation` commands, reducing indirection and improving maintainability
- **Deferred ticket extraction**: `plan-feature` no longer prompts for ticket confirmation — it silently extracts the ticket ID from the git branch when writing the spec, keeping the Q&A flow uninterrupted
- **Three-tier test planning**: `plan-implementation` now detects and plans for unit, integration, and e2e tests based on what frameworks the explore agent finds in the project, instead of only planning unit tests
- **Config-aware planning**: `plan-implementation` reads `.5/config.json` for build/test commands and project type, passing them to the explore agent and using them in the Verification section
- **Plans-as-prompts guidance**: Added explicit documentation that plan.md is interpolated into agent prompts — descriptions should be action-oriented instructions, not passive documentation
- **Complexity rubric**: Added structured rubric with decision heuristic for assigning simple/moderate/complex to components
- **Plan template updated**: `PLAN.md` template now includes `spec` frontmatter field, testing strategy section, and integration/e2e test rows
- **Removed task tracking**: Planning phases no longer use Task-based progress tracking, reducing overhead

**Affected files:**
- `src/agents/feature-planner.md` (removed)
- `src/agents/implementation-planner.md` (removed)
- `src/commands/5/plan-feature.md` (modified)
- `src/commands/5/plan-implementation.md` (modified)
- `src/templates/workflow/PLAN.md` (modified)
- `bin/install.js` (modified)

---

## v1.8.0

**Release Date:** 2026-03-14

### Skill-Creator Plugin, Command Guardrails, and Token Optimization

Integrates the skill-creator plugin for higher-quality project skill generation, adds structured role blocks to all commands for stronger behavioral guardrails, and significantly reduces token usage through redundancy removal and reference extraction.

**What's New**
- **Skill-creator plugin support**: `/5:configure` and `/5:reconfigure` now detect the `skill-creator` MCP plugin (`create-skill`/`scaffold-skill` tools), offer one-command installation if not present, and record availability in `config.json` under `tools.skillCreator.available`. When available, the `configure-project` skill uses its tools instead of template-based generation for higher-quality output
- **References directory**: Large static content (detection tables, config schema) extracted from `configure.md` into `src/references/configure-tables.md`, loaded at runtime via `context` frontmatter — keeps command files focused on logic
- **Explicit model declarations**: All commands now declare their intended model (`opus`, `sonnet`, or `haiku`) in frontmatter, making model selection explicit rather than implicit

**Improvements**
- Role constraint blocks (`<role>` tags with identity, scope, and behavioral rules) added to all commands that lacked them: `configure`, `discuss-feature`, `implement-feature`, `quick-implement`, `reconfigure`, `update`, `verify-implementation`. Planning commands (`plan-feature`, `plan-implementation`) received expanded role blocks with additional inline constraints
- Removed redundant `Instructions Summary` sections from `implement-feature` and `quick-implement`
- Consolidated 4 repeated `MANDATORY VERIFICATION` blocks into single-rule shorthand markers
- Removed `Example Workflow` sections from `plan-feature`, `plan-implementation`, `discuss-feature`
- Removed `TaskCreate` 8-task checklist overhead from `plan-feature`
- Trimmed duplicate constraint expressions (DO NOT lists, repeated no-code rules, question templates) across planning commands
- Net token reduction of ~170 lines across commands while preserving all functionality
- `bin/install.js` updated to handle `references/` directory in managed files and selective updates
- Frontmatter field ordering standardized across all commands

**Affected files:**
- `src/references/configure-tables.md` (new)
- `src/commands/5/configure.md` (modified)
- `src/commands/5/discuss-feature.md` (modified)
- `src/commands/5/implement-feature.md` (modified)
- `src/commands/5/plan-feature.md` (modified)
- `src/commands/5/plan-implementation.md` (modified)
- `src/commands/5/quick-implement.md` (modified)
- `src/commands/5/reconfigure.md` (modified)
- `src/commands/5/review-code.md` (modified)
- `src/commands/5/address-review-findings.md` (modified)
- `src/commands/5/update.md` (modified)
- `src/commands/5/unlock.md` (modified)
- `src/commands/5/verify-implementation.md` (modified)
- `src/skills/configure-project/SKILL.md` (modified)
- `bin/install.js` (modified)
- `CLAUDE.md` (modified)

---

## v1.7.2

**Release Date:** 2026-03-02

### Block EnterPlanMode During Workflow Planning Phases

Prevents Claude Code's built-in `EnterPlanMode` tool from being invoked during dev-workflow planning commands, eliminating interference between the built-in plan mode and the workflow's own structured planning process.

**Bug Fixes**
- `plan-guard.js` hook now intercepts and blocks `EnterPlanMode` calls when a planning phase is active, returning a clear redirect message instructing the agent to continue with its workflow artifact instead
- Escalating warning messages are surfaced after repeated blocked attempts (3+ blocks), matching the existing escalation behavior for other blocked tools
- `feature-planner` and `implementation-planner` agent instructions now include an explicit constraint (`NEVER call EnterPlanMode`) as a first-line defense before the hook fires
- `settings.json` hook matcher updated from `Task|Write|Edit` to `Task|Write|Edit|EnterPlanMode` so the `plan-guard.js` hook is triggered for the new tool

**Affected files:**
- `src/hooks/plan-guard.js` (modified)
- `src/agents/feature-planner.md` (modified)
- `src/agents/implementation-planner.md` (modified)
- `src/settings.json` (modified)

---

## v1.7.1

**Release Date:** 2026-03-02

### Version Tracking Cleanup and Update Cache Isolation

Cleans up the internal `version.json` schema and moves the update availability cache to a separate gitignored file, eliminating noisy git diffs caused by the check-updates hook writing to a tracked file.

**Improvements**
- `latestAvailableVersion` is now stored in `.5/.update-cache.json` (gitignored) instead of `version.json`, so the check-updates hook no longer causes uncommitted changes in users' repos
- Removed the redundant `installedVersion` field from `version.json`; `packageVersion` is now the single source of truth for the installed version
- `ensureDotFiveGitignore()` function added to `bin/install.js` to create and maintain `.5/.gitignore` on fresh install and upgrade, automatically adding `.update-cache.json` to it
- `performUpdate()` now reconstructs `version.json` from known fields only, automatically pruning legacy or stale properties from older installs
- `check-updates.js` and `statusline.js` hooks updated to read/write `latestAvailableVersion` from the new cache file

**Affected files:**
- `bin/install.js` (modified)
- `src/hooks/check-updates.js` (modified)
- `src/hooks/statusline.js` (modified)
- `test/test-check-updates-hook.sh` (modified)
- `test/test-update-system.sh` (modified)

---

## v1.7.0

**Release Date:** 2026-02-28

### Dedicated Fix Application Command and Enforced Test Coverage

Introduces `/5:address-review-findings` as a dedicated command for applying code review fixes (splitting it out of `/5:review-code`), and enforces test coverage requirements throughout the planning, implementation, and verification phases.

**What's New**
- New `/5:address-review-findings` command handles all fix application after a review — reads annotated `review-findings-*.md` files, applies `[FIX]` items, and supports a `--github` flag to fetch and address GitHub PR review comments directly
- `/5:review-code` is now review-only: it categorizes findings and saves them to a findings file, but no longer applies fixes inline — use `/5:address-review-findings` for that step

**Improvements**
- Planning (`/5:plan-implementation`) now requires a test component for every logic-bearing "create" component (services, controllers, repositories, utilities, helpers); declarative components (types, interfaces, route wiring) are exempt
- The explore agent in Phase 2 now reports the project's test framework, file naming convention, and test directory structure to inform plan generation
- Implementation (`/5:implement-feature`) post-build verification now checks whether planned test files were actually created and surfaces missing test files as warnings in the summary
- Verification report template (`VERIFICATION-REPORT.md`) updated with separate required vs. optional test coverage tables and a stricter PASSED/FAILED/PARTIAL layer result
- Plan template (`PLAN.md`) now includes an example test row and documents the test coverage rule inline
- `review-findings` template updated to reference `/5:address-review-findings` instead of the old `/review-code apply` command
- `disable-model-invocation: true` added to `plan-implementation`, `implement-feature`, and `review-code` to prevent accidental direct model use

**Affected files:**
- `src/commands/5/address-review-findings.md` (new)
- `src/commands/5/review-code.md` (modified)
- `src/commands/5/plan-implementation.md` (modified)
- `src/commands/5/implement-feature.md` (modified)
- `src/commands/5/verify-implementation.md` (modified)
- `src/templates/workflow/PLAN.md` (modified)
- `src/templates/workflow/REVIEW-FINDINGS.md` (modified)
- `src/templates/workflow/VERIFICATION-REPORT.md` (modified)
- `src/agents/implementation-planner.md` (modified)
- `bin/install.js` (modified)
- `README.md` (modified)

---

## v1.6.0

**Release Date:** 2026-02-23

### Reconfigure Command and Staleness Reminders

Adds a new `/5:reconfigure` command for lightweight project refresh without repeating the full Q&A, plus automatic reminders when your configuration may be stale.

**What's New**
- New `/5:reconfigure` command re-detects codebase patterns, regenerates documentation, and refreshes skills using existing `config.json` preferences — no Q&A required. Use it when your codebase evolves but your preferences haven't changed
- New `check-reconfig.js` startup hook detects when significant codebase changes have occurred since the last configure/reconfigure, and sets a `.reconfig-reminder` flag to prompt users
- Status line now shows a purple `↻ /5:reconfigure` indicator when the reconfigure reminder flag is active, alongside the existing update indicator
- `.5/features/` folder can now be added to `.gitignore` during `/5:configure`, keeping workflow artifacts local to the developer

**Improvements**
- `/5:configure` now tracks `configuredAt` timestamp and `configuredAtCommit` hash in `version.json`, enabling staleness detection
- `/5:configure` adds `.5/.reconfig-reminder` to `.gitignore` automatically (transient runtime flag that should never be committed)
- `bin/install.js` updated to include `check-reconfig.js` in managed files and show `/5:reconfigure` in the commands help listing
- `settings.json` registers `check-reconfig.js` as a startup hook with 10-second timeout

**Affected files:**
- `src/commands/5/reconfigure.md` (new)
- `src/hooks/check-reconfig.js` (new)
- `src/commands/5/configure.md` (modified)
- `src/hooks/statusline.js` (modified)
- `src/settings.json` (modified)
- `src/skills/configure-project/SKILL.md` (modified)
- `bin/install.js` (modified)

---

## v1.5.4

**Release Date:** 2026-02-18

### Resilient Implementation Workflows with Retry Logic and Task Tracking

Significantly hardens the `implement-feature` and `quick-implement` workflows with retry logic, richer state tracking, fail-safe writes, and resumable execution — making implementation more robust and recoverable when things go wrong.

**Improvements**
- `implement-feature` and `quick-implement` now support retry logic for failed components (up to 2 retries), with user-facing options to retry, resolve manually, or skip when retries are exhausted
- State tracking schema expanded with `pendingComponents`, `failedAttempts`, and `verificationResults` fields, enabling accurate progress reconciliation when resuming an interrupted workflow
- Fail-safe write verification added to all `state.json` updates at critical steps — the workflow confirms each write succeeded before continuing
- TaskCreate/TaskUpdate/TaskList tools added to `allowed-tools` for both commands, with progress tasks created and updated at each execution, verification, and state-update step
- Auto-commit logic refined to stage specific files per step (never `git add .`) and log commit failures gracefully without blocking the workflow
- Interruption handling made more robust: file existence is verified before reading state, and users are prompted to recover or restart when state is ambiguous
- `configure.md` and `discuss-feature.md` received minor cleanup

**Affected files:**
- `src/commands/5/implement-feature.md` (modified)
- `src/commands/5/quick-implement.md` (modified)
- `src/commands/5/configure.md` (modified)
- `src/commands/5/discuss-feature.md` (modified)
- `src/templates/workflow/STATE.json` (modified)

---

## v1.5.3

**Release Date:** 2026-02-15

### Task Tracking for Plan-Feature Workflow

Adds structured progress tracking to the plan-feature workflow, giving visible step-by-step status throughout the planning phase.

**What's New**
- `plan-feature.md` now creates an 8-task progress checklist using TaskCreate/TaskUpdate/TaskList/TaskGet, giving visible step-by-step tracking throughout the planning phase
- Each planning step is tied to a task that must be marked `in_progress` before starting and `completed` when done, enforcing sequential completion
- `feature-planner.md` agent updated with task tracking constraints -- must verify tasks 1-6 are complete before writing the feature spec

**Affected files:**
- `src/commands/5/plan-feature.md` (modified)
- `src/agents/feature-planner.md` (modified)

---

## v1.5.2

**Release Date:** 2026-02-15

### Cleaner Update Check Hook

Removes unnecessary disk writes and throttling state from `version.json`, making the update check hook simpler and less intrusive.

**Improvements**
- `check-updates.js` no longer persists `updateCheckLastRun` or `updateCheckFrequency` in `version.json` -- the hook now only writes to disk when `latestAvailableVersion` actually changes, eliminating a write on every session start
- `check-updates.js` cleans up legacy throttling fields (`updateCheckLastRun`, `updateCheckFrequency`) from existing `version.json` files on next write
- `bin/install.js` no longer seeds `updateCheckLastRun` or `updateCheckFrequency` in new or legacy `version.json` files
- Simplified test suite to reflect removal of throttling behavior (reduced from 10 tests to 8)

**Affected files:**
- `src/hooks/check-updates.js` (modified)
- `bin/install.js` (modified)
- `test/test-check-updates-hook.sh` (modified)

---

## v1.5.1

**Release Date:** 2026-02-12

### Agent Architecture, Data Directory Migration, and Enhanced Guards

Introduces a 2-layer command/agent architecture that extracts agent behavior into dedicated files, moves the `.5/` data directory out of `.claude/` for local installs, adds a new `/5:unlock` command, and strengthens the plan guard with block escalation and pre-write self-checks.

**What's New**

- New agent layer: `feature-planner.md`, `implementation-planner.md`, and `component-executor.md` extracted from commands into `src/agents/`. Commands now reference agents via frontmatter and delegate behavioral details (role, constraints, write-rules, output-format, question-strategy) to the agent file. This separates orchestration from agent behavior for clearer responsibility and reusability
- New `/5:unlock` command removes the `.planning-active` marker file, allowing edits outside the workflow when the planning guard is stuck or unnecessary
- Data directory migration for local installs: `.claude/.5/` now lives at project root as `.5/`, giving clearer separation between workflow files (`.claude/`) and project data (`.5/`). Existing data is migrated automatically during upgrade
- `/5:update` command rewritten with full upgrade workflow: checks current version before and after upgrade, shows changed files, and optionally commits using the project's configured commit message pattern

**Improvements**

- `plan-feature.md`, `plan-implementation.md`, and `implement-feature.md` significantly slimmed down by moving agent-specific content to dedicated agent files -- commands focus on orchestration flow while agents own behavioral constraints
- `plan-guard.js` now tracks block counts and escalates warnings after repeated violations (3+ blocks trigger a forceful "STOP and complete your planning artifact" message), replacing the generic `/5:unlock` hint with context-aware redirect messages
- `plan-guard.js` distinguishes source file writes from mispathed `.5/` writes, giving more specific error messages for each case
- `plan-guard.js` now enforces per-feature planning locks instead of global planning mode -- only the specific feature in implementation gets unrestricted tool access, while other features stay guarded
- `plan-guard.js` now blocks `Edit` tool (in addition to `Write` and `Task`) during planning phases, closing a loophole where edits could bypass the guard
- Workflow templates updated: `FEATURE-SPEC.md` and `PLAN.md` now include inline rule comments that reinforce planning constraints (no code, no pseudo-code, action-oriented descriptions)
- Version comparison logic across all hooks (`check-updates.js`, `statusline.js`) and `bin/install.js` now uses `parseInt` to handle pre-release tags gracefully
- `bin/install.js` refactored: new `getDataPath()` function centralizes `.5/` location logic, `migrateDataDir()` handles automatic migration from old paths, agents added to `getWorkflowManagedFiles()` and uninstall support
- README updated to reflect new `.5/` directory location, document `/5:unlock` command, and show all hooks in the project structure

**Affected files:**
- `src/agents/feature-planner.md` (new)
- `src/agents/implementation-planner.md` (new)
- `src/agents/component-executor.md` (new)
- `src/commands/5/unlock.md` (new)
- `src/commands/5/plan-feature.md` (modified)
- `src/commands/5/plan-implementation.md` (modified)
- `src/commands/5/implement-feature.md` (modified)
- `src/commands/5/update.md` (modified)
- `src/hooks/plan-guard.js` (modified)
- `src/hooks/check-updates.js` (modified)
- `src/hooks/statusline.js` (modified)
- `src/templates/workflow/FEATURE-SPEC.md` (modified)
- `src/templates/workflow/PLAN.md` (modified)
- `bin/install.js` (modified)
- `README.md` (modified)
- `docs/workflow-guide.md` (modified)

---

## v1.4.4

**Release Date:** 2026-02-09

### Configuration Guard Hook and Token Optimization

Major reduction in token usage across all commands and skills, a new `config-guard.js` hook to enforce configuration checks at the hook level, and a new `/5:release-notes` command for streamlined release note generation.

**What's New**

- New `config-guard.js` PreToolUse hook enforces configuration file checks automatically, replacing duplicated config-check logic scattered across individual commands
- New `/release-notes` local command automates generation of release notes by analyzing git history, categorizing changes, and updating `RELEASE_NOTES.md`
- `plan-guard.js` expanded with ticket ID sanitization, structured output parsing, and stricter trust boundaries during planning phases

**Improvements**

- Massive token optimization across all commands and skills -- net reduction of ~1,100 lines by making prompts more concise without losing functionality
- Commands affected: `configure`, `discuss-feature`, `implement-feature`, `quick-implement`, `verify-implementation`
- Skills affected: `build-project`, `run-tests`, `configure-project` -- all significantly condensed
- Removed `QUICK-PLAN.md` template; `quick-implement` now uses the standard `PLAN.md` template
- Refactored `bin/install.js`: simplified version comparison logic to handle pre-release tags, streamlined workflow file management for skills, hooks, and templates, removed unused code
- `plan-guard.js` upgraded with enhanced state detection for planning vs. implementation phases

**Affected files:**
- `.claude/commands/release-notes.md` (new)
- `src/hooks/config-guard.js` (new)
- `src/commands/5/configure.md` (modified)
- `src/commands/5/discuss-feature.md` (modified)
- `src/commands/5/implement-feature.md` (modified)
- `src/commands/5/plan-feature.md` (modified)
- `src/commands/5/plan-implementation.md` (modified)
- `src/commands/5/quick-implement.md` (modified)
- `src/commands/5/review-code.md` (modified)
- `src/commands/5/verify-implementation.md` (modified)
- `src/hooks/plan-guard.js` (modified)
- `src/skills/build-project/SKILL.md` (modified)
- `src/skills/configure-project/SKILL.md` (modified)
- `src/skills/run-tests/SKILL.md` (modified)
- `src/templates/workflow/QUICK-PLAN.md` (removed)
- `src/settings.json` (modified)
- `bin/install.js` (modified)

---

## v1.4.3

**Release Date:** 2026-02-06

### Status Line Update Notifications

Moved update notifications from chat output to the **status line** at the bottom of the terminal, and added a new `/5:update` command for one-step upgrades.

**New: `/5:update` Command**
- Runs `npx foifi --upgrade` to update to the latest version
- Shown as a hint directly in the status line when an update is available

**Status Line Integration**
- `statusline.js` now reads `version.json` and displays a yellow update indicator when a newer version exists
- Format: `↑{version} → /5:update` appended to the existing status line
- No indicator shown when up to date or when `version.json` is absent

**Update Check Improvements**
- `check-updates.js` no longer outputs to `console.log` — the status line is now the sole notification channel
- Persists `latestAvailableVersion` in `version.json` when an update is found
- Clears `latestAvailableVersion` (sets to `null`) when no update is available, cleaning up stale values after upgrades
- Consolidated to a single file write at the end of the check

**Tests**
- Test 5 now verifies `latestAvailableVersion` is persisted in `version.json` instead of checking console output
- Test 6 seeds a stale `latestAvailableVersion` and verifies it gets cleared for current versions
- Test 10 (new) exercises `statusline.js`: verifies indicator appears with version and `/5:update` hint, and verifies no indicator when `null` or absent

**Affected files:**
- `src/commands/5/update.md` (new)
- `src/hooks/check-updates.js` (modified)
- `src/hooks/statusline.js` (modified)
- `test/test-check-updates-hook.sh` (modified)

---

## v1.4.2

**Release Date:** 2026-02-06

### Planning Phase Breakout Prevention

Previous attempts (v1.1.2–v1.3.0) to prevent the LLM from breaking out of planning phases were purely instruction-based (visual markers, scope constraints, boundary lists). They didn't work reliably because the LLM can ignore instructions.

This release adds a **technical enforcement layer** via a PreToolUse hook that physically prevents breakout, combined with structural command improvements.

**New: `plan-guard.js` PreToolUse Hook**

A hook that runs on every tool call and enforces planning phase boundaries:
- **Short-circuits** on all tools except `Task` and `Write` (zero overhead for reads/searches)
- **Planning mode** (no `state.json` exists): blocks `Task` with `subagent_type` other than `Explore`, blocks `Write` to paths outside `.5/`
- **Post-planning mode** (`state.json` exists): allows everything — implementation, verification, and review phases work unrestricted
- Registered as `PreToolUse` hook in `settings.json` with 5-second timeout

**Restructured Planning Commands**

`plan-feature.md` and `plan-implementation.md` rewritten with GSD-inspired patterns:
- `<role>` XML tags at top and bottom for identity constraints
- `Bash` removed from `allowed-tools` — config check via `Read` instead of bash script
- Structured `## PLANNING COMPLETE` return format
- STOP bookend as final line
- Removed content that triggered implementation thinking (5-phase overview, duplicate instruction sections, post-STOP references)
- Reduced from ~350/~337 lines to ~150/~210 lines

**Restructured Review Command**

`review-code.md` rewritten with same patterns:
- `<role>` XML tag: "You are a Code Reviewer" with explicit constraints (no new features, always get consent, always verify, follow exact step sequence)
- Config check via `Read` instead of bash script
- Consolidated 12-step process with clear branching (interactive vs file-based)
- Structured `## REVIEW COMPLETE` return format with STOP bookend
- Removed verbose error handling templates and configuration sections
- Reduced from ~657 lines to ~297 lines

**Affected files:**
- `src/hooks/plan-guard.js` (new)
- `src/settings.json` (PreToolUse hook registration)
- `src/commands/5/plan-feature.md` (rewritten)
- `src/commands/5/plan-implementation.md` (rewritten)
- `src/commands/5/review-code.md` (rewritten)
- `bin/install.js` (`plan-guard.js` added to managed files)

---

## v1.4.1

**Release Date:** 2026-02-06

### Bug Fix

**CONFIGURE workflow blocked by missing config check**

Fixed a chicken-and-egg bug where `/5:plan-implementation CONFIGURE` (and subsequent phases) would fail with "Configuration not found" because the config file doesn't exist yet — it's the CONFIGURE workflow itself that creates it.

- All workflow commands now skip the config prerequisite check when the feature argument is `CONFIGURE`
- Non-CONFIGURE features still require config to exist as before

**Affected files:**
- `src/commands/5/plan-implementation.md`
- `src/commands/5/implement-feature.md`
- `src/commands/5/verify-implementation.md`
- `src/commands/5/review-code.md`

---

## v1.4.0

**Release Date:** 2026-02-06

### What's New

**Auto-Commit During Implementation**

New optional feature that creates atomic commits after each implementation step, enabling progress tracking and easy rollback.

- Configurable via `/5:configure` — disabled by default
- Commits only the specific files from each step's components (never `git add .`)
- Configurable commit message patterns:
  - Default: `{ticket-id} {short-description}`
  - Conventional: `feat({ticket-id}): {short-description}`
  - Custom user-defined pattern
- Commit body includes one bullet per completed component
- Integrated into `/5:implement-feature` (per-step commits), `/5:quick-implement` (single commit), and `/5:verify-implementation` (fix commits)
- Graceful failure handling — commit errors are logged but don't block the workflow
- Config stored in `git.autoCommit` and `git.commitMessage.pattern` in `config.json`

**Context7 Documentation Plugin Support**

Integration with Context7 MCP server for up-to-date, version-specific documentation directly in prompts.

- `/5:configure` detects existing Context7 installation (checks for `resolve-library-id` and `query-docs` tools)
- Offers one-command install if not detected: `claude mcp add context7 -- npx -y @anthropic-ai/claude-code-mcp-server-context7`
- Helps avoid hallucinated APIs and deprecated code patterns from outdated training data
- Recorded in `config.json` under `tools.context7.available`

### Improvements

**Update Check Hook**
- Simplified stdin handling in `check-updates.js` for more robust JSON parsing
- Added `matcher` and `timeout` (10s) fields to hook settings for better reliability
- Hook now reads `cwd` field from hook data for correct workspace detection

**Test Infrastructure**
- Added comprehensive test suite for `check-updates.js` hook (`test/test-check-updates-hook.sh`)
- Updated package.json with dedicated `test:hook` script
- Streamlined GitHub Actions workflow

---

## v1.3.0

**Release Date:** 2026-02-04

### Bug Fix: Configure Command Contradiction

Fixed contradiction where installer auto-created config but `/5:configure` was designed to create it through workflow.

**What changed:**
- Installer no longer auto-creates `.5/config.json`
- `/5:configure` is now required first step (as originally designed)
- Workflow commands fail gracefully if config missing, direct user to run `/5:configure`
- Clear error messages guide users through setup

**For existing installations:**
- No action needed, config preserved during upgrade
- Run `npx foifi --upgrade` to update workflow commands

**For fresh installations:**
- Must run `/5:configure` before using workflow
- Configure uses standard workflow: plan → implement → verify
- Results in config.json, CLAUDE.md, and project-specific skills

**Technical changes:**
- Removed `initializeConfig()` call from `performFreshInstall()` in `bin/install.js`
- Updated installation completion message to guide users to `/5:configure`
- Added prerequisite checks to all workflow commands (plan-feature, plan-implementation, implement-feature, verify-implementation, review-code, quick-implement)
- Updated README, CLAUDE.md, and workflow-guide.md with configuration requirements
- Enhanced configure command to handle existing config (update/start fresh/cancel options)

---

### Breaking Changes

**Feature Folder Organization**

Feature-specific folders now nest under `.5/features/` for better organization and simpler gitignore patterns.

**Structure Change:**
```
Before:
.5/
├── PROJ-1234-feature/     ← Feature folders at root
├── ARCHITECTURE.md         ← Mixed with features
└── version.json

After:
.5/
├── features/               ← NEW container directory
│   └── PROJ-1234-feature/
├── ARCHITECTURE.md         ← Global docs stay at root
└── version.json
```

**Migration Instructions:**

Users with NO in-progress features:
- Simply upgrade: `npx foifi --upgrade`
- New features automatically use new structure

Users with in-progress features:
1. Upgrade: `npx foifi --upgrade`
2. Migrate existing features:
   ```bash
   mkdir -p .5/features
   mv .5/{TICKET-ID}-* .5/features/ 2>/dev/null || true
   mv .5/CONFIGURE .5/features/ 2>/dev/null || true
   ```
3. Continue work normally

**Benefits:**
- Simpler gitignore: Just `.5/features/` instead of complex patterns with exceptions
- Clearer organization: Features separated from global docs
- Easier to understand: New users can see structure at a glance

**Read-Only Sub-Agent Architecture for Planning Commands**

Refactored `plan-feature` and `plan-implementation` commands to prevent agents from "breaking out" and starting implementation prematurely.

**Changes to `/5:plan-feature`:**
- Main agent no longer has direct codebase read access (removed `Read`, `Glob`, `Grep`)
- All codebase exploration delegated to read-only Explore sub-agent
- Sub-agent returns structured report; main agent uses it for informed Q&A
- Added optional targeted re-exploration during Q&A when user mentions new components
- Main agent can only: ask questions, spawn Explore agents, write `feature.md`

**Changes to `/5:plan-implementation`:**
- Main agent can only read `.5/{feature-name}/feature.md` directly
- All source code exploration delegated to read-only Explore sub-agent
- Added optional targeted re-exploration during Q&A for specific patterns
- Main agent can only write `.5/{feature-name}/plan.md` - no other files
- Clear boundaries prevent premature code writing

**New Flow:**
```
plan-feature:       Ask → Explore-Agent → Q&A (+ re-explore) → Write feature.md
plan-implementation: Read feature.md → Explore-Agent → Q&A (+ re-explore) → Write plan.md
```

### Benefits

- **Prevents Scope Creep**: Agents physically cannot read/write beyond their boundaries
- **Structured Information Flow**: Codebase knowledge comes only through sub-agent reports
- **Flexible Re-Exploration**: Can gather additional context when user mentions new components
- **Consistent Architecture**: Both planning commands follow the same pattern

---

## v1.2.1

**Release Date:** February 3, 2026

### Bug Fixes

**Update Notification Hook**
- Fixed `check-updates.js` hook not displaying update notifications
- Hook now queries npm registry directly instead of looking for the package in `node_modules`
- Works correctly for users who install via `npx` (without a local dependency)

---

## v1.2.0

**Release Date:** February 3, 2026

### What's New

**Simplified Architecture**
- Removed all standalone agent files (`step-executor`, `step-verifier`, `integration-agent`, `verification-agent`, `review-processor`, `step-fixer`) and embedded their instructions inline within commands
- Merged atomic plan files back into a single `plan.md` for simplicity
- Reduced overall complexity: net reduction of ~1,200 lines across the codebase

**Parallel Component Execution**
- Components within the same step now execute in parallel using the Task tool
- Updated model selection logic for dynamic agent assignment based on component complexity

**Configurable Review Tool**
- Phase 5 (`/5:review-code`) now supports choosing between Claude-native review or CodeRabbit CLI
- Users can select their preferred review tool during the review phase

**Workflow Templates**
- Added standardized templates in `src/templates/workflow/`:
  - `FEATURE-SPEC.md` - Feature specification template
  - `PLAN.md` - Implementation plan template
  - `QUICK-PLAN.md` - Quick implementation plan template
  - `STATE.json` - State tracking template
  - `VERIFICATION-REPORT.md` - Multi-layer verification report template
  - `REVIEW-FINDINGS.md` - Review findings template
  - `REVIEW-SUMMARY.md` - Review summary template
  - `FIX-PLAN.md` - Issue tracking and resolution template for verification fixes

**Enhanced Verification (Phase 4)**
- Structured steps for generating, applying, and tracking fixes
- Multi-layer verification checks: infrastructure, feature completeness, and quality
- FIX-PLAN.md integration for detailed issue tracking during verification

### Improvements

**Context Management**
- Commands now recommend running `/clear` before proceeding to the next phase
- Reduced prompt sizes across all commands for better context efficiency

**Documentation**
- Moved `findings.md` and `progress.md` to `docs/` directory
- Simplified CLAUDE.md to reflect the new embedded-agent architecture
- Updated workflow guide with current plan format and architecture

**Project Setup**
- Added `.nvmrc` for consistent Node.js version management

---

## v1.1.2

**Release Date:** February 2, 2026

### Improvements

**Command Scope Enforcement**
- Added explicit scope constraints to all workflow commands to prevent scope creep
- Each command now clearly defines what it should and should not do
- Added "CRITICAL SCOPE CONSTRAINT" sections with visual indicators (✅/❌)
- Commands now explicitly state when their job is complete and they should exit
- Prevents commands from exceeding their intended phase boundaries

**Enhanced Developer Guidance**
- Commands now provide clear stopping points to prevent over-execution
- Better separation of concerns between phases
- Improved instructions prevent commands from doing work belonging to other phases
- Added boundary documentation to each command

**Affected Commands:**
- `/5:configure` - Now only creates feature specs, doesn't write config files
- `/5:plan-feature` - Enforces focus on requirements gathering only
- `/5:discuss-feature` - Restricts to feature spec updates only
- `/5:plan-implementation` - Prevents premature implementation
- `/5:implement-feature` - Maintains orchestration-only role
- `/5:verify-implementation` - Focuses on verification without fixing
- `/5:review-code` - Stays within review boundaries
- `/5:quick-implement` - Maintains streamlined scope

### Benefits

- **Clearer Workflows**: Each command has well-defined responsibilities
- **Better AI Behavior**: Reduces instances of commands doing too much work
- **Improved User Experience**: Users know exactly what each command does
- **Maintainability**: Easier to debug and enhance individual commands
- **Context Efficiency**: Commands stay focused and use less context

---

## v1.1.1

**Release Date:** February 2, 2026

### Bug Fixes

**Hook Configuration**
- Fixed invalid hook event name in `settings.json` (changed `onCommandStart` to `SessionStart`)
- Corrected hook structure to use proper nesting format as per Claude Code hooks specification
- Update check hook now runs correctly when sessions start or resume

---

## v1.1.0

**Release Date:** February 2, 2026

### What's New

**Automatic Update Detection**
- New `check-updates.js` hook automatically notifies users when updates are available
- Version tracking in `.5/version.json` with 24-hour check frequency
- Smart update prompts during installation
- `--upgrade` flag for automatic updates without prompting

**Selective Update System**
- Preserves user-created commands, agents, skills, hooks, and templates during updates
- Only updates workflow-managed files, protecting custom content
- Deep merge of settings.json to preserve nested user customizations
- Automated test suite to verify update behavior (`test/test-update-system.sh`)

**Atomic Plan Structure (Format Version 2.0)**
- Switched from monolithic `plan.md` to modular plan directory structure:
  - `plan/meta.md` - Feature metadata and risks
  - `plan/step-N.md` - Individual step components (independently loadable)
  - `plan/verification.md` - Build/test configuration
- Improved scalability for large plans (50+ components)
- Smaller context usage - agents load only the step they need
- Better version control with smaller diffs
- Easier resumability from any step

**Agent Color Coding**
- Assigned unique colors to all agents for better visual categorization
- Improved agent identification in logs and status displays

**Context Management Improvements**
- Added clear context suggestions after each phase completion
- Helps users manage context usage more effectively
- Prevents context overflow in complex workflows

**Development Infrastructure**
- Added comprehensive `CLAUDE.md` with development guidelines
- Automated verification script (`test/verify-install-js.sh`) to ensure workflow files are properly tracked
- GitHub Actions CI workflow for automated testing
- Enhanced contribution guidelines and architectural documentation

### Improvements

**Installation & Updates**
- Enhanced `bin/install.js` with version comparison and update detection
- Better handling of existing installations
- Improved user experience during updates with clear prompts

**Documentation**
- Extensive updates to README.md with update behavior details
- Enhanced workflow-guide.md with atomic plan structure documentation
- Better contribution guidelines for maintainers

**Phase Commands**
- Updated `/5:plan-implementation` to generate atomic plan structure
- Updated `/5:implement-feature` to load steps on-demand from atomic plan
- Updated `/5:verify-implementation` to aggregate files from step files
- Enhanced verification agent to work with new plan format

### Bug Fixes

- Fixed potential issues with nested settings.json preservation during updates
- Improved error handling in version detection

---

## v1.0.1

**Release Date:** February 2, 2026

### What's New

**Documentation**
- Added `RELEASE_NOTES.md`
- Added repository URL to `package.json`

---

## v1.0.0

**Release Date:** February 2, 2026

## Overview

We're excited to announce the first release of **dev-workflow** - a systematic, AI-assisted feature development workflow for Claude Code that works with any tech stack.

## What's New

### Initial Release Features

**Complete 5-Phase Development Workflow**
- **Phase 1: Feature Planning** - Intensive Q&A to understand requirements and create comprehensive specs
- **Phase 2: Implementation Planning** - Map requirements to technical components with dependency tracking
- **Phase 3: Orchestrated Implementation** - Execute with state tracking and parallel processing using specialized agents
- **Phase 4: Verify Implementation** - Automated verification of completeness, compilation, and tests
- **Phase 5: Code Review** - AI-powered review with CodeRabbit integration

**Universal Tech Stack Support**
- **JavaScript/TypeScript**: Node.js, Next.js, NestJS, Express, React, Vue (npm, yarn, pnpm)
- **Python**: Django, Flask, FastAPI, generic Python projects
- **Java**: Gradle, Maven, Spring Boot
- **Rust**: Cargo-based projects
- **Go**: Go modules
- **Ruby**: Rails
- **Custom projects**: Manual configuration support

**Smart Installation**
- One-command installation via `npx foifi`
- Auto-detects project type and tech stack
- Configures build and test commands automatically
- Supports local (per-project) or global installation

**Workflow Commands**
- `/5:configure` - Interactive project configuration wizard
- `/5:plan-feature` - Create feature specifications through guided Q&A
- `/5:discuss-feature` - Refine existing feature specs
- `/5:plan-implementation` - Generate technical implementation plans
- `/5:implement-feature` - Execute implementations with agent orchestration
- `/5:verify-implementation` - Automated verification of completeness and correctness
- `/5:review-code` - AI-powered code review with CodeRabbit
- `/5:quick-implement` - Streamlined workflow for small tasks

**Specialized Agents**
- `step-executor` - Execute implementation components using skills
- `step-verifier` - Build verification after each step
- `integration-agent` - Wire components and register routes
- `verification-agent` - Comprehensive implementation verification
- `review-processor` - Parse and categorize CodeRabbit findings

**Built-in Skills**
- `build-project` - Execute project build commands
- `run-tests` - Execute test suites
- `generate-readme` - Auto-generate README files
- `configure-project` - Interactive project configuration

**State Management & Resumability**
- JSON-based state tracking for all implementations
- Resume interrupted work across sessions
- Progress tracking with visible task lists
- Context usage monitoring

**Configuration System**
- Auto-detection of project type and framework
- Customizable ticket ID patterns
- Configurable implementation steps (parallel/sequential)
- Support for branch-based ticket extraction
- Framework-specific pattern recognition

## Key Benefits

- **Systematic**: Clear phases prevent missing requirements or skipping validation
- **Efficient**: Parallel execution and smart agents minimize context usage
- **Resumable**: State tracking allows pausing and continuing work across sessions
- **Technology-Agnostic**: Works with any programming language or framework
- **Transparent**: Visible progress tracking and clear handoffs between phases

## Installation

```bash
# Install locally in current project
npx foifi

# Or install globally for all projects
npx foifi --global
```

## Quick Start

```bash
# Configure the workflow for your project
/5:configure

# Start your first feature
/5:plan-feature
/5:plan-implementation {ticket-id}-{description}
/5:implement-feature {ticket-id}-{description}
/5:verify-implementation
/5:review-code
```

## Project Structure

After installation, your `.claude/` directory will contain:
- Commands for all 5 phases
- Specialized agents for heavy lifting
- Reusable skills for atomic operations
- Project configuration
- Templates for common patterns

## Documentation

- [README.md](README.md) - Complete feature overview and quick start
- [docs/workflow-guide.md](docs/workflow-guide.md) - Detailed workflow documentation
- In-workflow guidance through each command

## Requirements

- Claude Code CLI
- Node.js 16.7.0 or higher (for installation)
- Git (for state management and version control)
- CodeRabbit CLI (optional, for Phase 5 code review)

## Known Limitations

- CodeRabbit integration requires separate CLI installation
- State files are local and not synced across machines
- Verification depends on project having working build/test commands

## What's Next

We're actively working on:
- Additional language support
- Enhanced IDE integrations
- More built-in skills for common operations
- Improved state synchronization
- Plugin system for custom agents

## Feedback & Contributions

Found a bug or have a suggestion? Please open an issue at:
https://github.com/mrsthl/5

## License

MIT License - See [LICENSE](LICENSE) for details

---

Built with [Claude Code](https://claude.com/claude-code) by Anthropic.
