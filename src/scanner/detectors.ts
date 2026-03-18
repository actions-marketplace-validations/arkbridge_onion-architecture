import { readdir, readFile, stat } from 'node:fs/promises';
import { join, relative } from 'node:path';
import type { LayerDefinition, LayerResult, DetectionPattern } from '../core/types.js';
import { validateLayerContent } from './content-validators.js';
import { getFrameworkPatterns } from './framework-patterns.js';

async function exists(path: string): Promise<boolean> {
  try {
    await stat(path);
    return true;
  } catch {
    return false;
  }
}

async function isDirectory(path: string): Promise<boolean> {
  try {
    const s = await stat(path);
    return s.isDirectory();
  } catch {
    return false;
  }
}

async function matchGlob(baseDir: string, pattern: DetectionPattern): Promise<string[]> {
  const matches: string[] = [];
  const isRecursive = pattern.pattern.startsWith('**/');
  const globPath = isRecursive ? pattern.pattern.slice(3) : pattern.pattern;
  const segments = globPath.split('/');

  async function search(dir: string, depth: number): Promise<void> {
    if (depth > 5) return;
    try {
      const entries = await readdir(dir, { withFileTypes: true });
      for (const entry of entries) {
        if (['node_modules', 'dist', '.git', '.next', 'build', 'out', 'coverage', '.turbo', '.cache', '__pycache__', 'vendor'].includes(entry.name)) continue;

        const fullPath = join(dir, entry.name);
        const relPath = relative(baseDir, fullPath);

        // Check if this entry matches the full glob path from here
        if (await matchesFullPath(baseDir, relPath, segments)) {
          if (pattern.pattern.endsWith('/')) {
            if (entry.isDirectory()) matches.push(relPath);
          } else {
            matches.push(relPath);
          }
        }

        // Recurse into directories for ** patterns
        if (entry.isDirectory() && isRecursive) {
          await search(fullPath, depth + 1);
        }
      }
    } catch {
      // Directory not readable
    }
  }

  await search(baseDir, 0);
  return matches;
}

async function matchesFullPath(baseDir: string, relPath: string, segments: string[]): Promise<boolean> {
  const pathParts = relPath.split('/');

  // For a pattern like ".githooks/*", we need pathParts to end with a matching sequence
  // e.g. relPath "foo/.githooks/pre-commit" should match segments [".githooks", "*"]
  if (pathParts.length < segments.length) return false;

  // Check if the tail of the path matches the segments
  const tailStart = pathParts.length - segments.length;
  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    const part = pathParts[tailStart + i];
    if (seg === '**') continue;
    if (!matchesPattern(part, seg)) return false;
  }
  return true;
}

function matchesPattern(filename: string, pattern: string): boolean {
  const regex = pattern
    .replace(/\./g, '\\.')
    .replace(/\*/g, '.*')
    .replace(/\{([^}]+)\}/g, (_, group: string) => `(${group.split(',').join('|')})`)
    .replace(/\?/g, '.');
  return new RegExp(`^${regex}$`).test(filename);
}

async function checkContentPattern(filePath: string, contentPattern: string): Promise<boolean> {
  try {
    const content = await readFile(filePath, 'utf-8');
    return new RegExp(contentPattern, 'i').test(content);
  } catch {
    return false;
  }
}

/**
 * Detect a single pattern against a directory.
 * Returns an evidence string if the pattern matches, null otherwise.
 */
async function detectPattern(pattern: DetectionPattern, directory: string): Promise<string | null> {
  switch (pattern.type) {
    case 'file': {
      const filePath = join(directory, pattern.pattern);
      if (await exists(filePath)) {
        if (pattern.contentPattern) {
          if (await checkContentPattern(filePath, pattern.contentPattern)) {
            return `${pattern.description}: ${pattern.pattern}`;
          }
        } else {
          return `${pattern.description}: ${pattern.pattern}`;
        }
      }
      return null;
    }

    case 'directory': {
      const dirPath = join(directory, pattern.pattern);
      if (await isDirectory(dirPath)) {
        try {
          const entries = await readdir(dirPath);
          const meaningful = entries.filter(e => !e.startsWith('.'));
          const minRequired = pattern.minEntries || 1;
          if (meaningful.length >= minRequired) {
            return `${pattern.description}: ${pattern.pattern}/ (${meaningful.length} entries)`;
          }
        } catch {
          // Not readable
        }
      }
      return null;
    }

    case 'glob': {
      const matches = await matchGlob(directory, pattern);
      if (matches.length > 0) {
        const display = matches.length <= 3
          ? matches.join(', ')
          : `${matches.slice(0, 3).join(', ')} +${matches.length - 3} more`;
        return `${pattern.description}: ${display}`;
      }
      return null;
    }

    case 'content': {
      const filePath = join(directory, pattern.pattern);
      if (await exists(filePath) && pattern.contentPattern) {
        if (await checkContentPattern(filePath, pattern.contentPattern)) {
          return `${pattern.description}: ${pattern.pattern}`;
        }
      }
      return null;
    }
  }

  return null;
}

export async function detectLayer(
  layer: LayerDefinition,
  directory: string
): Promise<LayerResult> {
  const evidence: string[] = [];

  // Run standard detection patterns
  for (const pattern of layer.detectionPatterns) {
    const result = await detectPattern(pattern, directory);
    if (result) evidence.push(result);
  }

  // For Layer 1 (Model), also check framework patterns if no evidence yet
  if (layer.number === 1 && evidence.length === 0) {
    const frameworks = getFrameworkPatterns();
    for (const fw of frameworks) {
      for (const pattern of fw.patterns) {
        const result = await detectPattern(pattern, directory);
        if (result) {
          evidence.push(`${fw.displayName} framework detected: ${result}`);
        }
      }
    }
  }

  // Content validation — check quality, not just existence
  const contentValidation = evidence.length > 0
    ? await validateLayerContent(layer.number, directory, evidence)
    : { isSubstantive: false, score: 0, reasons: ['No evidence found'] };

  // A layer with evidence but very low content score (<20) is not truly detected
  const detected = evidence.length > 0 && contentValidation.score >= 20;

  return {
    layer,
    detected,
    evidence,
    contentScore: contentValidation.score,
    weightedScore: detected ? layer.weight * (contentValidation.score / 100) : 0,
    consistencyIssues: [],
  };
}
