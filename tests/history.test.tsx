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

it("filters the calendar and timeline by month and can restore the whole year", async () => {
  const currentYear = new Date().getFullYear();
  const entry = {
    libraryItemId: "title",
    comment: "",
    rating: null,
    contextPrivate: "",
    createdAt: "",
    updatedAt: "",
    type: "book",
  } satisfies Omit<ConsumptionEvent, "id" | "consumedOn">;
  jest.mocked(listHistoryEvents).mockResolvedValue([
    {
      ...entry,
      id: "1",
      title: "January book",
      consumedOn: `${currentYear}-01-14`,
    },
    {
      ...entry,
      id: "2",
      title: "February book",
      consumedOn: `${currentYear}-02-14`,
    },
    {
      ...entry,
      id: "3",
      title: "Past February",
      consumedOn: `${currentYear - 1}-02-14`,
    },
  ]);

  await renderRouter("./app", { initialUrl: "/history" });
  expect(await screen.findByText("January book")).toBeOnTheScreen();
  expect(screen.getByText("Jan")).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole("button", { name: "All months ▾" }));
  await fireEvent.press(screen.getByRole("button", { name: "February" }));
  expect(screen.getByText("Feb")).toBeOnTheScreen();
  expect(screen.queryByText("Jan")).toBeNull();
  expect(screen.getByText("February book")).toBeOnTheScreen();
  expect(screen.queryByText("January book")).toBeNull();
  expect(screen.queryByText("Past February")).toBeNull();
  await fireEvent.press(screen.getByRole("button", { name: "February ▾" }));
  await fireEvent.press(screen.getByRole("button", { name: "All months" }));
  expect(screen.getByText("January book")).toBeOnTheScreen();
  expect(screen.getByText("Jan")).toBeOnTheScreen();
});
