import { useQuery } from "@tanstack/react-query";
import { ApiClient } from "../lib/apiClient";

export interface AuthUser {
  email: string;
  name: string;
  role?: string | null;
}

export interface AuthState {
  user: AuthUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isError: boolean;
  error: Error | null;
  refetch: () => Promise<unknown>;
}

/**
 * Fetches the active authenticated session from /api/auth/me.
 * Returns null on 401 and surfaces non-401 failures via query error state.
 */
export function useAuth(): AuthState {
  const { data, isLoading, isError, error, refetch } = useQuery<{ user: AuthUser } | null>({
    queryKey: ["/api/auth/me"],
    queryFn: async () => {
      try {
        return await ApiClient.get<{ user: AuthUser }>("/api/auth/me");
      } catch (err: unknown) {
        const apiError = err as { status?: number };
        if (apiError?.status === 401) {
          return null;
        }
        throw err instanceof Error
          ? err
          : new Error("Failed to check authentication status");
      }
    },
    staleTime: 5 * 60 * 1000,
    retry: false,
  });

  const normalizedError =
    error instanceof Error ? error : error ? new Error(String(error)) : null;

  return {
    user: data?.user ?? null,
    isLoading,
    isAuthenticated: !!data?.user,
    isError,
    error: normalizedError,
    refetch,
  };
}
