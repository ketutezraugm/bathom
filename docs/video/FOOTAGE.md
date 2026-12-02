# FOOTAGE

Phase V4, captured 2026-12-02 15:5x-16:3x UTC from the live site (https://bathom-web.onrender.com) and the public explorers. All clips are H.264 at constant 30 fps, 1920x1080, built from Chrome's 2x screencast (3840x2160 JPEG frames, Lanczos down to 1080p). Playwright's own recorder measured 25 fps VP9 at 1.7 Mbit/s with soft text, so it was not used (`video/capture/probe.mjs`).

Re-take any shot: `node --env-file=.env video/capture/shots.mjs <s01..s12>` (`video/capture/shots.mjs`, recorder `video/capture/rec.mjs`). Action logs: `video/capture/<shot>.actions.json` (t in seconds from the clip's first frame, x/y in 1920x1080 px, event: move, click, drag, send, cut, loaded, trim, exit). The designed cursor and click marks follow these; no system cursor is in the footage. Contact sheets (1 frame per second): `video/capture/sheets/`.

| Clip | Duration (s) | Events (s) |
|---|---|---|
| `s01-trace.mp4` | 7.000 | none (hold) |
| `s03-hero.mp4` | 9.700 | click 2.2, drag 3.6 |
| `s04-band.mp4` | 11.267 | click 1.9, click 5.2 |
| `s05-recentre.mp4` | 26.033 | click 5.2, cut 5.3, loaded 21.0 |
| `s06-refusal.mp4` | 29.567 | cut 6.5, loaded 22.5, click 24.4 |
| `s07-client.mp4` | 12.533 | none (hold) |
| `s08-hour.mp4` | 10.500 | none (hold) |
| `s09-hsp.mp4` | 31.567 | cut 5.0, loaded 26.0 |
| `s10-zero.mp4` | 10.467 | none (hold) |
| `s11-verify.mp4` | 12.400 | trim 96.8 s 4.5, exit 0 6.4 |
| `s12-chat.mp4` | 18.867 | click 2.2, send 4.9, loaded 11.9 |

## Notes per shot

- **Live numbers read at capture:** $200 sell impact **0.333% with our position, 0.442% without** (a 25% cut). This replaces `{X}%` in SCRIPT.md scene 4, and `{0.45%}` becomes 0.442%. Position $60,286-$61,381 (tokenId 39).
- **s01, s07, s08, s10:** few unique frames because the page is idle; motion comes from the virtual camera and the cursor in the edit.
- **s05, s06, s09:** the take includes the explorer page loading. Use footage from the `loaded` mark on; cut from the app at the `cut` mark.
- **Explorer ads:** Blockscout shows a third-party ad ("Sponsored", a gambling ad on 12-02). The capture hides only that label and its cell (`noAds` in shots.mjs), which leaves a blank row. No transaction data is changed or hidden. In s05 the hide lands at 21.367 s, so the ad shows from `loaded` (21.0) until then: start s05's explorer part at 21.4 or later.
- **s06:** the revert reason is opened on camera ("Show revert reason" click): `BandTooWide(widthTicks 401, maxTicks 400)`.
- **s08, s10:** the `/client` payments table rows (12:00 "Paid 0.57 USDC", 13:00 "Nothing owed"). The storyboard draws these rows with the block strip from the recorded hour; these clips are the real-UI backup.
- **s09:** `/client` row 12:00, then the HSP payment on Sepolia Blockscout: Success, `transferWithAuthorization`, 0.57067 USDC (HSP QA testnet).
- **s11:** a replay of a real `npm run verify -- 0x6514…8fa6` run (12:00 UTC hour; log `video/capture/s11-verify.log.json`). The run took **96.7 s** and exited 0. The wait is cut at the `trim` mark, so scene 11 must show "trimmed" (VIDEO-BRIEF section 7). The text is the run's real output; only the 97 s wait is removed.
- **s12 (12-03 ~00:2x WIB):** asks "Widen the band to 3% on each side." (600 ticks). The reply lands at `loaded` 11.9; 4.9-11.9 is the waiting skeleton, so the edit cuts it and shows "trimmed" (as s11). Card: "Width limit · Mandate change · needs the owner wallet's signature", Current 400 ticks, Proposed 600 ticks, "The agent can't widen past 400 ticks until the transaction lands." The first take asked for 6% (1,200 ticks): that hit the code's fixed 1,000-tick ceiling before the mandate, with no card, so it is not the clamp story (kept as `video/capture/raw/s12-chat-6pct.mp4`). Known flaw: Haiku's text shows raw markdown (`**Current band:**`, " - " bullets) because the chat renders plain text; frame on the card, not the paragraph.
- **s04:** the echogram shows both real band periods: the first position (09:40-12:34 UTC) and tonight's re-mint at the right edge.
