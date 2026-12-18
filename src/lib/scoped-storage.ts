import { supabase } from "./supabase";

// Preserve legacy guest keys while keeping account drafts separate.
export async function scopedStorageKey(key: string) {
  if (!supabase) {
    return key;
  }
  const { data, error } = await supabase.auth.getSession();
  if (error) {
    throw error;
  }
  return data.session ? `${key}:account:${data.session.user.id}` : key;
}
