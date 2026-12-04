import "server-only";
import {
  createTRPCOptionsProxy,
  unstable_createHydrateClient,
} from "@trpc/tanstack-react-query";
import { headers } from "next/headers";
import { cache } from "react";
import { appRouter } from "@/server/routers/_app";
import { createTRPCContext } from "@/server/trpc/context";
import { makeQueryClient } from "./query-client";

// Server Component bindings: docs/adr/0017-trpc-client-with-tanstack-query.md
export const getQueryClient = cache(makeQueryClient);

const createContext = cache(async () =>
  createTRPCContext({ headers: await headers() }),
);

export const trpc = createTRPCOptionsProxy({
  ctx: createContext,
  router: appRouter,
  queryClient: getQueryClient,
});

export const HydrateClient = unstable_createHydrateClient(getQueryClient);
