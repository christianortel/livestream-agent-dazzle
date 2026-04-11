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

## Current Completion Call

Under the locked completion definition in this document, the website is now `100% complete` on `2026-04-11 -04:00`.

That does **not** mean every vendor exposes full public detail forever. It means:

- every tracked vendor-recovery lane is either materially recovered, honestly gated/partial, or explicitly quarantined by policy
- compound, topic, and creator reduced-audit deficits are closed
- the main public flows now pass the repo-native browser verification run
- build verification passes on the final tree

Any new work from here should be treated as:

- source drift maintenance
- newly discovered vendor-site changes
- future auth refreshes when blocked vendors expose more defensible source data
- CI-enforced regression prevention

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
- `npm run verify:toolchain` passes on the final tree
- `npm run verify:inventory` passes on the final tree
- `npm run verify:vite-contract` passes on the final tree
- `npm run verify:audit` passes on the final tree
- `npm run verify:bundle-contract` passes on the final tree
- `npm run verify:package-contract` passes on the final tree
- `npm run verify:lockfile-contract` passes on the final tree
- `npm run verify:install-contract` passes on the final tree
- `npm run verify:links` passes on the final tree
- `npm run verify:detail-actions` passes on the final tree
- `npm run verify:vendors` passes on the final tree
- `npm run verify:workflow` passes on the final tree
- `npm run verify:tracked-tree` passes on the final tree
- browser QA passes on the main public journeys
- broken-link and dead-action sweeps do not expose material public defects
- `npm run verify:complete` passes as the canonical completion command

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

- `Alpha Bio Med Labs`: `Done`
  - `87` mapped
  - `0` unresolved
  - generated import bundle carries only mapped public shelf rows and is currently stable under the locked vendor-inventory policy

- `RUO.bio`: `Done`
  - `93` mapped
  - `4` unresolved
  - unresolved split:
    - `1` `supply`
    - `3` `opaque`
  - `Adamax` is now treated as an explicit opaque unresolved row unless a defensible local identity becomes possible later
  - `Emoxypine Succinate`, `Cortagen`, and `Prostamax` are now promoted into current source as real compounds with direct PubMed context lanes

- `OmegAmino`: `Done`
  - `17` mapped
  - `12` unresolved
  - unresolved split:
    - `9` `formula-coded`
    - `3` `supply`
  - completion-by-policy note:
    - the stored authenticated capture from `2026-03-24` remains the only usable shelf export in current source
    - a fresh local authenticated recapture rechecked on `2026-04-10 -04:00` redirects straight to `/register`
    - current stored `OmA-*` pages still expose only code names plus mg weights, not defensible public compound identities
    - this lane is considered complete under the locked rules because the auth wall is explicit and the unresolved rows remain honestly classified as formula-coded or supply-only instead of being guessed into named compounds
    - a fresh authenticated cookie export or stronger local product export would be future maintenance, not a current completion blocker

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

- `Research flow clarity`: `Done`
  - top-level research flow is materially better
  - research hub lane switching now uses explicit in-page navigation with URL sync instead of router/hash-only jumps
  - compound-page research flow jumps now use explicit section navigation instead of raw anchor-only jumps
  - browser verification now passes on the real public journeys covered by the repo-native verifier

- `Compound page completeness`: `Done`
  - the public-priority audit queue is closed
  - overview, studies, creator insights, guides, and transcript lanes are now wired deeply enough to clear the evidence audit
  - still depends on final browser QA before the whole product can be called complete

- `Vendor page truthfulness`: `Done`
  - public distinction between exact, listing-only, gated, archived, shelf-only, adjacent, stack, supply, private-label, and opaque rows is materially better
  - AlgoRX now exposes tracked-row class labels directly on the vendor page, so shelf-only, adjacent, and stack treatment states are visible without relying only on deep shelf rows
  - browser verification now passes on actual click paths and representative vendor state labels

### Verification

- `Build verification`: `Done`
  - `npm run build` passes on `2026-04-11`
  - preview route smoke returned `200` for:
    - `/`
    - `/research?view=creator-insights`
    - `/peptides/bpc-157`
    - `/vendors/algorx`
    - `/internal/evidence`
  - current build still contains one intentionally-governed oversize chunk:
    - `seed-data-*.js`
  - that chunk remains non-blocking because it is the known public seed-data payload and is now explicitly governed by the bundle contract instead of being left as an untracked warning

- `Vite build contract verification`: `Done`
  - repo-native Vite build-contract verification now runs through `npm run verify:vite-contract`
  - verified on `2026-04-11 -04:00`
  - checks:
    - both checked-in Vite config files still pin `chunkSizeWarningLimit` to the shared bundle warning boundary of `550 KiB`
    - both checked-in Vite config files still carry the critical manual chunk lanes for:
      - framework/vendor splits
      - generated data
      - seed data
      - vault logic
      - vault state
  - this closes the remaining drift gap where the repo-native bundle contract could stay correct while the checked-in Vite build configuration silently diverged from it

