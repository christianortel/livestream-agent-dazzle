# Post-Board Completion Tracker

Date updated: 2026-04-11 -04:00  
Primary source of truth for the completion phase after `1-200`.

This document replaces the old fixed-length board as the live execution tracker for getting the product to actual completion.  
The numbered board is done. The product is not.  
Work continues until the exit criteria in this document are met.

## Status Legend

- `Done`: implemented and verified from current source
- `In progress`: actively being worked and materially advanced
- `Blocked`: known gap, but blocked on authentication, source access, or a missing defensible mapping
- `Not started`: acknowledged, but not yet executed

## Completion Exit Criteria

The product is only `100% complete` when all of the following are true:

1. Vendor shelves
- every tracked vendor-recovery lane is either:
  - materially recovered from current public/authenticated source
  - honestly marked gated/partial
  - or explicitly excluded from public shelf expectations
- no stale staging route is presented like current public coverage
- no support, supply, private-label, or clinic-only shelf row masquerades as a compound

2. Compound coverage
- the reduced audit no longer carries public-priority compound deficits
- real compounds are separated from shelf clutter, blends, support rows, and clinic-only shelf rows
- public-priority compounds have complete and usable page structure

3. Research visibility
- users can move directly through:
  - overview
  - studies
  - creator insights
  - guides
  - transcripts
- public reading actions work consistently and predictably

4. Public flow
- homepage -> search -> compound -> research -> vendor is clear and coherent
- vendor pages clearly distinguish:
  - mapped products
  - readable extras
  - support / adjacent rows
  - gated / private-label / opaque rows

5. Verification
- `npm run build` passes on the final tree
- browser QA passes on the main public journeys
- broken-link and dead-action sweeps do not expose material public defects

## Vendor Inventory Audit Rule

Every tracked vendor-recovery lane must have one of these states:

- generated import bundle in [C:\Users\chris\Peptide-Wiki\src\data\generated\vendor-imports.json](/C:/Users/chris/Peptide-Wiki/src/data/generated/vendor-imports.json)
- explicit source-only / local-recovery rationale in this tracker
- explicit blocked auth-gated status in this tracker

Current tracked vendor-recovery inventory:

- Generated bundle lanes:
  - `ActivePharm`
  - `AlgoRX`
  - `Alpha Bio Med Labs`
  - `Injectify`
  - `OmegAmino`
  - `RUO.bio`
- Explicit source-only / local-recovery lane:
  - `Kits4Less`

No tracked vendor-recovery lane is currently missing from the tracker.

## Current Snapshot

### Vendor Recovery

- `AlgoRX`: `Done`
  - promoted from a source / vendor hybrid into a real vendor-recovery lane
  - now emitted through the generated vendor-import bundle
  - current-source public treatment inventory recovered from the live `/treatments` page:
    - `58` in-scope public rows
    - `12` mapped compound-aligned treatments
    - `46` unresolved shelf rows
    - unresolved split:
      - `27` `vendor-shelf-only-treatment`
      - `14` `adjacent-treatment`
      - `5` `stack`
    - `1` exact public per-item route
    - all remaining rows use the live public listing honestly instead of pretending to have stable public detail routes
  - scope rule applied:
    - coaching, labs, merch, and other non-treatment services stay outside completion scope

- `Kits4Less`: `Done`
  - current source still carries:
    - `35` tracked product/context routes
    - `34` current public `kits4less.com` routes
    - `1` archived legacy `staging.kits4less.com` route
  - the remaining archived route is explicitly quarantined and no longer presented as current public coverage

- `ActivePharm`: `Done`
  - `33` mapped
  - `26` unresolved
  - unresolved split:
    - `26` `provider-only-private-label`
  - the remaining rows are explicitly governed as gated private-label shells, not as missing public compounds

- `Injectify`: `Done`
  - `14` mapped
  - `0` unresolved
  - public shelf is modeled honestly
  - detail treatment is explicitly communicated as register-gated instead of being implied as fully public

