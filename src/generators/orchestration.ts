import { ask, select, confirm, heading } from '../interactive/prompt.js';
import type { LayerGenerator, GeneratedFile, GeneratorContext } from './types.js';

export const orchestrationGenerator: LayerGenerator = {
  name: 'Orchestration',
  number: 5,

  async interview(ctx) {
    heading('Layer 5: Orchestration — Multi-agent coordination');

    const agentCount = await ask('How many distinct AI roles/agents do you need?', '2');
    const count = Math.max(1, Math.min(10, parseInt(agentCount) || 2));

    const agents: { name: string; role: string; description: string }[] = [];
    for (let i = 0; i < count; i++) {
      console.log(`\n  \x1b[90mAgent ${i + 1} of ${count}:\x1b[0m`);
      const name = await ask(`  Agent name?`, i === 0 ? 'primary' : `agent-${i + 1}`);
      const role = await ask(`  What does ${name} do?`);
      agents.push({ name, role, description: role });
    }
    ctx.config.layers.orchestration.agents = agents;

    const routing = await select('How should work be routed to agents?', [
      'Intent-based (AI determines best agent)',
      'Keyword-based (pattern matching)',
      'Manual (user selects agent)',
      'Sequential (pipeline)',
    ], 0);
    ctx.config.layers.orchestration.routing = routing.split('(')[0].trim().toLowerCase().replace(/[^a-z-]+/g, '-');

    const handoffs = await confirm('Do agents need to hand off work to each other?', count > 1);
    ctx.config.layers.orchestration.handoffs = handoffs;
  },

  generate(ctx): GeneratedFile[] {
    const o = ctx.config.layers.orchestration;
    const company = ctx.config.layers.context.companyName;
    const files: GeneratedFile[] = [];

    // AGENTS.md
    files.push({
      path: 'AGENTS.md',
      description: 'Agent hierarchy and routing',
      content: `# ${company} — Agent Architecture

## Routing Strategy

**${o.routing}** — ${
  o.routing.includes('intent') ? 'The orchestrator analyzes each request and routes to the best agent.' :
  o.routing.includes('keyword') ? 'Requests are matched against keyword patterns to select the agent.' :
  o.routing.includes('manual') ? 'The user explicitly selects which agent to use.' :
  'Requests flow through agents in sequence.'
}

## Agents

${o.agents.map((a, i) => `### ${i + 1}. ${a.name}
- **Role:** ${a.role}
- **Context:** \`agents/${a.name}/\`
- **Skills:** See \`agents/${a.name}/skills/\`
`).join('\n')}

## Handoff Protocol

${o.handoffs ? `When an agent needs another agent's capability:

1. Current agent packages the context (what was done, what's needed next)
2. Orchestrator validates the handoff request
3. Receiving agent gets the packaged context + original request
4. Receiving agent confirms receipt and continues
5. Results flow back through the orchestrator

**Rule:** No direct agent-to-agent communication. All handoffs go through the orchestrator.` : 'Handoffs are disabled. Each agent operates independently.'}

## Adding Agents

1. Create \`agents/{name}/\` directory
2. Add agent-specific context in \`agents/{name}/README.md\`
3. Add agent skills in \`agents/{name}/skills/\`
4. Update routing rules
5. Test agent interactions before deploying
`,
    });

    // Per-agent directories
    for (const agent of o.agents) {
      files.push({
        path: `agents/${agent.name}/README.md`,
        description: `${agent.name} agent definition`,
        content: `# ${agent.name} Agent

## Role

${agent.role}

## Context

This agent operates within the ${company} system and specializes in: ${agent.role.toLowerCase()}.

## Skills

Add skill files to \`agents/${agent.name}/skills/\` for domain-specific capabilities.

## Boundaries

- **Can do:** ${agent.role}
- **Cannot do:** Tasks outside this role (route to appropriate agent)
- **Must escalate:** High-risk decisions, ambiguous requests, compliance-sensitive actions

## Performance Metrics

- Task completion rate
- Quality score (from evaluation layer)
- Escalation rate
- Average response time
`,
      });
    }

    // Workflows
    if (o.handoffs && o.agents.length > 1) {
      files.push({
        path: 'workflows/handoff-protocol.md',
        description: 'Agent handoff workflow',
        content: `# Handoff Protocol

## When to Hand Off

An agent initiates a handoff when:
- The task requires a different agent's expertise
- The task spans multiple domains
- The agent has completed its portion and the next step belongs elsewhere

## Handoff Package

When handing off, include:

\`\`\`json
{
  "from": "agent-name",
  "to": "target-agent",
  "context": {
    "originalRequest": "what the user asked",
    "workDone": "what this agent completed",
    "nextStep": "what the target agent should do",
    "relevantData": {}
  },
  "priority": "normal|high|urgent"
}
\`\`\`

## Rules

1. Never lose context during handoff
2. The receiving agent must acknowledge before the sending agent disengages
3. All handoffs are logged for audit
4. Circular handoffs (A→B→A) require human review
`,
      });
    }

    files.push({
      path: 'workflows/README.md',
      description: 'Workflows directory guide',
      content: `# Workflows

Multi-step processes that coordinate agents and actions.

## Active Workflows

${o.handoffs ? '- **handoff-protocol.md** — How agents transfer work between each other' : '- No multi-agent workflows configured (handoffs disabled)'}

## Adding Workflows

Each workflow defines:
- Trigger conditions
- Steps and responsible agents
- Decision points
- Completion criteria
- Error handling
`,
    });

    return files;
  },
};
