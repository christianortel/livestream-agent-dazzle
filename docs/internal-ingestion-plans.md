# Internal Ingestion Plans

Date captured: 2026-03-24

This document tracks concrete operator work for vendor and catalog ingestion targets that should support the public peptide site without leaking internal ingestion complexity into the public UX.

## Scope

This planning pass covers:

- `OmegAmino`
- `Alpha Bio Med Labs`
- `ActivePharm`

These are internal/operator workstreams. They are not public product features by themselves.

## Current Implementation State

- Dedicated vendor ingestion subsystem is now implemented under `scripts/vendor-ingestion/`
- Shared output targets are now in place:
  - `data/vendor-ingestion/raw/<vendor>/<timestamp>/`
  - `data/vendor-ingestion/normalized/<vendor>/<timestamp>/`
  - `src/data/generated/vendor-imports.json`
- Implemented adapters:
  - `OmegAmino`
  - `Alpha Bio Med Labs`
  - `ActivePharm`
- `OmegAmino` authentication is designed around a local ignored cookie export referenced by `OMEGAMINO_COOKIE_FILE`
- The remaining operator step is the first authenticated live run and QA pass, not subsystem design

## Shared Objectives

- Expand vendor and product coverage in ways that strengthen the public `Vendors`, `Compounds`, and `Research` surfaces.
- Preserve strict provenance from source site to normalized `Vendor` and `VendorProduct` records.
- Keep credentials, sessions, cookies, and scraping-specific configuration out of the committed codebase.
- Produce outputs that are auditable and reversible:
  - raw capture
  - normalized staging output
  - final imported records

## Shared Output Shape

Each ingestion workstream should produce three layers:

1. Raw snapshot
   - stored under an internal raw-output folder
   - contains unmodified source payloads or page captures
   - purpose: debugging, replay, provenance

2. Normalized staging payload
   - site-specific mapper output
   - purpose: convert source pages/products into a stable internal schema before import

3. Final import payload
   - normalized `Vendor`
   - normalized `VendorProduct[]`
   - optional source records or notes where useful

## File And Secrets Policy

- Never commit:
  - usernames
  - passwords
  - live cookie values
  - browser session exports
  - bearer tokens
- Local-only secrets should live in:
  - environment variables
  - ignored local files
- Raw authenticated outputs should be excluded from git if they contain account-specific session artifacts.

## OmegAmino Plan

### Why it matters

`OmegAmino` is already part of the product’s source and vendor map, but it is currently underpowered because the site is login-gated. It matters because it can improve:

- peptide alias coverage
- category breadth
- product shelf completeness
- public vendor differentiation

### Constraints

- requires login
- likely uses account-gated product visibility
- may use anti-bot or session-sensitive flows
- cannot be treated like a simple public HTML scrape

### Proposed ingestion path

#### Phase 1: Authenticated reconnaissance

Goal:
- confirm whether product data is visible after browser login through:
  - server-rendered HTML
  - JSON endpoints
  - embedded script payloads

Operator actions:
- log into OmegAmino manually in a normal browser
- inspect:
  - product listing pages
  - collection pages
  - product detail pages
  - network requests
- determine whether the easiest stable ingestion route is:
  - HTML parsing with authenticated cookies
  - direct JSON fetches with authenticated cookies
  - Playwright session automation

Deliverable:
- a short local recon note identifying the lowest-friction stable fetch method

#### Phase 2: Session handling

Goal:
- support authenticated fetches without hardcoding credentials

Preferred approach:
- use exported browser cookies or a session-state file

Requirements:
- session material must remain local-only
- automation should read session state from a local ignored path
- no credentials should be committed to source control

Recommended shape:
- local cookie/session file path provided by env var
- ingestion script validates presence before running
- clear failure message if session is missing or expired

#### Phase 3: Raw capture

Goal:
- capture site outputs in replayable form before normalization

Suggested output folder:
- `data/vendor-ingestion/raw/omegamino/`

Suggested captured data:
- collection listing pages
- product detail pages
- any JSON payloads discovered during recon

Requirements:
- keep a timestamped run folder
- keep enough data to replay mapping without re-hitting the site

#### Phase 4: Normalization

Goal:
- map OmegAmino products into internal vendor/product shape

Normalization tasks:
- map vendor identity to the existing `vendor-omegamino`
- extract:
  - product title
  - slug
  - product URL
  - image URL
  - purity if listed
  - quantity / weight if listed
  - category hints
  - peptide/compound aliases
  - stock status if safely available
  - COA or lab-document links if publicly visible after login
- resolve compounds using:
  - exact peptide name
  - alias table
  - manual fallback queue for unresolved items

Suggested output folder:
- `data/vendor-ingestion/normalized/omegamino/`

#### Phase 5: Import and QA

Goal:
- convert normalized output into safe app import payloads

Checks:
- no duplicate products by slug + URL
- no credential/session data in output
- unresolved products clearly flagged
- exact / fallback linkage visible
- purity/COA fields mapped if present

Acceptance criteria:
- `OmegAmino` vendor page shows a materially larger real product shelf
- products link back to exact source URLs
- unresolved mappings are small and reviewable
- no secrets leak into repo files

### Recommended implementation order

1. recon and session strategy
2. raw authenticated capture
3. HTML/JSON mapper
4. normalized payload export
5. import into vendor/product layer
6. QA pass on vendor page

