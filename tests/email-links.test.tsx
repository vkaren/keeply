import { beforeEach, expect, it, jest } from "@jest/globals";
import type { Session } from "@supabase/supabase-js";
import { useLinkingURL } from "expo-linking";
import { fireEvent, renderRouter, screen } from "expo-router/testing-library";
import { getLegacyEmailLinkRedirect } from "../src/auth/email-link";
import { supabase } from "../src/lib/supabase";

jest.mock("expo-linking", () => ({
  ...jest.requireActual<typeof import("expo-linking")>("expo-linking"),
  useLinkingURL: jest.fn(),
}));

jest.mock("../src/data/KeeplyDatabaseProvider", () => ({
  KeeplyDatabaseProvider() {
    throw new Error("Authentication links must not initialize SQLite.");
  },
}));

jest.mock("../src/lib/supabase", () => ({
  isSupabaseConfigured: true,
  supabase: {
    auth: {
      getSession: jest.fn(),
      setSession: jest.fn(),
      updateUser: jest.fn(),
    },
  },
}));

const auth = supabase!.auth;
const user = {
  id: "account",
  app_metadata: {},
  user_metadata: {},
  aud: "authenticated",
  created_at: "",
};
const session: Session = {
  user,
  access_token: "test-access",
  refresh_token: "test-refresh",
  expires_in: 3600,
  token_type: "bearer",
};

beforeEach(() => {
  jest
    .mocked(auth.setSession)
    .mockResolvedValue({ data: { user, session }, error: null });
  jest
    .mocked(auth.getSession)
    .mockResolvedValue({ data: { session }, error: null });
  jest
    .mocked(auth.updateUser)
    .mockResolvedValue({ data: { user }, error: null });
});

it("confirms a new account without opening the library database", async () => {
  jest
    .mocked(useLinkingURL)
    .mockReturnValue(
      "keeply://auth/confirm#type=signup&access_token=test-access&refresh_token=test-refresh",
    );
  await renderRouter("./app", { initialUrl: "/auth/confirm" });
  expect(
    await screen.findByText("Your email has been confirmed."),
  ).toBeOnTheScreen();
  expect(auth.setSession).toHaveBeenCalledWith({
    access_token: "test-access",
    refresh_token: "test-refresh",
  });
});

it("accepts a recovery link and saves a confirmed password without opening SQLite", async () => {
  jest
    .mocked(useLinkingURL)
    .mockReturnValue(
      "keeply://auth/reset-password#type=recovery&access_token=test-access&refresh_token=test-refresh",
    );
  await renderRouter("./app", { initialUrl: "/auth/reset-password" });
  await fireEvent.changeText(
    await screen.findByLabelText("New password"),
    "New test password",
  );
  await fireEvent.changeText(
    screen.getByLabelText("Confirm password"),
    "Different",
  );
  await fireEvent.press(
    screen.getByRole("button", { name: "Change password" }),
  );
  expect(screen.getByText("Passwords do not match.")).toBeOnTheScreen();
  expect(auth.updateUser).not.toHaveBeenCalled();
  await fireEvent.changeText(
    screen.getByLabelText("Confirm password"),
    "New test password",
  );
  await fireEvent.press(
    screen.getByRole("button", { name: "Change password" }),
  );
  expect(
    await screen.findByText("Your password has been updated."),
  ).toBeOnTheScreen();
  expect(auth.updateUser).toHaveBeenCalledWith({
    password: "New test password",
  });
});

it("offers a new recovery email for an expired link", async () => {
  jest
    .mocked(useLinkingURL)
    .mockReturnValue("keeply://auth/reset-password?error_code=otp_expired");
  await renderRouter("./app", { initialUrl: "/auth/reset-password" });
  expect(
    await screen.findByText(
      "This email link is invalid or expired. Request a new one.",
    ),
  ).toBeOnTheScreen();
  expect(screen.getByText("Send reset link")).toBeOnTheScreen();
  expect(auth.setSession).not.toHaveBeenCalled();
});

it("routes a legacy browser link to recovery while keeping its credentials in the fragment", () => {
  expect(
    getLegacyEmailLinkRedirect(
      "https://keeply.example/?next=https://other.example#type=recovery&access_token=test-access&refresh_token=test-refresh",
    ),
  ).toBe(
    "/auth/reset-password#type=recovery&access_token=test-access&refresh_token=test-refresh",
  );
  expect(getLegacyEmailLinkRedirect("https://keeply.example/")).toBeNull();
});
