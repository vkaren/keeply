import { createURL } from "expo-linking";

import { supabase } from "../lib/supabase";
import type { AuthRepository, AuthResult } from "./repository";

function failure(error: { code?: string; message?: string }): AuthResult {
  if (
    error.code === "email_address_not_authorized" ||
    error.code === "over_email_send_rate_limit"
  ) {
    return { ok: false, code: error.code, message: error.message };
  }
  return {
    ok: false,
    code: "unknown",
    message: error.message,
  };
}

export const supabaseAuthRepository: AuthRepository = {
  async signIn(email, password) {
    if (!supabase) {
      return { ok: false, code: "not_configured" };
    }
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    return error ? failure(error) : { ok: true, kind: "signed_in" };
  },

  async signUp(email, password) {
    if (!supabase) {
      return { ok: false, code: "not_configured" };
    }
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: createURL("auth/confirm") },
    });
    return error
      ? failure(error)
      : {
          ok: true,
          kind: data.session ? "signed_in" : "verification_requested",
        };
  },

  async resendVerification(email) {
    if (!supabase) {
      return { ok: false, code: "not_configured" };
    }
    const { error } = await supabase.auth.resend({
      type: "signup",
      email,
      options: { emailRedirectTo: createURL("auth/confirm") },
    });
    return error
      ? failure(error)
      : { ok: true, kind: "verification_requested" };
  },

  async requestPasswordReset(email) {
    if (!supabase) {
      return { ok: false, code: "not_configured" };
    }
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: createURL("auth/reset-password"),
    });
    return error ? failure(error) : { ok: true, kind: "reset_sent" };
  },

  async signOut() {
    if (!supabase) {
      return { ok: false, code: "not_configured" };
    }
    const { error } = await supabase.auth.signOut();
    return error ? failure(error) : { ok: true, kind: "signed_in" };
  },
};
