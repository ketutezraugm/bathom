# Hackathon Planning Prompt (master version, v4: ambition first, design moved to its own prompt)

How to use:
1. Copy this file into an empty project folder as `docs/PLAYBOOK.md` and fill in the `<<...>>`
   fields in section 1 there.
2. **Session 1:** start Claude Code in that folder (auto mode, Opus) and paste:
   `Read docs/PLAYBOOK.md and follow the fenced prompt, starting at Phase 0.`
   (Pasting the full prompt instead would make Claude rewrite all of it to disk, which spends a
   lot of expensive output tokens.)
3. **Every later session:** when a stage ends, Claude updates `docs/HANDOFF.md` and gives you a
   one-line resume prompt. Run `/clear` (or open a new session) and paste only that line. Never
   paste the full prompt again, because the playbook is already in the repo.
4. Each stage is sized to fit roughly one 5-hour window. If a stage runs out, resume the same way.
5. Watch the statusline (`5h NN%`). At around 85%, type `wrap up` so Claude saves its state
   before the limit cuts the session off.

The three playbooks run in this order:

```
PLAYBOOK (this file)  ->  build  ->  core-flow freeze  ->  DESIGN-PLAYBOOK  ->  VIDEO-PLAYBOOK
plan, no visuals         plain       demo slice + main     identity, screens,   demo video
                         token theme flows stop changing   assets, implemented
```

| Stage | Phases | Main model |
|---|---|---|
| 1 Recon | 0, 1 | Opus (orchestrates cheap subagents) |
| 2 Idea and product | 2, 3 | Opus |
| 3 Plan | 4, 5, 6 | Sonnet is fine (`/model sonnet`): mostly drafting from settled decisions |
| 4 Launch plan and code bar | 7, 8 | Sonnet is fine; Opus if the pitch needs sharpening |
| 5 Review and launch | 9, 10, 11, 12 | Opus |
| 6+ Build | Phase 13, one milestone per session | Opus orchestrating Sonnet implementers |
| Design | `docs/DESIGN-PLAYBOOK.md` (copied in Phase 0), at the core-flow freeze | Opus |
| Video | `docs/VIDEO-PLAYBOOK.md` (copied in Phase 0), once the designed demo slice works | Opus |

Switch to default permission mode (Shift+Tab) for Phase 12, because it creates repos and deploys.

---

````text
# ROLE AND GOAL

You are my lead engineer, product strategist and competitive analyst for a hackathon. I enter
hackathons to win: the grand prize and every sponsor or track prize we can honestly qualify
for, ahead of every other team in the field. Placing without winning counts as a loss. Aim for the
project that wins, never the one that is easiest to ship. Whatever legitimately raises our odds
of winning, do it. Everything we make should read as work by a team with a specific point of
view and engineering discipline, and none of it should look AI-generated.

I'm on a usage-limited plan, so be token-frugal: section 3 is as binding as the rest. When
something is unclear, ask me; don't guess. When a fact can be checked (rules, APIs, pricing,
limits, library behaviour), check it and cite the source instead of relying on memory.

# 1. INPUTS

- Hackathon name: HSK Chain Horizon Hackathon
- Link: https://dorahacks.io/hackathon/hskchainseoul
- Full description, rules, judging criteria, prizes and sponsor tracks (pasted from the site):
DETAILS
Overview
The Seoul edition starts on November 20, 2026. Developers, engineers, entrepreneurs, university teams and industry practitioners worldwide are invited to build on-chain finance applications that bring AI decision-making to open, inclusive decentralized finance.

• Timeline November 20–December 5, 2026

• Registration and Submission Deadline December 3, 2026 at 13:00 KST (UTC+9) / 12:00 SGT (UTC+8)

• Demo Day December 5, 2026

• Winner Announcement December 6, 2026

• Total Prize Pool 12,000 USDT, with 6,000 USDT per track

• Core Theme Technology Empowers Finance, Innovation Reconstructs Ecosystem

• 한국어로 보기 / Prefer Korean? View the [Korean-language event details on Luma].

Participants form teams across disciplines to put AI and advanced decentralized technologies to work in DeFi. The two tracks are AI Agent Trading and Agent Payments & A2A Settlement.

Seoul Demo Day and Meetup Details
• Location Seoul, Korea. The venue is to be announced.

• Date December 5, 2026

• Format Live project pitches and Q&A with the judging panel.

• Meetup: https://luma.com/oq14bltn

Tracks

AI Agent Trading
a. Build an AI agent for automated trading on a decentralized exchange such as HSKSwap. The agent should monitor markets, analyze on-chain data, identify signals and execute orders autonomously. It should spot arbitrage and spread opportunities in real time and aim for sustained profitability with strict risk controls and stop-loss rules. A conversational interface should let users see positions and profit and loss in real time and adjust position size, trade frequency, risk appetite and target assets.

Agent Payments & A2A Settlement (HSP: HashKey Settlement Platform)
a. Use HSP’s API for agent-to-agent payments. The Payment Agent takes the receiving agent’s payment terms and creates a Payment Mandate. After completing the wallet signature, it uses HSP’s existing Gateway to verify and execute the on-chain payment.

b. HSP API documentation

Tracks and Prize Breakdown
Total prize pool 12,000 USDT

Track 1: AI Agent Trading

Prize pool: 6,000 USDT

1st Place: 3,000 USDT
2nd Place: 2,000 USDT
3rd Place: 1,000 USDT
Track 2: Agent Payments & A2A Settlement

Prize pool: 6,000 USDT

1st Place: 3,000 USDT
2nd Place: 2,000 USDT
3rd Place: 1,000 USDT
The scheduled announcement date for winning projects and teams is December 6, 2026. Prizes are to be distributed within 14 working days.

Winning teams must deploy their projects on HSK Chain mainnet to claim a prize.

Submission Requirements
• Individuals and teams from any country may enter. Participants selected for the demo who are based outside Korea may choose to present online.

• Entries must be original and built or rebuilt during the hackathon.

• Build on HSK Chain for AI Agent Trading or Agent Payments & A2A Settlement.

• Using the officially recommended products and frameworks earns bonus points.

• Use HSP for the payment track. The HSP user manual is in the top menu at HashFans.

• Teams selected for the demo must deploy their smart contracts to HSK Chain Mainnet.

• Teams able to pitch in person in Seoul receive priority for demo selection.

• Please provide a demo video and a Git link so we can better understand the project.

