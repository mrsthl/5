# dev-workflow Guide

v2.0.0 collapses the old five command path into the dev-workflow command path:

```text
plan mode -> /5:implement -> /5:review
```

The package is named `foifi`.

## Architecture

The workflow separates human decisions from mechanical execution.

- The plan in `.5/planning/` is the only planning artifact. Claude Code's plan mode saves it there because `/5:configure` sets `plansDirectory`.
- There is no codebase index or scan cache. What implementation needs, such as the patterns to follow, goes into the plan.
- Nothing about a run is persisted; a rerun of `/5:implement` starts over.

Where Claude Code ships a native capability, the workflow uses it: planning happens in native plan mode, shaped by the `AGENTS.md` rules, and `/5:review` calls the built-in `code-review` skill. Codex has neither, so it gets `$5-plan` and a prose review fallback.

Code quality follows a fixed order. The repository's own standards, such as `CONTRIBUTING.md` or `CODESTYLE.md`, always win. User-level rules come next. They are `~/.claude/CLAUDE.md` and `~/.claude/rules/` (on Codex, `~/.codex/AGENTS.md`). The style skills `fowler-code-smells`, `cognitive-load`, `documentation-style`, and `baseline-conventions` set the baseline wherever the repository says nothing. The `review-style` skill checks a change against all three.

This keeps planning short and reviewable while still giving implementation agents enough structured data to work reliably.

## Plan

On Claude Code there is no plan command. Plan in native plan mode (shift+tab, or ask Claude to plan). The "Planning" section of the generated `AGENTS.md` shapes every plan, and plan mode saves it as:

```text
.5/planning/{generated-name}.md
```

On Codex, which has no plan mode, run `$5-plan`; it writes `.5/planning/{feature-name}.md`.

The plan has no prescribed structure; Claude shapes it as the change needs, with a diagram where a flow, state machine, or component relationships explain the change better than text. When the request names a ticket, Claude fetches it and confirms the content with you first.

Approving a plan means you want it built: Claude runs `/5:implement {plan-path}` right away.

## Refining A Plan

Ask Claude in plan mode to refine an existing plan, by feature name or path. It starts from the plan's content. On Codex, run `$5-plan {feature-name}` or `$5-plan {path-to-plan}`.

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
| plan mode / `$5-plan` | Create a plan, or refine an existing one |
| `/5:implement` | Implement and verify |
| `/5:review` | Review changes for correctness and standards |
| `/5:address-review-findings` | Fix clear findings, ask about real decisions |
| `/5:analyze-feature` | Document a feature with diagrams |
| `/5:configure` | Create project config and CONFIGURE plan, then implement it |
| `/5:reconfigure` | Refresh the AGENTS.md block, rules, and project skills; propose fixes for the others |
