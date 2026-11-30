import { useQuery } from "@tanstack/react-query";
import type { DictionaryEntry, ItemStatus, VocabItem, VocabListItem } from "@lla/shared";
import { api, ApiError } from "./client";

export type VocabStats = Record<ItemStatus | "pending", number>;

export const vocabKeys = {
  all: ["vocab"] as const,
  list: (status: string, q: string) => ["vocab", "list", status, q] as const,
  stats: ["vocab", "stats"] as const,
  item: (id: string) => ["vocab", "item", id] as const,
};

export function useVocabList(status: string, q: string) {
  const params = new URLSearchParams();
  if (status === "pending") params.set("pending", "1");
  else if (status) params.set("status", status);
  if (q) params.set("q", q);
  return useQuery({
    queryKey: vocabKeys.list(status, q),
    queryFn: () => api<VocabListItem[]>(`/api/vocab?${params}`),
  });
}

export const useVocabStats = () =>
  useQuery({ queryKey: vocabKeys.stats, queryFn: () => api<VocabStats>("/api/vocab/stats") });

export const useVocabItem = (id: string | undefined) =>
  useQuery({
    queryKey: vocabKeys.item(id ?? ""),
    queryFn: () => api<VocabItem>(`/api/vocab/${id}`),
    enabled: !!id,
  });

/** Dictionary lookup; resolves to null when the word is unknown. */
export async function fetchDictionary(term: string): Promise<DictionaryEntry | null> {
  try {
    return await api<DictionaryEntry>(`/api/dictionary/${encodeURIComponent(term)}`);
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return null;
    throw err;
  }
}
