import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import { DarkmodeToggle } from "@/components/common/darkmode-toggle";
import { DictionaryProvider } from "@/i18n/client-provider";
import en from "@/i18n/dictionaries/en";

const mocks = vi.hoisted(() => ({
  setTheme: vi.fn(),
  updateUserPreferences: vi.fn(),
  toastError: vi.fn(),
}));

vi.mock("next-themes", () => ({
  useTheme: () => ({
    theme: "system",
    setTheme: mocks.setTheme,
  }),
}));

vi.mock("@/actions/preference-action", () => ({
  updateUserPreferences: mocks.updateUserPreferences,
}));

vi.mock("sonner", () => ({
  toast: { error: mocks.toastError },
}));

vi.mock("@/components/ui/tooltip", () => ({
  Tooltip: ({ children }: { children?: ReactNode }) => <>{children}</>,
  TooltipTrigger: ({ children }: { children?: ReactNode }) => <>{children}</>,
  TooltipContent: ({ children }: { children?: ReactNode }) => (
    <span>{children}</span>
  ),
}));

vi.mock("@/components/ui/dropdown-menu", () => ({
  DropdownMenu: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
  DropdownMenuTrigger: ({ children }: { children?: ReactNode }) => (
    <div>{children}</div>
  ),
  DropdownMenuContent: ({ children }: { children?: ReactNode }) => (
    <div>{children}</div>
  ),
  DropdownMenuItem: ({
    children,
    onClick,
  }: {
    children?: ReactNode;
    onClick?: () => void;
  }) => (
    <button type="button" onClick={onClick}>
      {children}
    </button>
  ),
}));

function renderToggle(persistPreference?: boolean) {
  return render(
    <DictionaryProvider locale="en" dict={en}>
      <DarkmodeToggle persistPreference={persistPreference} />
    </DictionaryProvider>,
  );
}

describe("DarkmodeToggle", () => {
  beforeEach(() => {
    mocks.setTheme.mockReset();
    mocks.updateUserPreferences.mockReset();
    mocks.toastError.mockReset();
  });

  afterEach(() => {
    cleanup();
  });

  it("updates local theme without persisting preference on auth pages", async () => {
    const user = userEvent.setup();
    renderToggle(false);

    const darkOption = await screen.findByRole("button", {
      name: en.theme.dark,
    });
    await user.click(darkOption);

    expect(mocks.setTheme).toHaveBeenCalledWith("dark");
    await act(async () => {
      await Promise.resolve();
    });
    expect(mocks.updateUserPreferences).not.toHaveBeenCalled();
    expect(mocks.toastError).not.toHaveBeenCalled();
  });

  it("persists theme preference by default and surfaces failures", async () => {
    mocks.updateUserPreferences.mockResolvedValue({
      success: false,
      error: "Unauthenticated. Please sign in again.",
    });
    const user = userEvent.setup();
    renderToggle();

    const darkOption = await screen.findByRole("button", {
      name: en.theme.dark,
    });
    await user.click(darkOption);

    expect(mocks.setTheme).toHaveBeenCalledWith("dark");
    await waitFor(() => {
      expect(mocks.updateUserPreferences).toHaveBeenCalledWith({
        theme: "dark",
      });
    });
    await waitFor(() => {
      expect(mocks.toastError).toHaveBeenCalledWith(
        "Unauthenticated. Please sign in again.",
      );
    });
  });
});
