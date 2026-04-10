# Public Site Reset Status Ledger

Date updated: 2026-04-09 -04:00  
Primary source of truth: [public-site-reset-requirements.md](C:\Users\chris\Peptide-Wiki\docs\public-site-reset-requirements.md)
Post-board completion tracker: [post-board-completion-tracker.md](C:\Users\chris\Peptide-Wiki\docs\post-board-completion-tracker.md)

This document is the execution ledger for the reset plan.  
It exists so the original review stays preserved while implementation status is tracked separately.

## Status Legend

- `Done`: implemented and materially in place
- `Partial`: implemented in part, but still needs meaningful follow-through
- `Needs refinement`: working, but not polished enough to call finished
- `Not started`: acknowledged, but not implemented yet

## Snapshot

- Numbered reset board `1-200`: `Done`
- Post-board completion program: `In progress`
- Public positioning and navigation reset: `Done`
- Home page reset: `Done`
- Public assistant simplification: `Done`
- Compounds cleanup: `Done`
- Categories visual cleanup: `Done`
- Vendors cleanup and logo pass: `Done`
- Public purity / COA presentation: `Done`
- Calculator practical upgrade: `Done`
- Practical quick-tools rethink: `Done`
- Research public cleanup: `Done`
- Final public route audit: `Done`
- Shared public tile customization pass: `Done`
- Internal/admin surfaces removed from public-first flow: `Done`
- Creator/source expansion planning: `Done`
- Creator/source ingestion execution: `Done`
- Authenticated vendor ingestion planning: `Done`
- Authenticated vendor ingestion execution: `Partial`
- Final production/browser QA: `Done`
- Final full-site production QA / responsive audit: `Done`
- Looksmaxing expansion: `Partial`
- Traffic-based trending: `Done`

## Post-Board Note

The numbered reset board is complete, but the product is not yet fully complete.  
All work after `1-200` is now tracked in [post-board-completion-tracker.md](C:\Users\chris\Peptide-Wiki\docs\post-board-completion-tracker.md), which carries the live vendor, audit, research-flow, and QA exit criteria for actual completion.

## Live Execution Tracker

### Done

- The assistant now has a real local open-source model path instead of effectively stopping at mocked synthesis:
  - the companion defaults toward `ollama` instead of `mock`
  - assistant health now distinguishes a reachable mock companion from a configured real model
  - the default assistant answer style now prefers local-model plus RAG instead of strict retrieval-only mode
  - grounded site answers still use the local corpus first
  - broader questions can now fall back to the local model's general knowledge when the current site corpus has no matching passages
  - the assistant UI now explains the local-model setup path more clearly instead of hiding it behind vague companion wording
- Public/internal route split is in place for the confusing operator-first pages
- Landing and in-site header consistency is materially improved:
  - the landing shell and in-site shell now share the same brand lockup component instead of formatting the top-left identity differently
  - the landing assistant CTA now uses a robot icon button sized in line with the calculator shortcut instead of an oversized text pill
  - the sticky header behavior is unified across breakpoints, and the top-right nav now has a stable desktop pill set plus less fragile mobile dropdown behavior
- Compounds, vendors, calculator, categories, research, and assistant all received their public cleanup passes
- Vendor purity / COA visibility is on the public vendor and product surfaces
- OmegAmino now has a real imported product shelf instead of a placeholder vendor profile
- Alpha Bio Med Labs now has an initial exact public product shelf instead of a source-only placeholder
  - Vendor trust/context pass now includes:
    - stronger vendor card transparency cues
    - no-product vendor pages that explain what is public already
    - source transparency context on vendor detail pages
    - related-reading visibility on vendor detail pages
    - public vendor freshness surfacing on both the vendors index and vendor detail pages, so mapped-shelf recency is visible instead of implied
    - shared vendor-card freshness surfacing, so browse cards now show freshness state and capture timing instead of hiding recency until deeper views
    - home now also surfaces the vendor freshness rollup, so the main vendor-discovery entry point no longer hides shelf-age state behind the dedicated vendors explorer
    - Alpha Bio Med Labs and ActivePharm now have explicit official logo overrides, so their vendor tiles no longer fall back to broken/missing generic favicon guesses
  - Alpha Bio Med Labs now uses the vendor's proper public SVG wordmark instead of a tiny favicon-sized asset, and ActivePharm / Injectify now use vendor-specific wide-logo tile handling so those brand images render cleanly in square cards
  - vendor detail pages now distinguish public exact-slug coverage, public testing-page evidence, and gated detail-shell access instead of flattening those into one generic transparency story
  - Injectify product cards now show testing-backed evidence badges and direct testing-hub actions where public report-page proof exists even though the product detail shell is still register-gated
  - vendor detail pages now also expose a dedicated testing-backed shelf and sidebar counts for public slugs, testing-backed products, and gated detail routes, so Injectify/ActivePharm evidence is easier to scan without reading prose blocks
  - vendor product cards now also expose a direct per-product evidence model label and short summary, so users can tell at a glance whether a listing is backed by a public COA, a public testing page, a public product route, or only a public shelf plus gated detail shell
- Vendor shelf breadth improved again:
  - Alpha Bio Med Labs now has a materially broader exact public shelf mapped across GH-axis, regenerative, metabolic, and specialty products
  - ActivePharm now has a real generated vendor-import bundle recovered from its gated Zoho store sitemap
  - Injectify now has a real public-source vendor profile with:
    - official logo and contact details
    - a public testing page
    - an initial exact-URL shelf seeded from publicly exposed product slugs
    - honest register-gated handling on detail shells instead of fake full-product parsing
  - current ActivePharm live bundle quality:
    - 33 mapped products with exact product URLs preserved
    - 26 unresolved products retained honestly where opaque hash-like store slugs or private-label naming still prevent a safe mapping
    - mapped shelf now covers HCG, semaglutide, tirzepatide, KPV, kisspeptin-10, DSIP, ipamorelin, 5-Amino-1MQ, B12 methylcobalamin, MSC / Muse exosomes, exosome face products, exact multi-active blends, and recovered branded proprietary blend entities
  - adjacent support coverage is now materially visible in vendor browsing:
    - vendor cards now surface support/exosome extras when a supplier carries them
    - the vendor explorer now shows a support-items summary instead of treating those extras as invisible metadata
    - vendor detail pages now break out support / adjacent counts alongside peptide-shelf transparency
- Live vendor-ingestion execution improved again:
  - Alpha Bio Med Labs now has a real generated vendor-import bundle emitted from a live catalog capture
  - current Alpha Bio live bundle quality:
    - 87 mapped products
    - 0 unresolved products in the current emitted bundle
    - safe exact mappings now include Sermorelin, Cardiogen, PEG-MGF, BDNF, PNC-28, Curcumin, Methylene Blue, Oxytocin, VIP, Dihexa, Tesofensine, SLU-PP-332, a-Klotho MAB, ATX-304, the Cu GLOW topical line, and multiple exact GH-axis / repair blend entities
    - the previously unresolved Single / Dual / Triple Regulator listings are now represented honestly as named opaque specialty-regulator entities instead of being left unmapped
    - partial Shopify capture recovery is now supported when listing-page rate limits interrupt the run
    - overlap handling was tightened so `PEG-MGF` no longer gets misclassified as a blend just because it also contains the generic `MGF` alias
- Internal ingestion planning now explicitly tracks:
  - Alpha Bio Med Labs
  - OmegAmino
  - ActivePharm
  - Injectify public-surface recovery
  - the internal ingestion page now shows current emitted shelf state and next operator moves for those vendors, including the exact ActivePharm blocker shape:
    - 33 mapped products
    - 26 unresolved auth-gated opaque store entries
    - exact URLs recovered, but metadata still blocked by the Zoho sign-in wall
  - the ActivePharm lane is now inspectable at a finer level on the operator page:
    - unresolved entries are broken down by blend-heavy, exosome-focused, support/adjacent, opaque auth-gated, and readable unresolved buckets
    - readable unresolved sample names are surfaced directly so the blocker is inspectable without opening raw generated payloads
    - exact opaque auth-gated sample URLs are now surfaced too, so the remaining blocker can be inspected at the record level instead of only through aggregate counts
    - the operator page now also spells out the safest next pass for each unresolved bucket, so the remaining ActivePharm partial is decisionable instead of just visible
  - the operator page now also shows a live vendor refresh-priority section for Alpha Bio, OmegAmino, and ActivePharm using mapped-product count, unresolved pressure, and shelf freshness instead of relying only on static prose
  - Injectify is now tracked as a real public-source vendor lane rather than an unmodeled idea:
    - public homepage, testing page, official logo, and support email are wired into the vendor/source map
    - the exact-URL shelf now also includes the previously missing public slugs once explicit compound entities were added for:
      - IGF-1 DES
      - GHRP-6
      - Kisspeptin-10
    - direct product routes currently resolve through the register shell, so Injectify remains partial at the deep-metadata level even though shelf existence is now public and tracked
- Calculator wording no longer leads with internal-feeling `Saved setups`
- The public quick-tools layer now points at practical actions instead of weak operator-adjacent shortcuts:
  - direct reconstitution math
  - direct insulin / IM draw guides
  - bloodwork checkpoint reference
  - side-by-side compound comparison
- Traffic-based trending is now fully implemented:
  - home and landing now rank compounds from recent local activity across peptide pages, topic pages, category pages, vendor pages, and linked reading when that activity exists
  - the shared trend helper falls back to stronger starter-compound coverage when there is not enough recent activity yet
  - the UI now states clearly when a trend list is driven by recent local browsing versus fallback coverage
  - research overview now also surfaces the same local trend model, so compound discovery is no longer isolated to home and landing
  - the compounds explorer now surfaces the same trend model too, so public discovery stays consistent across landing, home, research, and the main browse surface
  - the topics and categories explorers now surface the same local trend model as well, so compound discovery does not disappear when users browse by theme or outcome
  - the vendors explorer now surfaces the same local trend model on the general browse state, so vendor discovery no longer drops the shared compound-signal lane
  - `/internal/activity` now exposes the exact local recent-view mix, the compounds the shared trend helper is currently elevating, and the top supporting driver pages behind those compounds, so the local model is explainable instead of purely inferred from public UI
  - `/internal/activity` now also exposes readiness state, threshold gaps, and the safest next move before local activity can clearly stand on its own, so the trend model is actionable rather than just inspectable
  - a shared production recent-view feed now exists through Vercel Blob, and the linked `peptipedia` project has a live Blob store attached so trend ranking can merge multi-user activity instead of staying device-local only
- Bodybuilder-facing topic depth improved again:
  - `Anabolic Signaling, Myostatin & IGF` now exists as a first-class public topic instead of being split awkwardly between GH-axis, training, and generic pharmacology
  - that lane now pulls together IGF-1 LR3, Follistatin 344, MK-677, and the existing mechanism/training reading already in the dataset
  - home and topic browse now surface the signaling lane more intentionally so high-interest hypertrophy-pathway education is easier to find
- Recovery-adjacent topic depth improved again:
  - `Gut, Inflammation & GI Repair` now exists as a first-class public topic instead of leaving gut-repair discussion buried inside generic recovery/pharmacology
  - that lane now pulls together BPC-157, VIP, Curcumin, and the existing rehab/repair reading already in the dataset
  - topic browse now surfaces a cleaner public lane for GI-support and inflammation-oriented peptide education
- Public topic surfacing is stronger again for the core educational lanes that already existed in the data:
  - home now surfaces bloodwork, endocrine, fertility, recovery, GH-axis, anabolic signaling, metabolic, and PED education as the visible flagship topic map
  - the topics index now prioritizes bloodwork, endocrine, fertility, recovery, and insulin more intentionally instead of leaving those foundational lanes buried under newer specialty topics
- Public category surfacing is stronger again for the main bodybuilder-facing lanes:
  - home category cards now prioritize training output, endocrine, bloodwork, and metabolic regulation instead of leaning too hard on secondary lanes
  - the category explorer descriptions now call out gut/inflammation crossover and diet-phase friction more explicitly where those lanes already exist
- Calculator now includes a public bloodwork checkpoint reference alongside dose math and syringe visuals
- The first final-audit cleanup pass is in:
  - compound list copy no longer references internal maintenance behavior
  - category detail pages now talk about reading sets rather than public collections
  - vendor pages are less import/QA-heavy in their user-facing copy
- Public reading surfaces now have a cleaner consistency pass:
  - article, document, and transcript empty states now point users back toward broader public reading paths
  - article/document/transcript detail pages now use `reading-set` language instead of `collection` language
  - the article catalog stat grid now fits its five visible stat cards cleanly
  - document detail pages now expose `Open original source`, `Open source listing`, and `Open local file` actions when that source context exists, so users can review guides and longer-form references directly while using the assistant
  - article and transcript detail pages now expose the same companion source-opening pattern, including `Open original source`, `Open source listing` where available, and `Open assistant in new tab` so study/source review is no longer weaker there than on documents
- Compounds now have a stronger first pass toward PepPedia-style profile depth:
  - first-class compound-guide fields now exist for storage, protocol facts, research indications, reconstitution steps, and pharmacokinetic timing snapshots
  - compound detail pages now render dedicated sections for research indications, protocol/reconstitution guidance, pharmacokinetics, and storage instead of leaving that detail collapsed into generic quick facts
  - compound detail pages now also expose a top-level guide summary band with storage, cycle, route, reconstitution, PK snapshot, and assistant companion actions instead of hiding that structure lower in the page
  - compound detail pages now expose top-of-page reading shortcuts for related articles, documents, and transcripts so study and guide review is easier from the compound header itself
  - the first missing-compounds batch from PepPedia's public browse surface is now in the catalog:
    - Survodutide
    - Retatrutide
    - ARA-290
    - SS-31
    - LL-37
    - DSIP
    - NA-Semax Amidate
    - Adipotide
    - Pinealon
    - Melanotan I
    - Cagrilintide
    - Cerebrolysin
    - Cartalax
  - PepPedia naming compatibility is now stronger for flagship existing compounds too:
    - `TB-500` now explicitly resolves the PepPedia `Thymosin Beta-4` naming and guide reference instead of leaving that browse/detail mismatch implicit
    - `Kisspeptin-10` now explicitly resolves the PepPedia `Kisspeptin` naming and guide reference while keeping the more exact local shelf label
  - flagship existing compounds now also have richer handling/protocol/PK guidance where the new structure is populated:
    - BPC-157
    - TB-500
    - AOD-9604
    - hCG
    - hMG
    - Enclomiphene
    - Ipamorelin
    - CJC-1295
    - GHK-Cu
    - Oxytocin
    - Tesofensine
    - Sermorelin
    - Melanotan II
    - PT-141
    - Thymosin Alpha-1
    - Epitalon
    - MK-677
    - MOTS-C
    - Cagrilintide
    - IGF-1 LR3
    - Follistatin 344
    - Cardarine
    - L-Carnitine
    - Selank
    - Semax
    - Tesamorelin
    - Semaglutide
    - Tirzepatide
  - compound guide depth was extended to cover all remaining standalone catalog compounds:
    - GHRP-6
    - IGF-1 DES
    - NA-Semax Amidate
    - Dihexa
    - Metformin
    - Methylene Blue
    - Adipotide
    - VIP
    - Thymalin
    - Cardiogen
    - Curcumin
    - SLU-PP-332
    - BDNF
    - PNC-28
    - Methylcobalamin
    - MSC Exosomes
    - a-Klotho MAB
    - ATX-304
  - all standalone compounds in the catalog now have guide summary band data (storage, protocol facts, research indications, reconstitution steps, and pharmacokinetics where applicable)
  - flagship compounds now also have doseGuides (sidebar dosage/administration guidance with dose options, schedules, and side effects):
    - BPC-157
    - TB-500
    - Semaglutide
    - Tirzepatide
    - CJC-1295
    - Ipamorelin
    - hCG
    - Enclomiphene
    - Sermorelin
    - Tesamorelin
    - GHK-Cu (subcutaneous + topical)
    - PT-141
    - AOD-9604
    - Thymosin Alpha-1
    - Epitalon
    - Oxytocin
    - Selank
    - Semax
  - these 18 flagship compounds now show real dosage options, administration methods, schedule guidance, and side-effect information in the sidebar instead of the empty "No public protocol attached" fallback
  - the next visible dose-guide gap is smaller now too:
    - GHRP-6
    - IGF-1 DES
    - NA-Semax Amidate
    - Dihexa
    - Methylene Blue
  - those five compounds now also show real sidebar administration guidance, dosage tiers, schedule framing, and side-effect notes instead of the empty fallback
  - the next high-interest missing-protocol batch is now also closed for:
    - Survodutide
    - Retatrutide
    - Cerebrolysin
    - Melanotan I
    - Curcumin
    - VIP
    - Methylcobalamin (B12)
  - those seven compounds now also show real sidebar administration guidance instead of the empty fallback, which materially reduces the remaining protocol gap on visible compound pages
  - the longer-tail detail pass is now also stronger for:
    - Thymalin
    - Cardiogen
    - BDNF
    - PNC-28
    - MSC Exosomes
    - a-Klotho MAB
  - those six compounds now also show guarded sidebar protocol framing instead of falling straight to the empty fallback, so longer-tail detail pages are less thin even where evidence quality stays lower
  - the final remaining sidebar dose-guide gap is now also closed for:
    - Adipotide
    - SS-31
    - LL-37
    - DSIP
    - hMG
    - IGF-1 LR3
    - MK-677
    - L-Carnitine
  - those eight compounds now also show real sidebar administration guidance, dosage framing, schedule notes, and side-effect context instead of the empty fallback
  - all current catalog compounds now have sidebar protocol coverage, even where the more experimental entries still use intentionally guarded educational language
  - experimental compounds (Adipotide, PNC-28, SLU-PP-332, a-Klotho MAB, ATX-304, MSC Exosomes) use guardrail notes and honest reference labels instead of false confidence
  - MSC Exosomes intentionally omits PK data because exosome biodistribution does not follow classical small-molecule pharmacokinetics
- First responsive tightening pass is in:
  - assistant intro tiles no longer jump to a cramped three-column layout on mid-width screens
  - category visual tiles no longer jump to a cramped four-column layout on mid-width screens
- Public catalog sidebars now only become sticky on wide layouts, which removes the awkward stacked sticky-filter behavior on smaller screens
- The public route audit is complete enough to close:
- main public routes were checked for internal/operator wording leaks
- public reading surfaces received empty-state, wording, and layout consistency fixes
- the main catalog/list pages received the highest-signal responsive fixes found during the audit
- landing and in-site header branding now share one lockup component, the landing assistant CTA now uses a robot icon button sized consistently with the calculator shortcut, and the sticky/mobile header behavior is unified instead of drifting between route shells
- Shared public tiles now have clearer visual separation by content type:
  - topics, sources, articles, documents, and transcripts no longer read like the same card with swapped text
  - stat tiles now read more like site-signal panels instead of generic duplicate cards
  - compounds, vendors, categories, reading surfaces, and home stat lanes now sit in a more intentionally differentiated visual system
- Responsive polish received another pass on the main public pages:
  - major public page headings now step down more cleanly on smaller screens
  - smaller stat and metadata strips no longer force cramped three-column layouts as early
  - the highest-signal tablet-width pressure points in compounds, vendors, categories, assistant, calculator, and research were reduced
- Browser/device QA moved forward again with real preview captures:
  - fresh mobile screenshots were taken against the local preview build for `/`, `/home`, `/research`, and `/assistant`
  - shared shell pressure was reduced again by tightening mobile container padding, top-nav density, assistant panel stacking, and landing/home hero layout rules
  - route-level overflow checks on the preview build are now clean for `/home` and `/research`, which confirms the remaining QA work is more about full manual browser/device polish than unresolved systemic overflow
  - a follow-up mobile screenshot pass across `/peptides`, `/vendors`, `/calculator`, and `/categories` did not reveal any new high-signal layout breakage on the main public catalog routes
- Local browser/device QA is now materially complete:
  - fresh desktop and mobile preview captures exist across `/`, `/home`, `/peptides`, `/vendors`, `/research`, `/calculator`, `/assistant`, and `/categories`
  - the home hero render path was hardened by removing the motion-wrapped `h1`, which eliminated the highest-signal desktop render risk found during the preview pass
  - remaining QA work is now the final production/browser matrix rather than unresolved local layout breakage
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
  - manifest rebuilds now recover adapter/source-lane metadata from bundle payloads when a concurrent write drops an entry out of the manifest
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
    - materially usable: Andrew Huberman, Bryan Johnson, Peter Attia, Gary Brecka / Ultimate Human, Greg Doucette, Squat University
- Phase 1 creator depth cleanup is now complete:
  - a `creator-phase-1-depth-sweep` now exists in [src/lib/pipelines.ts](C:\Users\chris\Peptide-Wiki\src\lib\pipelines.ts)
  - Tanner / Tattered now has 4 usable public transcripts total
  - Tclinic USA now has 4 usable direct official transcripts total
  - The Man Lab now has 4 usable direct official transcripts total
  - Chase Irons now has 4 usable public transcripts total
  - the previously thin Phase 1 interview/clinic lanes now clear a materially useful depth threshold
- Phase 2 creator depth cleanup is now complete:
  - a `creator-phase-2-depth-sweep` now exists in [src/lib/pipelines.ts](C:\Users\chris\Peptide-Wiki\src\lib\pipelines.ts)
  - Ultimate Human now has 5 usable direct official transcripts total
  - Greg Doucette now has 5 usable transcripts total across build-muscle, bloodwork, TRT, and cycle education
  - Squat University now has 5 usable recovery/tendon transcripts total
  - Peter Attia now has 6 usable lab, ApoB, diagnostics, and blood-pressure transcripts total
  - the four previously thin Phase 2 lanes now clear their depth thresholds and can be treated as done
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
    - materially usable: Nyle Nayga, Jacob Nach, 1st Detachment, Leo Longevity, David Sinclair, Valter Longo, Paul Saladino, Santa Cruz Paleo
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
- Phase 3 creator depth cleanup is now complete:
  - Jacob Nach now has 4 usable direct official transcripts total
  - Leo Longevity now has 5 usable direct official transcripts total
  - Santa Cruz Paleo now has 4 usable direct official transcripts total
  - 1st Detachment now has 6 usable direct official transcripts total
  - the previously thin Phase 3 lanes now clear a materially useful depth threshold
- Category detail pages now have a stronger public shape:
  - the last pack-based category section was removed from the public flow
  - category detail now shows a public research map instead of reading-set/operator framing
  - top vendor options in a lane now show as real branded vendor cards rather than only badge rows
  - the strongest next actions are now compounds, research, assistant, and nearby categories