- `RUO.bio`: `Done`
  - `93` mapped
  - `4` unresolved
  - unresolved split:
    - `1` `supply`
    - `3` `opaque`
  - `Adamax` is now treated as an explicit opaque unresolved row unless a defensible local identity becomes possible later
  - `Emoxypine Succinate`, `Cortagen`, and `Prostamax` are now promoted into current source as real compounds with direct PubMed context lanes

- `OmegAmino`: `Blocked`
  - `17` mapped
  - `12` unresolved
  - unresolved split:
    - `9` `formula-coded`
    - `3` `supply`
  - blocker:
    - the stored authenticated capture from `2026-03-24` remains the only usable shelf export in current source
    - a fresh local authenticated recapture rechecked on `2026-04-10 -04:00` redirects straight to `/register`
    - current stored `OmA-*` pages still expose only code names plus mg weights, not defensible public compound identities
    - needs a fresh authenticated cookie export or a stronger local product export before more safe remapping is possible

### Audit Recovery

- `Compound reduced audit`: `Done`
  - verified from current source on `2026-04-11`
  - locked snapshot:
    - `compoundsScopedOut=21`
    - `compoundsBelowStandard=0`
    - `topicsBelowStandard=0`
    - `creatorsBelowStandard=0`
  - note:
    - public-priority compound queue is closed
    - public-priority topic queue is closed
    - public-priority creator queue is closed
    - `1st-detachment` now verifies:
      - `status: complete`
      - `score: 1`
      - `missing: []`
      - `articleCount: 1`
      - `transcriptCount: 2`
      - `totalReadingCount: 3`

### Public Product Flow

- `Research flow clarity`: `In progress`
  - top-level research flow is materially better
  - research hub lane switching now uses explicit in-page navigation with URL sync instead of router/hash-only jumps
  - compound-page research flow jumps now use explicit section navigation instead of raw anchor-only jumps
  - still needs full browser verification on the real public journeys

- `Compound page completeness`: `Done`
  - the public-priority audit queue is closed
  - overview, studies, creator insights, guides, and transcript lanes are now wired deeply enough to clear the evidence audit
  - still depends on final browser QA before the whole product can be called complete

- `Vendor page truthfulness`: `In progress`
  - public distinction between exact, listing-only, gated, archived, shelf-only, adjacent, stack, supply, private-label, and opaque rows is materially better
  - still needs browser QA on actual click paths and dead-action checks

### Verification

- `Build verification`: `Done`
  - `npm run build` passes on `2026-04-11`
  - preview route smoke returned `200` for:
    - `/`
    - `/research?view=creator-insights`
    - `/peptides/bpc-157`
    - `/vendors/algorx`
    - `/internal/evidence`

- `Browser verification`: `Blocked`
  - the completion phase still needs real end-to-end browser QA on the public flows
  - route smoke checks alone are not enough for final completion signoff
  - local `agent-browser` CLI is not currently installed in this environment, so real browser automation is blocked until a usable browser driver is available

## Live Queue

### Highest-Yield Next Tasks

1. run full browser QA on:
   - homepage -> search
   - search -> compound
   - compound -> studies
   - compound -> guides
   - compound -> vendor
   - research hub lane switching
   - vendor shelf item click-through
2. rerun final build and dead-action / broken-link verification after browser fixes
3. obtain a fresh `OmegAmino` authenticated cookie export or stronger local product export if new access becomes available

### Current Blocking Risks

- browser QA has not yet been completed on the real public journeys
- the local browser automation CLI is unavailable in the current environment
- `OmegAmino` still depends on fresh authenticated access that is not currently available
- vendor sites that redirect or gate detail can still drift and must be rechecked during final QA

## Working Rule

- No task closes on wording alone.
- No vendor row is promoted without defensible source verification.
- No shelf, support, clinic-only, or private-label row becomes a compound unless the identity is real.
- No claim of completion is valid until source checks and the relevant verification step have both passed.
