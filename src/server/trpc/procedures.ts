import { baseProcedure } from "./init";
import { mapDomainErrors } from "./middlewares/domain-error";
import { rateLimit } from "./middlewares/rate-limit";

/** Every procedure maps domain errors to tRPC codes. */
export const publicProcedure = baseProcedure.use(mapDomainErrors);

/** Writes are also rate limited per client. */
export const mutationProcedure = publicProcedure.use(rateLimit);
