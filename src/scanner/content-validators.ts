import { readFile, readdir, stat } from 'node:fs/promises';
import { join } from 'node:path';
import type { ContentValidation } from '../core/types.js';

// --- Helper functions ---

async function readFileIfExists(path: string): Promise<string | null> {
  try {
    return await readFile(path, 'utf-8');
  } catch {
    return null;
  }
}

async function countSubstantiveFiles(dir: string, minChars: number): Promise<number> {
  try {
    const entries = await readdir(dir, { withFileTypes: true });
    let count = 0;
    for (const entry of entries) {
      if (entry.name.startsWith('.')) continue;
      if (entry.isFile()) {
        try {
          const content = await readFile(join(dir, entry.name), 'utf-8');
          if (content.length >= minChars) count++;
        } catch {
          // Unreadable file
        }
      }
    }
    return count;
  } catch {
    return 0;
  }
}

function hasPlaceholders(content: string): boolean {
  return /\[TODO\]|\[PLACEHOLDER\]|\{\{.*?\}\}|YOUR[_-]KEY[_-]HERE|CHANGEME/i.test(content);
}

function hasRuleKeywords(content: string): boolean {
  const lower = content.toLowerCase();
  const keywords = ['must', 'never', 'always', "don't", 'important', 'required', 'forbidden'];
  return keywords.some(kw => lower.includes(kw));
}

function hasDecisionFrameworkKeywords(content: string): boolean {
  const lower = content.toLowerCase();
  const keywords = ['if', 'when', 'steps', 'process', 'criteria', 'quality'];
  let matches = 0;
  for (const kw of keywords) {
    if (lower.includes(kw)) matches++;
  }
  // Require at least 2 keyword matches to avoid false positives from a single "if"
  return matches >= 2;
}

function hasQualityStandards(content: string): boolean {
  const lower = content.toLowerCase();
  const keywords = ['edge case', 'error', 'exception', 'fallback', 'validation', 'quality', 'standard', 'ensure', 'verify'];
  return keywords.some(kw => lower.includes(kw));
}

function isPlaceholderApiKey(value: string): boolean {
  const lower = value.toLowerCase();
  return /your[_-]?key[_-]?here|sk-xxx|todo|placeholder|changeme|replace[_-]?me|insert[_-]?key/i.test(lower)
    || lower === ''
    || lower === '""'
    || lower === "''";
}

// --- Layer-specific validators ---

async function validateModel(directory: string, evidence: string[]): Promise<ContentValidation> {
  let score = 0;
  const reasons: string[] = [];

  // Check for real API key pattern in .env (not placeholders)
  let envFound = false;
  let envIsExample = false;
  for (const envFile of ['.env', '.env.local']) {
    const content = await readFileIfExists(join(directory, envFile));
    if (content) {
      envFound = true;
      const keyPattern = /(OPENAI|ANTHROPIC|CLAUDE|AI|MODEL|GPT|GEMINI|LLAMA).*(_API_KEY|_KEY|_TOKEN|_SECRET)\s*=\s*(.+)/i;
      const match = content.match(keyPattern);
      if (match && match[3] && !isPlaceholderApiKey(match[3].trim())) {
        score += 40;
        reasons.push(`Real API key configured in ${envFile}`);
      } else if (match) {
        score += 15;
        reasons.push(`API key in ${envFile} appears to be a placeholder`);
      }
      break;
    }
  }

  if (!envFound) {
    const exampleContent = await readFileIfExists(join(directory, '.env.example'));
    if (exampleContent) {
      envIsExample = true;
      score += 10;
      reasons.push('.env.example found but no .env — not yet configured');
    }
  }

  // Check for AI SDK in package.json dependencies
  const pkgContent = await readFileIfExists(join(directory, 'package.json'));
  if (pkgContent) {
    try {
      const pkg = JSON.parse(pkgContent);
      const deps = pkg.dependencies || {};
      const aiSdks = ['@anthropic-ai/sdk', 'openai', '@google/generative-ai', '@ai-sdk/', 'langchain', 'llamaindex'];
      const found = aiSdks.some(sdk => Object.keys(deps).some(dep => dep.includes(sdk)));
      if (found) {
        score += 30;
        reasons.push('AI SDK found in package.json dependencies');
      }
    } catch {
      // Invalid JSON
    }
  }

  // Check for Python AI dependencies
  for (const reqFile of ['requirements.txt', 'pyproject.toml', 'Pipfile']) {
    const content = await readFileIfExists(join(directory, reqFile));
    if (content && /(openai|anthropic|google-generativeai|langchain|crewai|autogen|llamaindex|dspy)/i.test(content)) {
      score += 30;
      reasons.push(`AI dependency found in ${reqFile}`);
      break;
    }
  }

  // Check for model config file with actual settings
  const configPatterns = ['model.json', 'model.yaml', 'model.yml', 'ai.config.json', 'ai.config.ts', 'ai.config.js'];
  for (const cfg of configPatterns) {
    const content = await readFileIfExists(join(directory, cfg));
    if (content && content.length > 50 && !hasPlaceholders(content)) {
      score += 30;
      reasons.push(`Model config file ${cfg} with real settings`);
      break;
    }
  }

  // Claude Code settings count as model config
  const claudeSettings = await readFileIfExists(join(directory, '.claude/settings.json'));
  if (claudeSettings && claudeSettings.length > 10) {
    score += 20;
    reasons.push('Claude Code settings configured');
  }

  // Cap at 60 if only .env.example found
  if (envIsExample && score > 60) {
    score = 60;
    reasons.push('Score capped: only .env.example found, no configured environment');
  }

  // Cap at 100
  score = Math.min(score, 100);

  return {
    isSubstantive: score >= 30,
    score,
    reasons,
  };
}

