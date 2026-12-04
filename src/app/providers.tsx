"use client";

import type { ReactNode } from "react";
import { Toaster } from "sonner";
import { TRPCReactProvider } from "@/trpc/client";

// tRPC + TanStack Query and toasts: docs/adr/0017-trpc-client-with-tanstack-query.md, docs/adr/0019-sonner-toasts.md
export function Providers({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <TRPCReactProvider>
      {children}
      <Toaster
        position="bottom-right"
        theme="light"
        closeButton
        toastOptions={{ classNames: { toast: "font-sans" } }}
      />
    </TRPCReactProvider>
  );
}
