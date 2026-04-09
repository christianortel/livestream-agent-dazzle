# Public Peptide Wiki Reset Requirements

Date captured: 2026-03-24  
Source of truth: user review notes from the public-site reset conversation

This document exists to preserve the full intent behind the product reset.  
It is not a lightweight brainstorm note. It is the working requirements record for the next major public-facing phase.

The core instruction is:

> Stop treating this product like a private local research vault in the public UI.

The intended product is a public-facing peptide, PED, bodybuilding, and performance knowledge site with imported research and AI powering the experience behind the scenes.

## Non-Negotiable Product Direction

- The site should no longer present itself as a private archive, upload tool, or offline-first workstation.
- The public product should primarily focus on:
  - peptides
  - PEDs / anabolics
  - bodybuilding / training
  - bloodwork / hormone education
  - performance and health optimization
- Longevity remains in scope, but should not displace the core peptide/PED/bodybuilding focus.
- Looksmaxing is a future expansion lane, not a co-equal pillar in the immediate public-facing phase.
- Imported articles, transcripts, documents, and AI retrieval should support the public knowledge site rather than define it as an internal research tool.

## Public Product Identity Problems To Fix

The following public-facing language is explicitly wrong and must be removed or rewritten:

- `Offline-first research workstation`
- `Local knowledge, source-aware search, and AI research workflows in one vault.`
- `Build your private archive across peptides, PED education, bloodwork notes, article imports, PDFs, transcripts, and layered personal annotations without depending on a hosted backend.`

Public messaging should instead read more like:

- peptide and PED knowledge base
- research-backed compound exploration
- bodybuilding and bloodwork education
- vendor and product discovery
- AI-assisted learning and comparison

## Navigation And Information Architecture Requirements

### Public top-level navigation

Public nav should be centered on:

- Home
- Compounds
- Research
- Vendors
- Calculator
- Assistant

Optional later:

- Categories or Topics, only if truly needed in the public top nav

### Internal/operator surfaces that should not define the public UX

These should remain available, but should be hidden from public navigation and normal user journeys:

- Saved
- Notes
- Quality
- Packs
- Sources
- ingestion-heavy document workflows
- advanced assistant control surfaces

These are valid internal tools, but they should not feel like public product pillars.

## Home Page Requirements

### What is wrong now

- home reads like a workstation/vault
- source mix bars are unnecessary and user-irrelevant
- notes are not a meaningful public quick tool
- operator-style tools are being surfaced to normal users
- raw workbench links make the site feel fragmented and internal

### Required changes

- rewrite hero and supporting messaging around the public knowledge site
- remove vault/archive/upload language
- remove source mix as a public home element
- remove notes/favorites/admin-style quick tools from public emphasis
- replace quick tools with public-useful utilities such as:
  - calculator
  - compare
  - popular compounds
  - popular categories
  - vendor exploration
  - bloodwork / dose-related utilities later
- keep trending, but eventually make it traffic-driven if possible

## Research Requirements

### What is wrong now

Research is still too internal and object-model driven. It still reflects internal record types such as:

- articles
- documents
- transcripts
- sources
- packs

### Required public direction

Public `Research` should become a user-facing hub such as:

- Overview
- Studies / Literature
- Creator Insights
- Guides / Documents
- AI Research

### What should not dominate public Research

- packs as a public mental model
- source registries as a primary browsing destination
- provenance-heavy admin framing
- ingestion-centric workflow language

### Internal/advanced-only concepts

These can still exist behind the scenes or in internal/advanced views:

- Packs
- Sources
- raw transcript/document registries
- provenance inspection
- pack-driven corpus management

## Assistant Requirements

### What is wrong now

The assistant still looks too much like a retrieval/debug console.

Problems called out:

- too many visible filters
- too many source/scope controls
- too much research-tool framing
- not enough of a clean chatbot experience

### Required public direction

The public assistant should become:

- simple chat UI
- minimal default controls
- chat-first like ChatGPT
- clearly helpful for bodybuilding / peptide / PED / health questions

### Advanced controls

