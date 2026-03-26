# Website Requirements Backlog

Date updated: 2026-03-25
Prepared from: user direction and review notes captured across the last two days
Status: canonical written backlog for the current website direction

This document exists to replace chat-only memory with a single written source of truth.
It is the backlog that future implementation work should follow unless the user explicitly changes direction.

## Confirmed Direction

### Product Positioning

- The website should be a public-facing peptide, PED, bodybuilding, performance, bloodwork, and health knowledge site.
- The website should not present itself as:
  - an offline-first workstation
  - a private archive
  - an upload product
  - a local vault
  - a research console
- Imported content should enrich the public website and power the assistant behind the scenes.
- The public product should feel like one coherent knowledge site, not an internal operator tool exposed to the public.

### Core Audience

- Primary audience:
  - bodybuilders
  - peptide users
  - PED / anabolic researchers
  - performance-focused users
  - users interested in bloodwork, hormone optimization, and recovery
- Secondary audience:
  - longevity / health optimization users
- Future expansion lane:
  - looksmaxing
  - facial aesthetics / angularity
  - adjacent health and optimization topics

### Product Rules

- Public clarity wins over internal convenience.
- Stable and useful beats flashy and unstable.
- Imported content, transcripts, articles, and documents should improve the public site and AI answers without making the UI feel like an ingestion dashboard.
- Internal systems can remain complex, but the public experience should stay simple.
- Core usefulness must be finished before deeper tile and visual customization work continues.

### Messaging Corrections

The following messaging is explicitly wrong and should remain removed or rewritten:

- `Offline-first research workstation`
- `Local knowledge, source-aware search, and AI research workflows in one vault.`
- `Build your private archive across peptides, PED education, bloodwork notes, article imports, PDFs, transcripts, and layered personal annotations without depending on a hosted backend.`

Replacement messaging direction:

- peptide and PED knowledge
- research-backed compound exploration
- bodybuilding and bloodwork education
- vendor and product discovery
- AI-assisted answers and comparison

### Information Model

- Articles, documents, podcasts, YouTube transcripts, creator content, vendor catalogs, and literature should all feed the same public product.
- The assistant should use this content as background knowledge.
- End users should not have to think in terms of:
  - packs
  - source registries
  - ingestion workflows
  - internal quality queues
  - upload pipelines

## Page-By-Page Changes

### Landing Page

- Keep the landing public-facing and brand-led.
- Treat the landing as the entrance to the website, not a productivity tool or vault.
- Lock the hero around peptide, PED, bodybuilding, performance, bloodwork, and research-backed education.
- Keep the glass UI direction, but stop cycling unstable experimental backgrounds.
- Keep the top-left brand, top-right controls, centered badge, search shell, and chips visually consistent.
- Use the landing to move people into the real site quickly.

### Home

- Rewrite the page around the public peptide/PED/bodybuilding knowledge direction.
- Remove structures that feel like internal corpus management.
- Remove unnecessary visual elements such as source-mix bars.
- Keep trending, with the long-term goal of making it traffic-driven.
- Replace weak or confusing quick tools with practical public-facing tools.
- Make Home clearly route users into compounds, categories, research, vendors, calculator, and assistant.

### Compounds

- Finish the compounds experience so it feels complete and public-ready.
- Remove visible checklist, audit, or internal completeness-tracking language from the public compounds area.
- Improve compound cards and detail pages so they feel polished.
- Ensure the compounds area can support peptides, PEDs, and later adjacent compounds without feeling fragmented.

### Research

- Rebuild Research into a public-friendly hub instead of an internal object browser.
- Make Research useful to end users while also serving as the content backbone for the assistant.
- Organize Research around public concepts such as:
  - studies / literature
  - creator insights
  - guides / documents
  - AI research
- Avoid leading with packs, raw source registries, or ingestion-centric terminology.

### Vendors

- Make vendors visually differentiated.
- Add vendor logos to cards and detail surfaces.
- Improve vendor/product presentation quality.
- Show quality, purity, and testing information where users actually care about it: on vendor and product pages.
- Add non-peptide supplies and related product exploration where relevant.

### Categories

- Keep categories as an important public browsing model.
- Expand category coverage where useful.
- Add peptide imagery and stronger visual differentiation to category views.
- Expand peptide assignments inside categories so they feel complete and useful.
- Review whether more categories should exist for recovery, longevity, thyroid, fertility, body composition, cognition, and related topics.

### Calculator

- Rework the calculator into a practical tool for bodybuilders and peptide users.
- Add visual guidance for:
  - insulin syringe draw
  - 3 mL IM syringe draw
- Fix awkward or incomplete unit handling.
- Make reconstitution and draw workflows clearer and more realistic.

### Assistant

- Simplify the assistant so it feels more like ChatGPT.
- Remove or hide visible advanced source and filter controls from the normal public experience.
- Position the assistant as a powerful bodybuilding / health / performance research assistant.
- Keep advanced controls only if they are truly needed, and hide them by default.

### Notes

- The current Notes page does not make sense as a public product surface.
- Rethink whether Notes should exist publicly at all.
- If it remains, it should be internal/private rather than a public-facing pillar.

### Packs

- The Packs concept is not understandable as a public browsing model.
- Rethink or hide Packs from the public flow.
- If retained, treat Packs as internal or advanced-only.

