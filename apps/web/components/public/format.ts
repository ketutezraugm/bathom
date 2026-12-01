import type { Report } from '../../lib/data';

export const usd = (n: number) =>
  n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
export const pct = (bps: number) => `${(bps / 100).toFixed(3)}%`;
export const num = (n: number) => n.toLocaleString('en-US');
export const shortHash = (v: string) => `${v.slice(0, 6)}�${v.slice(-4)}`;
export const usdc = (micros: number) => (micros / 1e6).toFixed(2);

const hh = (h: number) => String(h % 24).padStart(2, '0');
export const hourRange = (iso: string) => {
  const h = new Date(iso).getUTCHours();
  return `${hh(h)}:00-${hh(h + 1)}:00`;
};

/** The pay-agent's payment statuses (ARCHITECTURE: payments table), in words. */
export function paymentWords(p: Report['payment']) {
  switch (p?.status) {
    case 'payment-safe':
      return 'Paid through HSP.';
    case 'payment-failed':
      return 'Payment failed.';
    case 'skipped_zero':
      return 'Nothing to pay.';
    case 'paused_for_owner':
      return 'Waiting for the client owner’s approval.';
    default:
      return 'Payment not made yet.';
  }
}
