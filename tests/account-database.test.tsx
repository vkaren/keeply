import { expect, it, jest } from "@jest/globals";
import { act, render, screen } from "@testing-library/react-native";
import type { Session } from "@supabase/supabase-js";
import { KeeplyDatabaseProvider } from "../src/data/KeeplyDatabaseProvider";
import { I18nProvider } from "../src/i18n";
import { supabase } from "../src/lib/supabase";

jest.mock("../src/lib/supabase", () => ({
  supabase: { auth: { getSession: jest.fn(), onAuthStateChange: jest.fn() } },
}));
jest.mock("expo-sqlite", () => {
  const React = jest.requireActual<typeof import("react")>("react");
  const { Text } =
    jest.requireActual<typeof import("react-native")>("react-native");
  return {
    SQLiteProvider({ databaseName }: { databaseName: string }) {
      return React.createElement(Text, null, databaseName);
    },
  };
});

it("switches database files on account changes and restores the original guest file", async () => {
  const auth = supabase!.auth;
  const session = (id: string) => {
    return { user: { id } } as Session;
  };
  let notify: (value: Session | null) => void = () => {};
  const unsubscribe = jest.fn();
  jest.mocked(auth.getSession).mockResolvedValue({
    data: { session: session("account-a") },
    error: null,
  });
  jest.mocked(auth.onAuthStateChange).mockImplementation((callback) => {
    notify = (value) => {
      void callback(value ? "SIGNED_IN" : "SIGNED_OUT", value);
    };
    return {
      data: {
        subscription: { id: "test-subscription", callback, unsubscribe },
      },
    };
  });
  const view = await render(
    <I18nProvider>
      <KeeplyDatabaseProvider>Library</KeeplyDatabaseProvider>
    </I18nProvider>,
  );
  expect(
    await screen.findByText("keeply-account-account-a.db"),
  ).toBeOnTheScreen();
  await act(() => {
    notify(session("account-b"));
  });
  expect(screen.getByText("keeply-account-account-b.db")).toBeOnTheScreen();
  expect(screen.queryByText("keeply-account-account-a.db")).toBeNull();
  await act(() => {
    notify(null);
  });
  expect(screen.getByText("keeply.db")).toBeOnTheScreen();
  await view.unmount();
  expect(unsubscribe).toHaveBeenCalled();
});
