/** First day of each of the last `count` closed months (UTC, ISO strings), newest first. */
export function closedMonths(count: number, now = new Date()): string[] {
  const months: string[] = [];
  for (let i = 1; i <= count; i++) {
    months.push(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1)).toISOString());
  }
  return months;
}
