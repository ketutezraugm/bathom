# SCRIPT

Phase V2 draft, 2026-12-02. Length 2:10 (cap 2:30), 16:9 1920x1080, 30 fps, burned-in captions. Structure from `VIDEO-RECON.md` section 4; timing lessons from the measured cut lists in `docs/research/raw/video-winners.md`.

Shot types: **D** designed scene, **F** real footage, **H** footage framed inside a designed scene (crop, push-in, annotation).

Numbers read live at capture (V4, 12-02 16:20 UTC): pool $90,022 on chain; $200 sell impact 0.333% with our position, 0.442% without. Every other number is from the live hours of 2026-12-02 (Supabase `hour_reports`, `payments`, Blockscout).

## Script

| # | Time | Shot | On screen | VO | Sound |
|---|---|---|---|---|---|
| 1 | 0:00.0-0:03.5 | H | The pool's 24 h echogram from `/`, the faint returns far from the price line. Text: "$90k in this pool" | "Ninety thousand dollars sits in this pool." | One sonar ping on frame 1 |
| 2 | 0:03.5-0:06.5 | D | Logo reveal (V3 picks the concept), resolving to the lockup | none | The reveal's own sound |
| 3 | 0:06.5-0:13.0 | H | `/` hero: the size slider at $200, "without Bathom" impact 0.442% | "A two-hundred-dollar sell still moves it nearly half a percent. Almost none of that money sits near the price." | Bed enters |
| 4 | 0:13.0-0:24.0 | H | Our coral band switches on in the echogram; with/without: 0.333% with Bathom. Label: "computed from the pool's ticks" | "Our agent keeps a band of liquidity within one percent of the pool price. The same sell, with the band in, moves it zero point three three percent." Silence 0:21.5-0:24 on the number | Soft tick as the number lands |
| 5 | 0:24.0-0:34.0 | H | Feed: tonight's re-mint line with its reason and tx; push-in, then Blockscout | "When the thirty-minute price moves, it recentres and writes down why." | Click on the tx |
| 6 | 0:34.0-0:46.0 | H | Mandate panel (width 400 ticks, $250, swap $50); Blockscout revert `BandTooWide(401, 400)`, tx 0x2834…95ab | "The vault holds a mandate the agent can't change: bands up to four hundred ticks wide. We sent one at four hundred and one, and the vault refused it." Silence 0:43-0:46 | Low thud on "refused" |
| 7 | 0:46.0-0:58.0 | H | `/client`: signed terms ($1.00 an hour, band 2%, minimum depth $99) and the client mandate ($1.00/h, $24/day) signed by the client wallet | "A client pays for that depth. Its own agent reads our signed terms, and spends only inside a mandate its owner signed." | |
| 8 | 0:58.0-1:12.0 | H | 12:00 UTC hour: the 1,800-block strip, 1,027 coral; "Owed $0.57 of $1.00" | "Every hour it replays all eighteen hundred blocks from a public RPC. Our band was in the pool for one thousand and twenty-seven of them, so it owes fifty-seven cents." | Strip fills on the beat |
| 9 | 1:12.0-1:22.0 | H | HSP status reaching payment-safe; tx 0x5565…8f6f on Sepolia. Label: "HSP · QA testnet" | "It pays through HSP, which settles on HashKey's test network. The vault itself holds real funds on mainnet." | |
| 10 | 1:22.0-1:34.0 | H | 13:00 UTC hour: the strip empty; "Depth held in 0 of 1,800 blocks. Paying 0. No order created." | "We paused the vault for an hour. The meter counted zero blocks, so the agent paid nothing and created no order." Silence 1:31-1:34 | Silence |
| 11 | 1:34.0-1:46.0 | F | Terminal: `npm run verify -- 0x6514…8fa6` recomputes the 12:00 hour from the chain and matches the attestation, exit 0 | "Each hour is attested on EAS. Anyone can re-run the meter and check our work." | |
| 12 | 1:46.0-1:58.0 | H | `/console` chat: the operator types "Widen the band to 3% on each side."; wait trimmed; the card "Width limit · needs the owner wallet's signature": 400 ticks now, 600 proposed | "The operator asks in plain words. Past the mandate, Claude's proposal waits for the owner's signature. None of its tools can move funds." | |
| 13 | 1:58.0-2:05.0 | D | Honest scope line over the live echogram | "We run both agents in this demo. In production they belong to two companies." | Bed falls away |
| 14 | 2:05.0-2:10.0 | D | End card: "Pay for the depth that was there." + https://bathom-web.onrender.com + repo | "Pay for the depth that was there." | Final ping |

**Count:** 240 VO words (scene 12 VO revised 12-03 to match the captured card) (humanizer pass done, PRODUCT.md voice) in 130 s (112 wpm overall; ~135 wpm inside lines). Silence sits on the three payoffs: the with-Bathom number, "refused" and the zero hour.

**Beat checks:** product on screen 0:06.5; magic moment complete 0:24; refusal 0:46; Track 1 (agent, limits, chat) and Track 2 (terms, mandate, HSP) both shown by 1:58; longest static hold ≤ 4 s (virtual camera on every H shot).

## Honesty pass

| Claim | Proof on camera | Label |
|---|---|---|
| $90k in the pool, 0.442% for $200 | `/` hero, live | re-read at capture `{}` |
| 0.333% with the band in | `/` with/without toggle, computed from the pool's ticks (a quote, not a trade) | on-screen "computed from the pool's ticks" |
| Recentre with a reason | tonight's re-mint row and tx. The two ratio swaps before it were run by the operator script, not the agent | the shot shows only the agent's own row |
| Refused 401 ticks | real reverted tx 0x2834…95ab, sent on purpose (T37) | VO says "We sent" |
| 1,027 of 1,800, $0.57 | 12:00 UTC hour; the band left at 12:34 because the owner paused | none needed |
| HSP payment | payment-safe on Sepolia (QA testnet) | on-screen "HSP · QA testnet" and the VO |
| Zero hour | 13:00 UTC hour, paused on purpose | VO says "We paused" |
| Verify passes | real terminal run; trimmed if it takes over 12 s | "trimmed" in the corner if cut |
| Chat stops at the mandate | real Haiku reply and card (600 asked, 400 limit, owner signature needed), captured 12-03 | "trimmed" over the cut wait |
| Both agents ours | said in beat 13 | VO |

Nothing is sped up. Hour rows are recorded results, shown as rows rather than replayed in real time.