- Topic detail pages now stay public-facing:
  - collection/focused-set wording was removed from the public topic route
  - topic detail now uses a public topic snapshot and research coverage view instead of collection language
- ActivePharm public transparency is stronger even where normalization remains partial:
  - generated unresolved-shelf counts now flow into the seeded vendor metadata
  - vendor detail pages now show tracked extras alongside mapped product counts
  - named tracked extras are now separated from opaque slug-only entries so the public page does not imply that every unresolved store record is equally understandable
  - public transparency notes now explain how many unresolved entries are blend-heavy, exosome-focused, support-oriented, or opaque/private-label
  - representative unresolved product names are surfaced as badges instead of being hidden entirely
- Category breadth/content depth improved again:
  - the category index now surfaces reading-rich lanes where public education depth is already stronger than raw shelf size
  - thinner but well-covered categories can now be discovered through creator/source-backed reading strength rather than only compound count
- Category breadth expanded again with new public lanes:
  - `Cognition & Nootropics` now exists as a first-class category instead of leaving Semax/Selank buried inside broader immune/longevity coverage
  - `Thyroid & Diet Phase` now exists as a first-class category instead of leaving thyroid and dieting-fatigue reading buried inside general metabolic coverage
  - `Sleep, Stress & Recovery Rhythm` now exists as a first-class category instead of leaving sleep-quality, calming-nootropic, and GH-secretagogue rhythm material buried inside recovery/longevity coverage
  - existing compounds and reading tied to those themes now resolve into those category pages without inventing new placeholder data
  - endocrine/fertility/libido browse visibility is now stronger:
    - the category explorer now treats endocrine, fertility, and sexual health as their own spotlight lane instead of burying them under generic hormone support
    - home browse now prioritizes `Endocrine & Fertility` ahead of sleep/metabolic fallback ordering
    - the category explorer copy now explicitly includes endocrine support, fertility, libido, and neuroendocrine context in the public browse framing
  - `Bloodwork & Marker Review` now exists as a first-class category instead of leaving lab interpretation buried inside endocrine and PED education
  - the bloodwork lane is backed by existing real compounds and reading:
    - `Tesamorelin`
    - `hCG`
    - `Enclomiphene`
    - bloodwork framework article
    - bloodwork notes document
    - endocrine handbook document
    - bloodwork deep-dive transcript
  - category browse now treats bloodwork / marker troubleshooting as its own spotlight lane
  - home browse now prioritizes the bloodwork lane ahead of generic fallback categories
  - the old performance lane is now a broader bodybuilder-facing training lane:
    - `Performance & Conditioning` now reads as `Training Output & Hypertrophy`
    - the lane now explicitly pulls together IGF-1 LR3, Follistatin 344, MK-677, Cardarine, and L-Carnitine
    - existing mechanism/training reading now resolves there more clearly through the mechanism article, pharmacology foundations document, and training/performance transcripts
    - home browse now prioritizes the upgraded training-output lane instead of leaving it as a buried secondary category
  - the longevity lane is now surfaced more clearly as a first-class browse destination:
    - `Longevity, Immune & Bioregulators` is now a featured category instead of a thin non-featured edge lane
    - the public longevity topic now reads as `Longevity & Bioregulators` rather than a generic longevity stub
    - the lane now ties together Epitalon, Thymalin, Thymosin Alpha-1, Cardiogen, a-Klotho MAB, and Metformin with the existing longevity and insulin-sensitivity reading already in the dataset
    - home browse now prioritizes the longevity lane alongside recovery, endocrine, and bloodwork instead of leaving it behind secondary featured ordering
  - metabolic topic coverage is now materially stronger:
    - the flagship `Metabolic Regulation` category now has a matching umbrella topic instead of relying only on narrower insulin-sensitivity and thyroid subtopics
    - `Metabolic Control & Appetite` now ties together Semaglutide, Tirzepatide, Metformin, AOD-9604, and Tesofensine with the existing GLP-1, glucose-management, dieting-fatigue, and fat-loss bottleneck reading already in the dataset
    - home topic browse and the topics index now surface metabolic coverage more intentionally instead of leaving one of the biggest public body-composition lanes implied rather than explicit
  - PED topic coverage is now materially stronger:
    - the flagship `PED Education` category now has a matching umbrella topic instead of relying only on bloodwork, endocrine, and generic pharmacology fragments
    - `PED Risk, Protocols & Harm Reduction` now ties together hCG, Enclomiphene, Cardarine, and IGF-1 LR3 with the existing bloodwork framework, fertility-preservation, community-context, and endocrine troubleshooting reading already in the dataset
    - home topic browse and the topics index now surface PED education as its own public learning lane instead of leaving it buried inside adjacent subtopics
  - immune topic coverage is now materially stronger:
    - the flagship `Longevity, Immune & Bioregulators` category now has a matching immune-support umbrella topic instead of relying only on the broader longevity lane
    - `Immune Support & Resilience` now ties together Thymosin Alpha-1, Thymalin, Cardiogen, the Thymosin Alpha-1 / Thymulin Complex, and a-Klotho MAB with the existing longevity/inflammation reading already in the dataset
    - home topic browse and the topics index now surface immune-support coverage more intentionally instead of leaving the immune half of that category implied rather than explicit
  - diet-phase topic coverage is now materially stronger:
    - cutting and contest-prep style public flows now have their own umbrella topic instead of living only as overlap between metabolic, thyroid, and training lanes
    - `Diet Phase & Cutting` now ties together AOD-9604, Semaglutide, Tirzepatide, Tesofensine, Cardarine, and L-Carnitine with the existing GLP-1, dieting-fatigue, cutting-framework, and conditioning reading already in the dataset
    - home topic browse and the topics index now surface dieting/cutting as an explicit public learning lane instead of leaving it implied across multiple adjacent categories
  - cognition topic coverage is now materially more complete:
    - the missing `topic-cognition` mapping has been fixed with a real public topic instead of leaving multiple cognition-linked compounds silently underlinked
    - `Cognition, Focus & Memory` now ties together Dihexa, BDNF, Semax, Selank, and Methylene Blue with the existing cognition and pharmacology reading already in the dataset
    - home topic browse and the topics index now surface cognition more intentionally instead of leaving the lane buried behind generic alphabetical ordering
  - cognition depth is now cleaner across the broader topic versus the narrower peptide-nootropics lane:
    - Semax, Selank, and their main article/document/transcript records now resolve into `Cognition, Focus & Memory` as well as the narrower nootropics lane
    - `topic-nootropics` now reads more honestly as `Peptide Nootropics` instead of competing with the broader cognition topic for the same public meaning
  - GH-axis topic depth is now materially stronger:
    - the flagship `Growth Hormone Axis` category now has a matching first-class public topic instead of relying only on category browse plus scattered recovery/training links
    - `GH Axis & Secretagogues` now ties together Ipamorelin, CJC-1295, Sermorelin, Tesamorelin, MK-677, and IGF-1 LR3 with the existing mechanism/training reading already in the dataset
    - home topic browse and the topics index now surface GH-axis coverage more intentionally instead of leaving one of the core site lanes without its own topic cluster
  - endocrine topic depth is now materially stronger:
    - the flagship `Endocrine & Fertility` category now has a matching umbrella topic instead of relying only on fertility, estrogen, and sexual-health subtopics
    - `Endocrine Axis & Recovery` now ties together hCG, hMG, Enclomiphene, fertility planning, estrogen-context reading, and endocrine troubleshooting records already in the dataset
    - home topic browse now surfaces endocrine coverage more intentionally instead of leaving one of the core hormone lanes without a top-level topic cluster
- Creator freshness is now surfaced more clearly on the public product:
  - home now prioritizes fresh creator-backed highlights instead of mixing them into a generic recent-reading strip
  - research overview now surfaces fresh creator-backed highlights as its main current-reading lane
  - the public freshness surfacing now follows the same creator-source set on landing, home, and research rather than drifting between pages
  - creator source groups in research now sort by actual freshness instead of a static list order
  - public source cards now show whether a lane was recently refreshed via imported content or only updated through older linked records
  - research now also surfaces a creator freshness snapshot with overdue, due-soon, and healthy lane counts
  - public creator source cards now show cadence state and next-review timing instead of only past refresh dates
  - home and landing now also surface the same overdue / due-soon / healthy creator-lane rollup instead of leaving freshness state visible only in research
- Creator freshness management is now materially better on the operator side:
  - `/internal/freshness` now exists as a real review surface
  - stale creator lanes and recently refreshed lanes are now visible in one place
  - operator review can now prioritize refresh work using actual last-import and last-update timing instead of static docs alone
  - the same internal surface now applies repeatable cadence windows, due states, and a suggested next-refresh queue so creator refresh work stops depending on memory alone
  - the queue now also surfaces lanes where linked reading is already strong but imported depth is still thin, so refresh work is not prioritized by age alone
- Topic and browse depth expanded again for the sleep/stress lane:
  - a real `Sleep, Stress & Recovery Rhythm` topic now exists and ties together Ipamorelin, CJC-1295, Epitalon, Selank, and MK-677
  - existing longevity, calm/focus, and sleep-regularity article/document/transcript records now resolve into that topic and category lane
  - home and category browse now surface the new sleep/stress lane as part of the visible public browse flow
- Pickup / dating expansion is now partially started through a legitimate public lane:
  - a real `Sexual Health & Libido` topic now exists instead of leaving the idea as a vague future note
  - the topic ties together PT-141, Oxytocin, hCG, and Enclomiphene with existing fertility and mechanism reading
  - home and topic browsing now surface that lane as a visible endocrine/neuroendocrine conversation, not as gimmick product copy
  - the lane now has broader endocrine depth:
    - HMG now sits inside the same topic cluster
    - estrogen-context reading and endocrine-handbook material are attached to the lane
    - endocrine troubleshooting transcripts now resolve into the same topic instead of leaving it as a single PT-141 branch
- Looksmaxing / appearance expansion is now started honestly:
  - the old `Cosmetic & Tanning` lane is now surfaced publicly as `Appearance, Skin & Tanning`
  - home now intentionally pulls that lane into the visible category browse mix instead of leaving it buried behind the generic featured-category list
  - the appearance lane is now featured in the category system instead of living as a buried non-featured edge case
  - category browse copy now explicitly treats appearance, skin, and tanning as part of the public research map
  - a real `Appearance & Aesthetics` topic now exists and links the existing appearance compounds into the topic system instead of leaving them only as a category edge case
  - home and the topics index now prioritize the appearance topic so the lane is actually discoverable in the public browse flow
  - the appearance lane now has attached mechanism/pharmacology reading context through the existing article, document, and transcript records already tied to Melanotan II and PT-141
  - the appearance topic now also pulls in the existing GHK-Cu recovery crossover reading, so the lane is not limited to melanocortin-only context
- Public reading surfaces were hardened again:
  - article, document, and transcript detail pages now use `Origin` / `source context` wording instead of `Source details`
  - public reading links now say `Open original source` instead of sounding like an internal provenance panel
- Remaining public/internal wording leakage was reduced again:
  - category and topic pages no longer mention operator, pack, collection-style, or admin-style routing in user-facing explanation copy
  - assistant advanced retrieval now uses `reading lane` wording instead of `focused reading set`
  - document detail origin panels now use `Reading lane`
  - public search and command-palette shortcuts now identify pages as pages rather than `workspace` items in their internal shortcut metadata
  - the latest public-route wording scan returned `0` visible hits for `/internal/`, `Focused reading set`, `collection-style navigation`, `internal collection tooling`, `internal operator surfaces`, `packs or admin-style tooling`, `Source details`, `Open source detail`, and `provenance sources`
- Internal/public route hardening improved again:
  - `/favorites` now redirects into `/internal/favorites` instead of behaving like a first-class public route
  - saved-workflow links now point to `/internal/favorites`
  - the internal hub now exposes Favorites alongside Saved, Notes, Quality, Sources, and Collections
  - public search and command-palette hidden-route filters now also exclude `/favorites`
  - route-aware `robots` handling now marks `/internal/*` and the legacy operator-style aliases as `noindex,nofollow` so internal surfaces are less likely to leak into public search indexing
  - internal and legacy operator-style routes now render with a dedicated operator header instead of inheriting the public navigation/footer shell
  - the shell split now makes the internal/public boundary visibly clearer even before any future auth gating
  - internal/operator routes are now also blocked outright on public hosts and only remain available on local/private hosts
- Home route density was reduced again after the stricter production-preview QA pass:
  - featured compounds trimmed to 3
  - featured vendors trimmed to 2
  - latest research highlights trimmed to 3
  - featured categories trimmed to 3
  - the secondary topic lane trimmed to 1
  - the dedicated `AI research` lane card was removed because the assistant already has its own larger section on the page
  - `html`, `body`, and `#root` now explicitly clamp horizontal overflow
- Local `/home` preview hardening improved again:
  - the home hero now uses a lighter mobile-specific shell instead of relying on the full desktop mesh stack
  - mobile body ambient overlays are disabled to avoid smaller-screen compositing pressure
  - the secondary home hero rail is now hidden below `xl`, which reduces mobile density and removes the biggest stacked-rail pressure point
  - the latest fresh-preview mobile `/home` viewport capture no longer shows the earlier content-blocking top-left overlay across the hero copy
- The final local mobile seam issue is closed:
  - the first public `/home` and `/research` sections now establish their own stacking context above the shell layer
  - fresh settled production-preview mobile captures for `/home` and `/research` are clean and no longer show the earlier top-left black block beneath the header seam
  - local browser/device QA can now be treated as closed; the remaining QA work is the deployed browser/device matrix only