async function validateContext(directory: string, _evidence: string[]): Promise<ContentValidation> {
  let score = 0;
  const reasons: string[] = [];

  // Check CLAUDE.md size and quality
  const claudeMd = await readFileIfExists(join(directory, 'CLAUDE.md'));
  if (claudeMd) {
    if (claudeMd.length > 500) {
      score += 30;
      reasons.push('CLAUDE.md is substantial (>500 chars)');
    } else if (claudeMd.length > 200) {
      score += 15;
      reasons.push('CLAUDE.md exists but is moderate (200-500 chars)');
    } else {
      score += 5;
      reasons.push('CLAUDE.md exists but is minimal (<200 chars)');
    }

    // Check for unfilled placeholders
    if (!hasPlaceholders(claudeMd)) {
      score += 20;
      reasons.push('CLAUDE.md has no unfilled placeholders');
    } else {
      reasons.push('CLAUDE.md contains unfilled TODO/PLACEHOLDER patterns');
    }

    // Check for rule keywords
    if (hasRuleKeywords(claudeMd)) {
      score += 20;
      reasons.push('CLAUDE.md contains rule keywords (must/never/always/important)');
    }
  }

  // Check context/knowledge directories
  for (const dir of ['context', 'knowledge', 'prompts']) {
    const dirPath = join(directory, dir);
    const fileCount = await countSubstantiveFiles(dirPath, 100);
    if (fileCount >= 2) {
      score += 30;
      reasons.push(`${dir}/ directory has ${fileCount} substantive files`);
      break;
    } else if (fileCount === 1) {
      score += 15;
      reasons.push(`${dir}/ directory has 1 substantive file`);
      break;
    }
  }

  score = Math.min(score, 100);

  return {
    isSubstantive: score >= 30,
    score,
    reasons,
  };
}

async function validateSkills(directory: string, _evidence: string[]): Promise<ContentValidation> {
  let score = 0;
  const reasons: string[] = [];

  const skillDirs = ['.claude/skills', 'skills'];
  let totalSkillFiles = 0;
  let hasDecisionFramework = false;
  let hasQuality = false;

  for (const skillDir of skillDirs) {
    const dirPath = join(directory, skillDir);
    try {
      const entries = await readdir(dirPath, { withFileTypes: true });
      for (const entry of entries) {
        if (entry.name.startsWith('.')) continue;
        const fullPath = join(dirPath, entry.name);

        let content: string | null = null;
        if (entry.isFile()) {
          content = await readFileIfExists(fullPath);
        } else if (entry.isDirectory()) {
          // Check for README or main file inside skill subdirectory
          for (const sub of ['README.md', 'index.md', 'index.ts', 'index.js', 'main.py']) {
            content = await readFileIfExists(join(fullPath, sub));
            if (content) break;
          }
        }

        if (content && content.length > 200) {
          totalSkillFiles++;
          if (hasDecisionFrameworkKeywords(content)) hasDecisionFramework = true;
          if (hasQualityStandards(content)) hasQuality = true;
        }
      }
    } catch {
      // Directory not readable
    }
  }

  if (totalSkillFiles >= 1) {
    score += 30;
    reasons.push(`${totalSkillFiles} skill file(s) with >200 chars`);
  }

  if (hasDecisionFramework) {
    score += 30;
    reasons.push('At least one skill contains decision framework keywords');
  }

  if (hasQuality) {
    score += 20;
    reasons.push('At least one skill includes quality standards or edge case handling');
  }

  if (totalSkillFiles >= 3) {
    score += 20;
    reasons.push(`3+ skill files found (${totalSkillFiles})`);
  }

  score = Math.min(score, 100);

  return {
    isSubstantive: score >= 30,
    score,
    reasons,
  };
}