## Alpha Bio Med Labs Plan

### Why it matters

`Alpha Bio Med Labs` is a straightforward public catalog expansion target and should be the faster win compared with OmegAmino.

It matters because it can improve:

- vendor shelf breadth
- public vendor differentiation
- compound mapping coverage
- peptide and support-product discovery

### Constraints

- no login expected for the core collection pages
- still needs normalization and provenance discipline
- site structure may be Shopify or collection-template driven

### Proposed ingestion path

#### Phase 1: Public recon

Goal:
- identify the simplest stable public fetch path

Check for:
- HTML collection pages
- embedded structured data
- Shopify product JSON endpoints
- collection pagination

Deliverable:
- a short recon note confirming preferred fetch method

#### Phase 2: Raw capture

Suggested output folder:
- `data/vendor-ingestion/raw/alpha-biomed-labs/`

Capture:
- main peptide collection page
- paginated collection pages if present
- product detail pages
- any public JSON endpoints if easier than HTML parsing

#### Phase 3: Normalization

Goal:
- map products into the existing vendor/product model

Normalization tasks:
- create or confirm source linkage for `Alpha Bio Med Labs`
- create vendor mapping if not already present in the imported vendor layer
- extract:
  - title
  - slug
  - product URL
  - image URL
  - weight / vial size
  - price if that becomes useful later
  - purity if listed
  - COA/document links if listed
  - compound aliases
  - non-peptide support products where relevant

Suggested output folder:
- `data/vendor-ingestion/normalized/alpha-biomed-labs/`

#### Phase 4: Import and QA

Checks:
- exact compound mapping where possible
- fallback queue for unresolved names
- no duplicate products by URL
- product imagery preserved
- public vendor page materially improved after import

Acceptance criteria:
- `Alpha Bio Med Labs` appears as a differentiated vendor with real products
- vendor tile/logo/product presentation improves public browsing
- compound linkage is strong enough to help `Compounds` and `Vendors`

## ActivePharm Plan

### Why it matters

`ActivePharm` is another public peptide catalog target that can strengthen:

- vendor breadth
- peptide product coverage
- public vendor differentiation
- support-product and supply visibility where relevant

### Constraints

- expected to be a public catalog target
- still requires normalization and provenance discipline
- may expose product data through HTML collections, embedded structured data, or commerce APIs

### Proposed ingestion path

#### Phase 1: Public recon

Goal:
- identify the simplest stable public fetch method

Check for:
- collection pages
- product detail pages
- embedded product JSON
- pagination behavior

Deliverable:
- a short recon note confirming the preferred fetch path

#### Phase 2: Raw capture

Suggested output folder:
- `data/vendor-ingestion/raw/activepharm/`

Capture:
- main collection pages
- product detail pages
- any public JSON/product endpoints if available

#### Phase 3: Normalization

Goal:
- map `ActivePharm` products into the vendor/product model

Normalization tasks:
- create or confirm source linkage for `ActivePharm`
- create vendor mapping if not already present in the imported vendor layer
- extract:
  - title
  - slug
  - product URL
  - image URL
  - weight / vial size
  - purity if listed
  - COA/document links if listed
  - peptide aliases
  - non-peptide support products where useful

Suggested output folder:
- `data/vendor-ingestion/normalized/activepharm/`

#### Phase 4: Import and QA

Checks:
- exact compound mapping where possible
- unresolved mappings clearly flagged
- no duplicate products by slug + URL
- vendor page remains public-facing and not ingestion-oriented

Acceptance criteria:
- `ActivePharm` appears as a differentiated vendor with real products
- main peptide mappings are strong
- unresolved items are small and reviewable
- support products can be included without polluting peptide-first browsing

### Recommended implementation order

1. public recon
2. public collection capture
3. mapper
4. import payload
5. vendor QA and product-card review

## Comparison And Priority

### Recommended first target

Start with `OmegAmino`.

Reason:
- highest user priority
- manual screenshot seeding already exists and should now be replaced
- auth pipeline is implemented and just needs the operator cookie export plus QA

### Recommended second target

Do `Alpha Bio Med Labs` after that.

Reason:
- public catalog
- lower operational complexity than auth-gated targets
- easy follow-through once the shared pipeline is proven on `OmegAmino`

### Recommended third target

Do `ActivePharm` after that.

Reason:
- public catalog
- same shared raw -> normalized -> generated pipeline applies
- useful public shelf expansion once the first two are working

## Minimal Acceptance Criteria For This Planning Phase

This planning phase is complete when:

- both targets have explicit operator workflows
- auth/session constraints are documented
- raw/normalized/final output layers are defined
- the preferred implementation order is clear
- the plan is surfaced somewhere inside the internal operator experience

## Next Implementation Steps

1. Export a local `OmegAmino` cookie JSON file and point `OMEGAMINO_COOKIE_FILE` at it.
2. Run `npm run vendor:ingest -- --vendor omegamino --stage capture`.
3. Run `npm run vendor:ingest -- --vendor omegamino --stage normalize`.
4. Run `npm run vendor:ingest -- --vendor omegamino --stage emit`.
5. QA `/vendors/omegamino`, then repeat for `Alpha Bio Med Labs` and `ActivePharm`.
