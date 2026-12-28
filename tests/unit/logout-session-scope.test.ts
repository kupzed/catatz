import { beforeEach, describe, expect, it, vi } from "vitest";

const { signOutMock, updateMock, eqMock, isMock, getUserMock, cookieStore } =
  vi.hoisted(() => {
    const eqMock = vi.fn();
    const isMock = vi.fn();
    const chain = { eq: eqMock, is: isMock };
    eqMock.mockReturnValue(chain);
    const updateMock = vi.fn(() => chain);
    return {
      signOutMock: vi.fn(),
      updateMock,
      eqMock,
      isMock,
      getUserMock: vi.fn(),
      cookieStore: {
        get: vi.fn(),
        delete: vi.fn(),
        set: vi.fn(),
      },
    };
  });

vi.mock("@/configs/supabase/server", () => ({
  createClient: vi.fn(async () => ({
    auth: {
      getUser: getUserMock,
      signOut: signOutMock,
    },
    from: vi.fn(() => ({ update: updateMock })),
  })),
}));

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => cookieStore),
  headers: vi.fn(async () => new Headers()),
}));

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

vi.mock("next/navigation", () => ({
  redirect: vi.fn(() => {
    throw new Error("NEXT_REDIRECT");
  }),
}));

vi.mock("@/i18n/get-locale", () => ({
  getActionLocale: vi.fn(async () => "id"),
}));

vi.mock("@/i18n/get-dictionary", () => ({
  getDictionary: vi.fn(async () => ({})),
}));

describe("signOut session scope", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    cookieStore.get.mockImplementation((name: string) =>
      name === "device_id" ? { value: "device-current" } : undefined,
    );
    getUserMock.mockResolvedValue({
      data: { user: { id: "user-1" } },
    });
    signOutMock.mockResolvedValue({ error: null });
    isMock.mockResolvedValue({ error: null });
  });

  it("only signs out the current Supabase session and revokes the current device row", async () => {
    const { signOut } = await import("@/actions/auth-action");

    await expect(signOut()).rejects.toThrow("NEXT_REDIRECT");

    expect(signOutMock).toHaveBeenCalledWith({ scope: "local" });
    expect(updateMock).toHaveBeenCalledWith(
      expect.objectContaining({ revoked_at: expect.any(String) }),
    );
    expect(eqMock).toHaveBeenCalledWith("user_id", "user-1");
    expect(eqMock).toHaveBeenCalledWith("device_id", "device-current");
    expect(isMock).toHaveBeenCalledWith("revoked_at", null);
    expect(cookieStore.delete).toHaveBeenCalledWith("device_id");
    expect(cookieStore.delete).toHaveBeenCalledWith("last_ping");
  });
});
