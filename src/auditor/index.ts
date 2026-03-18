import { readdir, readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';

export interface QualityIssue {
  severity: 'error' | 'warning' | 'suggestion';
  message: string;
  fix: string;
}

export interface LayerAudit {
  layerNumber: number;
  layerName: string;
  qualityScore: number;
  issues: QualityIssue[];
}

async function readFileIfExists(path: string): Promise<string | null> {
  try {
    return await readFile(path, 'utf-8');
  } catch {
    return null;
  }
}

async function dirEntryCount(path: string): Promise<number> {
  try {
    const entries = await readdir(path);
    return entries.filter(e => !e.startsWith('.')).length;
  } catch {
    return 0;
  }
}

async function auditModel(dir: string): Promise<LayerAudit> {
  const issues: QualityIssue[] = [];
  let score = 100;

  const envExample = await readFileIfExists(join(dir, '.env.example'));
  const env = await readFileIfExists(join(dir, '.env'));

  if (envExample) {
    if (envExample.includes('your-api-key') || envExample.includes('sk-ant-...') || envExample.includes('sk-...')) {
      // Expected for .env.example
    } else if (envExample.length < 50) {
      issues.push({ severity: 'warning', message: '.env.example is too sparse — add all required variables with descriptions', fix: 'Add comments explaining each variable and provide example values' });
      score -= 15;
    }
  }

  if (env) {
    const hasRealKey = /[A-Z_]+=\S{10,}/.test(env);
    if (!hasRealKey) {
      issues.push({ severity: 'warning', message: '.env exists but appears to have no configured API keys', fix: 'Add your API key to .env' });
      score -= 20;
    }
  }

  const modelConfig = await readFileIfExists(join(dir, 'model.config.json'));
  if (!modelConfig && !envExample) {
    score = 0;
  }

  return { layerNumber: 1, layerName: 'Model', qualityScore: Math.max(0, score), issues };
}

async function auditContext(dir: string): Promise<LayerAudit> {
  const issues: QualityIssue[] = [];
  let score = 100;

  const claudeMd = await readFileIfExists(join(dir, 'CLAUDE.md'));
  if (claudeMd) {
    if (claudeMd.length < 200) {
      issues.push({ severity: 'error', message: 'CLAUDE.md is too short — under 200 characters is not enough context for production use', fix: 'Add company background, audience description, tone rules, and specific instructions' });
      score -= 30;
    }

    const placeholders = ['[Add', '[TODO', '[Your', '[Insert', '[Describe', '[Fill'];
    const foundPlaceholders = placeholders.filter(p => claudeMd.includes(p));
    if (foundPlaceholders.length > 0) {
      issues.push({ severity: 'error', message: `CLAUDE.md has ${foundPlaceholders.length} unfilled placeholder(s) — the AI will produce generic output until these are filled`, fix: 'Replace all bracketed placeholders with real content' });
      score -= 15 * foundPlaceholders.length;
    }

    if (!claudeMd.toLowerCase().includes('rule') && !claudeMd.toLowerCase().includes('must') && !claudeMd.toLowerCase().includes('never') && !claudeMd.toLowerCase().includes('always')) {
      issues.push({ severity: 'warning', message: 'CLAUDE.md has no explicit rules — the AI has no guardrails', fix: 'Add a "Rules" section with specific do/don\'t constraints' });
      score -= 15;
    }

    if (!claudeMd.toLowerCase().includes('tone') && !claudeMd.toLowerCase().includes('voice') && !claudeMd.toLowerCase().includes('style')) {
      issues.push({ severity: 'suggestion', message: 'No tone/voice guidance — the AI will default to generic professional tone', fix: 'Add tone instructions: formal vs casual, technical vs accessible, etc.' });
      score -= 5;
    }
  } else {
    score = 0;
  }

  const contextDir = await dirEntryCount(join(dir, 'context'));
  if (contextDir === 0) {
    issues.push({ severity: 'suggestion', message: 'No context/ directory — consider adding reference docs, client profiles, or process documentation', fix: 'Create context/ and add business knowledge files' });
    score -= 5;
  }

  return { layerNumber: 2, layerName: 'Context', qualityScore: Math.max(0, score), issues };
}

async function auditSkills(dir: string): Promise<LayerAudit> {
  const issues: QualityIssue[] = [];
  let score = 100;

  const skillsDir = join(dir, 'skills');
  const skillCount = await dirEntryCount(skillsDir);

  if (skillCount === 0) {
    score = 0;
    return { layerNumber: 3, layerName: 'Skills', qualityScore: 0, issues };
  }

  // Audit individual skills
  try {
    const entries = await readdir(skillsDir);
    let goodSkills = 0;
    let weakSkills = 0;

    for (const entry of entries) {
      if (entry === 'README.md' || entry.startsWith('.')) continue;
      const content = await readFileIfExists(join(skillsDir, entry));
      if (!content) continue;

      const name = entry.replace(/\.[^.]+$/, '');
      let skillScore = 100;
      const skillIssues: string[] = [];

      if (content.length < 200) {
        skillIssues.push('too short');
        skillScore -= 30;
      }

      const hasDecisionFramework = content.toLowerCase().includes('decision') || content.toLowerCase().includes('when to') || content.toLowerCase().includes('framework');
      if (!hasDecisionFramework) {
        skillIssues.push('no decision framework');
        skillScore -= 20;
      }

      const hasQualityStandards = content.toLowerCase().includes('quality') || content.toLowerCase().includes('standard') || content.toLowerCase().includes('checklist');
      if (!hasQualityStandards) {
        skillIssues.push('no quality standards');
        skillScore -= 20;
      }

      const hasEdgeCases = content.toLowerCase().includes('edge') || content.toLowerCase().includes('escalat') || content.toLowerCase().includes('exception');
      if (!hasEdgeCases) {
        skillIssues.push('no edge case handling');
        skillScore -= 15;
      }

      const placeholders = ['[Add', '[TODO', '[Your', '[Insert', '[Describe', '[Fill', '[Define'];
      if (placeholders.some(p => content.includes(p))) {
        skillIssues.push('has unfilled placeholders');
        skillScore -= 15;
      }

      if (skillScore < 60) {
        weakSkills++;
        issues.push({
          severity: 'warning',
          message: `Skill "${name}" scores ${skillScore}/100 — ${skillIssues.join(', ')}`,
          fix: `Improve ${name}: add ${skillIssues.map(i => i.replace('no ', '')).join(', ')}`,
        });
      } else {
        goodSkills++;
      }
    }

    if (weakSkills > 0 && goodSkills === 0) {
      score = 40;
    } else if (weakSkills > goodSkills) {
      score = 60;
    } else if (weakSkills > 0) {
      score = 80;
    }
  } catch {
    // Can't read skills dir
  }

  return { layerNumber: 3, layerName: 'Skills', qualityScore: Math.max(0, score), issues };
}

async function auditTools(dir: string): Promise<LayerAudit> {
  const issues: QualityIssue[] = [];
  let score = 100;

  const mcpJson = await readFileIfExists(join(dir, '.mcp.json'));
  if (mcpJson) {
    try {
      const config = JSON.parse(mcpJson);
      const servers = config.mcpServers || {};
      const serverCount = Object.keys(servers).length;

      if (serverCount === 0) {
        issues.push({ severity: 'warning', message: '.mcp.json exists but has no servers configured', fix: 'Add MCP server configurations for the tools your AI needs' });
        score -= 30;
      }

      for (const [name, server] of Object.entries(servers)) {
        const s = server as Record<string, unknown>;
        if (s['_comment'] && String(s['_comment']).includes('TODO')) {
          issues.push({ severity: 'warning', message: `MCP server "${name}" has a TODO — not fully configured`, fix: `Configure the ${name} MCP server with the correct package and credentials` });
          score -= 10;
        }
      }
    } catch {
      issues.push({ severity: 'error', message: '.mcp.json is invalid JSON', fix: 'Fix the JSON syntax in .mcp.json' });
      score -= 40;
    }
  }

  return { layerNumber: 4, layerName: 'Tools', qualityScore: Math.max(0, score), issues };
}

async function auditOrchestration(dir: string): Promise<LayerAudit> {
  const issues: QualityIssue[] = [];
  let score = 100;

  const agentCount = await dirEntryCount(join(dir, 'agents'));
  if (agentCount < 2) {
    issues.push({ severity: 'suggestion', message: 'Only 1 agent — orchestration becomes critical at 2+ agents with different roles', fix: 'Consider whether a single agent is handling too many domains' });
    score -= 10;
  }

  const agentsMd = await readFileIfExists(join(dir, 'AGENTS.md'));
  if (agentsMd) {
    if (agentsMd.length < 100) {
      issues.push({ severity: 'warning', message: 'AGENTS.md is too sparse — needs routing rules and agent responsibilities', fix: 'Document each agent\'s role, capabilities, and routing logic' });
      score -= 20;
    }
  }

  const workflowCount = await dirEntryCount(join(dir, 'workflows'));
  if (workflowCount === 0 && agentCount > 1) {
    issues.push({ severity: 'warning', message: 'Multiple agents but no workflows defined — agents will operate in silos', fix: 'Add workflows/ with handoff protocols and routing rules' });
    score -= 20;
  }

  return { layerNumber: 5, layerName: 'Orchestration', qualityScore: Math.max(0, score), issues };
}

async function auditSecurity(dir: string): Promise<LayerAudit> {
  const issues: QualityIssue[] = [];
  let score = 100;

  // Check security scan script
  const scanScript = await readFileIfExists(join(dir, 'security-scan.sh'));
  if (scanScript) {
    if (scanScript.length < 200) {
      issues.push({ severity: 'warning', message: 'Security scan script is minimal — add more checks', fix: 'Add checks for secrets, SQL injection, SSRF, input validation' });
      score -= 20;
    }

    // Check if executable
    try {
      const s = await stat(join(dir, 'security-scan.sh'));
      if (!(s.mode & 0o111)) {
        issues.push({ severity: 'error', message: 'security-scan.sh is not executable', fix: 'Run: chmod +x security-scan.sh' });
        score -= 10;
      }
    } catch {
      // Can't stat
    }
  }

  // Check for security rules
  const rules = await readFileIfExists(join(dir, 'security-rules.md'));
  if (!rules) {
    issues.push({ severity: 'warning', message: 'No security rules documented — team won\'t know what\'s required', fix: 'Create security-rules.md with secrets management, input validation, and permission scoping rules' });
    score -= 15;
  }

  // Check for pre-commit hooks
  try {
    await stat(join(dir, '.git', 'hooks', 'pre-commit'));
  } catch {
    try {
      await stat(join(dir, '.husky'));
    } catch {
      issues.push({ severity: 'suggestion', message: 'No pre-commit hooks — security scan won\'t run automatically', fix: 'Install pre-commit hooks to run security scan on every commit' });
      score -= 10;
    }
  }

  // Check .gitignore for .env
  const gitignore = await readFileIfExists(join(dir, '.gitignore'));
  if (gitignore && !gitignore.includes('.env')) {
    issues.push({ severity: 'error', message: '.gitignore does not exclude .env files — secrets will be committed', fix: 'Add .env, .env.local, and .env.production to .gitignore' });
    score -= 30;
  }

  return { layerNumber: 6, layerName: 'Security', qualityScore: Math.max(0, score), issues };
}

async function auditGovernance(dir: string): Promise<LayerAudit> {
  const issues: QualityIssue[] = [];
  let score = 100;

  const approvalRules = await readFileIfExists(join(dir, 'governance', 'approval-rules.json'));
  if (approvalRules) {
    try {
      const config = JSON.parse(approvalRules);
      if (!config.rules || config.rules.length === 0) {
        issues.push({ severity: 'warning', message: 'Approval rules file exists but has no rules defined', fix: 'Add specific actions that require human approval' });
        score -= 25;
      }
      if (!config.escalation) {
        issues.push({ severity: 'warning', message: 'No escalation method configured', fix: 'Define how the AI escalates to humans (email, Slack, dashboard)' });
        score -= 15;
      }
    } catch {
      issues.push({ severity: 'error', message: 'approval-rules.json is invalid JSON', fix: 'Fix the JSON syntax' });
      score -= 30;
    }
  }

  const escalation = await readFileIfExists(join(dir, 'governance', 'escalation-policy.md'));
  if (!escalation) {
    issues.push({ severity: 'warning', message: 'No escalation policy — nobody knows what happens when the AI needs human help', fix: 'Create governance/escalation-policy.md with tiers, response times, and timeout behavior' });
    score -= 20;
  }

  return { layerNumber: 7, layerName: 'Governance', qualityScore: Math.max(0, score), issues };
}

async function auditEvaluation(dir: string): Promise<LayerAudit> {
  const issues: QualityIssue[] = [];
  let score = 100;

  const rubric = await readFileIfExists(join(dir, 'evaluation', 'quality-rubric.md'));
  if (rubric) {
    if (rubric.length < 300) {
      issues.push({ severity: 'warning', message: 'Quality rubric is too thin — needs specific scoring criteria per metric', fix: 'Define 1-5 scoring scale for each metric with concrete definitions' });
      score -= 20;
    }
    if (rubric.includes('[Add') || rubric.includes('[Define')) {
      issues.push({ severity: 'warning', message: 'Quality rubric has unfilled placeholders', fix: 'Fill in all bracketed sections with real examples and criteria' });
      score -= 15;
    }
  } else {
    issues.push({ severity: 'warning', message: 'No quality rubric — how will you measure if the AI is performing?', fix: 'Create evaluation/quality-rubric.md with scoring criteria' });
    score -= 25;
  }

  const metrics = await readFileIfExists(join(dir, 'evaluation', 'metrics.json'));
  if (metrics) {
    try {
      const config = JSON.parse(metrics);
      if (!config.metrics || config.metrics.length === 0) {
        issues.push({ severity: 'warning', message: 'Metrics config has no metrics defined', fix: 'Add at least accuracy, relevance, and cost metrics' });
        score -= 20;
      }
      if (!config.schedule) {
        issues.push({ severity: 'suggestion', message: 'No benchmark schedule — quality checks won\'t happen automatically', fix: 'Add schedule with frequency and audit percentage' });
        score -= 10;
      }
    } catch {
      issues.push({ severity: 'error', message: 'metrics.json is invalid JSON', fix: 'Fix the JSON syntax' });
      score -= 20;
    }
  }

  return { layerNumber: 8, layerName: 'Evaluation', qualityScore: Math.max(0, score), issues };
}

export async function auditAllLayers(dir: string): Promise<LayerAudit[]> {
  return Promise.all([
    auditModel(dir),
    auditContext(dir),
    auditSkills(dir),
    auditTools(dir),
    auditOrchestration(dir),
    auditSecurity(dir),
    auditGovernance(dir),
    auditEvaluation(dir),
  ]);
}

export function getOverallQuality(audits: LayerAudit[]): number {
  const present = audits.filter(a => a.qualityScore > 0);
  if (present.length === 0) return 0;
  return Math.round(present.reduce((sum, a) => sum + a.qualityScore, 0) / present.length);
}