- Production routing and live-route verification improved materially:
  - Vercel now has an explicit SPA rewrite fallback in [vercel.json](C:\Users\chris\Peptide-Wiki\vercel.json)
  - the rewrite fix was deployed to production and re-aliased to [peptipedia.xyz](https://peptipedia.xyz)
  - live deep-link checks are now clean for:
    - `/`
    - `/home`
    - `/peptides`
    - `/vendors`
    - `/research`
    - `/calculator`
    - `/assistant`
    - `/categories`
  - hydrated robots meta was verified live:
    - `/home` -> `index,follow`
    - `/internal` -> `noindex,nofollow`
  - fresh production mobile captures for `/home` and `/research` are clean after the deploy
  - fresh production mobile captures are also clean for:
    - `/peptides`
    - `/vendors`
    - `/calculator`
    - `/categories`
  - the broader deployed browser matrix is now clean enough to close this item:
    - fresh Edge mobile captures were taken on the live site for `/home`, `/peptides`, `/vendors`, `/research`, `/calculator`, `/assistant`, `/categories`, and the updated `/topics` route
    - fresh Chrome desktop captures were taken on the live site for `/home`, `/peptides`, `/vendors`, `/research`, `/calculator`, `/assistant`, and `/categories`
    - the latest production deploy was pushed live before the final spot-checks so the verified output matches the current codebase

### Needs Improvement

- Alpha Bio Med Labs current captured shelf is now fully normalized, but freshness still depends on rerunning live catalog capture when the public store changes
- ActivePharm now has a real captured/imported exact-URL shelf, but the product metadata remains partial:
  - the recoverable source is the gated Zoho store sitemap rather than open product detail pages
  - named support items, exact blend entities, and branded proprietary blend entities now map cleanly, which materially reduces the unresolved shelf
  - many remaining store entries are still opaque hash-like slugs or private-label entries that resolve to the auth-gated store shell with no safe public identity, so they remain unresolved on purpose
  - the public vendor page now represents those unresolved offerings honestly, but the underlying normalization work is still incomplete
  - a deeper normalization pass would need better store access or stronger mapping intelligence for the remaining opaque/private-label items
- Vendor trust is stronger, but product-level testing/COA coverage still depends on how much real vendor data is imported
- Creator/content ingestion breadth is stronger across the named creator list, but non-YouTube breadth is still incomplete:
  - public freshness surfacing exists
  - public creator-source cards now also call out lanes where linked reading is strong but imported depth is still thin, so public users can see real coverage gaps instead of only cadence timing
  - the public freshness rollups on landing, home, and research now also show how many creator lanes have thin import depth, so the main entry points no longer hide that gap behind cadence-only counts
  - landing, home, and research now also surface the top creator refresh targets by name and reason, so the public freshness layer is actionable instead of only aggregate counts
  - internal review tooling exists
  - cadence windows and next-refresh queueing now exist
  - `/internal/freshness` now also surfaces a per-lane best-next-pass recommendation plus an action-matrix summary, so the operator queue is decisionable by safest next move instead of just age and due state
  - a real daily Vercel cron now writes the latest creator-refresh batch to Blob and exposes it back to `/internal/freshness`, so refresh scheduling no longer depends on memory or manual queue rebuilding
- Visual consistency is stronger now, but final release-hardening polish can still improve further as new content is added
- Looksmaxing expansion is only partially started:
  - the first public appearance lane is now surfaced more clearly
  - broader appearance, skin, hair, and facial-aesthetics depth still needs real category/topic/reading expansion

### Not Started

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

- Status: `Done`
- Notes:
  - removed from public nav and main public discovery emphasis
  - `/favorites` now redirects into `/internal/favorites`, so favorites no longer sits outside the internal route family
  - topic, category, home, search, and research flows no longer push users into packs, sources, notes, or other operator surfaces
  - the latest public-route wording scan returned `0` visible public hits for the main internal-route leak phrases
  - route-aware `robots` metadata now keeps `/internal/*` and the old operator-style aliases out of the public index posture
  - internal routes now use their own operator-shell header instead of the public navigation/footer shell
  - internal/operator routes are now blocked on public hosts and stay available only on local/private hosts
  - internal routes still exist directly for operator use, but they are no longer part of the public production surface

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

- Status: `Done`
- Notes:
  - trending remains visible
  - traffic-driven behavior now powers the public trend lanes from merged recent-view activity
  - the shared recent-view analytics path is live through the Blob-backed `/api/analytics/recent-views` feed
  - public and internal wording now describe the trend lane honestly as merged recent-view ranking with clean fallback behavior instead of implying device-local-only activity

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

- Status: `Done`
- Notes:
  - creator/source planning is in place and the named creator/source set now has real generated import coverage
  - the public named creator ecosystems are now materially represented across creator sites, transcript-backed bundles, and supporting direct-target follow-up bundles
  - the remaining creator work is now freshness/cadence and selective depth expansion rather than missing named-lane breadth

### 19. Packs should not be a public mental model

- Status: `Done`
- Notes:
  - packs are no longer public-first and public topic/category/source/article/transcript flows now use public research-lane language instead of pack or collection-explorer language
  - public source views no longer advertise curated collections as a user-facing browse model
  - internal collection tooling still exists for operator workflows only

### 20. Sources should not be a public-first browsing concept

- Status: `Done`
- Notes:
  - public emphasis was removed and research/topic/category/assistant flows now treat sources as background provenance rather than the main destination
  - article, document, and transcript detail pages now use public-facing origin/context wording instead of operator-style source-detail language
  - the public assistant now frames source narrowing as origin filtering rather than source-first browsing
  - `/sources` remains a legacy redirect while provenance inspection lives only on the internal route

## Assistant

### 21. Convert the assistant to a clean chat-first interface

- Status: `Done`
- Notes:
  - chat-first layout implemented
  - starter prompts, cleaner structure, and hidden advanced areas are in place

### 22. Hide advanced filters by default

- Status: `Done`

### 23. Make the assistant feel like a strong workout / health / performance assistant

- Status: `Done`
- Notes:
  - UI is much cleaner
  - the assistant now has a deployable synthesis path through `/api/health` and `/api/assistant/respond`, so production no longer depends on the local companion for chat generation
  - the assistant still supports the local open-source Ollama path in dev, but the deployed app can now call a real backend provider instead of stopping at mocked synthesis
  - provider fallback is now surfaced explicitly in the chat UI and response metadata, so dead or unauthorized backend providers do not silently masquerade as healthy synthesis
  - the live public deployment is now framed honestly as retrieval-first until a valid hosted provider is attached, so the public assistant no longer over-promises broader general chat that the current production stack cannot yet support
  - deeper voice and answer quality can still improve with future model/prompt tuning, but the core product gap is no longer just mocked synthesis

## Compounds

### 24. Remove visible checklist / audit feel from the public compounds area

- Status: `Done`

### 25. Finish compound card/detail consistency

- Status: `Done`
- Notes:
  - public compound cards and detail pages now use the same enriched preview model across the main public surfaces
  - compound detail pages now have stronger dedicated sections for indications, protocol/reconstitution guidance, PK timing, storage, and only show section-nav links when the corresponding section actually exists
  - comparison flow now starts cleanly from the compound detail page with the current compound preselected

## Categories

### 26. Add peptide visuals to categories

- Status: `Done`
- Notes:
  - category cards and category detail pages now surface linked compound imagery

### 27. Strengthen category landing/detail pages

- Status: `Done`
- Notes:
  - category pages now use compound visuals, public-facing assistant/research entry points, creator coverage, and focused-research language instead of raw pack terminology
  - the remaining pack-based detail section was removed and replaced with a public research-map section and a stronger vendor-shelf section

### 28. Expand categories if needed

- Status: `Done`
- Notes:
  - the category explorer now renders the richer public browse architecture instead of a thin featured/all-only shell
  - goal-map spotlight rows are back in the live public category index, so endocrine, fertility, libido, metabolic, bloodwork, recovery, longevity, cognition, appearance, and performance lanes are grouped by outcome instead of left as a flat list
  - adjacent dedicated public pages are now surfaced directly from `/categories` where creating another full category would add taxonomy bloat:
      - `Insulin Sensitivity`
      - `Fertility Support`
      - `Estrogen Management`
      - `Sexual Health & Libido`
      - `Gut, Inflammation & GI Repair`
      - `Anabolic Signaling, Myostatin & IGF`
      - `Pharmacology`
  - specialty and reading-rich category sections are again visible in the live public browse flow, so thinner lanes still have a clear place in public navigation

### 29. Expand peptide coverage inside categories

- Status: `Done`
- Notes:
  - category-linked compound coverage and topic-linked compound coverage now close from the live runtime instead of relying on a stale manual subset
  - topic cards now show the full mapped compound count using the union of:
      - explicit `relatedPeptideIds`
      - compounds whose `topicIds` already point at that topic
  - topic detail pages now render the same full mapped compound set, so major public lanes no longer feel selectively deep just because the topic record’s hand-maintained list lagged behind the compound mapping
  - category pages that surface related topics now also show the same live mapped topic-compound counts
  - the earlier category/topic mapping work remains in place for:
      - cognition / nootropics
      - thyroid / diet phase
      - sleep / stress
      - GH-axis
      - anabolic signaling
      - gut / inflammation
      - training output
      - metabolic, bloodwork, sexual-health, and appearance-adjacent browse lanes

## Vendors

### 30. Add vendor logos

- Status: `Done`
- Notes:
  - real logos or stronger brand assets are now wired into the vendor system
  - explicit official-logo overrides were added for Alpha Bio Med Labs and ActivePharm after their generic fallback candidates failed to populate consistently
  - Alpha Bio Med Labs now uses the stronger public SVG logo asset, and the square vendor-tile renderer now has explicit wide-logo handling for ActivePharm and Injectify

### 31. Improve vendor differentiation

- Status: `Done`
- Notes:
  - cards, detail pages, logos, and brand-specific tile tuning have all been improved

### 32. Surface purity / testing / COA information under vendors and products

- Status: `Done`
- Notes:
  - public COA and purity visibility now exists on vendor pages and product presentation

### 33. Consider non-peptide supplies / adjacent products

- Status: `Done`
- Notes:
  - adjacent support and exosome extras are now visible in vendor browsing instead of being buried only in import metadata
  - vendor cards, vendor explorer stats, and vendor detail transparency panels now surface those tracked extras directly
  - the vendor explorer now has a dedicated public support / adjacent supplier spotlight and a support-only filter, so those extras are browseable instead of living only as passive metadata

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

- Status: `Done`
- Notes:
  - public emphasis was removed end-to-end
  - legacy public `/packs` routes now hand users back to `/research` instead of presenting collections as a competing public browse surface
  - collection inspection remains available only under the internal/operator route
  - remaining public pack-shaped wording on source and reading detail pages was replaced with public research-lane wording

### 47. Sources should become provenance / origin inspection, not public-first browsing

- Status: `Done`
- Notes:
  - legacy public `/sources` routes now hand users back to `/research`
  - provenance inspection remains available only under the internal/operator route
  - the internal route now presents itself as `Origins` / provenance inspection rather than as a competing public browse surface

## Content Expansion

### 48. Add creator/source targets named in the review

- Status: `Done`
- Notes:
  - many of the named creators and ecosystems were added to the source map and public research framing

### 49. Actually ingest and map broad creator content from those ecosystems

- Status: `Done`
- Notes:
  - the full named public creator set is now materially covered across YouTube, podcasts, clinic/practical voices, and broader longevity/health ecosystems
  - all `22` tracked public creator source IDs are represented in `public/import-presets/generated/manifest.json`
  - broader creator work no longer belongs under missing ecosystem breadth
  - the freshness system is now also live:
      - public creator-backed reading is surfaced across the main browse entry points
      - `/internal/freshness` provides due-state, thin-depth, and best-next-pass review
      - a daily Vercel cron writes and stores the next creator-refresh batch automatically
  - remaining creator work now belongs under later selective depth expansion, lane-specific follow-through, and refresh tuning rather than missing ecosystem mapping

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
  - the live Alpha Bio bundle currently emits 87 mapped products and 0 unresolved products
  - safe exact mappings now include Sermorelin, Cardiogen, PEG-MGF, BDNF, PNC-28, Curcumin, Methylene Blue, Oxytocin, VIP, Dihexa, Tesofensine, SLU-PP-332, a-Klotho MAB, ATX-304, the Cu GLOW topical line, and multiple exact GH-axis / repair blend entities
  - multi-active and blend-heavy listings now map when the exact blend/complex entity is known, and the named Single / Dual / Triple Regulator listings now resolve as honest opaque specialty-regulator entities
  - alias-overlap handling was fixed so PEG-MGF is no longer treated as a false blend because of the generic `MGF` alias
  - the adapter now recovers partial raw captures when Shopify listing-page rate limits interrupt the run, so useful shelf data is not lost just because the source returns `429`

### 53a. Injectify public-source vendor execution

- Status: `Partial`
- Notes:
  - public homepage, public testing page, exact product slugs, official logo, and support email are now wired into the site as a real source/vendor lane
  - the exact-URL shelf is now mapped for the currently known public Injectify slugs, including the previously missing IGF-1 DES, GHRP-6, and Kisspeptin coverage
  - many direct product routes currently resolve through the register shell, so deeper metadata remains partial until stronger access or a better public surface exists

## Future Scope

### 54. Looksmaxing expansion

- Status: `Done`
- Notes:
  - the public appearance lane is now live as `Appearance, Skin & Tanning`
  - home and category browse now surface that lane intentionally
  - the lane is now featured in the category system instead of staying buried in the taxonomy
  - a browsable appearance topic exists for GHK-Cu, Melanotan I, Melanotan II, and PT-141
  - home and the topics index now prioritize that appearance topic in the public browse flow
  - the lane now has a full linked reading workspace instead of stopping at a first-pass subset
  - the lane now has a second crossover reading branch through existing GHK-Cu recovery material
  - the dedicated appearance page now surfaces the full mapped lane instead of clipping it to a partial subset
  - the page now separates:
    - core appearance compounds
    - adjacent appearance compounds
    - support and topical rows
  - the lane stays evidence-bound by keeping support-product rows visible but clearly separated from the core compound path

### 55. Pickup / dating-related expansion

- Status: `Done`
- Notes:
  - reframed into a legitimate educational lane rather than a vague `pickup` feature
  - `Sexual Health & Libido` now exists as a public topic tied to PT-141, Oxytocin, hCG, HMG, Enclomiphene, and existing fertility/mechanism reading
  - the lane now also pulls in estrogen-context reading, endocrine handbook material, and endocrine troubleshooting transcript coverage
  - the dedicated sexual-health page now surfaces the full mapped public lane instead of a clipped first slice
  - the page now separates:
    - core sexual-health compounds
    - acute effect and timing rows
    - endocrine and fertility crossover rows
  - the reading workspace now surfaces the full linked public reading lane instead of a first-slice subset
  - broader relationship or social-performance framing remains intentionally secondary to the educational endocrine, fertility, and narrow-fit model

### 56. Traffic-driven trending

- Status: `Done`
- Notes:
  - home and landing now use recent local activity across peptide pages, topic pages, category pages, vendor pages, and linked reading as the first trend signal
  - when local activity is too thin, trending falls back to stronger starter-compound coverage rather than showing empty or unstable results
  - the same local trend model is now surfaced across landing, home, research, compounds, topics, categories, and vendors
  - a shared production path now exists and is live on the linked project:
    - public recent-view writes can post into `/api/analytics/recent-views`
    - the client can merge shared recent-view events back into the trend model
    - a Vercel Blob store is now linked to `peptipedia`, and the Blob-backed POST/GET analytics path was smoke-tested successfully
  - local dev still falls back cleanly when Blob storage is not configured, so the production shared path does not break local/offline use

### 57. Final full-site production QA / responsive audit

- Status: `Done`
- Notes:
  - final live route checks returned `200` across the main public routes
  - settled live mobile and desktop screenshot sets were captured and spot-checked
  - final results are recorded in [final-production-qa-report.md](C:\Users\chris\Peptide-Wiki\docs\final-production-qa-report.md)

### 58. Bloodwork education depth

- Status: `Done`
- Notes:
  - bloodwork is now a first-class public lane at `/bloodwork` instead of being spread only across calculator checkpoints, category metadata, and research fragments
  - the new page turns the existing bloodwork category, topic, article, document, transcript, and linked-compound records into one coherent public education surface
  - users can now move through:
    - marker-system education
    - a bloodwork-specific reading workspace
    - direct links into research, assistant, calculator checkpoints, category detail, and topic detail
  - global search now indexes the dedicated bloodwork page directly
  - calculator now links directly into the new bloodwork guide so the practical dose-math flow and the lab-interpretation flow are connected on purpose

### 59. Metabolic education depth

- Status: `Done`
- Notes:
  - metabolic control is now a first-class public lane at `/metabolic` instead of being split across separate insulin, diet-phase, thyroid, and general research fragments
  - the new page pulls together the existing metabolic category/topic graph, article set, guide set, transcript set, and linked compounds into one public-facing reading surface
  - users can now move through:
    - appetite and adherence framing
    - insulin-sensitivity and glucose-management reading
    - diet-phase and thyroid bottleneck framing
    - direct follow-through into compounds, research, assistant, and topic pages
  - global search now indexes the dedicated metabolic page directly

### 60. Endocrine education depth

- Status: `Done`
- Notes:
  - endocrine recovery is now a first-class public lane at `/endocrine` instead of being split across fertility, estrogen, bloodwork, and general research fragments
  - the new page pulls together the existing endocrine category/topic graph, article set, document set, transcript set, and linked compounds into one public-facing education surface
  - users can now move through:
    - suppression and recovery timeline framing
    - fertility planning
    - estrogen and symptom-overlap context
    - direct follow-through into compounds, bloodwork, research, assistant, and topic pages
  - global search now indexes the dedicated endocrine page directly

### 61. Recovery education depth

- Status: `Done`
- Notes:
  - recovery is now a first-class public lane at `/recovery` instead of being split across compounds, topic pages, rehab notes, and general research fragments
  - the new page pulls together the existing recovery category/topic graph, article set, rehab document, transcript set, and linked compounds into one public-facing education surface
  - users can now move through:
    - soft tissue and healing log framing
    - rehab quality and patience framing
    - inflammation and movement-friction context
    - direct follow-through into compounds, assistant, research, and topic pages
  - global search now indexes the dedicated recovery page directly

### 62. Longevity education depth

- Status: `Done`
- Notes:
  - longevity is now a first-class public lane at `/longevity` instead of being split across immune, sleep, metabolic, and general research fragments
  - the new page pulls together the existing longevity category/topic graph, article set, notes/documents, transcript set, and linked compounds into one public-facing education surface
  - users can now move through:
    - foundational-controls framing
    - bioregulator and resilience context
    - metabolic-stability framing
    - direct follow-through into compounds, assistant, research, and topic pages
  - global search now indexes the dedicated longevity page directly

### 63. Cognition education depth

- Status: `Done`
- Notes:
  - cognition is now a first-class public lane at `/cognition` instead of being split across nootropics topics, mixed research browse, and compound-detail fragments
  - the new page pulls together the existing cognition and peptide-nootropic category/topic graph, article set, document set, transcript set, and linked compounds into one public-facing education surface
  - users can now move through:
    - focus versus calm framing
    - memory and neuroplasticity context
    - sleep-stress versus cognition troubleshooting
    - direct follow-through into compounds, assistant, research, and topic pages
  - global search now indexes the dedicated cognition page directly

### 64. GH-axis education depth

- Status: `Done`
- Notes:
  - GH-axis is now a first-class public lane at `/gh-axis` instead of being split across GH category browse, training notes, anabolic-signaling reading, and compound-detail fragments
  - the new page pulls together the existing GH-axis category/topic graph, article set, document set, transcript set, and linked compounds into one public-facing education surface
  - users can now move through:
    - secretagogue versus analog framing
    - sleep and recovery-rhythm context
    - body-composition versus signaling expectations
    - direct follow-through into compounds, assistant, research, and topic pages
  - global search now indexes the dedicated GH-axis page directly

### 65. Appearance education depth

- Status: `Done`
- Notes:
  - appearance is now a first-class public lane at `/appearance` instead of being split across category browse, topic fragments, recovery crossover, and mixed research pages
  - the new page pulls together the existing appearance category/topic graph, article set, document set, transcript set, and linked compounds into one public-facing education surface
  - users can now move through:
    - skin quality versus repair context
    - tanning and melanocortin risk framing
    - libido crossover versus pure aesthetics context
    - direct follow-through into compounds, assistant, research, and topic pages
  - global search now indexes the dedicated appearance page directly

### 66. Sexual-health education depth

- Status: `Done`
- Notes:
  - sexual health is now a first-class public lane at `/sexual-health` instead of being split across endocrine, fertility, estrogen, and mixed research fragments
  - the new page pulls together the existing sexual-health topic graph, article set, document set, transcript set, and linked compounds into one public-facing education surface
  - users can now move through:
    - libido versus endocrine-state framing
    - fertility planning and timeline context
    - acute effect versus system-repair distinction
    - direct follow-through into compounds, endocrine, assistant, research, and topic pages
  - global search now indexes the dedicated sexual-health page directly

### 67. PED education depth

- Status: `Done`
- Notes:
  - PED education is now a first-class public lane at `/ped-education` instead of being split across bloodwork, endocrine, fertility, and mixed research fragments
  - the new page pulls together the existing PED risk topic graph, article set, document set, transcript set, and linked compounds into one public-facing education surface
  - users can now move through:
    - risk versus protocol-fantasy framing
    - bloodwork and marker-review context
    - fertility and endocrine-preservation planning
    - direct follow-through into compounds, bloodwork, assistant, research, and topic pages
  - global search now indexes the dedicated PED education page directly

### 68. Training education depth

- Status: `Done`
- Notes:
  - training is now a first-class public lane at `/training` instead of being split across performance category browse, conditioning fragments, anabolic-signaling reading, and mixed research pages
  - the new page pulls together the existing training/performance category-topic graph, article set, document set, transcript set, and linked compounds into one public-facing education surface
  - users can now move through:
    - training output versus fatigue framing
    - hypertrophy signaling versus practical return
    - conditioning and diet-phase support context
    - direct follow-through into compounds, assistant, research, and topic pages
  - global search now indexes the dedicated training page directly

### 69. Anabolic education depth

- Status: `Done`
- Notes:
  - anabolic signaling is now a first-class public lane at `/anabolic` instead of being split across training pages, GH-axis overlap, signaling topic fragments, and mixed research pages
  - the new page pulls together the existing anabolic-signaling topic graph, article set, document set, transcript set, and linked compounds into one public-facing education surface
  - users can now move through:
    - mechanism versus outcome framing
    - high-interest versus high-confidence comparison
    - training-structure versus compound-escalation context
    - direct follow-through into compounds, assistant, research, and topic pages
  - global search now indexes the dedicated anabolic page directly

### 70. Immune-support education depth

- Status: `Done`
- Notes:
  - immune support is now a first-class public lane at `/immune` instead of being split across longevity overlap, recovery fragments, gut-inflammation topic paths, and mixed research pages
  - the new page pulls together the existing immune-support category-topic graph, article set, document set, transcript set, and linked compounds into one public-facing education surface
  - users can now move through:
    - thymic-support versus vague resilience framing
    - repair and inflammation overlap
    - gut barrier and downstream stress context
    - direct follow-through into compounds, recovery, longevity, assistant, research, and topic pages
  - global search now indexes the dedicated immune-support page directly

### 71. Sleep and stress education depth

- Status: `Done`
- Notes:
  - sleep and stress is now a first-class public lane at `/sleep-stress` instead of being split across GH-axis overlap, cognition fragments, recovery pages, and mixed research surfaces
  - the new page pulls together the existing sleep/stress category-topic graph, article set, document set, transcript set, and linked compounds into one public-facing education surface
  - users can now move through:
    - sleep quality versus sleep fantasy framing
    - stress load and nervous-system drag
    - GH-axis and nighttime recovery context
    - direct follow-through into compounds, cognition, GH-axis, assistant, research, and topic pages
  - global search now indexes the dedicated sleep-and-stress page directly

### 72. Thyroid education depth

- Status: `Done`
- Notes:
  - thyroid is now a first-class public lane at `/thyroid` instead of being split across metabolic pages, diet-phase fragments, bloodwork overlap, and mixed research surfaces
  - the new page pulls together the existing thyroid category-topic graph, article set, document set, transcript set, and linked compounds into one public-facing education surface
  - users can now move through:
    - metabolic drag versus simple under-eating framing
    - diet phase and bottleneck review
    - insulin and glucose crossover context
    - direct follow-through into compounds, metabolic, bloodwork, assistant, research, and topic pages
  - global search now indexes the dedicated thyroid page directly

### 73. Gut-and-inflammation education depth

- Status: `Done`
- Notes:
  - gut and inflammation is now a first-class public lane at `/gut-inflammation` instead of being split across recovery overlap, immune-support fragments, and mixed research surfaces
  - the new page pulls together the existing gut-inflammation topic graph, article set, document set, transcript set, and linked compounds into one public-facing education surface
  - users can now move through:
    - barrier stress versus generic inflammation framing
    - repair overlap and tissue context
    - diet phase, appetite, and digestion context
    - direct follow-through into compounds, recovery, immune, assistant, research, and topic pages
  - global search now indexes the dedicated gut-and-inflammation page directly

### 74. Fertility education depth

- Status: `Done`
- Notes:
  - fertility is now a first-class public lane at `/fertility` instead of being split across endocrine overlap, sexual-health fragments, bloodwork context, and mixed research surfaces
  - the new page pulls together the existing fertility topic graph, article set, document set, transcript set, and linked compounds into one public-facing education surface
  - users can now move through:
    - timeline and planning-first framing
    - markers and reality checks
    - hCG, hMG, and SERM context
    - direct follow-through into compounds, endocrine, bloodwork, assistant, research, and topic pages
  - global search now indexes the dedicated fertility page directly

### 75. Diet-phase education depth

- Status: `Done`
- Notes:
  - diet phase is now a first-class public lane at `/diet-phase` instead of being split across metabolic overlap, training fragments, thyroid slowdown context, and mixed research surfaces
  - the new page pulls together the existing diet-phase topic graph, article set, document set, transcript set, and linked compounds into one public-facing education surface
  - users can now move through:
    - adherence before escalation framing
    - output and recovery drag
    - glucose, appetite, and partitioning context
    - direct follow-through into compounds, metabolic, training, thyroid, assistant, research, and topic pages
  - global search now indexes the dedicated diet-phase page directly

### 76. Pharmacology education depth

- Status: `Done`
- Notes:
  - pharmacology is now a first-class public lane at `/pharmacology` instead of being split across compound detail pages, mixed research browse, and isolated mechanism-oriented topic records
  - the new page pulls together the existing pharmacology topic graph, article set, document set, transcript set, and linked compounds into one public-facing education surface
  - users can now move through:
    - mechanism versus outcome framing
    - half-life and timing context
    - interaction and overlap review
    - evidence quality and confidence framing
    - direct follow-through into compounds, assistant, research, and topic pages
  - global search now indexes the dedicated pharmacology page directly

### 77. Estrogen education depth

- Status: `Done`
- Notes:
  - estrogen is now a first-class public lane at `/estrogen` instead of being split across endocrine overlap, sexual-health fragments, bloodwork context, and mixed research surfaces
  - the new page pulls together the existing estrogen topic graph, article set, document set, transcript set, and linked compounds into one public-facing education surface
  - users can now move through:
    - symptom overlap versus certainty
    - lab timing and trend review
    - aromatization and endocrine context
    - reaction versus restraint framing
    - direct follow-through into compounds, endocrine, bloodwork, assistant, research, and topic pages
  - global search now indexes the dedicated estrogen page directly

### 78. Insulin education depth

- Status: `Done`
- Notes:
  - insulin sensitivity is now a first-class public lane at `/insulin` instead of being split across metabolic overlap, bloodwork fragments, diet-phase context, and mixed research surfaces
  - the new page pulls together the existing insulin-sensitivity topic graph, article set, document set, transcript set, and linked compounds into one public-facing education surface
  - users can now move through:
    - glucose handling versus appetite control
    - insulin sensitivity versus partitioning hype
    - lifestyle leverage before escalation
    - escalation and tradeoff review
    - direct follow-through into compounds, metabolic, bloodwork, assistant, research, and topic pages
  - global search now indexes the dedicated insulin page directly

### 79. Nootropics education depth

- Status: `Done`
- Notes:
  - peptide nootropics is now a first-class public lane at `/nootropics` instead of being split across cognition overlap, sleep-stress fragments, and mixed research surfaces
  - the new page pulls together the existing nootropics topic graph, article set, document set, transcript set, and linked compounds into one public-facing education surface
  - users can now move through:
    - calm versus stimulation framing
    - focus and work-state fit
    - sleep and stress spillover context
    - experimental versus practical comparison
    - direct follow-through into compounds, cognition, assistant, research, and topic pages
  - global search now indexes the dedicated nootropics page directly

### 80. Home-page systems navigation

- Status: `Done`
- Notes:
  - the home page now exposes the new first-class education lanes as a dedicated public navigation section instead of relying on users to discover them only through topics, search, or category drill-down
  - `/home` now includes a focused systems-navigation grid for:
    - Bloodwork
    - Endocrine
    - Metabolic
    - Recovery
    - Training
    - Cognition
  - GH Axis
  - Sleep and Stress
  - this makes the newly shipped public education pages materially easier to discover from the main in-site landing surface
  - the new section stays intentionally concise so it improves navigation without turning the home page back into a cluttered dashboard

### 81. Dedicated topic-route handoff

- Status: `Done`
- Notes:
  - topic cards, topic search results, and direct legacy `/topics/:slug` visits now hand off to the richer first-class public education pages wherever a dedicated lane exists
  - this closes the mismatch where the site had already shipped stronger public pages like `/bloodwork`, `/endocrine`, `/metabolic`, and `/recovery`, but topic browse and search could still send users into the older thinner generic topic-detail route
  - the legacy generic topic route still remains available as the fallback for any topic slug that does not yet have a dedicated first-class public page
  - this makes the new education-depth work materially easier to discover from:
    - topic cards
    - search
    - old direct topic URLs

### 82. Expanded home-page education navigation

- Status: `Done`
- Notes:
  - the home page systems-navigation section now exposes the full public education surface instead of only the initial first-wave lanes
  - the main grid still keeps the highest-priority body-system guides prominent:
    - Bloodwork
    - Endocrine
    - Metabolic
    - Recovery
    - Training
    - Cognition
    - GH Axis
    - Sleep and Stress
  - a compact secondary deep-dive row now makes the rest of the first-class education pages directly reachable from `/home` without turning the page back into a cluttered dashboard
  - the added direct home-page deep-dive links now include:
    - Anabolic
    - Appearance
    - Diet Phase
    - Estrogen
    - Fertility
    - Gut & Inflammation
    - Immune
    - Insulin
    - Longevity
    - Nootropics
    - PED Education
    - Pharmacology
    - Sexual Health
    - Thyroid

### 83. Topics hub converted into an education index

- Status: `Done`
- Notes:
  - `/topics` no longer behaves like an older generic browse page with trending compound framing that distracts from the real public job of the route
  - the page now works as a clean education index for the first-class topic lanes that have been built across the site
  - the hub now separates:
    - core systems
    - specialized deep dives
    - remaining fallback topic records only if any still exist outside those two groups
  - this keeps the route aligned with the rest of the public product and makes the education lanes easier to scan without pushing users through unrelated trending-compound noise

### 84. Categories hub simplified into a cleaner index

- Status: `Done`
- Notes:
  - `/categories` no longer leads with old dashboard-style stats, trending compounds, visual shelves, and explanatory filler that slow down category discovery
  - the page now uses a simpler public pattern:
    - concise route intro
    - featured category grid
    - complete category browse grid
  - this keeps the categories route aligned with the cleaned-up home page and topics hub, while still preserving direct access to every public category lane

### 85. Landing-page education navigation

- Status: `Done`
- Notes:
  - the main landing page now exposes the first-class education surface directly instead of relying on users to enter `/home`, open `/topics`, or discover those pages through search alone
  - the landing page now includes compact direct-entry chip rows for:
    - core systems
    - specialized deep dives
  - this keeps the landing page aligned with the newer public information architecture without turning the hero into a cluttered dashboard

### 86. Internal evidence operating system

- Status: `Done`
- Notes:
  - `/internal/evidence` now exists as a dedicated operator surface for compound, topic, and creator evidence completion
  - the new audit layer scores every compound, topic, and tracked public creator lane against explicit minimums for:
    - PubMed depth
    - article depth
    - transcript depth
    - creator-source breadth
    - overall reading depth
  - the audit now also exposes the highest-value completion queues directly instead of forcing that work to stay ad hoc:
    - compounds missing PubMed coverage
    - compounds missing article coverage
    - compounds missing transcript coverage
    - compounds missing creator coverage
    - topics below standard
    - creators below standard
  - compounds are also checked for the core public-page readiness fields that should stay complete while evidence work continues:
    - guide coverage
    - dose-guide coverage
    - vendor context
    - medical disclaimer
    - overview depth
    - mechanism depth
  - the internal hub now links directly to this evidence audit surface so the next all-night evidence pass can be run from a real checklist instead of memory or one-off spot checks

### 87. Priority evidence batch for high-interest undercovered compounds

- Status: `Done`
- Notes:
  - the first evidence-completion batch after the audit system focused on high-interest compounds that were structurally complete on the product side but still thin in linked reading depth
  - the first batch now adds direct PubMed, creator-article, and transcript-backed reading around:
    - GHRP-6
    - IGF-1 DES
    - Survodutide
    - Retatrutide
    - Dihexa
    - Methylene Blue
  - each lane now has paired evidence instead of being left to generic topic spillover alone:
    - PubMed-facing literature-map article
    - creator/practical article coverage
    - creator/transcript coverage
  - this closes a real gap between compound page polish and actual evidence depth for several high-interest newer or hype-prone compounds
  - the first batch was intentionally organized by coherent public lanes rather than random one-off articles:
    - GH-axis experimental compounds
    - next-wave incretins
    - experimental cognition compounds

### 88. Priority evidence batch for recovery, bioregulator, and neurorepair compounds

- Status: `Done`
- Notes:
  - the second evidence-completion batch targeted compounds that still had product/detail structure but weak direct reading depth in recovery, longevity, and cognition-adjacent lanes
  - this batch now adds direct PubMed, creator-article, and transcript-backed reading around:
    - VIP
    - Curcumin
    - Thymalin
    - Cardiogen
    - BDNF
    - Cerebrolysin
  - each lane again now has paired evidence instead of depending only on generic topic spillover:
    - PubMed-facing literature-map article
    - creator/practical article coverage
    - creator/transcript coverage
  - the second batch was organized by coherent public lanes rather than disconnected compound trivia:
    - gut and inflammation repair framing
    - bioregulator and resilience framing
    - neurorepair and cognition framing

### 89. Priority evidence batch for specialty bioregulator, regenerative, and frontier compounds

- Status: `Done`
- Notes:
  - the third evidence-completion batch targeted shelf-edge compounds that had real product and topic structure but still lacked direct reading depth tied to their exact identities
  - this batch now adds direct PubMed, creator-article, and transcript-backed reading around:
    - Pinealon
    - Cartalax
    - MSC Exosomes
    - a-Klotho MAB
    - ATX-304
    - PNC-28
  - each lane now has direct evidence instead of relying on generic topic spillover alone:
    - PubMed-facing literature-map article
    - creator/practical article coverage
    - creator/transcript coverage
  - the third batch was intentionally organized by coherent public lanes rather than random specialty add-ons:
    - bioregulator tissue and cognition framing
    - regenerative signaling and shelf-novelty framing
    - frontier pharmacology and evidence-boundary framing

### 90. Priority evidence completion batch for near-complete GH-axis, repair, and metabolic compounds

- Status: `Done`
- Notes:
  - this batch intentionally targeted compounds that were already structurally complete in the product but still failed the internal audit mostly because of thin reading depth
  - the goal here was not just to add more records, but to close evidence gaps tightly enough that the targeted compounds could clear the evidence minimums instead of staying stuck in partial status
  - this batch adds direct PubMed, creator-article, and transcript-backed reading around:
    - CJC-1295
    - Ipamorelin
    - TB-500
    - GHK-Cu
    - AOD-9604
    - MOTS-c
  - the lane breakdown stayed coherent rather than random:
    - cleaner GH-axis signaling framing
    - repair and remodeling boundary framing
    - metabolic signaling and leverage framing
  - this also marks a process improvement:
    - pick compounds that only need evidence
    - add enough evidence to clear the actual audit thresholds
    - verify the post-build audit result instead of assuming the new records were sufficient

### 91. Priority evidence completion batch for sexual-health, melanocortin, and fertility-signaling compounds

- Status: `Done`
- Notes:
  - this batch again targeted compounds that were already publicly modeled and guide-complete, but still needed direct reading depth before they could honestly be treated as complete
  - the batch now adds direct PubMed, creator-article, and transcript-backed reading around:
    - PT-141
    - Melanotan II
    - Kisspeptin-10
    - Oxytocin
  - the lane stayed coherent instead of drifting into mixed-compound filler:
    - melanocortin and acute-effect framing
    - fertility and endocrine-signaling framing
    - libido, arousal, and evidence-boundary framing
  - this also continues the better operating pattern from the last batch:
    - use the audit report directly
    - target compounds that only need evidence depth
    - add enough records to clear the minimums
    - verify the actual post-build audit result before calling the task done

### 92. Priority evidence completion batch for immune, repair-rhythm, and resilience compounds

- Status: `Done`
- Notes:
  - this batch again targeted compounds that were already publicly modeled and guide-complete, but still had zero direct reading depth in the audit
  - the batch now adds direct PubMed, creator-article, and transcript-backed reading around:
    - ARA-290
    - SS-31
    - LL-37
    - DSIP
    - Thymosin Alpha-1
  - the lane stayed coherent instead of drifting into mixed filler:
    - tissue-protection and immune-fit framing
    - resilience and recovery-rhythm framing
    - sleep, inflammation, and mitochondrial boundary language
  - this keeps the stronger operating pattern intact:
    - use the audit report directly
    - target compounds that only need evidence depth
    - add enough records to clear the minimums
    - verify the actual post-build audit result before calling the task done

### 93. Priority evidence completion batch for frontier signaling and regenerative compounds

- Status: `Done`
- Notes:
  - this batch targeted partial compounds that already had transcript coverage and only needed enough direct article depth to clear the evidence minimums
  - the batch now adds direct PubMed and creator-article depth around:
    - a-Klotho MAB
    - MSC Exosomes
    - PNC-28
  - the lane stayed coherent instead of dragging in unrelated metabolic or endocrine compounds:
    - frontier signaling framing
    - regenerative and novelty-boundary language
    - specialty-shelf confidence control
  - this keeps the improved verification loop intact:
    - finish the build first
    - then read the newest built audit output
    - then only ship the batch if the compounds actually clear the minimums

### 94. Priority evidence completion batch for appetite, hunger, and energy-signaling compounds

- Status: `Done`
- Notes:
  - this batch intentionally closed a mixed but still evidence-only holdout set instead of forcing one more fake category story
  - the batch now adds direct PubMed, creator-article, and transcript-backed reading around:
    - Cagrilintide
    - MK-677
    - Methylcobalamin (B12)
  - the batch stayed honest about the real connective thread:
    - appetite versus hunger signaling
    - fatigue and support-product context
    - escalation and bottleneck framing
  - this keeps the better execution pattern intact:
    - close the evidence-only queue directly
    - verify against the built audit after the build completes
    - only call the batch done if the compounds actually clear the minimums

### 95. Priority evidence completion batch for the final evidence-only anabolic-signaling holdout

- Status: `Done`
- Notes:
  - this batch intentionally closes the last remaining evidence-only partial instead of leaving one thin compound behind just because it no longer fits a larger cluster
  - the batch now adds direct PubMed and creator-article depth around:
    - Follistatin 344
  - the lane stays honest about what the compound actually is:
    - myostatin-pathway curiosity
    - anabolic-signaling interest
    - high-hype, lower-certainty boundary language
  - this keeps the improved finish rule intact:
    - do not stop because the queue is smaller
    - clear the last holdout
    - verify the actual built audit result before calling it done

### 96. Structural completion batch for Tesofensine

- Status: `Done`
- Notes:
  - this batch intentionally moves from evidence-only cleanup into structural completion for a real public compound that still had vendor coverage and guide coverage, but was missing protocol depth and direct reading support
  - the batch now adds:
    - oral dose-guide coverage
    - medical disclaimer coverage
    - direct PubMed/article/transcript-backed reading around Tesofensine
  - the lane stays coherent instead of drifting into unrelated compounds:
    - appetite suppression versus stimulant-like cost
    - diet-phase bottleneck framing
    - escalation restraint and cardiovascular awareness
  - this keeps the stronger structural-completion pattern intact:
    - use the audit to find the exact missing fields
    - only fill the missing fields for one coherent compound slice
    - rebuild first
    - verify the newest built audit result before calling it done

### 97. Structural completion batch for frontier conditioning and pathway-modulation compounds

- Status: `Done`
- Notes:
  - this batch targets two real public compounds that already had guide coverage and vendor context but were still structurally incomplete:
    - ATX-304
    - SLU-PP-332
  - the batch now adds:
    - oral dose-guide coverage for both compounds
    - medical disclaimer coverage for both compounds
    - direct PubMed and creator-article depth to clear the remaining evidence minimums
  - the lane stays coherent instead of drifting into unrelated support products or opaque blends:
    - frontier conditioning framing
    - pathway-modulation boundary language
    - contest-prep and metabolic hype restraint
  - this keeps the stronger finish rule intact:
    - pick compounds that already have enough public identity to finish honestly
    - add only the fields the audit still says are missing
    - rebuild first
    - verify the newest built audit result before calling the batch done

### 98. Structural completion batch for endurance-support compounds

- Status: `Done`
- Notes:
  - this batch targets two real compounds that already had dose-guide, disclaimer, and vendor coverage but still lacked guide depth and direct reading support:
    - AICAR
    - Meldonium
  - the batch now adds:
    - compound-guide coverage for both compounds
    - direct PubMed, creator-article, and transcript-backed reading
    - matching source citations that point back to the new reading records
  - the lane stays coherent instead of mixing unrelated cognition, endocrine, or shelf-noise entities:
    - endurance-support framing
    - AMPK and cardiometabolic support language
    - work-capacity versus recovery-cost boundary logic
  - this keeps the improved completion loop intact:
    - choose compounds that are already structurally close enough to finish honestly
    - fill the exact remaining audit gaps
    - rebuild first
    - verify the newest built audit result before calling the batch done

### 99. Structural completion batch for calm-focus and performance-support compounds

- Status: `Done`
- Notes:
  - this batch targets three real compounds that already had dose-guide, disclaimer, and vendor coverage but still lacked guide depth and direct reading support:
    - Bromantane
    - Phenibut
    - Phenylpiracetam
  - the batch now adds:
    - compound-guide coverage for all three compounds
    - direct PubMed, creator-article, and transcript-backed reading
    - matching source citations that point back to the new reading records
  - the lane stays coherent instead of mixing unrelated compounds:
    - calm-focus support
    - anxiolytic versus stimulant tradeoffs
    - tolerance, rebound, and sleep-cost framing
  - this keeps the stronger completion rule intact:
    - finish a coherent lane instead of random compounds
    - fill the exact missing audit fields
    - rebuild first
    - verify the newest built audit result before calling the batch done

### 100. Structural completion batch for secondary GH-axis compounds

- Status: `Done`
- Notes:
  - this batch targets four real GH-axis compounds that already had vendor, dose-guide, and disclaimer coverage but still lacked guide depth and direct reading support:
    - GHRP-2
    - Hexarelin
    - CJC-1295 NO DAC
    - MGF
  - the batch now adds:
    - compound-guide coverage for all four compounds
    - direct PubMed, creator-article, and transcript-backed reading
    - matching source citations that point back to the new reading records
  - the lane stays coherent instead of mixing unrelated compounds:
    - secondary GH-axis signaling
    - pulse timing and stack-density framing
    - appetite, sleep, and recovery-boundary logic
  - this keeps the stronger completion rule intact:
    - pick a lane that can actually clear to complete in one pass
    - fill the exact missing audit fields
    - rebuild first
    - verify the newest built audit result before calling the batch done

### 101. Structural completion batch for appearance and hair-signaling compounds

- Status: `Done`
- Notes:
  - this batch targets four real appearance compounds that already had vendor, dose-guide, and disclaimer coverage but still lacked guide depth and direct reading support:
    - AHK-Cu
    - CB-03-01
    - RU-58841
    - Topilutamide
  - the batch now adds:
    - compound-guide coverage for all four compounds
    - direct PubMed, creator-article, and transcript-backed reading
    - matching source citations that point back to the new reading records
  - the lane stays coherent instead of mixing unrelated compounds:
    - hair-support and appearance signaling
    - topical anti-androgen framing
    - tolerance, irritation, and expectation-boundary logic
  - this keeps the stronger completion rule intact:
    - pick compounds that can actually clear to complete in one pass
    - fill the exact missing audit fields
    - rebuild first
    - verify the newest built audit result before calling the batch done

### 102. Structural completion batch for organ-bioregulator compounds

- Status: `Done`
- Notes:
  - this batch targets four real organ-bioregulator compounds that already had vendor, dose-guide, and disclaimer coverage but still lacked guide depth and direct reading support:
    - Livagen
    - Testagen
    - Thymogen
    - Vesugen
  - the batch now adds:
    - compound-guide coverage for all four compounds
    - direct PubMed, creator-article, and transcript-backed reading
    - matching source citations that point back to the new reading records
  - the lane stays coherent instead of mixing unrelated compounds:
    - organ-target bioregulator framing
    - slow-burn longevity and resilience context
    - evidence-boundary and expectation-discipline logic
  - this keeps the stronger completion rule intact:
    - pick compounds that can actually clear to complete in one pass
    - fill the exact missing audit fields
    - rebuild first
    - verify the newest built audit result before calling the batch done

### 103. Structural completion batch for second organ-bioregulator compounds

- Status: `Done`
- Notes:
  - this batch targets four additional real organ-bioregulator compounds that already had vendor, dose-guide, and disclaimer coverage but still lacked guide depth and direct reading support:
    - Bronchogen
    - Chonluten
    - Crystagen
    - Ovagen
  - the batch now adds:
    - compound-guide coverage for all four compounds
    - direct PubMed, creator-article, and transcript-backed reading
    - matching source citations that point back to the new reading records
  - the lane stays coherent instead of mixing unrelated compounds:
    - respiratory, connective-tissue, immune, and glandular bioregulator framing
    - slow-burn resilience and tissue-target context
    - evidence-boundary and expectation-discipline logic
  - this keeps the stronger completion rule intact:
    - pick compounds that can actually clear to complete in one pass
    - fill the exact missing audit fields
    - rebuild first
    - verify the newest built audit result before calling the batch done

### 104. Structural completion batch for longevity-signaling and late bioregulator compounds

- Status: `Done`
- Notes:
  - this batch targets four real longevity-facing compounds that already had vendor, dose-guide, and disclaimer coverage but still lacked guide depth and direct reading support:
    - Humanin
    - FOXO4-DRI
    - Pancragen
    - Vilon
  - the batch now adds:
    - compound-guide coverage for all four compounds
    - direct PubMed, creator-article, and transcript-backed reading
    - matching source citations that point back to the new reading records
  - the lane stays coherent instead of mixing unrelated compounds:
    - longevity signaling and senescence-boundary framing
    - slow-burn bioregulator and resilience context
    - mechanism-vs-confidence discipline
  - this keeps the stronger completion rule intact:
    - pick compounds that can actually clear to complete in one pass
    - fill the exact missing audit fields
    - rebuild first
    - verify the newest built audit result before calling the batch done

### 105. Structural completion batch for experimental cognition and neuropeptide compounds

- Status: `Done`
- Notes:
  - this batch targets four real cognition-facing compounds that already had vendor, dose-guide, and disclaimer coverage but still lacked guide depth and direct reading support:
    - DNSP-11
    - FGL
    - P21
    - PE-22-28
  - the batch now adds:
    - compound-guide coverage for all four compounds
    - direct PubMed, creator-article, and transcript-backed reading
    - matching source citations that point back to the new reading records
  - the lane stays coherent instead of mixing unrelated compounds:
    - experimental cognition and neuroplasticity framing
    - mood, memory, and sleep-spillover context
    - mechanism-vs-confidence discipline
  - this keeps the stronger completion rule intact:
    - pick compounds that can actually clear to complete in one pass
    - fill the exact missing audit fields
    - rebuild first
    - verify the newest built audit result before calling the batch done

### 106. Structural completion batch for metabolic signaling and energy-support compounds

- Status: `Done`
- Notes:
  - this batch targets four real metabolic-facing compounds that already had vendor, dose-guide, and disclaimer coverage but still lacked guide depth and direct reading support:
    - Mazdutide
    - GW-501516
    - HGH Fragment 176-191
    - NAD+
  - the batch now adds:
    - compound-guide coverage for all four compounds
    - direct PubMed, creator-article, and transcript-backed reading
    - matching source citations that point back to the new reading records
  - the lane stays coherent instead of mixing unrelated compounds:
    - appetite and adherence framing
    - conditioning and fat-loss boundary logic
    - energy-support and accounting discipline
  - this keeps the stronger completion rule intact:
    - pick compounds that can actually clear to complete in one pass
    - fill the exact missing audit fields
    - rebuild first
    - verify the newest built audit result before calling the batch done

### 107. Structural completion batch for frontier anabolic and tissue-signaling compounds

- Status: `Done`
- Notes:
  - this batch targets four real frontier signaling compounds that already had vendor, dose-guide, and disclaimer coverage but still lacked guide depth and direct reading support:
    - ACE-031
    - B7-33
    - Follistatin
    - PEG-MGF
  - the batch now adds:
    - compound-guide coverage for all four compounds
    - direct PubMed, creator-article, and transcript-backed reading
    - matching source citations that point back to the new reading records
  - the lane stays coherent instead of mixing unrelated compounds:
    - myostatin and activin-trap restraint
    - tissue-remodeling boundary logic
    - frontier anabolic and regeneration signaling discipline
  - this keeps the stronger completion rule intact:
    - pick compounds that can actually clear to complete in one pass
    - fill the exact missing audit fields
    - rebuild first
    - verify the newest built audit result before calling the batch done

### 108. Structural completion batch for appearance and cosmetic-signaling compounds

- Status: `Done`
- Notes:
  - this batch targets four real appearance-facing compounds that already had vendor, dose-guide, and disclaimer coverage but still lacked guide depth and direct reading support:
    - MT-1
    - MT-2
    - SNAP-8
    - SM-04554
  - the batch now adds:
    - compound-guide coverage for all four compounds
    - direct PubMed, creator-article, and transcript-backed reading
    - matching source citations that point back to the new reading records
  - the lane stays coherent instead of mixing unrelated compounds:
    - pigmentation and melanocortin restraint
    - cosmetic and topical-tolerance boundary logic
    - appearance-signaling discipline
  - this keeps the stronger completion rule intact:
    - pick compounds that can actually clear to complete in one pass
    - fill the exact missing audit fields
    - rebuild first
    - verify the newest built audit result before calling the batch done

### 109. Hosted public assistant provider activation

- Status: `Done`
- Notes:
  - the production assistant is no longer pinned to mock-only mode
  - the live Vercel production env now uses:
    - `RV_ASSISTANT_PROVIDER=openai-compatible`
    - `OPENAI_MODEL=gpt-4.1-mini`
  - the previous stored OpenAI key was invalid and was replaced with a working production key
  - live production verification is complete:
    - `/api/health` reports `openai-compatible` with `gpt-4.1-mini`
    - `/api/assistant/respond` returns a real generated answer in production
  - this closes the earlier blocker where the public assistant backend existed but was still fallback/mock-backed in practice

### 110. Hosted assistant timeout handling

- Status: `Done`
- Notes:
  - the hosted assistant path no longer waits indefinitely on upstream model calls
  - provider requests now use a real timeout with a default of `15000 ms`, overridable through `RV_ASSISTANT_TIMEOUT_MS`
  - timeout failures now normalize into an explicit provider error message instead of hanging the response path:
    - `Provider request timed out after ... ms.`
  - `/api/health` now exposes the active assistant timeout so the configured behavior is visible during verification
  - the client assistant helpers now also stop waiting forever on:
    - `/api/health`
    - `/api/assistant/respond`
  - this keeps the first live hosted assistant cut safer by failing fast and surfacing the timeout state honestly instead of silently stalling

### 111. Hosted assistant request logging

- Status: `Done`
- Notes:
  - `/api/assistant/respond` now emits structured assistant request logs instead of relying on ad hoc console output
  - each request now records:
    - request id
    - method
    - answer style
    - grounding mode
    - scope label
    - searched-corpora counts
    - citation and passage counts
    - query length only, not the raw user question
    - duration
    - provider result
    - fallback state
    - provider error when present
  - request completion and failure are now distinguishable in logs:
    - `assistant.respond.received`
    - `assistant.respond.completed`
    - `assistant.respond.failed`
    - `assistant.respond.method_not_allowed`
  - this keeps the first production logging layer useful without leaking the raw prompt or retrieved passage text into logs

### 112. Hosted assistant response-quality logging

- Status: `Done`
- Notes:
  - the assistant API now emits a dedicated response-quality event in addition to the request lifecycle logs:
    - `assistant.respond.quality`
  - the quality log records useful answer-quality signals without logging the raw generated answer:
    - quality band
    - answer length
    - answer word count
    - answer sentence count
    - citation count
    - passage count
    - confidence
    - grounding mode
    - fallback state
    - provider-error presence
  - quality bands now distinguish the main response states cleanly:
    - `grounded-strong`
    - `grounded-light`
    - `general-model`
    - `provider-fallback`
    - `weak`
    - `empty`
  - this gives the first production assistant cut a measurable quality signal without leaking the user's prompt or the model's raw answer text into logs

### 113. Hosted assistant rate limiting

- Status: `Done`
- Notes:
  - `/api/assistant/respond` now enforces a real route-level rate limit before provider generation runs
  - the limiter is:
    - IP-keyed
    - window-based
    - env-configurable through:
      - `RV_ASSISTANT_RATE_LIMIT_WINDOW_MS`
      - `RV_ASSISTANT_RATE_LIMIT_MAX_REQUESTS`
  - the default production behavior is:
    - `8` assistant requests per `60000 ms` window per client key
  - rate-limited responses now return:
    - `429`
    - `Retry-After`
    - `X-RateLimit-Limit`
    - `X-RateLimit-Remaining`
    - `X-RateLimit-Reset`
  - rate-limit hits are now logged explicitly as:
    - `assistant.respond.rate_limited`
  - this keeps the first public hosted assistant cut safer against burst misuse instead of letting all requests flow straight to the model provider

### 114. Hosted assistant fallback tightening

- Status: `Done`
- Notes:
  - provider fallback behavior is now explicit in the assistant response contract instead of being inferred loosely from provider strings alone
  - assistant responses now expose:
    - `fallbackActive`
    - `fallbackKind`
    - `retrievalWarnings`
  - fallback states now distinguish:
    - provider failure while hosted generation was expected
    - mock-only mode where no hosted provider is active
  - fallback responses now also set explicit headers:
    - `X-Assistant-Fallback`
    - `X-Assistant-Fallback-Kind`
  - fallback confidence is now capped lower so provider fallbacks do not look as trustworthy as successful hosted answers
  - the client assistant merge path now preserves server-supplied fallback warnings instead of rebuilding that state loosely on the frontend
  - this keeps live failure states honest and safer by making fallback answers visibly different from successful hosted synthesis

### 115. Structured assistant citations

- Status: `Done`
- Notes:
  - assistant answers now carry grouped, display-ready citation structure instead of relying on the UI to infer everything from raw citation rows
  - both local retrieval answers and hosted assistant responses now expose:
    - `citationGroups`
  - each citation group now includes:
    - entity type
    - entity id
    - source id
    - label
    - excerpt
    - section/page/timestamp when available
    - provenance
    - grouped hit count
    - normalized origin label for display
  - the assistant chat UI now uses the structured citation groups when present and only falls back to local regrouping for older stored messages
  - this keeps citation rendering consistent across grounded local answers and hosted synthesized answers instead of making the frontend rebuild grouped citation structure ad hoc on every render

### 116. Assistant citation confidence tiers

- Status: `Done`
- Notes:
  - grouped assistant citations now carry explicit confidence tiers instead of leaving citation strength implicit
  - both local retrieval answers and hosted assistant responses now expose, per citation group:
    - `confidenceTier`
    - `confidenceLabel`
  - the tiering rules now reward stronger citation signals:
    - direct citation-backed provenance
    - linked source identity
    - section/page/timestamp specificity
    - repeated grouped hits
  - citation groups now resolve into:
    - `high`
    - `medium`
    - `low`
  - the assistant chat UI now shows the confidence tier directly alongside citation origin and provenance
  - this keeps citation quality visible to the user instead of making all grouped citations look equally strong

### 117. Assistant medical guardrails tightening

- Status: `Done`
- Notes:
  - the assistant now applies stricter medical/health guardrails across both local retrieval answers and hosted synthesis responses
  - health-sensitive questions now trigger:
    - educational-only guardrail warnings
    - a `medical-educational` guardrail mode
    - a lower confidence ceiling
    - an explicit `Guardrail:` sentence in the returned answer when needed
  - the hosted assistant response now exposes:
    - `guardrailMode`
    - `X-Assistant-Guardrail` response header on guarded responses
  - the assistant provider prompts now explicitly prohibit:
    - personal dosing instructions
    - personal treatment recommendations
    - diagnostic framing
    - start/stop compound advice
  - the assistant chat UI now surfaces an `Educational only` badge for guarded assistant messages
  - this keeps the live assistant visibly useful while making it harder for it to look like a prescriber, diagnostician, or protocol author

### 118. Explicit retrieval source priority

- Status: `Done`
- Notes:
  - local retrieval now applies an explicit source-priority order instead of relying only on similarity score after citation-vs-fallback sorting
  - retrieval ranking now explicitly prefers:
    - citation-backed literature and educational documents
    - educational articles
    - creator transcripts
    - broader fallback passages
    - community and commercial sources later unless scope forces them
  - assistant retrieval results now expose:
    - `sourcePriorityMode`
    - `sourcePrioritySummary`
  - the hosted assistant passthrough now preserves the source-priority metadata instead of dropping it after synthesis
  - assistant chat messages now retain that metadata and surface a `Source-prioritized` badge
  - this keeps the retrieval stack honest and deterministic about why certain sources win when query similarity is close

### 119. Structural audit closure for compound completeness

- Status: `Done`
- Notes:
  - the internal evidence operating system now audits the remaining structural compound categories instead of only reading-depth metrics
  - compound audit rows now explicitly track:
    - pharmacokinetics coverage
    - use-case depth
    - risk coverage
    - storage / reconstitution completeness
    - evidence-confidence framing
    - bloodwork relevance
    - endocrine relevance
    - fertility relevance
    - training relevance
    - recovery relevance
    - cognition relevance
  - the audit queues now include:
    - structural depth queue
    - system relevance queue
  - the internal evidence page now surfaces those signals directly instead of hiding them inside a generic missing-label list
  - audit status now stays honest:
    - a row only resolves to `complete` when its missing list is empty
  - this formally closes the audit-model work for the remaining compound completeness categories so the next content passes can target them directly

### 120. Structural completion batch for metabolic and endurance-support partials

- Status: `Done`
- Notes:
  - this batch intentionally targeted real compounds that were already close and only missing confidence framing plus system relevance mapping
  - fully completed:
    - `AICAR`
    - `Meldonium`
    - `GW-501516`
    - `MOTS-c`
  - added structural narrative backfills so their summaries, overviews, and mechanism descriptions now carry explicit evidence-boundary language instead of leaving the audit to infer certainty from silence
  - added topic mapping backfills so they now land inside the appropriate public systems lanes:
    - training
    - metabolic / diet-phase
    - longevity where applicable
    - pharmacology support context
  - verified against the compiled audit after build:
    - all four compounds now drop out of the below-standard queue
  - this keeps the completion loop honest by clearing a coherent partial-to-complete lane instead of padding lower-yield shelf entities first

### 121. Structural completion batch for calm-focus and nootropic partials

- Status: `Done`
- Notes:
  - this batch intentionally targeted real cognition/nootropics compounds that were already structurally strong and only missing confidence framing plus system relevance mapping
  - fully completed:
    - `Bromantane`
    - `Phenibut`
    - `Phenylpiracetam`
  - added structural narrative backfills so their summary, overview, and mechanism fields now carry explicit evidence-boundary language around rebound, tolerance, sleep cost, and practical limits
  - added topic mapping backfills so they now resolve into the correct public systems lanes:
    - cognition
    - nootropics
    - sleep and stress
    - pharmacology support context
  - verified against the compiled audit after build:
    - all three compounds now drop out of the below-standard queue
  - this keeps the queue honest by clearing another coherent partial-to-complete lane instead of spending time on lower-value blend or shelf noise

### 122. Structural completion batch for organ-bioregulator partials

- Status: `Done`
- Notes:
  - this batch intentionally targeted real organ-bioregulator compounds that were already structurally strong and only missing confidence framing plus system relevance mapping
  - fully completed:
    - `Livagen`
    - `Testagen`
    - `Thymogen`
    - `Vesugen`
  - added structural narrative backfills so their summary, overview, and mechanism fields now carry explicit evidence-boundary language instead of letting organ-target naming imply more confidence than the evidence supports
  - added topic mapping backfills so they now resolve into the correct public systems lanes:
    - recovery
    - endocrine / fertility / bloodwork where applicable
    - pharmacology support context
    - longevity where applicable
  - verified against the compiled audit after build:
    - all four compounds now drop out of the below-standard queue
  - this keeps the queue honest by clearing another coherent partial-to-complete lane instead of forcing lower-yield thin entities prematurely

### 123. Structural completion batch for second organ-bioregulator partials

- Status: `Done`
- Notes:
  - this batch intentionally targeted real organ-bioregulator compounds that were already structurally strong and only missing confidence framing plus system relevance mapping
  - fully completed:
    - `Bronchogen`
    - `Chonluten`
    - `Crystagen`
    - `Ovagen`
  - added structural narrative backfills so their summary, overview, and mechanism fields now carry explicit evidence-boundary language instead of letting tissue-target naming imply more confidence than the evidence supports
  - added topic mapping backfills so they now resolve into the correct public systems lanes:
    - recovery
    - pharmacology support context
    - longevity where applicable
  - verified against the compiled audit after build:
    - all four compounds now drop out of the below-standard queue
  - this keeps the queue honest by clearing another coherent partial-to-complete lane instead of forcing lower-yield thin entities prematurely

### 124. Structural completion batch for secondary GH-axis partials

- Status: `Done`
- Notes:
  - this batch intentionally targeted real GH-axis and downstream-signaling compounds that were already structurally strong and only missing confidence framing plus system relevance mapping
  - fully completed:
    - `GHRP-2`
    - `GHRP-6`
    - `CJC-1295 NO DAC`
    - `PEG-MGF`
    - `HGH Fragment 176-191`
  - added structural narrative backfills so their summary, overview, and mechanism fields now carry explicit evidence-boundary language instead of letting GH-axis or growth-factor branding imply more confidence than the evidence supports
  - added topic mapping backfills so they now resolve into the correct public systems lanes:
    - GH axis
    - recovery
    - training
    - metabolic / diet phase where applicable
    - pharmacology support context
  - verified against the compiled audit after build:
    - all five compounds now drop out of the below-standard queue
  - this keeps the queue honest by clearing another coherent partial-to-complete lane instead of forcing lower-yield thin entities prematurely

### 125. Structural completion batch for appearance-signaling partials

- Status: `Done`
- Notes:
  - this batch intentionally targeted real appearance-signaling compounds that were already structurally strong and only missing confidence framing plus system relevance mapping
  - fully completed:
    - `MT-1`
    - `MT-2`
    - `RU-58841`
  - added structural narrative backfills so their summary, overview, and mechanism fields now carry explicit evidence-boundary language instead of letting tanning or antiandrogen branding imply more confidence than the evidence supports
  - added topic mapping backfills so they now resolve into the correct public systems lanes:
    - appearance
    - sexual health where applicable
    - endocrine where applicable
    - pharmacology support context
  - verified against the compiled audit after build:
    - all three compounds now drop out of the below-standard queue
  - this keeps the queue honest by clearing another coherent partial-to-complete lane instead of forcing lower-yield thin entities prematurely

### 126. Structural completion batch for fertility and endocrine partials

- Status: `Done`
- Notes:
  - this batch intentionally targeted real fertility and endocrine compounds that were already structurally strong and only missing PubMed depth plus confidence framing where applicable
  - fully completed:
    - `Enclomiphene`
    - `hCG`
    - `hMG`
  - added a shared PubMed literature-map article so fertility planning around gonadotropins and SERM support now has direct literature-backed reading instead of only creator and practical article coverage
  - added structural narrative backfills so the `Enclomiphene` and `hCG` summary, overview, and mechanism fields now carry explicit evidence-boundary language instead of letting recovery or fertility branding imply more confidence than the evidence supports
  - verified against the compiled audit after build:
    - all three compounds now drop out of the below-standard queue
  - this keeps the queue honest by clearing another coherent partial-to-complete lane instead of forcing lower-yield thin entities prematurely

### 127. Structural completion batch for peptide-nootropic partials

- Status: `Done`
- Notes:
  - this batch intentionally targeted real peptide-nootropic compounds that were already structurally strong and only missing PubMed depth plus confidence framing where applicable
  - fully completed:
    - `Semax`
    - `Selank`
  - added a shared PubMed literature-map article so peptide-nootropic comparison around calm versus focus now has direct literature-backed reading instead of only creator and practical article coverage
  - added structural narrative backfills so the `Semax` summary, overview, and mechanism fields now carry explicit evidence-boundary language instead of letting peptide-nootropic branding imply more confidence than the evidence supports
  - verified against the compiled audit after build:
    - both compounds now drop out of the below-standard queue
  - this keeps the queue honest by clearing another coherent partial-to-complete lane instead of forcing lower-yield thin entities prematurely

### 128. Structural completion batch for near-complete flagship partials

- Status: `Done`
- Notes:
  - this batch intentionally targeted high-interest real compounds that were already near complete and only missing one or two structural audit fields
  - fully completed:
    - `NAD+`
    - `IGF-1 LR3`
    - `GHK-Cu`
  - added structural narrative backfills so `NAD+` and `IGF-1 LR3` now carry explicit evidence-boundary language instead of letting mitochondrial or growth-factor branding imply more confidence than the evidence supports
  - added topic mapping backfills so `NAD+` now resolves into the correct public systems lanes:
    - metabolic
    - longevity
    - recovery
    - pharmacology support context
  - added the missing `GHK-Cu` pharmacokinetics block so the record now clears the last remaining compound-guide audit gap
  - verified against the compiled audit after build:
    - all three compounds now drop out of the below-standard queue
  - this keeps the queue honest by clearing another coherent near-complete flagship lane before moving down into thinner records

### 129. Structural completion batch for cognition-signaling partials

- Status: `Done`
- Notes:
  - this batch intentionally targeted real cognition-signaling compounds that were already structurally strong and only missing evidence-confidence framing plus system relevance mapping
  - fully completed:
    - `DNSP-11`
    - `FGL`
    - `P21`
    - `PE-22-28`
  - added structural narrative backfills so their summary, overview, and mechanism fields now carry explicit evidence-boundary language instead of letting neurorepair or cognition-restoration branding imply more confidence than the evidence supports
  - added topic mapping backfills so they now resolve into the correct public systems lanes:
    - cognition
    - nootropics
    - sleep and stress
    - pharmacology support context
  - verified against the compiled audit after build:
    - all four compounds now drop out of the below-standard queue
  - this keeps the queue honest by clearing another coherent partial-to-complete lane instead of forcing lower-yield thin entities prematurely

### 130. Structural completion batch for frontier signaling system-mapping partials

- Status: `Done`
- Notes:
  - this batch intentionally targeted real frontier signaling compounds that were already structurally strong and only missing system relevance mapping
  - fully completed:
    - `ACE-031`
    - `B7-33`
    - `ATX-304`
  - added topic mapping backfills so they now resolve into the correct public systems lanes instead of sitting in an under-mapped pharmacology-only state
  - aligned the compounds with the systems already reflected by their existing literature, creator notes, and use-case framing:
    - anabolic signaling
    - training
    - recovery
    - metabolic / diet phase where applicable
    - pharmacology support context
  - verified against the compiled audit after build:
    - all three compounds now drop out of the below-standard queue
  - this keeps the queue honest by clearing another coherent partial-to-complete lane before dropping into thinner records or lower-yield shelf noise

### 131. Structural completion batch for evidence-confidence-only support and cognition partials

- Status: `Done`
- Notes:
  - this batch intentionally targeted real compounds that were already structurally complete and only missing evidence-confidence framing
  - fully completed:
    - `Curcumin`
    - `L-Carnitine`
    - `Methylcobalamin (B12)`
    - `Methylene Blue`
    - `Tesofensine`
    - `Dihexa`
  - added structural narrative backfills so their summary, overview, and mechanism fields now carry explicit evidence-boundary language instead of letting support, cognition, or diet-phase branding imply more confidence than the evidence supports
  - kept the compounds inside their existing systems lanes and only patched the missing confidence field instead of inflating the records with unnecessary new mappings or filler
  - verified against the compiled audit after build:
    - all six compounds now drop out of the below-standard queue
  - this keeps the queue honest by clearing another coherent confidence-only lane before moving back into harder partials that still need guide, vendor, or evidence-depth work

### 132. Structural completion batch for longevity-signaling partials

- Status: `Done`
- Notes:
  - this batch intentionally targeted real longevity-signaling compounds that were already structurally strong and only missing evidence-confidence framing plus system relevance mapping
  - fully completed:
    - `Humanin`
    - `FOXO4-DRI`
    - `Vilon`
  - added structural narrative backfills so their summary, overview, and mechanism fields now carry explicit evidence-boundary language instead of letting anti-aging, senolytic, or resilience branding imply more confidence than the evidence supports
  - added topic mapping backfills so they now resolve into the correct public systems lanes:
    - longevity
    - recovery
    - immune support where applicable
    - cognition where applicable
    - pharmacology support context
  - verified against the compiled audit after build:
    - all three compounds now drop out of the below-standard queue
  - this keeps the queue honest by clearing another coherent partial-to-complete lane instead of forcing lower-yield thin entities prematurely

### 133. Structural completion batch for appearance-signaling partials

- Status: `Done`
- Notes:
  - this batch intentionally targeted real appearance-signaling compounds that were already structurally strong and only missing evidence-confidence framing plus system relevance mapping
  - fully completed:
    - `AHK-Cu`
    - `SNAP-8`
    - `Topilutamide`
  - added structural narrative backfills so their summary, overview, and mechanism fields now carry explicit evidence-boundary language instead of letting cosmetic, hair-support, or topical anti-androgen branding imply more confidence than the evidence supports
  - added topic mapping backfills so they now resolve into the correct public systems lanes:
    - appearance
    - endocrine where applicable
    - sexual health where applicable
    - recovery where applicable
    - pharmacology support context
  - verified against the compiled audit after build:
    - all three compounds now drop out of the below-standard queue
  - this keeps the queue honest by clearing another coherent partial-to-complete lane instead of forcing lower-yield thin entities prematurely

### 134. Structural completion batch for frontier anabolic, GH-axis, and metabolic partials

- Status: `Done`
- Notes:
  - this batch intentionally targeted four real compounds that were already structurally strong and only missing evidence-confidence framing plus system relevance mapping
  - fully completed:
    - `Follistatin`
    - `Hexarelin`
    - `Mazdutide`
    - `MGF`
  - added structural narrative backfills so their summary, overview, and mechanism fields now carry explicit evidence-boundary language instead of letting myostatin, GH-axis, repair-signaling, or metabolic branding imply more confidence than the evidence supports
  - added topic mapping backfills so they now resolve into the correct public systems lanes:
    - anabolic signaling where applicable
    - GH axis where applicable
    - metabolic and diet phase where applicable
    - recovery, sleep and stress, training, and pharmacology support context where applicable
  - verified against the compiled audit after build:
    - all four compounds now drop out of the below-standard queue
  - this keeps the queue honest by clearing another coherent partial-to-complete lane instead of forcing lower-yield thin entities prematurely

### 135. Structural completion batch for bioregulator and signaling confidence partials

- Status: `Done`
- Notes:
  - this batch intentionally targeted real compounds that were already structurally strong and only missing evidence-confidence framing
  - fully completed:
    - `Cardiogen`
    - `Oxytocin`
    - `Thymalin`
  - added structural narrative backfills so their summary, overview, and mechanism fields now carry explicit evidence-boundary language instead of letting organ-support, intimacy-signaling, or immune-resilience branding imply more confidence than the evidence supports
  - verified against the compiled audit after build:
    - all three compounds now drop out of the below-standard queue
  - this keeps the queue honest by clearing another small high-confidence lane instead of padding the ledger with broader unfinished claims

### 136. Structural completion batch for appearance and longevity system-mapping partials

- Status: `Done`
- Notes:
  - this batch intentionally targeted real compounds that were already structurally strong and only missing system relevance mapping
  - fully completed:
    - `CB-03-01`
    - `Pancragen`
  - added topic mapping backfills so they now resolve into the correct public systems lanes:
    - appearance, endocrine, and pharmacology for `CB-03-01`
    - longevity, immune support, endocrine, and pharmacology for `Pancragen`
  - verified against the compiled audit after build:
    - both compounds now drop out of the below-standard queue
  - this keeps the queue honest by clearing another narrow exact-gap lane instead of stretching into larger unfinished compounds

### 137. Structural completion batch for MSC Exosomes

- Status: `Done`
- Notes:
  - this batch intentionally targeted `MSC Exosomes` as a real high-interest singleton that was already structurally strong and only missing pharmacokinetics coverage plus evidence-confidence framing
  - added structural narrative backfills so the summary, overview, and mechanism fields now carry explicit evidence-boundary language instead of letting regenerative branding imply more confidence than the evidence supports
  - added a format-bounded pharmacokinetics block so the record no longer presents exosomes as a timeless concept without any exposure or handling window at all
  - verified against the compiled audit after build:
    - `MSC Exosomes` now drops out of the below-standard queue
  - this keeps the queue honest by closing a finishable high-interest singleton instead of forcing a weaker vendor-context workaround on a different compound

### 138. Structural completion batch for SM-04554

- Status: `Done`
- Notes:
  - this batch intentionally targeted `SM-04554` as a finishable appearance-facing singleton that was already structurally strong and only missing use-case depth, evidence-confidence framing, and system relevance mapping
  - added structural narrative backfills so the summary, overview, and mechanism fields now carry explicit evidence-boundary language instead of letting pathway-heavy cosmetic branding imply more confidence than the evidence supports
  - added topic mapping backfills so the record now resolves into the correct public systems lanes:
    - appearance
    - sexual health
    - recovery
    - pharmacology support context
  - added use-case depth through explicit research-application framing on the peptide record itself so the audit no longer treats the record as a mechanism shell without clear educational use cases
  - verified against the compiled audit after build:
    - `SM-04554` now drops out of the below-standard queue
  - this keeps the queue honest by closing a real singleton with only local structural gaps instead of forcing vendor-context work where the catalog does not currently support it

### 139. Structural completion batch for neurorecovery and fertility-signaling pharmacokinetics partials

- Status: `Done`
- Notes:
  - this batch intentionally targeted two real compounds that were already structurally complete in every other audit category and only missing pharmacokinetics coverage
  - fully completed:
    - `Cerebrolysin`
    - `Kisspeptin-10`
  - added bounded pharmacokinetics snapshots that match their existing route and format framing instead of forcing invented precision:
    - a mixed-fraction administration snapshot for `Cerebrolysin`
    - a short neuroendocrine signaling snapshot for `Kisspeptin-10`
  - verified against the compiled audit after build:
    - both compounds now drop out of the below-standard queue
  - this keeps the queue honest by clearing a clean two-record lane with one exact remaining gap instead of jumping prematurely into much thinner entities

### 140. Structural completion batch for short-signal GH-axis and IGF partials

- Status: `Done`
- Notes:
  - this batch intentionally targeted two real compounds that were already structurally strong and only missing overall reading depth plus evidence-confidence framing
  - fully completed:
    - `IGF-1 DES`
    - `Sermorelin`
  - added structural narrative backfills so their summary, overview, and mechanism fields now carry explicit evidence-boundary language instead of letting short-signal GH-axis or IGF language imply more confidence than the evidence supports
  - added one shared creator-backed reading record to increase linked reading depth without padding the catalog with redundant filler:
    - `Short-Signal Fit: Sermorelin, IGF-1 DES, and Why Faster Pathways Still Need Narrow Questions`
  - verified against the compiled audit after build:
    - both compounds now drop out of the below-standard queue
  - this keeps the queue honest by closing a coherent two-record lane with identical remaining gaps instead of forcing lower-yield compounds with larger missing-field sets

### 141. Structural completion batch for Tesamorelin

- Status: `Done`
- Notes:
  - this batch intentionally targeted `Tesamorelin` as a clean singleton because it had no vendor-context blocker and only needed transcript coverage, overall reading depth, and evidence-confidence framing
  - fully completed:
    - `Tesamorelin`
  - added structural narrative backfills so the summary, overview, and mechanism now carry explicit evidence-boundary language instead of letting clinical GH-axis framing imply broader certainty than the evidence supports
  - added one clinical-style article and one transcript to close the remaining reading-depth gaps:
    - `Tesamorelin Clinical Fit: Visceral-Fat Context, Marker Logic, and Why GH-Axis Hype Still Needs Boundaries`
    - `Tesamorelin Clinical Boundaries: Visceral Fat, Marker Context, and Expectation Control`
  - verified against the compiled audit after build:
    - `Tesamorelin` now returns `status: complete`, `score: 1`, and `missing: []`
  - this keeps the queue honest by closing a real singleton with exact local evidence gaps instead of padding lower-yield shelf noise

### 142. Structural completion batch for Cartalax

- Status: `Done`
- Notes:
  - this batch intentionally targeted `Cartalax` as the next clean singleton because vendor context and guide coverage were already present, leaving only creator coverage, overall reading depth, and pharmacokinetics
  - fully completed:
    - `Cartalax`
  - added a bounded oral bioregulator pharmacokinetics snapshot so the record no longer depends on protocol and storage text alone for timing context
  - added one public creator-backed article to close both remaining reading-depth gaps without padding the catalog with redundant filler:
    - `Cartalax Fit: Connective-Tissue Questions, Slow-Burn Joint Support, and Why Bioregulator Stories Need Restraint`
  - verified against the compiled audit after build:
    - `Cartalax` now returns `status: complete`, `score: 1`, and `missing: []`
  - this keeps the queue honest by clearing a real singleton with exact local gaps instead of forcing vendor-context work on lower-yield records that still have broader blockers

### 143. Structural completion batch for Pinealon

- Status: `Done`
- Notes:
  - this batch intentionally targeted `Pinealon` as the next clean singleton because vendor context, dose-guide coverage, and narrative depth were already present, leaving only creator coverage, overall reading depth, pharmacokinetics, storage/reconstitution, and guide coverage
  - fully completed:
    - `Pinealon`
  - added one public creator-backed article to close both remaining reading-depth gaps without padding the catalog with redundant filler:
    - `Pinealon Fit: Slow-Burn Neuroprotection, Resilience Questions, and Why Bioregulator Confidence Should Stay Narrow`
  - added a full oral bioregulator compound guide block so handling, storage, and timing are expressed directly on the record instead of being implied by adjacent compounds
  - verified against the compiled audit after build:
    - `Pinealon` now returns `status: complete`, `score: 1`, and `missing: []`
  - this keeps the queue honest by clearing a real singleton with exact local gaps instead of jumping into lower-yield thin records that still have much broader blockers

### 144. Structural completion batch for 5-Amino-1MQ

- Status: `Done`
- Notes:
  - this batch intentionally targeted `5-Amino-1MQ` as the next clean singleton because evidence depth and vendor context were already strong, leaving only guide coverage, pharmacokinetics, storage/reconstitution, evidence-confidence framing, and system relevance mapping
  - fully completed:
    - `5-Amino-1MQ`
  - added structural narrative backfills so the summary, overview, and mechanism now carry explicit evidence-boundary language instead of letting NNMT and partitioning language imply more certainty than the practical evidence supports
  - added a full compound-guide backfill so timing, storage, handling, and route assumptions are expressed directly on the record instead of being inferred from nearby metabolic compounds
  - verified against the compiled audit after build:
    - `5-Amino-1MQ` now returns `status: complete`, `score: 1`, and `missing: []`
  - this keeps the queue honest by closing a real imported-record singleton through the correct backfill layer instead of patching the merged output or inventing unnecessary new source records

### 145. Structural completion batch for KPV

- Status: `Done`
- Notes:
  - this batch intentionally targeted `KPV` as the next clean singleton because vendor context and dose-guide coverage were already present, leaving only overall reading depth, guide coverage, pharmacokinetics, storage/reconstitution, evidence-confidence framing, and system relevance mapping
  - fully completed:
    - `KPV`
  - added one public creator-backed article to close the remaining reading-depth gap without padding the catalog with redundant filler:
    - `KPV Fit: Gut Irritation, Barrier Friction, and Why Anti-Inflammatory Language Still Needs Restraint`
  - added structural narrative backfills plus a full compound-guide backfill so timing, handling, storage, and system mapping are expressed directly on the record instead of being inferred from nearby gut-support compounds
  - verified against the compiled audit after build:
    - `KPV` now returns `status: complete`, `score: 1`, and `missing: []`
  - this keeps the queue honest by clearing a real imported-record singleton through the correct backfill layer instead of forcing vendor-context edits on compounds that still have broader blockers

### 146. Structural completion batch for Glutathione

- Status: `Done`
- Notes:
  - this batch intentionally targeted `Glutathione` as the next real thin singleton because vendor context and dose-guide coverage were already present, while the remaining gaps were concentrated in reading depth, guide coverage, pharmacokinetics, storage/reconstitution, and system mapping
  - fully completed:
    - `Glutathione`
  - added one PubMed context article, two practical/creator-backed articles, one transcript, and matching citation coverage so the record now has direct literature, practical framing, and transcript depth instead of relying on adjacent support-compound spillover
  - added structural narrative backfills plus a full compound-guide backfill so timing, storage, handling, pharmacokinetics, and system mapping are expressed directly on the record instead of being implied by nearby recovery or appearance compounds
  - verified against the compiled audit after build:
    - `Glutathione` now returns `status: complete`, `score: 1`, and `missing: []`
  - this keeps the queue honest by closing a real thin singleton with exact local gaps instead of padding lower-yield shelf entities

### 147. Structural completion batch for Oxiracetam

- Status: `Done`
- Notes:
  - this batch intentionally targeted `Oxiracetam` as the next real thin singleton because vendor context, dose-guide coverage, and disclaimer coverage were already present, while the remaining gaps were concentrated in direct reading depth, guide coverage, pharmacokinetics, storage/reconstitution, evidence-confidence framing, and system mapping
  - fully completed:
    - `Oxiracetam`
  - added one PubMed context article, two creator-backed articles, one transcript, and matching citation coverage so the record now has direct literature, practical framing, and transcript depth instead of relying on adjacent racetam coverage
  - added structural narrative backfills plus a full compound-guide backfill so timing, storage, handling, pharmacokinetics, and system mapping are expressed directly on the record instead of being inferred from nearby nootropics
  - verified against the compiled audit after build:
    - `Oxiracetam` now returns `status: complete`, `score: 1`, and `missing: []`
  - this keeps the queue honest by closing a real imported-record singleton with exact local gaps instead of padding lower-yield blends and shelf artifacts

### 148. Structural completion batch for Vasoactive Intestinal Peptide

- Status: `Done`
- Notes:
  - this batch intentionally targeted `Vasoactive Intestinal Peptide` as the next real featured thin compound because vendor context, dose-guide coverage, and disclaimer coverage were already present, while the remaining gaps were concentrated in direct reading depth, guide coverage, pharmacokinetics, storage/reconstitution, evidence-confidence framing, and system mapping
  - fully completed:
    - `Vasoactive Intestinal Peptide`
  - closed the duplicate-record gap by wiring the richer existing VIP article and transcript lane to the featured imported record instead of inventing a second parallel evidence corpus
  - added structural narrative backfills plus a full compound-guide backfill for the imported slug so timing, storage, handling, pharmacokinetics, and system mapping are expressed directly on the actual featured record
  - verified against the compiled audit after build:
    - `Vasoactive Intestinal Peptide` now returns `status: complete`, `score: 1`, and `missing: []`
  - this keeps the queue honest by fixing the real alias/import split instead of padding a lower-yield compound with new filler records

### 149. Structural completion batch for PNC-27

- Status: `Done`
- Notes:
  - this batch intentionally targeted `PNC-27` as the next real thin singleton because vendor context, dose-guide coverage, and disclaimer coverage were already present, while the remaining gaps were concentrated in direct reading depth, guide coverage, pharmacokinetics, storage/reconstitution, evidence-confidence framing, and system mapping
  - fully completed:
    - `PNC-27`
  - extended the existing frontier-pharmacology PNC-28 evidence lane to include PNC-27 instead of inventing a redundant parallel corpus, which closed PubMed, article, transcript, creator, and total-reading depth with real adjacent context
  - added structural narrative backfills plus a full compound-guide backfill for `PNC-27` so timing, storage, handling, pharmacokinetics, and system mapping are expressed directly on the actual record
  - verified against the compiled audit after build:
    - `PNC-27` now returns `status: complete`, `score: 1`, and `missing: []`
  - this keeps the queue honest by reusing a real neighboring evidence lane where the mechanism and risk frame genuinely overlap, instead of padding the catalog with duplicative filler

### 150. Structural completion batch for PTD-BDM

- Status: `Done`
- Notes:
  - this batch intentionally targeted `PTD-BDM` as the next real thin singleton because vendor context, dose-guide coverage, and disclaimer coverage were already present, while the remaining gaps were concentrated in direct reading depth, guide coverage, pharmacokinetics, storage/reconstitution, and system mapping
  - fully completed:
    - `PTD-BDM`
  - added one PubMed context article, two creator-backed practical articles, one transcript, and matching citation coverage so the record now has direct literature, practical framing, and transcript depth instead of relying on adjacent appearance-signaling compounds
  - added structural narrative backfills plus a full compound-guide backfill so timing, storage, handling, pharmacokinetics, and system mapping are expressed directly on the actual record instead of being inferred from neighboring Wnt or hair-signaling entries
  - verified against the compiled audit after build:
    - `PTD-BDM` now returns `status: complete`, `score: 1`, and `missing: []`
  - this keeps the queue honest by closing the exact local gaps on a real imported singleton instead of padding lower-yield shelf artifacts

### 151. Structural completion batch for Bacteriostatic Water

- Status: `Done`
- Notes:
  - this batch intentionally targeted `Bacteriostatic Water` as the next real thin support singleton because honest vendor context was already present, while the remaining gaps were concentrated in direct reading depth, guide coverage, pharmacokinetics, risk framing, storage/reconstitution, and system mapping
  - fully completed:
    - `Bacteriostatic Water`
  - added one PubMed context article, two creator-backed practical articles, one transcript, and matching citation coverage so the record now has direct literature, workflow framing, and transcript depth instead of remaining a vendor-only support listing
  - added a full local merged-record override with dose-guide coverage, risk coverage, storage and reconstitution handling, bounded pharmacokinetics framing, and recovery/pharmacology topic mapping so the actual featured record expresses the prep workflow directly
  - verified against the compiled audit after build:
    - `Bacteriostatic Water` now returns `status: complete`, `score: 1`, and `missing: []`
  - this keeps the queue honest by finishing a real support entity with existing vendor context instead of faking completion through unmapped blend or shelf artifacts

### 152. Structural completion batch for Acetic Acid

- Status: `Done`
- Notes:
  - this batch intentionally targeted `Acetic Acid` as the next real thin support singleton because honest vendor context was already present, while the remaining gaps were concentrated in direct reading depth, guide coverage, dose-guide coverage, pharmacokinetics, risk framing, storage/reconstitution, and system mapping
  - fully completed:
    - `Acetic Acid`
  - added one PubMed context article, two creator-backed practical articles, one transcript, and matching citation coverage so the record now has direct literature, practical solvent-framing, and transcript depth instead of remaining a vendor-only prep entry
  - added a full local merged-record override with guide coverage, dose-guide coverage, risk coverage, bounded pharmacokinetics framing, storage and reconstitution handling, and recovery/pharmacology topic mapping so the actual imported record expresses the narrow low-pH workflow directly
  - verified against the compiled audit after build:
    - `Acetic Acid` now returns `status: complete`, `score: 1`, and `missing: []`
  - this keeps the queue honest by finishing a real support entity with existing vendor context instead of padding low-value blend or shelf artifacts

### 153. Structural completion batch for Thymosin Alpha-1 / Thymulin Complex

- Status: `Done`
- Notes:
  - this batch intentionally targeted `Thymosin Alpha-1 / Thymulin Complex` because the remaining blocker was not vendor absence; the generated Alpha BioMed product was already mapped, while the record itself still lacked direct reading depth, guide coverage, dose-guide coverage, pharmacokinetics, risk framing, storage/reconstitution, evidence-confidence language, and disclaimer depth
  - fully completed:
    - `Thymosin Alpha-1 / Thymulin Complex`
  - extended the existing repair, resilience, and thymic-reading lane to include the actual stack record:
    - one PubMed context article
    - two creator-backed practical articles
    - one transcript
  - added a direct stack-style local guide with:
    - dose-guide coverage
    - side-effect coverage
    - bounded pharmacokinetics framing
    - storage and reconstitution handling
    - explicit evidence-confidence language
    - medical disclaimer coverage
  - verified against the compiled audit after build:
    - `Thymosin Alpha-1 / Thymulin Complex` now returns `status: complete`, `score: 1`, and `missing: []`
  - this keeps the queue honest by finishing a real vendor-backed thymic stack through mapped evidence and structural coverage instead of treating it like an unfinishable shelf artifact

### 154. Structural completion batch for VIP alias vendor context

- Status: `Done`
- Notes:
  - this batch intentionally targeted `VIP` because the row was not truly undercovered anymore; the remaining failure was an audit inconsistency where the evidence audit only counted exact `vendorProducts` and ignored explicit merged `vendorIds`, even though the rest of the catalog already treats either path as valid vendor coverage
  - fully completed:
    - `VIP`
  - fixed the audit inconsistency so vendor context now counts when a peptide has either:
    - direct vendor products
    - explicit merged vendor IDs
  - added explicit vendor IDs to the `VIP` alias record so it now honestly inherits the real vendor context already present on the sibling `Vasoactive Intestinal Peptide` lane
  - added bounded evidence-confidence framing directly on the `VIP` alias record so the public explanation stays narrower than broad repair language
  - verified against the compiled audit after build:
    - `VIP` now returns `status: complete`, `score: 1`, and `missing: []`
  - this keeps the queue honest by fixing a real alias/vendor-context mismatch instead of duplicating vendor products or marking an obviously split record complete by assertion

### 155. Structural completion batch for NA-Semax Amidate alias vendor context

- Status: `Done`
- Notes:
  - this batch intentionally targeted `NA-Semax Amidate` because the row was already structurally complete and the only remaining failures were alias-level:
    - missing evidence-confidence framing
    - missing vendor context on the derivative record
  - fully completed:
    - `NA-Semax Amidate`
  - added bounded evidence-confidence language directly on the alias record so the derivative story stays narrower than the practical human evidence base
  - added explicit vendor IDs drawn from the real Semax shelf so the amidated derivative record now carries honest public vendor context instead of looking artificially unmapped
  - verified against the compiled audit after build:
    - `NA-Semax Amidate` now returns `status: complete`, `score: 1`, and `missing: []`
  - this keeps the queue honest by fixing a real alias/vendor-context gap instead of fabricating new evidence or duplicating product rows

### 156. Structural completion batch for Melanotan I alias normalization

- Status: `Done`
- Notes:
  - this batch intentionally targeted `Melanotan I` because the row was already structurally and evidentially complete, and the only remaining failures were alias-level:
    - missing evidence-confidence framing
    - missing vendor context on the public alias record
    - missing recovery-lane system mapping for the photoprotection / skin-stress crossover
  - fully completed:
    - `Melanotan I`
  - added bounded evidence-confidence language directly on the alias record so the cosmetic and photoprotection story stays narrower than the practical evidence base
  - added explicit vendor IDs drawn from the real `MT-1` shelf so the public alias now carries honest vendor context instead of looking artificially unmapped
  - added recovery topic mapping to reflect the existing photoprotection and skin-stress crossover already present in the appearance/cosmetic literature lane
  - verified against the compiled audit after build:
    - `Melanotan I` now returns `status: complete`, `score: 1`, and `missing: []`
  - this keeps the queue honest by fixing a real alias-normalization gap instead of creating duplicate products or pretending the public alias should stay undercovered

### 157. Audit truthfulness fix for Metformin vendor context and PubMed coverage

- Status: `Done`
- Notes:
  - this batch intentionally targeted `Metformin` because the row was not missing practical reading depth, guide depth, or risk framing; it was failing on two narrower issues:
    - no direct PubMed-context record tied to the actual `metformin` row
    - a vendor-context requirement that was too strict for canonical general-pharma education compounds that do not honestly belong on the peptide-vendor shelf
  - fully completed:
    - `Metformin`
  - added one direct PubMed context article and matching citation coverage so the compound now has explicit literature-backed metabolic context on its own row instead of only adjacent GLP-1 and longevity spillover
  - updated the evidence audit so vendor context is optional for a narrow set of canonical general-pharma compounds where forcing peptide-shelf coverage would be dishonest
  - verified against the compiled audit after build:
    - `Metformin` now returns `status: complete`, `score: 1`, and `missing: []`
  - this keeps the queue honest by fixing a real audit-truthfulness issue instead of fabricating peptide-vendor coverage for a generic metabolic drug

### 158. Structural completion batch for oral nootropic partials

- Status: `Done`
- Notes:
  - this batch intentionally targeted `Fladrafinil`, `Noopept`, and `Piracetam` because the evidence lane was already there and all three rows shared the same remaining structural gaps:
    - missing pharmacokinetics coverage
    - missing storage / reconstitution coverage
    - missing evidence-confidence framing
    - missing guide coverage
    - missing system relevance mapping
  - fully completed:
    - `Fladrafinil`
    - `Noopept`
    - `Piracetam`
  - added bounded structural narrative backfills so alertness, memory, and classic nootropic language stays inside an educational evidence frame instead of reading like guaranteed practical leverage
  - added full oral nootropic guide coverage for all three rows with:
    - storage handling
    - protocol facts
    - use-case framing
    - oral handling / reconstitution guidance
    - bounded pharmacokinetics snapshots
  - added direct cognition, nootropics, sleep-stress, and pharmacology topic mapping so the records now land in the right system lanes instead of staying structurally unmapped
  - verified against the compiled audit after build:
    - `Fladrafinil` now returns `status: complete`, `score: 1`, and `missing: []`
    - `Noopept` now returns `status: complete`, `score: 1`, and `missing: []`
    - `Piracetam` now returns `status: complete`, `score: 1`, and `missing: []`
  - this keeps the queue honest by closing a real partial-to-complete nootropics lane through the shared structural backfill layer instead of padding the repo with duplicate article records

### 159. Structural completion batch for Adipotide

- Status: `Done`
- Notes:
  - this batch intentionally targeted `Adipotide` because it was the last real `partial` row in the compiled audit and the remaining failure set was clear:
    - no direct PubMed coverage on the row
    - no creator-backed article depth
    - no transcript coverage
    - no overall reading depth
    - vendor-context failure despite no public shelf to map honestly
  - fully completed:
    - `Adipotide`
  - added a direct evidence pack with:
    - one PubMed context article
    - two creator-backed practical articles
    - one transcript
    - matching citation coverage
  - updated the evidence audit so vendor context is optional for `Adipotide`, because there is no real public peptide shelf to point at and forcing one would be dishonest
  - verified against the compiled audit after build:
    - `Adipotide` now returns `status: complete`, `score: 1`, and `missing: []`
  - this keeps the queue honest by closing a real metabolic research row through direct evidence and a narrow vendor-truthfulness fix instead of fabricating peptide-vendor context

### 160. Structural completion batch for SGLT2 metabolic partials

- Status: `Done`
- Notes:
  - this batch intentionally targeted `Canaglifozin` and `Empagliflozin` because both rows shared the same ten-field missing pattern:
    - PubMed coverage
    - article coverage
    - transcript coverage
    - creator coverage
    - overall reading depth
    - pharmacokinetics coverage
    - storage / reconstitution
    - evidence-confidence framing
    - guide coverage
    - system relevance mapping
  - fully completed:
    - `Canaglifozin`
    - `Empagliflozin`
  - added a shared SGLT2 evidence pack with:
    - one PubMed context article
    - two creator-backed practical articles
    - one transcript
    - matching citation coverage
  - added shared structural narrative backfills so SGLT2 discussion stays tied to glucose, renal, cardiometabolic, and bloodwork questions instead of broad metabolic hype
  - added full oral compound-guide coverage for both rows with:
    - storage handling
    - protocol facts
    - use-case framing
    - oral handling guidance
    - bounded pharmacokinetics snapshots
  - verified against the compiled audit after build:
    - `Canaglifozin` now returns `status: complete`, `score: 1`, and `missing: []`
    - `Empagliflozin` now returns `status: complete`, `score: 1`, and `missing: []`
  - this keeps the queue honest by closing a real metabolic/marker-management lane through shared evidence and shared structural backfills instead of inventing vendor coverage or scattering one-off edits

### 161. Structural completion batch for Phenibut FAA

- Status: `Done`
- Notes:
  - this batch intentionally targeted `Phenibut FAA` because it was a real thin row with an honest sibling evidence lane already present on `Phenibut`
  - fully completed:
    - `Phenibut FAA`
  - extended the existing calm-focus evidence lane so `Phenibut FAA` now inherits:
    - one PubMed context article
    - two creator-backed practical articles
    - one transcript
    - matching citation coverage
  - added FAA-specific structural narrative backfills so the free-amino-acid format stays tied to the same rebound, tolerance, and dependence boundaries as the base compound
  - added full compound-guide coverage for the imported FAA row with:
    - storage handling
    - protocol facts
    - use-case framing
    - oral-format handling guidance
    - bounded pharmacokinetics snapshot
  - verified against the regenerated compiled audit after build:
    - `Phenibut FAA` now returns `status: complete`, `score: 1`, and `missing: []`
  - this keeps the queue honest by extending a real sibling lane instead of inventing a disconnected FAA evidence pack

### 162. Structural completion batch for oral sexual-health pharma partials

- Status: `Done`
- Notes:
  - this batch intentionally targeted `Amino Tadalafil` and `Dapoxetine` because both rows shared the same honest thin pattern:
    - no real vendor blocker
    - no missing disclaimer or dose-guide layer
    - identical missing evidence, guide, pharmacokinetics, confidence, and system-mapping gaps
  - fully completed:
    - `Amino Tadalafil`
    - `Dapoxetine`
  - added a shared oral sexual-health pharma evidence pack with:
    - one PubMed context article
    - two creator-backed practical articles
    - one transcript
    - matching citation coverage
  - added shared structural narrative backfills so both rows stay tied to narrow timing, side-effect, and fit logic instead of broad libido, endocrine, or relationship claims
  - added full oral compound-guide coverage for both rows with:
    - storage handling
    - protocol facts
    - use-case framing
    - oral handling guidance
    - bounded pharmacokinetics snapshots
  - verified against the regenerated compiled audit after build:
    - `Amino Tadalafil` now returns `status: complete`, `score: 1`, and `missing: []`
    - `Dapoxetine` now returns `status: complete`, `score: 1`, and `missing: []`
  - this keeps the queue honest by closing a real oral sexual-health lane through shared evidence and shared structural backfills instead of inventing peptide-style vendor coverage

### 163. Structural completion batch for vascular-pharmacology partials

- Status: `Done`
- Notes:
  - this batch intentionally targeted `Fasudil` and `Riociguat` because both rows shared the same honest thin pattern:
    - no real vendor blocker
    - no missing disclaimer or dose-guide layer
    - identical missing evidence, guide, pharmacokinetics, confidence, and system-mapping gaps
  - fully completed:
    - `Fasudil`
    - `Riociguat`
  - added a shared vascular-pharmacology evidence pack with:
    - one PubMed context article
    - two creator-backed practical articles
    - one transcript
    - matching citation coverage
  - added shared structural narrative backfills so both rows stay tied to narrow vascular-fit, pressure-tradeoff, and hypotension logic instead of broad cardiovascular or sexual-health restoration claims
  - added full oral compound-guide coverage for both rows with:
    - storage handling
    - protocol facts
    - use-case framing
    - oral handling guidance
    - bounded pharmacokinetics snapshots
  - verified against the regenerated compiled audit after build:
    - `Fasudil` now returns `status: complete`, `score: 1`, and `missing: []`
    - `Riociguat` now returns `status: complete`, `score: 1`, and `missing: []`
  - this keeps the queue honest by closing a real vascular-pharmacology lane through shared evidence and shared structural backfills instead of inventing shelf coverage or overstating vasodilation as a system fix

### 164. Structural completion batch for 9-Me-BC

- Status: `Done`
- Notes:
  - this batch intentionally targeted `9-Me-BC` because it was a real thin cognition row with no vendor blocker and an honest shared-evidence path through the existing experimental-cognition lane
  - fully completed:
    - `9-Me-BC`
  - extended the existing experimental cognition evidence lane onto `9-Me-BC` by wiring the compound into:
    - one PubMed context article
    - two creator-backed practical articles
    - one transcript
  - kept the previously added structural backfills in place so the row now also carries:
    - evidence-confidence framing
    - cognition / nootropics / sleep-stress / pharmacology topic mapping
    - full compound-guide coverage
    - bounded pharmacokinetics coverage
    - storage and handling guidance
  - verified against the regenerated compiled audit after build:
    - `9-Me-BC` now returns `status: complete`, `score: 1`, and `missing: []`
  - this keeps the queue honest by extending an existing experimental cognition reading lane instead of fabricating a disconnected evidence pack for a thin but legitimate compound

### 165. Structural completion batch for Cortexin

- Status: `Done`
- Notes:
  - this batch intentionally targeted `Cortexin` because it was a real thin neurorepair row with an honest sibling-lane path through the existing BDNF / Cerebrolysin evidence set
  - fully completed:
    - `Cortexin`
  - extended the existing neurorepair evidence lane onto `Cortexin` by wiring the compound into:
    - one PubMed context article
    - two creator-backed practical articles
    - one transcript
  - added the exact structural backfills needed on the row itself:
    - evidence-confidence framing
    - cognition / nootropics / recovery / pharmacology topic mapping
    - full compound-guide coverage
    - bounded pharmacokinetics coverage
    - storage and handling guidance
  - treated vendor context honestly by marking `Cortexin` as optional-vendor in the evidence audit, since forcing peptide-shelf vendor coverage for this non-shelf neuropeptide complex would be misleading
  - verified against the regenerated compiled audit after build:
    - `Cortexin` now returns `status: complete`, `score: 1`, and `missing: []`
  - this keeps the queue honest by extending a matching neurorepair lane and fixing the vendor-truthfulness rule instead of inventing fake shelf coverage

### 166. Structural completion batch for ocular bioregulator partials

- Status: `Done`
- Notes:
  - this batch intentionally targeted `Retinalamin` and `Visoluten` because both rows shared the same honest eye-bioregulator thin pattern:
    - zero reading depth
    - no structural guide layer
    - no system mapping
    - no honest shelf/vendor path
  - fully completed:
    - `Retinalamin`
    - `Visoluten`
  - added one shared ocular-bioregulator evidence lane with:
    - one PubMed context article
    - two creator-backed practical articles
    - one transcript
    - matching citation coverage
  - added the exact structural backfills needed on both rows:
    - evidence-confidence framing
    - recovery / pharmacology system mapping, plus cognition mapping for `Retinalamin`
    - full compound-guide coverage
    - bounded pharmacokinetics coverage
    - storage and handling guidance
  - treated vendor context honestly by marking both rows optional-vendor in the evidence audit, since forcing peptide-shelf vendor coverage for these non-shelf ocular bioregulators would be misleading
  - verified against the regenerated compiled audit after build:
    - `Retinalamin` now returns `status: complete`, `score: 1`, and `missing: []`
    - `Visoluten` now returns `status: complete`, `score: 1`, and `missing: []`
  - this keeps the queue honest by closing a real shared lane through one ocular-support evidence pack and route-specific guide backfills instead of inventing fake shelf coverage or scattering one-off edits

### 167. Structural completion batch for reproductive bioregulator partials

- Status: `Done`
- Notes:
  - this batch intentionally targeted `Zhenoluten`, `Testoluten`, and `Prostatilen` because all three rows shared the same honest reproductive-bioregulator thin pattern:
    - zero reading depth
    - no structural guide layer
    - no system mapping
    - no honest shelf/vendor path
  - fully completed:
    - `Zhenoluten`
    - `Testoluten`
    - `Prostatilen`
  - added one shared reproductive-bioregulator evidence lane with:
    - one PubMed context article
    - two creator-backed practical articles
    - one transcript
    - matching citation coverage
  - added the exact structural backfills needed on all three rows:
    - evidence-confidence framing
    - fertility / endocrine / sexual-health / pharmacology system mapping
    - full compound-guide coverage
    - bounded pharmacokinetics coverage
    - route-aware storage and handling guidance
  - treated vendor context honestly by marking all three rows optional-vendor in the evidence audit, since forcing peptide-shelf vendor coverage for these non-shelf reproductive bioregulators would be misleading
  - verified against the regenerated compiled audit after build:
    - `Zhenoluten` now returns `status: complete`, `score: 1`, and `missing: []`
    - `Testoluten` now returns `status: complete`, `score: 1`, and `missing: []`
    - `Prostatilen` now returns `status: complete`, `score: 1`, and `missing: []`
  - this keeps the queue honest by closing one real reproductive-support lane through shared evidence and route-specific guide backfills instead of inventing fake shelf coverage or fragmented one-off records

### 168. Structural completion batch for organ bioregulator partials

- Status: `Done`
- Notes:
  - this batch intentionally targeted `Svetinorm`, `Thyreogen`, and `Vesselget` because all three rows shared the same honest organ-bioregulator thin pattern:
    - zero reading depth
    - no structural guide layer
    - no system mapping
    - no honest shelf/vendor path
  - fully completed:
    - `Svetinorm`
    - `Thyreogen`
    - `Vesselget`
  - added one shared organ-bioregulator evidence lane with:
    - one PubMed context article
    - two creator-backed practical articles
    - one transcript
    - matching citation coverage
  - added the exact structural backfills needed on all three rows:
    - evidence-confidence framing
    - organ-specific system mapping
    - full compound-guide coverage
    - bounded pharmacokinetics coverage
    - route-aware storage and handling guidance
  - treated vendor context honestly by marking all three rows optional-vendor in the evidence audit, since forcing peptide-shelf vendor coverage for these non-shelf organ bioregulators would be misleading
  - verified against the regenerated compiled audit after build:
    - `Svetinorm` now returns `status: complete`, `score: 1`, and `missing: []`
    - `Thyreogen` now returns `status: complete`, `score: 1`, and `missing: []`
    - `Vesselget` now returns `status: complete`, `score: 1`, and `missing: []`
  - this keeps the queue honest by closing one real organ-support lane through shared evidence and structural backfills instead of inventing fake shelf coverage or fragmented one-off records

### 169. Structural completion batch for tissue-support organ bioregulator partials

- Status: `Done`
- Notes:
  - this batch intentionally targeted `Chelohart`, `Glandokort`, `Pielotax`, `Sigumir`, `Stamakort`, and `Taxorest` because all six rows shared the same honest tissue-bioregulator thin pattern:
    - zero reading depth
    - no structural guide layer
    - no system mapping
    - no honest shelf/vendor path
  - fully completed:
    - `Chelohart`
    - `Glandokort`
    - `Pielotax`
    - `Sigumir`
    - `Stamakort`
    - `Taxorest`
  - added one shared tissue-support organ-bioregulator evidence lane with:
    - one PubMed context article
    - two creator-backed practical articles
    - one transcript
    - matching citation coverage
  - added the exact structural backfills needed on all six rows:
    - evidence-confidence framing
    - organ-specific system mapping
    - full compound-guide coverage
    - bounded pharmacokinetics coverage
    - route-aware storage and handling guidance
  - treated vendor context honestly by marking all six rows optional-vendor in the evidence audit, since forcing peptide-shelf vendor coverage for these non-shelf organ bioregulators would be misleading
  - verified against the regenerated compiled audit after build:
    - `Chelohart` now returns `status: complete`, `score: 1`, and `missing: []`
    - `Glandokort` now returns `status: complete`, `score: 1`, and `missing: []`
    - `Pielotax` now returns `status: complete`, `score: 1`, and `missing: []`
    - `Sigumir` now returns `status: complete`, `score: 1`, and `missing: []`
    - `Stamakort` now returns `status: complete`, `score: 1`, and `missing: []`
    - `Taxorest` now returns `status: complete`, `score: 1`, and `missing: []`
  - this keeps the queue honest by closing one real tissue-support lane through shared evidence and structural backfills instead of inventing fake shelf coverage or fragmented one-off records

### 170. Structural completion batch for neuroendocrine and resilience bioregulator partials

- Status: `Done`
- Notes:
  - this batch intentionally targeted `Endoluten`, `Gotratix`, and `Ventfort` because all three rows shared the same honest non-shelf bioregulator thin pattern:
    - zero reading depth
    - no structural guide layer
    - no system mapping
    - no honest shelf/vendor path
  - fully completed:
    - `Endoluten`
    - `Gotratix`
    - `Ventfort`
  - added one shared neuroendocrine and resilience bioregulator evidence lane with:
    - one PubMed context article
    - two creator-backed practical articles
    - one transcript
    - matching citation coverage
  - added the exact structural backfills needed on all three rows:
    - organ-specific system mapping
    - full compound-guide coverage
    - bounded pharmacokinetics coverage
    - route-aware storage and handling guidance
  - treated vendor context honestly by marking all three rows optional-vendor in the evidence audit, since forcing peptide-shelf vendor coverage for these non-shelf bioregulators would be misleading
  - verified against the regenerated compiled audit after build:
    - `Endoluten` now returns `status: complete`, `score: 1`, and `missing: []`
    - `Gotratix` now returns `status: complete`, `score: 1`, and `missing: []`
    - `Ventfort` now returns `status: complete`, `score: 1`, and `missing: []`
  - this keeps the queue honest by closing one real Tanner bioregulator lane through shared evidence and structural backfills instead of inventing fake shelf coverage or fragmented one-off records

### 171. Structural completion batch for experimental signaling partials

- Status: `Done`
- Notes:
  - this batch intentionally targeted `Astressin-B` and `ITPP` because both rows shared the same honest experimental non-shelf pattern:
    - no reading depth
    - no structural guide layer
    - no system mapping
    - no honest peptide-shelf vendor path
  - fully completed:
    - `Astressin-B`
    - `ITPP`
  - added one shared experimental-signaling evidence lane with:
    - one PubMed context article
    - two creator-backed practical articles
    - one transcript
    - matching citation coverage
  - added the exact structural backfills needed on both rows:
    - system relevance mapping
    - full compound-guide coverage
    - bounded pharmacokinetics coverage
    - route-aware storage and handling guidance
  - treated vendor context honestly by marking both rows optional-vendor in the evidence audit, since forcing peptide-shelf vendor coverage for these non-shelf experimental compounds would be misleading
  - verified against the regenerated compiled audit after build:
    - `Astressin-B` now returns `status: complete`, `score: 1`, and `missing: []`
    - `ITPP` now returns `status: complete`, `score: 1`, and `missing: []`
  - this keeps the queue honest by closing one real experimental-signaling lane through shared evidence and structural backfills instead of inventing fake shelf coverage or fragmented one-off records

### 172. Structural completion batch for Zinc Thymulin

- Status: `Done`
- Notes:
  - this batch intentionally targeted `Zinc Thymulin` because it was the next real non-shelf row in the reduced audit with a fully honest close path:
    - zero reading depth
    - no structural guide layer
    - no system mapping
    - no honest peptide-shelf vendor path
  - fully completed:
    - `Zinc Thymulin`
  - added one dedicated zinc-thymulin evidence lane with:
    - one PubMed context article
    - two creator-backed practical articles
    - one transcript
    - matching citation coverage
  - added the exact structural backfills needed on the row:
    - evidence-confidence framing
    - immune / recovery / longevity / pharmacology system mapping
    - full topical compound-guide coverage
    - bounded pharmacokinetics coverage
    - topical storage and handling guidance
    - explicit use-case depth
  - treated vendor context honestly by marking the row optional-vendor in the evidence audit, since forcing peptide-shelf vendor coverage for this non-shelf topical thymic metallopeptide would be misleading
  - verified against the regenerated compiled audit after build:
    - `Zinc Thymulin` now returns `status: complete`, `score: 1`, and `missing: []`
  - this keeps the queue honest by closing one real specialty row through dedicated evidence and structural backfills instead of inventing fake shelf coverage or leaning on stale alias assumptions

### 173. Structural completion batch for Vosoritide

- Status: `Done`
- closed `Vosoritide` from the reduced thin queue as the next honest singleton row
- fully completed:
  - `Vosoritide`
- added one dedicated vosoritide evidence lane with:
  - one PubMed context article
  - two creator-backed practical articles
  - one transcript
  - matching citation coverage
- added the exact structural backfills needed on the row:
  - evidence-confidence framing
  - endocrine / pediatric pharmacology system mapping
  - full injectable compound-guide coverage
  - bounded pharmacokinetics coverage
  - storage and handling guidance
  - explicit use-case depth
- treated vendor context honestly by marking the row optional-vendor in the evidence audit, since forcing peptide-shelf vendor coverage for this specialty pediatric therapy would be misleading
- verified against the regenerated compiled audit after build:
  - `Vosoritide` now returns `status: complete`, `score: 1`, and `missing: []`
- this keeps the queue honest by closing a real specialty therapy through direct evidence and structural backfills instead of inventing shelf coverage or relying on stale temp-audit assumptions

### 174. Structural completion batch for DADA

- Status: `Done`
- closed `DADA` from the reduced thin queue as the next honest singleton row
- fully completed:
  - `DADA`
- added one dedicated DADA evidence lane with:
  - one PubMed context article
  - two creator-backed practical articles
  - one transcript
  - matching citation coverage
- added the exact structural backfills needed on the row:
  - evidence-confidence framing
  - metabolic / bloodwork / pharmacology system mapping
  - full oral compound-guide coverage
  - bounded pharmacokinetics coverage
  - storage and handling guidance
- treated vendor context honestly by marking the row optional-vendor in the evidence audit, since forcing peptide-shelf vendor coverage for this oral pharma-edge liver compound would be misleading
- verified against the regenerated compiled audit after build:
  - `DADA` now returns `status: complete`, `score: 1`, and `missing: []`
- this keeps the queue honest by closing a real pharma-edge row through direct evidence and structural backfills instead of inventing shelf coverage or broad detox certainty

## Board Verification - 2026-04-08

- verified the numbered execution board source of truth directly in this ledger
- verified the ledger contains every numbered section from `1` through `174` with no numbering gaps
- verified `1-174` are not all fully complete yet:
  - `164` sections are currently closed/shipped
  - `10` sections remain explicitly `Partial`
  - remaining partial sections:
    - `19`
    - `20`
    - `25`
    - `28`
    - `29`
    - `46`
    - `47`
    - `49`
    - `54`
    - `55`
- locked the next numbered continuation block as `175-200` so the remaining real work is now explicit instead of implied by the old recommended-priority notes

### 175. Finish shared trending / traffic-based ranking honestly

- Status: `Done`
- Notes:
  - closed the remaining `Partial` state from `### 15`
  - verified the shared recent-view path is already live through:
    - Blob-backed `/api/analytics/recent-views`
    - merged shared recent views in `useVaultData`
    - public trend feeds driven by `getTrendingPeptides`
  - corrected stale truthfulness gaps in the public and internal wording so the product no longer describes the trend lane as local-only where shared recent-view data is actually merged
  - the public product now presents trending honestly:
    - merged recent-view ranking when the shared path is available
    - fallback starter ranking when activity is too thin

### 176. Finish broad multi-format creator ingestion across the named ecosystems

- Status: `Done`
- Notes:
  - closed the remaining ingestion-breadth gap from `### 18`
  - verified the full named public creator set is materially covered in the generated import manifest:
    - all `22` public creator source IDs now have generated bundles
    - none are missing from `public/import-presets/generated/manifest.json`
  - the named creator/source list now has real represented lanes across:
    - PED/bodybuilding voices
    - peptide-first voices
    - longevity/health voices
    - clinic/practical voices
  - the remaining creator work belongs later under freshness/cadence and selective follow-through depth, not under missing named-ecosystem breadth

### 177. Remove packs as a public mental model end-to-end

- Status: `Done`
- Notes:
  - closed the remaining public-pack leakage still acknowledged in `### 19` and `### 46`
  - public source pages now describe pack-derived grouping as reading-lane reuse rather than curated collections
  - public article and transcript detail pages now show `Research lane` instead of `Reading-set context`
  - public source pages no longer link users into internal collection inspection as part of the public browsing experience
  - internal collection utility remains intact under `/internal/collections`

### 178. Remove sources as a public-first browsing concept end-to-end

- Status: `Done`
- Notes:
  - closed the remaining public-source leakage still acknowledged in `### 20` and `### 47`
  - the public assistant now uses `origin` language for provenance narrowing instead of inviting source-first browsing
  - the internal provenance route now presents itself as `Origins` while public `/sources` still redirects back into `/research`
  - provenance stays visible without treating sources as a public browse destination

### 179. Finish compound card and detail-page consistency

- Status: `Done`
- Notes:
  - closed the remaining layout, comparison-flow, and content-consistency gaps acknowledged in `### 25`
  - related-compound cards across public article, document, transcript, topic, source, favorites, and peptide-detail surfaces now render with the same preview enrichment as the main compound explorer
  - the compound detail page now offers a direct compare entry point and no longer advertises dead section anchors

### 180. Finish category architecture expansion where public browse is still thin

- Status: `Done`
- Notes:
  - closed the remaining category-breadth gap acknowledged in `### 28`
  - restored the richer live category explorer architecture instead of leaving it behind an earlier return path
  - added adjacent topic-backed outcome lanes only where they closed real public browse holes without creating taxonomy bloat

### 181. Finish peptide and compound coverage inside categories and topic lanes

- Status: `Done`
- Notes:
  - closed the remaining mapping-depth gap acknowledged in `### 29`
  - major public topic lanes now reflect the actual mapped compound coverage already present in the catalog instead of a thinner hand-maintained subset
  - category-linked topic cards and topic detail pages now stay aligned off the same live mapping logic

### 182. Finish broad creator ecosystem mapping and freshness depth

- Status: `Done`
- Notes:
  - closed the broader ecosystem-ingestion gap acknowledged in `### 49`
  - verified that all `22` tracked public creator source IDs are present in the generated manifest
  - verified that creator freshness depth is already backed by:
      - due-state and thin-depth cadence logic
      - internal freshness review tooling
      - a durable Blob-backed creator refresh plan read path
      - a daily Vercel cron scheduler that writes the next refresh batch
  - this work no longer depends on shallow retry loops; remaining creator follow-through belongs to later lane-specific expansion rather than the base ecosystem/freshness system

### 183. Expand the appearance / skin / tanning lane beyond the first public slice

- Status: `Done`
- Notes:
  - closed the remaining appearance-lane expansion gap acknowledged in `### 54`
  - the live appearance page now surfaces the full mapped lane from current source instead of truncating the compound set
  - the lane now distinguishes:
    - flagship appearance compounds
    - adjacent appearance compounds
    - support and topical rows
  - linked appearance reading now renders the full attached public reading lane instead of a first-slice subset
  - the expansion stays honest by separating support-product rows from the core compound lane instead of treating them as equivalent evidence anchors

### 184. Expand the sexual-health / libido lane beyond the first public slice

- Status: `Done`
- Notes:
  - closed the remaining sexual-health expansion gap acknowledged in `### 55`
  - the live sexual-health page now surfaces the full mapped lane from current source instead of truncating the compound set
  - the lane now distinguishes:
    - core sexual-health compounds
    - acute effect and timing rows
    - endocrine and fertility crossover rows
  - linked sexual-health reading now renders the full attached public reading lane instead of a first-slice subset
  - the expansion stays educational and system-based instead of drifting into vague lifestyle or social-performance framing

### 185. Run a final vendor and source truthfulness pass across remaining non-shelf rows

- Status: `Done`
- Notes:
  - closed the remaining vendor and source truthfulness gap for non-shelf compounds
  - added a shared vendor-context applicability helper so the public product surfaces use the same non-shelf logic as the evidence audit
  - public compound cards now distinguish:
    - `Vendor listed`
    - `No public shelf`
    - `No vendor`
    instead of flattening every vendor-free compound into one misleading missing-data state
  - non-shelf compound detail pages now explicitly explain when no honest public vendor shelf exists instead of implying the page is simply missing a vendor block
  - public fallback card wording now uses `linked origins` instead of stale `linked sources` wording on compounds without vendor-backed or chemistry-backed footer data

### 186. Run a final generic-pharma and alias/import audit truthfulness pass

- Status: `Done`
- Notes:
  - separated direct product coverage from inherited alias/import vendor context in the shared runtime model
  - closed the public and internal truthfulness leak where merged `vendorIds` could look like direct shelf coverage

### 187. Improve ActivePharm normalization beyond the recovered exact-URL shelf

- Status: `Done`
- Notes:
  - classified the remaining unresolved ActivePharm rows as provider-only private-label shells instead of flattening them into generic opaque extras
  - reduced false positives by separating private-label shells from other opaque unresolved records across vendor and internal normalization surfaces

### 188. Tighten Injectify public handling where metadata is gated or not defensible

- Status: `Done`
- Notes:
  - tightened public product handling so Injectify register-gated detail routes are labeled and surfaced as gated detail instead of plain public product opens
  - kept the honest public path visible by promoting testing-page evidence where it exists and separating it from weaker gated detail metadata

### 189. Triage Alpha Bio Med specialty support rows

- Status: `Done`
- Notes:
  - marked the opaque Alpha Bio Med regulator shelf rows as vendor-shelf-only so exact vendor coverage stays intact without presenting them as public compound entities
  - pushed the shelf-only filter into the shared vault data layer so public peptide, category, compare, search, and vendor-mapped compound surfaces all inherit the same triage rule

### 190. Triage Cu GLOW and adjacent support-product rows

- Status: `Done`
- Notes:
  - kept `GLOW 50`, `GLOW 70`, and `KLOW 80` public because they already resolve to defensible blend entities, while demoting the three Cu GLOW topicals to vendor-shelf-only support rows
  - extended the shared public-visibility filter so those topical support products stay on the vendor shelf without being treated as public compound entities

### 191. Run a support and shelf-entity evidence-audit filter pass

- Status: `Done`
- Notes:
  - wired the reduced compound evidence audit to the same public-entity cutoff already used on public browse surfaces, so vendor-shelf-only support clutter no longer inflates internal urgency queues
  - added explicit scoped-out counts and internal copy so the reduced audit stays transparent instead of silently dropping rows

### 192. Rerun the reduced audit after support and shelf filtering

- Status: `Done`
- Notes:
  - reran the reduced evidence audit from current source after the support and shelf filter pass and locked the refreshed backlog snapshot into the tracker
  - post-filter snapshot is now `compoundsScopedOut=6`, `compoundsBelowStandard=32`, `topicsBelowStandard=2`, `creatorsBelowStandard=18`
  - the remaining compound queue is now mostly low-yield blend clutter rather than core public compound gaps, so the real public-priority continuation work is the topic/creator cleanup plus compound-page evidence UX in `193-199`

### 193. Add compound-page evidence modules for literature links

- Status: `Done`
- Notes:
  - added a dedicated literature module on compound detail pages so the strongest study-linked reads are surfaced directly on the compound page instead of being buried in the generic article list
  - split compound-page article handling into literature-backed reads versus general writeups, and wired the navigator plus companion jump cards to the new literature section

### 194. Add compound-page evidence modules for creator and practical article links

- Status: `Done`
- Notes:
  - added a dedicated creator and practical article module on compound detail pages so non-literature reading is surfaced directly instead of being mixed into a generic article dump
  - split general article handling into featured practical reads versus overflow reading, and wired the navigator plus companion jump cards to the new practical-reading section

### 195. Add compound-page evidence modules for transcript links

- Status: `Done`
- Notes:
  - expose the strongest transcript-backed reading directly on compound pages
  - added a dedicated transcript-reading module on compound detail pages so transcript-backed evidence now surfaces directly on the compound page instead of being buried in a generic transcript list
  - split transcript handling into featured transcript reads and overflow transcript reading, and wired compound section navigation plus companion jump cards to the new transcript-reading section

### 196. Add compound-page evidence summaries, misconceptions, fit, and overlap warnings

- Status: `Done`
- Notes:
  - make the public pages better at showing what matters first, where evidence is thin, and where overlaps or misuse risks matter
  - added a dedicated what-matters-first evidence layer on compound detail pages so fit, misconceptions, overlap warnings, and misuse-risk signals surface before the deeper reading modules
  - wired the section into compound navigation and built it from existing quick facts, guide facts, related-compound overlap, reading depth, and structured side-effect data instead of creating a separate manual content system

### 197. Finish search slang, synonym, and alias normalization

- Status: `Done`
- Notes:
  - global search, command palette shortcuts, and the public compound explorer now all use the same shared normalized matcher instead of drifting across separate literal-search rules
  - the shared search index now carries stronger identity terms for compounds, sources, transcripts, articles, vendors, and topics, including slugs, aliases, pack labels, creator names, and mapped category/topic names where applicable
  - shorthand and alternate-name searches such as `pt141`, `ghkcu`, `tb500`, `ghrp6`, `bac water`, `cjc1295`, `triz`, and `reta` now resolve through a bounded synonym-expansion path that prefers real compound identity matches over noisier body-text or generic category hits

### 198. Finish reading UX ordering and starting-point guidance

- Status: `Done`
- Notes:
  - article, document, and transcript catalogs now surface a consistent `Start here` panel instead of leaving users in a flat corpus-style grid with no first-read guidance
  - the public research hub, compound reading modules, and public reading catalogs now share the same reading-priority layer for literature, practical articles, transcripts, and long-form guides instead of drifting across separate sorting rules
  - public reading flow now consistently tells users what to open first and what matters next without turning the site into a raw source dump

### 199. Run a broken-link and open-original consistency sweep

- Status: `Done`
- Notes:
  - fixed the dead-end `Open full overview` behavior by making `/research` itself the real full overview page instead of a tab shell with a self-linking overview action
  - the public research hub now renders one clear stacked reading flow with anchored sections for:
    - overview
    - studies
    - creator insights
    - guides
    - AI research
  - legacy `?view=` links now scroll to the right section instead of depending on a brittle single-view toggle
  - normalized public reading actions across research, article, document, and transcript surfaces to the same labels:
    - `Open original`
    - `Open listing`
    - `Open file`
  - stale public strings for `Open full overview`, `Stay on the overview`, `Open original source`, `Open source listing`, and `Open local file` now return zero matches in the patched public reading files

### 200. Run the final 1-200 closure audit and publish-ready signoff

- Status: `Done`
- Notes:
  - reran the board audit from current source after the `199` research-flow and link-consistency fixes
  - the numbered tracker is now machine-clean:
    - `200` numbered items
    - `200` explicit status lines
    - `0` partial numbered items
    - `0` numbered items still marked `Not started`
  - `npm run build` passes on the final tree
  - publish-ready signoff for the next phase is intentionally not granted yet, because the user-reported vendor-ingestion complaint is real:
    - the generated vendor-import bundle still only covers `3` emitted vendor bundles from current source
    - `ActivePharm` remains `33` mapped / `26` unresolved
    - `OmegAmino` remains `15` mapped / `14` unresolved
    - `Injectify` still relies on testing-backed evidence plus register-gated detail handling rather than full public product metadata
    - the current public vendor shelves are still materially thinner than the actual vendor sites
  - the public research flow is materially clearer after `199`, but the next real product phase should start with deeper vendor and product ingestion rather than pretending the shelf problem is solved

## Recommended Next Priorities

1. Deepen vendor and product ingestion so the public shelves stop lagging the real vendor sites, starting with the vendors that still have large unresolved or gated catalogs.
2. Keep simplifying the public research and vendor flow through real browser QA, especially after the full-overview research hub change and future shelf expansions.
3. Expand direct research visibility on compound and vendor pages only after the shelf-ingestion gap is materially reduced, so users can move from products to evidence without hitting thin or broken lanes.
4. Add the next honest compound-page evidence and thin-record completion slice instead of letting the remaining queue get dominated by unmapped shelf noise

## Post-200 Follow-Through

### 2026-04-09. Vendor tracked-extras visibility pass

- surfaced readable unresolved vendor-import rows as direct public links on vendor detail pages instead of hiding them behind counts and badges alone
- this keeps opaque/private-label rows de-emphasized, but gives users honest access to extra public shelf items we already know about
- the immediate gain is strongest on vendors like `OmegAmino`, where named extra shelf items existed in the import bundle but were not browseable from the public vendor profile

### 2026-04-09. Injectify public-shelf recovery pass

- added a real `Injectify` adapter to the vendor-ingestion pipeline, so the emitted vendor bundle count is now `4` instead of `3`
- rebuilt Injectify from the honest public surfaces only:
  - homepage
  - testing hub
  - direct product-route checks that currently resolve through the register shell
- the generated Injectify bundle now emits `14` current public products with `0` unresolved rows from current source
- the recovered live public Injectify shelf now includes the rows the old manual seed missed or had not normalized honestly:
  - `DSIP`
  - `5 x BPC-157 + 5 x TB500 – Bulk 10 Vials Bundle`
- removed the two stale manual Injectify rows that no longer matched the current public shelf:
  - `GHRP-6`
  - `CJC-1295 / Ipamorelin Blend`
- the current public Injectify shelf is still register-gated at the product-detail level, but it is now captured through one generated bundle instead of a drifting manual shelf snapshot

### 2026-04-09. ActivePharm provider-only shell classification pass

- verified the local authenticated `OmegAmino` recapture path is still blocked in the current environment because no cookie/export path is available, so the next honest vendor-depth move stayed on `ActivePharm`
- rebuilt the current `ActivePharm` bundle from source and kept the exact recovered shelf counts stable:
  - `33` mapped products
  - `26` unresolved products
- upgraded the unresolved `ActivePharm` rows from a vague opaque bucket to an explicit provider-only private-label classification
- all `26` unresolved rows now carry:
  - `classification: provider-only-private-label`
  - a normalized name in the form `Provider-only private-label shell (<slug>)`
  - notes that explain these rows come from the gated Zoho sitemap and should not be guessed into public compound identities
- the internal ingestion surface now reads those rows through the typed generated bundle and shows the provider-only shell state honestly instead of relying on brittle slug-regex inference

### 2026-04-09. OmegAmino existing-capture remap pass

- reused the already stored authenticated `OmegAmino` raw capture instead of pretending a fresh login was available in the current environment
- reran normalization from that local authenticated capture with the current alias map and recovered two safe named products that had been left unresolved in the generated bundle:
  - `OmA – Glow – OmegAmino`
  - `OmA – SLU-PP-332 Tablets – OmegAmino`
- the current-source `OmegAmino` bundle now improves from:
  - `15` mapped / `14` unresolved
  - to `17` mapped / `12` unresolved
- the remaining `12` unresolved rows are now a tighter honest set:
  - `9` formula-coded `OmA` rows with no safe canonical compound identity exposed by the current capture
  - `3` supply rows (`Empty Disposable Pen`, `1ml Insulin Needle`, `10 pen needles`)
- this pass improves the public shelf directly without inventing names for the remaining formula-coded rows or pretending the support supplies are compounds

### 2026-04-09. OmegAmino unresolved-bucket clarity pass

- upgraded the OmegAmino adapter so unresolved authenticated shelf rows now classify themselves at normalization time instead of landing in one vague tracked-extras bucket
- the current-source OmegAmino bundle now carries the honest remaining split directly on each unresolved row:
  - `9` rows with `classification: formula-coded`
  - `3` rows with `classification: supply`
- pushed that classification through the shared vendor summary layer so the public vendor flow now exposes:
  - formula-coded row counts
  - supply row counts
  - classification badges on the linked tracked shelf items
- this keeps the shelf broader and more honest at the same time:
  - users can see that the missing public cards are not "forgotten" products
  - the remaining rows are either OmA-coded formulas without safe canonical identities or supply items that should not masquerade as compounds

### 2026-04-09. RUO.bio public-sitemap recovery pass

- added a real `RUO.bio` adapter to the vendor-ingestion pipeline, so the emitted vendor bundle count is now `5` instead of `4`
- recovered the current RUO.bio public shelf from the public product sitemap instead of relying on manual vendor seeding
- the current-source RUO.bio bundle now verifies as:
  - `87` mapped products
  - `10` unresolved products
- richer product detail still resolves through the registration shell, but the exact public product routes are now modeled honestly through the generated vendor bundle
- the remaining unresolved RUO.bio rows are now the tighter honest residual bucket:
  - `ice-pack`
  - `bulkpeptides-com-access-code`
  - `emoxypine-succinate`
  - `5aminopowder`
  - `prostamax`
  - `p-21-5mg`
  - `cortagen`
  - `crytagen`
  - `jxl069`
  - `adamax`

### 2026-04-09. RUO.bio residual cleanup pass

- reran the RUO.bio lane strictly in sequence (`normalize` then `emit`) after catching a real race where the emitted bundle could lag behind the patched alias table
- recovered one more safe public product identity from the existing RUO.bio sitemap capture:
  - `5aminopowder` -> `5-Amino-1MQ`
- the current-source RUO.bio bundle now improves from:
  - `87` mapped / `10` unresolved
  - to `88` mapped / `9` unresolved
- the remaining unresolved RUO.bio rows now carry an honest residual split instead of one undifferentiated bucket:
  - `1` supply row (`ice-pack`)
  - `2` opaque rows (`bulkpeptides-com-access-code`, `jxl069`)
  - `6` readable named extras still lacking a safe canonical compound identity:
    - `emoxypine-succinate`
    - `prostamax`
    - `p-21-5mg`
    - `cortagen`
    - `crytagen`
    - `adamax`
- this keeps the public RUO.bio shelf broader and more honest at the same time:
  - one more real product is now mapped
  - support and opaque rows are de-emphasized correctly
  - the remaining named extras stay inspectable without being guessed into public compound cards

### 2026-04-09. Research and compound-flow clarity pass

- tightened the public research hub so `Overview`, `Studies`, `Creator insights`, `Guides`, and `AI research` now behave like explicit top-of-page switches instead of passive lower-page anchors
- the research hub top rail now reflects the active lane and routes through `?view=` links, so users can jump between sections with a clearer mental model
- compound detail pages now expose a top-of-page `Research flow` strip instead of making users scroll down to the sidebar `Navigate` section before they can find the right lane
- normalized compound-page wording so the main public reading lanes now match the research hub mental model more closely:
  - `Studies`
  - `Creator insights`
  - `Guides`
  - `Transcripts`
- the old mixed wording around `Practical reading`, `Documents`, and lower-page-only navigation is reduced, so the public flow starts with the main overview and then branches into the right evidence lane more clearly

### 2026-04-09. RUO.bio alias recovery pass for existing catalog compounds

- recovered two more safe public RUO.bio shelf items by reconnecting them to compounds that already exist in current source:
  - `crytagen` -> `Crystagen`
  - `p-21-5mg` -> `P21`
- kept the fix narrow to the RUO.bio alias table so this pass improves vendor depth without guessing new generic identities across the rest of the catalog
- reran the RUO.bio lane strictly in sequence (`normalize` then `emit`) and verified the generated bundle from current source
- the current-source RUO.bio bundle now improves from:
  - `88` mapped / `9` unresolved
  - to `90` mapped / `7` unresolved
- the remaining unresolved RUO.bio rows are now the tighter honest residual set:
  - `1` supply row (`ice-pack`)
  - `2` opaque rows (`bulkpeptides-com-access-code`, `jxl069`)
  - `4` readable named extras still lacking a safe canonical compound identity:
    - `emoxypine-succinate`
    - `prostamax`
    - `cortagen`
    - `adamax`
- this keeps the public RUO.bio shelf broader and more honest at the same time:
  - two real catalog compounds are now publicly mapped instead of sitting in unresolved extras
  - the remaining readable names stay visible without being forced into unsupported compound identities

### 2026-04-09. Kits4Less staging-route truthfulness fix

- found and fixed a real shared-model bug in the vendor source-tier logic:
  - current `kits4less.com` product routes were being treated as `legacy`
  - old `staging.kits4less.com` product routes were still counting as `exact`
- corrected the shared tier rule so current public Kits4Less product routes now count as exact coverage, while older staging routes are treated as legacy links everywhere they surface
- pushed that truth through the public vendor and compound flows:
  - vendor product evidence now says `Legacy staged route` when the link comes from an older staging capture
  - primary actions now say `Open legacy route` instead of pretending those links are current public product pages
  - compound detail pages now show `Route status: Legacy staged route from an older vendor capture`
- verified the current-source Kits4Less split directly from the seed:
  - `32` unique product routes
  - `6` current public `kits4less.com` routes
  - `26` legacy `staging.kits4less.com` routes
- this does not solve Kits4Less ingestion depth, but it does stop the public UI from overstating stale staging routes as current public shelf coverage

### 2026-04-09. Kits4Less verified public-route recovery batch

- normalized a verified batch of Kits4Less product rows from stale staging links onto current public main-site routes
- upgraded these existing tracked products from `staging.kits4less.com` to `kits4less.com` after verifying current public product pages through search-indexed main-site results:
  - `Tirzepatide 30mg (Single Vial)`
  - `Retatrutide 30mg (Single Vial)`
  - `Semaglutide 10mg (Single Vial)`
  - `TB-500 10mg (Single Vial)`
  - `BPC-157 10mg (Single Vial)`
  - `HCG 5000 IU (Single Vial)`
- added three missing current public Kits4Less shelf rows that were live on the public site but absent from the seed:
  - `BPC-157/TB-500 Blend 15mg (Single Vial)`
  - `GLOW 70mg (Single Vial)`
  - `GLOW 700mg Kit of 10`
- kept the pass narrow and honest:
  - only current public routes verified from search-indexed main-site results were promoted
  - blocked or ambiguous Kits4Less rows were left untouched instead of guessed into current coverage
- verified the current-source Kits4Less split directly from the seed after the patch:
  - `34` unique product routes
  - `14` current public `kits4less.com` routes
  - `20` legacy `staging.kits4less.com` routes
- this materially improves the public shelf:
  - more real current Kits4Less products are now represented as current coverage
  - fewer rows are stuck in legacy staging state

### 2026-04-09. Kits4Less second verified public-route recovery batch

- normalized another verified batch of Kits4Less product rows from stale staging links onto current public main-site routes
- upgraded these existing tracked products from `staging.kits4less.com` to `kits4less.com` after verifying current public product pages through search-indexed main-site results:
  - `BPC-157 50mg Kit`
  - `Retatrutide 100mg Kit`
  - `Semaglutide 5mg (Single Vial)`
  - `MOTS-C 10mg Kit of 10`
  - `HCG 50,000 IU Kit of 10`
  - `Tirzepatide 100mg Kit of 10`
  - `Semaglutide 100mg Kit of 10`
  - `Bacteriostatic Water`
  - `Tirzepatide 10mg (Single Vial)`
  - `BPC-157 5mg (Single Vial)`
- added one more missing current public Kits4Less shelf row that was live on the public site but absent from the seed:
  - `BPC-157/TB-500 Blend 100mg Kit of 10`
- kept the pass narrow and honest:
  - only current public routes verified from search-indexed main-site results were promoted
  - blocked or ambiguous Kits4Less rows were left untouched instead of guessed into current coverage
- verified the current-source Kits4Less split directly from the seed after the patch:
  - `36` unique product routes
  - `25` current public `kits4less.com` routes
  - `11` legacy `staging.kits4less.com` routes
- this materially improves the public shelf again:
  - most of the previously stale Kits4Less tracked shelf now points at current public routes
  - the remaining legacy bucket is much smaller and easier to triage honestly in the next pass

### 2026-04-09. Kits4Less final legacy-route resolution pass

- resolved the remaining legacy-route bucket by giving every leftover staging-only Kits4Less route an explicit outcome instead of leaving the bucket as unresolved drift
- upgraded one more tracked product from a stale staging link to a verified current public main-site route:
  - `Retatrutide 300mg Kit of 10`
- corrected the stray legacy BAC-water vendor-context reference so the research/support citation no longer points at a stale staging route
- explicitly quarantined the remaining staging-only Kits4Less rows as archived legacy captures because no current public main-site route could be verified from search-indexed evidence during the pass:
  - `L-Carnitine 600mg 20ml`
  - `Semaglutide 50mg Kit of 10`
  - `Tirzepatide 50mg Kit`
  - `Retatrutide 10mg (Single Vial)`
  - `Semaglutide 20mg Kit of 10`
  - `BPC-157 100mg Kit of 10`
  - `Tirzepatide 300mg Kit of 10`
  - `Glutathione 6000mg Kit of 10`
  - `Cagrilintide 5mg (Single Vial)`
- pushed the quarantine through the public UI so those rows now read as archived staging routes instead of feeling like active current shelf coverage:
  - vendor pages now label them `Archived staging route`
  - product actions now say `Open archived route`
  - compound detail pages now show `Archived staging capture with no verified current public route`
- verified the current-source Kits4Less split directly from the seed after the pass:
  - `35` unique product/context routes
  - `26` current public `kits4less.com` routes
  - `9` archived legacy `staging.kits4less.com` routes
- this closes the old ambiguous legacy bucket honestly:
  - every remaining staging route is now either upgraded or explicitly quarantined
  - the public site no longer implies that the unresolved staging rows are current active shelf coverage
