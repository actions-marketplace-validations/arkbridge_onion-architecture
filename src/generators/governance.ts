import { select, multiSelect, confirm, heading } from '../interactive/prompt.js';
import type { LayerGenerator, GeneratedFile, GeneratorContext } from './types.js';

export const governanceGenerator: LayerGenerator = {
  name: 'Governance',
  number: 7,

  async interview(ctx) {
    heading('Layer 7: Governance — Accountability for AI decisions');

    const approvalActions = await multiSelect(
      'What actions require human approval before the AI executes?',
      [
        'Sending emails or messages',
        'Modifying customer data',
        'Financial transactions',
        'Publishing content',
        'Deleting records',
        'External API calls with side effects',
        'All client-facing actions',
      ],
      [0, 2],
    );
    ctx.config.layers.governance.approvalRequired = approvalActions;

    const threshold = await select('Risk threshold for automatic execution?', [
      'Low (AI executes most things, humans review only critical)',
      'Medium (AI executes routine, humans approve impactful)',
      'High (humans approve everything except reads)',
      'Critical (all actions require human approval)',
    ], 1);
    ctx.config.layers.governance.riskThreshold = threshold.split('(')[0].trim().toLowerCase();

    const escalation = await select('How should the AI escalate to humans?', [
      'Email notification',
      'Slack message',
      'Dashboard queue',
      'In-line (pause and ask)',
    ], 0);
    ctx.config.layers.governance.escalation = escalation.toLowerCase().split(' ')[0];

    const auditTrail = await confirm('Enable full audit trail of AI decisions?', true);
    ctx.config.layers.governance.auditTrail = auditTrail;

    const framework = await select('Compliance framework?', [
      'EU AI Act (mandatory by Aug 2026)',
      'Industry-specific regulations',
      'Custom internal policy',
      'None yet (will add later)',
    ], 2);
    ctx.config.layers.governance.framework = framework.split('(')[0].trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
  },

  generate(ctx): GeneratedFile[] {
    const g = ctx.config.layers.governance;
    const company = ctx.config.layers.context.companyName;
    const files: GeneratedFile[] = [];

    // Approval rules
    const rules = g.approvalRequired.map(action => ({
      action: action.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      description: action,
      threshold: 'always',
      approver: 'human',
      timeout: '24h',
      fallback: 'reject',
    }));

    files.push({
      path: 'governance/approval-rules.json',
      description: 'Approval workflow configuration',
      content: JSON.stringify({
        riskThreshold: g.riskThreshold,
        defaultAction: g.riskThreshold === 'critical' ? 'require-approval' : 'allow',
        rules,
        escalation: {
          method: g.escalation,
          timeout: '24h',
          fallbackAction: 'reject',
        },
      }, null, 2) + '\n',
    });

    // Escalation policy
    files.push({
      path: 'governance/escalation-policy.md',
      description: 'Escalation procedures',
      content: `# ${company} — Escalation Policy

## When the AI Must Escalate

The AI system MUST escalate to a human when:

${g.approvalRequired.map(a => `- **${a}**`).join('\n')}

## Escalation Method

**Primary:** ${g.escalation}

## Escalation Tiers

### Tier 1: Routine (< $100 impact, reversible)
- **Who:** Any team member
- **Response time:** Within 4 hours
- **Action:** Approve, modify, or reject

### Tier 2: Significant ($100-$5,000 impact, hard to reverse)
- **Who:** Team lead or manager
- **Response time:** Within 1 hour
- **Action:** Review context, approve with conditions, or reject

### Tier 3: Critical (> $5,000 impact, irreversible, legal exposure)
- **Who:** Owner / executive
- **Response time:** Immediate
- **Action:** Full review before any action proceeds

## What Happens When No Human Responds

| Timeout | Action |
|---------|--------|
| After 1 hour | Send reminder |
| After 4 hours | Escalate to next tier |
| After 24 hours | **Reject the action** (safe default) |

## Decision Log

${g.auditTrail ? 'All escalations are logged in the audit trail with: timestamp, action requested, context provided, decision made, who decided, and time to decision.' : 'Audit trail is disabled. Enable it in governance/approval-rules.json.'}
`,
    });

    // Governance README
    files.push({
      path: 'governance/README.md',
      description: 'Governance layer guide',
      content: `# Governance Layer

Human oversight, approval workflows, and accountability for autonomous decisions.

## Risk Threshold: ${g.riskThreshold}

${g.riskThreshold === 'low' ? 'The AI executes most actions autonomously. Only critical actions require human approval.' :
  g.riskThreshold === 'medium' ? 'Routine actions are automatic. Impactful actions require human approval.' :
  g.riskThreshold === 'high' ? 'Most actions require human approval. Only read operations are automatic.' :
  'All actions require explicit human approval before execution.'}

## Key Files

- \`approval-rules.json\` — What requires approval and from whom
- \`escalation-policy.md\` — How and when to escalate to humans

## Compliance Framework: ${g.framework}

${g.framework.includes('eu-ai-act') ? '**EU AI Act takes effect August 2026.** This governance layer is structured for compliance.' : ''}

## Adding Governance Rules

1. Identify the action class (what type of action)
2. Assess risk level (impact if wrong)
3. Define approval requirement (who, how fast)
4. Set fallback behavior (what happens on timeout)
5. Add to \`approval-rules.json\`
`,
    });

    return files;
  },
};