async function validateTools(directory: string, _evidence: string[]): Promise<ContentValidation> {
  let score = 0;
  const reasons: string[] = [];

  const mcpContent = await readFileIfExists(join(directory, '.mcp.json'));
  if (mcpContent) {
    try {
      const mcp = JSON.parse(mcpContent);
      score += 30;
      reasons.push('.mcp.json parses as valid JSON');

      const servers = mcp.mcpServers || {};
      const serverKeys = Object.keys(servers);

      if (serverKeys.length >= 1) {
        score += 30;
        reasons.push(`${serverKeys.length} MCP server(s) configured`);
      }

      // Check for valid command or url fields
      let validServers = 0;
      for (const key of serverKeys) {
        const server = servers[key];
        const cmd = server?.command || '';
        const url = server?.url || '';
        if ((cmd && cmd !== 'TODO' && cmd !== '') || (url && url !== 'TODO' && url !== '')) {
          validServers++;
        }
      }

      if (validServers > 0) {
        score += 20;
        reasons.push(`${validServers} server(s) have valid command/url`);
      }

      if (serverKeys.length >= 3) {
        score += 20;
        reasons.push('3+ MCP servers configured');
      }
    } catch {
      reasons.push('.mcp.json exists but is invalid JSON');
    }
  }

  // Also check tools/ and integrations/ directories
  for (const dir of ['tools', 'integrations', 'mcp']) {
    const fileCount = await countSubstantiveFiles(join(directory, dir), 100);
    if (fileCount >= 1 && score < 30) {
      score += 20;
      reasons.push(`${dir}/ directory has ${fileCount} substantive files`);
    }
  }

  score = Math.min(score, 100);

  return {
    isSubstantive: score >= 30,
    score,
    reasons,
  };
}

async function validateOrchestration(directory: string, _evidence: string[]): Promise<ContentValidation> {
  let score = 0;
  const reasons: string[] = [];

  // Check agents/ directory for 2+ subdirectories with content
  const agentsDir = join(directory, 'agents');
  try {
    const entries = await readdir(agentsDir, { withFileTypes: true });
    let agentDirsWithContent = 0;
    for (const entry of entries) {
      if (!entry.isDirectory() || entry.name.startsWith('.')) continue;
      const subDir = join(agentsDir, entry.name);
      const fileCount = await countSubstantiveFiles(subDir, 50);
      if (fileCount >= 1) agentDirsWithContent++;
    }
    if (agentDirsWithContent >= 2) {
      score += 40;
      reasons.push(`agents/ has ${agentDirsWithContent} subdirectories with content`);
    } else if (agentDirsWithContent === 1) {
      score += 15;
      reasons.push('agents/ has 1 subdirectory with content');
    }
  } catch {
    // No agents directory
  }

  // Check AGENTS.md
  const agentsMd = await readFileIfExists(join(directory, 'AGENTS.md'));
  if (agentsMd && agentsMd.length > 200) {
    score += 30;
    reasons.push('AGENTS.md exists and is substantive (>200 chars)');
  } else if (agentsMd) {
    score += 10;
    reasons.push('AGENTS.md exists but is minimal');
  }

  // Check for workflow or routing files
  const workflowsDir = join(directory, 'workflows');
  const workflowCount = await countSubstantiveFiles(workflowsDir, 100);
  if (workflowCount >= 1) {
    score += 30;
    reasons.push(`workflows/ has ${workflowCount} substantive files`);
  }

  score = Math.min(score, 100);

  return {
    isSubstantive: score >= 30,
    score,
    reasons,
  };
}

async function validateSecurity(directory: string, _evidence: string[]): Promise<ContentValidation> {
  let score = 0;
  const reasons: string[] = [];

  // Check for security scan script with real content
  const scanPaths = ['scripts/security-scan.sh', 'security-scan.sh'];
  for (const p of scanPaths) {
    const content = await readFileIfExists(join(directory, p));
    if (content && content.length > 200) {
      score += 30;
      reasons.push(`Security scan script found: ${p}`);
      break;
    }
  }

  // Check .gitignore excludes .env
  const gitignore = await readFileIfExists(join(directory, '.gitignore'));
  if (gitignore && /\.env/m.test(gitignore)) {
    score += 20;
    reasons.push('.gitignore excludes .env files');
  }

  // Check for pre-commit hooks
  let huskyDir: boolean;
  try {
    const s = await stat(join(directory, '.husky'));
    huskyDir = s.isDirectory();
  } catch {
    huskyDir = false;
  }
  const preCommitYaml = await readFileIfExists(join(directory, '.pre-commit-config.yaml'));

  if (huskyDir || preCommitYaml) {
    score += 25;
    reasons.push('Pre-commit hooks configured');
  }

  // Check for security rules file with specific rules
  const rulesPaths = ['security-rules.md', 'agents/ralph-wiggum/security-rules.md', 'SECURITY.md'];
  for (const p of rulesPaths) {
    const content = await readFileIfExists(join(directory, p));
    if (content && content.length > 200 && hasRuleKeywords(content)) {
      score += 25;
      reasons.push(`Security rules with specific rules: ${p}`);
      break;
    }
  }

  score = Math.min(score, 100);

  return {
    isSubstantive: score >= 30,
    score,
    reasons,
  };
}

