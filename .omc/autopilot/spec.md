# Onion Architecture v2 — Specification

## Vision

Make onion-architecture the **autoresearch of AI deployment architecture** — a minimal, constrained, measurable tool that gives AI systems a single fitness signal for production readiness, and lets agents autonomously improve their own architecture.

## Inspiration Sources

### From Karpathy's autoresearch
- **Three-layer separation**: immutable eval harness / mutable target / human instruction layer
- **Single measurable fitness signal**: one number, lower/higher is better, no ambiguity
- **Fixed time budget per iteration**: makes all experiments comparable
- **Git as audit trail**: every improvement is a commit, every discard is a reset
- **Anti-reward-hacking**: evaluation logic is pinned, agent can't redefine "good"
- **Minimal footprint**: 630 lines, one dependency, runs anywhere
- **Real results, not demos**: posted actual measurable improvement with git history

### From Paperclip
- **Five-question dashboard**: what's running, who owns it, why, cost, what needs approval
- **Progressive detail layers**: summary → steps → raw logs (three depths)
- **Immutable activity log**: every mutation logged
- **State machines for lifecycle**: well-defined status transitions
- **Heartbeat system**: agents resume across restarts, ongoing monitoring
- **Company portability**: templates with secret scrubbing on export

## V2 Feature Set (Prioritized)

### Tier 1: Core (Must Ship)

1. **Weighted Scoring System** — Model worth 2x, Security worth 1.5x when Tools present. Gameable empty-directory scores eliminated via content-awareness.

2. **Content-Aware Detection** — Don't just check file existence. Read files, check for placeholders, verify minimum viable content. Empty `skills/` dir = 0 points.

3. **Cross-Layer Consistency Validation** — Config says 3 agents → verify 3 dirs. CLAUDE.md references skills → verify skill files exist. Catches drift.

4. **Framework-Agnostic Detection** — Support LangChain, CrewAI, AutoGen, OpenAI Assistants, Semantic Kernel. Not just Claude/MCP patterns.

5. **GOAL.md Integration** — Generate a `GOAL.md` for any project so agents can autonomously improve their onion score. The tool becomes the fitness function.

6. **Watch Mode** — `onion-check --watch` re-scans on file changes, shows live score. Makes it a development companion, not a one-time check.

7. **MCP Server** — Expose scan/audit/fix as MCP tools. Meta-recursive: AI systems diagnose and fix their own architecture. The marketing writes itself.

### Tier 2: Impact (Adoption Accelerators)

8. **Interactive TUI Upgrade** — Replace readline with @clack/prompts. Arrow keys, validation, visual polish matching create-next-app quality.

9. **Remediation Recipes** — For each gap, provide exact file contents to copy-paste. One command per fix. `onion-check --fix security` generates the actual security scan script.

10. **AI-Powered Deep Audit** — `onion-check --deep` uses Claude API to semantically analyze skill quality, CLAUDE.md completeness, security rule coverage. The "holy shit" moment.

11. **Git-Aware Diff** — `onion-check --diff main` shows score changes between branches. CI integration that comments on PRs with score delta.

12. **Programmatic API** — `import { scan, audit } from 'onion-architecture'` returns typed objects, zero console side effects. Enables ecosystem.

### Tier 3: Viral (Network Effects)

13. **Leaderboard API** — Opt-in public registry. Dynamic badge generation. "Onion Score: 7/8" badges in READMEs.

14. **SkillStack Integration** — When skill gaps detected, show matching SkillStack marketplace skills with install instructions.

15. **VS Code Extension** — Sidebar with live onion score, inline annotations on files needing improvement.

## Technical Constraints

- Zero or minimal new dependencies (preserve the one-dep advantage)
- Node 18+ compatibility
- Full Windows support (no bash-only scripts)
- Scan completes in <2s on 5,000-file projects
- All features work headless (CI-first with --json and --quiet)
- Backward compatible with v1 onion.config.json
