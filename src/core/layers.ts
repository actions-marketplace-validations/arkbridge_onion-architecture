import type { LayerDefinition } from './types.js';

export const LAYERS: LayerDefinition[] = [
  {
    number: 1,
    name: 'Model',
    slug: 'model',
    description: 'The AI model powering the system. The engine, not the vehicle.',
    whyCritical: 'Without a model, there is no AI system. But the model alone is just a demo.',
    gapAnalysis:
      'No model configuration detected. Your project has no AI integration yet. Start by adding API keys and model configuration.',
    weight: 2.0,
    detectionPatterns: [
      {
        type: 'file',
        pattern: '.env',
        contentPattern: '(OPENAI|ANTHROPIC|CLAUDE|AI|MODEL|GPT|GEMINI|LLAMA).*(_API_KEY|_KEY|_TOKEN|_SECRET)',
        description: 'Environment file with AI API keys',
      },
      {
        type: 'file',
        pattern: '.env.local',
        contentPattern: '(OPENAI|ANTHROPIC|CLAUDE|AI|MODEL|GPT|GEMINI|LLAMA).*(_API_KEY|_KEY|_TOKEN|_SECRET)',
        description: 'Local environment file with AI API keys',
      },
      {
        type: 'file',
        pattern: '.env.example',
        contentPattern: '(OPENAI|ANTHROPIC|CLAUDE|AI|MODEL|GPT|GEMINI|LLAMA).*(_API_KEY|_KEY|_TOKEN|_SECRET)',
        description: 'Example environment file with AI API keys',
      },
      {
        type: 'glob',
        pattern: '**/model*.{json,yaml,yml,toml}',
        description: 'Model configuration files',
      },
      {
        type: 'glob',
        pattern: '**/ai.config.*',
        description: 'AI configuration files',
      },
      {
        type: 'file',
        pattern: '.claude/settings.json',
        description: 'Claude Code configuration (model via OAuth/CLI)',
      },
      {
        type: 'file',
        pattern: 'package.json',
        contentPattern: '(@anthropic-ai/sdk|openai|@google/generative-ai|@ai-sdk/|langchain|llamaindex)',
        description: 'AI SDK in package.json dependencies',
      },
      {
        type: 'file',
        pattern: '.vscode/extensions.json',
        contentPattern: '(claude|copilot|anthropic|continue\\.continue|cursor)',
        description: 'AI-powered VS Code extensions',
      },
      {
        type: 'file',
        pattern: 'onion.config.json',
        contentPattern: '"provider"',
        description: 'Onion Architecture model configuration',
      },
    ],
  },
  {
    number: 2,
    name: 'Context',
    slug: 'context',
    description: 'Institutional knowledge that turns a generalist into a specialist for your business.',
    whyCritical:
      'Without context, the model produces technically competent but operationally useless output.',
    gapAnalysis:
      'No context layer detected. Your AI has no knowledge of your business, processes, or standards. Add system prompts, reference docs, or a CLAUDE.md file.',
    weight: 1.0,
    detectionPatterns: [
      {
        type: 'file',
        pattern: 'CLAUDE.md',
        description: 'Claude Code instructions file',
      },
      {
        type: 'glob',
        pattern: '**/system-prompt*',
        description: 'System prompt files',
      },
      {
        type: 'directory',
        pattern: 'context',
        description: 'Context directory',
      },
      {
        type: 'directory',
        pattern: 'knowledge',
        description: 'Knowledge base directory',
      },
      {
        type: 'directory',
        pattern: 'prompts',
        description: 'Prompts directory',
      },
      {
        type: 'glob',
        pattern: '**/.cursorrules',
        description: 'Cursor rules file',
      },
      {
        type: 'glob',
        pattern: '**/AGENTS.md',
        description: 'Agent documentation file',
      },
    ],
  },
  {
    number: 3,
    name: 'Skills',
    slug: 'skills',
    description: 'Packaged capabilities that encode domain expertise into repeatable, deployable units.',
    whyCritical:
      'Without skills, the model is a generalist with context — consistent, on-brand, and mediocre.',
    gapAnalysis:
      'No skills layer detected. Your AI has context but no encoded expertise. Add skills to make it a specialist. Visit https://skillstack.me to find production-ready skills.',
    weight: 1.0,
    detectionPatterns: [
      {
        type: 'directory',
        pattern: '.claude/skills',
        description: 'Claude Code skills directory',
      },
      {
        type: 'directory',
        pattern: 'skills',
        description: 'Skills directory',
      },
      {
        type: 'glob',
        pattern: '**/*.skill.*',
        description: 'Skill definition files',
      },
    ],
  },
  {
    number: 4,
    name: 'Tools',
    slug: 'tools',
    description: 'Connections that give the model hands — API integrations, database access, file system access.',
    whyCritical:
      'Without tools, the model is a brain in a jar. It can think about your business but cannot act.',
    gapAnalysis:
      'No tools layer detected. Your AI can think but cannot act. Add MCP servers, API integrations, or tool configurations to give it agency.',
    weight: 1.0,
    detectionPatterns: [
      {
        type: 'file',
        pattern: '.mcp.json',
        description: 'MCP server configuration',
      },
      {
        type: 'glob',
        pattern: '**/.mcp.json',
        description: 'Nested MCP configurations',
      },
      {
        type: 'directory',
        pattern: 'mcp',
        description: 'MCP directory',
      },
      {
        type: 'directory',
        pattern: 'tools',
        description: 'Tools directory',
      },
      {
        type: 'directory',
        pattern: 'integrations',
        description: 'Integrations directory',
      },
    ],
  },
  {
    number: 5,
    name: 'Orchestration',
    slug: 'orchestration',
    description: 'Multi-agent coordination that routes work to the right specialist at the right time.',
    whyCritical:
      'Without orchestration, you have agents in silos. You become the integration layer.',
    gapAnalysis:
      'No orchestration layer detected. If you have multiple agents, they are not coordinated. Add agent routing, workflow definitions, or an AGENTS.md hierarchy.',
    weight: 1.0,
    detectionPatterns: [
      {
        type: 'directory',
        pattern: 'agents',
        description: 'Agents directory (2+ agents = orchestration)',
        minEntries: 2,
      },
      {
        type: 'directory',
        pattern: 'workflows',
        description: 'Workflows directory',
      },
      {
        type: 'file',
        pattern: 'AGENTS.md',
        description: 'Agent orchestration documentation',
      },
      {
        type: 'glob',
        pattern: '**/routing*.{json,yaml,yml,ts,js}',
        description: 'Routing configuration files',
      },
      {
        type: 'glob',
        pattern: '**/orchestrat*',
        description: 'Orchestration files',
      },
    ],
  },
  {
    number: 6,
    name: 'Security',
    slug: 'security',
    description: 'Protection against prompt injection, credential theft, and unauthorized agent actions.',
    whyCritical:
      'Without security, every document the agent processes is a potential attack vector.',
    gapAnalysis:
      'No security layer detected. Your AI system has no protection against prompt injection, credential theft, or unauthorized actions. Add security scanning, sandboxing, and permission scoping.',
    weight: 1.0,
    detectionPatterns: [
      {
        type: 'glob',
        pattern: '**/security-scan*',
        description: 'Security scanning scripts',
      },
      {
        type: 'glob',
        pattern: '**/security-rules*',
        description: 'Security rules files',
      },
      {
        type: 'glob',
        pattern: '**/.sandbox*',
        description: 'Sandbox configuration',
      },
      {
        type: 'glob',
        pattern: '**/audit*.{json,yaml,yml,ts,js,sh}',
        description: 'Audit configuration files',
      },
      {
        type: 'glob',
        pattern: '**/*permission*',
        description: 'Permission scoping files',
      },
      {
        type: 'directory',
        pattern: '.husky',
        description: 'Git hooks (Husky)',
      },
      {
        type: 'file',
        pattern: '.pre-commit-config.yaml',
        description: 'Pre-commit hook configuration',
      },
    ],
  },
  {
    number: 7,
    name: 'Governance',
    slug: 'governance',
    description: 'Human oversight, approval workflows, and accountability for autonomous decisions.',
    whyCritical:
      'Without governance, nobody is responsible when the AI makes a decision that costs money.',
    gapAnalysis:
      'No governance layer detected. Your AI system has no approval workflows, escalation paths, or compliance frameworks. Add governance before scaling autonomous decisions.',
    weight: 1.0,
    detectionPatterns: [
      {
        type: 'glob',
        pattern: '**/approval*',
        description: 'Approval workflow files',
      },
      {
        type: 'glob',
        pattern: '**/escalat*',
        description: 'Escalation configuration files',
      },
      {
        type: 'directory',
        pattern: 'compliance',
        description: 'Compliance directory',
      },
      {
        type: 'directory',
        pattern: 'governance',
        description: 'Governance directory',
      },
      {
        type: 'glob',
        pattern: '**/polic{y,ies}*',
        description: 'Policy files',
      },
    ],
  },
  {
    number: 8,
    name: 'Evaluation',
    slug: 'evaluation',
    description: 'Output quality monitoring, benchmarks, and feedback loops that catch drift before it compounds.',
    whyCritical:
      'Without evaluation, your system keeps working while quality erodes invisibly.',
    gapAnalysis:
      'No evaluation layer detected. Your AI system has no quality monitoring, benchmarks, or feedback loops. Output drift will go undetected until a client complains.',
    weight: 1.0,
    detectionPatterns: [
      {
        type: 'glob',
        pattern: '**/benchmark*',
        description: 'Benchmark files',
      },
      {
        type: 'glob',
        pattern: '**/eval*/',
        description: 'Evaluation directories',
      },
      {
        type: 'glob',
        pattern: '**/monitor*',
        description: 'Monitoring files',
      },
      {
        type: 'glob',
        pattern: '**/quality*',
        description: 'Quality assurance files',
      },
      {
        type: 'glob',
        pattern: '**/feedback*',
        description: 'Feedback collection files',
      },
      {
        type: 'directory',
        pattern: 'metrics',
        description: 'Metrics directory',
      },
    ],
  },
];