async function validateGovernance(directory: string, _evidence: string[]): Promise<ContentValidation> {
  let score = 0;
  const reasons: string[] = [];

  // Check for approval rules or governance config
  const govDirs = ['governance', 'compliance'];
  let govFileFound = false;
  for (const dir of govDirs) {
    const fileCount = await countSubstantiveFiles(join(directory, dir), 100);
    if (fileCount >= 1) {
      score += 30;
      reasons.push(`${dir}/ directory has substantive files`);
      govFileFound = true;
      break;
    }
  }

  // Check for actual rules/thresholds (not empty template)
  if (govFileFound) {
    // Read files from governance directories to check content quality
    for (const dir of govDirs) {
      const dirPath = join(directory, dir);
      try {
        const entries = await readdir(dirPath);
        for (const entry of entries) {
          const content = await readFileIfExists(join(dirPath, entry));
          if (content && content.length > 100 && !hasPlaceholders(content)) {
            score += 30;
            reasons.push('Governance files contain actual rules (no placeholders)');
            break;
          }
        }
        break;
      } catch {
        // Directory not readable
      }
    }
  }

  // Check for escalation paths
  const escalationFiles = ['escalation.md', 'escalation.yaml', 'escalation.json'];
  for (const f of escalationFiles) {
    const content = await readFileIfExists(join(directory, f));
    if (content && content.length > 50) {
      score += 20;
      reasons.push(`Escalation paths defined: ${f}`);
      break;
    }
  }

  // Check for policy files
  const policyFiles = ['POLICY.md', 'policies.md', 'policy.yaml'];
  for (const f of policyFiles) {
    const content = await readFileIfExists(join(directory, f));
    if (content && content.length > 100 && !hasPlaceholders(content)) {
      score += 20;
      reasons.push(`Policy file with specific policies: ${f}`);
      break;
    }
  }

  score = Math.min(score, 100);

  return {
    isSubstantive: score >= 30,
    score,
    reasons,
  };
}

async function validateEvaluation(directory: string, _evidence: string[]): Promise<ContentValidation> {
  let score = 0;
  const reasons: string[] = [];

  // Check for benchmark or evaluation files with content
  const evalDirs = ['benchmarks', 'eval', 'evaluation'];
  for (const dir of evalDirs) {
    const fileCount = await countSubstantiveFiles(join(directory, dir), 100);
    if (fileCount >= 1) {
      score += 30;
      reasons.push(`${dir}/ directory has ${fileCount} substantive files`);
      break;
    }
  }

  // Check for quality rubric with specific criteria
  const rubricFiles = ['quality-rubric.md', 'rubric.md', 'quality.md', 'quality-standards.md'];
  for (const f of rubricFiles) {
    const content = await readFileIfExists(join(directory, f));
    if (content && content.length > 300) {
      score += 30;
      reasons.push(`Quality rubric with specific criteria: ${f}`);
      break;
    }
  }

  // Check for metrics or monitoring configuration
  const metricsDirs = ['metrics', 'monitoring'];
  for (const dir of metricsDirs) {
    const fileCount = await countSubstantiveFiles(join(directory, dir), 50);
    if (fileCount >= 1) {
      score += 20;
      reasons.push(`${dir}/ directory has monitoring config`);
      break;
    }
  }

  // Check for feedback loop mechanism
  const feedbackFiles = ['feedback.md', 'feedback.yaml', 'feedback.json', 'feedback-loop.md'];
  for (const f of feedbackFiles) {
    const content = await readFileIfExists(join(directory, f));
    if (content && content.length > 50) {
      score += 20;
      reasons.push(`Feedback loop defined: ${f}`);
      break;
    }
  }

  score = Math.min(score, 100);

  return {
    isSubstantive: score >= 30,
    score,
    reasons,
  };
}

// --- Main export ---

export async function validateLayerContent(
  layerNumber: number,
  directory: string,
  evidence: string[]
): Promise<ContentValidation> {
  switch (layerNumber) {
    case 1: return validateModel(directory, evidence);
    case 2: return validateContext(directory, evidence);
    case 3: return validateSkills(directory, evidence);
    case 4: return validateTools(directory, evidence);
    case 5: return validateOrchestration(directory, evidence);
    case 6: return validateSecurity(directory, evidence);
    case 7: return validateGovernance(directory, evidence);
    case 8: return validateEvaluation(directory, evidence);
    default: return { isSubstantive: false, score: 0, reasons: ['Unknown layer'] };
  }
}
