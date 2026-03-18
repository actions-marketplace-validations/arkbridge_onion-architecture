import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export interface OnionConfig {
  name: string;
  version: string;
  layers: {
    model: ModelConfig;
    context: ContextConfig;
    skills: SkillsConfig;
    tools: ToolsConfig;
    orchestration: OrchestrationConfig;
    security: SecurityConfig;
    governance: GovernanceConfig;
    evaluation: EvaluationConfig;
  };
}

export interface ModelConfig {
  provider: string;
  primary: string;
  fallback?: string;
  maxTokens: number;
  envVar: string;
}

export interface ContextConfig {
  companyName: string;
  industry: string;
  description: string;
  audience: string;
  tone: string;
  rules: string[];
}

export interface SkillsConfig {
  domains: string[];
  marketplace: boolean;
  path: string;
}

export interface ToolsConfig {
  integrations: string[];
  mcpServers: Record<string, { command: string; args: string[] }>;
}

export interface OrchestrationConfig {
  agents: { name: string; role: string; description: string }[];
  routing: string;
  handoffs: boolean;
}

export interface SecurityConfig {
  sensitivity: string;
  compliance: string[];
  scanning: boolean;
  sandbox: boolean;
  preCommitHooks: boolean;
  payments: boolean;
}

export interface GovernanceConfig {
  approvalRequired: string[];
  riskThreshold: string;
  escalation: string;
  auditTrail: boolean;
  framework: string;
}

export interface EvaluationConfig {
  metrics: string[];
  benchmarkFrequency: string;
  auditPercentage: number;
  feedbackMethod: string;
  costTracking: boolean;
  driftDetection: boolean;
}

export function createDefaultConfig(name: string): OnionConfig {
  return {
    name,
    version: '1.0.0',
    layers: {
      model: {
        provider: 'anthropic',
        primary: 'claude-sonnet-4-20250514',
        maxTokens: 4096,
        envVar: 'ANTHROPIC_API_KEY',
      },
      context: {
        companyName: name,
        industry: '',
        description: '',
        audience: '',
        tone: 'professional',
        rules: [],
      },
      skills: {
        domains: [],
        marketplace: true,
        path: './skills',
      },
      tools: {
        integrations: [],
        mcpServers: {},
      },
      orchestration: {
        agents: [],
        routing: 'intent',
        handoffs: false,
      },
      security: {
        sensitivity: 'internal',
        compliance: [],
        scanning: true,
        sandbox: false,
        preCommitHooks: true,
        payments: false,
      },
      governance: {
        approvalRequired: [],
        riskThreshold: 'high',
        escalation: 'email',
        auditTrail: true,
        framework: 'custom',
      },
      evaluation: {
        metrics: ['accuracy', 'relevance', 'cost'],
        benchmarkFrequency: 'weekly',
        auditPercentage: 5,
        feedbackMethod: 'manual',
        costTracking: true,
        driftDetection: true,
      },
    },
  };
}

export async function readConfig(dir: string): Promise<OnionConfig | null> {
  try {
    const raw = await readFile(join(dir, 'onion.config.json'), 'utf-8');
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export async function writeConfig(dir: string, config: OnionConfig): Promise<void> {
  await writeFile(
    join(dir, 'onion.config.json'),
    JSON.stringify(config, null, 2) + '\n'
  );
}
