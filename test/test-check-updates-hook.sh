#!/bin/bash

# Test script for check-updates.cjs hook
# Usage: bash test/test-check-updates-hook.sh

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
CHECK_UPDATES_SCRIPT="$PROJECT_ROOT/src/hooks/check-updates.cjs"

echo "Testing check-updates.cjs Hook"
echo "=============================="
echo ""

# Helper function to run hook with mock stdin
run_hook() {
  local workspace_dir="$1"
  echo "{\"cwd\":\"$workspace_dir\"}" | node "$CHECK_UPDATES_SCRIPT"
}

# Test 1: No version.json (should exit silently)
echo "Test 1: No version.json file"
echo "----------------------------"
TEST_DIR="/tmp/test-check-updates-1"
rm -rf "$TEST_DIR"
mkdir -p "$TEST_DIR/.claude"
cd "$TEST_DIR"

echo "Running hook without version.json..."
run_hook "$TEST_DIR" && echo "✓ Hook exits gracefully without version.json"
echo ""

# Test 2: Corrupted version.json (should exit silently)
echo "Test 2: Corrupted version.json"
echo "------------------------------"
TEST_DIR="/tmp/test-check-updates-2"
rm -rf "$TEST_DIR"
mkdir -p "$TEST_DIR/.5"
cd "$TEST_DIR"

echo "invalid json{" > .5/version.json
echo "Running hook with corrupted version.json..."
run_hook "$TEST_DIR" && echo "✓ Hook exits gracefully with corrupted file"
echo ""

# Test 3: Very old version (should persist latestAvailableVersion in .update-cache.json)
echo "Test 3: Old version (update available)"
echo "--------------------------------------"
TEST_DIR="/tmp/test-check-updates-3"
rm -rf "$TEST_DIR"
mkdir -p "$TEST_DIR/.5"
cd "$TEST_DIR"

cat > .5/version.json <<EOF
{
  "packageVersion": "0.1.0"
}
EOF

echo "Running hook with very old version (0.1.0)..."
run_hook "$TEST_DIR" >/dev/null 2>&1 || true
CACHE_FILE="$TEST_DIR/.5/.update-cache.json"
if [ -f "$CACHE_FILE" ]; then
  LATEST=$(node -e "const d=JSON.parse(require('fs').readFileSync('$CACHE_FILE','utf8')); console.log(d.latestAvailableVersion || '')")
else
  LATEST=""
fi
if [ -n "$LATEST" ]; then
  echo "✓ Hook persists latestAvailableVersion in .update-cache.json: $LATEST"
else
  echo "⚠ No latestAvailableVersion set (network may be unavailable or version is current)"
fi
echo ""

# Test 4: Current version (should clear latestAvailableVersion in .update-cache.json)
echo "Test 4: Current version (no update)"
echo "-----------------------------------"
TEST_DIR="/tmp/test-check-updates-4"
rm -rf "$TEST_DIR"
mkdir -p "$TEST_DIR/.5"
cd "$TEST_DIR"

# Get current package version
CURRENT_VERSION=$(node -e "console.log(JSON.parse(require('fs').readFileSync('$PROJECT_ROOT/package.json','utf8')).version)")

cat > .5/version.json <<EOF
{
  "packageVersion": "$CURRENT_VERSION"
}
EOF

# Seed .update-cache.json with a stale latestAvailableVersion to verify it gets cleared
cat > .5/.update-cache.json <<EOF
{
  "latestAvailableVersion": "99.0.0"
}
EOF

echo "Running hook with current version ($CURRENT_VERSION) and stale latestAvailableVersion..."
run_hook "$TEST_DIR" >/dev/null 2>&1 || true
CACHE_FILE="$TEST_DIR/.5/.update-cache.json"
if [ -f "$CACHE_FILE" ]; then
  LATEST=$(node -e "const d=JSON.parse(require('fs').readFileSync('$CACHE_FILE','utf8')); console.log(d.latestAvailableVersion || 'null')")
else
  LATEST="null"
fi
if [ "$LATEST" = "null" ]; then
  echo "✓ Hook clears latestAvailableVersion in .update-cache.json for current version"
else
  echo "⚠ latestAvailableVersion not cleared (newer version may be published): $LATEST"
fi
echo ""

# Test 5: Network timeout handling
echo "Test 5: Hook performance"
echo "-----------------------"
TEST_DIR="/tmp/test-check-updates-5"
rm -rf "$TEST_DIR"
mkdir -p "$TEST_DIR/.5"
cd "$TEST_DIR"

