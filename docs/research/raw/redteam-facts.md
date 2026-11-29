# Red-team facts (verified 2026-11-29)

## 1. DoraHacks BUIDL submission (HSK Chain Horizon Seoul)

- Submission flow: account required; "Create new BUIDL" form; include http/https URLs for demo, demo link, social; GitHub repo link must be on the BUIDL page; pick track, answer organizer questions; "Submit for review". Organizer must approve before the BUIDL appears in the gallery. Edits allowed after submit until deadline. verified (https://dorahacks.io/hackathon/shehacks-9/submission-guide-, generic DoraHacks guide; event page https://dorahacks.io/hackathon/hskchainseoul)
- Deadline shown on event page: 2026/12/02 23:00 (UTC-5). verified (https://dorahacks.io/hackathon/hskchainseoul)
- Cover/logo image sizes: unverified (no HSK-specific or current DoraHacks spec found; a generic banner spec of 2400x1200, 2 MB exists for hackathon banners, not BUIDL covers).
- Demo video host and length limits: unverified (not found in docs).
- Multiple tracks for one BUIDL: unverified (guide says "choose the track you want to join" and "Manage Submission" per track/bounty; no explicit multi-track rule).

## 2. Render

- (a) Static outbound IPs: default outbound ranges are shared per region; dedicated IPs need Pro workspace or higher, $100/month per IP set, any service type except static sites. verified (https://render.com/docs/dedicated-ips, https://render.com/pricing, https://render.com/docs/outbound-ip-addresses)
- (b) Cheapest always-on web service and background worker: "Less than 1 CPU" at $7/month (512 MB). Same table covers services and workers. verified (https://render.com/pricing)
- (c) Free web service spins down after 15 minutes without inbound traffic; spin-up about one minute. Free background workers are not in the free list (free covers web services, Postgres, Key Value). verified (https://render.com/docs/free)

## 3. Supabase

- Free project pauses after 1 week of inactivity. Docs say "low activity in a 7-day period". verified (https://supabase.com/pricing, https://supabase.com/docs/guides/deployment/going-into-prod)
- Whether steady DB writes count as activity: unverified (docs do not define "activity").
- Free database size: 500 MB per project. verified (https://supabase.com/pricing)
