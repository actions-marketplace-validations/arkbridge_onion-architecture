export function rootReadme(projectName: string): string {
  return `# ${projectName}

![Onion Score](https://img.shields.io/badge/onion--score-8%2F8-brightgreen?style=for-the-badge)

Built with [The Onion Architecture](https://github.com/arkbridge/onion-architecture) — 8 layers for production AI systems.

## Architecture

| Layer | Directory | Status |
|-------|-----------|--------|
| 1. Model | \`01-model/\` | Configured |
| 2. Context | \`02-context/\` | Configured |
| 3. Skills | \`03-skills/\` | Configured |
| 4. Tools | \`04-tools/\` | Configured |
| 5. Orchestration | \`05-orchestration/\` | Configured |
| 6. Security | \`06-security/\` | Configured |
| 7. Governance | \`07-governance/\` | Configured |
| 8. Evaluation | \`08-evaluation/\` | Configured |

## Quick Start

\`\`\`bash
# Check your onion score
npx onion-check
\`\`\`

## Learn More

- [The Onion Architecture Spec](https://github.com/arkbridge/onion-architecture)
- [The Onion Architecture Article](https://docs.google.com/document/d/1a-PB__hxkDaPkZHsW2tZg2DmwdopNdxEzB9gczk8UTs/edit) by Michael Davidson
- [SkillStack](https://skillstack.me) — Production-ready AI skills
`;
}

export function envExample(): string {
  return `# Layer 1: Model Configuration
# Add your AI provider API key

# ANTHROPIC_API_KEY=sk-ant-...
# OPENAI_API_KEY=sk-...

# Model selection
# AI_MODEL=claude-sonnet-4-20250514
# AI_MAX_TOKENS=4096
`;
}

export function claudeMd(projectName: string): string {
  return `# ${projectName}

## Project Context

This project uses the Onion Architecture for production AI systems.
Add your business context, terminology, processes, and quality standards here.

## Key Information

- **Industry:** [Your industry]
- **Audience:** [Who uses this system]
- **Tone:** [Communication style]

## Rules

- [Add business-specific rules here]
- [Things the AI should always/never do]

## Reference Documents

- See \`02-context/\` for additional context files
`;
}

export function mcpJsonTemplate(): string {
  return JSON.stringify({
    mcpServers: {
      'example-server': {
        command: 'npx',
        args: ['-y', '@example/mcp-server'],
        env: {},
      },
    },
  }, null, 2);
}

export function approvalRulesExample(): string {
  return JSON.stringify({
    rules: [
      {
        action: 'send_email',
        threshold: 'always',
        approver: 'human',
        description: 'All outbound emails require human approval',
      },
      {
        action: 'modify_data',
        threshold: 'high_value',
        approver: 'human',
        description: 'Data modifications above threshold require approval',
      },
      {
        action: 'read_data',
        threshold: 'never',
        approver: 'auto',
        description: 'Read operations are always permitted',
      },
    ],
  }, null, 2);
}

export function gitignoreTemplate(): string {
  return `node_modules/
dist/
.env
.env.local
*.log
.DS_Store
onion-report.md
`;
}

export interface LayerTemplate {
  dirName: string;
  readme: string;
  files?: Record<string, string>;
}

