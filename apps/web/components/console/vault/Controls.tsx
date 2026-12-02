'use client';

import { hashkey } from '@bathom/shared';
import { createContext, useContext, useState, type ReactNode } from 'react';
import type { Address, Hex, WalletClient } from 'viem';
import vaultAbi from '../../../../../packages/shared/src/abi/BathomVault.json';
import CopyHash from '../../CopyHash';
import Icon from '../../Icon';
import ui from '../../ui.module.css';
import { connect, txUrl } from '../chat/wallet';
import s from './vault.module.css';

type Fn = 'pause' | 'unpause' | 'trip';
type Step = Fn | 'connect' | 'switch';
type Wallet = { client: WalletClient; account: Address; chainId: number };
type Vault = { vault: Address; owner: Address; paused: boolean; tripData: Hex; tripLink: string };
type Ctx = Vault & {
  wallet: Wallet | null;
  busy: Step | null;
  sent: { fn: Fn; hash: string } | null;
  error: { step: Step; message: string } | null;
  wrongNet: boolean;
  connectWallet: () => void;
  switchNet: () => void;
  run: (fn: Fn) => void;
};

const VaultContext = createContext<Ctx | null>(null);
function useVault() {
  const c = useContext(VaultContext);
  if (!c) throw new Error('Vault controls need <VaultWallet>');
  return c;
}

const short = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`;
// The page is read on the server, so it shows the new state only after a reload.
const sentText: Record<Fn, string> = {
  pause:
    'Pause sent. Once it confirms, the liquidity is back in the vault and the agent makes no changes. Reload to see the new state.',
  unpause:
    'Unpause sent. Once it confirms, the agent resumes at the next block. Reload to see the new state.',
  trip: 'trip() sent. If value is below the stop-loss line, it pulls the liquidity out. Reload to see the new state.',
};

/** One wallet connection shared by the Owner controls and Stop-loss panels. */
export function VaultWallet({ children, ...v }: Vault & { children: ReactNode }) {
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [busy, setBusy] = useState<Step | null>(null);
  const [sent, setSent] = useState<Ctx['sent']>(null);
  const [error, setError] = useState<Ctx['error']>(null);

  async function guard(step: Step, work: () => Promise<void>) {
    setBusy(step);
    setError(null);
    try {
      await work();
    } catch (e) {
      setError({ step, message: (e as Error).message });
    } finally {
      setBusy(null);
    }
  }

  const connectWallet = () =>
    guard('connect', async () => {
      const w = await connect();
      setWallet({ ...w, chainId: await w.client.getChainId() });
    });

  const switchNet = () =>
    guard('switch', async () => {
      if (!wallet) return;
      try {
        await wallet.client.switchChain({ id: hashkey.id });
      } catch {
        await wallet.client.addChain({ chain: hashkey }); // the wallet did not know chain 177
      }
      setWallet({ ...wallet, chainId: await wallet.client.getChainId() });
    });

  const run = (fn: Fn) =>
    guard(fn, async () => {
      if (!wallet) return;
      const hash = await wallet.client.writeContract({
        address: v.vault,
        abi: vaultAbi,
        functionName: fn,
        account: wallet.account,
        chain: hashkey,
      });
      setSent({ fn, hash });
    });

  const wrongNet = !!wallet && wallet.chainId !== hashkey.id;
  return (
    <VaultContext.Provider
      value={{ ...v, wallet, busy, sent, error, wrongNet, connectWallet, switchNet, run }}
    >
      {children}
    </VaultContext.Provider>
  );
}

/** Result of the last transaction and any wallet error, for the panel that owns it. */
function Outcome({ trip = false }: { trip?: boolean }) {
  const { sent, error } = useVault();
  return (
    <>
      {sent && (sent.fn === 'trip') === trip && (
        <p role="status">
          {sentText[sent.fn]}{' '}
          <a
            className={ui.mono}
            href={txUrl(sent.hash)}
            target="_blank"
            rel="noreferrer"
            aria-label="View transaction"
          >
            tx <Icon name="link-out" size="sm" />
          </a>{' '}
          <CopyHash value={sent.hash} label="transaction hash" />
        </p>
      )}
      {error && (error.step === 'trip') === trip && <p role="alert">{error.message}</p>}
    </>
  );
}

export function OwnerControls() {
  const { wallet, owner, paused, busy, wrongNet, connectWallet, switchNet, run } = useVault();
  const isOwner = !!wallet && wallet.account.toLowerCase() === owner.toLowerCase();
  const block = !wallet
    ? 'Connect the owner wallet first.'
    : wrongNet
      ? 'Switch the wallet to HashKey Chain (177) first.'
      : !isOwner
        ? 'The connected account is not the vault owner.'
        : null;
  const fn = paused ? 'unpause' : 'pause';
  const off = !!block || busy !== null;
  return (
    <section className={`${ui.panel} ${s.panel}`} aria-labelledby="own-h">
      <h2 id="own-h">Owner controls</h2>
      <p>
        Pause pulls the liquidity out of the pool into the vault and stops the agent. Unpause lets
        the agent deploy it again and resets the stop-loss high to today’s value. Both need the
        owner wallet.
      </p>
      <div className={s.actions}>
        <button
          type="button"
          className={wallet ? ui.outline : ui.primary}
          disabled={!!wallet || busy !== null}
          onClick={connectWallet}
        >
          {wallet
            ? `Connected ${short(wallet.account)}`
            : busy === 'connect'
              ? 'Connecting...'
              : 'Connect wallet'}
        </button>
        <button
          type="button"
          className={off ? ui.outline : ui.primary}
          disabled={off}
          aria-describedby="ctl-why"
          onClick={() => run(fn)}
        >
          {busy === fn ? 'Waiting for wallet...' : paused ? 'Unpause' : 'Pause'}
        </button>
      </div>
      <p id="ctl-why" className={`${ui.muted} ${ui.stamp}`}>
        {block}
      </p>
      {wallet && !wrongNet && !isOwner && (
        <p role="alert" className={s.strong}>
          The connected account ({short(wallet.account)}) is not the vault owner. Switch to{' '}
          {short(owner)} in your wallet, then connect again.
        </p>
      )}
      {wrongNet && (
        <div role="alert" className={s.alertRow}>
          <p>Your wallet is on chain {wallet?.chainId}. The vault is on HashKey Chain (177).</p>
          <button type="button" className={ui.outline} disabled={busy !== null} onClick={switchNet}>
            {busy === 'switch' ? 'Waiting for wallet...' : 'Switch to HashKey Chain (177)'}
          </button>
        </div>
      )}
      <Outcome />
    </section>
  );
}

export function TripControl() {
  const { wallet, busy, wrongNet, tripData, tripLink, run } = useVault();
  return (
    <>
      {wallet ? (
        <button
          type="button"
          className={`${ui.outline} ${s.fit}`}
          disabled={busy !== null || wrongNet}
          onClick={() => run('trip')}
        >
          {busy === 'trip' ? 'Waiting for wallet...' : 'Call trip()'}
        </button>
      ) : (
        <p>
          No wallet connected. Calldata for <span className={s.code}>trip()</span>:{' '}
          <CopyHash value={tripData} label="trip() calldata" />.{' '}
          <a href={tripLink} target="_blank" rel="noreferrer">
            Open the write tab on Blockscout
          </a>
        </p>
      )}
      <Outcome trip />
    </>
  );
}
