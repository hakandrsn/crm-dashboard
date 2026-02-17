import { QueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Data is considered fresh for 5 minutes
      staleTime: 5 * 60 * 1000,
      // Unused data is garbage collected after 5 minutes
      gcTime: 5 * 60 * 1000,
      refetchOnWindowFocus: false,
      // Don't retry on 401 — the axios interceptor handles token refresh
      retry: (failureCount, error) => {
        if (error instanceof AxiosError && error.response?.status === 401) {
          return false;
        }
        return failureCount < 1;
      },
    },
  },
});
