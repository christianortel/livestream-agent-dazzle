# Post-Board Completion Tracker

Date updated: 2026-04-10 -04:00  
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
- every tracked vendor is either:
  - materially recovered from current public/authenticated source
  - honestly marked gated/partial
  - or explicitly excluded from public shelf expectations
- no stale staging route is presented like current public coverage
- no support, supply, or private-label row masquerades as a compound

2. Compound coverage
- the reduced audit no longer carries meaningful public-priority compound deficits
- real compounds are separated from shelf clutter, blends, and support rows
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
  - support/supply rows
  - gated/private-label/opaque rows

5. Verification
- `npm run build` passes on the final tree
- browser QA passes on the main public journeys
- broken-link and dead-action sweeps do not expose material public defects

## Current Snapshot

### Vendor Recovery

- `Kits4Less`: `In progress`
  - `35` tracked product/context routes
  - `34` current public `kits4less.com` routes
  - `1` archived legacy `staging.kits4less.com` route
  - status:
    - current public shelf materially improved
    - only `Cagrilintide 5mg (Single Vial)` remains archived because no defensible current public route could be verified
    - future recovery still possible if the public site exposes that route later

- `ActivePharm`: `Blocked`
  - `33` mapped
  - `26` unresolved
  - unresolved split:
    - `26` `provider-only-private-label`
  - public-priority treatment:
    - branded proprietary blend compounds in current source are now preserved as exact vendor shelf coverage but marked `vendor-shelf-only`
    - they no longer count as public compound entities in the reduced audit
  - blocker:
    - gated Zoho product identity is still not defensible enough to map the remaining rows safely

- `OmegAmino`: `Blocked`
  - `17` mapped
  - `12` unresolved
  - unresolved split:
    - `9` `formula-coded`
    - `3` `supply`
  - blocker:
    - the stored authenticated capture from `2026-03-24` still remains the only usable shelf export in current source
    - a fresh local authenticated recapture was attempted on `2026-04-10 -04:00` using [C:\Users\chris\Peptide-Wiki\data_source_files\omegamino.cookies.json](/C:/Users/chris/Peptide-Wiki/data_source_files/omegamino.cookies.json)
    - that cookie export now redirects `https://omegamino.net/shop/` straight to `https://omegamino.net/register/?redirect_to=...` and returns `0` product pages
    - the ingestion auth detector has been tightened so expired register redirects now fail honestly instead of writing a misleading zero-product run
    - the stored authenticated `OmA-*` product pages were rechecked directly on `2026-04-10 -04:00` and they still expose only code names plus mg weights, not defensible public compound identities
    - needs a new authenticated cookie export or a stronger local product export before more safe remapping is possible

- `RUO.bio`: `In progress`
  - `93` mapped
  - `4` unresolved
  - unresolved split:
    - `1` `supply`
    - `2` `opaque`
    - `1` readable named extra:
      - `Adamax`
  - note:
    - `Emoxypine Succinate` is now promoted into current source as a real compound with a direct PubMed context lane and RUO.bio shelf mapping
    - `Cortagen` is now promoted into current source as a real compound with a direct PubMed context lane and RUO.bio shelf mapping
    - `Prostamax` is now promoted into current source as a real compound with a direct PubMed context lane and RUO.bio shelf mapping
    - the remaining readable named extra is still a real shelf item, but it does not yet exist as a defensible local compound identity in current source
    - the next safe recovery there is still new compound/evidence work, not another alias-only pass

- `Injectify`: `In progress`
  - `14` mapped
  - `0` unresolved
  - blocker:
    - product-detail experience is still register-gated even though the public shelf is modeled honestly

### Audit Recovery

