import type { ProjectContext } from './intake.js';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface Recommendation {
  priority: 'critical' | 'important' | 'suggestion';
  message: string;
  action: string;
}

export interface LayerBriefing {
  intro: string;
  whyForYou: string;
  modelAdvice?: string;
}

// ---------------------------------------------------------------------------
// Layer Briefings — context-aware intro text for each layer
// ---------------------------------------------------------------------------

export function getLayerBriefing(layerNumber: number, ctx: ProjectContext): LayerBriefing {
  switch (layerNumber) {
    case 1: return getModelBriefing(ctx);
    case 2: return getContextBriefing(ctx);
    case 3: return getSkillsBriefing(ctx);
    case 4: return getToolsBriefing(ctx);
    case 5: return getOrchestrationBriefing(ctx);
    case 6: return getSecurityBriefing(ctx);
    case 7: return getGovernanceBriefing(ctx);
    case 8: return getEvaluationBriefing(ctx);
    default: return { intro: '', whyForYou: '' };
  }
}

// ---- Layer 1: Model ----

function getModelBriefing(ctx: ProjectContext): LayerBriefing {
  const intro = `This is your foundation \u2014 the model you're running everything on. I've seen teams spend weeks debating Claude vs GPT when the model accounts for maybe 20% of the outcome. The other 80% is everything we're about to check. Pick a good model, configure it properly, and move on to the layers that actually differentiate your system.`;

  let whyForYou: string;
  let modelAdvice: string | undefined;

  switch (ctx.scale) {
    case 'solo':
      whyForYou = `At your scale, one model is fine. Don't over-engineer this. Pick Claude or GPT-4, set up your API key, and focus your energy on context and skills \u2014 that's where solo builders get the most leverage. Model routing is a distraction until you're processing thousands of requests a day.`;
      break;
    case 'small':
      whyForYou = `For a small team, you want one primary model with a clear fallback. Don't let different team members experiment with different models in production \u2014 I've seen that fragment the experience fast. Standardize on one, document why, and revisit quarterly.`;
      break;
    case 'mid':
      whyForYou = `At your scale, model routing starts paying for itself. Route simple lookups to cheaper models and reserve the expensive ones for complex reasoning. I've seen mid-size teams cut their AI spend 40-60% just by routing intelligently without any quality loss.`;
      break;
    case 'enterprise':
      whyForYou = `You need multi-model routing, rate limit management, and probably a model gateway. At enterprise scale, a single model is a single point of failure and a cost center that grows linearly. Route by task complexity: cheap models for classification and extraction, expensive models for reasoning and generation.`;
      break;
  }

  switch (ctx.stack) {
    case 'node':
      modelAdvice = `For your Node/TypeScript stack, the Anthropic SDK (@anthropic-ai/sdk) or Vercel AI SDK (@ai-sdk/anthropic) are the cleanest integrations. Both have first-class TypeScript support. If you're using Claude Code as your development tool, you're already configured \u2014 we're checking that the project itself has proper model config for production use.`;
      break;
    case 'python':
      modelAdvice = `For Python, the anthropic package gives you direct API access with good typing. LangChain works if you need multi-model abstraction, but it adds complexity. I'd start with the direct SDK unless you have a specific reason to abstract. Direct SDK means fewer dependencies, fewer breaking changes, and faster debugging.`;
      break;
    case 'both':
      modelAdvice = `With a mixed stack, consistency matters more than optimization. Use the same model across both languages so outputs are predictable. The Anthropic SDKs for both Node and Python have near-identical APIs, which makes this straightforward. Don't let your Python services use one model while Node uses another \u2014 that's how you get inconsistent behavior that's impossible to debug.`;
      break;
    default:
      modelAdvice = `Whatever your stack, make sure you're using an official SDK rather than raw HTTP calls. Official SDKs handle retries, rate limits, and streaming correctly. Raw HTTP calls inevitably miss edge cases that surface at 3am.`;
      break;
  }

  return { intro, whyForYou, modelAdvice };
}

// ---- Layer 2: Context ----

function getContextBriefing(ctx: ProjectContext): LayerBriefing {
  const intro = `Context is what turns a smart generalist into someone who actually knows your business. Without it, you've got a model that can write perfectly structured output that's completely wrong for your situation. I've watched agencies deploy agents that write client emails sounding like they were written by a stranger \u2014 because they were. The model had zero knowledge of the client's preferences, history, or which words would get someone fired.`;

  let whyForYou: string;

  switch (ctx.type) {
    case 'agency':
      whyForYou = `For agency work, your context needs to encode each client's preferences, communication style, and institutional knowledge. The stuff that lives in a senior account manager's head \u2014 that Client X hates exclamation points, Client Y wants every email to start with the project code, Client Z's legal team rejects anything that says "guarantee." That knowledge is your context layer. Without it, the AI produces work that's technically fine and operationally useless.`;
      break;
    case 'saas':
      whyForYou = `For a SaaS product, your context should encode your product's domain, user personas, and quality standards. Generic AI output is the number one reason users churn from AI-powered features. They try it, get something that sounds like it was written by someone who's never used the product, and never come back. Your context is the difference between "this AI gets me" and "this is just ChatGPT with a wrapper."`;
      break;
    case 'internal':
      whyForYou = `Even internal tools need context about your processes, terminology, and what "good" looks like in your org. I've seen internal AI tools get abandoned within weeks because they kept using industry-standard terms instead of the company's internal jargon. Your team has its own language \u2014 the AI needs to speak it, or people will route around it.`;
      break;
    case 'content':
      whyForYou = `Content platforms live or die on voice consistency. Your context needs to encode editorial standards, brand voice, audience expectations, and the specific ways your content differs from everything else in your space. I've seen content systems produce material that was on-brand but generic \u2014 technically correct and completely forgettable. The context layer is where you encode what makes your content yours.`;
      break;
    case 'support':
      whyForYou = `For support systems, context is everything. Your AI needs to know your product inside and out, understand common failure modes, know which issues require escalation, and speak to customers in your brand's voice. I've seen support bots that were technically accurate but so robotic they made customers angrier than no response at all. Context is the gap between "helpful" and "infuriating."`;
      break;
    case 'marketplace':
      whyForYou = `Marketplaces have at least two audiences \u2014 buyers and sellers \u2014 and the AI needs different context for each. Your context should encode marketplace rules, dispute resolution patterns, common fraud signals, and the distinct communication styles for each side. Getting this wrong means the AI treats a power seller the same as a first-time buyer.`;
      break;
    default:
      whyForYou = `Whatever you're building, context is the difference between an AI that sounds smart and one that actually is smart about your specific domain. Start with a CLAUDE.md or system prompt that captures the knowledge a new hire would need in their first month. That's your minimum viable context.`;
      break;
  }

  return { intro, whyForYou };
}

// ---- Layer 3: Skills ----

