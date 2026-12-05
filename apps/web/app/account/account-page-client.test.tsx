import { fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithI18n } from "@/components/atlas/test-utils";
import { AccountPageClient } from "./account-page-client";

const mocks = vi.hoisted(() => ({
  addPasskey: vi.fn(),
  refresh: vi.fn(),
  replace: vi.fn(),
  signOut: vi.fn(),
  signUp: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mocks.replace, refresh: mocks.refresh }),
}));

vi.mock("@/lib/auth-client", () => ({
  authClient: {
    passkey: { addPasskey: mocks.addPasskey },
    signOut: mocks.signOut,
    signUp: { email: mocks.signUp },
  },
}));

beforeEach(() => {
  vi.clearAllMocks();
});

describe("AccountPageClient", () => {
  it("converts a guest session to a password account", async () => {
    mocks.signUp.mockResolvedValue({ data: {}, error: null });
    renderWithI18n(
      <AccountPageClient name="Guest" email="guest@example.invalid" isAnonymous />,
    );

    fireEvent.change(screen.getByLabelText("Nom complet"), {
      target: { value: "Aina Learner" },
    });
    fireEvent.change(screen.getByLabelText("Adresse e-mail"), {
      target: { value: "learner@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Mot de passe (8 caractères minimum)"), {
      target: { value: "secure-password" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Continuer" }));

    await waitFor(() => expect(mocks.signUp).toHaveBeenCalledWith({
      name: "Aina Learner",
      email: "learner@example.com",
      password: "secure-password",
      callbackURL: "/account",
    }));
    expect((await screen.findByRole("status")).textContent).toBe(
      "Votre compte est créé et les données de cette session lui sont associées.",
    );
    expect(mocks.refresh).toHaveBeenCalledOnce();
  });

  it("offers a passkey for a signed-in account", async () => {
    mocks.addPasskey.mockResolvedValue({ data: {}, error: null });
    renderWithI18n(
      <AccountPageClient
        name="Aina Learner"
        email="learner@example.com"
        isAnonymous={false}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Ajouter une passkey" }));

    await waitFor(() => expect(mocks.addPasskey).toHaveBeenCalledWith({ name: "Olympe" }));
    expect((await screen.findByRole("status")).textContent).toBe(
      "Passkey ajoutée à votre compte.",
    );
  });
});
