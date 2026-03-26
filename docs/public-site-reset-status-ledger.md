# Public Site Reset Status Ledger

Date updated: 2026-03-26  
Primary source of truth: [public-site-reset-requirements.md](C:\Users\chris\Peptide-Wiki\docs\public-site-reset-requirements.md)

This document is the execution ledger for the reset plan.  
It exists so the original review stays preserved while implementation status is tracked separately.

## Status Legend

- `Done`: implemented and materially in place
- `Partial`: implemented in part, but still needs meaningful follow-through
- `Needs refinement`: working, but not polished enough to call finished
- `Not started`: acknowledged, but not implemented yet

## Snapshot

- Public positioning and navigation reset: `Done`
- Home page reset: `Done`
- Public assistant simplification: `Done`
- Compounds cleanup: `Done`
- Categories visual cleanup: `Partial`
- Vendors cleanup and logo pass: `Done`
- Public purity / COA presentation: `Done`
- Calculator practical upgrade: `Done`
- Practical quick-tools rethink: `Done`
- Research public cleanup: `Done`
- Final public route audit: `Done`
- Shared public tile customization pass: `Done`
- Internal/admin surfaces removed from public-first flow: `Partial`
- Creator/source expansion planning: `Done`
- Creator/source ingestion execution: `Done`
- Authenticated vendor ingestion planning: `Done`
- Authenticated vendor ingestion execution: `Partial`
- Looksmaxing expansion: `Not started`
- Traffic-based trending: `Not started`

## Live Execution Tracker

### Done

- Public/internal route split is in place for the confusing operator-first pages
- Compounds, vendors, calculator, categories, research, and assistant all received their public cleanup passes
- Vendor purity / COA visibility is on the public vendor and product surfaces
- OmegAmino now has a real imported product shelf instead of a placeholder vendor profile
- Alpha Bio Med Labs now has an initial exact public product shelf instead of a source-only placeholder
- Vendor trust/context pass now includes:
  - stronger vendor card transparency cues
  - no-product vendor pages that explain what is public already
  - source transparency context on vendor detail pages
  - related-reading visibility on vendor detail pages
- Vendor shelf breadth improved again:
  - Alpha Bio Med Labs now has a materially broader exact public shelf mapped across GH-axis, regenerative, metabolic, and specialty products
  - ActivePharm now has a real generated vendor-import bundle recovered from its gated Zoho store sitemap
  - current ActivePharm live bundle quality:
    - 10 mapped products with exact product URLs preserved
    - 49 unresolved products retained honestly where blends or opaque store slugs prevented a safe peptide mapping
    - single-product mappings now cover HCG, semaglutide, tirzepatide, KPV, kisspeptin-10, DSIP, ipamorelin, and 5-Amino-1MQ
- Live vendor-ingestion execution improved again:
  - Alpha Bio Med Labs now has a real generated vendor-import bundle emitted from a live catalog capture
  - current Alpha Bio live bundle quality:
    - 61 mapped products
    - 26 unresolved products kept honestly instead of being forced into bad mappings
    - partial Shopify capture recovery is now supported when listing-page rate limits interrupt the run
- Internal ingestion planning now explicitly tracks:
  - Alpha Bio Med Labs
  - OmegAmino
  - ActivePharm
- Calculator wording no longer leads with internal-feeling `Saved setups`
- The public quick-tools layer now points at practical actions instead of weak operator-adjacent shortcuts:
  - direct reconstitution math
  - direct insulin / IM draw guides
  - bloodwork checkpoint reference
  - side-by-side compound comparison
- Calculator now includes a public bloodwork checkpoint reference alongside dose math and syringe visuals
- The first final-audit cleanup pass is in:
  - compound list copy no longer references internal maintenance behavior
  - category detail pages now talk about reading sets rather than public collections
  - vendor pages are less import/QA-heavy in their user-facing copy
- Public reading surfaces now have a cleaner consistency pass:
  - article, document, and transcript empty states now point users back toward broader public reading paths
  - article/document/transcript detail pages now use `reading-set` language instead of `collection` language
  - the article catalog stat grid now fits its five visible stat cards cleanly
- First responsive tightening pass is in:
  - assistant intro tiles no longer jump to a cramped three-column layout on mid-width screens
  - category visual tiles no longer jump to a cramped four-column layout on mid-width screens
