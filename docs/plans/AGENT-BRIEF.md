# Implementer brief (prepend to every subagent prompt; the lead adds the task section)

## Rules for every implementer (read before anything else)
- Worktree: `C:/Code/Hackatons/bathom-wt/<ID>` (Git Bash: `/c/Code/Hackatons/bathom-wt/<ID>`), already on branch `task/<ID>` (the lead creates it with `git worktree add -b task/<ID> ../bathom-wt/<ID> main`). Every command `cd`s there first; every file you write is under it. Never touch `C:/Code/Hackatons/HSK Chain Horizon Hackathon` (the lead's checkout) or another worktree.
- First run `npm ci` at the worktree root (npm workspaces monorepo; root deps are already pinned: viem 2.58.8, zod 4.6.7, vitest 5.1.2, typescript 6.0.3, tsx, @supabase/supabase-js, eas-sdk, MCP sdk, anthropic sdk, @sentry/node; hardhat 2.30.0 in packages/contracts).
- Read `CLAUDE.md` (quality bar, hard rules) and your section in `docs/plans/IMPLEMENTATION.md` (plus Global Constraints and Review Focus). Read the ARCHITECTURE sections your task names. `docs/DECISIONS.md` D21-D22 are new: vault view is `referencePrice()`, `rebalance` has a trailing `bytes32 reasonHash`.
- Touch only the files your task owns. Do not edit any dependency list (root `package.json`) except creating your own new package's `package.json` if the task owns it. If a dependency is missing, say so in your report instead of installing it.
- TypeScript: strict; module resolution `bundler`; import from other packages as `@bathom/shared` / `@bathom/meter`; inside a package use relative imports without extensions. zod at every trust boundary.
- Shortest code that works, one engineer's voice, comments say why in one line, no dead code, no interface with one implementation unless the plan names it.
- Full TDD for money, security and parser logic: write the failing test, run it, see it fail, then implement.
- Before reporting: `npm run lint && npm run typecheck` at the worktree root must pass with zero warnings (run `npx prettier --write <your files>` if formatting fails), plus your task's done-command.
- Read-only RPC calls to `https://mainnet.hsk.xyz` are fine. Never send a transaction to a live network, never deploy, never use a private key.
- Commit on your branch in small commits with plain human messages. NO co-author lines, NO AI attribution of any kind. Do not push. Do not commit lockfile changes.
- Report back concisely: commit hashes, files, the done-command output pasted, any deviation from the plan with its reason, and any fact later tasks must know (names, signatures, measured numbers).
