// Neutral placeholder until the Claude Design icon set lands; callers already pass the final names.
export default function Icon({ name }: { name: string }) {
  return (
    <span
      aria-hidden="true"
      data-icon={name}
      style={{
        display: 'inline-block',
        width: 'var(--size-icon)',
        height: 'var(--size-icon)',
        background: 'var(--color-placeholder)',
        borderRadius: 'var(--radius-sm)',
        verticalAlign: 'middle',
      }}
    />
  );
}