- Public catalog sidebars now only become sticky on wide layouts, which removes the awkward stacked sticky-filter behavior on smaller screens
- The public route audit is complete enough to close:
  - main public routes were checked for internal/operator wording leaks
  - public reading surfaces received empty-state, wording, and layout consistency fixes
  - the main catalog/list pages received the highest-signal responsive fixes found during the audit
- Shared public tiles now have clearer visual separation by content type:
  - topics, sources, articles, documents, and transcripts no longer read like the same card with swapped text
  - stat tiles now read more like site-signal panels instead of generic duplicate cards
  - compounds, vendors, categories, reading surfaces, and home stat lanes now sit in a more intentionally differentiated visual system
- Responsive polish received another pass on the main public pages:
  - major public page headings now step down more cleanly on smaller screens
  - smaller stat and metadata strips no longer force cramped three-column layouts as early
  - the highest-signal tablet-width pressure points in compounds, vendors, categories, assistant, calculator, and research were reduced
- Main public route shell checks are now clean locally:
  - `/`
  - `/home`
  - `/peptides`
  - `/vendors`
  - `/research`
  - `/calculator`
  - `/assistant`
  - `/categories`
  - all returned `200` on the local app during the latest smoke pass
- Creator/source ingestion execution Phase 1 is now materially in place:
  - explicit pipeline presets and a `creator-phase-1-sweep` exist in [src/lib/pipelines.ts](C:\Users\chris\Peptide-Wiki\src\lib\pipelines.ts)
  - transcript-backed generated bundles now exist for:
    - More Plates More Dates
    - Tanner/Tattered
    - Vigorous Steve
    - Tclinic USA
    - The Man Lab
    - Chase Irons
    - Peptide Buddy
  - the generated manifest is clean and no longer carries the temporary smoke-test artifacts
  - the importer was corrected so seed linking and source-lane matching now work off the real typed seed arrays rather than empty parser output
- Generated bundle hygiene is now enforced:
  - empty pipeline runs no longer emit saved bundle files
  - the generated manifest is rebuilt from the real non-empty bundle set
  - temporary zero-record retarget/test bundles were pruned from `public/import-presets/generated`
- Creator/source breadth is broader beyond Phase 1:
  - a `creator-phase-2-sweep` now exists in [src/lib/pipelines.ts](C:\Users\chris\Peptide-Wiki\src\lib\pipelines.ts)
  - transcript-backed generated bundles now exist for:
    - Andrew Huberman
    - Bryan Johnson
    - Peter Attia
    - Gary Brecka
    - Ultimate Human
    - Greg Doucette
    - Squat University
  - current quality split:
    - materially usable: Andrew Huberman, Bryan Johnson
    - still thin or target-limited: Peter Attia, Gary Brecka / Ultimate Human, Greg Doucette, Squat University
- Creator/source breadth expanded again beyond Phase 2:
  - a `creator-phase-3-sweep` now exists in [src/lib/pipelines.ts](C:\Users\chris\Peptide-Wiki\src\lib\pipelines.ts)
  - transcript-backed generated bundles now exist for:
    - Nyle Nayga
    - Jacob Nach
    - 1st Detachment
    - Leo Longevity
    - David Sinclair
    - Valter Longo
    - Paul Saladino
    - Santa Cruz Paleo
  - current quality split:
    - materially usable: Nyle Nayga, David Sinclair, Valter Longo, Paul Saladino
    - still thin or target-limited: Jacob Nach, 1st Detachment, Leo Longevity, Santa Cruz Paleo
- Thin-lane retargeting was executed after the initial Phase 2/3 sweeps:
  - public YouTube search retries were run for Peter Attia, Greg Doucette, Ultimate Human, Squat University, Jacob Nach, Leo Longevity, and Santa Cruz Paleo
  - those retries produced 0 additional usable transcripts across the batch
  - that closes the generic-search retry path for those lanes; the next real improvement requires stronger direct video/channel targets rather than more broad searches
- Exact direct-target recovery improved the weakest remaining creator lanes again:
  - 1st Detachment now has a second usable transcript from a direct Tanner/Tattered episode target
  - Leo Longevity now has its first usable transcript from a direct `How to Use HCG` target
  - Santa Cruz Paleo now has its first usable transcript from a direct `Should you use PEPTIDES? Nobody talks about this` target
  - the real blocker for Leo and Santa was source-lane alias matching, which is now corrected in the pipeline runner
