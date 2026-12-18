import { supabase } from "../lib/supabase";
import type {
  ActivityEvent,
  RemoteProfile,
  ReportTarget,
  SocialList,
  SocialListItem,
  SocialVisibility,
  UserSummary,
} from "./types";

type ProfileRow = {
  id: string;
  username: string;
  bio: string;
  avatar_seed: string;
  is_public: boolean;
  created_at: string;
  updated_at: string;
};

function requireClient() {
  if (!supabase) {
    throw new Error("Supabase is not configured.");
  }
  return supabase;
}

async function currentUserId() {
  const { data } = await requireClient().auth.getUser();
  if (!data.user) {
    throw new Error("You must be signed in to use social features.");
  }
  return data.user.id;
}

function toProfile(row: ProfileRow): RemoteProfile {
  return {
    id: row.id,
    username: row.username,
    bio: row.bio,
    avatarSeed: row.avatar_seed,
    isPublic: row.is_public,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function toUserSummary(row: {
  id: string;
  username: string;
  bio: string;
  avatar_seed: string;
  is_public: boolean;
}): UserSummary {
  return {
    id: row.id,
    username: row.username,
    bio: row.bio,
    avatarSeed: row.avatar_seed,
    isPublic: row.is_public,
  };
}

export async function getRemoteProfile(): Promise<RemoteProfile | null> {
  const client = requireClient();
  const { data, error } = await client
    .from("profiles")
    .select("id, username, bio, avatar_seed, is_public, created_at, updated_at")
    .eq("id", await currentUserId())
    .single();
  if (error?.code === "PGRST116") {
    return null;
  }
  if (error) {
    throw error;
  }
  return toProfile(data as ProfileRow);
}

export async function createRemoteProfile(input: {
  username: string;
  bio?: string;
  isPublic?: boolean;
}): Promise<RemoteProfile> {
  const client = requireClient();
  const { data: userData } = await client.auth.getUser();
  if (!userData.user) {
    throw new Error("You must be signed in to create a profile.");
  }
  const { data, error } = await client
    .from("profiles")
    .insert({
      id: userData.user.id,
      username: input.username.trim().toLowerCase(),
      bio: input.bio?.trim() ?? "",
      avatar_seed: userData.user.id,
      is_public: input.isPublic ?? false,
    })
    .select("id, username, bio, avatar_seed, is_public, created_at, updated_at")
    .single();
  if (error) {
    throw error;
  }
  return toProfile(data as ProfileRow);
}

export async function updateRemoteProfile(input: {
  username: string;
  bio: string;
  isPublic: boolean;
}): Promise<RemoteProfile> {
  const client = requireClient();
  const { data, error } = await client
    .from("profiles")
    .update({
      username: input.username.trim().toLowerCase(),
      bio: input.bio.trim(),
      is_public: input.isPublic,
      updated_at: new Date().toISOString(),
    })
    .eq("id", await currentUserId())
    .select("id, username, bio, avatar_seed, is_public, created_at, updated_at")
    .single();
  if (error) {
    throw error;
  }
  return toProfile(data as ProfileRow);
}

export async function searchUsers(query: string): Promise<UserSummary[]> {
  const client = requireClient();
  const { data, error } = await client
    .from("profiles")
    .select("id, username, bio, avatar_seed, is_public")
    .ilike("username", `%${query.trim().toLowerCase()}%`)
    .eq("is_public", true)
    .limit(20);
  if (error) {
    throw error;
  }
  return (data ?? []).map(toUserSummary);
}

export async function followUser(profileId: string) {
  const { error } = await requireClient()
    .from("follows")
    .insert({
      follower_id: await currentUserId(),
      followed_id: profileId,
    });
  if (error) {
    throw error;
  }
}

export async function unfollowUser(profileId: string) {
  const client = requireClient();
  const { error } = await client
    .from("follows")
    .delete()
    .eq("follower_id", await currentUserId())
    .eq("followed_id", profileId);
  if (error) {
    throw error;
  }
}

export async function createList(input: {
  title: string;
  description?: string;
  visibility: SocialVisibility;
}): Promise<SocialList> {
  const { data, error } = await requireClient()
    .from("lists")
    .insert({
      owner_id: await currentUserId(),
      title: input.title.trim(),
      description: input.description?.trim() ?? "",
      visibility: input.visibility,
    })
    .select(
      "id, owner_id, title, description, visibility, created_at, updated_at",
    )
    .single();
  if (error) {
    throw error;
  }
  return {
    id: data.id,
    ownerId: data.owner_id,
    title: data.title,
    description: data.description,
    visibility: data.visibility,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
    itemCount: 0,
  };
}

export async function listMyLists(): Promise<SocialList[]> {
  const { data, error } = await requireClient()
    .from("lists")
    .select(
      "id, owner_id, title, description, visibility, created_at, updated_at, list_items(count)",
    )
    .order("updated_at", { ascending: false });
  if (error) {
    throw error;
  }
  return (data ?? []).map((row) => ({
    id: row.id,
    ownerId: row.owner_id,
    title: row.title,
    description: row.description,
    visibility: row.visibility,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    itemCount: Number(row.list_items?.[0]?.count ?? 0),
  }));
}

export async function addListItem(listId: string, libraryItemId: string) {
  const { data: existing, error: existingError } = await requireClient()
    .from("list_items")
    .select("position")
    .eq("list_id", listId)
    .order("position", { ascending: false })
    .limit(1);
  if (existingError) {
    throw existingError;
  }
  const { error } = await requireClient()
    .from("list_items")
    .insert({
      list_id: listId,
      library_item_id: libraryItemId,
      position: Number(existing?.[0]?.position ?? -1) + 1,
    });
  if (error) {
    throw error;
  }
}

export async function removeListItem(listId: string, libraryItemId: string) {
  const { error } = await requireClient()
    .from("list_items")
    .delete()
    .eq("list_id", listId)
    .eq("library_item_id", libraryItemId);
  if (error) {
    throw error;
  }
}

export async function reorderListItems(listId: string, itemIds: string[]) {
  const client = requireClient();
  const results = await Promise.all(
    itemIds.map((libraryItemId, position) =>
      client
        .from("list_items")
        .update({ position })
        .eq("list_id", listId)
        .eq("library_item_id", libraryItemId),
    ),
  );
  const error = results.find((result) => result.error)?.error;
  if (error) {
    throw error;
  }
}

export async function getListItems(listId: string): Promise<SocialListItem[]> {
  const { data, error } = await requireClient()
    .from("list_items")
    .select("list_id, library_item_id, position, library_items(title)")
    .eq("list_id", listId)
    .order("position", { ascending: true });
  if (error) {
    throw error;
  }
  return (data ?? []).map((row) => {
    const related = row.library_items as
      { title: string }[] | { title: string } | null;
    return {
      listId: row.list_id,
      libraryItemId: row.library_item_id,
      position: row.position,
      title: Array.isArray(related)
        ? (related[0]?.title ?? "")
        : (related?.title ?? ""),
    };
  });
}

export async function getFeed(): Promise<ActivityEvent[]> {
  const { data, error } = await requireClient()
    .from("activity_events")
    .select(
      "id, activity_type, title, occurred_at, actor:profiles(id, username, bio, avatar_seed, is_public)",
    )
    .order("occurred_at", { ascending: false })
    .limit(30);
  if (error) {
    throw error;
  }
  return (data ?? []).map((row) => ({
    id: row.id,
    activityType: row.activity_type,
    title: row.title,
    occurredAt: row.occurred_at,
    actor: toUserSummary(Array.isArray(row.actor) ? row.actor[0] : row.actor),
  }));
}

export async function blockUser(profileId: string) {
  const { error } = await requireClient()
    .from("blocks")
    .insert({
      blocker_id: await currentUserId(),
      blocked_id: profileId,
    });
  if (error) {
    throw error;
  }
}

export async function unblockUser(profileId: string) {
  const { error } = await requireClient()
    .from("blocks")
    .delete()
    .eq("blocker_id", await currentUserId())
    .eq("blocked_id", profileId);
  if (error) {
    throw error;
  }
}

export async function reportContent(input: {
  targetType: ReportTarget;
  targetId: string;
  reason: string;
  description?: string;
}) {
  const { error } = await requireClient()
    .from("reports")
    .insert({
      reporter_id: await currentUserId(),
      target_type: input.targetType,
      target_id: input.targetId,
      reason: input.reason.trim(),
      description: input.description?.trim() ?? "",
    });
  if (error) {
    throw error;
  }
}

export async function deleteAccount() {
  const client = requireClient();
  const { error } = await client.functions.invoke("account-delete", {
    body: {},
  });
  if (error) {
    throw error;
  }
  await client.auth.signOut();
}
