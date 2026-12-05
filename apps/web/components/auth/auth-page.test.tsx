import { fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuthPage } from "./auth-page";
import { renderWithI18n } from "@/components/atlas/test-utils";

const mocks = vi.hoisted(() => ({
  anonymous: vi.fn(),
  emailOtp: vi.fn(),
  passkey: vi.fn(),
  passwordSignIn: vi.fn(),
  refresh: vi.fn(),
  replace: vi.fn(),
  sendOtp: vi.fn(),
  signUpEmail: vi.fn(),
  social: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mocks.replace, refresh: mocks.refresh }),
}));

vi.mock("@/lib/auth-client", () => ({
  authClient: {
    emailOtp: { sendVerificationOtp: mocks.sendOtp },
    signIn: {
      anonymous: mocks.anonymous,
      email: mocks.passwordSignIn,
      emailOtp: mocks.emailOtp,
      passkey: mocks.passkey,
      social: mocks.social,
    },
    signUp: { email: mocks.signUpEmail },
  },
}));

const successfulResult = { data: {}, error: null };

beforeEach(() => {
  vi.clearAllMocks();
});

describe("AuthPage", () => {
  it("signs in with an email and password", async () => {
    mocks.passwordSignIn.mockResolvedValue(successfulResult);
    renderWithI18n(<AuthPage mode="login" />);

    fireEvent.change(screen.getByLabelText("Adresse e-mail"), {
      target: { value: "learner@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Mot de passe"), {
      target: { value: "secure-password" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Accéder à Olympe" }));

    await waitFor(() => {
      expect(mocks.passwordSignIn).toHaveBeenCalledWith({
        email: "learner@example.com",
        password: "secure-password",
        callbackURL: "/account",
      });
    });
  });

  it("creates an account with the registration form", async () => {
    mocks.signUpEmail.mockResolvedValue(successfulResult);
    renderWithI18n(<AuthPage mode="register" />);

    fireEvent.change(screen.getByLabelText("Nom complet"), {
      target: { value: "Aina Learner" },
    });
    fireEvent.change(screen.getByLabelText("Adresse e-mail"), {
      target: { value: "learner@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Mot de passe"), {
      target: { value: "secure-password" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Créer mon compte" }));

    await waitFor(() => expect(mocks.signUpEmail).toHaveBeenCalledWith({
      name: "Aina Learner",
      email: "learner@example.com",
      password: "secure-password",
      callbackURL: "/account",
    }));
  });

  it("sends and verifies an email one-time code", async () => {
    mocks.sendOtp.mockResolvedValue(successfulResult);
    mocks.emailOtp.mockResolvedValue(successfulResult);
    renderWithI18n(<AuthPage mode="login" />);

    fireEvent.click(screen.getByRole("button", { name: "Recevoir un code par e-mail" }));
    fireEvent.change(screen.getByLabelText("Adresse e-mail"), {
      target: { value: "learner@example.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Recevoir un code" }));

    await waitFor(() => expect(mocks.sendOtp).toHaveBeenCalledWith({
      email: "learner@example.com",
      type: "sign-in",
    }));
    await screen.findByText("Un code de connexion vient d’être envoyé à cette adresse.");
    fireEvent.change(screen.getByLabelText("Code à usage unique"), {
      target: { value: "123456" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Vérifier le code" }));

    await waitFor(() => expect(mocks.emailOtp).toHaveBeenCalledWith({
      email: "learner@example.com",
      otp: "123456",
      callbackURL: "/account",
    }));
  });

  it("shows a translated error when credentials are rejected", async () => {
    mocks.passwordSignIn.mockResolvedValue({
      data: null,
      error: { code: "INVALID_EMAIL_OR_PASSWORD" },
    });
    renderWithI18n(<AuthPage mode="login" />);

    fireEvent.change(screen.getByLabelText("Adresse e-mail"), {
      target: { value: "learner@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Mot de passe"), {
      target: { value: "wrong-password" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Accéder à Olympe" }));

    expect((await screen.findByRole("alert")).textContent).toBe(
      "Ces identifiants ou ce code ne sont pas valides. Vérifiez votre saisie et réessayez.",
    );
  });

  it("starts an anonymous session", async () => {
    mocks.anonymous.mockResolvedValue(successfulResult);
    renderWithI18n(<AuthPage mode="login" />);

    fireEvent.click(screen.getByRole("button", { name: "Continuer comme invité" }));

    await waitFor(() => expect(mocks.anonymous).toHaveBeenCalledOnce());
  });

  it("starts Google and passkey sign-in through their Better Auth methods", async () => {
    mocks.social.mockResolvedValue(successfulResult);
    mocks.passkey.mockResolvedValue(successfulResult);
    renderWithI18n(<AuthPage mode="login" />);

    fireEvent.click(screen.getByRole("button", { name: "Continuer avec Google" }));
    await waitFor(() => expect(mocks.social).toHaveBeenCalledWith({
      provider: "google",
      callbackURL: "/account",
    }));

    fireEvent.click(screen.getByRole("button", { name: "Continuer avec une passkey" }));
    await waitFor(() => expect(mocks.passkey).toHaveBeenCalledOnce());
  });

  it("hides the Google button when no Google OAuth client is configured", () => {
    renderWithI18n(<AuthPage mode="login" googleEnabled={false} />);

    expect(screen.queryByRole("button", { name: "Continuer avec Google" })).toBeNull();
    expect(screen.getByRole("button", { name: "Continuer avec une passkey" })).toBeTruthy();
  });
});
