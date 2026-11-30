import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { DashboardResponse, PlanBlock, PlanMinutes, SessionFinishResult } from "@lla/shared";
import { api } from "./client";

export const dashboardKeys = {
  all: ["dashboard"] as const,
  byMinutes: (minutes: PlanMinutes) => ["dashboard", minutes] as const,
};

export const useDashboard = (minutes: PlanMinutes) =>
  useQuery({
    queryKey: dashboardKeys.byMinutes(minutes),
    queryFn: () => api<DashboardResponse>(`/api/dashboard?minutes=${minutes}`),
    placeholderData: keepPreviousData,
  });

export function useStartSession() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { plannedMinutes: PlanMinutes; plan: PlanBlock[] }) =>
      api<{ id: string }>("/api/sessions", { method: "POST", body: JSON.stringify(input) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: dashboardKeys.all }),
  });
}

export function useFinishSession() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, perceivedDifficulty }: { id: string; perceivedDifficulty: number }) =>
      api<SessionFinishResult>(`/api/sessions/${encodeURIComponent(id)}/finish`, {
        method: "POST", body: JSON.stringify({ perceivedDifficulty }),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: dashboardKeys.all }),
  });
}
