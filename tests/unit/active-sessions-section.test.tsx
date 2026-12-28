import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DictionaryProvider } from "@/i18n/client-provider";
import id from "@/i18n/dictionaries/id";
import { ActiveSessionsSection } from "@/app/(dashboard)/settings/_components/active-sessions-section";

const {
  getActiveSessionsMock,
  revokeSessionMock,
  revokeAllOtherSessionsMock,
} = vi.hoisted(() => ({
  getActiveSessionsMock: vi.fn(),
  revokeSessionMock: vi.fn(),
  revokeAllOtherSessionsMock: vi.fn(),
}));

vi.mock("@/actions/session-action", () => ({
  getActiveSessions: getActiveSessionsMock,
  revokeSession: revokeSessionMock,
  revokeAllOtherSessions: revokeAllOtherSessionsMock,
}));

vi.mock("sonner", () => ({
  toast: {
    error: vi.fn(),
    success: vi.fn(),
  },
}));

const now = new Date().toISOString();

const currentSession = {
  id: "session-current",
  device_id: "device-current",
  device_name: "MacBook Pro",
  browser: "Safari 27.0.1",
  os: "macOS 10.15.7",
  location: null,
  last_active_at: now,
};

const otherSession = {
  id: "session-other",
  device_id: "device-other",
  device_name: "Windows Device",
  browser: "Chrome 157.0.0",
  os: "Windows 10",
  location: null,
  last_active_at: now,
};

function renderSection() {
  return render(
    <DictionaryProvider locale="id" dict={id}>
      <ActiveSessionsSection />
    </DictionaryProvider>,
  );
}

describe("ActiveSessionsSection", () => {
  beforeEach(() => {
    getActiveSessionsMock.mockReset();
    revokeSessionMock.mockReset();
    revokeAllOtherSessionsMock.mockReset();
  });

  afterEach(() => {
    cleanup();
  });

  it("shows Logout All when there is a single other session", async () => {
    getActiveSessionsMock.mockResolvedValue({
      success: true,
      data: {
        sessions: [currentSession, otherSession],
        current_device_id: "device-current",
      },
    });

    renderSection();

    await waitFor(() => {
      expect(
        screen.getByRole("button", {
          name: id.settings.sessions.terminateAllButton,
        }),
      ).toBeInTheDocument();
    });
  });

  it("hides Logout All when only the current device exists", async () => {
    getActiveSessionsMock.mockResolvedValue({
      success: true,
      data: {
        sessions: [currentSession],
        current_device_id: "device-current",
      },
    });

    renderSection();

    await waitFor(() => {
      expect(
        screen.getByText(id.settings.sessions.currentDeviceTitle),
      ).toBeInTheDocument();
    });

    expect(
      screen.queryByRole("button", {
        name: id.settings.sessions.terminateAllButton,
      }),
    ).not.toBeInTheDocument();
  });

  it("uses localized fallback text and does not fake a location", async () => {
    getActiveSessionsMock.mockResolvedValue({
      success: true,
      data: {
        sessions: [
          {
            ...currentSession,
            os: null,
            browser: null,
            location: null,
          },
        ],
        current_device_id: "device-current",
      },
    });

    renderSection();

    await waitFor(() => {
      expect(
        screen.getByText(
          `${id.settings.sessions.unknownOs} • ${id.settings.sessions.unknownBrowser}`,
        ),
      ).toBeInTheDocument();
    });

    expect(screen.queryByText("Indonesia")).not.toBeInTheDocument();
  });
});
