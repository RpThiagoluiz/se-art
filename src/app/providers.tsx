"use client";

import type { ReactNode } from "react";
import { Toaster } from "sonner";
import { TRPCReactProvider } from "@/trpc/client";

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
