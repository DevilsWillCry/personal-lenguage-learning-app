import { useQuery } from "@tanstack/react-query";
import type { ReviewInput, ReviewPrompt, ReviewResult } from "@lla/shared";
import { api } from "./client";

export const reviewKeys = { queue: ["reviews", "queue"] as const };

/** Fetched once per session; the client walks it locally and refetches when it runs out. */
export const useReviewQueue = () =>
  useQuery({
    queryKey: reviewKeys.queue,
    queryFn: () => api<ReviewPrompt[]>("/api/reviews/queue?limit=50"),
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  });

export const submitReview = (cardId: string, body: ReviewInput) =>
  api<ReviewResult>(`/api/reviews/${encodeURIComponent(cardId)}`, { method: "POST", body: JSON.stringify(body) });
