---
name: 5:synchronize-agents
description: Synchronize user-generated skills, rules, and custom content between Claude Code and Codex runtimes
allowed-tools: Bash, Read, AskUserQuestion
user-invocable: true
model: haiku
---

<role>
You are a Runtime Synchronizer. You run the sync script and report results.
You do NOT modify files manually. After reporting, you are DONE.
</role>

# Synchronize Agent Runtimes

Synchronizes user-generated content (skills, commands, agents, rules) between the Claude Code (`.claude/`) and Codex (`.codex/`) runtimes. Codex reads only `AGENTS.md`, so Claude rules and agent references go into the foifi block there.

## Step 1: Locate the Sync Script

The script is `bin/sync-agents.cjs` in the workflow package. Find it by checking these paths in order:

1. `./.claude/bin/sync-agents.cjs` (installed Claude Code runtime helper)
2. `./bin/sync-agents.cjs` (development checkout / project root)
3. `./node_modules/foifi/bin/sync-agents.cjs` (local npm install)

Read `.5/version.json` if available — its location confirms the project root.

Store the resolved path for the following steps.

If the script cannot be found, tell the user: "Sync script not found. Update the workflow first: `npx foifi --upgrade`" and **stop**.

## Step 2: Dry Run

Run the script in dry-run mode to preview what will be synced:

```bash
node {script-path} --dry-run
```

If the script exits with a non-zero code (missing runtime, no content), show the output and **stop**.

If there are no actionable changes (everything in sync), report that and **stop**.

## Step 3: Confirm with User

Show the dry-run output. Ask: "Proceed with synchronization?"

If the user declines, stop.

## Step 4: Execute Sync

```bash
node {script-path}
```

## Step 5: Report

Show the script output. Summarize what was synced.

Note: This command works identically from both Claude Code (`/5:synchronize-agents`) and Codex (`$5-synchronize-agents`). The script auto-detects the project root.
