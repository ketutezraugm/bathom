# Bathom

Hackathon entry (HSK Chain Horizon, Seoul; solo; deadline 2026-12-03 11:00 WIB). A market-making agent keeps concentrated liquidity on HSKSwap WBTC/USDT inside an on-chain mandate vault; a client payment agent meters that liquidity block by block from the pool and pays through HSP only for blocks it was there, attesting each hour on EAS.

## Start here
- Resuming work: `docs/HANDOFF.md` (state, next steps, your track's section). Edit only your track's section.
- Building a task: `docs/plans/IMPLEMENTATION.md` (task, owned files, done-command), then tick it in `docs/PROGRESS.md`.
- What and why: `docs/PRD.md` (flows, acceptance criteria), `docs/ARCHITECTURE.md` (contracts, schemas, data model), `docs/DECISIONS.md` (ADRs; add one for any change to a decision or a core flow).
- Measured facts and their sources: `docs/research/SPIKES.md`, `docs/ASSUMPTIONS.md`. Product voice and copy: `docs/PRODUCT.md`.
- Design runs from `docs/DESIGN-PLAYBOOK.md` at the core-flow freeze (2026-11-30 20:00 WIB); the demo video from `docs/VIDEO-PLAYBOOK.md` once the designed demo slice works.

## Hard rules
- Commits, PRs, README and comments are authored by the human only: no co-author lines, no AI attribution.
- UI follows the Echogram design (`docs/IDENTITY.md`, `apps/web/DESIGN.md`, canvas sources in `docs/design/canvas/`). Claude Code implements designs; it does not invent visuals. All visual assets are original: no icon, illustration or animation libraries.
- Real funds on mainnet 177. Any step that deploys, funds, mints, registers schemas or sends a deliberate revert waits for the owner's explicit yes (`HUMAN-CONFIRM` in the plan). The owner key lives only in a browser wallet; operator and payer keys come from env and are different addresses.
- The LLM (`claude-haiku-5-5`, D29) reads state and proposes changes; no tool it can call signs or moves funds.
- Copy: plain, numerate, limits before results. No profit or APY claims.
- Every unverified claim in docs or UI is marked `unverified` until checked.

## Code quality bar
Judges read the repo. Every change meets this before it counts as done.
- **Style:** one experienced engineer's voice: consistent names, small focused modules, the shortest code that works. One implementation means no interface; one caller means no helper file. Comments say why, in one line. Delete dead code instead of commenting it out.
- **Types and lint:** TypeScript `strict`, eslint + prettier, zero warnings; CI fails on any.
- **Trust boundaries:** validate with zod at every input (HTTP routes, terms JSON, HSP responses, LLM tool calls, env). Errors propagate with context; a catch either handles the case or rethrows.
- **Tests:** full TDD for money, security and parser logic (vault mandate, meter math, payment mandate check, terms signature, journal/resume, chat clamp). One meaningful runnable check for other non-trivial logic; none for trivial edits. One Playwright e2e of the public happy path, run in CI on every PR and against the live URL after each deploy; a scheduled smoke test hits production daily, hourly 12-03 to 12-06. The chat eval (`npm run eval`) runs in CI when a prompt, tool or model changes and fails below 22/25 or on any cap breach.
- **Security:** no secrets in the repo (`.env.example` only); least-privilege keys; RLS on every Supabase table; rate limits and spend caps on public endpoints and the Claude key.
- **Repo:** one-command local setup (`npm install && npm run setup`) verified on a clean checkout; migrations in `supabase/migrations`; exact-pinned dependencies with the lockfile; MIT LICENSE; small human commits through the build; a tidy root.
- **Design rules:** every color, font, size, spacing, radius, border and duration comes from `apps/web/styles/tokens.css` (`npm run check:tokens` fails on raw hex or px elsewhere; breakpoints in `em`). Coral (`--color-primary`) means our band, our liquidity and the primary action, nothing else. Motion uses only `--duration-*` and `--ease-*`, animates only transform and opacity, and shows the end state under reduced motion; the hour-close echogram brightening is the one signature motion. Shared controls live in `components/ui.module.css`; icons only through `<Icon name>`; assets only in `apps/web/assets/` with a source note. Design bans: `docs/DESIGN-PLAYBOOK.md` section 4.
- **Interaction basics:** every interactive element has focus-visible, disabled and loading states, feedback within 100 ms, and skeletons for loading.
- **Done means shown:** run the task's done-command and paste the output before ticking PROGRESS.md.

## Subagents
Every Agent call sets `model` and `effort`: Haiku/low for fetch and extract, Sonnet/medium for implementation and drafts, Opus only as reviewer. Implementers work in a git worktree on branch `task/<ID>` and touch only the files their task owns.

## Run, test, deploy
Commands live in the root `package.json` scripts (created by T01) and `render.yaml` (T44). Fork tests need `FORK_BLOCK` pinned. Spike code in `spikes/` is reference only; port it, never import it.
