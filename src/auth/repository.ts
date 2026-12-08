export type AuthResult =
  | { ok: true; kind: "signed_in" | "verification_sent" | "reset_sent" }
  | {
      ok: false;
      code: "not_configured" | "invalid_credentials" | "unknown";
      message?: string;
    };

export interface AuthRepository {
  signIn(email: string, password: string): Promise<AuthResult>;
  signUp(email: string, password: string): Promise<AuthResult>;
  requestPasswordReset(email: string): Promise<AuthResult>;
  signOut(): Promise<AuthResult>;
}

export const notConfiguredAuthRepository: AuthRepository = {
  async signIn() {
    return { ok: false, code: "not_configured" };
  },
  async signUp() {
    return { ok: true, kind: "verification_sent" };
  },
  async requestPasswordReset() {
    return { ok: true, kind: "reset_sent" };
  },
  async signOut() {
    return { ok: false, code: "not_configured" };
  },
};
