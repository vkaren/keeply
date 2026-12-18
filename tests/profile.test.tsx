import { expect, it, jest } from "@jest/globals";
import {
  fireEvent,
  renderRouter,
  screen,
  waitFor,
} from "expo-router/testing-library";
import { getProfile, updateProfile } from "../src/data";

jest.mock("../src/lib/supabase", () => ({
  isSupabaseConfigured: false,
  supabase: null,
}));

jest.mock("../src/data", () => ({
  ...jest.requireActual<typeof import("../src/data")>("../src/data"),
  getProfile: jest.fn(),
  updateProfile: jest.fn(),
}));

it("edits the profile, saves its visibility, and opens registration for guests", async () => {
  const profile = {
    id: "guest",
    displayName: "Keeply guest",
    shareSlug: "guest",
    isPublic: false,
    createdAt: "",
    updatedAt: "",
  };
  jest.mocked(getProfile).mockResolvedValue(profile);
  jest.mocked(updateProfile).mockResolvedValue({
    ...profile,
    displayName: "Karen",
    isPublic: true,
  });

  await renderRouter("./app", { initialUrl: "/profile" });
  await waitFor(() =>
    expect(screen.getByRole("button", { name: "Edit" })).toBeEnabled(),
  );
  await fireEvent.press(screen.getByRole("button", { name: "Edit" }));
  await fireEvent.changeText(screen.getByLabelText("Display name"), "Karen");
  await fireEvent(screen.getByLabelText("Public profile"), "valueChange", true);
  await fireEvent.press(screen.getByRole("button", { name: "Save profile" }));
  expect(await screen.findByText("Karen")).toBeOnTheScreen();
  expect(updateProfile).toHaveBeenCalledWith(
    expect.anything(),
    expect.objectContaining({
      displayName: "Karen",
      isPublic: true,
    }),
  );
  await fireEvent.press(screen.getByRole("button", { name: "Create account" }));
  expect(screen).toHavePathname("/auth/sign-up");
});
