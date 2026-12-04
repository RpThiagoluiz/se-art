// Error mapping: docs/adr/0010-trpc-api-layer.md; contract: docs/architecture/backend.md#error-contract
// Transport-neutral error categories. The tRPC layer maps each kind to a TRPCError code
// in one place, so services never import tRPC and new errors need no mapping changes.
export type DomainErrorKind = "not_found" | "invalid_input";

export abstract class DomainError extends Error {
  abstract readonly kind: DomainErrorKind;

  protected constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}
