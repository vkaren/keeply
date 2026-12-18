import { describe, expect, it } from "@jest/globals";
import { fireEvent, renderRouter, screen } from "expo-router/testing-library";

describe("App navigation", () => {
  it.each([
    "/auth/sign-in",
    "/auth/sign-up",
    "/auth/forgot-password",
    "/auth/confirm",
    "/auth/reset-password",
  ])("shows navigation and a working Back button on %s", async (initialUrl) => {
    await renderRouter("./app", { initialUrl });

    for (const label of ["Home", "History", "Add", "Activity", "Profile"]) {
      expect(screen.getByRole("link", { name: label })).toBeOnTheScreen();
    }
    await fireEvent.press(screen.getByRole("button", { name: "Back" }));
    expect(screen).toHavePathname("/profile");
  });

  it("returns to the previous auth screen and opens History from the menu", async () => {
    await renderRouter("./app", { initialUrl: "/auth/sign-in" });
    await fireEvent.press(screen.getByText("Forgot password?"));
    expect(screen).toHavePathname("/auth/forgot-password");
    await fireEvent.press(screen.getByRole("button", { name: "Back" }));
    expect(screen).toHavePathname("/auth/sign-in");
    await fireEvent.press(screen.getByRole("link", { name: "History" }));
    expect(screen).toHavePathname("/history");
  });

  it.each(["/item/form?id=a-title", "/item/a-title/consume"])(
    "keeps the menu on %s and returns from a direct link to its detail",
    async (initialUrl) => {
      await renderRouter("./app", { initialUrl });

      expect(screen.getByText("History")).toBeOnTheScreen();
      expect(screen.getByText("Profile")).toBeOnTheScreen();
      await fireEvent.press(screen.getByRole("button", { name: "Back" }));
      expect(screen).toHavePathname("/item/a-title");
    },
  );
  it("keeps the tab bar on a direct item link and can return to the library", async () => {
    await renderRouter("./app", { initialUrl: "/item/a-title" });

    expect(screen).toHavePathname("/item/a-title");
    expect(screen.getByText("History")).toBeOnTheScreen();
    expect(screen.getByText("Add")).toBeOnTheScreen();
    expect(screen.getByText("Activity")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Back" }));
    expect(screen).toHavePathname("/");
  });
  it("opens the library at the root route", async () => {
    await renderRouter("./app", { initialUrl: "/" });

    expect(screen).toHavePathname("/");
    expect(
      screen.getByRole("header", {
        name: "My library",
      }),
    ).toBeOnTheScreen();
  });

  it("lets a user return home from an unknown route", async () => {
    await renderRouter("./app", { initialUrl: "/missing-page" });

    expect(
      screen.getByRole("header", { name: "This page does not exist." }),
    ).toBeOnTheScreen();

    await fireEvent.press(screen.getByText("Back to home"));

    expect(screen).toHavePathname("/");
    expect(
      screen.getByRole("header", {
        name: "My library",
      }),
    ).toBeOnTheScreen();
  });
});
