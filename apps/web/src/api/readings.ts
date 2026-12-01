import { useQuery } from "@tanstack/react-query";
import type {
  AttemptResult, ExerciseAttemptInput, ReadingActivities, ReadingDetail, ReadingInput, ReadingListQuery,
  ReadingProgressInput, ReadingSummary,
} from "@lla/shared";
import { api } from "./client";

export type ReadingFilters = { [K in keyof ReadingListQuery]?: string };

export const readingKeys = {
  all: ["readings"] as const,
  list: (f: ReadingFilters) => ["readings", "list", f] as const,
  item: (id: string) => ["readings", "item", id] as const,
  activities: (id: string) => ["readings", "activities", id] as const,
};

const path = (id: string) => `/api/readings/${encodeURIComponent(id)}`;

export function useReadings(filters: ReadingFilters) {
  const params = new URLSearchParams(Object.entries(filters).filter(([, v]) => v) as [string, string][]);
  return useQuery({ queryKey: readingKeys.list(filters), queryFn: () => api<ReadingSummary[]>(`/api/readings?${params}`) });
}

export const useReading = (id: string) =>
  useQuery({ queryKey: readingKeys.item(id), queryFn: () => api<ReadingDetail>(path(id)) });

export const useReadingActivities = (id: string) =>
  useQuery({ queryKey: readingKeys.activities(id), queryFn: () => api<ReadingActivities>(`${path(id)}/activities`) });

export const createReading = (input: ReadingInput) =>
  api<ReadingSummary>("/api/readings", { method: "POST", body: JSON.stringify(input) });

/** Largest `durationMs` the API accepts (one day); the server credits much less as study time. */
export const MAX_DURATION_MS = 86_400_000;

export const saveProgress = (id: string, input: ReadingProgressInput) =>
  api<ReadingProgressInput>(`${path(id)}/progress`, { method: "PUT", body: JSON.stringify(input) });

export const submitAttempt = (exerciseId: string, input: ExerciseAttemptInput) =>
  api<AttemptResult>(`/api/exercises/${encodeURIComponent(exerciseId)}/attempt`, { method: "POST", body: JSON.stringify(input) });
