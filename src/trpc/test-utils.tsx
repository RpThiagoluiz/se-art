import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createTRPCClient, localLink, routerType } from "@trpc/client";
import { Suspense, type ReactNode } from "react";
import superjson from "superjson";
import { appRouter, type AppRouter } from "@/server/routers/_app";
import {
  createTestContext,
  type TestContextOptions,
} from "@/server/trpc/test-utils";
import { TRPCProvider } from "./client";

export function createTRPCTestWrapper(options: TestContextOptions = {}) {
  const context = createTestContext(options);
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, staleTime: Infinity },
      mutations: { retry: false },
    },
  });
  const trpcClient = createTRPCClient({
    router: routerType<AppRouter>(),
    links: [
      localLink({
        router: appRouter,
        transformer: superjson,
        createContext: async () => context,
      }),
    ],
  });

  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>
        <TRPCProvider trpcClient={trpcClient} queryClient={queryClient}>
          <Suspense fallback={null}>{children}</Suspense>
        </TRPCProvider>
      </QueryClientProvider>
    );
  }

  return { Wrapper, queryClient };
}
