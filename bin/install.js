#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const readline = require('readline');

// Active runtime ('claude' or 'codex') — set once in main()
let activeRuntime = 'claude';

// ANSI colors for terminal output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  red: '\x1b[31m'
};

const log = {
  info: (msg) => console.log(`${colors.blue}ℹ${colors.reset} ${msg}`),
  success: (msg) => console.log(`${colors.green}✓${colors.reset} ${msg}`),
  warn: (msg) => console.log(`${colors.yellow}⚠${colors.reset} ${msg}`),
  error: (msg) => console.log(`${colors.red}✗${colors.reset} ${msg}`),
  header: (msg) => console.log(`\n${colors.bright}${msg}${colors.reset}\n`)
};

// Version comparison (semver, including pre-release ordering)
function compareVersions(v1, v2) {
  const parsed1 = parseSemver(v1);
  const parsed2 = parseSemver(v2);

  for (let i = 0; i < 3; i++) {
    if (parsed1.core[i] > parsed2.core[i]) return 1;
    if (parsed1.core[i] < parsed2.core[i]) return -1;
  }

  return comparePrerelease(parsed1.prerelease, parsed2.prerelease);
}

function parseSemver(version) {
  const normalized = String(version || '').trim().replace(/^v/, '').split('+')[0];
  const prereleaseIndex = normalized.indexOf('-');
  const corePart = prereleaseIndex === -1 ? normalized : normalized.slice(0, prereleaseIndex);
  const prereleasePart = prereleaseIndex === -1 ? '' : normalized.slice(prereleaseIndex + 1);
  const core = corePart.split('.').slice(0, 3).map(part => parseInt(part, 10) || 0);
  while (core.length < 3) core.push(0);

  return {
    core,
    prerelease: prereleasePart ? prereleasePart.split(/[.-]/) : []
  };
}

function comparePrerelease(pre1, pre2) {
  if (pre1.length === 0 && pre2.length === 0) return 0;
  if (pre1.length === 0) return 1;
  if (pre2.length === 0) return -1;

  const length = Math.max(pre1.length, pre2.length);
  for (let i = 0; i < length; i++) {
    const id1 = pre1[i];
    const id2 = pre2[i];
    if (id1 === undefined) return -1;
    if (id2 === undefined) return 1;
    if (id1 === id2) continue;

    const id1Numeric = /^[0-9]+$/.test(id1);
    const id2Numeric = /^[0-9]+$/.test(id2);
    if (id1Numeric && id2Numeric) {
      const n1 = parseInt(id1, 10);
      const n2 = parseInt(id2, 10);
      if (n1 > n2) return 1;
      if (n1 < n2) return -1;
      continue;
    }
    if (id1Numeric) return -1;
    if (id2Numeric) return 1;
    return id1 > id2 ? 1 : -1;
  }

  return 0;
}

// Get installed version from .5/version.json
// Reads per-runtime version when available (runtimes[activeRuntime].packageVersion),
// falling back to top-level packageVersion for backward compatibility.
function getInstalledVersion(isGlobal) {
  const versionFile = path.join(getDataPath(isGlobal), 'version.json');
  if (!fs.existsSync(versionFile)) return null;

  try {
    const data = JSON.parse(fs.readFileSync(versionFile, 'utf8'));
    return (data.runtimes && data.runtimes[activeRuntime] && data.runtimes[activeRuntime].packageVersion)
      || data.packageVersion
      || null;
  } catch (e) {
    return null; // Corrupted file, treat as missing
  }
}

// Get package version from package.json
function getPackageVersion() {
  const pkgPath = path.join(getPackageRoot(), 'package.json');
  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
  return pkg.version;
}

function getPackageRoot() {
  return path.join(__dirname, '..');
}

// Get full version info
function getVersionInfo(targetPath, isGlobal) {
  const exists = checkExistingInstallation(targetPath);
  if (!exists) {
    return { exists: false };
  }

  const installed = getInstalledVersion(isGlobal);
  const available = getPackageVersion();

  if (!installed) {
    // Legacy install without version.json
    return {
      exists: true,
      installed: null,
      available,
      needsUpdate: true,
      legacy: true
    };
  }

  const needsUpdate = compareVersions(installed, available) < 0;

  return {
    exists: true,
    installed,
    available,
    needsUpdate
  };
}

// Parse CLI arguments
function parseArgs() {
  const args = process.argv.slice(2);
  const options = {
    global: false,
    local: false,
    uninstall: false,
    upgrade: false,
    check: false,
    help: false,
    runtime: 'claude' // 'claude' or 'codex'
  };

  for (const arg of args) {
    if (arg === '--global' || arg === '-g') options.global = true;
    else if (arg === '--local' || arg === '-l') options.local = true;
    else if (arg === '--uninstall' || arg === '-u') options.uninstall = true;
    else if (arg === '--upgrade' || arg === '--force' || arg === '-U') options.upgrade = true;
    else if (arg === '--check') options.check = true;
    else if (arg === '--help' || arg === '-h') options.help = true;
    else if (arg === '--codex') options.runtime = 'codex';
  }

  // Default to local if neither specified
  if (!options.global && !options.local && !options.uninstall) {
    options.local = true;
  }

  return options;
}

// Show help message
function showHelp() {
  console.log(`
${colors.bright}dev-workflow Installer${colors.reset}

Usage: npx foifi [options]

Options:
  --global, -g      Install to ~/.claude/ (available across all projects)
  --local, -l       Install to ./.claude/ (project-specific, default)
  --codex           Install for Codex CLI (to ~/.codex/ or ./.codex/)
  --upgrade, -U     Upgrade to latest version (auto-update, no prompt)
  --force           Alias for --upgrade
  --check           Check installed version and available updates
  --uninstall, -u   Remove installation from current directory
  --help, -h        Show this help message

Examples:
  npx foifi              # Install locally for Claude Code
  npx foifi --global     # Install globally for Claude Code
  npx foifi --codex      # Install locally for Codex CLI
  npx foifi --codex -g   # Install globally for Codex CLI
  npx foifi --upgrade    # Auto-update to latest version
  npx foifi --check      # Check version without updating
  npx foifi --uninstall  # Remove from current directory
`);
}

// Get config directory name for active runtime
function getRuntimeDirName() {
  if (activeRuntime === 'codex') return '.codex';
  return '.claude';
}

// Get installation target path (.claude/ or .codex/ directory)
function getTargetPath(isGlobal) {
  const dirName = getRuntimeDirName();
  if (isGlobal) {
    if (activeRuntime === 'codex' && process.env.CODEX_HOME) {
      return process.env.CODEX_HOME;
    }
    const homeDir = process.env.HOME || process.env.USERPROFILE;
    return path.join(homeDir, dirName);
  }
  return path.join(process.cwd(), dirName);
}

// Get data path (.5/ directory for config, version, features)
// Local installs: <project>/.5 (project root)
// Global installs: ~/<runtime-dir>/.5 (alongside global install)
function getDataPath(isGlobal) {
  if (isGlobal) {
    return path.join(getTargetPath(true), '.5');
  }
  return path.join(process.cwd(), '.5');
}

// Migrate data from old .claude/.5/ to new .5/ location (local installs only)
// This runs during upgrades so existing users don't lose config/features/version data.
function migrateDataDir(isGlobal) {
  // Global installs: old and new paths are both ~/.claude/.5 — no migration needed
  if (isGlobal) return;

  const oldDir = path.join(process.cwd(), '.claude', '.5');
  const newDir = getDataPath(false); // <project>/.5

  if (!fs.existsSync(oldDir)) return;

  // If new dir doesn't exist, move everything over
  if (!fs.existsSync(newDir)) {
    fs.mkdirSync(newDir, { recursive: true });
  }

  // Copy all files/dirs from old to new (skip files that already exist in new)
  copyDirMerge(oldDir, newDir);

  // Remove old directory
  removeDir(oldDir);
  log.success('Migrated .claude/.5/ → .5/');
}

