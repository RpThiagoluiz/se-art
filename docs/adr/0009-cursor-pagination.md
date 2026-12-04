# ADR-0009: Cursor pagination for the task list

- **Status**: Accepted
- **Date**: 2026-12-03

## Context

The list page loads tasks incrementally while the user scrolls (infinite scroll). Tasks can be created and deleted while someone is scrolling. The API should also stay usable if the list grows large.

## Options considered

| Option                                   | Pros                                                                                                        | Cons                                                                              |
| ---------------------------------------- | ----------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| Return the whole list                    | simplest                                                                                                    | payload grows without bound; infinite scroll would be fake                        |
| Offset (`page`, `pageSize`)              | easy to explain; allows jumping to page N                                                                   | creating or deleting a task shifts every offset, so items are skipped or repeated |
| Cursor on a position (`createdAt`, `id`) | stable under inserts and deletes; maps directly to an indexed database query; matches tRPC infinite queries | no "jump to page N"                                                               |

## Decision

- Input: `{ limit, cursor? }` with `limit` from 1 to 50 (default 10).
- Output: `{ items, nextCursor }`. `nextCursor` is `null` on the last page.
- Order: `createdAt` descending, `id` descending as a tiebreaker, so the order is total even when two tasks share a timestamp.
- The cursor is opaque: base64url of `<createdAt ms>:<id>`. It encodes a position, not an index, so deleting the last task of a page does not skip the next one. Invalid cursors fail with a domain error (`invalid_input`).
- The service asks the repository for `limit + 1` items to know whether another page exists, without counting.

## Consequences

- The frontend passes `nextCursor` back through TanStack Query's `getNextPageParam`.
- No total count or page numbers. The UI does not need them.
- A database implementation would use `WHERE (created_at, id) < ($1, $2) ORDER BY created_at DESC, id DESC LIMIT $3`.