function getSkillsBriefing(ctx: ProjectContext): LayerBriefing {
  const intro = `Skills are packaged expertise \u2014 repeatable capabilities that turn your AI from "can do anything, masters nothing" into a genuine specialist. The difference between a model with context and a model with skills is the difference between someone who has read the manual and someone who has done the job for five years. Skills encode the how, not just the what.`;

  let whyForYou: string;

  switch (ctx.type) {
    case 'agency':
      whyForYou = `For agency work, you want client-specific skills: report generation in their format, content creation in their voice, communications that match their protocols. I've seen agencies build one generic "writing" skill and wonder why every client's output sounds the same. Each client should feel like they have a dedicated specialist, not a shared resource. Browse skillstack.me \u2014 there are production-ready skills for common agency workflows that save weeks of iteration.`;
      break;
    case 'saas':
      whyForYou = `For SaaS, your skills should map to your product's core workflows: onboarding, support ticket resolution, feature explanation, analytics interpretation. Each skill should handle edge cases that your users actually hit, not theoretical ones. The first version of every skill is always too generic. The production version handles the 20% of cases that cause 80% of support tickets. Check skillstack.me for skills that match your domain.`;
      break;
    case 'content':
      whyForYou = `Content platforms need domain-specific skills: SEO optimization, editorial workflows, content formatting for different distribution channels, headline testing. Generic "write an article" skills produce generic articles. You need skills that encode your editorial standards, your audience's expectations, and the specific patterns that drive engagement in your niche. skillstack.me has production-ready content skills worth checking.`;
      break;
    case 'support':
      whyForYou = `Support systems need skills for: ticket classification, response generation by category, escalation detection, sentiment analysis, and resolution verification. Each skill should encode your product's common failure modes and the exact steps to resolve them. I've seen support skills that give technically correct but procedurally wrong answers \u2014 telling users to do step 4 before step 2. Order matters in support. skillstack.me has pre-built support workflow skills.`;
      break;
    case 'marketplace':
      whyForYou = `Marketplaces need skills for both sides: seller onboarding, listing optimization, buyer matching, dispute resolution, fraud detection. Each skill needs to encode your marketplace's specific rules and patterns. A dispute resolution skill that doesn't know your refund policy is worse than no skill at all. Check skillstack.me for marketplace-specific skills.`;
      break;
    default:
      whyForYou = `Start with 3-5 skills that cover your most common workflows. Each skill should be specific enough to handle edge cases, not just the happy path. The test of a good skill is whether it handles the scenario that makes a new hire ask their manager for help. That edge case handling is what separates production skills from demos. Browse skillstack.me for skills in your domain.`;
      break;
  }

  return { intro, whyForYou };
}

// ---- Layer 4: Tools ----

function getToolsBriefing(ctx: ProjectContext): LayerBriefing {
  const intro = `Tools give the model hands. Without them, it's an advisor \u2014 it can tell you what to do, but it can't do it. With tools, it becomes an operator. This is the jump from "the AI wrote me a plan" to "the AI executed the plan." MCP (Model Context Protocol) servers are the standard way to connect tools, and the ecosystem is growing fast.`;

  let whyForYou: string;

  if (ctx.risk === 'high' || ctx.risk === 'critical') {
    whyForYou = `Here's the tension for your setup: tool access is where the real value is, but every MCP server connection is an attack surface. You're handling ${ctx.risk === 'critical' ? 'mission-critical operations' : 'money and PII'}, so before we talk about what tools to add, we need to make sure Layer 6 (Security) is locked down. I've seen teams give their agent database write access without input validation \u2014 one prompt injection and the agent is running arbitrary queries against production. Connect the tools, but scope the permissions surgically.`;
  } else if (ctx.type === 'agency') {
    whyForYou = `For agency work, the essential tool connections are: filesystem (for reading/writing project files), your project management tool (Notion, Linear, Jira), communication (Slack, email), and whatever platforms your clients use. The goal is to close the loop \u2014 the AI should be able to go from "write a status update" to "post it in the client's Slack channel" without you copy-pasting. That's when automation stops being a toy and starts being infrastructure.`;
  } else if (ctx.type === 'saas') {
    whyForYou = `For a SaaS product, your tool connections should match your product's integration surface: database access (read-heavy, write-scoped), your API endpoints, monitoring dashboards, and user-facing channels. The biggest mistake I see is giving the AI tool access to everything at once. Start with read-only access to your most valuable data sources, prove it works, then incrementally add write access with guardrails.`;
  } else {
    whyForYou = `This is where the magic happens \u2014 tool access is the jump from advisor to operator. Start with the essentials: filesystem access for reading project files, web fetch for pulling external data, and whatever primary systems your project depends on. Each tool should solve a specific "I wish the AI could just do this" moment. If you find yourself copy-pasting AI output into another tool, that's a missing tool connection.`;
  }

  return { intro, whyForYou };
}

// ---- Layer 5: Orchestration ----

function getOrchestrationBriefing(ctx: ProjectContext): LayerBriefing {
  const intro = `Orchestration is multi-agent coordination \u2014 routing the right work to the right specialist at the right time. This is where you go from "I have an AI tool" to "I have a system." But it's also the layer where over-engineering is the most common mistake. More agents is not better. Better-coordinated agents are better.`;

  let whyForYou: string;

  switch (ctx.scale) {
    case 'solo':
      whyForYou = `At your scale, orchestration is optional. Seriously. One well-configured agent with good context and strong skills often outperforms three poorly-coordinated ones. I've seen solo founders spend a week building an "orchestration framework" when they could have spent that week making their single agent actually good. If you do want multiple agents, start with two: one for generating, one for reviewing. That's the minimum viable orchestration that actually improves quality.`;
      break;
    case 'small':
      whyForYou = `For a small team, this is where you go from "I have an AI tool" to "I have a system." Two to five specialized agents, each with a clear domain, with documented handoff protocols between them. The key mistake I see at your scale: agents that overlap. If two agents can both handle the same task, they will, and they'll do it differently. Define clear boundaries. An AGENTS.md file that maps who does what is the minimum.`;
      break;
    case 'mid':
      whyForYou = `At your scale, you need formal orchestration \u2014 not just agents, but routing logic, workflow definitions, and explicit handoff protocols. The question isn't whether to orchestrate, it's how much to automate vs. keep human-in-the-loop. I'd recommend: automated routing for well-defined tasks, human approval for novel situations, and monitoring on everything. Your agents should be talking to each other through defined interfaces, not through shared files.`;
      break;
    case 'enterprise':
      whyForYou = `You probably already know you need this. The question is whether your agents are talking to each other or operating in silos. At enterprise scale, orchestration is the nervous system \u2014 without it, you have isolated islands of automation that duplicate work and produce inconsistent results. You need: a routing layer that assigns tasks by complexity and domain, workflow definitions for multi-step processes, a shared state system so agents don't step on each other, and monitoring that shows you the full pipeline, not just individual agents.`;
      break;
  }

  return { intro, whyForYou };
}

// ---- Layer 6: Security ----

function getSecurityBriefing(ctx: ProjectContext): LayerBriefing {
  const intro = `Security for AI systems is fundamentally different from traditional application security. You're not just protecting against SQL injection and XSS \u2014 you're protecting against prompt injection, credential exfiltration via context, unauthorized tool use, and an attack surface that changes every time you update a prompt. Most teams think "we'll add security later." By then, they've already shipped the vulnerability.`;

  let whyForYou: string;

  switch (ctx.risk) {
    case 'critical':
      whyForYou = `I need to be direct: you're running mission-critical operations with AI agents. Every document your agent processes is a potential prompt injection vector. Every tool action is unprotected until you add protection. I've seen this exact gap cost a company six figures in a single incident \u2014 an agent with database write access processed a customer document containing injection instructions and modified production data. Stop adding features until this layer is in place. Security isn't a feature on your roadmap, it's the foundation everything else depends on.`;
      break;
    case 'high':
      whyForYou = `You're handling money or PII with AI agents. This is the single biggest liability in your setup if it's not locked down. Every input to the agent is a potential injection vector. Every tool connection is an attack surface. You need: input sanitization before anything reaches the model, output validation before anything reaches the user, permission scoping on every tool connection, and audit logging on every action. I've seen a fintech startup lose access to their own payment processor because an agent processed a support ticket containing injection instructions. This is not theoretical.`;
      break;
    case 'medium':
      whyForYou = `Client-facing means client-impacting. One prompt injection in a client email and you're explaining it to their CEO. One leaked piece of internal context in a customer-facing response and you've got a PR problem. At your risk level, you need: input scanning for injection patterns, output review before client delivery, and clear boundaries on what the agent can and cannot say. The good news: these protections are straightforward to implement. The bad news: most teams skip them until the first incident.`;
      break;
    case 'low':
      whyForYou = `No security layer yet, which is reasonable for an internal tool at your scale. But flag this for the future: the moment you give the agent tool access, connect it to production data, or expose it to external users, security goes from optional to mandatory overnight. I'd put basic protections on your 90-day roadmap: input validation, output boundaries, and audit logging. These are cheap to add now and expensive to retrofit later.`;
      break;
  }

  return { intro, whyForYou };
}

