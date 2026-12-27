export const TRASH_RETENTION_DAYS = 30;
export const TRASH_RETENTION_MS = TRASH_RETENTION_DAYS * 24 * 60 * 60 * 1000;

export function isExpiredTrash(deletedAt: string, nowMs = Date.now()): boolean {
  const deletedTime = new Date(deletedAt).getTime();
  if (Number.isNaN(deletedTime)) return false;
  return nowMs - deletedTime >= TRASH_RETENTION_MS;
}

export function getRemainingTrashDays(
  deletedAt: string,
  nowMs = Date.now()
): number {
  const deletedTime = new Date(deletedAt).getTime();
  if (Number.isNaN(deletedTime)) return TRASH_RETENTION_DAYS;
  const elapsed = Math.max(0, nowMs - deletedTime);
  const remainingMs = Math.max(0, TRASH_RETENTION_MS - elapsed);
  return Math.ceil(remainingMs / (24 * 60 * 60 * 1000));
}

export function formatTrashCountdown(
  deletedAt: string,
  nowMs = Date.now()
): string {
  const days = getRemainingTrashDays(deletedAt, nowMs);
  if (days <= 0) return "Expiring today";
  if (days === 1) return "1d left";
  return `${days}d left`;
}