- `Bundle contract verification`: `Done`
  - repo-native bundle-contract verification now runs through `npm run verify:bundle-contract`
  - verified on `2026-04-11 -04:00`
  - checks:
    - build output exists in `dist/assets`
    - emitted `.js` and `.css` chunks do not silently drift past the configured warning boundary of `550 KiB`
    - the only currently allowed oversize chunk is `seed-data-*.js`
    - that allowed oversize chunk still stays within its explicit ceiling of `1,300,000` bytes
  - this closes the remaining gap where build-size regressions could hide behind a previously tolerated warning without any repo-native enforcement

- `Local toolchain verification`: `Done`
  - repo-native toolchain verification now runs through `npm run verify:toolchain`
  - verified on `2026-04-11 -04:00`
  - checks:
    - the live local Node runtime still matches the locked CI/runtime contract: `22.x`
    - the live local `npm` runtime still matches the locked package-manager contract: `10.x`
    - [C:\Users\chris\Peptide-Wiki\package.json](/C:/Users/chris/Peptide-Wiki/package.json) still declares:
      - `engines.node = 22.x`
      - `engines.npm = 10.x`
    - `package.json` and `package-lock.json` exist at the repo root
    - `node_modules` and `node_modules/.bin` are present
    - local `tsc` and `vite` binaries still resolve from the install tree
    - the local Playwright package still resolves from the repo install
  - this closes the failure-mode gap where a damaged local install or wrong local Node/npm runtime surfaced only later as an opaque build error instead of failing fast at the actual cause

- `Vendor inventory verification`: `Done`
  - repo-native inventory verification now runs through `npm run verify:inventory`
  - verified on `2026-04-11 -04:00`
  - guards:
    - tracked generated-bundle inventory matches current source exactly
    - explicit source-only lanes remain declared instead of drifting out of tracking
    - `AlgoRX` treatment inventory still matches the locked public-scope capture policy
    - `ActivePharm`, `OmegAmino`, `RUO.bio`, and `Injectify` unresolved-state policies have not drifted
  - this keeps the completion claim enforceable from code, not just tracker wording

- `Canonical completion verification`: `Done`
  - repo-native aggregate completion verification now runs through `npm run verify:complete`
  - verified on `2026-04-11 -04:00`
  - execution order is locked:
    - local toolchain verification
    - vendor inventory verification
    - Vite build contract verification
    - production build verification
    - bundle contract verification
    - evidence audit verification
    - completion tracker verification
    - package script contract verification
    - package lockfile contract verification
    - package install contract verification
    - CI workflow verification
    - preview verification contract verification
    - internal link verification
    - detail action verification
    - tracked vendor page verification
    - public flow verification
    - committed tracked-tree verification
  - this prevents manual verification drift by turning the final signoff path into one command
  - GitHub Actions now runs this same canonical command on pushes to `main` and on pull requests through:
    - [C:\Users\chris\Peptide-Wiki\.github\workflows\verify-complete.yml](/C:/Users/chris/Peptide-Wiki/.github/workflows/verify-complete.yml)
  - CI now executes the canonical stack on both `ubuntu-latest` and `windows-latest`, so the Windows-specific preview and process-management path is covered at the repository boundary instead of only on the local machine
  - preview-bound verification scripts now reserve their own free local preview ports, which prevents false failures when another preview server is already running on the default port

- `Evidence audit verification`: `Done`
  - repo-native reduced-audit verification now runs through `npm run verify:audit`
  - verified on `2026-04-11 -04:00`
  - checks the live internal evidence page and enforces:
    - `Compounds partial = 0`
    - `Compounds thin = 0`
    - `Topics below standard = 0`
    - `Creators below standard = 0`
    - `Missing PubMed = 0`
  - this turns the zero-deficit evidence claim into code instead of leaving it only in tracker text

- `Internal link verification`: `Done`
  - repo-native link-health verification now runs through `npm run verify:links`
  - verified on `2026-04-11 -04:00`
  - checks:
    - representative pages discover the expected internal routes
    - required internal routes are still reachable from the live public surfaces
    - discovered internal routes render without not-found states
    - discovered internal routes do not throw page-level runtime errors during load
  - this closes the remaining manual gap between browser-flow checks and internal navigation drift

