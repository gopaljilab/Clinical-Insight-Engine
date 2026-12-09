import { useQuery } from "@tanstack/react-query";
import { ApiClient } from "../lib/apiClient";

interface AuthUser {
  email: string;
  name: string;
  role?: string | null;
}

interface AuthState {
  user: AuthUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
}

/**
 * React hook for  auth.
 * @returns The result of the operation.
 */
export function useAuth(): AuthState {
  const { data, isLoading } = useQuery<{ user: AuthUser } | null>({
    queryKey: ["/api/auth/me"],
    queryFn: async () => {
      // Check for local dev/demo mock session first
      const devUser = localStorage.getItem("dev_mock_user");
      if (devUser) {
        try {
          return { user: JSON.parse(devUser) };
        } catch {
          localStorage.removeItem("dev_mock_user");
        }
      }

      try {
        return await ApiClient.get<{ user: AuthUser }>("/api/auth/me");
      } catch (err: unknown) {
        const error = err as { status?: number };
        if (error.status === 401) {
          return null;
        }
        // In local development when backend is offline, do not throw
        return null;
      }
    },
    staleTime: 5 * 60 * 1000,
    retry: false,
  });

  return {
    user: data?.user ?? null,
    isLoading,
    isAuthenticated: !!data?.user,
  };
}
