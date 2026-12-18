import { expect, it, jest } from "@jest/globals";
import {
  fireEvent,
  renderRouter,
  screen,
  waitFor,
} from "expo-router/testing-library";

import { searchCatalog } from "../src/catalog";
import { createLibraryItem, getItemDraft, type LibraryItem } from "../src/data";

jest.mock("../src/catalog", () => ({
  ...jest.requireActual<typeof import("../src/catalog")>("../src/catalog"),
  searchCatalog: jest.fn(),
}));

jest.mock("../src/data", () => ({
  ...jest.requireActual<typeof import("../src/data")>("../src/data"),
  createLibraryItem: jest.fn(),
  getItemDraft: jest.fn(),
}));

it("suggests a catalog cover from Add and saves it with the requested consumption count", async () => {
  const coverUrl = "https://covers.example.org/hobbit.jpg";
  jest.mocked(getItemDraft).mockResolvedValue(null);
  jest
    .mocked(createLibraryItem)
    .mockResolvedValue({ id: "hobbit" } as LibraryItem);
  jest.mocked(searchCatalog).mockResolvedValue({
    results: [
      {
        provider: "open_library",
        externalId: "hobbit",
        mediaType: "book",
        title: "The Hobbit",
        coverUrl,
        sourceUrl: "https://openlibrary.org/works/hobbit",
        attribution: "Open Library",
      },
    ],
    providers: [],
    page: 1,
    hasMore: false,
  });

  await renderRouter("./app", { initialUrl: "/add" });
  await waitFor(() => expect(screen.getByText("Save item")).toBeEnabled());
  expect(
    screen.getByRole("button", { name: "Completed", selected: true }),
  ).toBeOnTheScreen();
  const count = screen.getByLabelText("Times consumed");
  expect(count).toHaveProp("value", "1");
  await fireEvent.changeText(screen.getByPlaceholderText("Title"), "hobbit");
  await fireEvent.press(await screen.findByText("The Hobbit"));
  await fireEvent.changeText(count, "3");
  await fireEvent.press(screen.getByText("Save item"));

  await waitFor(() =>
    expect(createLibraryItem).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        title: "The Hobbit",
        status: "completed",
        initialConsumptionCount: 3,
        coverUrl,
        source: expect.objectContaining({
          provider: "open_library",
          externalId: "hobbit",
        }),
      }),
    ),
  );
  expect(screen).toHavePathname("/item/hobbit");
});
