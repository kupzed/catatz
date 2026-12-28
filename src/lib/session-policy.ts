export const SESSION_RETENTION_DAYS = 30;
export const SESSION_HEARTBEAT_INTERVAL_MS = 5 * 60 * 1000;

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function getSessionCutoffIso(now: Date = new Date()): string {
  return new Date(now.getTime() - SESSION_RETENTION_DAYS * MS_PER_DAY).toISOString();
}

function parseTimestamp(value: string | null | undefined): number | null {
  if (!value) {
    return null;
  }

  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? null : parsed;
}

export function isSessionStale(
  lastActiveAt: string | null | undefined,
  createdAt: string | null | undefined,
  now: Date = new Date(),
): boolean {
  const reference = parseTimestamp(lastActiveAt) ?? parseTimestamp(createdAt);

  if (reference === null) {
    return true;
  }

  return now.getTime() - reference > SESSION_RETENTION_DAYS * MS_PER_DAY;
}

export function isSessionActive(
  row: {
    revoked_at: string | null;
    last_active_at: string | null;
    created_at?: string | null;
  },
  now: Date = new Date(),
): boolean {
  return (
    row.revoked_at === null &&
    !isSessionStale(row.last_active_at, row.created_at ?? null, now)
  );
}