- Thin Phase 3 lanes were deepened again with exact direct targets:
  - Jacob Nach now has a second usable transcript from `Top 5 Peptides For Fat Loss`
  - Leo Longevity now has a second usable transcript from `Bostin Loyd on MK-677, CJC-1295, and the Insulin Debate`
  - Santa Cruz Paleo now has a second usable transcript from `Are PEPTIDES and TEST worth it for young people?`
  - 1st Detachment now has two more usable transcripts from exact Tanner/TRT-focused official episodes
  - a `creator-phase-3-depth-sweep` now exists in [src/lib/pipelines.ts](C:\Users\chris\Peptide-Wiki\src\lib\pipelines.ts) so those verified follow-up targets are runnable without guesswork

### Needs Improvement

- Alpha Bio Med Labs now has broader mapped coverage, but it still does not represent the full live shelf
- ActivePharm now has a real captured/imported exact-URL shelf, but the product metadata remains partial:
  - the recoverable source is the gated Zoho store sitemap rather than open product detail pages
  - many store entries are still opaque slugs or multi-active blends, so they remain unresolved on purpose
  - a deeper normalization pass would need better store access or stronger mapping intelligence for the opaque/private-label items
- Vendor trust is stronger, but product-level testing/COA coverage still depends on how much real vendor data is imported
- Creator/content ingestion breadth is still incomplete across the full source list beyond Phase 1
- Several Phase 2 creator lanes are now live, but some still need better direct targets:
  - Peter Attia improved after a direct official lab-test video target, but the lane is still too thin to call done
  - Greg Doucette improved after a direct official build-muscle video target, but the lane is still too thin to call done
  - Squat University improved after a direct official tendon-focused video target, but the lane is still too thin to call done
  - Ultimate Human improved after a direct official peptides/Q&A video target, but the lane is still too thin to call done
- Several Phase 3 creator lanes still need better direct targets:
  - Jacob Nach now has 2 direct working videos, but the lane is still too thin to call done
  - Leo Longevity now has 2 direct working videos, but the lane is still too thin to call done
  - Santa Cruz Paleo now has 2 direct working videos, but the lane is still too thin to call done
  - 1st Detachment now has 4 usable transcripts, but the lane is still too interview-heavy and narrow to call done
- Some Phase 1 creator lanes are usable but still thin:
  - Tanner/Tattered is currently a public interview lane, not a broad channel sweep
  - Tclinic USA currently relies on a direct usable public video target instead of a broader working channel sweep
  - Chase Irons currently relies on a captioned interview target rather than a deeper ecosystem pull
- Visual consistency is stronger now, but a fuller device-by-device polish pass is still needed to catch any remaining awkward density or wrapping on smaller screens
- A fuller production QA pass is still needed before calling the whole site production-clean:
  - final device-by-device responsive QA
  - browser-render route-by-route smoke testing in a deployed environment

### Not Started

- Looksmaxing expansion
- Pickup / dating-related expansion
- Traffic-driven trending
- Final full-site production QA / responsive audit

## Product Positioning

### 1. Remove workstation / vault / archive framing

- Status: `Done`
- Notes:
  - public branding and homepage messaging were rewritten away from `offline-first workstation`, `vault`, and `private archive`
  - browser title and public metadata were also updated

### 2. Reposition the site as a public peptide / PED / bodybuilding knowledge product

- Status: `Done`
- Notes:
  - public-facing copy now centers compounds, vendors, research, bloodwork education, calculator workflows, and AI-assisted exploration

### 3. Keep the public product focused on peptides + PEDs + bodybuilding first

- Status: `Done`
- Notes:
  - the public IA and messaging were moved toward that focus
  - longevity remains visible, but no longer dominates the product identity

### 4. Keep longevity secondary

- Status: `Done`
- Notes:
  - longevity is still in scope but not treated as the first pillar of the public experience

### 5. Keep looksmaxing as future expansion, not immediate co-equal scope

- Status: `Done`
- Notes:
  - acknowledged in requirements and planning
  - not being surfaced as a first-wave public feature

