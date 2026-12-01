import { useQuery } from "@tanstack/react-query";
import type { ReviewInput, ReviewPrompt, ReviewResult } from "@lla/shared";
import { api } from "./client";

export const reviewKeys = {
  queue: ["reviews", "queue"] as const,
  session: (newLimit?: number) => ["reviews", "queue", newLimit ?? null] as const,
};

/**
 * Fetched once per session; the client walks it locally and refetches when it runs out.
 * `newLimit` caps the new cards (the plan's new-words count).
 */
export const useReviewQueue = (newLimit?: number) =>
  useQuery({
    queryKey: reviewKeys.session(newLimit),
    queryFn: () => api<ReviewPrompt[]>(`/api/reviews/queue?limit=50${newLimit !== undefined ? `&newLimit=${newLimit}` : ""}`),
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  });

export const submitReview = (cardId: string, body: ReviewInput) =>
  api<ReviewResult>(`/api/reviews/${encodeURIComponent(cardId)}`, { method: "POST", body: JSON.stringify(body) });
