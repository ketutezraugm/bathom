'use client';

import { hashkey } from '@bathom/shared';
import { useState } from 'react';
import type { Address, Hex, WalletClient } from 'viem';
import vaultAbi from '../../../../../packages/shared/src/abi/BathomVault.json';
import { connect, txUrl } from '../chat/wallet';
import s from './vault.module.css';

type Wallet = { client: WalletClient; account: Address };
type Props = { vault: Address; owner: Address; paused: boolean; tripData: Hex; tripLink: string };

export default function Controls({ vault, owner, paused, tripData, tripLink }: Props) {
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [hash, setHash] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run(fn: 'pause' | 'unpause' | 'trip') {
    if (!wallet) return;
    setBusy(fn);
    setError(null);
    try {
      setHash(
        await wallet.client.writeContract({
          address: vault,
          abi: vaultAbi,
          functionName: fn,
          account: wallet.account,
          chain: hashkey,
        }),
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  async function connectWallet() {
    setBusy('connect');
    setError(null);
    try {
      setWallet(await connect());
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  const ownerBlock = !wallet
    ? 'Connect the owner wallet first.'
    : wallet.account.toLowerCase() !== owner.toLowerCase()
      ? 'The connected account is not the vault owner.'
      : null;
  const pauseReason = ownerBlock ?? (paused ? 'The vault is already paused.' : null);
  const unpauseReason = ownerBlock ?? (paused ? null : 'The vault is not paused.');

  const ownerButton = (fn: 'pause' | 'unpause', label: string, reason: string | null) => (
    <div>
      <button
        className={s.button}
        disabled={!!reason || busy !== null}
        onClick={() => run(fn)}
        aria-describedby={`${fn}-why`}
      >
        {busy === fn ? 'Waiting for wallet...' : label}
      </button>
      <div id={`${fn}-why`} className={s.muted}>
        {reason}
      </div>
    </div>
  );

  return (
    <section className={s.card}>
      <h2>Owner controls</h2>
      <div className={s.row}>
        <button className={s.button} disabled={!!wallet || busy !== null} onClick={connectWallet}>
          {wallet
            ? `Connected ${wallet.account.slice(0, 8)}...`
            : busy === 'connect'
              ? 'Connecting...'
              : 'Connect wallet'}
        </button>
        {ownerButton('pause', 'Pause', pauseReason)}
        {ownerButton('unpause', 'Unpause', unpauseReason)}
      </div>
      <h3>Stop-loss</h3>
      <p className={s.muted}>
        Anyone can call <code>trip()</code>. It only works once value is below the stop-loss
        threshold.
      </p>
      {wallet ? (
        <div>
          <button className={s.button} disabled={busy !== null} onClick={() => run('trip')}>
            {busy === 'trip' ? 'Waiting for wallet...' : 'Call trip()'}
          </button>
        </div>
      ) : (
        <div className={s.muted}>
          No wallet connected. Calldata for <code>trip()</code>:{' '}
          <span className={s.mono}>{tripData}</span>.{' '}
          <a href={tripLink} target="_blank" rel="noreferrer">
            Open the write tab on Blockscout
          </a>
        </div>
      )}
      {hash && (
        <p>
          Submitted:{' '}
          <a href={txUrl(hash)} target="_blank" rel="noreferrer" className={s.mono}>
            {hash}
          </a>
        </p>
      )}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
