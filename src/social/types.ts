export type SocialVisibility = "public" | "private";

export type RemoteProfile = {
  id: string;
  username: string;
  bio: string;
  avatarSeed: string;
  isPublic: boolean;
  createdAt: string;
  updatedAt: string;
};

export type UserSummary = Pick<
  RemoteProfile,
  "id" | "username" | "bio" | "avatarSeed" | "isPublic"
>;

export type SocialList = {
  id: string;
  ownerId: string;
  title: string;
  description: string;
  visibility: SocialVisibility;
  createdAt: string;
  updatedAt: string;
  itemCount: number;
};

export type SocialListItem = {
  listId: string;
  libraryItemId: string;
  position: number;
  title: string;
};

export type ActivityEvent = {
  id: string;
  actor: UserSummary;
  activityType:
    "library_added" | "status_changed" | "consumed" | "list_published";
  title: string;
  occurredAt: string;
};

export type ReportTarget = "profile" | "list" | "activity";

export type SyncMutation = {
  id: string;
  operation: string;
  payload: string;
  attempts: number;
  lastError: string | null;
  createdAt: string;
};
