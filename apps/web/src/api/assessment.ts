import { useQuery } from "@tanstack/react-query";
import type { AssessmentAnswersInput, AssessmentBlock, AssessmentResults, AssessmentSummary } from "@lla/shared";
import { api } from "./client";

export const assessmentKeys = {
  next: (id: string) => ["assessments", id, "next"] as const,
  summary: (id: string) => ["assessments", id] as const,
};

export const startAssessment = () => api<{ id: string }>("/api/assessments", { method: "POST" });

export const useNextBlock = (id: string) =>
  useQuery({
    queryKey: assessmentKeys.next(id),
    queryFn: () => api<AssessmentBlock>(`/api/assessments/${encodeURIComponent(id)}/next`),
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  });

export const submitAnswers = (id: string, answers: AssessmentAnswersInput["answers"]) =>
  api<{ saved: number }>(`/api/assessments/${encodeURIComponent(id)}/answers`, { method: "POST", body: JSON.stringify({ answers }) });

export const finishAssessment = (id: string) =>
  api<AssessmentResults>(`/api/assessments/${encodeURIComponent(id)}/finish`, { method: "POST" });

export const useAssessment = (id: string) =>
  useQuery({
    queryKey: assessmentKeys.summary(id),
    queryFn: () => api<AssessmentSummary>(`/api/assessments/${encodeURIComponent(id)}`),
  });