export function getLayerTemplates(projectName: string): LayerTemplate[] {
  return [
    {
      dirName: '01-model',
      readme: `# Layer 1: Model

The AI model powering the system. The engine, not the vehicle.

## Purpose

Configure which AI model(s) your system uses and how they're accessed.

## What belongs here

- Model provider configuration
- API key references (never hardcode — use environment variables)
- Model selection logic (which model for which task)
- Token limits and cost controls

## When this layer is critical

Always. Without a model, there is no AI system. But the model alone is just a demo.

## Detection signals

- \`.env\` with API keys
- Model configuration files
- Provider SDK setup

## Learn more

[The Onion Architecture](https://github.com/arkbridge/onion-architecture) by Michael Davidson
`,
      files: {
        '.env.example': envExample(),
      },
    },
    {
      dirName: '02-context',
      readme: `# Layer 2: Context

Institutional knowledge that turns a generalist into a specialist for your business.

## Purpose

Give the AI model knowledge of your business, clients, terminology, processes, and standards.

## What belongs here

- System prompts and instructions
- Business context documents
- Client preferences and history
- Process documentation
- Quality standards and examples

## When this layer is critical

Always. Without context, the model produces technically competent but operationally useless output.

## Detection signals

- \`CLAUDE.md\` or system prompt files
- Context directories
- Knowledge base files

## Learn more

[The Onion Architecture](https://github.com/arkbridge/onion-architecture) by Michael Davidson
`,
      files: {
        'CLAUDE.md': claudeMd(projectName),
      },
    },
    {
      dirName: '03-skills',
      readme: `# Layer 3: Skills

Packaged capabilities that encode domain expertise into repeatable, deployable units.

## Purpose

Bundle instructions, decision frameworks, quality standards, and edge-case handling so the model can perform specific work at a specific standard.

## What belongs here

- Skill definition files
- Domain-specific decision trees
- Quality thresholds and rubrics
- Edge case documentation

## When this layer is critical

When you need output quality beyond "technically correct." Skills are the difference between a generalist and a specialist.

## Where to find skills

**[SkillStack](https://skillstack.me)** — The marketplace for production-ready AI skills. Find pre-built skills for your domain or publish your own.

## Detection signals

- \`.claude/skills/\` directory
- \`skills/\` directory
- \`.skill.*\` files

## Learn more

[The Onion Architecture](https://github.com/arkbridge/onion-architecture) by Michael Davidson
`,
    },
    {
      dirName: '04-tools',
      readme: `# Layer 4: Tools

Connections that give the model hands — API integrations, database access, file system access.

## Purpose

Enable the AI to interact with external systems. This is where it goes from advisor to operator.

## What belongs here

- MCP server configurations
- API integration setup
- Database connection configs
- Tool permission scoping

## When this layer is critical

When you need the AI to act, not just think. The jump in value from Layer 3 to Layer 4 is the largest in the stack. So is the jump in risk.

## Detection signals

- \`.mcp.json\` configuration
- \`tools/\` or \`integrations/\` directories
- MCP server definitions

## Learn more

[The Onion Architecture](https://github.com/arkbridge/onion-architecture) by Michael Davidson
`,
      files: {
        '.mcp.json': mcpJsonTemplate(),
      },
    },
    {
      dirName: '05-orchestration',
      readme: `# Layer 5: Orchestration

Multi-agent coordination that routes work to the right specialist at the right time.

## Purpose

Coordinate multiple specialized agents so work flows to the right agent with the right context.

## What belongs here

- Agent definitions and roles
- Routing logic
- Handoff protocols
- Workflow definitions

## When this layer is critical

When a single agent can't handle all functions well. One agent with five job titles produces mediocre output across all five. Orchestration gives you specialists.

## Detection signals

- \`agents/\` directory with multiple entries
- \`workflows/\` directory
- \`AGENTS.md\` hierarchy
- Routing configuration files

## Learn more

[The Onion Architecture](https://github.com/arkbridge/onion-architecture) by Michael Davidson
`,
    },
    {
      dirName: '06-security',
      readme: `# Layer 6: Security

Protection against prompt injection, credential theft, and unauthorized agent actions.

## Purpose

Ensure the system's capabilities can't be turned against you. Every document the agent processes is a potential attack vector.

## What belongs here

- Security scanning scripts
- Sandbox configurations
- Credential management
- Input validation rules
- Output filtering
- Permission scoping
- Audit trail configuration

## When this layer is critical

The moment you add tool access (Layer 4). A model that can act can break things. Security must be in place before tools go live. Not after.

## Detection signals

- Security scan scripts
- Sandbox configurations
- Pre-commit hooks
- Audit configurations

## Learn more

[The Onion Architecture](https://github.com/arkbridge/onion-architecture) by Michael Davidson
`,
    },
    {
      dirName: '07-governance',
      readme: `# Layer 7: Governance

Human oversight, approval workflows, and accountability for autonomous decisions.

## Purpose

Create clear answers to "who is responsible when the AI makes a wrong decision that costs money?" before the question gets asked.

## What belongs here

- Approval workflow definitions
- Escalation policies
- Compliance frameworks
- Risk threshold configuration
- Audit trail requirements

## When this layer is critical

When the AI makes decisions that affect clients, money, or reputation. The EU AI Act takes effect August 2026 — governance is becoming a legal requirement.

## Detection signals

- Approval workflow files
- Escalation configurations
- Compliance directories
- Policy documents

## Learn more

[The Onion Architecture](https://github.com/arkbridge/onion-architecture) by Michael Davidson
`,
      files: {
        'approval-rules.example.json': approvalRulesExample(),
      },
    },
    {
      dirName: '08-evaluation',
      readme: `# Layer 8: Evaluation

Output quality monitoring, benchmarks, and feedback loops that catch drift before it compounds.

## Purpose

Tell you whether the other seven layers are working. AI systems don't fail loudly — they erode silently.

## What belongs here

- Quality benchmarks
- Performance monitoring
- Sample audit configurations
- Feedback collection mechanisms
- Cost tracking
- Drift detection

## When this layer is critical

From day one. Without evaluation, you're flying blind with a confident copilot. The system will never tell you it's failing.

## Detection signals

- Benchmark files
- Evaluation directories
- Monitoring configurations
- Quality assurance files

## Learn more

[The Onion Architecture](https://github.com/arkbridge/onion-architecture) by Michael Davidson
`,
    },
  ];
}