// ---- Layer 7: Governance ----

function getGovernanceBriefing(ctx: ProjectContext): LayerBriefing {
  const intro = `Governance is who's responsible when the AI makes a decision that costs money, damages a relationship, or violates a regulation. It's approval workflows, escalation paths, cost controls, and audit trails. It's not glamorous, but it's the layer that keeps autonomous AI from becoming autonomous liability.`;

  let whyForYou: string;

  const isRegulated = ctx.industry
    ? /financ|health|medic|pharma|insur|legal|bank|govern/i.test(ctx.industry)
    : false;

  if (isRegulated) {
    whyForYou = `You're in a regulated industry. Your compliance team needs to know these AI agents exist and exactly what they can do. The EU AI Act takes effect August 2026, and similar regulations are rolling out globally. You need: documented decision-making boundaries, audit trails for every autonomous action, human-in-the-loop for high-stakes decisions, and a clear chain of accountability. If your regulator asks "who approved this AI-generated output?" and your answer is "nobody, it's autonomous," you have a problem.`;
  } else {
    switch (ctx.scale) {
      case 'solo':
        whyForYou = `At your scale, governance is you reviewing output before it goes out. That's fine \u2014 just make it intentional. The risk for solo builders isn't lack of formal process, it's becoming so trusting of the AI that you stop reviewing. Set a personal rule: anything that touches money, goes to a client, or could be embarrassing if wrong gets a human review. That's your governance layer for now. Write it down so it's a policy, not a habit.`;
        break;
      case 'small':
        whyForYou = `For a small team, governance is about alignment: who can deploy AI changes, who reviews AI output in each domain, and what happens when the AI does something unexpected. You don't need a committee \u2014 you need a one-page document that everyone's read. Minimum: define cost thresholds that trigger human approval, designate a human owner for each agent's domain, and create a Slack channel for AI incidents.`;
        break;
      case 'mid':
        whyForYou = `At your scale, informal governance breaks down. You need documented approval workflows, cost thresholds that auto-escalate, and designated owners for each agent domain. The most common failure I see at mid-size companies: the AI team builds the agents, but nobody in legal or finance knows they exist. The day something goes wrong, five departments are scrambling to figure out who's responsible. Get ahead of this with a governance doc that stakeholders have actually signed off on.`;
        break;
      case 'enterprise':
        whyForYou = `You need formal approval workflows, audit trails, documented escalation paths, and compliance sign-off. Your legal team will ask for this \u2014 better to have it ready than to build it under pressure after an incident. At enterprise scale, governance also means: cost allocation (which department pays for the AI usage), change management (how do prompt changes get approved), and incident response (what happens when an agent produces harmful output). This is corporate infrastructure, not a technical checkbox.`;
        break;
    }
  }

  return { intro, whyForYou };
}

// ---- Layer 8: Evaluation ----

function getEvaluationBriefing(ctx: ProjectContext): LayerBriefing {
  const intro = `Evaluation is how you catch drift before your users do. AI systems degrade silently \u2014 output quality erodes one response at a time, and by the time someone complains, the problem has been compounding for weeks. Benchmarks, quality rubrics, and feedback loops are what keep the system honest over time.`;

  let whyForYou: string;

  switch (ctx.type) {
    case 'content':
      whyForYou = `I've watched content systems run for three months producing material that looked fine on the surface. Then someone actually measured \u2014 CTR had dropped 40%. The content was on-brand, grammatically correct, and stale. It had drifted from sharp and distinctive to safe and generic because nobody was tracking the metrics that actually matter. You need: baseline quality samples, weekly comparison against those baselines, and audience engagement metrics piped back as feedback. Content drift is invisible to the creator but obvious to the audience.`;
      break;
    case 'saas':
      whyForYou = `Response quality drift is invisible until a customer complains. By then it's been compounding for weeks and you've lost users who churned silently. You need: benchmark test cases that represent your critical user flows, automated quality scoring on a sample of outputs, and user feedback collection that's actually wired into the evaluation loop. I've seen SaaS products where the AI feature had a 4.5 star rating at launch and 2.8 stars six months later \u2014 same code, no changes, just drift.`;
      break;
    case 'support':
      whyForYou = `Support quality has a direct line to churn. If your AI support starts giving slightly worse answers, customers don't file a bug report \u2014 they just leave. You need: resolution rate tracking, customer satisfaction scoring on AI-handled tickets vs. human-handled, escalation rate monitoring (if it's climbing, quality is dropping), and periodic blind reviews where a human grades a sample of AI responses. The goal is to catch the drift before it shows up in your churn numbers.`;
      break;
    case 'agency':
      whyForYou = `Your clients are paying for expertise, not automation. If quality drifts, they'll notice before you do \u2014 and they won't tell you, they'll just start looking for another agency. You need: client-specific quality baselines, periodic comparison against those baselines, and a feedback loop from client revisions back into the system. If a client is consistently editing the same type of output, that's your evaluation system telling you something is off. Track the patterns.`;
      break;
    case 'marketplace':
      whyForYou = `Marketplace AI touches both sides \u2014 buyer experience and seller tools. Drift on either side degrades the platform. You need separate evaluation tracks: listing quality monitoring for seller tools, recommendation relevance for buyer experience, and transaction outcome tracking for any AI involved in matching or pricing. A marketplace that slowly gets worse at matching is a marketplace that slowly loses both sides.`;
      break;
    default:
      whyForYou = `Start with the basics: save a set of "golden" input/output pairs that represent what good looks like, then compare current output against those baselines on a weekly cadence. If quality drops more than 15% below baseline on any dimension, that's your signal to investigate. Don't wait for user complaints \u2014 by the time someone complains, dozens of others have already silently walked away.`;
      break;
  }

  return { intro, whyForYou };
}

// ---------------------------------------------------------------------------
// Contextual Recommendations — replaces generic getRecommendations
// ---------------------------------------------------------------------------

export function getContextualRecommendations(
  layerNumber: number,
  detected: boolean,
  contentScore: number,
  ctx: ProjectContext,
  evidence?: string[],
): Recommendation[] {
  const ev = evidence ?? [];
  switch (layerNumber) {
    case 1: return getModelRecs(detected, contentScore, ctx, ev);
    case 2: return getContextRecs(detected, contentScore, ctx, ev);
    case 3: return getSkillsRecs(detected, contentScore, ctx, ev);
    case 4: return getToolsRecs(detected, contentScore, ctx, ev);
    case 5: return getOrchestrationRecs(detected, contentScore, ctx, ev);
    case 6: return getSecurityRecs(detected, contentScore, ctx, ev);
    case 7: return getGovernanceRecs(detected, contentScore, ctx, ev);
    case 8: return getEvaluationRecs(detected, contentScore, ctx, ev);
    default: return [];
  }
}

// ---------------------------------------------------------------------------
// Evidence parsing helpers
// ---------------------------------------------------------------------------

function evidenceHas(evidence: string[], ...keywords: string[]): boolean {
  return keywords.some(kw => evidence.some(e => e.toLowerCase().includes(kw.toLowerCase())));
}

function evidenceGet(evidence: string[], keyword: string): string | undefined {
  return evidence.find(e => e.toLowerCase().includes(keyword.toLowerCase()));
}