- `Completion tracker verification`: `Done`
  - repo-native tracker-consistency verification now runs through `npm run verify:tracker`
  - verified on `2026-04-11 -04:00`
  - checks:
    - the completion claim is still explicitly present
    - the active completion blocker section still resolves to `none`
    - the canonical verification commands listed in this tracker match the repo-native commands
    - tracked vendor snapshot counts for `AlgoRX`, `Kits4Less`, `ActivePharm`, `Alpha Bio Med Labs`, `Injectify`, `RUO.bio`, and `OmegAmino` still match current source
    - the reduced-audit snapshot still reflects the locked zero-deficit completion state
  - this closes the remaining tracker drift gap between documentation and live source

- `Package script contract verification`: `Done`
  - repo-native package-contract verification now runs through `npm run verify:package-contract`
  - verified on `2026-04-11 -04:00`
  - checks:
    - every required verification script still exists in [C:\Users\chris\Peptide-Wiki\package.json](/C:/Users/chris/Peptide-Wiki/package.json)
    - each verification script still points at the expected local verifier file
    - `package.json` still declares the locked local runtime contract through:
    - `engines.node = 22.x`
    - `engines.npm = 10.x`
  - the package-level verification surface still matches the centralized completion contract
  - this closes the remaining drift gap between the centralized verification contract and `package.json`

- `Package lockfile contract verification`: `Done`
  - repo-native lockfile-contract verification now runs through `npm run verify:lockfile-contract`
  - verified on `2026-04-11 -04:00`
  - checks:
    - [C:\Users\chris\Peptide-Wiki\package-lock.json](/C:/Users/chris/Peptide-Wiki/package-lock.json) still exists
    - the repo still uses `lockfileVersion = 3`
    - lockfile top-level and root package metadata still match [C:\Users\chris\Peptide-Wiki\package.json](/C:/Users/chris/Peptide-Wiki/package.json) for:
      - package name
      - package version
      - `engines.node = 22.x`
      - `engines.npm = 10.x`
  - this closes the remaining drift gap where package metadata and lockfile metadata could diverge silently even though the runtime contract was already declared in `package.json`

- `Package install contract verification`: `Done`
  - repo-native install-contract verification now runs through `npm run verify:install-contract`
  - verified on `2026-04-11 -04:00`
  - checks:
    - the committed [C:\Users\chris\Peptide-Wiki\package.json](/C:/Users/chris/Peptide-Wiki/package.json) and [C:\Users\chris\Peptide-Wiki\package-lock.json](/C:/Users/chris/Peptide-Wiki/package-lock.json) still produce a valid npm install plan through:
      - `npm ci --dry-run --ignore-scripts`
    - installability is verified without mutating the worktree or executing package scripts
  - this closes the remaining gap where manifest and lockfile metadata could still look aligned while the actual dependency graph had drifted into a broken install state

- `CI workflow verification`: `Done`
  - repo-native CI-workflow verification now runs through `npm run verify:workflow`
  - verified on `2026-04-11 -04:00`
  - checks:
    - the workflow still enforces a concurrency guard so redundant push/PR runs cancel older in-flight duplicates
    - the workflow still keeps matrix fail-fast disabled so one OS failure does not hide the other
    - the canonical GitHub Actions workflow file exists
    - the workflow still runs on:
      - pushes to `main`
      - pull requests
    - the workflow still checks out the repository through `actions/checkout@v4`
    - CI still runs on both `ubuntu-latest` and `windows-latest`
    - Node `22` is still the enforced runtime through `actions/setup-node@v4`
    - setup-node still uses `cache: npm`
    - dependency installation still uses `npm ci`
    - Playwright Chromium install remains split correctly between Linux and non-Linux runners
    - the workflow still executes `npm run verify:complete` as the single canonical signoff command
  - this closes the remaining workflow-drift gap between local verification logic and the repository CI contract while also preventing unnecessary overlapping completion runs at the GitHub boundary

- `Preview verification contract verification`: `Done`
  - repo-native preview-contract verification now runs through `npm run verify:preview-contract`
  - verified on `2026-04-11 -04:00`
  - checks:
    - [C:\Users\chris\Peptide-Wiki\scripts\preview-runtime.mjs](/C:/Users/chris/Peptide-Wiki/scripts/preview-runtime.mjs) still exports the shared preview timeout, shared verifier timeout, hydrated app-readiness helper, and strict-port preview startup
    - all preview-bound verifier scripts still import from the shared preview runtime instead of drifting into private timeout and startup behavior
    - preview-bound verifier scripts still derive their step timeout from the shared runtime contract
  - this closes the remaining drift gap between the shared preview-runtime contract and the individual preview-based verifier scripts

