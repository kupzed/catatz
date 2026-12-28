import { describe, expect, it } from "vitest";
import {
  getSessionCutoffIso,
  isSessionActive,
  isSessionStale,
  SESSION_RETENTION_DAYS,
} from "@/lib/session-policy";

const NOW = new Date("2026-12-28T12:00:00.000Z");
const MS_PER_DAY = 24 * 60 * 60 * 1000;

describe("session-policy", () => {
  it("computes a cutoff 30 days before now", () => {
    const expected = new Date(
      NOW.getTime() - SESSION_RETENTION_DAYS * MS_PER_DAY,
    ).toISOString();

    expect(getSessionCutoffIso(NOW)).toBe(expected);
  });

  it("treats sessions at exactly 30 days as not stale", () => {
    const lastActive = new Date(
      NOW.getTime() - SESSION_RETENTION_DAYS * MS_PER_DAY,
    ).toISOString();

    expect(isSessionStale(lastActive, null, NOW)).toBe(false);
  });

  it("treats sessions older than 30 days as stale", () => {
    const lastActive = new Date(
      NOW.getTime() - SESSION_RETENTION_DAYS * MS_PER_DAY - 1,
    ).toISOString();

    expect(isSessionStale(lastActive, null, NOW)).toBe(true);
  });

  it("falls back to created_at when last_active_at is missing", () => {
    const createdAt = new Date(NOW.getTime() - 31 * MS_PER_DAY).toISOString();

    expect(isSessionStale(null, createdAt, NOW)).toBe(true);
    expect(
      isSessionStale(undefined, new Date(NOW.getTime()).toISOString(), NOW),
    ).toBe(false);
  });

  it("treats missing or invalid timestamps as stale", () => {
    expect(isSessionStale(null, null, NOW)).toBe(true);
    expect(isSessionStale("not-a-date", "also-bad", NOW)).toBe(true);
  });

  it("returns false for active rows and true for revoked or stale rows", () => {
    const fresh = new Date(NOW.getTime() - MS_PER_DAY).toISOString();
    const stale = new Date(NOW.getTime() - 31 * MS_PER_DAY).toISOString();

    expect(
      isSessionActive(
        { revoked_at: null, last_active_at: fresh, created_at: fresh },
        NOW,
      ),
    ).toBe(true);
    expect(
      isSessionActive(
        {
          revoked_at: NOW.toISOString(),
          last_active_at: fresh,
          created_at: fresh,
        },
        NOW,
      ),
    ).toBe(false);
    expect(
      isSessionActive(
        { revoked_at: null, last_active_at: stale, created_at: stale },
        NOW,
      ),
    ).toBe(false);
  });
});