### Quality

- Quality makes more sense as internal tracking than as a public destination.
- Public users care more about:
  - product purity
  - testing
  - COAs
  - vendor trust indicators
- Move quality visibility into vendor/product pages instead of treating Quality as a major public page.

### Saved

- Saved appears irrelevant in the current public site framing.
- Remove it from public emphasis unless a real public use case is defined.

### Sources / Documents / Transcripts

- These should support the site, not define the public navigation.
- Keep them accessible where useful, but avoid forcing users to browse the site as raw content registries.
- Research and Assistant should abstract most of this complexity away.

## Feature Removals / Rethinks

### Remove From Public Positioning

- workstation language
- vault language
- private archive language
- upload-tool framing
- local/offline-first framing

### Remove or Demote in Public UX

- source-mix bars
- notes as a highlighted public quick tool
- saved as a public-first concept
- packs as a public browsing model
- quality as a public nav pillar
- raw source/document/transcript registry emphasis
- overly technical research-workbench language

### Rethink Completely

- Notes page purpose
- Packs page purpose
- Quality page purpose
- Saved page purpose
- Home page quick-tools strategy
- Research information architecture
- Assistant controls and surface

### Keep Internally, But Stop Letting It Define the Website

- ingestion workflows
- corpus management
- pack logic
- provenance inspection
- internal notes/saved/quality tools
- raw source registries

## Content / Source Expansion

### Vendor and Product Sources Explicitly Mentioned

- `omegamino.net`
  - requires login
  - needs a separate authenticated ingestion workflow
  - user has credentials
- `alphabiomedlabs.com/collections/all-peptides`
- `theactivepharm.com`

### Content Source Strategy

- Pull from:
  - articles
  - podcasts
  - YouTube transcripts
  - documents
  - vendor product pages
  - peer-reviewed literature
- Use this content to:
  - enrich the public site
  - support the assistant
  - improve compounds, categories, and research

### Creators / Channels Explicitly Named

- More Plates More Dates
- Tanner Tattered / Tanner FAQ-recommended ecosystem
- Vigorous Steve
- Tclinic USA / The Man Lab
- Chase Irons
- Leo Longevity
- Peptide Buddy
- Nyle Nayga
- Jacob Nachinson
- 1st Detachment podcast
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

### Topic Expansion Direction

- Immediate priority:
  - peptides
  - PEDs / anabolics
  - bodybuilding / training
  - bloodwork / hormones
  - performance and recovery
- Secondary:
  - longevity
  - health optimization
- Later:
  - looksmaxing
  - facial aesthetics
  - adjacent health and lifestyle topics

### Vendor / Product Data Expansion

- Add peptide vendors and products more comprehensively.
- Include non-peptide adjunct products and supplies where useful.
- Improve product discovery beyond just peptide names.

### Discovery Direction

- Trending is useful.
- Long-term, trending should be based on actual traffic and user behavior rather than a static list.

## Implementation Order

### Phase 1: Direction Lock and Copy Reset

1. Freeze the product direction around a public peptide/PED/bodybuilding knowledge site.
2. Rewrite public-facing copy across landing, home, research, and assistant.
3. Remove remaining workstation, vault, archive, and upload language.
4. Lock one accepted public information architecture.

### Phase 2: Public Navigation and Structural Cleanup

1. Finalize public navigation.
2. Remove or demote confusing public destinations:
   - Notes
   - Saved
   - Packs
   - Quality
   - Sources
3. Make Home guide users into the correct public flows.

### Phase 3: Core Page Completion

1. Finish Compounds.
2. Finish Vendors.
3. Rebuild Research into a public-friendly content hub.
4. Simplify Assistant into a chat-first experience.
5. Improve Calculator into a practical utility.
6. Strengthen Categories with visuals and broader coverage.

### Phase 4: Content and Vendor Expansion

1. Add vendor ingestion support for:
   - Alpha Bio Med Labs
   - ActivePharm
2. Design and implement the authenticated ingestion plan for OmegaMino.
3. Expand creator/content ingestion across transcripts, podcasts, articles, and documents.
4. Feed that content into compounds, research, categories, and assistant usefulness.

### Phase 5: Quality and Trust Surface Redesign

1. Move quality, purity, and COA visibility into vendor and product experiences.
2. Stop treating Quality as a standalone public-first page unless a clear public use case is proven.
3. Add vendor trust signals where they help users make decisions.

### Phase 6: Practical Tooling and Experience Polish

1. Add syringe visualization and better unit handling to Calculator.
2. Replace weak quick tools with actually useful ones.
3. Improve card, tile, and panel consistency across the site.
4. Finish mobile and responsive polish.

### Phase 7: Visual Customization and Tile Work

1. Only begin this phase after the core product direction and page usefulness are stable.
2. Customize tiles, cards, and panels site-wide with confidence.
3. Improve visual differentiation across compounds, vendors, categories, and research without disrupting the finished structure.

## Definition of Done For This Phase

This phase is complete when:

- the site no longer reads like a private vault or upload tool
- the public navigation is coherent
- home, compounds, research, vendors, calculator, assistant, and categories all feel intentional
- assistant feels like a clean public product feature
- internal tools no longer dominate the public experience
- vendor/product trust information is visible where users need it
- this backlog stays updated as decisions change instead of being left in chat only
