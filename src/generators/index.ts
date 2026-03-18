import { mkdir, writeFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { execSync } from 'node:child_process';
import { colors } from '../core/colors.js';
import { createDefaultConfig, writeConfig, type OnionConfig } from '../core/config.js';
import { closePrompt, heading } from '../interactive/prompt.js';
import { modelGenerator } from './model.js';
import { contextGenerator } from './context.js';
import { skillsGenerator } from './skills.js';
import { toolsGenerator } from './tools.js';
import { orchestrationGenerator } from './orchestration.js';
import { securityGenerator } from './security.js';
import { governanceGenerator } from './governance.js';
import { evaluationGenerator } from './evaluation.js';
import type { LayerGenerator, GeneratorContext, GeneratedFile } from './types.js';

export const ALL_GENERATORS: LayerGenerator[] = [
  modelGenerator,
  contextGenerator,
  skillsGenerator,
  toolsGenerator,
  orchestrationGenerator,
  securityGenerator,
  governanceGenerator,
  evaluationGenerator,
];

export function getGenerator(layerNumber: number): LayerGenerator | undefined {
  return ALL_GENERATORS.find(g => g.number === layerNumber);
}

export function getGeneratorByName(name: string): LayerGenerator | undefined {
  return ALL_GENERATORS.find(g => g.name.toLowerCase() === name.toLowerCase());
}

export interface BuildOptions {
  projectName: string;
  projectDir: string;
  skipInterview?: boolean;
  noGit?: boolean;
  template?: string;
  layersToGenerate?: number[];
}

export async function buildProject(options: BuildOptions): Promise<void> {
  const { projectName, projectDir, skipInterview, noGit, template, layersToGenerate } = options;
  const c = colors;

  // Create project directory
  await mkdir(projectDir, { recursive: true });

  // Initialize config
  const config = createDefaultConfig(projectName);

  // Apply template defaults if specified
  if (template) {
    applyTemplate(config, template);
  }

  const ctx: GeneratorContext = { projectDir, projectName, config, interviewData: {} };

  // Determine which generators to run
  const generators = layersToGenerate
    ? ALL_GENERATORS.filter(g => layersToGenerate.includes(g.number))
    : ALL_GENERATORS;

  // Interview phase
  if (!skipInterview) {
    console.log('');
    console.log(c.bold('  Let\'s build your AI system. I\'ll ask a few questions to customize each layer.'));

    for (const gen of generators) {
      await gen.interview(ctx);
    }

    closePrompt();
  }

  // Generation phase
  heading('Building your onion...');

  let totalFiles = 0;

  for (const gen of generators) {
    const files = gen.generate(ctx);
    const fileDescs: string[] = [];

    for (const file of files) {
      const fullPath = join(projectDir, file.path);
      await mkdir(dirname(fullPath), { recursive: true });
      await writeFile(fullPath, file.content);
      fileDescs.push(file.description);
      totalFiles++;
    }

    const summary = fileDescs.length <= 3
      ? fileDescs.join(', ')
      : `${fileDescs.slice(0, 2).join(', ')} +${fileDescs.length - 2} more`;
    console.log(c.green(`  \u2713 Layer ${gen.number}: ${gen.name}`) + c.dim(` — ${summary}`));
  }

  // Write onion.config.json
  await writeConfig(projectDir, config);
  totalFiles++;
  console.log(c.green('  \u2713 onion.config.json') + c.dim(' — Architecture manifest'));

  // Write .gitignore
  await writeFile(join(projectDir, '.gitignore'), `node_modules/
dist/
.env
.env.local
.env.production
*.log
.DS_Store
onion-report.md
logs/
`);
  totalFiles++;

  // Write root README
  await writeFile(join(projectDir, 'README.md'), generateReadme(config));
  totalFiles++;

  // Initialize git
  if (!noGit) {
    try {
      execSync('git init', { cwd: projectDir, stdio: 'ignore' });
      console.log('');
      console.log(c.green('  \u2713 Git initialized'));
    } catch {
      // Git not available
    }
  }

  // Install pre-commit hooks if security layer enabled
  if (config.layers.security.preCommitHooks) {
    try {
      execSync('chmod +x security-scan.sh setup-hooks.sh && ./setup-hooks.sh', { cwd: projectDir, stdio: 'ignore' });
      console.log(c.green('  \u2713 Pre-commit hooks installed'));
    } catch {
      // Hooks setup failed (maybe no git)
    }
  }

  // Success
  console.log('');
  console.log(c.dim('  ' + '\u2500'.repeat(50)));
  console.log('');
  console.log(c.bold(`  ${config.layers.context.companyName} is ready.`) + c.dim(` (${totalFiles} files generated)`));
  console.log('');
  console.log(c.white('  Next steps:'));
  console.log('');
  console.log(c.white(`  1. cd ${projectName}`));
  console.log(c.white('  2. Copy .env.example to .env and add your API key'));
  console.log(c.white('  3. Review CLAUDE.md and customize further'));
  console.log(c.white('  4. Run ' + c.cyan('npx onion-check') + ' to verify your score'));
  if (config.layers.skills.marketplace) {
    console.log(c.white('  5. Browse ' + c.cyan('https://skillstack.me') + ' for production skills'));
  }
  console.log('');
  console.log(c.dim(`  Full spec: ${c.cyan('https://github.com/arkbridge/onion-architecture')}`));
  console.log('');
}

export async function generateLayer(
  layerNumber: number,
  projectDir: string,
  existingConfig?: OnionConfig,
): Promise<void> {
  const gen = getGenerator(layerNumber);
  if (!gen) {
    console.error(`  Unknown layer: ${layerNumber}`);
    return;
  }

  const config = existingConfig || createDefaultConfig('my-project');
  const ctx: GeneratorContext = {
    projectDir,
    projectName: config.name,
    config,
    interviewData: {},
  };

  const c = colors;
  console.log('');
  console.log(c.bold(`  Adding Layer ${gen.number}: ${gen.name}`));

  await gen.interview(ctx);
  closePrompt();

  const files = gen.generate(ctx);
  for (const file of files) {
    const fullPath = join(projectDir, file.path);
    await mkdir(dirname(fullPath), { recursive: true });
    await writeFile(fullPath, file.content);
  }

  await writeConfig(projectDir, config);

  console.log('');
  console.log(c.green(`  \u2713 Layer ${gen.number}: ${gen.name} added (${files.length} files)`));
  console.log('');
}

export function applyTemplate(config: OnionConfig, template: string): void {
  switch (template) {
    case 'agency':
      config.layers.context.industry = 'Agency / Services';
      config.layers.context.tone = 'Professional';
      config.layers.skills.domains = ['Content Writing', 'Reporting', 'Email / Communications', 'SEO'];
      config.layers.tools.integrations = ['Email (send/receive)', 'CRM (Salesforce, HubSpot, etc.)', 'Analytics (GA4, Mixpanel, etc.)'];
      config.layers.orchestration.agents = [
        { name: 'content', role: 'Content creation and editing', description: '' },
        { name: 'client-comms', role: 'Client communications and reporting', description: '' },
        { name: 'research', role: 'Research and analysis', description: '' },
      ];
      config.layers.security.sensitivity = 'confidential';
      config.layers.governance.approvalRequired = ['Sending emails or messages', 'Publishing content', 'All client-facing actions'];
      break;

    case 'saas':
      config.layers.context.industry = 'SaaS / Software';
      config.layers.context.tone = 'Technical';
      config.layers.skills.domains = ['Customer Support', 'Code Generation', 'Data Analysis', 'Email / Communications'];
      config.layers.tools.integrations = ['Database (SQL queries)', 'Slack / Messaging', 'Custom API'];
      config.layers.orchestration.agents = [
        { name: 'support', role: 'Customer support and ticket resolution', description: '' },
        { name: 'analytics', role: 'Data analysis and reporting', description: '' },
      ];
      config.layers.security.sensitivity = 'confidential';
      config.layers.security.payments = true;
      config.layers.governance.approvalRequired = ['Financial transactions', 'Modifying customer data', 'Deleting records'];
      break;

    case 'content':
      config.layers.context.industry = 'Content / Media';
      config.layers.context.tone = 'Friendly but authoritative';
      config.layers.skills.domains = ['Content Writing', 'Social Media', 'SEO', 'Research', 'Email / Communications'];
      config.layers.tools.integrations = ['Web Browsing (fetch URLs, scrape)', 'Analytics (GA4, Mixpanel, etc.)'];
      config.layers.orchestration.agents = [
        { name: 'writer', role: 'Long-form content creation', description: '' },
        { name: 'social', role: 'Social media content and scheduling', description: '' },
        { name: 'seo', role: 'SEO optimization and keyword research', description: '' },
      ];
      config.layers.security.sensitivity = 'internal';
      config.layers.governance.approvalRequired = ['Publishing content', 'Sending emails or messages'];
      break;

    case 'support':
      config.layers.context.industry = 'SaaS / Software';
      config.layers.context.tone = 'Friendly but authoritative';
      config.layers.skills.domains = ['Customer Support', 'Research', 'Email / Communications', 'Reporting'];
      config.layers.tools.integrations = ['Database (SQL queries)', 'Email (send/receive)', 'Slack / Messaging', 'CRM (Salesforce, HubSpot, etc.)'];
      config.layers.orchestration.agents = [
        { name: 'triage', role: 'Ticket classification and priority assignment', description: '' },
        { name: 'resolver', role: 'Issue investigation and resolution', description: '' },
        { name: 'escalation', role: 'Complex issue escalation to humans', description: '' },
      ];
      config.layers.security.sensitivity = 'confidential';
      config.layers.governance.approvalRequired = ['Modifying customer data', 'Sending emails or messages', 'External API calls with side effects'];
      break;
  }
}

function generateReadme(config: OnionConfig): string {
  return `# ${config.name}

![Onion Score](https://img.shields.io/badge/onion--score-8%2F8-brightgreen?style=for-the-badge)

Built with [The Onion Architecture](https://github.com/arkbridge/onion-architecture).

## Architecture

| # | Layer | Status |
|---|-------|--------|
| 1 | Model | ${config.layers.model.provider} / ${config.layers.model.primary} |
| 2 | Context | ${config.layers.context.industry} |
| 3 | Skills | ${config.layers.skills.domains.length} domains |
| 4 | Tools | ${config.layers.tools.integrations.length} integrations |
| 5 | Orchestration | ${config.layers.orchestration.agents.length} agents |
| 6 | Security | ${config.layers.security.sensitivity} / scanning ${config.layers.security.scanning ? 'enabled' : 'disabled'} |
| 7 | Governance | ${config.layers.governance.riskThreshold} threshold |
| 8 | Evaluation | ${config.layers.evaluation.benchmarkFrequency} benchmarks |

## Quick Start

\`\`\`bash
# Copy environment file and add your API key
cp .env.example .env

# Run the security scan
./security-scan.sh

# Check your onion score
npx onion-check
\`\`\`

## Structure

\`\`\`
${config.name}/
├── CLAUDE.md              # AI system instructions
├── onion.config.json      # Architecture manifest
├── .mcp.json              # Tool connections
├── .env.example           # API keys template
├── context/               # Business knowledge
├── skills/                # Domain expertise
├── agents/                # Specialized AI agents
├── workflows/             # Multi-agent processes
├── governance/            # Approval rules & policies
├── evaluation/            # Quality benchmarks & metrics
├── security-scan.sh       # Automated security scanner
└── security-rules.md      # Security requirements
\`\`\`

## Learn More

- [The Onion Architecture](https://github.com/arkbridge/onion-architecture)
- [SkillStack](https://skillstack.me) — Production-ready AI skills
`;
}

export type { LayerGenerator, GeneratorContext, GeneratedFile } from './types.js';