function extractEntryCount(evidenceStr: string): number | null {
  const match = evidenceStr.match(/\((\d+)\s*entr/);
  return match ? parseInt(match[1], 10) : null;
}

// ---- Layer 1: Model Recommendations ----

function getModelRecs(detected: boolean, score: number, ctx: ProjectContext, evidence: string[]): Recommendation[] {
  const recs: Recommendation[] = [];

  const hasEnvFile = evidenceHas(evidence, '.env');
  const hasEnvExample = evidenceHas(evidence, '.env.example');
  const hasClaudeSettings = evidenceHas(evidence, '.claude/settings', 'Claude Code configuration');
  const hasSDK = evidenceHas(evidence, 'package.json', 'AI SDK');
  const hasPythonDep = evidenceHas(evidence, 'requirements.txt', 'pyproject.toml', 'Pipfile');
  const hasModelConfig = evidenceHas(evidence, 'Model config', 'ai.config');
  const hasOnionConfig = evidenceHas(evidence, 'onion.config');
  const hasVSCodeExt = evidenceHas(evidence, 'VS Code extensions');
  const hasFramework = evidenceHas(evidence, 'framework detected');

  if (!detected) {
    // Even when not detected, evidence may exist but scored below threshold
    if (hasClaudeSettings && !hasEnvFile && !hasSDK && !hasPythonDep) {
      recs.push({
        priority: 'critical',
        message: 'You have Claude Code configured for development, but the project itself has no production model setup.',
        action: ctx.stack === 'python'
          ? 'Install the anthropic package (pip install anthropic) and create a .env with ANTHROPIC_API_KEY. Claude Code handles your dev workflow but your deployed system needs its own model access.'
          : 'Add @anthropic-ai/sdk to your package.json and create a .env with ANTHROPIC_API_KEY. Claude Code handles your dev workflow but your deployed system needs its own credentials.',
      });
    } else if (hasVSCodeExt && !hasEnvFile && !hasSDK) {
      recs.push({
        priority: 'critical',
        message: 'You have AI-powered VS Code extensions but no model configuration in the project itself.',
        action: 'Editor extensions give you AI assistance while coding, but the project needs its own model integration. Add an API key in .env and an AI SDK in your dependencies.',
      });
    } else {
      recs.push({
        priority: 'critical',
        message: 'No AI model configuration found anywhere in this project.',
        action: ctx.stack === 'python'
          ? 'Install the anthropic package (pip install anthropic) and create a .env with ANTHROPIC_API_KEY=sk-ant-... \u2014 or add your preferred model SDK.'
          : 'Add @anthropic-ai/sdk to your package.json and create a .env with ANTHROPIC_API_KEY=sk-ant-... \u2014 this is the minimum to get started.',
      });
    }
    return recs;
  }

  // Detected but low score - identify what's missing
  if (score < 50) {
    const found: string[] = [];
    const missing: string[] = [];

    if (hasClaudeSettings) found.push('Claude Code settings');
    if (hasEnvFile) found.push('.env with API key');
    if (hasEnvExample) found.push('.env.example');
    if (hasSDK) found.push('AI SDK in dependencies');
    if (hasPythonDep) found.push('AI package in Python deps');
    if (hasModelConfig) found.push('model config file');

    if (!hasEnvFile && !hasEnvExample) missing.push('no .env with real API credentials');
    if (!hasSDK && !hasPythonDep) missing.push('no AI SDK in your dependencies');
    if (!hasModelConfig && !hasOnionConfig) missing.push('no model configuration file');

    const foundStr = found.length > 0 ? `You have ${found.join(' and ')}` : 'Your model layer is minimal';
    const missingStr = missing.length > 0 ? ` but ${missing.join(', ')}` : '';

    recs.push({
      priority: 'important',
      message: `${foundStr}${missingStr}.`,
      action: hasClaudeSettings && !hasEnvFile
        ? 'Claude Code handles your dev workflow, but the project needs production credentials. Create a .env with your API key and add the SDK to your dependencies.'
        : hasEnvExample && !hasEnvFile
        ? 'Your .env.example shows you know you need credentials, but they\'re not configured yet. Copy .env.example to .env and fill in your real API key.'
        : 'Replace placeholder values with real credentials and add an AI SDK to your project dependencies.',
    });
  }

  if (ctx.scale === 'mid' || ctx.scale === 'enterprise') {
    recs.push({
      priority: score < 80 ? 'important' : 'suggestion',
      message: `At ${ctx.scaleLabel.toLowerCase()} scale, single-model setups waste money.`,
      action: 'Route by task complexity: cheap models (Haiku) for classification, extraction, and simple lookups. Mid-tier (Sonnet) for standard generation. Premium (Opus) for complex reasoning and multi-step analysis. This typically saves 40-60% with zero quality loss on routed tasks.',
    });
  }

  if (score >= 50 && !hasEnvExample && hasEnvFile) {
    recs.push({
      priority: 'suggestion',
      message: 'You have a .env but no .env.example for onboarding.',
      action: ctx.scale === 'solo'
        ? 'Future you will thank present you when you set this up on a new machine. Copy .env to .env.example and blank out the actual keys.'
        : 'New team members should be able to onboard by copying .env.example to .env and filling in their keys. Saves 30 minutes of "how do I set this up?" per person.',
    });
  }

  if (score >= 80 && ctx.scale !== 'solo') {
    recs.push({
      priority: 'suggestion',
      message: 'Add a fallback model configuration for resilience.',
      action: 'Define a secondary model provider in case your primary goes down. Model provider outages happen monthly \u2014 a 30-second failover config beats a multi-hour production outage.',
    });
  }

  return recs;
}

// ---- Layer 2: Context Recommendations ----

function getContextRecs(detected: boolean, score: number, ctx: ProjectContext, evidence: string[]): Recommendation[] {
  const recs: Recommendation[] = [];

  const hasClaudeMd = evidenceHas(evidence, 'CLAUDE.md', 'Claude Code instructions');
  const hasCursorRules = evidenceHas(evidence, '.cursorrules', 'Cursor rules');
  const hasAgentsMd = evidenceHas(evidence, 'AGENTS.md');
  const hasContextDir = evidenceHas(evidence, 'Context directory');
  const hasKnowledgeDir = evidenceHas(evidence, 'Knowledge base');
  const hasPromptsDir = evidenceHas(evidence, 'Prompts directory');
  const hasSystemPrompts = evidenceHas(evidence, 'System prompt');

  // Extract entry counts from context/knowledge dirs
  const contextDirEvidence = evidenceGet(evidence, 'Context directory');
  const contextDirCount = contextDirEvidence ? extractEntryCount(contextDirEvidence) : null;
  const knowledgeDirEvidence = evidenceGet(evidence, 'Knowledge base');
  const knowledgeDirCount = knowledgeDirEvidence ? extractEntryCount(knowledgeDirEvidence) : null;

  if (!detected) {
    const contextType = ctx.type === 'agency' ? 'client preferences, communication standards, and project knowledge'
      : ctx.type === 'saas' ? 'product domain, user personas, and quality standards'
      : ctx.type === 'support' ? 'product knowledge, escalation rules, and brand voice'
      : 'business rules, terminology, and quality standards';

    if (hasSystemPrompts && !hasClaudeMd) {
      recs.push({
        priority: 'critical',
        message: 'You have system prompt files but no CLAUDE.md \u2014 your runtime context exists but your development-time AI has no project knowledge.',
        action: `Create a CLAUDE.md at your project root that mirrors your system prompt's key rules. The AI that helps you build the system needs the same domain knowledge as the system itself.`,
      });
    } else {
      recs.push({
        priority: 'critical',
        message: `Your AI knows nothing about your business. It's a smart generalist producing generic output.`,
        action: `Create a CLAUDE.md at your project root with ${contextType}. Aim for 500+ words of real institutional knowledge \u2014 not boilerplate, the actual things a new hire would need to know in their first month.`,
      });
    }
    return recs;
  }

  // Detected but low score - be specific about what's thin
  if (score < 50) {
    const found: string[] = [];
    const gaps: string[] = [];

    if (hasClaudeMd) found.push('CLAUDE.md');
    if (hasCursorRules) found.push('.cursorrules');
    if (hasContextDir) found.push(`context/ directory${contextDirCount ? ` with ${contextDirCount} files` : ''}`);
    if (hasKnowledgeDir) found.push(`knowledge/ directory${knowledgeDirCount ? ` with ${knowledgeDirCount} files` : ''}`);

    // A low score with CLAUDE.md means the file is too short or lacks rule keywords
    if (hasClaudeMd && score < 30) {
      gaps.push('your CLAUDE.md is too short to encode real institutional knowledge');
    }
    if (hasClaudeMd && !evidenceHas(evidence, 'rule keywords')) {
      // We can't check this from evidence directly, but a low score with CLAUDE.md
      // usually means it's missing rules — the content validator checks for must/never/always
      gaps.push('it\'s missing rule keywords (must, never, always, don\'t) which means the AI has no firm behavioral boundaries');
    }
    if (!hasContextDir && !hasKnowledgeDir) {
      gaps.push('no context/ or knowledge/ directory for reference documents');
    }

    const foundStr = found.length > 0 ? `You have ${found.join(', ')}` : 'Your context layer exists';
    const gapStr = gaps.length > 0 ? ` but ${gaps.join(', and ')}` : ' but it\'s too thin to make a real difference';

    recs.push({
      priority: 'important',
      message: `${foundStr}${gapStr}.`,
      action: ctx.type === 'agency'
        ? 'Add client-specific context: their communication preferences, forbidden phrases, approval workflows, and the unwritten rules that live in your senior team\'s heads. Add explicit rules using must/never/always keywords so the AI has clear behavioral boundaries.'
        : 'Expand with domain-specific knowledge and add explicit rules using must/never/always keywords. Generic context produces generic output \u2014 the AI needs to know what it must do, what it must never do, and what good output looks like in your specific domain.',
    });
  }

  // Mid-score: context exists but could be better organized
  if (score >= 50 && score < 80) {
    if (hasClaudeMd && !hasContextDir && !hasKnowledgeDir) {
      recs.push({
        priority: 'suggestion',
        message: 'All your context lives in CLAUDE.md \u2014 that works until it doesn\'t.',
        action: ctx.type === 'agency'
          ? 'Create a context/ directory with per-client files (context/client-acme.md, context/client-initech.md). Each agent interaction should load only the relevant client context \u2014 cross-contamination between client styles is a real risk.'
          : 'Create a context/ directory with separate files for different domains (context/support.md, context/engineering.md). Monolithic context files get bloated fast and slow down every interaction.',
      });
    } else if (hasContextDir && contextDirCount && contextDirCount < 3) {
      recs.push({
        priority: 'suggestion',
        message: `Your context/ directory has ${contextDirCount} file${contextDirCount === 1 ? '' : 's'} \u2014 a start, but probably not the full picture.`,
        action: 'Think about what a new hire would need in their first month: terminology, quality standards, communication preferences, common mistakes, process documents. Each one is a context file.',
      });
    }
  }

  if (score >= 50 && !hasKnowledgeDir) {
    recs.push({
      priority: 'suggestion',
      message: hasContextDir
        ? 'You have context/ but no knowledge/ directory for deeper reference documents.'
        : 'Add a knowledge/ directory with reference documents.',
      action: 'SOPs, style guides, and domain-specific references let the AI go deeper than instructions files allow. Think of it as the difference between giving someone a job description and giving them the entire employee handbook.',
    });
  }

  return recs;
}

// ---- Layer 3: Skills Recommendations ----

function getSkillsRecs(detected: boolean, score: number, ctx: ProjectContext, evidence: string[]): Recommendation[] {
  const recs: Recommendation[] = [];

  const hasClaudeSkills = evidenceHas(evidence, '.claude/skills', 'Claude Code skills');
  const hasSkillsDir = evidenceHas(evidence, 'Skills directory');
  const hasSkillFiles = evidenceHas(evidence, 'Skill definition files');

  const claudeSkillsEvidence = evidenceGet(evidence, '.claude/skills') || evidenceGet(evidence, 'Claude Code skills');
  const skillsDirEvidence = evidenceGet(evidence, 'Skills directory');
  const claudeSkillCount = claudeSkillsEvidence ? extractEntryCount(claudeSkillsEvidence) : null;
  const skillsDirCount = skillsDirEvidence ? extractEntryCount(skillsDirEvidence) : null;
  const totalSkills = (claudeSkillCount || 0) + (skillsDirCount || 0);

  if (!detected) {
    recs.push({
      priority: 'critical',
      message: 'No skills layer. Your AI is a generalist \u2014 consistently adequate, never excellent.',
      action: ctx.type === 'agency'
        ? 'Create a skills/ directory with client-specific skills: report generation, content creation, communications. Each skill should encode the exact format and quality your clients expect. Browse skillstack.me for production-ready agency skills.'
        : 'Create a skills/ or .claude/skills/ directory with domain-specific skill files. Each skill should handle a complete workflow with edge case documentation. Visit skillstack.me for production-ready skills in your domain.',
    });
    return recs;
  }

  // Detected but low score - skills exist but are thin
  if (score < 50) {
    const locations: string[] = [];
    if (hasClaudeSkills && claudeSkillCount) locations.push(`${claudeSkillCount} in .claude/skills/`);
    if (hasSkillsDir && skillsDirCount) locations.push(`${skillsDirCount} in skills/`);
    const locationStr = locations.length > 0 ? locations.join(' and ') : 'your skills directory';

    recs.push({
      priority: 'important',
      message: `You have ${locationStr}, but the skills lack substance \u2014 they're too short or missing decision logic.`,
      action: 'Each skill needs: clear instructions (200+ chars minimum), input/output format specs, decision framework keywords (if/when/steps/process), and edge case handling. A skill that only handles the happy path will fail on the 20% of cases that cause 80% of your problems.',
    });
  }

  // High volume of skills - different concern
  if (totalSkills > 20) {
    recs.push({
      priority: 'suggestion',
      message: `You have ${totalSkills} skills across ${hasClaudeSkills && hasSkillsDir ? 'two directories' : 'your skills directory'} \u2014 that's extensive.`,
      action: 'At this volume, the risk is skill overlap and inconsistency. Audit for duplicate coverage, add a skills index document that maps each skill to its use case, and consider which skills could be consolidated.',
    });
  } else if (score >= 50 && totalSkills > 0 && totalSkills <= 20) {
    // Moderate skill count - suggest edge case docs
    recs.push({
      priority: 'suggestion',
      message: `You have ${totalSkills} skill${totalSkills === 1 ? '' : 's'} \u2014 enough to be useful, worth investing in depth.`,
      action: 'Add edge case documentation to each skill: what happens when input is malformed, when the task is ambiguous, when the result needs human review. Skills that handle edge cases gracefully are the difference between "sometimes useful" and "reliably valuable."',
    });
  }

  if (hasClaudeSkills && !hasSkillsDir) {
    recs.push({
      priority: 'suggestion',
      message: 'Your skills live in .claude/skills/ only \u2014 that\'s Claude Code-specific.',
      action: 'Consider also maintaining a skills/ directory at the project root for skills that should be portable across AI tools. .claude/skills/ auto-activates in Claude Code, but a top-level skills/ directory is tool-agnostic.',
    });
  }

  recs.push({
    priority: score < 50 ? 'important' : 'suggestion',
    message: 'Check skillstack.me for production-ready skills in your domain.',
    action: ctx.type === 'agency'
      ? 'Pre-built agency skills (client reporting, content workflows, project management) save weeks of iteration. Even if you customize them, starting from a proven template beats starting from scratch.'
      : 'Pre-built skills save weeks of iteration and encode edge cases you haven\'t discovered yet. Even with good custom skills, marketplace skills can fill gaps you don\'t know you have.',
  });

  return recs;
}

// ---- Layer 4: Tools Recommendations ----

function getToolsRecs(detected: boolean, score: number, ctx: ProjectContext, evidence: string[]): Recommendation[] {
  const recs: Recommendation[] = [];

  const hasRootMcp = evidenceHas(evidence, 'MCP server configuration: .mcp.json');
  const hasNestedMcp = evidenceHas(evidence, 'Nested MCP');
  const hasMcpDir = evidenceHas(evidence, 'MCP directory');
  const hasToolsDir = evidenceHas(evidence, 'Tools directory');
  const hasIntegrationsDir = evidenceHas(evidence, 'Integrations directory');

  const integrationsEvidence = evidenceGet(evidence, 'Integrations directory');
  const integrationsCount = integrationsEvidence ? extractEntryCount(integrationsEvidence) : null;
  const toolsDirEvidence = evidenceGet(evidence, 'Tools directory');
  const toolsDirCount = toolsDirEvidence ? extractEntryCount(toolsDirEvidence) : null;

  if (!detected) {
    const toolSuggestion = ctx.type === 'agency'
      ? 'filesystem (project files), Slack or Teams (client comms), your PM tool (Notion, Linear), and your CRM'
      : ctx.type === 'saas'
      ? 'database (read-only first), your API endpoints, monitoring tools, and user communication channels'
      : 'filesystem, web fetch, and your primary data sources';

    recs.push({
      priority: 'critical',
      message: 'No tool connections. Your AI can think but it can\'t act.',
      action: `Create a .mcp.json file to connect MCP servers. Start with the essentials for your setup: ${toolSuggestion}. Each tool connection closes a gap between "AI suggests" and "AI executes."`,
    });
    return recs;
  }

  // Detected but low score - identify what's fragmented or minimal
  if (score < 50) {
    if (hasNestedMcp && !hasRootMcp) {
      recs.push({
        priority: 'important',
        message: `You have MCP configs in nested directories${hasIntegrationsDir ? ` and an integrations/ folder with ${integrationsCount || 'some'} entries` : ''}, but no root-level .mcp.json.`,
        action: 'Your tools are fragmented across plugin directories rather than centrally configured. Create a .mcp.json at the project root with your primary tool connections \u2014 nested configs are for overrides, not the primary configuration.',
      });
    } else if (hasIntegrationsDir && !hasRootMcp && !hasNestedMcp) {
      recs.push({
        priority: 'important',
        message: `You have an integrations/ directory${integrationsCount ? ` with ${integrationsCount} entr${integrationsCount === 1 ? 'y' : 'ies'}` : ''} but no MCP configuration.`,
        action: 'Integrations files are a start, but MCP is the standard protocol for connecting AI to tools. Create a .mcp.json at the project root that references your integrations as MCP servers.',
      });
    } else if (hasToolsDir && !hasRootMcp) {
      recs.push({
        priority: 'important',
        message: `You have a tools/ directory${toolsDirCount ? ` with ${toolsDirCount} entr${toolsDirCount === 1 ? 'y' : 'ies'}` : ''} but no MCP configuration to wire them up.`,
        action: 'Having tool code without MCP config is like having a toolbox without knowing which tools to grab. Create a .mcp.json that registers your tools as MCP servers so the AI can actually use them.',
      });
    } else {
      recs.push({
        priority: 'important',
        message: 'Tool configuration is minimal \u2014 you\'re leaving automation on the table.',
        action: 'Add MCP server connections for your most common copy-paste moments. Every time you find yourself copying AI output into another tool, that\'s a missing tool connection.',
      });
    }
  }

  if (ctx.risk === 'high' || ctx.risk === 'critical') {
    recs.push({
      priority: score < 80 ? 'important' : 'suggestion',
      message: 'Audit tool permissions \u2014 principle of least privilege is non-negotiable at your risk level.',
      action: 'Each MCP server should have the minimum access it needs. Read-only where possible. Write access only to specific resources. No tool should have admin-level access unless there\'s a documented reason. Review this quarterly.',
    });
  }

  if (hasRootMcp && score >= 50) {
    recs.push({
      priority: 'suggestion',
      message: 'Add startup health checks for your MCP connections.',
      action: 'Stale or broken tool connections fail silently \u2014 the agent tries to use a tool, gets no response, and produces a degraded result without telling you. Add validation that verifies each server responds at startup.',
    });
  }

  return recs;
}

// ---- Layer 5: Orchestration Recommendations ----

function getOrchestrationRecs(detected: boolean, score: number, ctx: ProjectContext, evidence: string[]): Recommendation[] {
  const recs: Recommendation[] = [];

  const hasAgentsDir = evidenceHas(evidence, 'Agents directory');
  const hasWorkflowsDir = evidenceHas(evidence, 'Workflows directory');
  const hasAgentsMd = evidenceHas(evidence, 'Agent orchestration documentation', 'AGENTS.md');
  const hasRoutingConfig = evidenceHas(evidence, 'Routing configuration');
  const hasOrchestrationFiles = evidenceHas(evidence, 'Orchestration files');

  const agentsDirEvidence = evidenceGet(evidence, 'Agents directory');
  const agentsDirCount = agentsDirEvidence ? extractEntryCount(agentsDirEvidence) : null;
  const workflowsDirEvidence = evidenceGet(evidence, 'Workflows directory');
  const workflowsDirCount = workflowsDirEvidence ? extractEntryCount(workflowsDirEvidence) : null;

  if (!detected) {
    if (ctx.scale === 'solo') {
      recs.push({
        priority: 'suggestion',
        message: 'No multi-agent coordination \u2014 which is fine at your scale.',
        action: 'A single well-configured agent with good context and skills beats three poorly-coordinated ones. If you want to start: add one "reviewer" agent that checks the primary agent\'s output. That minimal setup catches the most errors.',
      });
    } else {
      recs.push({
        priority: 'important',
        message: 'No orchestration layer. You\'re manually routing work between tools.',
        action: `Create an agents/ directory with 2+ specialist agents and an AGENTS.md that maps responsibilities. At ${ctx.scaleLabel.toLowerCase()} scale, the cost of manual routing multiplies fast.`,
      });
    }
    return recs;
  }

  // Detected but low score - identify structural gaps
  if (score < 50) {
    const found: string[] = [];
    const gaps: string[] = [];

    if (hasAgentsDir && agentsDirCount) found.push(`${agentsDirCount} agent${agentsDirCount === 1 ? '' : 's'}`);
    if (hasWorkflowsDir && workflowsDirCount) found.push(`${workflowsDirCount} workflow${workflowsDirCount === 1 ? '' : 's'}`);
    if (hasAgentsMd) found.push('AGENTS.md');

    if (!hasAgentsMd) gaps.push('no AGENTS.md mapping which agent handles which task type');
    if (!hasWorkflowsDir) gaps.push('no workflows/ directory defining multi-step processes');
    if (!hasRoutingConfig) gaps.push('no routing configuration');

    const foundStr = found.length > 0 ? `You have ${found.join(' and ')}` : 'Orchestration layer exists';
    const gapStr = gaps.length > 0 ? ` \u2014 but ${gaps.join(', ')}` : '';

    recs.push({
      priority: 'important',
      message: `${foundStr}${gapStr}.`,
      action: hasAgentsDir && !hasAgentsMd
        ? 'Create an AGENTS.md at the project root that maps each agent to its domain, its inputs/outputs, and its handoff rules. When a third person touches this system, they\'ll need that map.'
        : 'Each agent needs: a defined role, documented handoff protocols, and clear ownership boundaries. If two agents can both handle the same task, you have a conflict waiting to happen.',
    });
  }

  // Good score - refinement suggestions
  if (score >= 50) {
    if (!hasAgentsMd && hasAgentsDir) {
      recs.push({
        priority: 'suggestion',
        message: `You have ${agentsDirCount || 'multiple'} agents but no AGENTS.md documenting the routing.`,
        action: 'Create an AGENTS.md that maps which agent handles which task types and how work flows between them. As the system evolves, explicit documentation prevents the slow drift toward chaos.',
      });
    }

    if (hasAgentsDir && hasWorkflowsDir && score >= 70) {
      recs.push({
        priority: 'suggestion',
        message: `Your orchestration layer has ${agentsDirCount || 'multiple'} agents and ${workflowsDirCount || 'defined'} workflows \u2014 a solid foundation.`,
        action: 'Consider adding monitoring: track which agent handles which tasks, how long each takes, and where handoffs fail. Orchestration without observability is a black box that works until it doesn\'t.',
      });
    }
  }

  if ((ctx.scale === 'mid' || ctx.scale === 'enterprise') && !hasWorkflowsDir) {
    recs.push({
      priority: 'suggestion',
      message: 'No workflows/ directory for multi-step process definitions.',
      action: 'Create a workflows/ directory with definitions for processes that span multiple agents. This is documentation today and automation tomorrow.',
    });
  }

  return recs;
}

// ---- Layer 6: Security Recommendations ----

function getSecurityRecs(detected: boolean, score: number, ctx: ProjectContext, evidence: string[]): Recommendation[] {
  const recs: Recommendation[] = [];

  const hasSecurityScan = evidenceHas(evidence, 'Security scanning', 'security-scan');
  const hasSecurityRules = evidenceHas(evidence, 'Security rules');
  const hasSandbox = evidenceHas(evidence, 'Sandbox');
  const hasAudit = evidenceHas(evidence, 'Audit');
  const hasPermissions = evidenceHas(evidence, 'Permission');
  const hasHusky = evidenceHas(evidence, 'Husky', 'Git hooks');
  const hasPreCommit = evidenceHas(evidence, 'Pre-commit');

  // Extract specific file paths from evidence for targeted recs
  const securityRulesEvidence = evidenceGet(evidence, 'Security rules');
  const securityRulesPath = securityRulesEvidence ? securityRulesEvidence.split(': ').slice(1).join(': ') : null;

  if (!detected) {
    const urgency: Recommendation['priority'] =
      ctx.risk === 'critical' || ctx.risk === 'high' ? 'critical' : 'important';

    recs.push({
      priority: urgency,
      message: ctx.risk === 'critical'
        ? 'Zero security layer on a mission-critical system. This is your #1 priority.'
        : ctx.risk === 'high'
        ? 'No security layer while handling money or PII. This is a liability, not a gap.'
        : 'No security layer detected.',
      action: ctx.risk === 'critical' || ctx.risk === 'high'
        ? 'Stop adding features and add security first. You need: input sanitization (prompt injection defense), output validation (prevent data leakage), permission scoping on all tools, and audit logging. Run npx onion-check --fix to generate the security scaffold.'
        : 'Add a security-scan.sh script, pre-commit hooks, and security-rules.md. These are cheap to add now and protect you as the system grows. Run npx onion-check --fix to generate these.',
    });
    return recs;
  }

  // Detected but low score - identify specific gaps
  if (score < 50) {
    const found: string[] = [];
    const missing: string[] = [];

    if (hasSecurityRules) found.push(`security rules${securityRulesPath ? ` (${securityRulesPath})` : ''}`);
    if (hasSecurityScan) found.push('a security scan script');
    if (hasHusky || hasPreCommit) found.push('pre-commit hooks');
    if (hasSandbox) found.push('sandbox configuration');
    if (hasAudit) found.push('audit configuration');

    if (!hasSecurityScan) missing.push('no security scan script');
    if (!hasHusky && !hasPreCommit) missing.push('no pre-commit hooks');
    if (!hasPermissions) missing.push('no permission scoping');
    if (!hasAudit) missing.push('no audit logging');

    const foundStr = found.length > 0 ? `You have ${found.join(', ')}` : 'Your security layer is minimal';
    const missingStr = missing.length > 0 ? ` but ${missing.join(', ')}` : '';

    if (hasSecurityRules && !hasSecurityScan && !hasHusky && !hasPreCommit) {
      recs.push({
        priority: ctx.risk === 'critical' || ctx.risk === 'high' ? 'critical' : 'important',
        message: `${foundStr}${missingStr}. Rules without tooling are suggestions, not protection.`,
        action: 'Your security layer covers policy but not enforcement. Add a security-scan.sh that checks for credential leaks, a pre-commit hook that runs it automatically, and .gitignore entries for .env files.',
      });
    } else {
      recs.push({
        priority: ctx.risk === 'critical' || ctx.risk === 'high' ? 'critical' : 'important',
        message: `${foundStr}${missingStr}.`,
        action: missing.length > 0
          ? `Close the gaps: ${missing.join(', ').replace(/no /g, 'add ')}.`
          : 'Expand your security coverage with input validation rules for all external data and sandboxing for agent execution environments.',
      });
    }
  }

  // Mid-to-high score - refinement
  if (score >= 50 && score < 80) {
    const gaps: string[] = [];
    if (!hasSecurityScan) gaps.push('a security scan script');
    if (!hasHusky && !hasPreCommit) gaps.push('pre-commit hooks');
    if (!hasAudit) gaps.push('audit logging');
    if (!hasPermissions) gaps.push('permission scoping');

    if (gaps.length > 0) {
      recs.push({
        priority: (ctx.risk === 'high' || ctx.risk === 'critical') ? 'important' : 'suggestion',
        message: `Your security layer is solid but missing ${gaps.join(' and ')}.`,
        action: `Adding ${gaps[0]} would close your biggest remaining gap.`,
      });
    }
  }

  if (score >= 50 && (ctx.risk === 'high' || ctx.risk === 'critical')) {
    recs.push({
      priority: 'important',
      message: 'Add prompt injection testing for your risk level.',
      action: 'Create test cases that attempt common injection attacks (role hijacking, instruction override, data exfiltration) and verify your system rejects them. Run these on every deployment. At your risk level, this is as important as unit tests.',
    });
  }

  if (hasSecurityScan || hasHusky || hasPreCommit) {
    recs.push({
      priority: 'suggestion',
      message: 'Run security scans on a schedule, not just at commit time.',
      action: 'Add a CI/CD security scan on every push and a daily cron job. Threats emerge between commits \u2014 a dependency vulnerability disclosed today affects code you committed last month.',
    });
  }

  return recs;
}

// ---- Layer 7: Governance Recommendations ----

function getGovernanceRecs(detected: boolean, score: number, ctx: ProjectContext, evidence: string[]): Recommendation[] {
  const recs: Recommendation[] = [];

  const isRegulated = ctx.industry
    ? /financ|health|medic|pharma|insur|legal|bank|govern/i.test(ctx.industry)
    : false;

  const hasApprovalWorkflows = evidenceHas(evidence, 'Approval workflow');
  const hasEscalation = evidenceHas(evidence, 'Escalation');
  const hasComplianceDir = evidenceHas(evidence, 'Compliance directory');
  const hasGovernanceDir = evidenceHas(evidence, 'Governance directory');
  const hasPolicyFiles = evidenceHas(evidence, 'Policy files');

  if (!detected) {
    if (ctx.scale === 'solo' && !isRegulated && ctx.risk !== 'critical') {
      recs.push({
        priority: 'suggestion',
        message: 'No formal governance \u2014 acceptable at your scale, but document your review practices.',
        action: 'Write a one-page governance doc: what requires human review before sending, what cost thresholds trigger a pause, and what the agent is never allowed to do autonomously. Even solo builders need boundaries.',
      });
    } else {
      recs.push({
        priority: isRegulated || ctx.risk === 'critical' ? 'critical' : 'important',
        message: isRegulated
          ? 'No governance layer in a regulated industry. This is a compliance risk.'
          : 'No approval workflows. Nobody is formally responsible when the AI costs money.',
        action: isRegulated
          ? 'Create a governance/ directory with: approval workflows, audit trail requirements, human-in-the-loop policies for regulated decisions, and compliance documentation. Your regulator will ask for this.'
          : 'Create a governance/ directory with approval-rules.yaml and escalation policies. Define cost thresholds, scope limits, and what requires human sign-off.',
      });
    }
    return recs;
  }

  // Detected but low score - identify what's thin
  if (score < 50) {
    const found: string[] = [];
    const missing: string[] = [];

    if (hasGovernanceDir) found.push('a governance/ directory');
    if (hasComplianceDir) found.push('a compliance/ directory');
    if (hasApprovalWorkflows) found.push('approval workflow files');
    if (hasEscalation) found.push('escalation configuration');
    if (hasPolicyFiles) found.push('policy files');

    if (!hasApprovalWorkflows) missing.push('no approval workflows with specific thresholds');
    if (!hasEscalation) missing.push('no escalation paths');
    if (!hasPolicyFiles) missing.push('no policy documents');

    const foundStr = found.length > 0 ? `You have ${found.join(', ')}` : 'Governance layer exists';
    const missingStr = missing.length > 0 ? ` but ${missing.join(', ')}` : '';

    recs.push({
      priority: 'important',
      message: `${foundStr}${missingStr}. Generic policies don't protect you.`,
      action: 'Define specific, measurable boundaries: dollar amounts that require approval, action types that require human review, and escalation contacts for each domain. Vague governance is no governance.',
    });
  }

  // Cost thresholds - reference what they have
  if (!hasApprovalWorkflows) {
    recs.push({
      priority: score < 80 ? 'important' : 'suggestion',
      message: hasGovernanceDir || hasComplianceDir
        ? 'Your governance directory has no cost threshold rules.'
        : 'No cost thresholds that trigger automatic approval requirements.',
      action: ctx.scale === 'solo'
        ? 'Set a personal rule: any AI action that could cost more than $50 requires you to verify first. Automate this as a threshold check in your agent config.'
        : 'Define dollar amounts per action type: content generation might be $0 (safe), but data modification should require approval above a threshold. Automate these checks in your orchestration layer.',
    });
  }

  if (!hasEscalation && score >= 50) {
    recs.push({
      priority: 'suggestion',
      message: hasGovernanceDir
        ? 'Your governance/ directory has no escalation paths defined.'
        : 'No escalation paths \u2014 when the AI encounters something it can\'t handle, where does it go?',
      action: 'Create an escalation config that defines: what triggers escalation, who gets notified, and what the AI should do while waiting for human input (pause, continue with constraints, or abort).',
    });
  }

  if (isRegulated) {
    recs.push({
      priority: 'important',
      message: hasComplianceDir
        ? 'You have a compliance/ directory \u2014 make sure it covers AI-specific regulatory requirements.'
        : 'Add regulatory compliance documentation for your AI agents.',
      action: 'Document: what data the AI accesses, what decisions it makes, what human oversight exists, and how to audit its actions. EU AI Act (August 2026), state-level AI laws, and industry-specific regulations all require this.',
    });
  }

  return recs;
}

// ---- Layer 8: Evaluation Recommendations ----

function getEvaluationRecs(detected: boolean, score: number, ctx: ProjectContext, evidence: string[]): Recommendation[] {
  const recs: Recommendation[] = [];

  const hasBenchmarks = evidenceHas(evidence, 'Benchmark');
  const hasEvalDir = evidenceHas(evidence, 'Evaluation directories');
  const hasMonitoring = evidenceHas(evidence, 'Monitoring');
  const hasQuality = evidenceHas(evidence, 'Quality assurance');
  const hasFeedback = evidenceHas(evidence, 'Feedback');
  const hasMetrics = evidenceHas(evidence, 'Metrics directory');

  if (!detected) {
    // Reference adjacent layers to contextualize what's at stake
    recs.push({
      priority: 'important',
      message: 'No quality monitoring. Your output will drift and you won\'t know until someone complains.',
      action: ctx.type === 'content'
        ? 'Create an evaluation/ directory with: baseline content samples (your "gold standard"), quality rubrics for each content type, and engagement metrics to track. Compare weekly against baselines. Content drift is invisible to the creator but obvious to the audience.'
        : ctx.type === 'support'
        ? 'Create an evaluation/ directory with: benchmark support interactions, resolution quality rubrics, and customer satisfaction tracking. Blind-review a sample of AI responses weekly.'
        : 'Create an evaluation/ directory with benchmark definitions, quality rubrics, and feedback collection. Save "golden" input/output pairs and compare current output against them weekly.',
    });
    return recs;
  }

  // Detected but low score - identify what's thin
  if (score < 50) {
    const found: string[] = [];
    const missing: string[] = [];

    if (hasBenchmarks) found.push('benchmark files');
    if (hasEvalDir) found.push('an evaluation directory');
    if (hasMonitoring) found.push('monitoring files');
    if (hasQuality) found.push('quality assurance files');
    if (hasFeedback) found.push('feedback collection');
    if (hasMetrics) found.push('a metrics directory');

    if (!hasBenchmarks) missing.push('no benchmark definitions');
    if (!hasQuality) missing.push('no quality rubric');
    if (!hasFeedback) missing.push('no feedback loop');
    if (!hasMetrics && !hasMonitoring) missing.push('no metrics or monitoring');

    const foundStr = found.length > 0 ? `You have ${found.join(', ')}` : 'Your evaluation layer exists';
    const missingStr = missing.length > 0 ? ` but ${missing.join(', ')}` : '';

    recs.push({
      priority: 'important',
      message: `${foundStr}${missingStr}. Without all four components, quality monitoring has blind spots.`,
      action: 'Define concrete metrics: accuracy, relevance, consistency, and cost per output. Create baseline benchmarks from your best current outputs. Without numbers, you\'re just hoping quality stays stable.',
    });
  }

  // Drift detection - reference what they have
  if (!hasBenchmarks && !hasQuality) {
    recs.push({
      priority: score < 80 ? 'important' : 'suggestion',
      message: hasEvalDir || hasMonitoring
        ? 'You have evaluation infrastructure but no golden baselines to compare against.'
        : 'No drift detection \u2014 you can\'t measure quality change without a baseline.',
      action: ctx.type === 'agency'
        ? 'Create per-client baselines and compare weekly. If client revision rates increase, that\'s your canary. Client revisions are free evaluation data \u2014 track what they change and why.'
        : 'Save your best current outputs as "golden" samples. Compare current output against them weekly. Flag anything that scores more than 15% below baseline on any dimension.',
    });
  } else if (hasBenchmarks && !hasFeedback) {
    recs.push({
      priority: 'suggestion',
      message: 'You have benchmarks but no feedback loop \u2014 evaluation is a one-way street.',
      action: 'Wire user feedback (corrections, ratings, revision patterns) back into your evaluation pipeline. Benchmarks catch drift against your standards; feedback catches drift against user expectations. You need both.',
    });
  }

  if (!hasMonitoring && !hasMetrics && score >= 30) {
    recs.push({
      priority: 'suggestion',
      message: hasBenchmarks || hasQuality
        ? 'You have quality standards defined but no automated monitoring running them.'
        : 'No monitoring \u2014 evaluation only works if it runs continuously.',
      action: 'Set up automated monitoring that runs your quality checks on a sample of outputs at regular intervals. Manual spot-checks don\'t scale and they\'re the first thing that gets dropped when you\'re busy.',
    });
  }

  if (score >= 70) {
    recs.push({
      priority: 'suggestion',
      message: 'Implement A/B testing for major prompt or skill changes.',
      action: 'Before rolling out changes to prompts, skills, or models, test them against the current version on a representative sample. A change that improves average quality by 5% but degrades edge case handling by 30% is a net negative you\'ll only catch with structured testing.',
    });
  }

  return recs;
}