// Copy directory recursively, skipping files that already exist at destination
function copyDirMerge(src, dest) {
  if (!fs.existsSync(dest)) {
    fs.mkdirSync(dest, { recursive: true });
  }

  const entries = fs.readdirSync(src, { withFileTypes: true });

  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);

    if (entry.isDirectory()) {
      copyDirMerge(srcPath, destPath);
    } else if (!fs.existsSync(destPath)) {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

// Get source path (package installation directory)
function getSourcePath() {
  // When installed via npm, __dirname is <install-location>/bin
  // Source files are in <install-location>/src
  return path.join(getPackageRoot(), 'src');
}

function getPackageBinPath() {
  return path.join(getPackageRoot(), 'bin');
}

// Copy directory recursively
function copyDir(src, dest) {
  if (!fs.existsSync(dest)) {
    fs.mkdirSync(dest, { recursive: true });
  }

  const entries = fs.readdirSync(src, { withFileTypes: true });

  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);

    if (entry.isDirectory()) {
      copyDir(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

function copyWorkflowHelperBins(targetPath) {
  const managed = getWorkflowManagedFiles();
  if (!managed.binHelpers || managed.binHelpers.length === 0) return;

  const binSrc = getPackageBinPath();
  const binDest = path.join(targetPath, 'bin');
  if (!fs.existsSync(binDest)) {
    fs.mkdirSync(binDest, { recursive: true });
  }

  for (const binHelper of managed.binHelpers) {
    const src = path.join(binSrc, binHelper);
    const dest = path.join(binDest, binHelper);
    if (fs.existsSync(src)) {
      fs.copyFileSync(src, dest);
    }
  }
}

// Remove a directory recursively. fs.rmSync removes a symlink itself and never follows it,
// so a link planted in a checkout cannot redirect the deletion outside the project.
function removeDir(dir) {
  fs.rmSync(dir, { recursive: true, force: true });
}

// Files removed from the package over time. Upgrades from installs with a manifest find
// removals by manifest diffing; this list covers installs that predate the manifest, and
// uninstall uses it to clear leftovers.
const LEGACY_REMOVED_FILES = [
  'agents/feature-planner.md',
  'agents/implementation-planner.md',
  'agents/review-processor.md',
  'agents/step-executor.md',
  'agents/integration-agent.md',
  'agents/step-fixer.md',
  'agents/step-verifier.md',
  'templates/STACK.md',
  'templates/STRUCTURE.md',
  'templates/INTEGRATIONS.md',
  'commands/5/plan-feature.md',
  'commands/5/plan-implementation.md',
  'commands/5/implement-feature.md',
  'commands/5/verify.md',
  'commands/5/verify-implementation.md',
  'commands/5/review-code.md',
  'commands/5/quick-implement.md',
  'agents/component-executor.md',
  'templates/workflow/FEATURE-SPEC.md',
  'templates/workflow/VERIFICATION-REPORT.md',
  'skills/5-plan-feature',
  'skills/5-plan-implementation',
  'skills/5-implement-feature',
  'skills/5-verify',
  'skills/5-verify-implementation',
  'skills/5-review-code',
  'skills/5-quick-implement',
  'skills/configure-project',
  // v2.2: native plan mode replaces the plan guard; /5:plan absorbed discuss-feature
  'hooks/plan-guard.js',
  'commands/5/unlock.md',
  'commands/5/discuss-feature.md',
  'templates/workflow/STATE.json',
  'skills/5-unlock',
  'skills/5-discuss-feature',
  // Plans live in .5/planning/; no codebase index, scan cache, generated docs, or split
  'commands/5/split.md',
  'skills/5-split',
  'skills/use-index',
  'skills/configure-docs-index',
  'templates/ARCHITECTURE.md',
  'templates/CONCERNS.md',
  'templates/CONVENTIONS.md',
  'templates/TESTING.md',
  // Lean core: Claude Code covers commits, READMEs, and PR replies natively; patterns now live in rules
  'commands/5/commit.md',
  // Claude Code plans in native plan mode under the AGENTS.md Planning rules; $5-plan stays for Codex
  'commands/5/plan.md',
  'commands/5/apply-review-findings.md',
  'commands/5/triage-pr-comments.md',
  'commands/5/reply-pr-comments.md',
  'skills/5-commit',
  'skills/5-apply-review-findings',
  'skills/5-triage-pr-comments',
  'skills/5-reply-pr-comments',
  'skills/generate-readme',
  'skills/configure-skills',
  'hooks/config-guard.js',
  'templates/workflow/FIX-PLAN.md',
  // Plans have no fixed shape; plan mode and $5-plan decide it
  'templates/workflow/PLAN.md',
  'templates/workflow/PLAN-COMPACT.md',
  'templates/workflow/REVIEW-SUMMARY.md',
  // Scripts run as CommonJS (.cjs) so a project's "type": "module" cannot break them
  'hooks/statusline.js',
  'hooks/check-updates.js',
  'hooks/check-reconfig.js',
  'hooks/dependency-guard.js',
  'bin/sync-agents.js'
];

// Get list of workflow-owned files/directories (not user-created)
function getWorkflowManagedFiles() {
  return {
    // Commands: only the 5/ namespace
    commands: ['5'],

    // Codex-only commands, installed as skills/5-{name}: Claude Code covers them natively
    codexCommands: ['plan.md'],

    // Agents: separate agent files referenced by commands via agent: frontmatter
    agents: [
      'step-executor-agent.md',
      'step-orchestrator-agent.md',
      'verification-agent.md'
    ],

    // Workflows: Claude Code only (Workflow tool). Not installed for Codex.
    workflows: [
      '5-implement.js'
    ],

    // Skills: specific skill directories
    skills: [
      'configure-agents-md',
      'configure-rules',
      'configure-project-skills',
      // Review styles: review-style runs one reviewer per style listed in its SKILL.md
      'review-style',
      'fowler-code-smells',
      'cognitive-load',
      'documentation-style',
      'baseline-conventions'
    ],

    // Hooks: specific hook files
    hooks: [
      'statusline.cjs',
      'check-updates.cjs',
      'check-reconfig.cjs',
      'dependency-guard.cjs'
    ],

    // References: lookup tables and schemas read on-demand by commands
    references: [
      'configure-tables.md'
    ],

    // Helper binaries: runtime scripts invoked by commands
    binHelpers: [
      'sync-agents.cjs'
    ],

    // Templates: specific template files
    templates: [
      // Project instructions template
      'AGENTS.md',
      // Workflow output templates
      'workflow/REVIEW-FINDINGS.md'
    ]
  };
}

// Flatten getWorkflowManagedFiles() into a list of relative paths (relative to target dir)
function getFileManifest() {
  if (activeRuntime === 'codex') return getCodexFileManifest();

  const managed = getWorkflowManagedFiles();
  const manifest = [];

  // Commands are directories
  for (const cmd of managed.commands) {
    manifest.push(`commands/${cmd}`);
  }

  // Agents are files
  for (const agent of managed.agents) {
    manifest.push(`agents/${agent}`);
  }

  // Workflows are files (Claude Code only)
  if (managed.workflows) {
    for (const wf of managed.workflows) {
      manifest.push(`workflows/${wf}`);
    }
  }

  // Skills are directories
  for (const skill of managed.skills) {
    manifest.push(`skills/${skill}`);
  }

  // Hooks are files
  for (const hook of managed.hooks) {
    manifest.push(`hooks/${hook}`);
  }

  // Templates are files (may include nested paths like workflow/REVIEW-FINDINGS.md)
  for (const template of managed.templates) {
    manifest.push(`templates/${template}`);
  }

  // References are files
  if (managed.references) {
    for (const ref of managed.references) {
      manifest.push(`references/${ref}`);
    }
  }

  if (managed.binHelpers) {
    for (const binHelper of managed.binHelpers) {
      manifest.push(`bin/${binHelper}`);
    }
  }

  return manifest;
}

// ── Codex conversion functions ──────────────────────────────────────────────

// Extract YAML frontmatter and body from a markdown file
function extractFrontmatterAndBody(content) {
  const match = content.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!match) return { frontmatter: null, body: content };
  return { frontmatter: match[1], body: match[2] };
}

// Extract a single field value from YAML frontmatter (simple key: value)
function extractFrontmatterField(frontmatter, field) {
  if (!frontmatter) return null;
  const match = frontmatter.match(new RegExp(`^${field}:\\s*(.+)$`, 'm'));
  return match ? match[1].trim() : null;
}

// Convert /5:command-name references to $5-command-name (Codex skill mentions)
function convertSlashCommandsToCodexMentions(content) {
  return content.replace(/\/5:([a-z0-9-]+)/g, (_, name) => `$5-${name}`);
}

// Convert Claude command markdown to Codex-compatible content
function convertClaudeToCodexMarkdown(content) {
  let converted = convertSlashCommandsToCodexMentions(content);
  // Codex has no path-scoped rules: rule files live in .5/rules/ and AGENTS.md indexes them.
  // Map them before the general rewrite, which would point them at .codex/rules/.
  // Home paths such as ~/.claude/ stay unchanged, because they name the user's own files.
  converted = converted.replace(/(?<!~\/)\.claude\/rules\b/g, '.5/rules');
  // Replace .claude/ path references with .codex/
  converted = converted.replace(/(?<!~\/)\.claude\//g, '.codex/');
  converted = convertClaudeSetupCommandsToCodexNotes(converted);
  return converted;
}

function convertClaudeSetupCommandsToCodexNotes(content) {
  return content
    .replace(
      /1\. "Install now \(recommended\)" — run `claude mcp add context7 -- npx -y @anthropic-ai\/claude-code-mcp-server-context7` via Bash/g,
      '1. "Install now" — not supported automatically in Codex; install Context7 using your Codex MCP setup outside this workflow, then rerun configuration'
    )
    .replace(
      /- If user selects "Install now": execute the install command/g,
      '- If user selects "Install now": explain that Codex cannot run the Claude Code installer command; leave `tools.context7.available = false` unless Context7 is already detected'
    );
}

// Generate the adapter header that teaches Codex how to map Claude Code concepts
function getCodexSkillAdapterHeader(skillName) {
  const invocation = `$${skillName}`;
  return `<codex_skill_adapter>
## Skill Invocation
- This skill is invoked by mentioning \`${invocation}\`.
- Treat all user text after \`${invocation}\` as the skill argument.

## Tool Mapping (Claude Code → Codex)
This skill was authored for Claude Code. Map these tool references:

| Claude Code | Codex Equivalent |
|-------------|------------------|
| \`AskUserQuestion\` | Ask the user directly in conversation |
| \`Agent(subagent_type="Explore")\` | \`spawn_agent(agent_type="explorer", model="gpt-5.4-mini", reasoning_effort="low", message="...")\` |
| \`Agent(prompt="...", model="haiku")\` | \`spawn_agent(model="gpt-5.4-mini", reasoning_effort="low", message="...")\` |
| \`Agent(prompt="...", model="sonnet")\` | \`spawn_agent(model="gpt-5.4", reasoning_effort="medium", message="...")\` |
| \`Agent(prompt="...", model="opus", effort="medium")\` | \`spawn_agent(model="gpt-5.4", reasoning_effort="high", message="...")\` |
| \`Agent(prompt="...")\` | \`spawn_agent(model="gpt-5.4-mini", reasoning_effort="low", message="...")\` unless the prompt explicitly requires complex reasoning |
| \`Read\` | \`read_file\` |
| \`Write\` | \`write_file\` |
| \`Edit\` | \`patch\` |
| \`Bash\` | \`shell\` |
| \`Glob\` | \`glob\` / \`list_directory\` |
| \`Grep\` | \`grep\` / \`search\` |
| \`Workflow\` | Not available — run the command's prose fallback loop instead |
| \`Skill(skill="code-review")\` | Not available — run the command's prose fallback loop instead |
| \`Skill(skill="security-review")\` | Not available — skip it; the prose review fallback of \`$5-review\` covers security |
| \`Skill(skill="review-style", args="...")\` | Read \`.codex/skills/review-style/SKILL.md\` and follow it with the same arguments |
| \`EnterPlanMode\` | Not available — run the command's prose fallback loop instead |

## Model Mapping (single source of truth)
When a skill, plan, or execution-graph component names a model, map it to Codex as:

| Named model | Codex model | reasoning_effort |
|-------------|-------------|------------------|
| \`haiku\` (or unset) | \`gpt-5.4-mini\` | \`low\` |
| \`sonnet\` | \`gpt-5.4\` | \`medium\` |
| \`opus\` | \`gpt-5.4\` | \`high\` |
| Explore / explorer agent | \`gpt-5.4-mini\` (\`agent_type: explorer\`) | \`low\` |

This table is authoritative — skill bodies do not repeat per-call model mappings.

## Codex Token Budget
- Default to \`gpt-5.4-mini\` with \`reasoning_effort: low\` for exploration, orchestration, simple implementation, and mechanical file edits.
- Use \`gpt-5.4\` with \`reasoning_effort: medium\` for ordinary logic and final verification with meaningful logic review.
- Use \`gpt-5.4\` with \`reasoning_effort: high\` only for complex logic, cross-module behavior, security-sensitive changes, data migrations, public API contracts, or retries after failure.
- Use stronger models only when a previous cheaper attempt failed for reasoning reasons.
- Keep the parent skill context lean: delegate read-heavy exploration to explorer agents and pass only compact findings, target paths, pattern references, and command summaries between agents.

## Guard Rules (Codex has no plan mode)
Claude Code enforces these at the harness level via native plan mode. Codex has no equivalent, so honour them yourself while running \`$5-plan\`, **until the user approves the plan**:
- Do NOT write any file — the plan is written only after approval
- Do NOT write source code
- Do NOT spawn implementation agents — only Explore/research agents

After approval, \`$5-plan\` saves the plan in \`.5/planning/\` and hands it to \`$5-implement\`.

## Update & Migration Notices (replaces statusline hooks)
At the very start of this skill, before doing anything else, read these two files if they exist:
- \`.5/.update-cache.json\` — if \`latestAvailableVersion\` is set, compare it to \`packageVersion\` in \`.5/version.json\`. If a newer version is available, tell the user: "foifi update available: <version> — run \`npx foifi --codex --upgrade\` to update."
- \`.5/.migration-v*\` — if a file such as \`.5/.migration-v4\` exists, tell the user: "You upgraded foifi to a new major version. Run \`$5-reconfigure\` to update your project configuration."

Show each applicable notice once at the top of your response, then continue with the skill normally. Do not abort the skill because of a notice.
</codex_skill_adapter>`;
}

// Convert a Claude command .md file into a Codex SKILL.md
function convertClaudeCommandToCodexSkill(content, skillName) {
  const converted = convertClaudeToCodexMarkdown(content);
  const { frontmatter, body } = extractFrontmatterAndBody(converted);

  let description = `Run dev-workflow: ${skillName}`;
  if (frontmatter) {
    const maybeDesc = extractFrontmatterField(frontmatter, 'description');
    if (maybeDesc) description = maybeDesc;
  }

  // Truncate description for metadata
  const shortDesc = description.length > 180 ? `${description.slice(0, 177)}...` : description;
  const adapter = getCodexSkillAdapterHeader(skillName);

  return `---
name: ${skillName}
description: ${description}
metadata:
  short-description: ${shortDesc}
---

${adapter}

${body.trimStart()}`;
}

// Convert a Claude SKILL.md to Codex-compatible SKILL.md (lighter conversion, no adapter needed for skills)
function convertClaudeSkillToCodexSkill(content) {
  return convertClaudeToCodexMarkdown(content);
}

// Command files that become Codex skills: the shared commands/5/ plus the Codex-only codex-commands/
// (Claude Code covers those natively, e.g. plan mode replaces /5:plan).
function getCodexCommandFiles(sourcePath) {
  const toEntry = (dir, file) => ({ name: file.replace('.md', ''), file: path.join(dir, file) });
  const sharedDir = path.join(sourcePath, 'commands', '5');
  const shared = fs.existsSync(sharedDir)
    ? fs.readdirSync(sharedDir).filter(f => f.endsWith('.md')).map(f => toEntry(sharedDir, f))
    : [];
  const codexDir = path.join(sourcePath, 'codex-commands');
  const codexOnly = getWorkflowManagedFiles().codexCommands
    .filter(f => fs.existsSync(path.join(codexDir, f)))
    .map(f => toEntry(codexDir, f));
  return [...shared, ...codexOnly];
}

// Get file manifest for Codex installs (skills-based structure)
function getCodexFileManifest() {
  const managed = getWorkflowManagedFiles();
  const manifest = [];

  // Commands become skills: each command file becomes skills/5-{name}/SKILL.md
  for (const { name } of getCodexCommandFiles(getSourcePath())) {
    manifest.push(`skills/5-${name}`);
  }

  // Original skills also become Codex skills
  for (const skill of managed.skills) {
    manifest.push(`skills/${skill}`);
  }

  // Agents are copied as-is for Codex skills that reference .codex/agents/
  for (const agent of managed.agents) {
    manifest.push(`agents/${agent}`);
  }

  // Templates are copied as-is
  for (const template of managed.templates) {
    manifest.push(`templates/${template}`);
  }

  // References are copied as-is
  if (managed.references) {
    for (const ref of managed.references) {
      manifest.push(`references/${ref}`);
    }
  }

  if (managed.binHelpers) {
    for (const binHelper of managed.binHelpers) {
      manifest.push(`bin/${binHelper}`);
    }
  }

  return manifest;
}

// ── End Codex conversion functions ──────────────────────────────────────────

// Selectively update only workflow-managed files, preserve user content
function selectiveUpdate(targetPath, sourcePath) {
  const managed = getWorkflowManagedFiles();

  // Update commands/5/ only
  const commandsSrc = path.join(sourcePath, 'commands', '5');
  const commandsDest = path.join(targetPath, 'commands', '5');
  if (fs.existsSync(commandsSrc)) {
    if (fs.existsSync(commandsDest)) {
      removeDir(commandsDest);
    }
    copyDir(commandsSrc, commandsDest);
    log.success('Updated commands/5/');
  }

  // Update specific agents (referenced by commands via agent: frontmatter)
  if (managed.agents.length > 0) {
    const agentsSrc = path.join(sourcePath, 'agents');
    const agentsDest = path.join(targetPath, 'agents');
    if (!fs.existsSync(agentsDest)) {
      fs.mkdirSync(agentsDest, { recursive: true });
    }
    for (const agent of managed.agents) {
      const src = path.join(agentsSrc, agent);
      const dest = path.join(agentsDest, agent);
      if (fs.existsSync(src)) {
        fs.copyFileSync(src, dest);
      }
    }
    log.success('Updated agents/ (workflow files only)');
  }

  // Update workflow scripts (Claude Code only — Workflow tool)
  if (managed.workflows && managed.workflows.length > 0) {
    const workflowsSrc = path.join(sourcePath, 'workflows');
    const workflowsDest = path.join(targetPath, 'workflows');
    if (!fs.existsSync(workflowsDest)) {
      fs.mkdirSync(workflowsDest, { recursive: true });
    }
    for (const wf of managed.workflows) {
      const src = path.join(workflowsSrc, wf);
      const dest = path.join(workflowsDest, wf);
      if (fs.existsSync(src)) {
        fs.copyFileSync(src, dest);
      } else {
        log.warn(`Workflow source missing, skipped: ${wf}`);
      }
    }
    log.success('Updated workflows/ (workflow files only)');
  }

  // Update specific skills
  const skillsSrc = path.join(sourcePath, 'skills');
  const skillsDest = path.join(targetPath, 'skills');
  if (!fs.existsSync(skillsDest)) {
    fs.mkdirSync(skillsDest, { recursive: true });
  }
  for (const skill of managed.skills) {
    const src = path.join(skillsSrc, skill);
    const dest = path.join(skillsDest, skill);
    if (fs.existsSync(src)) {
      if (fs.existsSync(dest)) {
        removeDir(dest);
      }
      copyDir(src, dest);
    }
  }
  log.success('Updated skills/ (workflow skills only)');

  // Update specific hooks
  const hooksSrc = path.join(sourcePath, 'hooks');
  const hooksDest = path.join(targetPath, 'hooks');
  if (!fs.existsSync(hooksDest)) {
    fs.mkdirSync(hooksDest, { recursive: true });
  }
  for (const hook of managed.hooks) {
    const src = path.join(hooksSrc, hook);
    const dest = path.join(hooksDest, hook);
    if (fs.existsSync(src)) {
      fs.copyFileSync(src, dest);
    }
  }
  log.success('Updated hooks/ (workflow files only)');

  // Update specific templates (including nested directories like workflow/)
  const templatesSrc = path.join(sourcePath, 'templates');
  const templatesDest = path.join(targetPath, 'templates');
  if (!fs.existsSync(templatesDest)) {
    fs.mkdirSync(templatesDest, { recursive: true });
  }
  for (const template of managed.templates) {
    const src = path.join(templatesSrc, template);
    const dest = path.join(templatesDest, template);
    if (fs.existsSync(src)) {
      // Ensure parent directory exists for nested paths (e.g., workflow/REVIEW-FINDINGS.md)
      const destDir = path.dirname(dest);
      if (!fs.existsSync(destDir)) {
        fs.mkdirSync(destDir, { recursive: true });
      }
      fs.copyFileSync(src, dest);
    }
  }
  log.success('Updated templates/ (workflow files only)');

  // Update specific references
  if (managed.references && managed.references.length > 0) {
    const referencesSrc = path.join(sourcePath, 'references');
    const referencesDest = path.join(targetPath, 'references');
    if (!fs.existsSync(referencesDest)) {
      fs.mkdirSync(referencesDest, { recursive: true });
    }
    for (const ref of managed.references) {
      const src = path.join(referencesSrc, ref);
      const dest = path.join(referencesDest, ref);
      if (fs.existsSync(src)) {
        fs.copyFileSync(src, dest);
      }
    }
    log.success('Updated references/ (workflow files only)');
  }

  // Update helper binaries used by runtime commands
  if (managed.binHelpers && managed.binHelpers.length > 0) {
    const binSrc = getPackageBinPath();
    const binDest = path.join(targetPath, 'bin');
    if (!fs.existsSync(binDest)) {
      fs.mkdirSync(binDest, { recursive: true });
    }
    for (const binHelper of managed.binHelpers) {
      const src = path.join(binSrc, binHelper);
      const dest = path.join(binDest, binHelper);
      if (fs.existsSync(src)) {
        fs.copyFileSync(src, dest);
      }
    }
    log.success('Updated bin/ (workflow helper binaries)');
  }
}

// Clean up files that were previously installed but are no longer managed
function cleanupOrphanedFiles(targetPath, dataDir) {
  const versionFile = path.join(dataDir, 'version.json');
  const currentManifest = getFileManifest();
  const currentSet = new Set(currentManifest);

  let oldManifest = null;
  if (fs.existsSync(versionFile)) {
    try {
      const data = JSON.parse(fs.readFileSync(versionFile, 'utf8'));
      // Prefer per-runtime manifest to avoid cross-runtime orphan cleanup
      oldManifest = (data.runtimes && data.runtimes[activeRuntime] && data.runtimes[activeRuntime].manifest)
        || data.manifest
        || null;
    } catch (e) {
      // Corrupted file, treat as no manifest
    }
  }

  if (oldManifest) {
    // Manifest exists: diff old vs current, delete orphans
    const installRoot = path.resolve(targetPath) + path.sep;
    for (const entry of oldManifest) {
      if (!currentSet.has(entry)) {
        const fullPath = path.resolve(targetPath, entry);
        // version.json may come from the checkout, so an entry must stay inside the install dir
        if (!fullPath.startsWith(installRoot)) continue;
        if (fs.existsSync(fullPath)) {
          const stat = fs.statSync(fullPath);
          if (stat.isDirectory()) {
            removeDir(fullPath);
          } else {
            fs.unlinkSync(fullPath);
          }
          log.info(`Removed orphaned: ${entry}`);
        }
      }
    }
  } else {
    // No manifest (legacy upgrade): use static legacy removals list
    for (const entry of LEGACY_REMOVED_FILES) {
      const fullPath = path.join(targetPath, entry);
      if (fs.existsSync(fullPath)) {
        const stat = fs.statSync(fullPath);
        if (stat.isDirectory()) {
          removeDir(fullPath);
        } else {
          fs.unlinkSync(fullPath);
        }
        log.info(`Removed legacy orphan: ${entry}`);
      }
    }
  }
}

// Ensure .5/.gitignore exists and contains transient runtime files
function ensureDotFiveGitignore(dataDir) {
  const gitignorePath = path.join(dataDir, '.gitignore');
  const entries = ['.update-cache.json', '.migration-v*', '.reconfig-reminder', '.dependency-guard.json'];
  if (fs.existsSync(gitignorePath)) {
    let content = fs.readFileSync(gitignorePath, 'utf8');
    for (const entry of entries) {
      if (!content.includes(entry)) {
        content += '\n' + entry;
      }
    }
    fs.writeFileSync(gitignorePath, content.trimEnd() + '\n');
  } else {
    fs.writeFileSync(gitignorePath, entries.join('\n') + '\n');
  }
}

// Write (or update) version.json, preserving per-runtime state for other runtimes.
// - Reads existing file to preserve the other runtime's runtimes[] entry.
// - Writes runtimes[activeRuntime] with current version + manifest.
// - Top-level packageVersion = minimum across all runtime versions (so hooks
//   detect an update if ANY runtime is behind).
function writeVersionJson(dataDir, isGlobal, version) {
  const versionFile = path.join(dataDir, 'version.json');
  const now = new Date().toISOString();

  let existing = {};
  if (fs.existsSync(versionFile)) {
    try {
      existing = JSON.parse(fs.readFileSync(versionFile, 'utf8'));
    } catch (e) {
      existing = {};
    }
  }

  const runtimes = existing.runtimes || {};
  runtimes[activeRuntime] = {
    packageVersion: version,
    lastUpdated: now,
    manifest: getFileManifest()
  };

  // Top-level packageVersion = min across all runtime versions
  const runtimeVersions = Object.values(runtimes).map(r => r.packageVersion).filter(Boolean);
  const minVersion = runtimeVersions.reduce((min, v) => compareVersions(v, min) < 0 ? v : min, version);

  // Backfill configuredAt from config.json mtime for projects that predate the field
  let configuredAt = existing.configuredAt;
  let configuredAtCommit = existing.configuredAtCommit;
  if (!configuredAt) {
    const configFile = path.join(dataDir, 'config.json');
    if (fs.existsSync(configFile)) {
      try {
        configuredAt = fs.statSync(configFile).mtime.toISOString();
      } catch (e) {}
    }
  }

  const versionData = {
    packageVersion: minVersion,
    installedAt: existing.installedAt || now,
    lastUpdated: now,
    installationType: existing.installationType || (isGlobal ? 'global' : 'local'),
    ...(configuredAt && { configuredAt }),
    ...(configuredAtCommit && { configuredAtCommit }),
    manifest: runtimes[activeRuntime].manifest,
    runtimes
  };

  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  fs.writeFileSync(versionFile, JSON.stringify(versionData, null, 2));
}

// Detect which runtimes are actually installed by probing marker files.
function getInstalledRuntimes(isGlobal) {
  const installed = [];
  const saved = activeRuntime;
  for (const rt of ['claude', 'codex']) {
    activeRuntime = rt;
    const tp = getTargetPath(isGlobal);
    if (checkExistingInstallation(tp)) installed.push(rt);
  }
  activeRuntime = saved;
  return installed;
}

// Initialize version.json after successful install
function initializeVersionJson(isGlobal) {
  const dataDir = getDataPath(isGlobal);

  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  const version = getPackageVersion();
  writeVersionJson(dataDir, isGlobal, version);
  ensureDotFiveGitignore(dataDir);
  log.success('Initialized version tracking');
}

// Merge hook arrays by matching on the command path.
// Keeps user overrides for existing hooks, adds new hooks from source.
function mergeHookArrays(targetArr, sourceArr) {
  const result = [...targetArr];
  for (const sourceEntry of sourceArr) {
    const sourceCmd = sourceEntry.hooks?.[0]?.command || '';
    const exists = result.some(entry => {
      const cmd = entry.hooks?.[0]?.command || '';
      return cmd === sourceCmd;
    });
    if (!exists) {
      result.push(sourceEntry);
    }
  }
  return result;
}

// Hook event keys that contain arrays of hook entries
const HOOK_ARRAY_KEYS = new Set([
  'PreToolUse', 'PostToolUse', 'SessionStart', 'SessionEnd',
  'PreCompact', 'PostCompact', 'Stop', 'SubagentStop', 'UserPromptSubmit'
]);

// Deep merge for settings.json
function deepMerge(target, source, parentKey) {
  const result = { ...target };

  for (const key in source) {
    if (source[key] !== null && typeof source[key] === 'object' && !Array.isArray(source[key])) {
      // Recursively merge nested objects
      result[key] = deepMerge(result[key] || {}, source[key], key);
    } else if (Array.isArray(source[key]) && Array.isArray(result[key]) && HOOK_ARRAY_KEYS.has(key)) {
      // Hook arrays: merge by command path to add new hooks
      result[key] = mergeHookArrays(result[key], source[key]);
    } else {
      // For primitives and non-hook arrays: use source if target doesn't have it
      if (!(key in result)) {
        result[key] = source[key];
      }
      // User's existing value takes precedence if it exists
    }
  }
  return result;
}

// Merge settings.json into existing
function mergeSettings(targetPath, sourcePath) {
  const targetSettings = path.join(targetPath, 'settings.json');
  const sourceSettings = path.join(sourcePath, 'settings.json');

  if (!fs.existsSync(sourceSettings)) {
    return;
  }

  const newSettings = JSON.parse(fs.readFileSync(sourceSettings, 'utf8'));

  if (fs.existsSync(targetSettings)) {
    const existingSettings = JSON.parse(fs.readFileSync(targetSettings, 'utf8'));
    const merged = deepMerge(existingSettings, newSettings);
    fs.writeFileSync(targetSettings, JSON.stringify(merged, null, 2));
    log.info('Merged settings with existing configuration');
  } else {
    fs.copyFileSync(sourceSettings, targetSettings);
    log.success('Installed settings.json');
  }
}

// Check if installation exists
function checkExistingInstallation(targetPath) {
  if (activeRuntime === 'codex') {
    // Codex: commands are installed as skills/5-plan/SKILL.md
    const markerFile = path.join(targetPath, 'skills', '5-plan', 'SKILL.md');
    const legacyMarkerFile = path.join(targetPath, 'skills', '5-plan-feature', 'SKILL.md');
    return fs.existsSync(markerFile) || fs.existsSync(legacyMarkerFile);
  }
  // plan.md and plan-feature.md mark installs from before plan mode replaced /5:plan
  return ['implement.md', 'plan.md', 'plan-feature.md']
    .some(file => fs.existsSync(path.join(targetPath, 'commands', '5', file)));
}

// Helper to show commands
function showCommandsHelp(isGlobal) {
  if (activeRuntime === 'codex') {
    log.info('Available skills (invoke with $ prefix in Codex):');
    log.info('  $5-plan                      - Create or refine a plan');
    log.info('  $5-implement                 - Execute implementation + verification');
    log.info('  $5-review                    - Code and standards review');
    log.info('  $5-lean-check                - Check a diff for scope drift/over-engineering');
    log.info('  $5-address-review-findings   - Decide on review findings, apply the fixes');
    log.info('  $5-analyze-feature           - Document a feature with diagrams');
    log.info('  $5-configure                 - Interactive project setup');
    log.info('  $5-reconfigure               - Refresh the AGENTS.md block and rules (no Q&A)');
    log.info('  $5-eject                     - Eject from update mechanism');
    log.info('  $5-synchronize-agents        - Sync user content between runtimes');
  } else {
    log.info('Plan in native plan mode (shift+tab); AGENTS.md shapes the plan.');
    log.info('Available commands:');
    log.info('  /5:implement                 - Execute implementation + verification');
    log.info('  /5:review                    - Code and standards review');
    log.info('  /5:lean-check                - Check a diff for scope drift/over-engineering');
    log.info('  /5:address-review-findings   - Decide on review findings, apply the fixes');
    log.info('  /5:analyze-feature           - Document a feature with diagrams');
    log.info('  /5:configure                 - Interactive project setup');
    log.info('  /5:reconfigure               - Refresh the AGENTS.md block and rules (no Q&A)');
    log.info('  /5:eject                     - Eject from update mechanism');
    log.info('  /5:synchronize-agents        - Sync user content between runtimes');
  }
  log.info('');
  log.info(`Config file: ${path.join(getDataPath(isGlobal), 'config.json')}`);
}

// Fresh installation
function performFreshInstall(targetPath, sourcePath, isGlobal) {
  // Create target directory if it doesn't exist
  if (!fs.existsSync(targetPath)) {
    fs.mkdirSync(targetPath, { recursive: true });
    log.success(`Created ${targetPath}`);
  }

  // Copy directories (workflows is Claude Code only; performCodexFreshInstall never copies it)
  const dirs = ['commands', 'agents', 'workflows', 'skills', 'hooks', 'templates', 'references'];
  for (const dir of dirs) {
    const src = path.join(sourcePath, dir);
    const dest = path.join(targetPath, dir);

    if (fs.existsSync(src)) {
      copyDir(src, dest);
      log.success(`Installed ${dir}/`);
    }
  }

  // Merge settings
  mergeSettings(targetPath, sourcePath);

  // Install helper binaries used by runtime commands
  copyWorkflowHelperBins(targetPath);
  log.success('Installed bin/ (workflow helper binaries)');

  // Initialize version tracking
  initializeVersionJson(isGlobal);

  log.header('Installation Complete!');
  log.info('');
  log.info('Next step: Configure your project');
  log.info('Run: /5:configure');
  log.info('');
  log.info('This will:');
  log.info('  • Detect your project type and build commands');
  log.info('  • Set up ticket tracking conventions');
  log.info('  • Add the workflow rules to AGENTS.md as one marked block, linking your repository standards');
  log.info('  • Create file-scoped rules from your conventions');

  showCommandsHelp(isGlobal);
}

// Rename create-* generated skill directories to {pattern} (drop the create- prefix).
// Earlier versions named them create-dto, create-service, etc. The new convention
// uses the bare pattern name so skills work for both create and update.
function renameCreateSkills(targetPath) {
  const skillsDir = path.join(targetPath, 'skills');
  if (!fs.existsSync(skillsDir)) return;
  try {
    for (const entry of fs.readdirSync(skillsDir)) {
      if (!entry.startsWith('create-')) continue;
      const oldPath = path.join(skillsDir, entry);
      const newName = entry.slice('create-'.length);
      const newPath = path.join(skillsDir, newName);
      if (fs.existsSync(newPath)) continue; // don't clobber a user-created skill
      const skillFile = path.join(oldPath, 'SKILL.md');
      if (!fs.existsSync(skillFile)) continue; // skip non-workflow dirs
      fs.renameSync(oldPath, newPath);
      // Update name: and description: in the frontmatter to match
      const content = fs.readFileSync(path.join(newPath, 'SKILL.md'), 'utf8');
      const updated = content
        .replace(/^name: create-/m, 'name: ')
        .replace(/^description: Creates a /m, 'description: Creates or updates a ');
      fs.writeFileSync(path.join(newPath, 'SKILL.md'), updated);
      log.info(`Renamed skill: ${entry} → ${newName}`);
    }
  } catch (e) {}
}

// Remove `context: fork` from any skill SKILL.md files under .claude/skills/.
// These were generated by earlier versions of configure-skills and cause loops.
function removeContextForkFromSkills(targetPath) {
  const skillsDir = path.join(targetPath, 'skills');
  if (!fs.existsSync(skillsDir)) return;
  try {
    for (const entry of fs.readdirSync(skillsDir)) {
      const skillFile = path.join(skillsDir, entry, 'SKILL.md');
      if (!fs.existsSync(skillFile)) continue;
      const original = fs.readFileSync(skillFile, 'utf8');
      const updated = original.replace(/^context: fork\s*\n/m, '');
      if (updated !== original) {
        fs.writeFileSync(skillFile, updated);
        log.info(`Removed context: fork from skills/${entry}/SKILL.md`);
      }
    }
  } catch (e) {}
}

// Remove retired PreToolUse hook entries from an existing settings.json. Native plan mode
// replaced plan-guard; config-guard blocked every Agent call in sessions outside the workflow.
// Claude Code only — Codex never had a settings.json.
const RETIRED_HOOKS = ['plan-guard.js', 'config-guard.js'];

function removeRetiredHooks(targetPath) {
  const settingsFile = path.join(targetPath, 'settings.json');
  if (!fs.existsSync(settingsFile)) return;
  try {
    const settings = JSON.parse(fs.readFileSync(settingsFile, 'utf8'));
    const pre = settings.hooks && settings.hooks.PreToolUse;
    if (!Array.isArray(pre)) return;
    const isRetired = h => typeof h.command === 'string' && RETIRED_HOOKS.some(hook => h.command.includes(hook));
    if (!pre.some(entry => (entry.hooks || []).some(isRetired))) return;
    // Drop only the retired hooks; an entry survives while it still holds the user's own hooks
    const kept = pre
      .map(entry => (entry.hooks || []).some(isRetired)
        ? { ...entry, hooks: entry.hooks.filter(h => !isRetired(h)) }
        : entry)
      .filter(entry => !Array.isArray(entry.hooks) || entry.hooks.length);
    if (kept.length) settings.hooks.PreToolUse = kept;
    else delete settings.hooks.PreToolUse;
    if (settings.hooks && !Object.keys(settings.hooks).length) delete settings.hooks;
    fs.writeFileSync(settingsFile, JSON.stringify(settings, null, 2));
    log.info('Removed retired guard hooks from settings.json');
  } catch (e) {}
}

// Point settings.json at the renamed .cjs hooks. Without this, mergeSettings() would add the
// .cjs entries next to the old .js ones, and a statusLine the installer once wrote would keep
// pointing at a deleted file. Run it before mergeSettings(). Claude Code only.
const HOOK_SCRIPT_JS = /(\.claude\/hooks\/(?:statusline|check-updates|check-reconfig|dependency-guard))\.js\b/g;

function renameHookCommandsToCjs(targetPath) {
  const settingsFile = path.join(targetPath, 'settings.json');
  if (!fs.existsSync(settingsFile)) return;
  try {
    const original = fs.readFileSync(settingsFile, 'utf8');
    const updated = original.replace(HOOK_SCRIPT_JS, '$1.cjs');
    if (updated === original) return;
    fs.writeFileSync(settingsFile, updated);
    log.info('Pointed settings.json at the .cjs hook scripts');
  } catch (e) {}
}

// Delete the stale .5/.planning-active marker. It only existed to drive plan-guard.
function removePlanningActiveMarker(dataDir) {
  try {
    const marker = path.join(dataDir, '.planning-active');
    if (fs.existsSync(marker)) {
      fs.unlinkSync(marker);
      log.info('Removed stale .5/.planning-active marker');
    }
  } catch (e) {}
}

// Move .5/features/{name}/plan.md to .5/planning/{name}.md. Plans now live where native plan
// mode saves them, and /5:implement finds them by their `feature` frontmatter. The .5/ data
// is shared, so performUpdate() and performCodexUpdate() both run this.
function movePlansToPlanningDir(dataDir) {
  const featuresDir = path.join(dataDir, 'features');
  if (!fs.existsSync(featuresDir)) return 0;
  const planningDir = path.join(dataDir, 'planning');
  let moved = 0;
  try {
    for (const feature of fs.readdirSync(featuresDir)) {
      const planFile = path.join(featuresDir, feature, 'plan.md');
      const target = path.join(planningDir, `${feature}.md`);
      if (!fs.existsSync(planFile) || fs.existsSync(target)) continue;
      fs.mkdirSync(planningDir, { recursive: true });
      fs.renameSync(planFile, target);
      moved++;
      log.info(`Moved plan: features/${feature}/plan.md → planning/${feature}.md`);
    }
  } catch (e) {}
  return moved;
}

// Before .5/planning/ existed, plans lived in .5/features/, so a project that git-ignored
// .5/features/ also ignored its plans. Carry that choice over to .5/planning/, but only for
// projects that come from that layout: plans moved by this upgrade, or an install that was
// upgraded into 3.1.0 (whose migration moved them without this). A project configured on 3.1
// may have chosen "Only .5/features/" on purpose; /5:configure now marks that with
// `!.5/planning/`, and any .5/planning rule or plan tracked in git (checked before the move) is left alone.
// Shared .5/ data, so both update paths run this.
// True when git tracks any plan, in the old or the new location. Call it before plans move:
// afterwards the index still lists them only under .5/features/.
function hasTrackedPlans(dataDir) {
  try {
    return require('child_process')
      .execFileSync('git', ['ls-files', '--', '.5/features/*/plan.md', '.5/planning'],
        { cwd: path.dirname(dataDir), encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
      .trim() !== '';
  } catch (e) {
    return false; // not a git checkout: nothing is tracked
  }
}

function ignorePlanningLikeFeatures(dataDir, movedPlans, previousVersion, plansTracked) {
  const projectRoot = path.dirname(dataDir);
  const gitignorePath = path.join(projectRoot, '.gitignore');
  if (!fs.existsSync(gitignorePath)) return;
  try {
    if (!movedPlans) {
      if (previousVersion !== '3.1.0') return;
      // A fresh 3.1.0 install has installedAt === lastUpdated; an upgraded one does not
      const versionData = JSON.parse(fs.readFileSync(path.join(dataDir, 'version.json'), 'utf8'));
      if (!versionData.installedAt || versionData.installedAt === versionData.lastUpdated) return;
    }
    if (plansTracked) return;
    const content = fs.readFileSync(gitignorePath, 'utf8');
    const rules = content.split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#'));
    const ignoresFeatures = rules.some(l => /^\/?\.5\/features\/?(\*\*?)?$/.test(l));
    const hasPlanningRule = rules.some(l => /^!?\/?\.5\/planning\/?(\*\*?)?$/.test(l));
    if (!ignoresFeatures || hasPlanningRule) return;
    fs.writeFileSync(gitignorePath, content.trimEnd() + '\n.5/planning/\n');
    log.info('Added .5/planning/ to .gitignore (plans were ignored under .5/features/)');
  } catch (e) {}
}

// Perform update (preserves user-created files, updates .5/ data directory)
function performUpdate(targetPath, sourcePath, isGlobal, versionInfo) {
  log.header(`Updating from ${versionInfo.installed || 'legacy'} to ${versionInfo.available}`);
  log.info('Preserving user-created commands, agents, skills, and hooks');

  // Selectively update only workflow-managed files (preserves user content)
  selectiveUpdate(targetPath, sourcePath);

  // Clean up orphaned files from previous versions
  const dataDir = getDataPath(isGlobal);
  cleanupOrphanedFiles(targetPath, dataDir);

  // Hooks moved from .js to .cjs; update their commands before the merge adds the new ones
  renameHookCommandsToCjs(targetPath);

  // Merge settings (deep merge preserves user customizations)
  mergeSettings(targetPath, sourcePath);

  // Rename create-* skill dirs to bare pattern names (create-dto → dto)
  renameCreateSkills(targetPath);

  // Strip `context: fork` from generated skills — caused infinite loops
  removeContextForkFromSkills(targetPath);

  // Native plan mode replaces the plan-guard hook and its marker file; config-guard is retired
  removeRetiredHooks(targetPath);
  removePlanningActiveMarker(dataDir);

  // Plans moved from .5/features/{name}/plan.md to .5/planning/{name}.md
  const plansTracked = hasTrackedPlans(dataDir);
  ignorePlanningLikeFeatures(dataDir, movePlansToPlanningDir(dataDir), versionInfo.installed, plansTracked);

  // Flag v1 → v2 major upgrade so statusline can prompt for reconfigure
  const prevMajor = versionInfo.installed ? parseInt(versionInfo.installed.split('.')[0], 10) : 0;
  const newMajor = versionInfo.available ? parseInt(versionInfo.available.split('.')[0], 10) : 0;
  if (!isNaN(prevMajor) && !isNaN(newMajor) && prevMajor < newMajor) {
    try {
      if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
      fs.writeFileSync(path.join(dataDir, '.migration-v' + newMajor), '1');
    } catch (e) {}
  }

  // Update version.json (per-runtime, preserving other runtime's state)
  writeVersionJson(dataDir, isGlobal, versionInfo.available);
  ensureDotFiveGitignore(dataDir);

  // Create features directory if it doesn't exist
  const featuresDir = path.join(dataDir, 'features');
  if (!fs.existsSync(featuresDir)) {
    fs.mkdirSync(featuresDir, { recursive: true });
    log.info('Feature folders nest under .5/features/');
    log.info('See RELEASE_NOTES.md for migration if you have in-progress features');
  }

  log.header('Update Complete!');
  log.success(`Now running version ${versionInfo.available}`);
  showCommandsHelp(isGlobal);
}

// ── Codex install/update/uninstall ──────────────────────────────────────────

// Install commands as Codex skills
function installCodexSkills(targetPath, sourcePath) {
  const skillsDest = path.join(targetPath, 'skills');
  const files = getCodexCommandFiles(sourcePath);
  if (files.length === 0) return;

  for (const { name, file } of files) {
    const skillName = `5-${name}`;
    const content = fs.readFileSync(file, 'utf8');
    const converted = convertClaudeCommandToCodexSkill(content, skillName);

    const skillDir = path.join(skillsDest, skillName);
    if (!fs.existsSync(skillDir)) {
      fs.mkdirSync(skillDir, { recursive: true });
    }
    fs.writeFileSync(path.join(skillDir, 'SKILL.md'), converted);
  }
  log.success(`Installed ${files.length} workflow skills`);

  // Also convert and install the workflow's own skills (configure-*, review styles)
  const managed = getWorkflowManagedFiles();
  for (const skill of managed.skills) {
    const skillSrc = path.join(sourcePath, 'skills', skill);
    if (!fs.existsSync(skillSrc)) continue;

    const skillDestDir = path.join(skillsDest, skill);
    if (!fs.existsSync(skillDestDir)) {
      fs.mkdirSync(skillDestDir, { recursive: true });
    }

    // Copy all files in the skill directory, converting .md files
    const skillFiles = fs.readdirSync(skillSrc);
    for (const sf of skillFiles) {
      const srcFile = path.join(skillSrc, sf);
      const destFile = path.join(skillDestDir, sf);
      if (sf.endsWith('.md')) {
        const content = fs.readFileSync(srcFile, 'utf8');
        fs.writeFileSync(destFile, convertClaudeSkillToCodexSkill(content));
      } else {
        fs.copyFileSync(srcFile, destFile);
      }
    }
  }
  log.success('Installed utility skills');
}

// Install workflow agents for Codex skills that reference .codex/agents/
function installCodexAgents(targetPath, sourcePath) {
  const managed = getWorkflowManagedFiles();
  const agentsSrc = path.join(sourcePath, 'agents');
  const agentsDest = path.join(targetPath, 'agents');

  if (!fs.existsSync(agentsSrc) || managed.agents.length === 0) return;

  if (!fs.existsSync(agentsDest)) {
    fs.mkdirSync(agentsDest, { recursive: true });
  }

  for (const agent of managed.agents) {
    const src = path.join(agentsSrc, agent);
    const dest = path.join(agentsDest, agent);
    if (fs.existsSync(src)) {
      fs.copyFileSync(src, dest);
    }
  }
  log.success('Installed agents/');
}

// Codex fresh installation
function performCodexFreshInstall(targetPath, sourcePath, isGlobal) {
  if (!fs.existsSync(targetPath)) {
    fs.mkdirSync(targetPath, { recursive: true });
    log.success(`Created ${targetPath}`);
  }

  // Install commands as Codex skills
  installCodexSkills(targetPath, sourcePath);
  installCodexAgents(targetPath, sourcePath);

  // Copy templates and references as-is (just path conversion)
  for (const dir of ['templates', 'references']) {
    const src = path.join(sourcePath, dir);
    const dest = path.join(targetPath, dir);
    if (fs.existsSync(src)) {
      copyDir(src, dest);
      log.success(`Installed ${dir}/`);
    }
  }

  // Install helper binaries used by runtime commands
  copyWorkflowHelperBins(targetPath);
  log.success('Installed bin/ (workflow helper binaries)');

  // Initialize version tracking (shared .5/ directory)
  initializeVersionJson(isGlobal);

  log.header('Codex Installation Complete!');
  log.info('');
  log.info('Next step: Configure your project');
  log.info('Mention: $5-configure');
  log.info('');
  log.info('This will:');
  log.info('  • Detect your project type and build commands');
  log.info('  • Set up ticket tracking conventions');
  log.info('  • Add the workflow rules to AGENTS.md as one marked block, linking your repository standards');

  showCommandsHelp(isGlobal);
}

// Codex selective update
function codexSelectiveUpdate(targetPath, sourcePath) {
  // Remove old skills and re-install
  const managed = getWorkflowManagedFiles();
  const skillsDest = path.join(targetPath, 'skills');

  // Remove workflow command skills (5-*)
  for (const { name } of getCodexCommandFiles(sourcePath)) {
    const skillDir = path.join(skillsDest, `5-${name}`);
    if (fs.existsSync(skillDir)) removeDir(skillDir);
  }

  // Remove utility skills
  for (const skill of managed.skills) {
    const skillDir = path.join(skillsDest, skill);
    if (fs.existsSync(skillDir)) removeDir(skillDir);
  }

  // Re-install all skills
  installCodexSkills(targetPath, sourcePath);
  installCodexAgents(targetPath, sourcePath);

  // Update templates and references
  for (const dir of ['templates', 'references']) {
    const src = path.join(sourcePath, dir);
    const dest = path.join(targetPath, dir);
    if (fs.existsSync(src)) {
      if (fs.existsSync(dest)) removeDir(dest);
      copyDir(src, dest);
    }
  }
  log.success('Updated templates and references');

  // Update helper binaries used by runtime commands
  copyWorkflowHelperBins(targetPath);
  log.success('Updated bin/ helper binaries');
}

// Codex update
function performCodexUpdate(targetPath, sourcePath, isGlobal, versionInfo) {
  log.header(`Updating Codex install from ${versionInfo.installed || 'legacy'} to ${versionInfo.available}`);
  log.info('Preserving user-created skills');

  codexSelectiveUpdate(targetPath, sourcePath);

  // Clean up orphaned files
  const dataDir = getDataPath(isGlobal);
  cleanupOrphanedFiles(targetPath, dataDir);

  // Rename create-* skill dirs to bare pattern names (create-dto → dto)
  renameCreateSkills(targetPath);

  // The plan-guard marker is shared .5/ state; Codex has no settings.json hook to remove
  removePlanningActiveMarker(dataDir);

  // Plans moved from .5/features/{name}/plan.md to .5/planning/{name}.md
  const plansTracked = hasTrackedPlans(dataDir);
  ignorePlanningLikeFeatures(dataDir, movePlansToPlanningDir(dataDir), versionInfo.installed, plansTracked);

  // Flag v1 → v2 major upgrade so skills can prompt for reconfigure
  const prevMajor = versionInfo.installed ? parseInt(versionInfo.installed.split('.')[0], 10) : 0;
  const newMajor = versionInfo.available ? parseInt(versionInfo.available.split('.')[0], 10) : 0;
  if (!isNaN(prevMajor) && !isNaN(newMajor) && prevMajor < newMajor) {
    try {
      if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
      fs.writeFileSync(path.join(dataDir, '.migration-v' + newMajor), '1');
    } catch (e) {}
  }

  // Update version.json (per-runtime, preserving other runtime's state)
  writeVersionJson(dataDir, isGlobal, versionInfo.available);
  ensureDotFiveGitignore(dataDir);

  const featuresDir = path.join(dataDir, 'features');
  if (!fs.existsSync(featuresDir)) {
    fs.mkdirSync(featuresDir, { recursive: true });
  }

  log.header('Update Complete!');
  log.success(`Now running version ${versionInfo.available}`);
  showCommandsHelp(isGlobal);
}

// Codex uninstallation
function codexUninstall() {
  const targetPath = getTargetPath(false);

  log.header('dev-workflow Uninstallation (Codex)');
  log.info(`Target: ${targetPath}`);

  if (!checkExistingInstallation(targetPath)) {
    log.warn('No Codex installation found at this location');
    return;
  }

  // Remove workflow files retired from the package, which the current source no longer lists
  for (const entry of LEGACY_REMOVED_FILES) {
    const fullPath = path.join(targetPath, entry);
    if (!fs.existsSync(fullPath)) continue;
    if (fs.statSync(fullPath).isDirectory()) removeDir(fullPath);
    else fs.unlinkSync(fullPath);
    log.info(`Removed legacy orphan: ${entry}`);
  }

  // Remove workflow command skills (5-*)
  for (const { name } of getCodexCommandFiles(getSourcePath())) {
    const skillDir = path.join(targetPath, 'skills', `5-${name}`);
    if (fs.existsSync(skillDir)) removeDir(skillDir);
  }
  log.success('Removed workflow skills');

  // Remove utility skills
  const managed = getWorkflowManagedFiles();
  for (const skill of managed.skills) {
    const skillDir = path.join(targetPath, 'skills', skill);
    if (fs.existsSync(skillDir)) removeDir(skillDir);
  }
  log.success('Removed utility skills (preserved user-created skills)');

  // Remove agents
  for (const agent of managed.agents) {
    const agentPath = path.join(targetPath, 'agents', agent);
    if (fs.existsSync(agentPath)) fs.unlinkSync(agentPath);
  }
  log.success('Removed workflow agents');

  // Remove templates
  for (const template of managed.templates) {
    const templatePath = path.join(targetPath, 'templates', template);
    if (fs.existsSync(templatePath)) fs.unlinkSync(templatePath);
  }
  log.success('Removed workflow templates');

  // Remove references
  if (managed.references) {
    for (const ref of managed.references) {
      const refPath = path.join(targetPath, 'references', ref);
      if (fs.existsSync(refPath)) fs.unlinkSync(refPath);
    }
    log.success('Removed workflow references');
  }

  // Remove helper binaries
  if (managed.binHelpers) {
    for (const binHelper of managed.binHelpers) {
      const binPath = path.join(targetPath, 'bin', binHelper);
      if (fs.existsSync(binPath)) fs.unlinkSync(binPath);
    }
    const binDir = path.join(targetPath, 'bin');
    if (fs.existsSync(binDir) && fs.readdirSync(binDir).length === 0) {
      fs.rmdirSync(binDir);
    }
    log.success('Removed workflow helper binaries');
  }

  // Remove instructions.md left by earlier versions (Codex never read it; AGENTS.md carries the rules)
  const instructionsPath = path.join(targetPath, 'instructions.md');
  if (fs.existsSync(instructionsPath)) {
    fs.unlinkSync(instructionsPath);
    log.success('Removed instructions.md');
  }

  // Remove data directory (.5/)
  const dataDir = getDataPath(false);
  if (fs.existsSync(dataDir)) {
    removeDir(dataDir);
    log.success('Removed .5/ data directory');
  }

  log.header('Uninstallation Complete!');
}

// ── End Codex install/update/uninstall ──────────────────────────────────────

// Perform installation
function install(isGlobal, forceUpgrade = false) {
  const targetPath = getTargetPath(isGlobal);
  const sourcePath = getSourcePath();

  const runtimeLabel = activeRuntime === 'codex' ? 'Codex' : 'Claude Code';
  log.header(`dev-workflow Installation (${runtimeLabel})`);
  log.info(`Target: ${targetPath}`);
  log.info(`Source: ${sourcePath}`);

  // Migrate data from old .claude/.5/ to new .5/ location (Claude only)
  if (activeRuntime === 'claude') {
    migrateDataDir(isGlobal);
  }

  // Check for existing installation and version
  const versionInfo = getVersionInfo(targetPath, isGlobal);

  // Select the right install/update functions for this runtime
  const freshInstall = activeRuntime === 'codex' ? performCodexFreshInstall : performFreshInstall;
  const update = activeRuntime === 'codex' ? performCodexUpdate : performUpdate;

  if (versionInfo.exists) {
    if (versionInfo.legacy) {
      log.warn('Detected legacy installation (no version tracking)');
      log.info(`Upgrading from legacy install to ${versionInfo.available}`);
      update(targetPath, sourcePath, isGlobal, versionInfo);
      updateOtherRuntime(isGlobal);
      return;
    } else if (versionInfo.needsUpdate) {
      log.info(`Installed: ${versionInfo.installed}`);
      log.info(`Available: ${versionInfo.available}`);

      if (!forceUpgrade) {
        // Prompt user for confirmation
        const rl = readline.createInterface({
          input: process.stdin,
          output: process.stdout
        });

        rl.question('Update to latest version? (Y/n): ', (answer) => {
          rl.close();
          if (answer.toLowerCase() === 'n' || answer.toLowerCase() === 'no') {
            log.info('Update cancelled');
            return;
          }
          update(targetPath, sourcePath, isGlobal, versionInfo);
          updateOtherRuntime(isGlobal);
        });
        return; // Wait for user input
      }
      // Force upgrade, no prompt
      update(targetPath, sourcePath, isGlobal, versionInfo);
      updateOtherRuntime(isGlobal);
      return;
    } else {
      // Same version
      log.success(`Already installed (version ${versionInfo.installed})`);
      return;
    }
  }

  // Fresh install (no existing installation)
  freshInstall(targetPath, sourcePath, isGlobal);
}

// After updating the active runtime, check if the other runtime is also installed
// and needs an update. Updates it silently if so.
function updateOtherRuntime(isGlobal) {
  const primaryRuntime = activeRuntime;
  const installed = getInstalledRuntimes(isGlobal);

  for (const rt of installed) {
    if (rt === primaryRuntime) continue;

    activeRuntime = rt;
    const tp = getTargetPath(isGlobal);
    const sp = getSourcePath();
    const vi = getVersionInfo(tp, isGlobal);

    if (vi.exists && (vi.needsUpdate || vi.legacy)) {
      const updateFn = rt === 'codex' ? performCodexUpdate : performUpdate;
      updateFn(tp, sp, isGlobal, vi);
    } else if (vi.exists) {
      log.success(`${rt}: already at version ${vi.installed}`);
    }
  }

  activeRuntime = primaryRuntime;
}

// Perform uninstallation
function uninstall() {
  if (activeRuntime === 'codex') {
    codexUninstall();
    return;
  }

  const targetPath = getTargetPath(false); // Always local for uninstall

  log.header('dev-workflow Uninstallation');
  log.info(`Target: ${targetPath}`);

  if (!checkExistingInstallation(targetPath)) {
    log.warn('No installation found at this location');
    return;
  }

  const managed = getWorkflowManagedFiles();

  // Remove legacy orphaned files that may still exist from older versions
  for (const entry of LEGACY_REMOVED_FILES) {
    const fullPath = path.join(targetPath, entry);
    if (fs.existsSync(fullPath)) {
      const stat = fs.statSync(fullPath);
      if (stat.isDirectory()) {
        removeDir(fullPath);
      } else {
        fs.unlinkSync(fullPath);
      }
      log.info(`Removed legacy orphan: ${entry}`);
    }
  }

  // Remove commands/5/ (workflow namespace only)
  const commands5 = path.join(targetPath, 'commands', '5');
  if (fs.existsSync(commands5)) {
    removeDir(commands5);
    log.success('Removed commands/5/');
  }

  // Remove only workflow-managed agents
  for (const agent of managed.agents) {
    const agentPath = path.join(targetPath, 'agents', agent);
    if (fs.existsSync(agentPath)) {
      fs.unlinkSync(agentPath);
    }
  }
  log.success('Removed workflow agents (preserved user-created agents)');

  // Remove only workflow-managed workflow scripts (Claude Code only)
  if (managed.workflows) {
    for (const wf of managed.workflows) {
      const wfPath = path.join(targetPath, 'workflows', wf);
      if (fs.existsSync(wfPath)) {
        fs.unlinkSync(wfPath);
      }
    }
    log.success('Removed workflow scripts');
  }

  // Remove only workflow-managed skills
  for (const skill of managed.skills) {
    const skillPath = path.join(targetPath, 'skills', skill);
    if (fs.existsSync(skillPath)) {
      removeDir(skillPath);
    }
  }
  log.success('Removed workflow skills (preserved user-created skills)');

  // Remove only workflow-managed hooks
  for (const hook of managed.hooks) {
    const hookPath = path.join(targetPath, 'hooks', hook);
    if (fs.existsSync(hookPath)) {
      fs.unlinkSync(hookPath);
    }
  }
  log.success('Removed workflow hooks (preserved user-created hooks)');

  // Remove only workflow-managed templates
  for (const template of managed.templates) {
    const templatePath = path.join(targetPath, 'templates', template);
    if (fs.existsSync(templatePath)) {
      fs.unlinkSync(templatePath);
    }
  }
  log.success('Removed workflow templates (preserved user-created templates)');

  // Remove only workflow-managed references
  if (managed.references) {
    for (const ref of managed.references) {
      const refPath = path.join(targetPath, 'references', ref);
      if (fs.existsSync(refPath)) {
        fs.unlinkSync(refPath);
      }
    }
    log.success('Removed workflow references (preserved user-created references)');
  }

  // Remove only workflow-managed helper binaries
  if (managed.binHelpers) {
    for (const binHelper of managed.binHelpers) {
      const binPath = path.join(targetPath, 'bin', binHelper);
      if (fs.existsSync(binPath)) {
        fs.unlinkSync(binPath);
      }
    }
    const binDir = path.join(targetPath, 'bin');
    if (fs.existsSync(binDir) && fs.readdirSync(binDir).length === 0) {
      fs.rmdirSync(binDir);
    }
    log.success('Removed workflow helper binaries (preserved user-created binaries)');
  }

  // Remove data directory (.5/)
  const dataDir = getDataPath(false);
  if (fs.existsSync(dataDir)) {
    removeDir(dataDir);
    log.success('Removed .5/ data directory');
  }

  // Also clean up old .claude/.5/ if it still exists
  const oldDataDir = path.join(targetPath, '.5');
  if (fs.existsSync(oldDataDir)) {
    removeDir(oldDataDir);
    log.success('Removed legacy .claude/.5/ directory');
  }

  log.header('Uninstallation Complete!');
}

// Main
function main() {
  const options = parseArgs();

  // Set module-level runtime before any path resolution
  activeRuntime = options.runtime;

  if (options.help) {
    showHelp();
    return;
  }

  if (options.check) {
    migrateDataDir(options.global);

    // When --codex is explicitly passed, check only Codex. Otherwise check all installed runtimes.
    const runtimesToCheck = options.runtime === 'codex'
      ? ['codex']
      : getInstalledRuntimes(options.global);

    if (runtimesToCheck.length === 0) {
      log.info('Not installed');
      return;
    }

    const primaryRuntime = activeRuntime;
    let anyUpdateAvailable = false;

    for (const rt of runtimesToCheck) {
      activeRuntime = rt;
      const tp = getTargetPath(options.global);
      const vi = getVersionInfo(tp, options.global);

      if (!vi.exists) {
        log.info(`${rt}: not installed`);
        continue;
      }

      log.info(`Runtime: ${rt}`);
      log.info(`Installed: ${vi.installed || 'legacy (no version)'}`);
      log.info(`Available: ${vi.available}`);

      if (vi.needsUpdate) {
        log.warn(`${rt}: update available`);
        anyUpdateAvailable = true;
      } else {
        log.success(`${rt}: up to date`);
      }
    }

    if (anyUpdateAvailable) {
      log.info('Run: npx foifi --upgrade');
    }

    activeRuntime = primaryRuntime;
    return;
  }

  if (options.uninstall) {
    uninstall();
    return;
  }

  install(options.global, options.upgrade);
}

main();
