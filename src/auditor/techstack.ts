import { readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { colors } from '../core/colors.js';

export interface TechStack {
  runtime: string;
  framework: string | null;
  language: string;
  database: string | null;
  hosting: string | null;
  packageManager: string;
  detected: string[];
}

export interface TechRecommendation {
  category: string;
  message: string;
  action: string;
}

async function readFileIfExists(path: string): Promise<string | null> {
  try { return await readFile(path, 'utf-8'); } catch { return null; }
}

async function exists(path: string): Promise<boolean> {
  try { await stat(path); return true; } catch { return false; }
}

export async function detectTechStack(dir: string): Promise<TechStack> {
  const detected: string[] = [];
  let runtime = 'unknown';
  let framework: string | null = null;
  let language = 'unknown';
  let database: string | null = null;
  let hosting: string | null = null;
  let packageManager = 'npm';

  // Package manager
  if (await exists(join(dir, 'pnpm-lock.yaml'))) { packageManager = 'pnpm'; detected.push('pnpm'); }
  else if (await exists(join(dir, 'yarn.lock'))) { packageManager = 'yarn'; detected.push('yarn'); }
  else if (await exists(join(dir, 'bun.lockb'))) { packageManager = 'bun'; detected.push('bun'); }
  else if (await exists(join(dir, 'package-lock.json'))) { packageManager = 'npm'; detected.push('npm'); }

  // Node/Python/Go detection
  const pkgJson = await readFileIfExists(join(dir, 'package.json'));
  const requirementsTxt = await exists(join(dir, 'requirements.txt'));
  const pyprojectToml = await exists(join(dir, 'pyproject.toml'));
  const goMod = await exists(join(dir, 'go.mod'));
  const cargoToml = await exists(join(dir, 'Cargo.toml'));

  if (pkgJson) {
    runtime = 'node';
    detected.push('Node.js');

    const pkg = JSON.parse(pkgJson);
    const allDeps = { ...pkg.dependencies, ...pkg.devDependencies };

    // Language
    if (allDeps['typescript'] || await exists(join(dir, 'tsconfig.json'))) {
      language = 'typescript';
      detected.push('TypeScript');
    } else {
      language = 'javascript';
      detected.push('JavaScript');
    }

    // Framework detection
    if (allDeps['next']) { framework = 'nextjs'; detected.push('Next.js'); }
    else if (allDeps['expo'] || allDeps['expo-router']) { framework = 'expo'; detected.push('Expo'); }
    else if (allDeps['react']) { framework = 'react'; detected.push('React'); }
    else if (allDeps['vue']) { framework = 'vue'; detected.push('Vue'); }
    else if (allDeps['svelte'] || allDeps['@sveltejs/kit']) { framework = 'svelte'; detected.push('Svelte'); }
    else if (allDeps['express']) { framework = 'express'; detected.push('Express'); }
    else if (allDeps['fastify']) { framework = 'fastify'; detected.push('Fastify'); }
    else if (allDeps['hono']) { framework = 'hono'; detected.push('Hono'); }
    else if (allDeps['nuxt']) { framework = 'nuxt'; detected.push('Nuxt'); }

    // Database
    if (allDeps['@supabase/supabase-js']) { database = 'supabase'; detected.push('Supabase'); }
    else if (allDeps['prisma'] || allDeps['@prisma/client']) { database = 'prisma'; detected.push('Prisma'); }
    else if (allDeps['drizzle-orm']) { database = 'drizzle'; detected.push('Drizzle'); }
    else if (allDeps['mongoose']) { database = 'mongodb'; detected.push('MongoDB'); }
    else if (allDeps['pg'] || allDeps['postgres']) { database = 'postgres'; detected.push('PostgreSQL'); }
    else if (allDeps['better-sqlite3'] || allDeps['sql.js']) { database = 'sqlite'; detected.push('SQLite'); }
    else if (allDeps['redis'] || allDeps['ioredis']) { database = 'redis'; detected.push('Redis'); }

    // Hosting
    if (allDeps['@vercel/node'] || await exists(join(dir, 'vercel.json'))) { hosting = 'vercel'; detected.push('Vercel'); }
    else if (await exists(join(dir, 'fly.toml'))) { hosting = 'fly'; detected.push('Fly.io'); }
    else if (await exists(join(dir, 'railway.json')) || await exists(join(dir, 'railway.toml'))) { hosting = 'railway'; detected.push('Railway'); }
    else if (await exists(join(dir, 'Dockerfile'))) { hosting = 'docker'; detected.push('Docker'); }
    else if (await exists(join(dir, 'render.yaml'))) { hosting = 'render'; detected.push('Render'); }

    // AI SDKs
    if (allDeps['@anthropic-ai/sdk']) detected.push('Anthropic SDK');
    if (allDeps['openai']) detected.push('OpenAI SDK');
    if (allDeps['@google/generative-ai']) detected.push('Google AI SDK');
    if (allDeps['langchain'] || allDeps['@langchain/core']) detected.push('LangChain');
    if (allDeps['ai'] || allDeps['@ai-sdk/anthropic']) detected.push('Vercel AI SDK');

    // Auth
    if (allDeps['next-auth'] || allDeps['@auth/core']) detected.push('Auth.js');
    if (allDeps['@clerk/nextjs'] || allDeps['@clerk/clerk-sdk-node']) detected.push('Clerk');
    if (allDeps['lucia']) detected.push('Lucia Auth');

    // Payments
    if (allDeps['stripe']) detected.push('Stripe');
  } else if (requirementsTxt || pyprojectToml) {
    runtime = 'python';
    language = 'python';
    detected.push('Python');
  } else if (goMod) {
    runtime = 'go';
    language = 'go';
    detected.push('Go');
  } else if (cargoToml) {
    runtime = 'rust';
    language = 'rust';
    detected.push('Rust');
  }

  // Claude Code detection (works even without package.json)
  if (await exists(join(dir, '.claude'))) {
    if (!detected.includes('Claude Code')) detected.push('Claude Code');
  }
  if (await exists(join(dir, 'CLAUDE.md'))) {
    if (!detected.includes('Claude Code')) detected.push('Claude Code');
  }
  if (await exists(join(dir, '.mcp.json'))) {
    if (!detected.includes('MCP')) detected.push('MCP');
  }

  return { runtime, framework, language, database, hosting, packageManager, detected };
}

export function getTechRecommendations(stack: TechStack): TechRecommendation[] {
  const recs: TechRecommendation[] = [];

  // Framework-specific security recommendations
  if (stack.framework === 'nextjs') {
    recs.push({
      category: 'Security',
      message: 'Next.js detected — use Server Actions with \'use server\' directive for mutations',
      action: 'Never expose API keys via NEXT_PUBLIC_ prefixed variables',
    });
    recs.push({
      category: 'Security',
      message: 'Add middleware.ts for route protection',
      action: 'Create middleware.ts to protect API routes and server actions',
    });
  }

  if (stack.framework === 'express' || stack.framework === 'fastify' || stack.framework === 'hono') {
    recs.push({
      category: 'Security',
      message: `${stack.framework} API detected — validate all inputs server-side`,
      action: 'Use Zod or similar for request body/params validation on every route',
    });
  }

  // Database recommendations
  if (stack.database) {
    recs.push({
      category: 'Security',
      message: `${stack.database} detected — use parameterized queries only`,
      action: 'Never concatenate user input into SQL strings. Use your ORM\'s built-in parameterization.',
    });
    recs.push({
      category: 'Tools',
      message: `Consider adding a database MCP server for AI-powered queries`,
      action: 'Add @anthropic/mcp-postgres (or equivalent) to .mcp.json for AI database access with read-only permissions',
    });
  }

  // Payments
  if (stack.detected.includes('Stripe')) {
    recs.push({
      category: 'Security',
      message: 'Stripe detected — verify webhook signatures on every endpoint',
      action: 'Use stripe.webhooks.constructEvent() to verify webhook signatures. Validate amounts server-side.',
    });
    recs.push({
      category: 'Governance',
      message: 'Payment processing detected — add approval rules for financial actions',
      action: 'Configure governance/approval-rules.json to require human approval for refunds and high-value transactions',
    });
  }

  // Auth recommendations
  if (stack.detected.includes('Auth.js') || stack.detected.includes('Clerk') || stack.detected.includes('Lucia Auth')) {
    recs.push({
      category: 'Security',
      message: 'Auth library detected — verify auth on server-side for every protected action',
      action: 'Never trust client-side auth state. Check session/token server-side before AI tool access.',
    });
  }

  // AI SDK recommendations
  if (stack.detected.includes('LangChain')) {
    recs.push({
      category: 'Model',
      message: 'LangChain detected — consider using provider SDKs directly for better control',
      action: 'Direct SDK calls give you more control over token usage, error handling, and cost tracking',
    });
  }

  // Docker/deployment
  if (stack.detected.includes('Docker')) {
    recs.push({
      category: 'Security',
      message: 'Docker detected — run AI agents in isolated containers',
      action: 'Use separate containers for agent execution to sandbox file system and network access',
    });
  }

  return recs;
}

export function formatTechStack(stack: TechStack, recs: TechRecommendation[]): string {
  if (stack.detected.length === 0) return '';

  const c = colors;
  const lines: string[] = [];

  lines.push('');
  lines.push(c.bold('  TECH STACK'));
  lines.push(c.dim('  ' + '\u2500'.repeat(40)));
  lines.push('');
  lines.push(`  ${c.white('Detected:')} ${stack.detected.join(c.dim(' \u00B7 '))}`);
  lines.push('');

  if (recs.length > 0) {
    lines.push(c.bold('  STACK-SPECIFIC RECOMMENDATIONS'));
    lines.push(c.dim('  ' + '\u2500'.repeat(40)));
    lines.push('');

    for (const rec of recs) {
      const catColor = rec.category === 'Security' ? c.red : rec.category === 'Governance' ? c.yellow : c.cyan;
      lines.push(`  ${catColor(`[${rec.category}]`)} ${c.white(rec.message)}`);
      lines.push(c.dim(`    ${rec.action}`));
      lines.push('');
    }
  }

  return lines.join('\n');
}
