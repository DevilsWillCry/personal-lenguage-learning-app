import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { api } from "../api/client";

export function RequireAuth({ children }: { children: ReactNode }) {
  const me = useQuery({
    queryKey: ["auth", "me"],
    queryFn: () => api<{ ok: true }>("/api/auth/me"),
    retry: false,
    staleTime: 60_000,
  });

  if (me.isError) return <Navigate to="/login" replace />;
  if (!me.isSuccess) return null;
  return <>{children}</>;
}
