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
