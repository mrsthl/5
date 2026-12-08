#!/bin/bash

# Test script for update detection and notification system
# Usage: bash test-update-system.sh

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
INSTALL_SCRIPT="$PROJECT_ROOT/bin/install.js"

echo "Testing dev-workflow Update System"
echo "======================================="
echo ""

# Test 1: Fresh Install
echo "Test 1: Fresh Install"
echo "---------------------"
cd /tmp
rm -rf test-5phase-1
mkdir test-5phase-1
cd test-5phase-1
node "$INSTALL_SCRIPT" --local
if [ -f ".5/version.json" ]; then
  echo "✓ version.json created"
  INSTALLED=$(node -e "console.log(JSON.parse(require('fs').readFileSync('.5/version.json','utf8')).packageVersion || '')")
  echo "  Installed version: $INSTALLED"
else
  echo "✗ version.json not created"
  exit 1
fi
for style_skill in review-style fowler-code-smells cognitive-load documentation-style baseline-conventions; do
  if [ ! -f ".claude/skills/${style_skill}/SKILL.md" ]; then
    echo "✗ Review style skill missing: ${style_skill}"
    exit 1
  fi
done
echo "✓ Review style skills installed"
for configure_skill in configure-agents-md configure-rules configure-project-skills; do
  if [ ! -f ".claude/skills/${configure_skill}/SKILL.md" ]; then
    echo "✗ Configure skill missing: ${configure_skill}"
    exit 1
  fi
done
echo "✓ Configure skills installed"
for removed in ".claude/commands/5/plan.md" ".claude/commands/5/split.md" ".claude/skills/use-index" ".claude/templates/CONVENTIONS.md" \
  ".claude/commands/5/commit.md" ".claude/commands/5/apply-review-findings.md" ".claude/commands/5/triage-pr-comments.md" \
  ".claude/commands/5/reply-pr-comments.md" ".claude/skills/generate-readme" ".claude/skills/configure-skills" \
  ".claude/hooks/config-guard.js"; do
  if [ -e "$removed" ]; then
    echo "✗ Removed file still installed: $removed"
    exit 1
  fi
done
echo "✓ Removed workflow files not installed"
if grep -q "config-guard" .claude/settings.json; then
  echo "✗ config-guard hook still in settings.json"
  exit 1
fi
echo "✓ config-guard hook not installed"
if [ -e ".claude/workflows" ] || [ -e ".claude/agents" ]; then
  echo "✗ Workflow script or agents installed"
  exit 1
fi
echo "✓ No workflow script or agents installed"
if [ -f ".claude/bin/sync-agents.cjs" ]; then
  echo "✓ Sync helper installed"
else
  echo "✗ Sync helper missing"
  exit 1
fi
echo ""

# Test 2: Same Version Check
echo "Test 2: Same Version Check"
echo "--------------------------"
node "$INSTALL_SCRIPT" --check
echo ""

# Test 3: Simulate Old Version
echo "Test 3: Update Detection"
echo "------------------------"
echo '{"packageVersion":"0.9.0"}' > .5/version.json
node "$INSTALL_SCRIPT" --check
echo ""

# Test 4: Auto-Upgrade
echo "Test 4: Auto-Upgrade"
echo "--------------------"
mkdir -p .5/features/foo
printf -- '---\nfeature: foo\n---\n# Plan\n' > .5/features/foo/plan.md
printf 'node_modules/\n.5/features/\n' > .gitignore
# Old installs ran the hooks as .js; an ES module project broke them
echo '{"type":"module"}' > package.json
for hook in statusline check-updates check-reconfig dependency-guard; do
  mv ".claude/hooks/$hook.cjs" ".claude/hooks/$hook.js"