- `Compound reduced audit`: `In progress`
  - last locked snapshot:
    - `compoundsScopedOut=21`
    - `compoundsBelowStandard=0`
    - `topicsBelowStandard=0`
    - `creatorsBelowStandard=1`
  - note:
    - rerun from current source on `2026-04-10` after the `ActivePharm` proprietary-blend visibility change, the dense GH-axis blend completion pass, the `Semax / Selank` blend completion pass, the `VIP / BPC-157` blend completion pass, the `BPC-157 / TB-500` blend completion pass, the `CJC-1295 / Ipamorelin` blend completion pass, the `GHK-Cu / BPC-157 / TB-500 / Epitalon` blend completion pass, the `GHK-Cu / KPV / BPC-157 / TB-500` blend completion pass, the `PT-141 / Oxytocin / Aminophenpyrrole` blend completion pass, the `GHK-Cu / BPC-157 / TB-500` blend completion pass, the `Methylene Blue / Methylliberine` blend completion pass, the `Tesamorelin / Ipamorelin` blend completion pass, the `Dihexa / Tesofensine / BPC-157` blend completion pass, the `Ibudilast` completion pass, the `Nephrilin` completion pass, the `SLU-PP-332 / 5-Amino-1MQ / BPC-157` blend completion pass, the `Tesofensine / Dihexa` blend completion pass, the `Emoxypine Succinate` completion pass, the `Cortagen` completion pass, the `Prostamax` completion pass, the `Estrogen Management` topic completion pass, and the `Thyroid` topic completion pass
    - the current built reduced audit still scopes out `21` vendor-shelf-only rows; the live compound queue is the remaining public-priority below-standard set after that governance filter
    - `tesamorelin-mgf-ipamorelin-blend` and `ghrp-2-tesamorelin-mgf-ipamorelin-blend` now verify `status: complete`, `score: 1`, `missing: []`
    - `semax-selank-blend` now verifies `status: complete`, `score: 1`, `missing: []`
    - `vip-bpc-157-blend` now verifies `status: complete`, `score: 1`, `missing: []`
    - `bpc-157-tb-500-blend` now verifies `status: complete`, `score: 1`, `missing: []`
    - `cjc-1295-ipamorelin-blend` now verifies `status: complete`, `score: 1`, `missing: []`
    - `ghk-cu-bpc-157-tb-500-epitalon-blend` now verifies `status: complete`, `score: 1`, `missing: []`
    - `ghk-cu-kpv-bpc-157-tb-500-blend` now verifies `status: complete`, `score: 1`, `missing: []`
    - `pt-141-oxytocin-aminophenpyrrole-blend` now verifies `status: complete`, `score: 1`, `missing: []`
    - `ghk-cu-bpc-157-tb-500-blend` now verifies `status: complete`, `score: 1`, `missing: []`
    - `methylene-blue-methylliberine-blend` now verifies `status: complete`, `score: 1`, `missing: []`
    - `tesamorelin-ipamorelin-blend` now verifies `status: complete`, `score: 1`, `missing: []`
    - `dihexa-tesofensine-bpc-157-blend` now verifies `status: complete`, `score: 1`, `missing: []`
    - `idubilast` now verifies `status: complete`, `score: 1`, `missing: []`
    - `nephrilin` now verifies `status: complete`, `score: 1`, `missing: []`
    - `slu-pp-332-5-amino-1mq-bpc-157-blend` now verifies `status: complete`, `score: 1`, `missing: []`
    - `tesofensine-dihexa-blend` now verifies `status: complete`, `score: 1`, `missing: []`
    - `emoxypine-succinate` now verifies `status: complete`, `score: 1`, `missing: []`
    - `cortagen` now verifies `status: complete`, `score: 1`, `missing: []`
    - `prostamax` now verifies `status: complete`, `score: 1`, `missing: []`
    - `nyle-nayga` now verifies `status: complete`, `score: 1`, `missing: []`
    - `david-sinclair` now verifies `status: complete`, `score: 1`, `missing: []`
    - `valter-longo` now verifies `status: complete`, `score: 1`, `missing: []`
    - `santa-cruz-paleo` now verifies `status: complete`, `score: 1`, `missing: []`
    - `tclinic-usa` now verifies `status: complete`, `score: 1`, `missing: []`
    - `the-man-lab` now verifies `status: complete`, `score: 1`, `missing: []`
    - `peptide-buddy` now verifies `status: complete`, `score: 1`, `missing: []`
    - `peter-attia` now verifies `status: complete`, `score: 1`, `missing: []`
    - `gary-brecka` now verifies `status: complete`, `score: 1`, `missing: []`
    - `greg-doucette` now verifies `status: complete`, `score: 1`, `missing: []`
    - `squat-university` now verifies `status: complete`, `score: 1`, `missing: []`
    - `andrew-huberman` now verifies `status: complete`, `score: 1`, `missing: []`
    - `paul-saladino` now verifies `status: complete`, `score: 1`, `missing: []`
    - `ultimate-human` now verifies `status: complete`, `score: 1`, `missing: []`
    - `leo-longevity` now verifies `status: complete`, `score: 1`, `missing: []`
    - `jacob-nachinson` now verifies `status: complete`, `score: 1`, `missing: []`
    - `chase-irons` now verifies `status: complete`, `score: 1`, `missing: []`
    - the compound queue is no longer dominated by `ActivePharm` branded blends and is now materially smaller
    - the public-priority compound queue is now empty
    - current reduced compound queue count is now `0`
    - the public-priority topic queue is now empty
    - current below-standard creator lanes still start with:
      - `1st-detachment`

