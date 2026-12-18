import { expect, it, jest } from "@jest/globals";
import type { AuthError } from "@supabase/supabase-js";
import { fireEvent, renderRouter, screen } from "expo-router/testing-library";
import { supabase } from "../src/lib/supabase";

jest.mock("../src/lib/supabase", () => ({
  isSupabaseConfigured: true,
  supabase: { auth: { resend: jest.fn() } },
}));

const resend = jest.mocked(supabase!.auth.resend);

async function requestConfirmation() {
  await renderRouter("./app", { initialUrl: "/auth/sign-up" });
  await fireEvent.changeText(
    screen.getByLabelText("Email"),
    "reader@example.com",
  );
  await fireEvent.press(
    screen.getByRole("button", { name: "Resend confirmation email" }),
  );
}

it("can request another confirmation with only the existing account email", async () => {
  resend.mockResolvedValue({
    data: { user: null, session: null },
    error: null,
  });
  await requestConfirmation();

  expect(resend).toHaveBeenCalledWith({
    type: "signup",
    email: "reader@example.com",
    options: { emailRedirectTo: expect.stringContaining("auth/confirm") },
  });
  expect(
    await screen.findByText(
      /check the inbox and spam folder for reader@example.com/,
    ),
  ).toBeOnTheScreen();
});

it.each([
  ["email_address_not_authorized", /not allowed to send to this address/],
  ["over_email_send_rate_limit", /email sending limit was reached/],
])("explains %s without claiming delivery", async (code, message) => {
  resend.mockResolvedValue({
    data: { user: null, session: null },
    error: Object.assign(new Error("Supabase response"), { code }) as AuthError,
  });
  await requestConfirmation();

  expect(await screen.findByRole("alert")).toHaveTextContent(message);
  expect(screen.queryByText(/check the inbox/)).toBeNull();
});
