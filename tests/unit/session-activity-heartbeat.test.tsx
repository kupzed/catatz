import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SessionActivityHeartbeat } from "@/components/common/session-activity-heartbeat";
import { SESSION_HEARTBEAT_INTERVAL_MS } from "@/lib/session-policy";

const { pingSessionActivityMock } = vi.hoisted(() => ({
  pingSessionActivityMock: vi.fn(),
}));

vi.mock("@/actions/session-action", () => ({
  pingSessionActivity: pingSessionActivityMock,
}));

async function flushMicrotasks() {
  await Promise.resolve();
  await Promise.resolve();
}

describe("SessionActivityHeartbeat", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    pingSessionActivityMock.mockReset();
    pingSessionActivityMock.mockResolvedValue(undefined);
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("pings on mount, on interval, and stops after unmount", async () => {
    let view: ReturnType<typeof render>;

    await act(async () => {
      view = render(<SessionActivityHeartbeat />);
      await flushMicrotasks();
    });

    expect(pingSessionActivityMock).toHaveBeenCalledTimes(1);

    await act(async () => {
      vi.advanceTimersByTime(SESSION_HEARTBEAT_INTERVAL_MS);
      await flushMicrotasks();
    });

    expect(pingSessionActivityMock).toHaveBeenCalledTimes(2);

    view!.unmount();

    await act(async () => {
      vi.advanceTimersByTime(SESSION_HEARTBEAT_INTERVAL_MS * 2);
      await flushMicrotasks();
    });

    expect(pingSessionActivityMock).toHaveBeenCalledTimes(2);
  });

  it("pings again when the window regains focus", async () => {
    await act(async () => {
      render(<SessionActivityHeartbeat />);
      await flushMicrotasks();
    });

    expect(pingSessionActivityMock).toHaveBeenCalledTimes(1);

    await act(async () => {
      window.dispatchEvent(new Event("focus"));
      await flushMicrotasks();
    });

    expect(pingSessionActivityMock).toHaveBeenCalledTimes(2);
  });
});
