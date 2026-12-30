import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { UpdatePrompt } from "@/components/pwa/update-prompt";
import { DictionaryProvider } from "@/i18n/client-provider";
import id from "@/i18n/dictionaries/id";
import en from "@/i18n/dictionaries/en";

const pwaState = vi.hoisted(() => ({
  isUpdateAvailable: true,
  triggerUpdate: vi.fn(),
}));

vi.mock("@/components/pwa/sw-provider", () => ({
  usePWA: () => pwaState,
}));

describe("UpdatePrompt", () => {
  afterEach(cleanup);

  beforeEach(() => {
    pwaState.isUpdateAvailable = true;
    pwaState.triggerUpdate.mockClear();
  });

  it("keeps update controls below the device safe area", () => {
    render(<UpdatePrompt />);

    const prompt = screen.getByRole("status");

    expect(prompt).toHaveAttribute("data-slot", "pwa-update-prompt");
    expect(prompt.className).toContain("pt-[env(safe-area-inset-top)]");
    expect(
      screen.getByRole("button", { name: "Perbarui Sekarang" }),
    ).toBeVisible();
  });

  it("allows the prompt to be dismissed without triggering an update", () => {
    render(<UpdatePrompt />);

    fireEvent.click(screen.getByRole("button", { name: "Nanti" }));

    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(pwaState.triggerUpdate).not.toHaveBeenCalled();
  });

  it("renders the update prompt in English when the user locale is English", () => {
    render(
      <DictionaryProvider locale="en" dict={en}>
        <UpdatePrompt />
      </DictionaryProvider>,
    );

    expect(screen.getByText(en.pwa.updatePrompt.available)).toBeVisible();
    expect(
      screen.getByRole("button", { name: en.pwa.updatePrompt.updateNow }),
    ).toBeVisible();

    fireEvent.click(
      screen.getByRole("button", { name: en.pwa.updatePrompt.updateNow }),
    );
    expect(pwaState.triggerUpdate).toHaveBeenCalledTimes(1);

    fireEvent.click(
      screen.getByRole("button", { name: en.pwa.updatePrompt.later }),
    );
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("renders the update prompt in Indonesian when the user locale is Indonesian", () => {
    render(
      <DictionaryProvider locale="id" dict={id}>
        <UpdatePrompt />
      </DictionaryProvider>,
    );

    expect(screen.getByText(id.pwa.updatePrompt.available)).toBeVisible();
    expect(
      screen.getByRole("button", { name: id.pwa.updatePrompt.updateNow }),
    ).toBeVisible();
    expect(
      screen.getByRole("button", { name: id.pwa.updatePrompt.later }),
    ).toBeVisible();
  });
});
