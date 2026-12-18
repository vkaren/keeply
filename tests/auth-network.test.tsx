import { afterEach, expect, it, jest } from "@jest/globals";
import {
  fireEvent,
  renderRouter,
  screen,
  waitFor,
} from "expo-router/testing-library";
import { supabaseAuthRepository } from "../src/auth";

jest.mock("../src/lib/supabase", () => ({
  isSupabaseConfigured: false,
  supabase: null,
}));
afterEach(() => {
  jest.restoreAllMocks();
});

it("recovers from a rejected sign-in request without losing the entered values", async () => {
  const request = jest
    .spyOn(supabaseAuthRepository, "signIn")
    .mockRejectedValueOnce(new Error("offline"))
    .mockResolvedValue({ ok: false, code: "unknown" });
  await renderRouter("./app", { initialUrl: "/auth/sign-in" });
  await fireEvent.changeText(
    screen.getByLabelText("Email"),
    "test@example.com",
  );
  await fireEvent.changeText(
    screen.getByLabelText("Password"),
    "secret-password",
  );
  await fireEvent.press(screen.getByRole("button", { name: "Sign in" }));
  await waitFor(() => {
    expect(screen.getByRole("alert")).toBeOnTheScreen();
  });
  expect(screen.getByLabelText("Email")).toHaveDisplayValue("test@example.com");
  await waitFor(() => {
    expect(screen.getByRole("button", { name: "Sign in" })).toBeEnabled();
  });
  await fireEvent.press(screen.getByRole("button", { name: "Sign in" }));
  expect(request).toHaveBeenCalledTimes(2);
});

it("allows retrying password recovery after a network failure", async () => {
  const request = jest
    .spyOn(supabaseAuthRepository, "requestPasswordReset")
    .mockRejectedValueOnce(new Error("offline"))
    .mockResolvedValue({ ok: true, kind: "reset_sent" });
  await renderRouter("./app", { initialUrl: "/auth/forgot-password" });
  await fireEvent.changeText(
    screen.getByLabelText("Email"),
    "test@example.com",
  );
  await fireEvent.press(
    screen.getByRole("button", { name: "Send reset link" }),
  );
  await waitFor(() => {
    expect(screen.getByRole("alert")).toBeOnTheScreen();
  });
  await waitFor(() => {
    expect(
      screen.getByRole("button", { name: "Send reset link" }),
    ).toBeEnabled();
  });
  await fireEvent.press(
    screen.getByRole("button", { name: "Send reset link" }),
  );
  expect(request).toHaveBeenCalledTimes(2);
});
