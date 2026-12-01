// Drawn for Bathom on a 20-unit grid with a 2-unit stroke (docs/design/assets/icons).
const paths = {
  alert: 'M10 3v9M10 16v.01',
  check: 'M4 10.5l4 4L16 6',
  chevron: 'M8 5l5 5-5 5',
  close: 'M5 5l10 10M15 5L5 15',
  copy: 'M7 7h9v9H7zM4 13V4h9',
  'hour-held': 'M3 12a7 7 0 0 1 14 0M8 13v4M12 13v4',
  'hour-paid': 'M3 12a7 7 0 0 1 14 0M7 14l2.5 2.5L14 11',
  'link-out': 'M11 4h5v5M16 4l-7 7M14 12v4H4V6h4',
  minus: 'M4 10h12',
  pause: 'M7 5v10M13 5v10',
  ping: 'M10 15v.01M6 15a4 4 0 0 1 8 0M2 15a8 8 0 0 1 16 0',
  plus: 'M4 10h12M10 4v12',
  unpause: 'M7 5l8 5-8 5z',
  wallet: 'M3 6h14v11H3zM3 6l10-3v3M13 11.5h.01',
} as const;

export type IconName = keyof typeof paths;

export default function Icon({ name, size = 'md' }: { name: IconName; size?: 'sm' | 'md' }) {
  const side = size === 'sm' ? 'var(--size-icon-sm)' : 'var(--size-icon)';
  return (
    <svg
      viewBox="0 0 20 20"
      style={{ width: side, height: side, flex: 'none' }}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
}
