---
name: 5:implement
description: Implements a plan from .5/planning/ in this session. Runs build and tests, checks the result against the plan, then reviews the run's files for bugs and fixes them. Only a green run gets the standards review and a behaviour-preserving fix round. Ends with the auto-commit and a short report.
allowed-tools: Agent, Read, Write, Edit, Glob, Grep, Bash, Skill, AskUserQuestion
user-invocable: true
argument-hint: [feature-name-or-plan-path]
---

# Implement

The whole run happens without the user. Each step starts as soon as the previous one ends. Ask the user only when a review finding needs a real decision.

## Step 1: Load the Plan

Find the plan:

- If the argument is a path to a plan file, use it.
- Otherwise look in `.5/planning/` for a file named `{argument}.md`, or whose frontmatter has `feature: {argument}`. If several match, use the most recently modified one.
- Without an argument, use the most recently modified file in `.5/planning/` and name it to the user.
- If no plan matches, stop and ask the user to plan the feature first with `/5:plan`. On Claude Code, native plan mode works too. Then they rerun `/5:implement`.

Plans have no fixed shape. The feature name is the plan's `feature` frontmatter field when it has one, otherwise the file name without `.md`.

Read the plan and `.5/config.json` if it exists. When the plan starts with `Builds on {path}.`, read that file too. It comes from `/5:plan` and holds the requirements. Its sections count as part of the plan, and its feature name is the run's feature name. Nothing is persisted between runs. A rerun starts over, and work that is already done shows in the files.

Collect the standards once for this run:

- **Repository standards:** the files `.claude/skills/review-style/SKILL.md` step 2 lists that exist in this repository.
- **Style skills:** the styles listed under `## Styles` in `.claude/skills/review-style/SKILL.md`.

Repository standards win, then user-level rules, then the style skills. User-level rules are `~/.claude/CLAUDE.md` and `~/.claude/rules/` (on Codex, `~/.codex/AGENTS.md`).

## Step 2: Establish Baseline

Record `git rev-parse HEAD` as this run's **fixed point** for the review in Step 5. Record the files `git status --porcelain` lists now as **pre-run dirty files**. They hold the user's own uncommitted work.

Run the build and test commands from `.5/config.json`. Skip commands set to `none`. Keep the results in context. They let you tell pre-existing failures apart from new ones. If the baseline fails, warn and continue.

When a command cannot run at all, say so right away. Typical reasons are a missing tool or dependency, or a download the network blocks. Use this line: "Build/test cannot run here ({reason}). This run is verified only by reading the code." Carry the same line into the report, so the user knows CI is the first real check.

## Step 3: Implement

Implement the plan yourself, in this session. Your context already holds the plan and the code, so this is usually the cheapest way.

- Follow the standards in the order from Step 1. Follow the patterns the plan names.
- Make the smallest coherent change. Reuse code in this codebase first, then the standard library, native platform features and installed dependencies. Touch only the planned files and what they strictly need, such as their tests or an import site. A new dependency needs a reason from the plan.
- Stop and ask when the plan leaves a product decision open, or when it would need an unplanned auth, schema or public API change. A guess there is expensive to undo.

Subagents are optional. Use them when parts of the plan are clearly independent and running them in parallel saves time, or when a part benefits from a fresh view. Give each one its files, the relevant part of the plan and the standards. Tell them not to build or test, because parallel builds get in each other's way. You run build and test afterwards in Step 4.

## Step 4: Check

1. Run the configured build and test commands once. Fix what this run broke. A failure the baseline already had is pre-existing and only goes into the report.
2. Check completeness. Every part of the plan is built, and each requirement or acceptance criterion the plan states is met.
3. Check scope with `git status --short`, `git diff HEAD` and the full contents of untracked files, since `git diff HEAD` leaves those out. Drift is a changed file that is not a planned target, its test, a needed import site or a file a repository standard requires. Drift is also a dependency the plan does not require, work the plan rules out or defers, and abstraction or configurability the plan does not ask for.

Step 4 passes when build and test are green or fail only where the baseline already failed, every part of the plan is built, and every requirement and acceptance criterion is met. Otherwise it fails. A failed Step 4 blocks the commit in Step 6, because a half-built change should not be committed as done. When build or test cannot run here, Step 4 rests on reading the code, and the report says so.

Drift does not fail the run. It goes into the report.

## Step 5: Review

Review and fix the run's files before the commit, so the fixes land in the same commit. Bugs come first, because a standards fix on broken code is wasted work. Clear findings are fixed without asking.

1. Run `/5:review bugs since {fixed-point} files: {run-files} feature: {feature-name} dirty: {dirty-files}`. Use the fixed point and the pre-run dirty files from Step 2, and `dirty: none` when there are none. `{run-files}` lists the files this run created, modified or deleted. That keeps the user's earlier changes out of the review. The review hands its findings to `/5:address-review-findings` with `pass: bugs`.
2. On Claude Code the bug pass runs `code-review` in the background, which ends the turn. When the result arrives, `/5:review` resumes from `.review-handoff.json` and runs `/5:address-review-findings`. After that, this run continues with the next item of this step. It is the same run, so do not invoke `/5:implement` again. When the bug pass has no findings, `/5:review` comes back here directly, and the code counts as green when Step 4 passed. The user does not need to trigger anything.

   The context may have been compacted during the wait. So when `.5/features/{feature-name}/.review-handoff.json` exists, read the fixed point, the run files and the dirty paths from it, then delete it. When you no longer know the result of Step 4, run Step 4 again.
3. Go on only when build and test are green. They are green when `/5:address-review-findings` reported `Review findings addressed: yes`, or when no fix was applied and Step 4 passed. Otherwise skip to the report.
4. Run `/5:review standards since {fixed-point} files: {run-files} feature: {feature-name} dirty: {dirty-files}`. It hands off with `pass: standards`. The fixes of this pass keep behaviour exactly the same. The code is green when no fix was applied or it reported `Review findings addressed: yes`.

## Step 6: Auto-commit

Commit once for the run when `.5/config.json` has `git.autoCommit: true`, Step 4 passed and Step 5 left the code green.

1. Stage only the files this run changed, including the review fixes. Leave pre-run dirty files unstaged, because they hold the user's own unfinished work. Leave every file whose name starts with `.env` unstaged too, because it may hold secrets. List both in the report.
2. Build the message from `git.commitMessage.pattern`. Replace `{ticket-id}` with the ticket the plan or the branch name gives, or leave it empty. Replace `{short-description}` with a short summary of the change. Trim leftover whitespace and punctuation when the ticket is empty.
3. Commit.

When a review fix left build, tests, e2e or lint failing, do not commit. Report it instead. With no changed files, skip the commit. On a commit error, report it and do not retry with broader paths. When `git.autoCommit` is missing or `false`, do not commit.

## Step 7: Report

Keep it short. One line each:

- **Status:** completed or failed. When it failed, name the issues and suggest rerunning `/5:implement {feature-name}` after fixing them.
- **Verification:** the build and test result, pre-existing failures and unmet requirements or acceptance criteria.
- **Review:** the findings count for the bug round and the standards round, how many were fixed without asking, how many you asked about, and every failed fix.
- **Not verified locally:** the line from Step 2, when build or test could not run here.
- **Scope:** the drift from Step 4. Suggest `/5:lean-check {feature-name}` when there is any.
- **Skipped:** what you deliberately did not build, so the omission stays visible.
- **Commit:** the commit, or why there was none.
- **Not committed:** pre-run dirty files the run changed, so the user commits them. Also every `.env*` file the run changed.
