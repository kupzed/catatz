import { describe, expect, it, vi } from "vitest";
import { getLocale } from "@/i18n/get-locale";

vi.mock("@/configs/supabase/server", () => ({
  createClient: vi.fn(),
}));

type LocaleClient = NonNullable<Parameters<typeof getLocale>[0]>;

function createMockClient(options: {
  user: { id: string } | null;
  language?: string | null;
}) {
  const maybeSingle = vi.fn().mockResolvedValue({
    data:
      options.language === undefined || options.language === null
        ? null
        : { language: options.language },
  });
  const eq = vi.fn().mockReturnValue({ maybeSingle });
  const select = vi.fn().mockReturnValue({ eq });
  const from = vi.fn().mockReturnValue({ select });

  const client = {
    auth: {
      getUser: vi.fn().mockResolvedValue({ data: { user: options.user } }),
    },
    from,
  };

  return {
    client: client as unknown as LocaleClient,
    from,
    select,
    eq,
  };
}

describe("getLocale", () => {
  it("defaults unauthenticated visitors to English", async () => {
    const { client, from } = createMockClient({ user: null });

    await expect(getLocale(client)).resolves.toBe("en");
    expect(from).not.toHaveBeenCalled();
  });

  it("uses the stored user preference for authenticated users", async () => {
    const { client, from, select, eq } = createMockClient({
      user: { id: "user-1" },
      language: "en",
    });

    await expect(getLocale(client)).resolves.toBe("en");
    expect(from).toHaveBeenCalledWith("user_preferences");
    expect(select).toHaveBeenCalledWith("language");
    expect(eq).toHaveBeenCalledWith("user_id", "user-1");
  });

  it("supports Indonesian preference for authenticated users", async () => {
    const { client } = createMockClient({
      user: { id: "user-1" },
      language: "id",
    });

    await expect(getLocale(client)).resolves.toBe("id");
  });

  it("keeps Indonesian as the authenticated default when no preference row exists", async () => {
    const { client } = createMockClient({ user: { id: "user-1" } });

    await expect(getLocale(client)).resolves.toBe("id");
  });

  it("falls back to Indonesian when preference lookup fails", async () => {
    const client = {
      auth: {
        getUser: vi.fn().mockRejectedValue(new Error("network error")),
      },
    } as unknown as LocaleClient;

    await expect(getLocale(client)).resolves.toBe("id");
  });
});
