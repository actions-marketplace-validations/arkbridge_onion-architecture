import { multiSelect, heading } from '../interactive/prompt.js';
import type { LayerGenerator, GeneratedFile, GeneratorContext } from './types.js';

const TOOL_OPTIONS = [
  'File System (read/write local files)',
  'Web Browsing (fetch URLs, scrape)',
  'Database (SQL queries)',
  'Email (send/receive)',
  'CRM (Salesforce, HubSpot, etc.)',
  'Project Management (Linear, Jira, etc.)',
  'Slack / Messaging',
  'Calendar',
  'Analytics (GA4, Mixpanel, etc.)',
  'Payment (Stripe, etc.)',
  'Custom API',
];

const MCP_SERVERS: Record<string, { command: string; args: string[]; pkg: string }> = {
  'File System (read/write local files)': { command: 'npx', args: ['-y', '@anthropic/mcp-filesystem'], pkg: '@anthropic/mcp-filesystem' },
  'Web Browsing (fetch URLs, scrape)': { command: 'npx', args: ['-y', '@anthropic/mcp-fetch'], pkg: '@anthropic/mcp-fetch' },
  'Database (SQL queries)': { command: 'npx', args: ['-y', '@anthropic/mcp-postgres'], pkg: '@anthropic/mcp-postgres' },
  'Slack / Messaging': { command: 'npx', args: ['-y', '@anthropic/mcp-slack'], pkg: '@anthropic/mcp-slack' },
};

export const toolsGenerator: LayerGenerator = {
  name: 'Tools',
  number: 4,

  async interview(ctx) {
    heading('Layer 4: Tools — Giving the AI hands');

    const integrations = await multiSelect(
      'What external systems does the AI need to access?',
      TOOL_OPTIONS,
      [0],
    );
    ctx.config.layers.tools.integrations = integrations;

    const mcpServers: Record<string, { command: string; args: string[] }> = {};
    for (const integration of integrations) {
      const server = MCP_SERVERS[integration];
      if (server) {
        const slug = integration.split('(')[0].trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
        mcpServers[slug] = { command: server.command, args: server.args };
      }
    }
    ctx.config.layers.tools.mcpServers = mcpServers;
  },

  generate(ctx): GeneratedFile[] {
    const t = ctx.config.layers.tools;
    const files: GeneratedFile[] = [];

    // .mcp.json
    const mcpConfig: Record<string, unknown> = { mcpServers: {} };
    const servers = mcpConfig.mcpServers as Record<string, unknown>;

    for (const [name, config] of Object.entries(t.mcpServers)) {
      servers[name] = {
        command: config.command,
        args: config.args,
        env: {},
      };
    }

    // Add placeholder entries for integrations without known MCP servers
    for (const integration of t.integrations) {
      const slug = integration.split('(')[0].trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
      if (!servers[slug]) {
        servers[slug] = {
          command: 'npx',
          args: ['-y', `@your-org/mcp-${slug}`],
          env: {},
          _comment: `TODO: Configure MCP server for ${integration}`,
        };
      }
    }

    files.push({
      path: '.mcp.json',
      description: 'MCP server configuration',
      content: JSON.stringify(mcpConfig, null, 2) + '\n',
    });

    files.push({
      path: 'tools/README.md',
      description: 'Tools layer guide',
      content: `# Tools Layer

Connections that give the AI system the ability to act, not just think.

## Configured Integrations

${t.integrations.map(i => `- **${i}**`).join('\n')}

## MCP Servers

Configured in \`.mcp.json\`. Each server gives the AI access to a specific external system.

| Server | Status |
|--------|--------|
${Object.keys(t.mcpServers).map(s => `| ${s} | Configured |`).join('\n')}

## Adding Tools

1. Find or build an MCP server for the integration
2. Add it to \`.mcp.json\`
3. Define permission scoping in the security layer
4. Test in a sandboxed environment first

## Security Warning

Every tool you add is an attack surface. Before connecting a tool to production:

- [ ] Scope permissions to minimum required
- [ ] Add to security scanning
- [ ] Configure in sandbox first
- [ ] Document what the tool can access
- [ ] Set up audit logging for tool actions

See Layer 6 (Security) for enforcement.
`,
    });

    return files;
  },
};
