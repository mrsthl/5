# dev-workflow Guide

v2.0.0 collapses the old five command path into the dev-workflow command path:

```text
/5:plan -> /5:implement -> /5:review
```

The package is named `foifi`.

## Architecture

The workflow separates human decisions from mechanical execution.

- The plan in `.5/planning/` is the only planning artifact. `/5:plan` writes it there. Claude Code's plan mode saves it there too, because `/5:configure` sets `plansDirectory`.
- There is no codebase index or scan cache. What implementation needs, such as the patterns to follow, goes into the plan.
- Nothing about a run is persisted; a rerun of `/5:implement` starts over.

Where Claude Code ships a native capability, the workflow uses it: `/5:review` calls the built-in `code-review` skill. Codex has none, so it gets a prose review fallback.

Code quality follows a fixed order. The repository's own standards, such as `CONTRIBUTING.md` or `CODESTYLE.md`, always win. User-level rules come next. They are `~/.claude/CLAUDE.md` and `~/.claude/rules/` (on Codex, `~/.codex/AGENTS.md`). The style skills `fowler-code-smells`, `cognitive-load`, `documentation-style`, and `baseline-conventions` set the baseline wherever the repository says nothing. The `review-style` skill checks a change against all three.

This keeps planning short and reviewable while still giving implementation agents enough structured data to work reliably.

## Plan

Run `/5:plan` (Codex: `$5-plan`) with a description, a ticket ID, or nothing. It explores the code first. Then it asks you one question at a time until you both understand the feature the same way. Each question has a recommended answer.

The plan says what to build and why, not how. It has these sections: Goal, Requirements, Decisions, Out of scope, Context, and Open questions. `/5:implement` decides the steps. The plan is saved as:

```text
.5/planning/{feature-name}.md
```

At the end, `/5:plan` shows the plan and asks whether to save it and start `/5:implement`, save it only, or change something. On Claude Code it also offers to plan the approach in plan mode first. That suits large or risky changes, where you want to approve how before any code is written. The approach plan names the `/5:plan` file at its top, so `/5:implement` still checks the result against its requirements.

On Claude Code, native plan mode (shift+tab) works too. The "Planning" section of the generated `AGENTS.md` shapes that plan, and plan mode saves it in `.5/planning/`. Approving it means you want it built: Claude runs `/5:implement {plan-path}` right away.

When the request names a ticket, Claude fetches it and confirms the content with you first.

## Refining A Plan

Run `/5:plan {feature-name}` or `/5:plan {path-to-plan}`. It starts from the plan's content and asks only about what changes.

## Implement

Run:

```text
/5:implement {feature-name}
```

Claude runs it right after you approve a plan; run it yourself to run a plan again.

The session implements the plan itself. It records the fixed point and the files that were already dirty. It may start subagents for parts that are clearly independent. It follows the repository standards, then user-level rules, then the style skills that apply.

Then it runs build and tests. It checks its work against the plan for completeness, acceptance criteria and scope drift.

The review chain follows on its own, with no manual trigger:

1. `/5:review bugs` runs the built-in `code-review` skill. It adds `security-review` for security-sensitive changes. It adds a flow review when the change touches install, update or ordering paths. On Claude Code `code-review` runs in the background and ends the turn. `/5:review` resumes from `.review-handoff.json` and returns to `/5:implement`.
2. `/5:address-review-findings` fixes the clear findings. You are asked only about findings that need a product, API, data or security decision, one at a time.
3. When build and tests are green, `/5:review standards` runs `review-style`.
4. `/5:address-review-findings` runs again with a brief to keep behavior the same.

Auto-commit comes after, so the fixes land in the same commit. Codex uses the same flow with its prose review fallback.

Nothing is persisted. If a run fails or is interrupted, fix the cause and rerun `/5:implement`. The session sees work already in the files.

## Review

Run:

```text
/5:review
```

On Claude Code, review delegates to the built-in `code-review` skill. Effort defaults to `high`. Pass `/5:review [bugs|standards] [low|medium|high|max]` to override. The `bugs` pass runs the bug review only. The `standards` pass runs `review-style` only. Without a pass, both run together. Where that skill is unavailable (Codex), a built-in review agent triages changed files by risk and reads full files only for high-risk changes or when diff context is insufficient. When the diff touches authentication, user input, secrets, cryptography, or SQL/shell/path construction, the built-in `security-review` skill runs as well. Then `review-style` checks the same changes against the repository's standards, the user-level rules, and the style skills, in report-only mode. Either way it saves findings to:

```text
.5/features/{feature-name}/review-findings-{timestamp}.md
```

When findings exist, `/5:review` hands them straight to `/5:address-review-findings`, also when you started the review yourself. It fixes clear findings on its own — confirmed bugs, security issues, breaches of a repository standard, style findings, and clearly better ways to do the same thing — checks uncertain findings against the code before it would ask, skips obsolete or out-of-scope ones, and asks you only about real decisions, one question at a time. Then it runs build, tests, and lint, and reports what it fixed, what it skipped, and what you decided. To go through saved findings again, or to decide on every finding yourself:

```text
/5:address-review-findings {feature-name} [--interactive]
```

For comments on a GitHub PR, ask Claude directly.

## Configuration

First-time setup:

```text
/5:configure
```

`/5:configure` writes `.5/config.json`, sets `plansDirectory` to `.5/planning` in `.claude/settings.json`, writes the CONFIGURE plan, and then runs `/5:implement CONFIGURE` itself, which adds the workflow rules to AGENTS.md as one marked block that links the repository's own standards, appends `@AGENTS.md` to CLAUDE.md when it lacks that line, and generates the rules and project skills you pick. Rules carry how code looks — one rule per pattern such as DTO, entity, or mapper, scoped to its files, plus a few project-wide ones. Project skills carry procedures that take more than one plain command, such as running a single test, codegen, or starting the app. Nothing outside the block changes.

Refresh the AGENTS.md block, rules, and project skills later with the command below. It also checks every other skill and rule in the project — stale paths, duplicates, content in the wrong mechanism — and changes one only when you select its proposal:

```text
/5:reconfigure
```

`/5:reconfigure` writes `.5/reconfigure-manifest.json` and passes that compact manifest to the AGENTS.md and rule refresh helpers instead of duplicating long detection summaries in prompts. It is also the upgrade path after a major update: it sets `plansDirectory` and removes the legacy `.5/index/`. Existing `.5/*.md` docs stay untouched.

## Troubleshooting

If an implementation failed:

1. Read the verification result in the `/5:implement` report.
2. Fix external blockers if needed.
3. Re-run `/5:implement {feature-name}`.

If an upgrade left old command files installed, run:

```text
npx foifi --upgrade
```

v2.0.0 removes old commands during upgrade:

- `plan-feature`
- `plan-implementation`
- `implement-feature`
- `verify-implementation`
- `review-code`
- `quick-implement`

## Quick Reference

| Command | Purpose |
|---------|---------|
| `/5:plan` | Create a plan, or refine an existing one |
| `/5:implement` | Implement and verify |
| `/5:review` | Review changes for correctness and standards |
| `/5:address-review-findings` | Fix clear findings, ask about real decisions |
| `/5:analyze-feature` | Document a feature with diagrams |
| `/5:configure` | Create project config and CONFIGURE plan, then implement it |
| `/5:reconfigure` | Refresh the AGENTS.md block, rules, and project skills; propose fixes for the others |