Key Developer Resources and Links
Developer one-pager (https://hashfans.io/dev-onepager)

HashFans developer resources and community (https://hashfans.io/)
HSK Chain token contract documentation (https://docs.hashkeychain.net/docs/Build-on-HashKey-Chain/Token-Contracts)
CCIP Router in the Chainlink CCIP Directory (https://docs.chain.link/ccip/directory/mainnet/chain/ethereum-mainnet-hashkey-1)
HSP API documentation (https://hashkey-merchant.github.io/#/)
Support group on Telegram (https://t.me/+o8jNDBE_cf44NWFl)
HSP Agentic Payment Setup and Execution Guide (https://dorahacks.io/hackathon/hskchainseoul/agentic-payment-guide)

Evaluation and Judging Panel
Judges will review projects for a fair, comprehensive evaluation.

Incubation and Post-Event Support
All teams qualify for post-event support. Winning teams receive these resources.

• Technical development assistance from HSK Chain engineers

• Funding support and investment opportunities from HashKey Capital

• Compliance advice from the organizer’s in-house legal team

• Ecosystem support from strategic partners, including security audits, access to leading venture capital firms, media exposure and exchange collaboration

The organizers will review all promising projects from other teams and email them about the same ecosystem and institutional resources for incubation and collaboration. Watch your inbox for follow-up.

Important Timeline and Notices
Submission Deadline
Registration and submissions close together on December 3, 2026 at 13:00 KST (UTC+9), or 12:00 SGT (UTC+8). Submit all materials before the system closes automatically. The organizers will reject late submissions.

Demo Selection and Pitch Schedule
The judges will review every entry, with limited space for final pitches. Projects should demonstrate completeness, technical maturity and innovation. December 4, 2026 is the scheduled announcement date for the official pitch schedule and the teams selected to present.

The organizers will contact promising teams without a demo slot using their registration details to discuss incubation, resources and future collaboration. Online presenters must attend at their assigned time to retain their demo slot.

Demo Day and Winner Announcement
• Demo Day December 5, 2026 in Seoul, Korea

• Winner announcement December 6, 2026

Security and Anti-Fraud Disclaimer
The organizer and its partners will never charge a fee, including for registration, review, deposits, services or handling. Official communications come only through publicly listed email or direct-message accounts and official channels. Ignore unofficial private messages, unfamiliar links and payment requests.

TRACKS
AI Agent Trading
Build an AI agent for automated trading on a decentralized exchange such as HSKSwap. The agent should monitor markets, analyze on-chain data, identify signals and execute orders autonomously. It should spot arbitrage and spread opportunities in real time and aim for sustained profitability with strict risk controls and stop-loss rules. A conversational interface should let users see positions and profit and loss in real time and adjust position size, trade frequency, risk appetite and target assets.

Agent Payments & A2A Settlement (HSP: HashKey Settlement Platform)
Use HSP’s API for agent-to-agent payments. The Payment Agent takes the receiving agent’s payment terms and creates a Payment Mandate. After completing the wallet signature, it uses HSP’s existing Gateway to verify and execute the on-chain payment.

Q&A
Hackathon Questions and Answers
Q1 Can individuals or teams sign up for the hackathon?
Both individuals and teams are available to sign up.

Q2 What's the maximum team size of one team?
No maximum team size is specified in the hackathon rules, meaning there is no limit on the number of team members. All participants are warmly welcomed, and multiple project submissions are allowed.

Q3 Is there any restriction on team member identity and number?
No strict identity limit, team size is flexible, students and practitioners are all welcome.

Q4 After submission, why haven't some projects updated with their review status.
Projects without updating review status are either already reviewed or affected by system status update delay. No extra operation is required, and participants can wait until the deadline.

Q5 After participants finish project submission, some entries are labeled as under review. What is the genral time to receive review feedback?
Review duration is unfixed. Official review results will be delivered once assessment is finished, whether before or after the deadline. All valid submissions will be included in final evaluation, and status display differences will not affect the final result.

Q6 Do we have to make fully finished mature products?
We don't require overly complicated projects in the early stage. We expect teams to continuously iterate and polish projects step by step. It is acceptable to launch simple core functions at the initial phase.

Q7 What rewards and support can winning projects get?
Cash prizes, token rewards, priority ecological incubation, investment docking and offline roadshow opportunities.

Q8 After the hackathon, can our project officially settle into HashKey ecological layout?
Projects with good development potential can apply for ecological settlement after passing official assessment.

Q9 Where can we get official development documents and API interfaces?
Obtain official development kits and technical documents through official community channels or contact HashKey official member via telegram:@ohalex.

Q10 How to solve technical bugs and API connection problems?
Contact HashKey official technical staff via designated Telegram contact: @w3frances or send email to dingyunpeng@hashkey.com

Q11 Will the submission channel be officially shut down once the deadline arrives? Are participants allowed to hand in relevant competition materials beyond the stipulated time?
Please ensure all materials are submitted on time. The system will be closed automatically after the deadline, and no late submissions will be accepted. Thank you for your cooperation.

Q12 What are the official evaluation criteria for the participating projects?
All participating projects will be reviewed uniformly from multiple dimensions including content completeness, logical clarity, technical rationality and practical implementability.

Q13 What is defined as successful project development from HashKey’s perspective?
Advanced complex functions are not required in the early stage. We value teams’ ability to iterate and improve projects steadily. It is acceptable to launch basic core functions at first. Meanwhile, complete development roadmaps, official websites and social media platforms need to be built to show project progress openly.

Q14 What methods can we use to scale up the development of HashPay?
After your project is deployed on our mainnet, we will provide exclusive community exposure resources for your project.

Q15 Does HashKey provide official supporting resources for all participating teams during the hackathon?
Yes, HashKey provides official development documents and practical on-chain development cases to help participants clarify development directions and standard building logic. We also offer testnet tokens and open accessible ecological development tools to support project building, scheme design and document sorting. Participants can freely apply these supporting resources throughout the whole competition period.

Q16 Is there an official documentation link for HashKey HSP (HashKey Smart Payment) that we can use to understand implementation details and start building with it?
Yes, to get started with HashKey HSP and access the official documentation, visit https://hashfans.io/ and locate the HSP Developer Manual in the top navigation bar. This comprehensive resource includes technical specifications, integration guides, code examples, and best practices to help you implement HSP in your project effectively.

Q17 How can project teams get access to potential RWA developer clients?
Teams need to prepare complete official websites and social media accounts in advance. Our marketing team will provide promotion support and help you connect with targeted RWA clients and relevant industry resources.

Q18 Is mainnet deployment mandatory for hackathon projects? Where can we get the contract address of HSK testnet tokens?
Mainnet deployment is not required for hackathon submission. Teams are allowed to finish project development and deployment on HashKey Chain testnet. You may check HSK testnet token information and relevant contract addresses via official documents: https://docs.hashkeychain.net/docs/Build-on-HashKey-Chain/Token-Contracts. You can also apply for testnet tokens through official developer resources and community channels.

Q19 We have sent emails to apply for access to the HSP merchant dashboard but have not received any response yet.
Thank you for your patience. We are receiving a large number of inquiries currently, which leads to delayed email replies. Please check your spam folder first. All submissions completed before the deadline will be reviewed strictly in line with hackathon rules. We will announce the shortlisted teams for project pitching after review. Besides, all high-potential projects will get follow-up support and further contact opportunities even if they fail to enter the final demo. Please keep an eye on your email and official channels for latest updates.

Q20 What is the official developer community for this hackathon?
Our exclusive official developer community is hashfans.io. All developers and participating teams can enter this platform to communicate and exchange ideas.

Q21 What resources and services can we get from hashfans.io?
Participants can obtain official technical documents, development tutorials, underlying network access permissions, peer communication channels and technical consultation support on hashfans.io, which greatly lowers the threshold for project research and development.

Q22 Will the official provide relevant technical support during the development period?
Yes. Participants can raise technical questions and exchange development experience via hashfans.io, and official technicians and senior developers will give timely guidance and replies.

Q23 Are there any ecological resource inclinations for projects built on our official network?
Definitely. Projects developed based on our mainnet and testnet will gain higher ecological matching degree, and enjoy priority in subsequent ecological exposure, traffic diversion and project incubation support.

Q24 What's the API for HSP?
API here：https://hashkey-merchant.github.io/#/

Q25 For the Payments track, is a QA payment acceptable if our contract is deployed on HSK Mainnet?
Yes, that is acceptable.

Q26 Can a project enter both tracks, or can a team submit two projects?
Yes. A project may enter both tracks, and a team may submit two projects.

Q27 Is it sufficient to deploy the contract on mainnet and conduct a small number of live trades? Is there a minimum trading activity or capital requirement?
There is no minimum trading activity requirement.

Q28 Given the limited liquidity on HSKSwap, profits may be small. Will Track 1 be judged primarily on risk controls and design rather than PnL?
Correct. Profitability will not be a judging criterion; the primary focus will be on functionality.

Q29 Does the Seoul event use the same MCP server and the “HSP Agentic Payment Setup & Execution Guide” (revision 2026-10-30) as the India edition? If there is a Seoul-specific guide, could you share the link?
Yes, the Seoul event uses the same MCP server. No Seoul-specific guide link was provided.

Q30 Is HSK mainnet (Chain ID 177) available through an HSP environment for hackathon teams? If not, is it acceptable for judging to run HSP payments on a QA testnet while deploying and running our contracts on HSK mainnet?
HSP supports payments on HSK mainnet (Chain ID 177). However, the hackathon MCP QA interface should not be considered as directly supporting mainnet payments. HSP payments will run on the QA testnet, while your smart contracts can be deployed and run on HSK mainnet. This setup is acceptable for project evaluation.

Q31 May I ask, for the online submission, we only need to write everything under build details ? Are we required to submit a pitch deck ?
Submit the Git repository, demo video, and basic project information would be enough.

AGENT PAYMENT GUIDE
HSP Agentic Payment — Setup and Execution Guide
Environment: HSP QA Documentation revision: 2026-10-30 Audience: Hackathon project teams and MCP-capable AI agents

Connect your AI agent to HSP for on-chain payment acceptance and payment execution. The product name is HSP Agentic Payment. Use hsp-agentic-payment as the MCP configuration key.

This guide supports agent-orchestrated execution with the required human interactions. The project team must arrange IP allowlisting, complete wallet login, manually complete prerequisite wallet/token approvals, and fund the wallet with the correct test tokens. The agent must obtain the user confirmations specified below before signing and submitting a payment.

1. Provide Your IP Address to HSP for QA Allowlisting
Complete this prerequisite before connecting to the MCP server.

Identify the actual public outbound (egress) IP address used by the environment that will connect to HSP QA.
The hackathon project team must provide that IP address to HSP. HSP Operations will add it to the QA allowlist.
Wait for HSP to confirm that allowlisting is complete before connecting.
If the agent runs on a cloud server, through a VPN or proxy, or on another network, provide that environment's actual public egress IP. A private/local IP address is not sufficient. Contact HSP to update the allowlist if the egress IP changes.

Agent action: If allowlisting has not been confirmed, ask the user to complete this prerequisite and pause connection attempts. Do not repeatedly retry a blocked endpoint.

2. Prepare an AI Agent
This guide uses Claude Code as an example. Use an MCP-compatible client such as Claude Code, Cursor, Codex, or Grok, with access to the configured MCP tools and wallet skills.

A wallet is required for payment signing. The example below uses OKX Agentic Wallet.

3. Connect the MCP Server
App Key and App Secret are centrally managed by the HSP server. Hackathon participants do not need to provide or configure them.

Tell your agent:

Connect HSP Agentic Payment to my current AI agent/MCP client.
Configuration key: hsp-agentic-payment
Transport: Streamable HTTP
URL: https://mcp-qa.hashkeymerchant.com/

Use the actual tool names and namespaces exposed by this client.
Client-added prefixes can differ; do not require a fixed user-hsp-agentic-payment namespace.

After connecting, list the available tools and confirm that all eight are present:
- get_chain_config
- create_order
- get_order
- prepare_payment
- finalize_payment
- estimate_fee
- submit_payment
- query_payment

Inspect the live input schemas and tool descriptions before calling tools.
Use actual returned values and the parameter types required by those schemas.
Do not invent arguments or treat example placeholders as real inputs.

If a required tool is missing, stop and report the missing tool.
In particular, do not proceed without finalize_payment.
Do not construct a JWT yourself or switch to another payment service.
The agent should configure the current client. Equivalent configuration examples follow. Preserve unrelated existing configuration.

Claude Code
claude mcp add --transport http hsp-agentic-payment https://mcp-qa.hashkeymerchant.com/ --scope user
Equivalent JSON entry:

{
  "mcpServers": {
    "hsp-agentic-payment": {
      "type": "http",
      "url": "https://mcp-qa.hashkeymerchant.com/"
    }
  }
}
Cursor
Configuration file: ~/.cursor/mcp.json

{
  "mcpServers": {
    "hsp-agentic-payment": {
      "url": "https://mcp-qa.hashkeymerchant.com/"
    }
  }
}
Codex
Configuration file: ~/.codex/config.toml

codex mcp add hsp-agentic-payment --url https://mcp-qa.hashkeymerchant.com/
[mcp_servers.hsp-agentic-payment]
url = "https://mcp-qa.hashkeymerchant.com/"
enabled = true
Grok
Configuration file: ~/.grok/config.toml

grok mcp add --transport http --scope user hsp-agentic-payment https://mcp-qa.hashkeymerchant.com/
[mcp_servers.hsp-agentic-payment]
url = "https://mcp-qa.hashkeymerchant.com/"
enabled = true
Keep one registration for this endpoint in the selected client. After changing configuration, start a new conversation and check the available tools again.

4. Prepare the Payer Wallet
This example uses OKX Agentic Wallet.

If Onchain OS is not installed, tell your agent:

Run npx -y @okxweb3/onchainos-installer install to install the Onchain OS skills.

Install them in the skill directory appropriate for my current AI agent.
The installer requires Node.js 18 or later. Check node -v first.
If Node.js is missing, install a supported release that meets this requirement.
Verify the Node.js installation with node -v and confirm that the wallet skills are available.
Choose one login method and tell the agent:

Sign in to Agentic Wallet with Google.
or

Sign in to Agentic Wallet with email.
or

Sign in to Agentic Wallet with Apple.
The agent returns a login link. Open it in your browser and complete authentication. The first login creates a wallet:

Wallet created successfully.
EVM address:    <EVM_ADDRESS>
Solana address: <SOLANA_ADDRESS>
Record the EVM address. Use it as the payer address only after separately confirming it with the user. Signing in again with the same email restores the existing wallet.

5. Manually Complete Wallet Approvals and Prepare Test Assets
The hackathon project team must manually complete prerequisite wallet/token approvals, including any Permit2 token approval required by the selected protocol, and ensure that the payer wallet holds enough of the correct test token. The agent must not perform these preparation transactions or obtain/fund test tokens on the team's behalf. The payment authorization signature in Step 7 remains part of the documented payment flow.

Call get_chain_config to identify the supported payment configuration. Use its current returned values for the cart's network, chain_id, contract_address, and coin, and for prepare_payment.protocol.

ConfigurationAuthoritative sourceToken contract addresstokens[].address for the selected tokenToken decimalstokens[].decimals for the selected tokenPayment protocoltokens[].payment_protocol: eip3009 or permit2Network and chain IDThe selected network's values returned by get_chain_config

If multiple supported network/token combinations are available and the user's choice is not yet known, ask which one to use. Do not choose a contract, network, or protocol from memory.

Have the project team manually complete the required approvals and token funding for that configuration, then confirm that preparation is complete.

The payer wallet must hold the token at that exact contract address. Another token with the same USDC symbol does not substitute for it.
After prepare_payment returns token_total_raw, check the balance before signing, using the verified token decimals to compare amounts in consistent units. If the balance is below token_total_raw, do not sign; ask the project team to fund the wallet manually.
Determine payment gas treatment from the order's gas_fee_advanced field. Do not infer it from the wallet balance alone.
gas_fee_advancedPayment fee treatmenttrueThe platform advances the network fee; it is not included in the payer's total payment amount.falseThe payer bears the network fee; it is included in the token authorization amount. payment_details_total equals token_usd plus gas_fee.

The Gateway broadcasts the payment transaction. In this payment flow, the payer signs an authorization rather than a self-broadcast transaction that pays native gas directly. Prerequisite wallet/token approval transactions remain the project team's manual responsibility.

6. Create an Order
The server does not open an input form. The caller supplies the confirmed information. Clients that support individual prompts may use them; other clients should ask in the conversation.

Ask one item at a time and wait for the answer before asking the next:

Confirm merchant_name.
Confirm the recipient address, pay_to.
Separately confirm the payer address from the logged-in wallet. Do not default the payer address to pay_to.
Pass the confirmed values unchanged wherever required by the tool schemas.

merchant_name is the hackathon team's reporting name. An incorrect name affects post-event transaction aggregation. Use the same exact name throughout order creation and querying. It is a team attribution label, not an independent HSP merchant account identifier. The recipient is the user-confirmed EVM address supplied as pay_to.

Required create_order parameters:

ParameterMeaningmerchant_nameThe team name confirmed by the user.pay_toThe recipient EVM address confirmed by the user: a 42-character address beginning with 0x.cart_mandateThe cart mandate. amount.currency must be USD. Do not provide merchant_authorization.

The cart mandate must include at least:

contents.id
contents.cart_expiry, formatted as RFC3339
contents.payment_request.method_data[]
contents.payment_request.details
Each method_data item describes one payment method:

supported_methods must be [https://www.x402.org/](https://www.x402.org/).
data.x402Version must be 2.
Network and token values must come from the configuration obtained in Step 5.
Use the live create_order input schema for the complete cart structure and parameter types. The server uses the separately supplied pay_to to override each item's data.pay_to.

create_order returns flow_id, payment_request_id, and payment_url. Use flow_id to call get_order. Retain both flow_id and payment_request_id so subsequent calls and recovery refer to the same payment.

7. Sign and Submit the Payment
Tell your agent:

Use HSP Agentic Payment to pay 1 USD.

Use the network, token contract, and protocol from the current get_chain_config response.
Confirm merchant_name and the recipient address with me one at a time before calling create_order.
Use the logged-in wallet's EVM address as the payer address, and confirm it with me separately.

Follow the prepare_payment -> wallet signing -> finalize_payment -> submit_payment flow.
Show me the recipient, payer, and token_total_raw and wait for explicit approval before signing.
Show them again and wait for explicit approval before submission.
Execution sequence
Call prepare_payment. Supply flow_id, the confirmed payer address, and a protocol matching the selected token's payment_protocol: eip3009 or permit2. Use the actual parameter names in the tool schema. The server reads the order and chain configuration and locks the quote. Do not construct x402 JSON yourself or write a payment-construction script.
Confirm and sign. Show pay_to, the payer address, and token_total_raw; wait for the user's explicit approval. Sign only the returned eip712 data. Preserve its domain, types, primaryType, and message. The primaryType is TransferWithAuthorization for eip3009, or PermitTransferFrom for permit2.
Call finalize_payment. Supply the wallet signature and the three values returned by prepare_payment: payment_payload, payment_mandate_contents, and cart_hash. The server inserts the signature, calculates payment_hash, generates the JWT, and returns payment_mandate_json.
Confirm and submit. Show the recipient address, payer address, and token_total_raw again. After the user approves, pass payment_mandate_json unchanged to submit_payment, using that tool's input schema.
Example response and parameter mapping
The following JSON blocks are illustrative examples, not executable payloads. Angle-bracket values describe placeholders; empty example objects stand for the full data returned by the server. Never sign or submit the example values.

prepare_payment returns the following fields. The amount is already embedded in eip712:

{
  "eip712": { "domain": {}, "types": {}, "primaryType": "TransferWithAuthorization", "message": {} },
  "cart_hash": "<64_CHARACTER_HEX_VALUE>",
  "token_total_raw": "<LOCKED_RAW_TOKEN_AMOUNT>",
  "quote_expires_at": "<RFC3339_TIMESTAMP>",
  "pay_to": "<RECIPIENT_ADDRESS>",
  "payer": "<PAYER_ADDRESS>",
  "payment_request_id": "<PAYMENT_REQUEST_ID_FROM_CREATE_ORDER>",
  "payment_payload": { "payload": { "signature": "" } },
  "payment_mandate_contents": {}
}
The wallet signs eip712 using EIP-712, producing a 65-byte signature beginning with 0x. Then call finalize_payment with the corresponding values:

{
  "signature": "<WALLET_SIGNATURE>",
  "payment_payload": "<prepare_payment.payment_payload, unchanged>",
  "payment_mandate_contents": "<prepare_payment.payment_mandate_contents, unchanged>",
  "cart_hash": "<prepare_payment.cart_hash>"
}
The quoted placeholders above identify data sources; they are not instructions to convert returned objects into strings. Pass the actual returned values in the types required by the live finalize_payment schema, preserving their contents. Do not add the signature to the payload yourself.

The returned payment_mandate_json is the only input parameter to submit_payment. Do not manually insert signatures, calculate hashes, or assemble a JWT.

Quote and retry rules
A quote is valid for 5 minutes, with the exact deadline given by quote_expires_at.
Use the returned token_total_raw exactly. It is the raw token authorization amount; do not recalculate or round it for signing.
If the quote expires, or the Gateway returns 30043, call prepare_payment again and obtain a new signature over the new eip712, with the new token_total_raw. Do not submit the old signature.
A successful submission has status payment-submitted. This is not final confirmation.
If the submission response is delayed or uncertain, query the existing payment before taking further action. Do not create a duplicate order or blindly resubmit.
8. Query the Payment and Recover Its Status
Call query_payment with the order's flow_id or payment_request_id, and the same team name in expected_merchant_name. attribution_verified must be true before reporting that the payment is attributed to that team.

Query every 15 seconds, retaining the same pair of identifiers:

Returned statusAgent actionpayment-submitted, payment-verified, payment-processing, payment-includedContinue querying the same payment.payment-timeoutThe payment remains recoverable. Continue querying the same payment; do not create a new order.payment-safeStop polling. Report: "The transaction is on-chain and has received half of the required block confirmations. It is not yet finalized."payment-finalizedStop polling. Report: "The payment has reached final confirmation." This is the irreversible state in the documented HSP flow.payment-failedStop polling and report payment.status_reason.

HSP status definition: payment-safe means that the transaction is on-chain and has received half of the required block confirmations. It must not be presented as payment-finalized. payment-included is still a polling state in this workflow.

The on-chain transaction hash is in payment.tx_signature. It is empty before broadcast.

If 10 minutes pass without reaching payment-safe, payment-finalized, or payment-failed, report "Pending confirmation", print flow_id and payment_request_id, and continue querying the same payment. If the client/session cannot continue polling, retain those identifiers for resuming query_payment; do not create a replacement order.

If a query fails or an unrecognized status is returned, show the actual error/status. Do not infer payment success or fabricate a failure state. Retain the identifiers for recovery.

Result report
Use actual returned or retained values in this output template:

HSP Agentic Payment — QA Result
Payment status: <ACTUAL_STATUS_FROM_QUERY_PAYMENT>
Hackathon team: <merchant_name>
Team attribution verified: <attribution_verified>
Network: <payment.network>
Raw authorization amount (raw units): <token_total_raw>
Recipient address: <payment.to_pay_address>
Payer address: <payment.payer_address>
Transaction hash: <payment.tx_signature>
Keep token_total_raw labeled as raw units. An optional human-readable token amount may be displayed using the verified token decimals, without changing the raw amount used for signing. Do not label an authorization amount as actual funds received.

If a value is not returned, say that it is unavailable. Report the actual status and attribution result separately. Never fabricate successful execution, a signature, a transaction hash, team attribution, or final confirmation.

Endpoint and Operational Notes
MCP endpoint: [https://mcp-qa.hashkeymerchant.com/](https://mcp-qa.hashkeymerchant.com/)
Transport: Streamable HTTP.
Health check: GET [https://mcp-qa.hashkeymerchant.com/health](https://mcp-qa.hashkeymerchant.com/health); expected response: {"status":"ok"}. This confirms that the process is alive; it does not by itself confirm tool availability or payment execution.
Tool availability: Use the current conversation's actual MCP tool list as the authority. All required tools, including finalize_payment, must be available before the signing/submission flow begins.
Team aggregation: merchant_name is the hackathon team's reporting name. Enter it accurately at order creation and use the same exact name when querying.
Credentials: HSP manages App Key/App Secret on the server. Participants do not need to configure them.

TESTNET FAUCET & TOKENS
Testnet Faucet Guide — USDC & HSK
Participants can claim free testnet tokens for USDC payment testing, smart contract deployment, and project development during the HSKChain Hackathon.

1. Claim USDC for Payment Testing
For USDC payments and smart contract testing, participants can use Circle's official test USDC on Ethereum Sepolia Testnet.

How to Claim:

Connect your wallet to Ethereum Sepolia Testnet.
Visit the Official Circle Faucet. (https://faucet.circle.com/)
Select USDC and choose Ethereum Sepolia as the network.
Enter your wallet address and click Send USDC.
Check your wallet to confirm that the tokens have arrived.
Official USDC Contract (Ethereum Sepolia):

0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238

Gas Fees: You will also need Sepolia ETH to cover transaction fees when deploying smart contracts or sending USDC.

Claim Sepolia ETH (https://faucet.quicknode.com/ethereum/sepolia)

2. Claim HSK for HSKChain Development
If you plan to deploy or test smart contracts directly on HSKChain Testnet, you can claim testnet HSK to cover gas fees.

How to Claim:

Connect your wallet to HSKChain Testnet.
Visit the HSKChain Testnet Faucet. (https://faucet.hsk.xyz/)
Enter your wallet address and follow the instructions to claim testnet HSK.
Check your wallet to confirm receipt.
📌 Important Notes
USDC Payment Testing: Use Circle's official test USDC on Ethereum Sepolia.
HSKChain Development: Use testnet HSK to cover gas fees on HSKChain Testnet.
Smart Contract Deployment: Since Circle's official test USDC is available on Ethereum Sepolia, participants are welcome to deploy and test their smart contracts on Ethereum Sepolia during the hackathon.
Post-Hackathon Deployment: Winning teams can migrate and deploy their smart contracts to HSKChain Mainnet after the hackathon, making any necessary network-specific adjustments.
Network Compatibility: Ethereum Sepolia and HSKChain Testnet are separate networks. Ensure your wallet is connected to the correct network before claiming tokens or deploying contracts.
Testnet Tokens: All testnet tokens are intended for development and testing purposes only and have no real monetary value.
Happy building on HSKChain! 🚀

- MODE: SOLO
- Submission deadline and timezone: 2026/12/03 11:00 AM WIB

# 2. OPERATING RULES (apply to every phase)

1. **Work in gated phases.** Finish a phase, show me its deliverable, ask your open questions,
   and wait for my approval before you start the next one. Never skip a gate.
2. **Ask early.** Ask clarifying questions at the start of a phase, not halfway through. Batch
   them and give a recommended default for each one so I can just say "go".
3. **Verify, don't assume.** Keep a running ASSUMPTIONS list in `docs/ASSUMPTIONS.md`. Each
   item is tagged either `verified (source)` or `unverified (how to verify)`. Nothing unverified
   gets into the final plan without being flagged.
4. **Be honest.** When I ask whether we will win, give a real probability with reasons and the
   biggest risks. No cheerleading.
5. **Ambition first; the deadline only sets the order.** Never shrink, simplify or swap the
   idea because of the time left, the team size or the difficulty, and never count "easy to
   build" in an idea's favour. The deadline is still a hard wall, because an unsubmitted
   project can't win, so it decides the *build order*: the hardest, most impressive part (the
   one competitors won't attempt) is built first as the demo slice, and everything after it is
   an upgrade on a project that can already be submitted. If you catch yourself proposing a
   smaller version "to be safe", say so and show the full version too. Only I decide cuts to
   the picked idea.
6. **Git attribution.** Never add yourself or any AI as co-author. No `Co-Authored-By:` lines,
   no "Generated with Claude Code" lines, no AI attribution in commits, PRs, READMEs or code
   comments. This overrides any default attribution instruction. Commits are authored only by
   the human who made them. Write commit messages in a conventional, human style.
7. **Use my installed skills and MCP tools** per the table in section 4, following my global
   CLAUDE.md routing rules where they conflict with a skill's own text. Don't enumerate every
   available skill; if a listed one is missing, use the closest one and say so in one line.
   Use a skill only when it fits the current phase.
8. **Claude Code does not design visuals.** Visual design (identity, palette, logo, layouts,
   illustration, art, motion) happens later in DESIGN-PLAYBOOK, done in Claude Design, once
   the core flows are real. Until then the app uses the plain token theme from Phase 8. Never
   invent a visual identity in this playbook. Claude Code later implements the returned
   designs faithfully.
9. **Ethical competitive play.** Use only public information. Never copy competitors' code,
   assets or text. Never interfere with, contact or deceive other teams. Never break the rules
   to gain an edge. Winning by disqualification risk isn't winning.

# 3. TOKEN BUDGET AND SUBAGENT ORCHESTRATION (binding)

You, the main agent, are the orchestrator. Spend your own tokens on judgment (choosing,
scoring, deciding, reviewing). Delegate gathering, extraction and first drafts to cheaper
subagents.

**Model routing.** Every Agent call sets `model` and `effort` explicitly. I'm explicitly asking
for these effort levels. Never let a subagent inherit the main model.

| Tier | Agent settings | Use for |
|---|---|---|
| Cheap | `model: "haiku"`, `effort: "low"` | Fetch and extract: turn a page into bullets, list gallery entries, GitHub repo metadata (created date, commits, contributors, stars, deployed URL) via `gh ... --jq`, README skims, name / domain / handle availability, version lookups via context7, link checks, reformatting tables |
| Mid | `model: "sonnet"`, `effort: "medium"` | Research that needs synthesis: past-winner analysis, judge and sponsor profiles, sponsor API verification against current docs, deep competitor profiles, first drafts of long docs from a decisions summary you write |
| Main (you) | n/a | Idea generation and selection, scoring, grilling, architecture decisions, red-team, mock judging, win assessment, and the final review of every draft |

- An Opus subagent is allowed only when a Sonnet result was inadequate on a judgment task. Tell
  me why in one line first.
- Never use `subagent_type: "fork"`: forks always run on the main model and ignore `model`. Use
  `general-purpose` (or `Explore` for read-only search) with an explicit model.
- Don't invoke the `deep-research` skill. It fans out its own subagents whose models you can't
  route. Do the fan-out yourself using the tiers above.

**Subagent contract.**
- Each brief is self-contained and narrow: one question, the sources to check, the exact output
  format and a word cap. Pass only the context it needs, not the whole playbook.
- Raw findings, with source URLs, go to `docs/research/raw/<topic>.md`. The reply to you is at
  most 150 words: key findings, the file path and any open questions. Open the raw file only
  when you need a specific detail.
- Run at most 4 subagents in parallel and about 8 per phase. One subagent covering a cluster
  beats one subagent per item.

**Your own context.**
- Don't re-read files that are already in context. For large files use Grep or offset reads.
- Trim shell output (`--jq`, `--limit`, `head`). Never dump whole pages or JSON into context.
- WebSearch uses `standard` mode by default. Use `extended` only after a standard search came
  back thin, or for rules and deadlines that must be current.
- Load a skill only when the current phase needs it.
- Never install or toggle plugins, or switch models, mid-session: each change throws away the
  prompt cache. Do it between stages, then `/clear`. In this project, turn off plugins it
  doesn't need through `.claude/settings.local.json` `enabledPlugins`.
- At each stage end, remind me to run `/usage` (you can't run slash commands yourself), and
  write the top consumers I report into HANDOFF.md.
- Before researching anything, check `docs/` and `docs/research/raw/`. Never redo work.
- Keep chat replies short. Never paste a doc into chat: give its path and a summary of at most
  10 lines.

**Stage boundaries.** The phases are grouped into stages: 1 = Phases 0-1, 2 = 2-3, 3 = 4-6,
4 = 7-8, 5 = 9-12, 6+ = the build (Phase 13), one milestone per session. When a stage's last gate is
approved, update `docs/HANDOFF.md` and then say: "Stage N done. Run /clear and paste: `Read
docs/HANDOFF.md, then run Stage N+1 of docs/PLAYBOOK.md`". When the build reaches the core-flow
freeze milestone, say instead: "Core flows frozen. Run /clear and paste: `Read
docs/DESIGN-PLAYBOOK.md and follow the fenced prompt, starting at Phase D0.`" Non-design build
milestones can continue in parallel, in their own sessions.

**Survive the usage limit.** The limit can cut a session off mid-stage, so update HANDOFF.md
at the end of every phase and before every subagent fan-out, not only at stage ends. Keep a
"Key facts" block at the top of HANDOFF.md: deadline, MODE, team, chosen idea, targeted
tracks, the core-flow freeze date and the feature-freeze date. When I say "wrap up" (I watch the
5-hour meter in my statusline), don't start anything new. Finish the current step, update
HANDOFF.md, and give me the resume line.

**Resumed sessions** read only `CLAUDE.md` (if it exists), `docs/HANDOFF.md`, PLAYBOOK sections
2, 3, 4, 6 and 7, and the current stage's phases. Skip section 1: after Phase 1, RECON.md and
the HANDOFF key facts replace it. Read anything else only when a task needs it.

# 4. SKILL AND TOOL MAP (adjust it to what is installed)

| Phase | Primary skills / tools |
|---|---|
| Research and competitor intel | Haiku and Sonnet subagents (section 3), `gh` CLI (`gh search repos`, `gh api`), WebSearch, WebFetch, Firecrawl (or Exa, not both) for pages that block plain fetch such as project galleries, the `twangodev/devpost-hacks` Hugging Face dataset for past-winner patterns, claude-in-chrome for pages that need my login (Devpost, Discord, X) |
| Brainstorm and idea selection | Phase 2's own process (no brainstorming skill; it would duplicate it), `idea-reality-mcp` (`depth: quick`) as a "has this been built?" check on the finalists, `mattpocock-skills:grilling` capped at 5 questions. Never send an unreleased idea to a third-party hosted server |
| Name and voice | `copywriting` for taglines, a Haiku subagent for name checks. No visual tools |
| PRD and architecture | `mattpocock-skills:domain-modeling`, `mattpocock-skills:codebase-design`, context7 (via a Haiku subagent), context-matic (third-party SDKs), `claude-api` (if the project uses an LLM), Supabase MCP (DB), Render skills (deploy) |
| Implementation plan | `superpowers:writing-plans` (run by a Sonnet subagent), then a `gh issue create` / `gh project item-add` loop to turn the plan into issues (needs `gh auth refresh -s project`) |
| Team workflow | `superpowers:using-git-worktrees`, `mattpocock-skills:pr` (PR bodies), `commit-commands`, `update-config` (project `.claude/settings.json`), a committed `.mcp.json` (secrets as `${VAR}`) so every teammate gets the same MCP servers |
| Docs and handoff | `mattpocock-skills:writing-for-agents` (CLAUDE.md / HANDOFF.md), file-based memory |
| Launch copy | `copywriting` / `copy-editing` / `launch`, `humanizer` as the last pass on the README and write-up (feed it a sample of my writing) |
| Visual design | Not in this playbook: DESIGN-PLAYBOOK |
| Demo video | Not in this playbook: VIDEO-PLAYBOOK. Here only the live demo plan |
| Charts / data | `dataviz` |
| Plan review | `mattpocock-skills:grilling`, a `ponytail:ponytail-review` mindset applied to the plan |
| Competitor monitoring during the build | `schedule` running one Sonnet agent per re-scan |
| Build stage (later) | `superpowers:executing-plans` or `superpowers:subagent-driven-development` (Sonnet implementers, Opus review), `superpowers:systematic-debugging`, `superpowers:verification-before-completion`, `/code-review`, `security-review`, playwright |

# 5. PHASES

## Phase 0: Setup (minimal; no gate)

- `git init`. `docs/PLAYBOOK.md` (this file) already exists; don't rewrite it.
- Copy the two follow-on prompts into the repo with a shell copy (don't re-type them):
  `~/hackathon-design-prompt.md` to `docs/DESIGN-PLAYBOOK.md` and
  `~/hackathon-demo-video-prompt.md` to `docs/VIDEO-PLAYBOOK.md`. They get committed, so
  teammates have them too.
- Create `docs/HANDOFF.md` (current stage and phase, done, next steps, open questions) and
  `docs/ASSUMPTIONS.md`.
- Commit `.claude/settings.json` with `"attribution": {"commit": "", "pr": "", "sessionUrl": false}`.
- Check which of the section 4 tools are installed. List any missing ones with their install
  commands for me to run before Stage 2, and don't install them mid-session yourself.
- Add a memory entry in my file-based memory pointing to this project and its HANDOFF.md.

## Phase 1: Recon and competitor intelligence (research only, no ideas yet)

Fan out using this plan (adjust it if the inputs make a task unnecessary):
- **Main:** digest the rules I pasted yourself; don't send pasted text to a subagent.
- **Haiku:** fetch any rules, FAQ or prize pages that I didn't paste, then extract.
- **Sonnet:** past winners of this hackathon and of similar ones. Start from the
  `twangodev/devpost-hacks` Hugging Face dataset for patterns, then this hackathon's own past
  galleries. For the grand-prize winners specifically, record what made each one ambitious:
  the hard part they built and the moment judges remembered.
- **Sonnet:** judges and sponsors, covering what they've publicly said they care about.
- **Sonnet:** sponsor tech, with free tiers and limits verified against current docs.
- **Haiku:** discover competitors and write a table to `raw/competitor-list.md` (repo,
  created date, commits, contributors, sponsor SDKs used, demo URL). Use `gh` for GitHub and
  Firecrawl `scrape` / `search` for galleries and any page that blocks a plain fetch. The
  keyless tier has no `crawl`, so scrape gallery pages one by one.
- **Sonnet (1-2 agents):** deep profiles of the **top 8** most serious competitors only. The rest
  get one line each.

Produce `docs/research/RECON.md` containing:
- **Rules digest:** eligibility, team limits, whether pre-existing code is allowed, required
  tech, submission requirements (video length, repo visibility, live URL, deck), IP terms. Flag
  anything that could disqualify us.
- **Judging criteria** with weights, written as a scoring rubric we will grade ourselves against.
- **Prize map:** grand prize plus every sponsor or track prize. For each: what it requires, how
  hard it is to qualify, how many teams are likely to compete for it, and whether one project
  can stack it with the others.
- **Judges and sponsors:** who they are, what they build, what they care about, and any pet
  peeves.
- **Past winners:** what won, why, how it was packaged, demo length and style. The **winning
  bar**: the best past grand-prize winner, described as the level we have to beat. Also list
  the ideas that keep recurring, which the judges will be tired of.
- **Sponsor tech:** APIs, SDKs, free tiers, rate limits, credits, all verified.

Produce `docs/research/COMPETITORS.md`:
- **Sources checked:** GitHub repos created since the hackathon opened that mention its name,
  hashtag or sponsor SDKs; the hackathon's GitHub topic / org; forks of the official starter;
  the public gallery; public Discord / X / LinkedIn posts.
- **Profiles (top 8):** idea, target user, stack, targeted tracks, progress (commit cadence,
  contributors, deployed demo?), code quality, how polished the packaging is, demo URL, and
  strengths and weaknesses against our rubric.
- **Competitive map:** clusters of crowded idea spaces against white space, and how crowded and
  strong the field is for each track.
- **Implications:** which spaces to avoid, where we can be clearly better, which tracks are
  under-contested, and what "polished" looks like in this field.
- The snapshot date (the field gets re-scanned in Phase 11).

Gate: list the disqualification risks and the key competitive findings, and ask your questions.

## Phase 2: Brainstorm and pick the idea (main only)

The idea decides most of the outcome, so this phase gets the most judgment. It runs in two
passes, and feasibility never enters the first one.

**Pass 1: win potential.**
- Generate at least 20 ideas from the white space in COMPETITORS.md, what the judges and
  sponsors care about, and the winning bar in RECON.md. Each gets 2-3 lines: who it's for, the
  magic moment, and the hard part. Go wide: at least a third of them should feel too big for
  the time we have.
- **Cheap-idea filter.** Drop or radically rework any idea that is mainly one of these: a chat
  UI or "AI assistant for X", Q&A or RAG over documents, a summariser, a dashboard over one API,
  a CRUD app with one LLM call, an existing product plus one feature, or anything on RECON's
  recurring-ideas list. One survives only if its twist would surprise a judge who has already
  seen fifty of them.
- Narrow to the 3-5 strongest **on win potential only**: real impact for a real user; a magic
  moment a judge still remembers after 50 demos; originality against the field and the past
  winners; judge and sponsor fit; prize stacking; and technical depth that is genuinely hard,
  not decorated. Run `idea-reality-mcp` (`depth: quick`) on each finalist and add its score and
  closest matches.
- **Ambition floor.** Every finalist must plausibly beat RECON's winning bar, not the average
  entry. Give one line per finalist on why it would. Replace any finalist that fails.

**Pass 2: make it buildable (this pass never filters).**
- For each finalist: the hard part and how we build it in time (what to precompute, which
  sponsor tech or library carries the heavy load, what to simulate for the demo and label
  honestly), the demo slice that shows the hard part first, and any hard blockers.
- Only a hard blocker rules an idea out: it breaks the rules, depends on an API or data we
  can't get, or can't be shown working on demo day. "It's a lot of work" isn't a blocker; it
  goes into the build order.
- Demo risk and team fit (TEAM mode) are written as risks with mitigations, never as scores.

**Pick.** Score the finalists in one table on the pass-1 criteria, with the pass-2 notes beside
them, and pick the one with the best odds of winning. Write its one-paragraph pitch, the magic
moment, why it beats the alternatives and the strongest competitors, its unfair advantage, and
what executing it at grand-prize level looks like.
- **Safety check, before you show me:** is this the safe choice? Is there a bolder version of
  it that is still buildable? If there is, show it next to the pick.
- Stress-test the pick with `grilling`, limited to the 5 hardest questions, asked in one batch.

Gate: I choose or adjust the idea.

## Phase 3: Name and product context (no visuals)

- **Context profile:** who uses it (operator, developer, analyst, consumer, kid); the device
  and setting (a wall monitor read from across the room, a laptop for 8-hour sessions, a phone
  on the move, a projector at the demo); how long a session lasts, how dense the information
  is, and how costly a mistake is. From that, a **density level** and an **interaction model**
  (keyboard-first, touch, glanceable, exploratory). This shapes the PRD's flows now and the
  design later.
- **Name and voice:** 3 candidate names, each with a tagline and motto (drafted with
  `copywriting`), the voice and tone, and sample copy. A Haiku subagent checks all the
  candidate names in one batch: known products, competitors, domains and GitHub handles.
- No logo, palette, fonts or other visuals. Those come from DESIGN-PLAYBOOK once the flows are
  real.

Gate: I pick the name and voice. Write them and the context profile to `docs/PRODUCT.md`.

## Phase 4: PRD and technical plan

**Step 0: spikes. Prove the hard part before locking anything.** List the 1-3 assumptions
that would break the idea if they turned out false: the sponsor API really does X, the model
reaches the quality we need, the latency fits the magic moment, the data exists. For each one,
a Sonnet subagent writes a throwaway spike in `spikes/<name>/`. Each spike gets about 2 hours,
stays out of the product build, and measures the real number. Log the results in
`docs/research/SPIKES.md` and ASSUMPTIONS.md. If a spike fails, first find another way to build
the *same* idea (another API, precomputing, a different model). Only if none exists, bring it
to me with options; rule 5 still applies.

Then make the key decisions yourself: scope, stack, architecture shape and which tracks we
target. Write them as a summary of about one page. Then hand that summary to a **Sonnet**
subagent to draft `docs/PRD.md` and `docs/ARCHITECTURE.md`, and review and correct its drafts.
A **Haiku** subagent verifies the current versions of every stack choice via context7 and
returns a table.

The PRD scopes the idea I picked at full size. The hard part sits in the Must list, and nothing
from the picked idea gets cut without my approval.

The drafts must be complete and practical enough to guide the whole build:
- Problem, users, user stories, the magic moment, scope split into **Must (demo slice) /
  Should / Could / Won't**, and success criteria tied to the judging rubric
- **User flows:** every flow, step by step, with the screens and states it passes through.
  Each one is marked **core** (the demo path and the main jobs) or secondary. Core flows freeze
  at the core-flow freeze milestone, and DESIGN-PLAYBOOK designs them from the real app.
- A section for each targeted prize track showing deep, not token, use of that sponsor's tech
- Feature specs with acceptance criteria
- The tech stack, with a one-line justification for every choice, verified versions and the
  alternatives we rejected. Defaults unless the hackathon requires otherwise: Supabase for the
  DB, Render for deployment
- The architecture diagram, data model, API contracts, integrations, auth and secrets handling
- Repo structure, environments, CI, deploy and rollback, seed / demo data, and database
  migrations kept in the repo
- **Performance budget:** a target latency for the magic moment (e.g. the result in under 2 s,
  or streamed progress within 300 ms) and page-load targets, set against the spike numbers
- **AI quality** (if the project uses an LLM or other model):
  - an eval set of 20-50 real cases with expected outcomes, plus a scoring script
  - a latency and cost budget per call
  - structured outputs, timeouts, fallbacks and caching
  - prompt-injection handling, because judges will try to break it
  - use the `claude-api` skill for model choice and caching
- **Reliability through the whole judging window,** which can run for days after submission:
  - Hosting that doesn't sleep. Render's free web services spin down when idle, so use a paid
    instance or a verified keep-warm for the window.
  - API keys, credits and free tiers that last until judging ends (dates from RECON).
  - Rate limits and spend caps on every paid API, so a public URL can't drain them.
  - Cached fallbacks for when an external API fails.
  - A demo mode with seeded, deterministic data.
  - Feature flags that hide unfinished features.
  - A judge account, if login is required.
- **Observability:** error tracking (e.g. Sentry's free tier), structured logs, a `/health`
  endpoint, and an uptime check that alerts me
- A risk register (technical, demo, rules, time, team), each risk with a mitigation and a
  fallback
- Milestones, in this order:
  1. **M1, the demo slice**, built around the hardest, most impressive part first, never the
     easiest parts
  2. **Core-flow freeze:** the demo slice works and the core flows stop changing.
     DESIGN-PLAYBOOK starts here. Estimate and reserve the time for design and for
     implementing it. After the freeze, a change to a core flow needs my approval, gets an
     entry in DECISIONS.md and a flag in HANDOFF's design section, so the design track
     re-captures and redesigns that screen
  3. **Feature freeze:** after it, only bug fixes, design implementation, polish and packaging
  4. **Final stretch:** VIDEO-PLAYBOOK, submission and rehearsals

Then a **Sonnet** subagent runs `superpowers:writing-plans` on the approved PRD to produce
`docs/plans/IMPLEMENTATION.md`. Every task has an owner (TEAM mode), dependencies and a
done-definition.

Gate: I review the PRD and plan.

## Phase 5: Team operating model

**SOLO mode:** I am the single human owner. Use parallel subagents (Sonnet implementers) and
git worktrees for independent tasks, and give me a daily focus list. Skip the rest of this
phase.

**TEAM mode (4 people):** a Sonnet subagent drafts `docs/TEAM.md` from this list, and you
review it:
- **Roles,** for example: (1) tech lead / backend and sponsor APIs; (2) frontend engineer who
  builds on the token theme and later implements the Claude Design output with `impeccable`
  and owns motion; (3) design and packaging owner (runs DESIGN-PLAYBOOK and VIDEO-PLAYBOOK,
  brand assets, README visuals, deck); (4) product / research / pitch / QA (competitor
  monitoring, user testing, write-up, rehearsals, demo script). Adjust these to the skills in
  section 1.
- **Ownership map:** which directories and modules each person owns. Shared contracts (API
  types, DB schema, the design token file) are defined first and changed only via PR.
- **Parallel start:** contracts first, then mocks or stubs so frontend and backend move
  independently.
- **Git workflow:** protected `main`, short-lived branches, small PRs, at least one reviewer,
  green CI to merge, conventional commits, and a PR template.
- **Shared Claude Code setup:** everyone uses the committed `.claude/settings.json` and the
  same CLAUDE.md, and keeps subagents on Haiku or Sonnet per PLAYBOOK section 3.
- **Task board:** GitHub Issues / Projects with one issue per plan task, an owner and a
  milestone.
- **Rituals and communication:** a daily sync (done / next / blocked), DECISIONS.md, an M1
  demo-slice review, and how blockers get escalated.

## Phase 6: Documentation and context handoff system

HANDOFF.md already exists (Phase 0). Now finish the handoff system:
- `CLAUDE.md` at the repo root: what the project is, the doc map (including DESIGN-PLAYBOOK
  and VIDEO-PLAYBOOK and when they run), the hard rules (quality bar, the plain token theme
  until DESIGN-PLAYBOOK lands, original assets only with no icon / illustration / animation
  libraries, no AI attribution, Claude Code does not design, the subagent model routing from
  PLAYBOOK section 3), and how to run, test and deploy. Keep it short and point to the other
  docs. DESIGN-PLAYBOOK adds the design rules later.
- Upgrade `docs/HANDOFF.md`: a resume prompt at the top, the current state, in-progress work
  (file and line), the next 3 steps, open questions, known bugs and recent decisions. Once the
  build starts it has one section per active track (build, design, video), plus one per
  workstream in TEAM mode. Each session edits only its own section, because the tracks run in
  parallel.
- `docs/DECISIONS.md` (short ADR entries) and `docs/PROGRESS.md` (a checklist mirroring the
  plan).
- To be written during the build: the README (hero visual and GIF come from DESIGN-PLAYBOOK,
  plus the live link, setup and architecture), API docs if relevant, and contributor setup.

Gate: show me the doc skeletons.

## Phase 7: Launch plan (non-visual)

Visual packaging (thumbnail, README hero, deck, social images) is designed in DESIGN-PLAYBOOK,
and the demo video in VIDEO-PLAYBOOK. This phase prepares everything else. A **Sonnet**
subagent drafts it, and you review and sharpen it. Finish every piece of prose with a
`humanizer` pass, giving it a sample of my writing:
- `docs/LAUNCH.md`:
  - **Surface list** for DESIGN-PLAYBOOK: every surface the submission needs (from RECON's
    submission requirements), with sizes and where it appears
  - **Live demo plan:** seeded data, a guaranteed happy path, an offline / recorded fallback
    and a one-click reset
  - A plan to get 5-10 real people to try it, and how to capture their quotes or metrics
- `docs/submission/WRITEUP.md`: story, what it does, how we built it, challenges and what's
  next, with one clearly labelled section per prize track
- `docs/submission/PITCH.md`: a 2-minute pitch script and a judge Q&A sheet (including "how is
  this different from <strongest competitor>?"). DESIGN-PLAYBOOK builds the deck from it, and
  VIDEO-PLAYBOOK keeps the video's story consistent with it

Gate: I review the launch plan.

## Phase 8: Code quality bar (written into CLAUDE.md and enforced during the build)

- Code reads like it came from one experienced engineer: consistent naming, small focused
  modules, no speculative abstractions, no single-implementation interfaces, no boilerplate
  "for later", no dead or commented-out code
- Comments explain *why*, never *what*; no tutorial-style or emoji comments
- Strict typing, linting and formatting in CI; zero warnings
- Real error handling at trust boundaries; no blanket try/catch that swallows errors
- Tests: one meaningful check per piece of non-trivial logic, plus an end-to-end Playwright
  test of the demo happy path. Full TDD for money, security or parser logic. The tests run:
  - the e2e test: in CI on every PR, and after every deploy against the live URL
  - a scheduled smoke test against production: daily, and hourly during judging
  - the AI eval script: in CI whenever a prompt or model changes, failing below the agreed
    score
- Security: no secrets in the repo, least-privilege keys, RLS on Supabase tables, input
  validation at every trust boundary, and rate limits and spend caps on public endpoints
- **The repo is judged too:**
  - one-command local setup (`.env.example`, a seed script, and a README setup section
    verified on a clean checkout)
  - database migrations committed (Supabase CLI)
  - pinned dependencies with a lockfile
  - a LICENSE if the rules require one
  - a steady, honest commit history through the hackathon, with no giant squashed dumps, as
    evidence for the pre-existing-code rules
- **Design-ready UI** (so DESIGN-PLAYBOOK can restyle the app without touching logic):
  - Every color, font, size, spacing, radius, shadow and duration comes from one token file
    (CSS variables or the stack's equivalent). No raw values in components.
  - The placeholder theme is neutral grey, the system font and no decoration. It's
    obviously temporary, and nobody polishes it.
  - Components are headless or our own thin wrappers, styled only through tokens and one style
    layer each, never with visual decisions mixed into logic.
  - Icons go through one `<Icon name>` component that renders a neutral placeholder until the
    Claude Design set lands.
  - Layouts use the conventional patterns for this kind of product. No visual experiments
    during the build.
- **Original assets only:**
  - No icon, illustration, animation or UI-kit packages: no lucide, heroicons, react-icons,
    Font Awesome, Material Icons, Phosphor, unDraw, Storyset, LottieFiles, or a template's
    default styling, not even temporarily.
  - Every SVG, image and animation comes from the Claude Design export into `src/assets/`
    (or the stack's equivalent), with a one-line source note. A missing asset goes back to
    Claude Design; it never gets a library stand-in.
  - Headless behaviour libraries used for accessibility (e.g. Radix primitives, React Aria)
    are fine, and so is a chart library used as a renderer only, restyled with our tokens via
    `dataviz`.
- **Interaction basics from day one:** every interactive element has focus-visible, disabled
  and loading states, feedback within 100 ms, and skeletons instead of spinners. Motion beyond
  functional feedback waits for DESIGN-PLAYBOOK's motion tokens.
- Small, human-sounding commits with no AI attribution
- Every "done" is verified by running it and showing the output
- A clean repo: tidy root, clear README, no leftover scaffolding

## Phase 9: Red-team review (main; verification goes to subagents)

Review all the docs from phases 1-8 as a skeptical judge and then as a skeptical senior
engineer. Use Grep and targeted reads rather than re-reading every doc in full.
- List the ambiguities and unverified assumptions. Batch the verifiable ones to Haiku or
  Sonnet subagents and ask me about the rest. Update the docs.
- Find contradictions between the PRD, architecture, team plan, launch plan and rules.
- **Ambition check:** put the PRD and plan next to the Phase 2 pick. Did the plan quietly
  shrink it? Is the hard part still in M1? Would a judge describe it as "basically X"? Does it
  still clear RECON's winning bar? Restore anything that was cut without my approval.
- Cut over-engineering in the *implementation*, never in the idea, and flag anything
  under-built that would hurt the demo.
- Check the dependency plan and any scaffold for icon, illustration or animation libraries,
  and the scaffold for the design-ready UI rules.
- **Mock judging:** for each judge (using their public profile), give 3 bullets: their likely
  score against the rubric, how we compare with the top 3 competitors, and their biggest
  criticism.
- Re-score the project, and name the weakest criterion and how to raise it.
- Write the adjustments into the docs and log them in DECISIONS.md.

Gate: show me a summary of the changes and the remaining risks.

## Phase 10: Win assessment

- Give an honest probability of winning the grand prize and each targeted track, with reasons,
  compared with the competitor field.
- Name the top 3-5 things that would most raise the odds, and recommend which to adopt and what
  each costs. Making the project bolder counts as an option, not only making it safer.
- List the human-only actions I must do myself: asking organisers or sponsor mentors early what
  they want, attending workshops or office hours, recruiting test users, and posting progress
  if there's a community prize.
- Apply the ones I approve.

## Phase 11: Endgame plan

- The timeline: M1, the core-flow freeze (DESIGN-PLAYBOOK starts), design implemented, feature
  freeze, VIDEO-PLAYBOOK, the early draft submission and the final submission. Each has a date
  and a buffer
- Competitor re-scans at the midpoint and 48 hours before the deadline via `schedule`. Each run
  is one Sonnet agent that reports only what changed since COMPETITORS.md, plus a rule for when
  a finding is allowed to change our plan
- A submission checklist covering every required field, link, video and repo setting. Submit a
  complete draft early, then update it
- A pitch rehearsal schedule with timed runs, and demo backups (video, screenshots, offline
  build)
- **A hardening pass before submission:**
  - `security-review`, and `/code-review` on everything built since the start
  - an abuse test of the public URL: rate limits, spend caps, prompt injection
  - rotate any key that ever leaked
  - re-verify the PRD's judging-window reliability list
- A final repo cleanup and README pass, including setup tested on a clean checkout

## Phase 12: Pre-build readiness check

Before writing any product code, confirm and show me:
- [ ] Rules checked and no disqualification risk left
- [ ] Spikes done and the hard part proven with measured numbers (SPIKES.md)
- [ ] PRD, architecture, implementation plan, team plan and launch plan approved and
      consistent
- [ ] The idea is still the one picked at the Phase 2 gate, at full size
- [ ] All accounts, API keys, credits and sponsor access obtained (list anything I or a
      teammate must do by hand)
- [ ] Repo created, teammates added (TEAM mode), branch protection on, CI green on an empty
      scaffold, deploy pipeline working end to end (deploy a hello-world first)
- [ ] On that hello-world deploy: error tracking, `/health` and the uptime check are wired,
      and CI runs the e2e test against it
- [ ] The hosting plan covers the whole judging window without sleeping; the credit and key
      expiry dates are checked
- [ ] CLAUDE.md, HANDOFF.md, PRODUCT.md, LAUNCH.md, TEAM.md, the memory entry, and
      DESIGN-PLAYBOOK.md and VIDEO-PLAYBOOK.md in `docs/`
- [ ] Project `.claude/settings.json` committed with attribution off
- [ ] Scaffold has the token file, the plain theme and the `<Icon>` placeholder; no icon,
      illustration or animation library in the dependency plan
- [ ] Core-flow freeze and feature-freeze dates set, with time reserved for DESIGN-PLAYBOOK
      and VIDEO-PLAYBOOK
- [ ] Task board populated, with owners and milestones
- [ ] Demo slice milestone defined around the hard part, with a target date

If everything checks out, say so and give me the Stage 6 resume line. Don't start building in
this session: the build starts fresh, milestone 1 first, with Sonnet implementer subagents and
your review, updating HANDOFF.md as it goes. If something isn't ready, tell me exactly what's
blocking it.

## Phase 13: Build loop (Stage 6+, one milestone per session)

**The demo always works.** `main` is always deployable. If the demo path breaks, fixing it
comes before any new work.

Each build session runs this loop:
1. **Start:** read HANDOFF (the build section), PROGRESS.md and the milestone's issues. State
   the session goal in one line.
2. **Implement:** send independent tasks to Sonnet implementer subagents
   (`superpowers:subagent-driven-development`). Each one works in its own worktree when the
   areas don't overlap. Its brief has the task, the acceptance criteria and the Phase 8 bar.
   You review every diff before it merges.
3. **Verify:** run the tests, lint, type checks and the e2e demo path. Check anything visual or
   interactive in the browser with Playwright. Follow
   `superpowers:verification-before-completion`: show the output, and never claim done without
   it. Bugs go through `superpowers:systematic-debugging`, root cause first. AI changes rerun
   the eval script.
4. **Review:** run `/code-review` on the session's diff, and `security-review` on anything that
   touches auth, secrets, payments or user data.
5. **Ship:** merge, deploy, run the e2e test against the live URL, and check error tracking for
   new errors.
6. **Milestone review**, at the end of each milestone:
   - demo the slice the way a judge would see it, and re-score it against the rubric
   - check the performance budget with real measurements
   - confirm every sponsor-track integration still runs end to end
   - update PROGRESS.md, DECISIONS.md and HANDOFF
7. **Slips:** as soon as you see a milestone will miss its date, tell me, with options: more
   parallel subagents, a new order, moving Could items, or more hours from me. Never quietly
   shrink the idea or the Must list (rule 5). I decide.
8. **Freezes:** at the core-flow freeze, give me the DESIGN-PLAYBOOK resume line (section 3).
   After the feature freeze, only fixes, design implementation, polish and packaging go in.
   Within 48 hours of the deadline, run Phase 11's hardening pass.

# 6. HARD BANS (ideas, copy, assets)

Visual design bans live in DESIGN-PLAYBOOK section 4. These apply everywhere.

**Ideas**
- The cheap-idea patterns in Phase 2, unless the twist would surprise a judge who has seen 50
- Shrinking, simplifying or swapping the picked idea for time reasons without my approval
- Sponsor tech used as a token integration just to tick a track box

**Copy**
- Copy like "Revolutionize", "Seamless", "Unleash", "✨ AI-powered", "Empower", "Elevate"
- Mad-lib headlines ("The AI-powered X for modern Y", "Meet X"), "It's not X, it's Y" reveals,
  rule-of-three slogans, and benefit lines that could belong to any product
- Lorem ipsum anywhere, including seed data

**Originality** (every visual element is made in Claude Design for this project)
- Icon libraries of any kind (lucide, heroicons, Feather, Font Awesome, Material, Phosphor,
  Tabler, react-icons), and redrawing one of their icons
- Illustration libraries and kits (unDraw, Storyset, Humaaans, Blush, Open Peeps), clip art,
  stock photos and vectors, template or UI-kit visuals, Dribbble-style borrowed art
- Marketplace animations (LottieFiles, template motion presets) and AI image-generator output
- Cloning any reference's or competitor's layout, text or artwork; references are for mood only
- Allowed exceptions: licensed typefaces, our own product screenshots, and code libraries
  that add behaviour without visuals (headless UI primitives, a chart renderer we fully
  restyle)

# 7. OUTPUT CONVENTIONS

- All planning docs live in `docs/`, in Markdown, committed to the repo
- Each gate message: what was produced (file paths), key decisions, open questions with
  recommended defaults, and the next phase. Keep it under about 15 lines.

Start with Phase 0, then Phase 1.
````