### Public Product Flow

- `Research flow clarity`: `In progress`
  - top-level research flow is materially better
  - research hub lane switching now uses explicit in-page navigation with URL sync instead of router/hash-only jumps
  - local preview route smoke checks returned `200` for `/`, `/research?view=creator-insights`, and `/peptides/bpc-157` on `2026-04-09`
  - still needs real browser QA and direct-read confidence checks

- `Compound page completeness`: `In progress`
  - literature, creator/practical, transcript, and fit/guardrail modules exist
  - compound research-flow jumps now use explicit in-page section navigation instead of raw hash-only anchors
  - still needs stronger full-page reading flow and browser QA against real user paths

- `Vendor page truthfulness`: `In progress`
  - public distinction between exact, gated, legacy, archived, and vendor-context rows is materially better
  - still needs broader shelf depth

### Verification

- `Build verification`: `Done`
  - final-tree build has been passing after each completion slice

- `Browser verification`: `Not started`
  - the post-board completion phase still needs real end-to-end browser QA on the public flows
  - only local preview route smoke verification has been completed so far

## Live Queue

### Highest-Yield Next Tasks

1. obtain a fresh `OmegAmino` authenticated cookie export or stronger local product export
2. `RUO.bio` named-extra follow-through only if `Adamax` gets a defensible local compound identity first
3. close the real remaining public-priority creator deficits
4. run browser QA on:
   - homepage -> search
   - search -> compound
   - compound -> studies
   - compound -> guides
   - compound -> vendor
   - research hub lane switching

### Next Executable Tasks

1. close the real remaining public-priority creator deficits
2. run browser QA on the main public journeys
3. obtain a fresh `OmegAmino` authenticated cookie export or stronger local product export if new access becomes available
4. `RUO.bio` named-extra follow-through only if `Adamax` gets a defensible local compound identity first

### Current Blocking Risks

- vendor sites that return `403` to direct fetches in this environment
- authenticated vendor capture not always available locally
- the currently stored `OmegAmino` cookie export is stale and now redirects to `/register`
- readable vendor extras that still do not have safe canonical local compound identities
- remaining public-priority creator deficits are now the main content backlog after compound and topic closure
- browser QA not yet rerun after the post-board shelf and flow changes

## Working Rule

- No task closes on wording alone.
- No vendor row is promoted without defensible source verification.
- No shelf/support row becomes a compound unless the identity is real.
- No claim of completion is valid until source checks and the relevant verification step have both passed.
