import { describe, expect, it } from "@jest/globals";
import { fireEvent, renderRouter, screen } from "expo-router/testing-library";

describe("App navigation", () => {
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
