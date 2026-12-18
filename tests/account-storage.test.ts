import { beforeEach, expect, it, jest } from "@jest/globals";
import { supabase } from "../src/lib/supabase";
import { scopedStorageKey } from "../src/lib/scoped-storage";

jest.mock("../src/lib/supabase", () => ({
  supabase: { auth: { getSession: jest.fn() } },
}));
const getSession = jest.mocked(supabase!.auth.getSession);
beforeEach(() => {
  getSession.mockReset();
});

it("preserves guest keys and isolates drafts and selections between accounts", async () => {
  getSession.mockResolvedValue({ data: { session: null }, error: null });
  expect(await scopedStorageKey("keeply:draft:item")).toBe("keeply:draft:item");
  for (const id of ["account-a", "account-b"]) {
    getSession.mockResolvedValue({
      data: { session: { user: { id } } },
      error: null,
    } as Awaited<ReturnType<typeof getSession>>);
    expect(await scopedStorageKey("keeply:draft:item")).toBe(
      `keeply:draft:item:account:${id}`,
    );
  }
});

it("does not fall back to guest storage when reading the session fails", async () => {
  getSession.mockResolvedValue({
    data: { session: null },
    error: new Error("Storage unavailable"),
  } as Awaited<ReturnType<typeof getSession>>);
  await expect(scopedStorageKey("draft")).rejects.toThrow(
    "Storage unavailable",
  );
});