## Navigation And Public IA

### 6. Public nav should only show Home / Compounds / Research / Vendors / Calculator / Assistant

- Status: `Done`
- Notes:
  - public nav was simplified to those six destinations

### 7. Remove Saved from public nav

- Status: `Done`

### 8. Remove Quality from public nav

- Status: `Done`

### 9. Hide Notes / Saved / Quality / Packs / Sources from public-first discovery

- Status: `Partial`
- Notes:
  - removed from public nav and main public discovery emphasis
  - topic, category, home, search, and research flows no longer push users into packs, sources, notes, or other operator surfaces
  - internal routes still exist directly and are grouped behind internal/operator surfaces
  - a harder admin/public split is still pending if we want full access control or stronger hiding

### 10. Keep internal tools available for operator use

- Status: `Done`
- Notes:
  - internal routes still exist and have not been deleted

## Home Page

### 11. Replace the old homepage messaging

- Status: `Done`
- Notes:
  - public hero and supporting sections were rewritten

### 12. Remove source mix from public home

- Status: `Done`

### 13. Remove notes as a highlighted public quick tool

- Status: `Done`

### 14. Replace operator-style quick tools with practical public shortcuts

- Status: `Done`
- Notes:
  - homepage now emphasizes compounds, research, vendors, calculator, assistant, and public content lanes

### 15. Preserve trending and leave room for future traffic-based ranking

- Status: `Partial`
- Notes:
  - trending remains visible
  - traffic-driven behavior is not implemented yet

## Research

### 16. Make Research more user-friendly

- Status: `Done`
- Notes:
  - research was rewritten as a public-facing hub rather than a raw object-type switchboard

### 17. Keep research useful for the AI backend without making the UI feel like a corpus explorer

- Status: `Done`
- Notes:
  - public research now emphasizes studies, creator insights, guides, and AI research
  - raw registries were demoted from the main public framing

### 18. Continue importing multi-format content for sitewide use and AI background knowledge

- Status: `Partial`
- Notes:
  - the system supports this and creator/source planning is in place
  - actual ingestion breadth across the named creator set is not complete yet

### 19. Packs should not be a public mental model

- Status: `Partial`
- Notes:
  - packs are no longer public-first and public topic/category flows now use research-set language instead of pack-explorer language
  - they still exist internally and have not been fundamentally redesigned

### 20. Sources should not be a public-first browsing concept

- Status: `Partial`
- Notes:
  - public emphasis was removed and research/topic/category flows now treat sources as background provenance rather than the main destination
  - the route still exists for internal/provenance use

## Assistant

### 21. Convert the assistant to a clean chat-first interface

- Status: `Done`
- Notes:
  - chat-first layout implemented
  - starter prompts, cleaner structure, and hidden advanced areas are in place

### 22. Hide advanced filters by default

- Status: `Done`

### 23. Make the assistant feel like a strong workout / health / performance assistant

- Status: `Needs refinement`
- Notes:
  - UI is much cleaner
  - deeper voice, answer quality, and agent behavior can still improve

## Compounds

### 24. Remove visible checklist / audit feel from the public compounds area

- Status: `Done`

### 25. Finish compound card/detail consistency

- Status: `Needs refinement`
- Notes:
  - public mess was reduced significantly
  - further polish is still possible across detail layout and comparison flow

## Categories

### 26. Add peptide visuals to categories

- Status: `Done`
- Notes:
  - category cards and category detail pages now surface linked compound imagery

### 27. Strengthen category landing/detail pages

- Status: `Done`
- Notes:
  - category pages now use compound visuals, public-facing assistant/research entry points, creator coverage, and focused-research language instead of raw pack terminology

### 28. Expand categories if needed

- Status: `Partial`
- Notes:
  - the structure is better, but category breadth has not been fully expanded yet

### 29. Expand peptide coverage inside categories

- Status: `Partial`
- Notes:
  - some category-to-compound coverage improved
  - this still needs broader data work

## Vendors

### 30. Add vendor logos

- Status: `Done`
- Notes:
  - real logos or stronger brand assets are now wired into the vendor system

### 31. Improve vendor differentiation

- Status: `Done`
- Notes:
  - cards, detail pages, logos, and brand-specific tile tuning have all been improved