These may remain for internal or advanced usage, but should be hidden by default:

- source constraints
- pack constraints
- scope constraints
- strict-source vs synthesis control surfaces

### Public assistant positioning

The assistant should feel like a strong health/performance research assistant, not a local retrieval console.

## Compounds Requirements

### What is wrong now

- visible checklists and audit/completion framing make the compounds experience feel messy and unfinished
- compounds area still feels like internal tracking is leaking into public browsing
- the public experience should not look like a QA dashboard

### Required changes

- remove visible audit/checklist feel from public compounds pages
- finish public card/detail consistency
- keep underlying audit logic internal
- make compounds feel complete and polished

## Categories Requirements

### What is wrong now

- category pages such as growth hormone do not show peptide imagery
- categories have potential, but lack enough visual payoff and content richness

### Required changes

- add actual peptide visuals on category surfaces
- strengthen category landing and detail experience
- review and expand peptide/category mapping
- add categories where needed

### Categories explicitly in scope to review

- recovery
- growth hormone axis
- thyroid
- fertility
- longevity
- body composition
- cognition
- sexual health
- injury / repair
- bloodwork / endocrine

## Vendors Requirements

### What is wrong now

- vendor cards are too bare
- vendor differentiation is too weak
- public quality/purity information is not surfaced in the way users care about

### Required changes

- add vendor logos to cards and detail views
- improve product shelf presentation
- make public-facing purity / COA / testing information visible under vendor and product detail
- make vendors visually differentiated
- eventually support non-peptide adjunct/supply products

### Specific vendor expansion notes

- include non-peptide supplies and related products where relevant
- support more peptide sources/vendors

### Vendors explicitly mentioned

- `omegamino.net`
  - requires login
  - needs a separate authenticated ingestion plan
  - user has credentials
- `alphabiomedlabs.com/collections/all-peptides`
- `theactivepharm.com`

## Calculator Requirements

### What is wrong now

- current calculator is not practical enough for real user workflows
- unit handling is incomplete
- there is no visual guidance for actual syringe draw amounts

### Required changes

- visual insulin syringe draw guide
- visual 3 mL IM syringe draw guide
- better units and terminology
- better peptide/bodybuilder-facing reconstitution and dosage UX

## Notes / Saved / Quality / Packs / Sources Requirements

### User feedback summary

- Notes page does not make public product sense
- Saved feels irrelevant as a public nav item
- Packs are not understandable as a public concept right now
- Quality makes sense operationally, but should probably not be a normal public destination

### Required interpretation

These tools should remain available operationally, but should stop defining the public product:

- Notes -> internal/private tool
- Saved -> internal/private tool
- Quality -> operator-only tracking surface
- Packs -> internal collection/corpus management concept
- Sources -> provenance and origin inspection tool, not public-first navigation

### Public-facing replacement for quality

The user-facing quality concept should be:

- purity / COA / testing visibility under vendor/product detail

not:

- an exposed internal quality queue page as a public product pillar

## Content Expansion Requirements

### Immediate content direction

Expand sources only where they support the public product:

1. peptides
2. PEDs / anabolics
3. bodybuilding / training / bloodwork
4. longevity / health optimization

### Deferred expansion

Keep for later, not equal-weight right now:

- looksmaxing / facial aesthetics
- pickup / dating-related content
- broader lifestyle optimization content

### Creator / source list explicitly named by user

- More Plates More Dates
- Tanner / Tattered ecosystem
- Vigorous Steve
- Tclinic USA / The Man Lab
- Chase Irons
- Leo Longevity
- Peptide Buddy
- Nyle Nayga
- Jacob Nachinson
- 1st Detachment
- Andrew Huberman
- Bryan Johnson
- Paul Saladino
- Santa Cruz Paleo
- Greg Doucette
- Peter Attia
- David Sinclair
- Valter Longo
- Squat University
- Gary Brecka / Ultimate Human

### Important content note

Imported articles, transcripts, documents, podcasts, and videos are meant to:

- enrich the public site across the product
- power the assistant’s background knowledge
- support better category and compound pages

