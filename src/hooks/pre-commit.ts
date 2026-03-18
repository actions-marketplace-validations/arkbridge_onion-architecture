import { writeFile, readFile, access, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { execSync } from 'node:child_process';

export function generatePreCommitHook(): string {
  return [
    '#!/bin/sh',
    '# Onion Architecture Pre-Commit Guard',
    '# Installed by: npx onion-check --guard',
    '',
    '# Run onion-check in quiet mode',
    'RESULT=$(npx onion-check . --quiet 2>/dev/null)',
    'SCORE=$(echo "$RESULT" | grep -o "Score: [0-9]*" | grep -o "[0-9]*")',
    'MIN_SCORE=${ONION_MIN_SCORE:-0}',
    '',
    'if [ -n "$SCORE" ] && [ "$MIN_SCORE" -gt "0" ] && [ "$SCORE" -lt "$MIN_SCORE" ]; then',
    '  echo ""',
    '  echo "\\033[31m  Onion Architecture score ($SCORE/8) is below minimum ($MIN_SCORE/8)\\033[0m"',
    '  echo "  Run \'npx onion-check\' to see what\'s missing."',
    '  echo ""',
    '  echo "  To bypass: git commit --no-verify"',
    '  echo "  To change minimum: export ONION_MIN_SCORE=N"',
    '  exit 1',
    'fi',
    '',
    '# Check for score regression',
    'if [ -f .onion/history.json ] && [ -n "$SCORE" ]; then',
    '  PREV_SCORE=$(node -e "try{const h=JSON.parse(require(\'fs\').readFileSync(\'.onion/history.json\',\'utf8\'));const e=h.entries;console.log(e.length?e[e.length-1].score:0)}catch{console.log(0)}" 2>/dev/null || echo "0")',
    '  if [ -n "$PREV_SCORE" ] && [ "$SCORE" -lt "$PREV_SCORE" ]; then',
    '    echo ""',
    '    echo "\\033[33m  Onion score dropped: $PREV_SCORE -> $SCORE\\033[0m"',
    '    echo "  Run \'npx onion-check\' to investigate."',
    '    echo ""',
    '  fi',
    'fi',
    '',
  ].join('\n');
}

export async function installPreCommitHook(directory: string): Promise<boolean> {
  const hooksDir = join(directory, '.git', 'hooks');

  // Check if .git/hooks exists
  try {
    await access(hooksDir);
  } catch {
    // Try creating .git/hooks in case .git exists but hooks doesn't
    try {
      await access(join(directory, '.git'));
      await mkdir(hooksDir, { recursive: true });
    } catch {
      return false;
    }
  }

  const hookPath = join(hooksDir, 'pre-commit');
  const hookContent = generatePreCommitHook();
  const marker = '# Onion Architecture Pre-Commit Guard';

  // Check if a pre-commit hook already exists
  try {
    const existing = await readFile(hookPath, 'utf-8');

    // If our hook is already in there, update it
    if (existing.includes(marker)) {
      // Replace the existing onion section
      const beforeMarker = existing.indexOf(marker);
      // Find the start of the line containing the marker
      const lineStart = existing.lastIndexOf('\n', beforeMarker - 1) + 1;
      // Find the end: look for next "# " that starts a different section, or EOF
      const afterMarker = existing.indexOf(marker) + marker.length;
      const rest = existing.slice(afterMarker);
      // Find the next shebang or section marker that isn't ours
      const nextSection = rest.search(/\n#![/]|(\n# (?!Onion|Installed|Run onion))/);
      const endPos = nextSection >= 0 ? afterMarker + nextSection + 1 : existing.length;

      const before = existing.slice(0, lineStart);
      const after = existing.slice(endPos);
      await writeFile(hookPath, before + hookContent + after);
    } else {
      // Append our hook to the existing file
      const separator = existing.endsWith('\n') ? '\n' : '\n\n';
      await writeFile(hookPath, existing + separator + hookContent);
    }
  } catch {
    // No existing hook — write a new one
    await writeFile(hookPath, hookContent);
  }

  // Make executable
  try {
    execSync(`chmod +x "${hookPath}"`);
  } catch {
    // On systems where execSync fails, try a fallback
    try {
      const { chmod } = await import('node:fs/promises');
      await chmod(hookPath, 0o755);
    } catch {
      // Best effort — the hook file is written at least
    }
  }

  return true;
}
