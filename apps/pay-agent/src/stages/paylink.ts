// Stub until T26 wires the real stage.
export const run = async () => ({
  next: 'done' as const,
  patch: { status: 'hsp_not_wired' },
});
