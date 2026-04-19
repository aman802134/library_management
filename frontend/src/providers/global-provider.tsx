"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { Toaster } from "react-hot-toast";
import { Provider as ReduxProvider } from "react-redux";
import { store } from "@/lib/store";
import { AnimatePresence } from "framer-motion";

import { AuthProvider } from "@/providers/auth-context";

export default function GlobalProvider({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 5 * 60 * 1000,       // 5 minutes - don't refetch if data is fresh
            gcTime: 10 * 60 * 1000,          // 10 minutes - keep cache in memory
            refetchOnWindowFocus: false,      // Don't refetch on tab switch
            refetchOnReconnect: false,        // Don't refetch on reconnect
            retry: 1,                         // Only retry once on failure (not 3 times)
          },
          mutations: {
            retry: false,                     // Never retry mutations (issue/return/reserve)
          },
        },
      })
  );

  return (
    <ReduxProvider store={store}>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          {children}
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 4000,
              style: {
                background: "#18181b",
                color: "#fff",
                border: "1px solid rgba(255,255,255,0.1)",
              },
            }}
          />
        </AuthProvider>
      </QueryClientProvider>
    </ReduxProvider>
  );
}
