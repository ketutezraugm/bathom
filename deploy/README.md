# pay-agent on a fixed-IP VPS

The HSP allowlist needs a fixed source IP (D17), so pay-agent runs on a small VPS, not Render.

## First install (Ubuntu, as root)

```sh
curl -fsSL https://get.docker.com | sh
git clone <repo-url> /opt/bathom && cd /opt/bathom
docker build -f apps/pay-agent/Dockerfile -t bathom-pay-agent .
mkdir -p /etc/bathom /var/lib/bathom && chown 1000:1000 /var/lib/bathom
install -m 600 /dev/null /etc/bathom/pay-agent.env
nano /etc/bathom/pay-agent.env
```

`pay-agent.env` holds only the payer-side names (values from your password store, never the repo):

```
RPC_URL=https://mainnet.hsk.xyz
VAULT_ADDRESS=
CLIENT_OWNER_ADDRESS=
PAYER_PRIVATE_KEY=
HSP_MCP_URL=https://mcp-qa.hashkeymerchant.com/
TERMS_URL=
PINNED_TERMS_HASH=
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
SENTRY_DSN=
HSP_LIVE=false
```


```sh
cp deploy/pay-agent.service /etc/systemd/system/
systemctl daemon-reload && systemctl enable --now pay-agent
systemctl status pay-agent
```

## Update

```sh
cd /opt/bathom && git pull && docker build -f apps/pay-agent/Dockerfile -t bathom-pay-agent . && systemctl restart pay-agent
```

## HSP allowlist

Get the VPS IP (`curl -4 ifconfig.me`) and add it as a NEW row in the HSP QA sheet (Team `Bathom`, Environment `QA`). Never edit an old row (D11). Keep `HSP_LIVE=false` until a green check appears on the row.
