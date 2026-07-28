"use client";

import { ReactNode, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "react-hot-toast";
import { ThemeClientProvider } from "./components/ThemeProvider";
import AuthProvider from "./components/AuthProvider";
import { WebSocketProvider } from "./components/observability/WebSocketProvider";

export default function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());

  return (
    <ThemeClientProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <WebSocketProvider>{children}</WebSocketProvider>
          <Toaster position="top-right" toastOptions={{ duration: 4200 }} />
        </AuthProvider>
      </QueryClientProvider>
    </ThemeClientProvider>
  );
}