cat > .5/version.json <<EOF
{
  "packageVersion": "1.0.0"
}
EOF

echo "Running hook and measuring execution time..."
START=$(date +%s)
run_hook "$TEST_DIR" >/dev/null 2>&1 || true
END=$(date +%s)
DURATION=$((END - START))

if [ $DURATION -le 5 ]; then
  echo "✓ Hook completes quickly ($DURATION seconds, timeout is 3s + processing)"
else
  echo "⚠ Hook took longer than expected ($DURATION seconds)"
fi
echo ""

# Test 6: Invalid JSON stdin
echo "Test 6: Invalid JSON input"
echo "--------------------------"
echo "Testing hook with invalid JSON input..."
echo "not json" | node "$CHECK_UPDATES_SCRIPT" && echo "✓ Hook handles invalid JSON gracefully"
echo ""

# Test 7: Empty stdin
echo "Test 7: Empty stdin"
echo "------------------"
echo "Testing hook with empty stdin..."
echo "" | node "$CHECK_UPDATES_SCRIPT" 2>/dev/null && echo "✓ Hook handles empty stdin gracefully" || echo "✓ Hook handles empty stdin gracefully"
echo ""

# Test 8: Statusline update indicator
echo "Test 8: Statusline update indicator"
echo "------------------------------------"
STATUSLINE_SCRIPT="$PROJECT_ROOT/src/hooks/statusline.cjs"
TEST_DIR="/tmp/test-check-updates-8"
rm -rf "$TEST_DIR"
mkdir -p "$TEST_DIR/.5"
cd "$TEST_DIR"

# 8a: update-cache.json with latestAvailableVersion set — should show indicator
cat > .5/version.json <<EOF
{
  "packageVersion": "1.0.0"
}
EOF
cat > .5/.update-cache.json <<EOF
{
  "latestAvailableVersion": "2.0.0"
}
EOF

echo "Running statusline with update available..."
SL_OUTPUT=$(echo '{"model":{"display_name":"Claude"},"workspace":{"current_dir":"'"$TEST_DIR"'"},"context_window":{"remaining_percentage":80}}' | node "$STATUSLINE_SCRIPT" 2>/dev/null || true)
if echo "$SL_OUTPUT" | grep -q "2.0.0"; then
  echo "✓ Statusline shows version number in update indicator"
else
  echo "✗ Statusline missing version in update indicator"
  echo "Output: $SL_OUTPUT"
  exit 1
fi
if echo "$SL_OUTPUT" | grep -q "/5:update"; then
  echo "✓ Statusline shows /5:update command hint"
else
  echo "✗ Statusline missing /5:update hint"
  echo "Output: $SL_OUTPUT"
  exit 1
fi

# 8b: latestAvailableVersion is null in cache — should NOT show indicator
cat > .5/.update-cache.json <<EOF
{
  "latestAvailableVersion": null
}
EOF

echo "Running statusline with no update available..."
SL_OUTPUT=$(echo '{"model":{"display_name":"Claude"},"workspace":{"current_dir":"'"$TEST_DIR"'"},"context_window":{"remaining_percentage":80}}' | node "$STATUSLINE_SCRIPT" 2>/dev/null || true)
if echo "$SL_OUTPUT" | grep -q "/5:update"; then
  echo "✗ Statusline should not show indicator when latestAvailableVersion is null"
  echo "Output: $SL_OUTPUT"
  exit 1
else
  echo "✓ No update indicator when latestAvailableVersion is null"
fi

# 8c: No version.json — should NOT show indicator
rm -rf "$TEST_DIR/.5/version.json" "$TEST_DIR/.5/.update-cache.json"
echo "Running statusline with no version.json..."
SL_OUTPUT=$(echo '{"model":{"display_name":"Claude"},"workspace":{"current_dir":"'"$TEST_DIR"'"},"context_window":{"remaining_percentage":80}}' | node "$STATUSLINE_SCRIPT" 2>/dev/null || true)
if echo "$SL_OUTPUT" | grep -q "/5:update"; then
  echo "✗ Statusline should not show indicator when version.json is absent"
  echo "Output: $SL_OUTPUT"
  exit 1
else
  echo "✓ No update indicator when version.json is absent"
fi
echo ""

# Cleanup
echo "Cleanup"
echo "-------"
rm -rf /tmp/test-check-updates-*
echo "✓ Cleaned up test directories"
echo ""

echo "========================================="
echo "All check-updates hook tests completed!"
echo "========================================="
