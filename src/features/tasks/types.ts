import type { inferRouterOutputs } from "@trpc/server";
import type { AppRouter } from "@/server/routers/_app";

type RouterOutputs = inferRouterOutputs<AppRouter>;

export type Task = RouterOutputs["task"]["getById"];
export type TaskPage = RouterOutputs["task"]["list"];
