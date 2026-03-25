# Public Site Reset Status Ledger

Date updated: 2026-03-24  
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
- Research public cleanup: `Done`
- Internal/admin surfaces removed from public-first flow: `Partial`
- Creator/source expansion planning: `Done`
- Creator/source ingestion execution: `Partial`
- Authenticated vendor ingestion planning: `Done`
- Authenticated vendor ingestion execution: `Partial`
- Looksmaxing expansion: `Not started`
- Traffic-based trending: `Not started`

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

- Status: `Partial`
- Notes:
  - public-catalog adapter is implemented in the shared vendor-ingestion subsystem
  - still awaiting first live capture / normalize / emit run and QA

## Future Scope

### 54. Looksmaxing expansion

- Status: `Not started`

### 55. Pickup / dating-related expansion

- Status: `Not started`

### 56. Traffic-driven trending

- Status: `Not started`

## Recommended Next Priorities

1. Execute real vendor ingestion for `Alpha Bio Med Labs`, `ActivePharm`, and `OmegAmino`
2. Expand creator transcript/article ingestion across the named bodybuilding and peptide voices
3. Continue category expansion so every major public topic has strong compound and research coverage
4. Tighten the remaining internal/public split around direct operator routes if we want stronger hiding than the current de-emphasis
5. Keep refining theme, branding, and content presentation as the public product hardens
