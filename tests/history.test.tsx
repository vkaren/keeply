import { expect, it, jest } from "@jest/globals";
import { fireEvent, renderRouter, screen } from "expo-router/testing-library";
import { listHistoryEvents, type ConsumptionEvent } from "../src/data";

jest.mock("../src/data", () => ({
  ...jest.requireActual<typeof import("../src/data")>("../src/data"),
  listHistoryEvents: jest.fn(),
}));

it("filters the history by media type and selected year", async () => {
  const year = new Date().getFullYear();
  const entry = {
    libraryItemId: "title",
    consumedOn: `${year}-01-01`,
    comment: "",
    rating: null,
    contextPrivate: "",
    createdAt: "",
    updatedAt: "",
  } satisfies Omit<ConsumptionEvent, "id">;
  jest.mocked(listHistoryEvents).mockResolvedValue([
    { ...entry, id: "1", title: "Current book", type: "book" },
    { ...entry, id: "2", title: "Current movie", type: "movie" },
    {
      ...entry,
      id: "3",
      title: "Earlier book",
      type: "book",
      consumedOn: `${year - 1}-01-01`,
    },
  ]);

  await renderRouter("./app", { initialUrl: "/history" });
  expect(await screen.findByText("Current movie")).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole("button", { name: "Books" }));
  expect(screen.queryByText("Current movie")).toBeNull();
  expect(screen.getByText("Current book")).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole("button", { name: `${year} ▾` }));
  await fireEvent.press(screen.getByRole("button", { name: String(year - 1) }));
  expect(screen.queryByText("Current book")).toBeNull();
  expect(screen.getByText("Earlier book")).toBeOnTheScreen();
  await fireEvent.press(screen.getByText("Earlier book"));
  expect(screen).toHavePathname("/item/title");
  await fireEvent.press(screen.getByRole("button", { name: "Back" }));
  expect(screen).toHavePathname("/history");
  expect(screen.getByText("Earlier book")).toBeOnTheScreen();
});
