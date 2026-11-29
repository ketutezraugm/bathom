# ENDGAME (Phase 11)

All times WIB (KST = WIB + 2 h). Hard deadline **12-03 11:00 WIB**.

## Timeline

| When | Milestone | Buffer / rule |
|---|---|---|
| 11-29 | Build starts (T01, T02, T08, T13 in parallel); T06 deploy + T07 fund (HUMAN) | Vault on mainnet today; no demo slot without it |
| 11-30 12:00 | **M1 demo slice** (T22 smoke green, T50 chart) | If missed by 16:00, drop T42 UI and S-tier immediately |
| 11-30 20:00 | **Core-flow freeze**; DESIGN-PLAYBOOK starts (separate session) | Core-flow change after this: DECISIONS entry + HANDOFF design flag |
| 12-01 12:00 | **HSP live gate (T53)**, ops live (T44-T47), 24 h unattended run starts | If HSP not live: Track 1 submission path stays, HSP shown as code-complete + mock (D-fallback) |
| 12-01 18:00 | S4 open-market go/no-go | Go only if M2b is done except T37-T39, T53 |
| 12-01 evening | Design implemented on core screens | Design pass may not touch logic |
| 12-02 12:00 | **Feature freeze** | Only fixes, design implementation, polish, packaging |
| 12-02 12:00-18:00 | VIDEO-PLAYBOOK; hardening pass (below) | Video uses the recorded-run fallback if live misbehaves |
| 12-02 20:00 | **Draft submission on DoraHacks** (complete, every field) | Then only updates |
| 12-03 08:00 | **Final submission** | 3 h buffer before close |
| 12-04 | Demo selection | Rehearse regardless |
| 12-05 | Demo Day (online slot; KST) | Calendar in both zones |
| 12-06 | Winners; reliability checks end | Hourly smoke until then |

## Competitor re-scans
Two runs via the `schedule` skill, one Sonnet agent each, reporting only what changed since `docs/research/COMPETITORS.md` (new entrants touching LP/market making, HSP payments computed from on-chain data, metering, or HSKSwap depth; status changes of the top 8, e.g. Flow on mainnet) to `docs/research/raw/rescan-<date>.md`:
- **11-30 20:00 WIB** (midpoint) and **12-01 11:00 WIB** (48 h before the deadline).
- Rule: a finding may change our plan only if (a) someone ships the same core (pay-for-metered-depth via HSP), then sharpen the pitch's difference and Q&A, never rebuild; or (b) it reveals a judging or rules fact. Anything else goes into the Q&A sheet only.

## Submission checklist (DoraHacks BUIDL)
- [ ] Name `Bathom`, one-line description, both tracks selected (two-track rule `unverified`: ask)
- [ ] GitHub repo public, MIT LICENSE, README with live link, setup, verify, honest scope, tracks
- [ ] Demo video link (length/host `unverified`), cover/logo images (sizes `unverified`)
- [ ] Live URL (no login), Blockscout links: vault (verified source), a recentre, a reverted out-of-mandate tx, a pause, an arb swap
- [ ] EAS schema UIDs + one MeterHour UID; HSP flow ids + tx hashes (3+); outside-client attestation
- [ ] Roadmap, X @bathomxyz, bathom.xyz
- [ ] Team/contact fields; merchant_name `Bathom` matches HSP attribution

## Rehearsals and backups
- Timed runs of the 120 s PITCH.md script: 12-02 20:00, 12-03 10:00, 12-04 20:00, 12-05 before the slot (3 runs each, record the last).
- Backups: the video, 20-40 s clips per flow (LAUNCH 2.1), screenshots of every hero state, `?demo=1` offline replay, a local build that runs against recorded data.

## Hardening pass (12-02 12:00-18:00)
- [ ] `security-review` and `/code-review` on everything since the first commit
- [ ] Abuse test of the public URL: chat rate limits and spend cap, prompt-injection cases from the eval, oversize inputs, API route flooding
- [ ] Rotate any key that ever appeared in a log, commit or screenshot
- [ ] Re-verify PRD section 13 reliability list (Render paid, VPS up, Supabase active, Claude key cap, RPC fallback, gas > 7 days, HSP status)
- [ ] Final repo cleanup: no stray files, spikes kept as labelled reference, README setup on a clean clone
