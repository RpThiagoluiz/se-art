# ADR-0001: Record architecture decisions

- **Status**: Accepted
- **Date**: 2026-12-03

## Context

This project is evaluated on its decisions as much as on its code. Library choices and design trade-offs are easy to forget and hard to explain later from the code alone. Comments only explain local decisions, and a long design document goes out of date.

## Options considered

| Option                      | Pros                                            | Cons                                                    |
| --------------------------- | ----------------------------------------------- | ------------------------------------------------------- |
| No written record           | no overhead                                     | reasons are lost; choices look arbitrary                |
| One design document         | single place to read                            | grows stale; hard to see when and why something changed |
| ADRs, one file per decision | small, dated, written when the decision is made | one more file per decision                              |

## Decision

Record each significant decision as an ADR in `docs/adr/`, using `template.md`. Every new dependency ships with its ADR in the same change.

## Consequences

- Reviewers can trace why each library is in `package.json`.
- Writing the ADR at decision time costs a few minutes per decision.
- Revisit if ADRs start describing trivial choices; they are for decisions with real alternatives.