They are not meant to force the public product to look like a document ingestion dashboard.

## Authenticated Vendor Ingestion Requirements

### Omegamino

This is a separate workstream and should be treated carefully.

Requirements:

- authenticated session/login-safe ingestion
- internal-only workflow for credentials/session handling
- product extraction and normalization
- provenance handling
- no public-facing leakage of login/admin workflow

### Alphabiomedlabs

Add vendor/product ingestion support.

## Public Acceptance Criteria

This reset is successful when:

- the site no longer reads like a private vault or upload tool
- the public navigation is simple and coherent
- assistant feels like a normal product feature, not a debug console
- compounds feel polished and finished
- categories feel visual and useful
- vendors are differentiated and practical
- calculator feels useful for real draw/reconstitution workflows
- internal tooling still exists, but is not front-and-center publicly

## Traceability Checklist

Every direct user note below must remain accounted for during implementation.

### Public messaging

- [ ] Remove workstation/vault/archive framing from home
- [ ] Replace current hero/title/tagline with public-facing peptide/PED/bodybuilding messaging

### Home page

- [ ] Remove source mix from public home
- [ ] Remove notes as a highlighted public quick tool
- [ ] Replace irrelevant operator tooling with practical public tools
- [ ] Preserve trending, with future option for traffic-based ranking

### Product scope

- [ ] Keep the public product centered on peptides + PEDs + bodybuilding first
- [ ] Keep longevity as secondary expansion
- [ ] Keep looksmaxing as future expansion, not co-equal immediate pillar

### Research / corpus

- [ ] Make Research more user-friendly
- [ ] Ensure research supports the AI backend without making the UI feel like a raw corpus explorer
- [ ] Continue importing multi-format content for sitewide use and AI background knowledge

### Categories

- [ ] Add peptide imagery to category experiences
- [ ] Expand categories if needed
- [ ] Expand peptide coverage within categories

### Vendors

- [ ] Add vendor logos
- [ ] Improve vendor differentiation
- [ ] Surface purity/testing/COA information under vendors/products
- [ ] Consider non-peptide supplies/adjacent products
- [ ] Add Omegamino ingestion plan
- [ ] Add Alphabiomedlabs ingestion

### Calculator

- [ ] Add insulin syringe visual draw guide
- [ ] Add 3 mL IM syringe visual draw guide
- [ ] Fix units/ML handling

### Assistant

- [ ] Convert to a clean chat-first interface
- [ ] Hide advanced filters by default
- [ ] Make it feel like a powerful workout/health/performance assistant

### Internal/admin surfaces

- [ ] Remove Saved from public nav
- [ ] Remove Quality from public nav
- [ ] Hide Notes/Saved/Quality/Packs/Sources from the public product flow
- [ ] Keep them available internally where useful

## Implementation Priority

### First execution wave

1. public home rewrite
2. public nav cleanup
3. assistant chat-first reset
4. hide internal/admin items from the public experience
5. remove visible vault/workstation framing

### Second execution wave

1. compounds cleanup
2. categories visual upgrade
3. vendor visual upgrade
4. public quality/testing display under vendor/product detail

### Third execution wave

1. public Research cleanup
2. hide or demote raw registries
3. preserve internal/operator access without public emphasis

### Fourth execution wave

1. calculator practical upgrades
2. source/vendor expansion
3. authenticated Omegamino planning and ingestion workflow

## Final Instruction

If an implementation choice would preserve internal operator convenience at the expense of public clarity, public clarity should win.

The system architecture can remain rich internally, but the public experience should feel like one coherent peptide/PED/bodybuilding knowledge product rather than a toolbox of adjacent admin features.

## Numbered Continuation Board

### 175. Finish shared trending / traffic-based ranking honestly

- close the remaining partial state from the earlier local-only trending work
- either ship a shared public ranking path or make the public product explicitly non-shared-ranking by design

### 176. Finish broad multi-format creator ingestion across the named ecosystems

- extend beyond the current partial creator/transcript breadth
- prioritize direct creator sites, podcasts, transcripts, and non-YouTube supporting material