done
mv .claude/bin/sync-agents.cjs .claude/bin/sync-agents.js
sed -i.bak 's/\.cjs"/.js"/g' .claude/settings.json && rm .claude/settings.json.bak
node "$INSTALL_SCRIPT" --upgrade
if ls .claude/hooks/*.js .claude/bin/*.js >/dev/null 2>&1 || grep -q 'hooks/[a-z-]*\.js"' .claude/settings.json; then
  echo "✗ Old .js hook scripts left after upgrade"
  exit 1
fi
if [ "$(grep -c 'hooks/[a-z-]*\.cjs"' .claude/settings.json)" = "4" ] && [ -f .claude/bin/sync-agents.cjs ]; then
  echo "✓ Hook scripts and settings moved to .cjs"
else
  echo "✗ Hook scripts not moved to .cjs"
  exit 1
fi
if grep -qx ".5/planning/" .gitignore; then
  echo "✓ .5/planning/ ignored like .5/features/ was"
else
  echo "✗ Moved plans are no longer git-ignored"
  exit 1
fi
node "$INSTALL_SCRIPT" --upgrade >/dev/null
if [ "$(grep -c '.5/planning' .gitignore)" = "1" ]; then
  echo "✓ Gitignore migration runs once"
else
  echo "✗ Gitignore migration duplicated .5/planning/"
  exit 1
fi
# Projects already on 3.1.0: carry over only for upgraded installs, never for ones configured fresh on 3.1
for case in upgraded fresh; do
  dir="$(mktemp -d)"
  mkdir -p "$dir/.5" && printf '# keep .5/planning-backups out of this\n.5/planning-backups/\n.5/features/\n' > "$dir/.gitignore"
  if [ "$case" = "upgraded" ]; then installed="2026-01-01T00:00:00Z"; else installed="2026-10-24T11:00:00Z"; fi
  echo "{\"installedAt\":\"$installed\",\"lastUpdated\":\"2026-10-24T11:00:00Z\"}" > "$dir/.5/version.json"
  node -e '
    const src = require("fs").readFileSync(process.argv[1], "utf8");
    const fn = src.slice(src.indexOf("function ignorePlanningLikeFeatures"), src.indexOf("// Perform update"));
    const log = { info() {} };
    eval(fn + "; ignorePlanningLikeFeatures(process.argv[2], 0, \"3.1.0\", false)");
  ' "$INSTALL_SCRIPT" "$dir/.5"
  if grep -qx ".5/planning/" "$dir/.gitignore"; then got=added; else got=kept; fi
  rm -rf "$dir"
  if { [ "$case" = "upgraded" ] && [ "$got" = "added" ]; } || { [ "$case" = "fresh" ] && [ "$got" = "kept" ]; }; then
    echo "✓ 3.1.0 $case install: .5/planning $got"
  else
    echo "✗ 3.1.0 $case install: .5/planning $got"
    exit 1
  fi
done
UPDATED=$(node -e "console.log(JSON.parse(require('fs').readFileSync('.5/version.json','utf8')).packageVersion || '')")
echo "✓ Updated to version: $UPDATED"
if [ -f ".5/planning/foo.md" ] && [ ! -e ".5/features/foo/plan.md" ]; then
  echo "✓ Plan moved from .5/features/foo/plan.md to .5/planning/foo.md"
else
  echo "✗ Plan not moved to .5/planning/"
  exit 1
fi
MIGRATION_FLAG=$(ls -a .5 | grep '^\.migration-v' | head -1)
STATUSLINE=$(echo "{\"workspace\":{\"current_dir\":\"$PWD\"}}" | node .claude/hooks/statusline.cjs)
if [ -n "$MIGRATION_FLAG" ] && echo "$STATUSLINE" | grep -q "/5:reconfigure"; then
  echo "✓ Statusline shows the reconfigure notice for $MIGRATION_FLAG"
else
  echo "✗ Statusline misses the reconfigure notice (flag: ${MIGRATION_FLAG:-none})"
  exit 1
fi
echo ""

# Test 5: Version File Preservation
echo "Test 5: Version File Preservation"
echo "---------------------------------"
if [ -f ".5/version.json" ]; then
  PRESERVED_VERSION=$(node -e "console.log(JSON.parse(require('fs').readFileSync('.5/version.json','utf8')).packageVersion || '')")
  echo "✓ version.json preserved with version $PRESERVED_VERSION"
else
  echo "✗ version.json not found after upgrade"
  exit 1
fi
echo ""

# Test 6: Legacy Install Migration
echo "Test 6: Legacy Install Migration"
echo "--------------------------------"
cd /tmp
rm -rf test-5phase-2
mkdir -p test-5phase-2/.claude/commands/5
touch test-5phase-2/.claude/commands/5/plan-feature.md
touch test-5phase-2/.claude/commands/5/plan-implementation.md
touch test-5phase-2/.claude/commands/5/implement-feature.md
touch test-5phase-2/.claude/commands/5/quick-implement.md
touch test-5phase-2/.claude/commands/5/review-code.md
touch test-5phase-2/.claude/commands/5/verify-implementation.md
mkdir -p test-5phase-2/.claude/agents test-5phase-2/.claude/templates/workflow
touch test-5phase-2/.claude/agents/component-executor.md
touch test-5phase-2/.claude/agents/step-executor-agent.md
mkdir -p test-5phase-2/.claude/workflows
touch test-5phase-2/.claude/workflows/5-implement.js
touch test-5phase-2/.claude/templates/workflow/FEATURE-SPEC.md
cd test-5phase-2
node "$INSTALL_SCRIPT" --upgrade
if [ -f ".5/version.json" ]; then
  echo "✓ version.json created for legacy install"
else
  echo "✗ version.json not created for legacy install"
  exit 1
fi
if [ -f ".claude/commands/5/implement.md" ] && [ -f ".claude/commands/5/review.md" ] && [ ! -e ".claude/commands/5/plan.md" ]; then
  echo "✓ New v2 commands installed for legacy upgrade"
else
  echo "✗ New v2 commands missing after legacy upgrade"
  exit 1
fi
for old_file in \
  ".claude/commands/5/plan-feature.md" \
  ".claude/commands/5/plan-implementation.md" \
  ".claude/commands/5/implement-feature.md" \
  ".claude/commands/5/quick-implement.md" \
  ".claude/commands/5/review-code.md" \
  ".claude/commands/5/verify-implementation.md" \
  ".claude/agents/component-executor.md" \
  ".claude/agents/step-executor-agent.md" \
  ".claude/workflows/5-implement.js" \
  ".claude/templates/workflow/FEATURE-SPEC.md"; do
  if [ -e "$old_file" ]; then
    echo "✗ Legacy file still present: $old_file"
    exit 1
  fi
done
echo "✓ Legacy v1 files removed"
echo ""

# Test 7: Deep Merge Settings
echo "Test 7: Deep Merge Settings"
echo "---------------------------"
cd /tmp
rm -rf test-5phase-3
mkdir -p test-5phase-3/.claude/commands/5
echo '{"permissions":{"allow":["Bash"]},"customSetting":"test","statusLine":{"type":"command","command":"my-statusline.sh"},"hooks":{"PreToolUse":[{"matcher":"Task|Agent","hooks":[{"type":"command","command":"node .claude/hooks/config-guard.js"},{"type":"command","command":"my-own-agent-hook.sh"}]}]}}' > test-5phase-3/.claude/settings.json
touch test-5phase-3/.claude/commands/5/plan-feature.md
cd test-5phase-3
node "$INSTALL_SCRIPT" --upgrade
if grep -q "permissions" .claude/settings.json && grep -q "statusLine" .claude/settings.json; then
  echo "✓ Deep merge preserved user settings"
else
  echo "✗ Deep merge failed"
  exit 1
fi
if grep -q "my-statusline.sh" .claude/settings.json && ! grep -q "hooks/statusline\." .claude/settings.json; then
  echo "✓ User statusLine kept"
else
  echo "✗ User statusLine overwritten"
  exit 1
fi
if grep -q "config-guard" .claude/settings.json; then
  echo "✗ Retired config-guard hook not removed on upgrade"
  exit 1
else
  echo "✓ Retired config-guard hook removed on upgrade"
fi
if grep -q "my-own-agent-hook.sh" .claude/settings.json; then
  echo "✓ User hook in the same entry kept"
else
  echo "✗ User hook in the same entry removed with config-guard"
  exit 1
fi
echo ""

# Test 8: Help Output
echo "Test 8: Help Output"
echo "-------------------"
node "$INSTALL_SCRIPT" --help | grep -q "upgrade"
if [ $? -eq 0 ]; then
  echo "✓ Help includes upgrade option"
else
  echo "✗ Help missing upgrade option"
  exit 1
fi
echo ""

# Test 9: Migration from .claude/.5/ to .5/
echo "Test 9: Data Directory Migration"
echo "---------------------------------"
cd /tmp
rm -rf test-5phase-4
mkdir -p test-5phase-4/.claude/commands/5
touch test-5phase-4/.claude/commands/5/plan-feature.md
# Create old-style .claude/.5/ with data
mkdir -p test-5phase-4/.claude/.5/features/TEST-999
echo '{"packageVersion":"1.0.0"}' > test-5phase-4/.claude/.5/version.json
echo '{"projectType":"nextjs"}' > test-5phase-4/.claude/.5/config.json
echo '{"status":"completed"}' > test-5phase-4/.claude/.5/features/TEST-999/state.json
cd test-5phase-4
node "$INSTALL_SCRIPT" --upgrade
# Verify files migrated to .5/
if [ -f ".5/version.json" ] && [ -f ".5/config.json" ] && [ -f ".5/features/TEST-999/state.json" ]; then
  echo "✓ Data migrated from .claude/.5/ to .5/"
else
  echo "✗ Migration failed"
  echo "  .5/version.json: $([ -f .5/version.json ] && echo 'exists' || echo 'missing')"
  echo "  .5/config.json: $([ -f .5/config.json ] && echo 'exists' || echo 'missing')"
  echo "  .5/features/TEST-999/state.json: $([ -f .5/features/TEST-999/state.json ] && echo 'exists' || echo 'missing')"
  exit 1
fi
# Verify old directory removed
if [ -d ".claude/.5" ]; then
  echo "✗ Old .claude/.5/ directory not removed"
  exit 1
else
  echo "✓ Old .claude/.5/ directory removed"
fi
echo ""

# Test 10: Codex Fresh Install
echo "Test 10: Codex Fresh Install"
echo "----------------------------"
cd /tmp
rm -rf test-5phase-codex-1
mkdir test-5phase-codex-1
cd test-5phase-codex-1
CODEX_INSTALL_OUTPUT="$(node "$INSTALL_SCRIPT" --codex --local 2>&1)"
echo "$CODEX_INSTALL_OUTPUT"
if [ -f ".5/version.json" ]; then
  echo "✓ version.json created"
else
  echo "✗ version.json not created"
  exit 1
fi
if [ -f ".codex/skills/5-plan/SKILL.md" ]; then
  echo "✓ Commands converted to Codex skills"
else
  echo "✗ Codex skills not created"
  exit 1
fi
if [ -f ".codex/skills/configure-project-skills/SKILL.md" ] && grep -q '\.5/rules/' .codex/skills/configure-rules/SKILL.md \
  && ! grep -q '\.codex/rules' .codex/skills/configure-rules/SKILL.md .codex/skills/5-configure/SKILL.md .codex/skills/5-reconfigure/SKILL.md; then
  echo "✓ Configure skills installed for Codex, rules indexed from .5/rules/"
else
  echo "✗ Codex configure skills not installed or rules not under .5/rules/"
  exit 1
fi
if [ -f ".codex/skills/review-style/SKILL.md" ] && [ -f ".codex/skills/baseline-conventions/SKILL.md" ]; then
  echo "✓ Review style skills installed for Codex"
else
  echo "✗ Codex review style skills not installed"
  exit 1
fi
if [ -e ".codex/skills/5-commit" ] || [ -e ".codex/skills/generate-readme" ] || [ -e ".codex/skills/configure-skills" ]; then
  echo "✗ Removed skill installed for Codex"
  exit 1
else
  echo "✓ Removed skills not installed for Codex"
fi
if [ -f ".codex/bin/sync-agents.cjs" ]; then
  echo "✓ Sync helper installed"
else
  echo "✗ Sync helper missing"
  exit 1
fi
for helper_skill in 5-apply-review-findings 5-triage-pr-comments 5-reply-pr-comments; do
  if [ -e ".codex/skills/${helper_skill}" ]; then
    echo "✗ Removed review helper skill installed: ${helper_skill}"
    exit 1
  fi
done
echo "✓ Removed review helper skills not installed"
if [ -e ".codex/agents" ]; then
  echo "✗ Workflow agents installed for Codex"
  exit 1
else
  echo "✓ No workflow agents installed for Codex"
fi
if [ -e ".codex/instructions.md" ]; then
  echo "✗ instructions.md generated (Codex never reads it)"
  exit 1
else
  echo "✓ No unread instructions.md generated"
fi
if [ -d ".codex/templates" ]; then
  echo "✓ Templates installed"
else
  echo "✗ Templates not installed"
  exit 1
fi
# Verify skill content has adapter header
if grep -q "codex_skill_adapter" .codex/skills/5-plan/SKILL.md; then
  echo "✓ Skill has Codex adapter header"
else
  echo "✗ Skill missing Codex adapter header"
  exit 1
fi
# Verify slash commands converted to skill mentions
if grep -q '\$5-implement' .codex/skills/5-plan/SKILL.md; then
  echo "✓ Slash commands converted to \$ skill mentions"
else
  echo "✗ Slash command conversion failed"
  exit 1
fi
# Verify no .claude/ directory references in converted skills
if grep -q '\.claude/' .codex/skills/5-plan/SKILL.md; then
  echo "✗ Still contains .claude/ path references"
  exit 1
else
  echo "✓ Path references converted from .claude/ to .codex/"
fi
# Verify Claude CLI setup commands are not carried into Codex configure skill
if grep -q 'claude mcp add\|claude plugin install' .codex/skills/5-configure/SKILL.md; then
  echo "✗ Codex configure skill still contains Claude CLI setup commands"
  exit 1
else
  echo "✓ Claude CLI setup commands removed from Codex configure skill"
fi
# Verify no Claude hooks installed
if [ -d ".codex/hooks" ]; then
  echo "✗ Hooks directory should not exist for Codex"
  exit 1
else
  echo "✓ No hooks directory (correct for Codex)"
fi
echo ""

# Test 11: Codex Uninstall
echo "Test 11: Codex Uninstall"
echo "------------------------"
mkdir -p .codex/skills/5-commit .codex/skills/generate-readme && echo "# old" > .codex/skills/5-commit/SKILL.md
node "$INSTALL_SCRIPT" --codex --uninstall
if [ -e ".codex/skills/5-commit" ] || [ -e ".codex/skills/generate-readme" ]; then
  echo "✗ Retired Codex skills left after uninstall"
  exit 1
fi
echo "✓ Retired Codex skills removed on uninstall"
for skill in 5-plan 5-implement 5-review 5-address-review-findings; do
  if [ -f ".codex/skills/${skill}/SKILL.md" ]; then
    echo "✗ Workflow skill not removed: ${skill}"
    exit 1
  fi
done
echo "✓ Workflow skills removed"
if [ -f ".codex/agents/step-orchestrator-agent.md" ] || [ -f ".codex/agents/step-executor-agent.md" ] || [ -f ".codex/agents/verification-agent.md" ]; then
  echo "✗ Workflow agents not removed"
  exit 1
else
  echo "✓ Workflow agents removed"
fi
if [ -f ".codex/instructions.md" ]; then
  echo "✗ instructions.md not removed"
  exit 1
else
  echo "✓ instructions.md removed"
fi
if [ -d ".5" ]; then
  echo "✗ .5/ directory not removed"
  exit 1
else
  echo "✓ .5/ directory removed"
fi
if [ -e ".codex/bin/sync-agents.cjs" ]; then
  echo "✗ Sync helper should be removed on Codex uninstall"
  exit 1
else
  echo "✓ Sync helper removed"
fi
echo ""

# Test 12: Codex Legacy Install Migration
echo "Test 12: Codex Legacy Install Migration"
echo "---------------------------------------"
cd /tmp
rm -rf test-5phase-codex-legacy
mkdir -p test-5phase-codex-legacy/.codex/skills/5-plan-feature
mkdir -p test-5phase-codex-legacy/.codex/skills/5-implement-feature
echo "# old" > test-5phase-codex-legacy/.codex/skills/5-plan-feature/SKILL.md
echo "# old" > test-5phase-codex-legacy/.codex/skills/5-implement-feature/SKILL.md
mkdir -p test-5phase-codex-legacy/.codex/agents
touch test-5phase-codex-legacy/.codex/agents/step-orchestrator-agent.md
cd test-5phase-codex-legacy
node "$INSTALL_SCRIPT" --codex --upgrade
if [ -f ".codex/skills/5-plan/SKILL.md" ] && [ -f ".codex/skills/5-implement/SKILL.md" ]; then
  echo "✓ New Codex v2 skills installed for legacy upgrade"
else
  echo "✗ New Codex v2 skills missing after legacy upgrade"
  exit 1
fi
if [ -e ".codex/skills/5-plan-feature" ] || [ -e ".codex/skills/5-implement-feature" ]; then
  echo "✗ Legacy Codex skills still present"
  exit 1
else
  echo "✓ Legacy Codex skills removed"
fi
if [ -e ".codex/agents/step-orchestrator-agent.md" ]; then
  echo "✗ Legacy Codex workflow agent still present"
  exit 1
else
  echo "✓ Legacy Codex workflow agent removed"
fi
echo ""

# Test 13: Orphan Cleanup Stays Inside the Install
echo "Test 13: Orphan Cleanup Stays Inside the Install"
echo "------------------------------------------------"
cd /tmp
rm -rf test-5phase-5
mkdir -p test-5phase-5/project test-5phase-5/linked-victim test-5phase-5/escape-victim
echo "keep" > test-5phase-5/linked-victim/secret
echo "keep" > test-5phase-5/escape-victim/secret
cd test-5phase-5/project
node "$INSTALL_SCRIPT" --local > /dev/null
ln -s ../../../linked-victim .claude/skills/use-index
echo '{"packageVersion":"0.9.0","manifest":["skills/use-index","../../escape-victim"]}' > .5/version.json
node "$INSTALL_SCRIPT" --upgrade > /dev/null
if [ -f ../linked-victim/secret ] && [ ! -e .claude/skills/use-index ]; then
  echo "✓ Orphaned symlink removed without touching its target"
else
  echo "✗ Orphan cleanup followed a symlink out of the install"
  exit 1
fi
if [ -f ../escape-victim/secret ]; then
  echo "✓ Manifest entries outside the install are ignored"
else
  echo "✗ Orphan cleanup deleted a path outside the install"
  exit 1
fi
echo ""

# Cleanup
echo "Cleanup"
echo "-------"
rm -rf /tmp/test-5phase-1 /tmp/test-5phase-2 /tmp/test-5phase-3 /tmp/test-5phase-4 /tmp/test-5phase-5 /tmp/test-5phase-codex-1 /tmp/test-5phase-codex-legacy
echo "✓ Cleaned up test directories"
echo ""

echo "All tests passed!"
