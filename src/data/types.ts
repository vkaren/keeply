export const MEDIA_TYPES = [
  "book",
  "movie",
  "series",
  "game",
  "anime",
] as const;
export type MediaType = (typeof MEDIA_TYPES)[number];

export const ITEM_STATUSES = [
  "planned",
  "in_progress",
  "completed",
  "paused",
  "dropped",
] as const;
export type ItemStatus = (typeof ITEM_STATUSES)[number];

export const PROGRESS_UNITS = [
  "pages",
  "episodes",
  "percent",
  "hours",
  "custom",
] as const;
export type ProgressUnit = (typeof PROGRESS_UNITS)[number];

export const LIBRARY_SORTS = [
  "title",
  "added_at",
  "activity",
  "rating",
  "consumption_count",
] as const;
export type LibrarySort = (typeof LIBRARY_SORTS)[number];

export type Profile = {
  id: string;
  displayName: string;
  isPublic: boolean;
  shareSlug: string;
  createdAt: string;
  updatedAt: string;
};

export type CatalogSource = {
  provider: string;
  externalId: string;
  sourceUrl: string;
};

export type LibraryItem = {
  id: string;
  title: string;
  type: MediaType;
  status: ItemStatus;
  progressValue: number | null;
  progressTotal: number | null;
  progressUnit: ProgressUnit | null;
  rating: number | null;
  tags: string[];
  notesPrivate: string;
  addedAt: string;
  updatedAt: string;
  consumptionCount: number;
  firstConsumedOn: string | null;
  lastConsumedOn: string | null;
  coverUrl: string | null;
  source: CatalogSource | null;
};

export type ConsumptionEvent = {
  id: string;
  libraryItemId: string;
  consumedOn: string;
  comment: string;
  rating: number | null;
  contextPrivate: string;
  createdAt: string;
  updatedAt: string;
  title?: string;
  type?: MediaType;
};

export type LibraryFilters = {
  query?: string;
  types?: MediaType[];
  statuses?: ItemStatus[];
  tags?: string[];
  minRating?: number;
  maxRating?: number;
  consumed?: "all" | "consumed" | "never";
};

export type LibraryQuery = {
  itemId?: string;
  filters?: LibraryFilters;
  sort?: LibrarySort;
  descending?: boolean;
  page?: number;
  pageSize?: number;
};

export type PagedResult<T> = {
  items: T[];
  page: number;
  pageSize: number;
  hasMore: boolean;
  total: number;
};

export type CreateLibraryItemInput = {
  title: string;
  type: MediaType;
  status: ItemStatus;
  progressValue?: number | null;
  progressTotal?: number | null;
  progressUnit?: ProgressUnit | null;
  rating?: number | null;
  tags?: string[];
  notesPrivate?: string;
  coverUrl?: string | null;
  source?: CatalogSource | null;
  initialConsumptionCount?: number;
};

export const MAX_INITIAL_CONSUMPTIONS = 1000;

export type CreateConsumptionInput = {
  operationId?: string;
  libraryItemId: string;
  consumedOn: string;
  comment?: string;
  rating?: number | null;
  contextPrivate?: string;
};

export type PublicLibraryItem = Pick<
  LibraryItem,
  | "id"
  | "title"
  | "type"
  | "status"
  | "progressValue"
  | "progressTotal"
  | "progressUnit"
  | "rating"
  | "tags"
  | "addedAt"
  | "updatedAt"
  | "consumptionCount"
  | "firstConsumedOn"
  | "lastConsumedOn"
  | "coverUrl"
  | "source"
>;

export type PublicProfile = {
  profile: Pick<Profile, "displayName" | "shareSlug">;
  items: PublicLibraryItem[];
};
