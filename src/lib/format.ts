const inrFormatter = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 0,
});

/** Format a rupee amount using Indian 2-2-3 comma grouping (`Rs 1,25,000`). */
export function formatInr(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
  return `Rs ${inrFormatter.format(safe)}`;
}

/** Format a per-day rental rate (`Rs 1,500 / day`). */
export function formatDailyRate(amount: number): string {
  return `${formatInr(amount)} / day`;
}