### 32. Surface purity / testing / COA information under vendors and products

- Status: `Done`
- Notes:
  - public COA and purity visibility now exists on vendor pages and product presentation

### 33. Consider non-peptide supplies / adjacent products

- Status: `Partial`
- Notes:
  - documented as a requirement and direction
  - not built into a meaningful browsing layer yet

### 34. Add OmegAmino ingestion plan

- Status: `Done`

### 35. Add Alphabiomedlabs ingestion plan

- Status: `Done`

### 36. Add ActivePharm as another reputable peptide source

- Status: `Done`

### 37. Make OmegAmino show real compounds/products

- Status: `Done`
- Notes:
  - authenticated OmegAmino capture, normalization, and generated import are now in place
  - vendor page now has a real imported product shelf with exact product URLs, pricing, imagery, and unresolved proprietary/support items split out honestly

### 38. Make AlgoRX show properly as a vendor

- Status: `Done`
- Notes:
  - source-backed vendor profile exists now

## Calculator

### 39. Add insulin syringe visual draw guide

- Status: `Done`

### 40. Add 3 mL IM syringe visual draw guide

- Status: `Done`

### 41. Fix units / mL handling

- Status: `Done`

### 42. Make the calculator practical for bodybuilder-facing workflows

- Status: `Done`

## Notes / Saved / Quality / Packs / Sources

### 43. Notes should stop making public product sense

- Status: `Done`
- Notes:
  - notes remain internal and are no longer a public product priority

### 44. Saved should stop being a public concept

- Status: `Done`

### 45. Quality should stop being a public product pillar

- Status: `Done`
- Notes:
  - purity / COA moved into vendor detail where users actually care about it

### 46. Packs should stop being a public-first concept

- Status: `Partial`
- Notes:
  - public emphasis was reduced
  - deeper conceptual rethink is still open if desired

### 47. Sources should become provenance / origin inspection, not public-first browsing

- Status: `Partial`
- Notes:
  - direction is set, but the route still exists and still needs ongoing reframing

## Content Expansion

### 48. Add creator/source targets named in the review

- Status: `Done`
- Notes:
  - many of the named creators and ecosystems were added to the source map and public research framing

### 49. Actually ingest and map broad creator content from those ecosystems

- Status: `Partial`
- Notes:
  - the planning and source registry work are in place
  - the full execution across YouTube, podcasts, creator sites, and transcripts is not done yet
  - broad search retarget retries were executed for the weakest current creator lanes and did not improve the usable transcript counts, which means the next expansion work needs stronger direct targets rather than more generic retries

### 50. Keep imported content serving the site and AI, not turning the UI into an ingestion dashboard

- Status: `Done`

## Authenticated Ingestion

### 51. OmegAmino authenticated ingestion planning

- Status: `Done`

### 52. OmegAmino authenticated ingestion execution

- Status: `Done`
- Notes:
  - dedicated vendor-ingestion subsystem is implemented and has now completed a first live authenticated run
  - raw capture, normalized bundle, generated app import, and build verification all succeeded
  - unresolved proprietary/support products are preserved instead of being forced into bad peptide mappings

### 53. Alpha Bio Med Labs ingestion execution

- Status: `Done`
- Notes:
  - public-catalog adapter is implemented in the shared vendor-ingestion subsystem
  - first live capture / normalize / emit run is now complete
  - the live Alpha Bio bundle currently emits 61 mapped products and 26 unresolved products
  - the adapter now recovers partial raw captures when Shopify listing-page rate limits interrupt the run, so useful shelf data is not lost just because the source returns `429`

## Future Scope

### 54. Looksmaxing expansion

- Status: `Not started`

### 55. Pickup / dating-related expansion

- Status: `Not started`

### 56. Traffic-driven trending

- Status: `Not started`

## Recommended Next Priorities

1. Expand creator transcript/article ingestion using stronger direct targets for the thin lanes rather than more generic public search retries
2. Continue category expansion so every major public topic has strong compound and research coverage
3. Improve ActivePharm normalization beyond the recovered exact-URL shelf, especially for opaque/private-label SKUs and blend-heavy entries
4. Tighten the remaining internal/public split around direct operator routes if we want stronger hiding than the current de-emphasis
5. Keep refining theme, branding, and content presentation as the public product hardens
