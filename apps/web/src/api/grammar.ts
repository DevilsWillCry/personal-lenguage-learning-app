import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ComparisonDetail, ComparisonSummary, GrammarDetail, GrammarIndex } from "@lla/shared";
import { api } from "./client";

export const grammarKeys = {
  all: ["grammar"] as const,
  index: ["grammar", "index"] as const,
  topic: (slug: string) => ["grammar", "topic", slug] as const,
  comparisons: ["comparisons"] as const,
  comparison: (slug: string) => ["comparisons", slug] as const,
};

export const useGrammarIndex = () => useQuery({ queryKey: grammarKeys.index, queryFn: () => api<GrammarIndex>("/api/grammar") });

export const useGrammarTopic = (slug: string) =>
  useQuery({ queryKey: grammarKeys.topic(slug), queryFn: () => api<GrammarDetail>(`/api/grammar/${encodeURIComponent(slug)}`) });

/** Adds the topic's grammar card to the review queue (idempotent on the server). */
export function useAddToReviews(slug: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api<{ created: boolean }>(`/api/grammar/${encodeURIComponent(slug)}/srs`, { method: "POST" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: grammarKeys.all }),
  });
}

export const useComparisons = () => useQuery({ queryKey: grammarKeys.comparisons, queryFn: () => api<ComparisonSummary[]>("/api/comparisons") });

export const useComparison = (slug: string) =>
  useQuery({ queryKey: grammarKeys.comparison(slug), queryFn: () => api<ComparisonDetail>(`/api/comparisons/${encodeURIComponent(slug)}`) });