- `Committed tracked-tree verification`: `Done`
  - repo-native tracked-tree verification now runs through `npm run verify:tracked-tree`
  - verified on `2026-04-11 -04:00`
  - checks:
    - the current committed tree can be materialized into a detached temporary worktree even when the primary worktree is dirty
    - the canonical completion stack passes from that detached tracked-tree checkout
    - recursive self-verification is skipped correctly inside the nested tracked-tree run
    - temporary worktree and linked dependency cleanup complete after verification
  - this closes the remaining gap between local dirty-worktree verification and the committed tree that GitHub actually tests

- `Detail action verification`: `Done`
  - repo-native detail-action verification now runs through `npm run verify:detail-actions`
  - verified on `2026-04-11 -04:00`
  - checks representative public detail pages for valid outbound actions on:
    - article detail
    - transcript detail
    - research guide workspace
  - enforces usable targets for:
    - `Open original`
    - `Open listing`
    - `Open full entry`
    - `Ask assistant`
    - `Open assistant in new tab`
  - this closes the remaining dead-action drift risk on the content surfaces users actually read

- `Tracked vendor page verification`: `Done`
  - repo-native tracked-vendor verification now runs through `npm run verify:vendors`
  - verified on `2026-04-11 -04:00`
  - checks every tracked public vendor lane directly:
    - `ActivePharm`
    - `AlgoRX`
    - `Alpha Bio Med Labs`
    - `Injectify`
    - `Kits4Less`
    - `OmegAmino`
    - `RUO.bio`
  - enforces the rendered access model and representative vendor-truth snippets for each lane, including:
    - provider-only
    - register-gated
    - public detail
    - public treatment listing
    - archived legacy
    - formula-coded
    - supply
    - private-label
    - opaque
    - shelf-only / adjacent / stack inventory summaries
  - this closes the remaining gap between representative vendor-flow checks and full tracked-vendor page verification

- `Browser verification`: `Done`
  - repo-native browser verification now runs through `npm run verify:public`
  - verified on `2026-04-11 -04:00`
  - covered flows:
    - homepage -> search
    - search -> compound
    - compound page section switching
    - compound -> vendor
    - research hub lane switching
    - AlgoRX vendor truthfulness
    - representative vendor state labels
  - Windows CI public-flow verification was re-hardened after a real hosted-run failure:
    - step timeouts are now `30s` instead of `15s`
    - route checks now wait for actual pathname/search/hash state plus rendered headings instead of relying on brittle exact-URL timing alone
  - preview-based verifiers now share one stricter preview contract:
    - preview readiness is tied to hydrated app content instead of generic `body` visibility
    - preview startup now uses `--strictPort`, so verifier scripts cannot silently probe the wrong port if another preview process races for the same default port
  - no material public-flow or dead-action defect was exposed in the verified journeys

## Live Queue

### Active Completion Blockers

- none

### Future Maintenance Triggers

1. obtain a fresh `OmegAmino` authenticated cookie export or stronger local product export if new access becomes available
2. rerun `npm run verify:inventory` after any vendor-ingestion or tracking change
3. rerun `npm run verify:vite-contract` after any Vite config, chunk warning limit, or manual chunking change
4. rerun `npm run verify:audit` after any compound, topic, creator, or evidence-lane change
5. rerun `npm run verify:bundle-contract` after any build-graph, chunking, seed-data, generated-data, or major route-splitting change
6. rerun `npm run verify:tracker` after any tracker edit or any source change that affects the documented completion snapshot
7. rerun `npm run verify:package-contract` after any `package.json` verification-script change
8. rerun `npm run verify:lockfile-contract` after any `package-lock.json`, package metadata, or runtime-contract change
9. rerun `npm run verify:install-contract` after any dependency, lockfile, or install-surface change
10. rerun `npm run verify:workflow` after any change to the canonical GitHub Actions workflow or completion command contract
11. rerun `npm run verify:preview-contract` after any change to [C:\Users\chris\Peptide-Wiki\scripts\preview-runtime.mjs](/C:/Users/chris/Peptide-Wiki/scripts/preview-runtime.mjs) or any preview-bound verifier script
12. rerun `npm run verify:links` after any navigation, route, or major page-content change
13. rerun `npm run verify:detail-actions` after any article, document, transcript, or outbound-action change
14. rerun `npm run verify:vendors` after any tracked vendor-page, vendor classification, or vendor summary change
15. rerun `npm run verify:public` after any public-flow, vendor-page, or navigation change
16. use `npm run verify:complete` for final signoff after any non-trivial site change
17. rerun vendor recovery when live vendor sites materially change shelf structure or exposed products

## Working Rule

- No task closes on wording alone.
- No vendor row is promoted without defensible source verification.
- No shelf, support, clinic-only, or private-label row becomes a compound unless the identity is real.
- No claim of completion is valid until source checks and the relevant verification step have both passed.