### 177. Remove packs as a public mental model end-to-end

- finish the remaining public pack-language and pack-shaped browse leakage
- preserve internal/operator collection utility without making packs a public concept

### 178. Remove sources as a public-first browsing concept end-to-end

- keep provenance available
- stop letting source browsing compete with the public research and compound flow

### 179. Finish compound card and detail-page consistency

- close the remaining public layout, comparison-flow, and content-consistency gaps
- make compound detail presentation feel intentionally uniform across the main catalog

### 180. Finish category architecture expansion where public browse is still thin

- add or merge categories only where the public browse flow still has real knowledge gaps
- avoid taxonomy bloat

### 181. Finish peptide and compound coverage inside categories and topic lanes

- close the remaining category-to-compound and topic-to-compound mapping gaps
- make the major public browse lanes feel complete rather than selectively deep

### 182. Finish broad creator ecosystem mapping and freshness depth

- keep expanding real mapped creator coverage
- improve freshness depth so the research system and assistant stay current without relying on shallow retries

### 183. Expand the appearance / skin / tanning lane beyond the first public slice

- keep the current appearance lane honest
- deepen the public looksmaxing-adjacent coverage only where the knowledge entity is real and defensible

### 184. Expand the sexual-health / libido lane beyond the first public slice

- keep the lane educational and evidence-bound
- extend real endocrine, fertility, and sexual-health coverage without slipping into vague lifestyle framing

### 185. Run a final vendor and source truthfulness pass across remaining non-shelf rows

- keep vendor expectations honest where no real public shelf exists
- stop the audit from pressuring fake coverage on non-shelf compounds

### 186. Run a final generic-pharma and alias/import audit truthfulness pass

- normalize remaining generic-drug, alias, and imported-record edge cases
- distinguish true undercoverage from merge/runtime inconsistencies

### 187. Improve ActivePharm normalization beyond the recovered exact-URL shelf

- expand beyond the currently recovered exact matches
- classify opaque and private-label rows more cleanly

### 188. Tighten Injectify public handling where metadata is gated or not defensible

- keep the public product honest where Injectify data is partial, gated, or weakly sourced
- avoid implying coverage that cannot be defended publicly

### 189. Triage Alpha Bio Med specialty support rows

- separate real knowledge entities from shelf noise
- keep only the rows that deserve public compound-level treatment

### 190. Triage Cu GLOW and adjacent support-product rows

- decide which support products are real educational entities versus shelf clutter
- map or demote them accordingly

### 191. Run a support and shelf-entity evidence-audit filter pass

- reduce false urgency from low-value support rows
- keep the reduced audit focused on real user-value entities

### 192. Rerun the reduced audit after support and shelf filtering

- regenerate the post-filter queue from current source
- make the remaining backlog reflect actual public-priority gaps

### 193. Add compound-page evidence modules for literature links

- surface the strongest direct literature reads on compound pages
- keep evidence browsing tighter and less hidden

### 194. Add compound-page evidence modules for creator and practical article links

- expose the best practical or creator-backed reading directly on compound pages
- separate those links cleanly from literature links

### 195. Add compound-page evidence modules for transcript links

- expose the best transcript-backed reads directly on compound pages
- keep transcript evidence visible without forcing users into source browsing

### 196. Add compound-page evidence summaries, misconceptions, fit, and overlap warnings

- make the public pages better at surfacing what matters first
- keep overlaps, limitations, and misuse risks visible

### 197. Finish search slang, synonym, and alias normalization

- improve search resilience for real user phrasing
- reduce misses caused by slang, alternate naming, or alias variation

### 198. Finish reading UX ordering and starting-point guidance

- surface the best starting reading and most important reading more consistently
- improve guidance without turning the site into a raw corpus explorer

### 199. Run a broken-link and open-original consistency sweep

- fix broken source links
- keep original-open behavior consistent across the public reading experience

### 200. Run the final 1-200 closure audit and publish-ready signoff

- verify the full numbered board honestly
- confirm the public product is ready for the next phase without inflating completion claims
