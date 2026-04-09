# Content Expansion Roadmap

Date updated: 2026-04-08

This document tracks the next content-ingestion phase for the public site and the assistant.
It is intentionally focused on useful public educational material:

- articles
- transcripts
- podcast episodes
- creator/video notes

It is not a public product page by itself. It is the operator roadmap for broadening:

- `Research`
- `Categories`
- `Assistant`

## Status Legend

- `Done`: source lane already represented and materially usable
- `Partial`: source lane exists, but coverage is still thin
- `Ready next`: source lane should be actively expanded next
- `Blocked`: additional access/auth or special handling is required
- `Not started`: acknowledged but not meaningfully represented yet

## Current Snapshot

### Done

- Named creator/source lanes already exist on the public research surface
- Every explicitly named creator ecosystem now has at least one generated import bundle in `public/import-presets/generated`
- Named creator breadth is now materially covered across:
  - bodybuilding / PED voices
  - peptide-first voices
  - longevity / health voices
  - clinic / practical voices
- Research is already grouped into:
  - bodybuilding / PED voices
  - peptide-first voices
  - longevity / health voices
  - vendor / catalog expansion targets

### Needs Improvement

- Remaining creator work is now freshness, cadence, and selective follow-through depth rather than named-lane rescue
- The assistant still benefits from broader public educational material outside the core peptide/vendor seed set
- Category pages still need stronger content depth for some smaller topics
- Home and research now surface fresh creator-backed reading more clearly, but there is still no automated recurring freshness cadence behind that surfacing
- Home now also surfaces the public overdue / due-soon / healthy creator-lane rollup, so freshness state is visible in both major public entry points rather than only on research
- Research overview now also surfaces trending compounds tied to recent browsing across compounds and related reading pages, with shared recent-view data merged when available
- The compounds explorer now surfaces the same trend model, so discovery stays consistent across landing, home, research, and the main compound browse route
- Vendor browse and vendor detail now surface mapped-shelf freshness state from the current local import/capture timing, which improves trust context without pretending the underlying vendor refresh process is automated
- Research source groups now sort by actual freshness and display refresh timing, but this is still public surfacing, not a recurring ingestion cadence
- Research now also surfaces public overdue / due-soon / healthy creator-lane counts plus next-review timing on source cards, but this still depends on operator cadence logic rather than automated refresh work
- An internal freshness review surface now exists at `/internal/freshness`, and it now includes repeatable due-state cadence rules, a suggested refresh queue, explicit low-import/high-linked lane callouts, and per-lane best-next-pass guidance, but it is still operator-guided rather than automated

### Not Started

- Automated recurring ingestion cadence per creator ecosystem

## Priority Order

1. `More Plates More Dates`
2. `Tanner / Tattered ecosystem`
3. `Vigorous Steve`
4. `Tclinic USA / The Man Lab`
5. `Chase Irons`
6. `Peptide Buddy`
7. `Huberman`
8. `Bryan Johnson`
9. `Peter Attia`
10. `Gary Brecka / Ultimate Human`
11. `Greg Doucette`
12. `Leo Longevity`
13. `Nyle Nayga`
14. `Jacob Nach`
15. `1st Detachment`
16. `David Sinclair`
17. `Valter Longo`
18. `Paul Saladino`
19. `Santa Cruz Paleo`
20. `Squat University`

## Ingestion Lanes

### PED / Bodybuilding Voices

#### More Plates More Dates

- Status: `Done`
- Formats:
  - YouTube transcripts
  - articles
  - PED / hormone explainers
- Why it matters:
  - strong anabolic / PED / performance overlap
  - large searchable archive
  - useful for assistant comparisons and public research pages
- Phase 1 outcome:
  - transcript bundle generated with 7 usable videos
  - WordPress archive lane already existed and is now paired with the transcript lane in the creator-phase-1 sweep
  - includes real public YouTube coverage plus guest-appearance material explicitly titled as More Plates More Dates

#### Tanner / Tattered ecosystem

- Status: `Done`
- Formats:
  - FAQ references
  - interviews
  - YouTube appearances
- Why it matters:
  - direct peptide-user perspective
  - good practical crossover into compounds, vendors, and cycle context
- Phase 1 outcome:
  - 4 real public Tanner/Tattered transcripts are now imported
  - lane now covers peptide/bodybuilding interviews, origin-story context, and Tanner-led public appearances with enough depth to be materially useful
- Direct-target follow-up:
  - stronger exact public targets then succeeded for:
    - `Tanner Tattered: Peptides & Drugs for Long-term Bodybuilding Success`
    - `Tanner Tattered - Drugs and Deathcore Episode 1 Origin Story`
    - `FAKE Naturals, Teen Oral-Only Cycles EPIDEMIC, Steroid Info OVERSATURATION feat. Tanner Tattered`

#### Vigorous Steve

- Status: `Done`
- Formats:
  - Q&A transcripts
  - PED / endocrine explainers
  - cycle-oriented educational content
- Why it matters:
  - strong steroid / hormone / protocol context
  - useful for assistant answers around bodybuilding-adjacent questions
- Phase 1 outcome:
  - transcript bundle generated with 3 usable Vigorous Steve videos
  - existing WordPress archive lane remains active and is now paired in the creator-phase-1 sweep

#### Tclinic USA / The Man Lab

- Status: `Done`
- Formats:
  - podcast transcripts
  - clinic education
  - hormone / peptide explainers
- Why it matters:
  - helps bridge peptides, TRT, clinic framing, and bloodwork context
- Phase 1 outcome:
  - Tclinic USA now has 4 usable direct official transcripts total
  - The Man Lab now has 4 usable direct official transcripts total
  - combined lane now has enough clinic-adjacent testosterone, peptide, injection, and practical workflow coverage to be materially useful
- Direct-target follow-up:
  - stronger direct official T Clinic targets then succeeded for:
    - `Holistic Lifestyle Changes And Testosterone Therapy`
    - `THE EFFECTS OF TESTOSTERONE ON MENTAL HEALTH AND ANXIETY`
    - `HORMONE REPLACEMENT THERAPY`
  - stronger direct official The ManLab targets then succeeded for:
    - `How to Take Your Peptides & TRT through TSA`
    - `How to: Intramuscular Injections (Testosterone & Peptides)`
    - `How to Safely Draw & Inject Peptides Subcutaneously`

#### Chase Irons

- Status: `Done`
- Formats:
  - Rumble transcripts
  - Q&A/video notes
- Why it matters:
  - large performance-enhancement archive
  - useful for bodybuilding-focused assistant context
- Phase 1 outcome:
  - 4 real Chase Irons transcripts are now imported through caption-backed public YouTube appearances
  - lane now has enough bodybuilding / bloodwork / high-dose PED discussion coverage to be materially useful even without a native Rumble adapter
- Direct-target follow-up:
  - stronger exact public targets then succeeded for:
    - `Chase Irons: 5g of Steroids & 18 IU’s of GH`
    - `5 GRAMS OF TEST WHILE STAYING HEALTHY?? | CHASE IRONS JOINS!!`
    - `This Is Why Chase Irons Cruises At 1 Gram Of Test...`

#### Greg Doucette

- Status: `Done`
- Why it matters:
  - broad bodybuilding/training lens
  - useful for recovery, fat loss, PED-adjacent topics
- Phase 2 outcome:
  - 5 usable Greg Doucette transcripts are now imported
  - lane now covers bodybuilding, bloodwork, TRT/injection, and cycle-oriented education with enough depth to be materially useful
- Retarget follow-up:
  - a direct `Greg Doucette steroids` public YouTube search retry was executed first and returned 0 additional usable transcripts
  - stronger direct official video targets then succeeded for:
    - `My bloodwork explained`
    - `How To Inject Your TRT`
    - `First Cycle || What TO DO and EXPECT Before, During and After...`
  - the reusable depth sweep now relies on direct official video targets rather than generic search retries

### Peptide-First Voices

#### Peptide Buddy

- Status: `Done`
- Formats:
  - YouTube transcripts
  - literature-review style notes
- Why it matters:
  - peptide-first educational framing
  - useful for turning PubMed-heavy ideas into browseable summaries
- Phase 1 outcome:
  - transcript bundle generated with 6 usable peptide-first videos
  - source lane is now materially useful for public peptide reading depth and assistant background context

#### Jacob Nach

- Status: `Done`
- Why it matters:
  - peptide-specific educational material
  - good fit for public peptide/topic pages
- Phase 3 outcome:
  - 4 usable Jacob Nach peptide transcripts are now imported
  - lane now has enough peptide-first depth to be materially useful for public peptide/topic pages
- Retarget follow-up:
  - a `Jacob Nachinson peptides` public YouTube search retry was executed first and returned 0 usable transcripts
  - a stronger direct official video target then succeeded and added 1 usable transcript
  - a second direct official `Top 5 Peptides For Fat Loss` target then succeeded
  - additional direct official targets then succeeded for:
    - `My Top 5 Favorite Peptides (That ACTUALLY Work)`
    - `Top 5 Muscle-Building Peptides Ranked (Beginner to Pro)`
  - lane now has 4 usable transcripts total and clears the depth threshold

#### Nyle Nayga

- Status: `Done`
- Why it matters:
  - podcast-style health/performance material
  - useful crossover with longevity and peptide usage context
- Phase 3 outcome:
  - transcript bundle generated with 5 usable videos
  - lane is now materially useful for long-form performance, peptide, and optimization context

#### 1st Detachment

- Status: `Done`
- Why it matters:
  - long-form peptide/bodybuilding conversation coverage
- Phase 3 outcome:
  - 6 usable 1st Detachment transcripts are now imported
  - lane now has enough long-form peptide, TRT, blood-testing, and bodybuilding depth to be materially useful
- Direct-target follow-up:
  - a stronger exact official `1D Talks Ep. 38 | Peptides, PEDs, and Bodybuilding with Tanner Tattered` target succeeded
  - an exact `1st Detachment Live Q&A with Tanner Tattered & Kolton Lukes` target now succeeds
  - an exact `The Truth Behind TRT and PEDs with Dr. Adam Hotchkiss & Guest Host Tanner Tattered` target now succeeds
  - additional exact official targets then succeeded for:
    - `1D Talks Ep. 56 - Blood Tests and Diagnostic Testing for Proactive Health`
    - `1D Talks Ep. 31 | Dr. Todd Lee - IFBB Pro - Anabolic Steroids, Hormones, Bodybuilding, & Laughs!`
  - lane now has 6 usable transcripts total and clears the depth threshold

### Longevity / Health Optimization Voices

#### Andrew Huberman

- Status: `Done`
- Why it matters:
  - broad health-optimization reach
  - good for assistant background on sleep, recovery, protocols, behavior
- Phase 2 outcome:
  - transcript bundle generated with 3 usable videos
  - lane is now materially useful for public health, recovery, peptide-adjacent, and sleep-behavior context

#### Bryan Johnson

- Status: `Done`
- Why it matters:
  - strong longevity and biomarker framing
  - useful for recovery / bloodwork / optimization comparisons
- Phase 2 outcome:
  - transcript bundle generated with 6 usable longevity/biomarker videos
  - lane is now materially useful for optimization, biomarker, and protocol-tracking context

#### Peter Attia

- Status: `Done`
- Why it matters:
  - longevity and evidence-heavy health framing
  - good counterweight to looser public biohacking claims
- Phase 2 outcome:
  - 6 usable Peter Attia transcripts are now imported
  - lane now has enough official lab, ApoB, and diagnostic coverage to be materially useful for longevity and bloodwork framing
- Retarget follow-up:
  - a `Peter Attia longevity` public YouTube search retry was executed first and returned 0 additional usable transcripts
  - stronger direct official video targets then succeeded for:
    - `Which lab tests can tell you about lifespan?`
    - `How to lower your apoB`
    - `Heart Disease: Labs & Diagnostic Tests`
  - a Huberman-hosted Peter Attia blood-pressure clip was also added as a fallback/supporting depth target

#### Gary Brecka / Ultimate Human

- Status: `Done`
- Why it matters:
  - strong mainstream biohacking / optimization visibility
- Phase 2 outcome:
  - Gary Brecka lane generated 2 usable bloodwork-oriented transcripts
  - Ultimate Human now has 5 usable direct official transcripts total
  - overall lane now clears the depth threshold and is materially useful across peptide, recovery, and optimization discussions
- Retarget follow-up:
  - an `Ultimate Human Podcast peptides` public YouTube search retry surfaced stronger direct official targets
  - the direct `Q&A with Gary Brecka: Peptides, Migraines, Sleep Protocols & More!` target succeeded and remained in the lane
  - stronger direct official follow-up targets then succeeded for:
    - `Dr. Matt Cook: Reversing Age with Peptides, Stem Cells & Gene Therapy`
    - `Chris Bumstead: 6X Mr. Olympias Peptide Stack, Supplement Guide and Recovery Protocols`
    - `Dr. Josh Axe: On Mitochondrial Health, Peptide Therapy and Parasite Infections`

#### David Sinclair

- Status: `Done`
- Why it matters:
  - longevity pathway context
  - useful for assistant and research pages when users branch into aging topics
- Phase 3 outcome:
  - transcript bundle generated with 7 usable longevity videos
  - lane is now materially useful for aging-pathway and longevity context

#### Valter Longo

- Status: `Done`
- Why it matters:
  - fasting / longevity / metabolic context
- Phase 3 outcome:
  - transcript bundle generated with 6 usable fasting/longevity videos
  - lane is now materially useful for fasting and metabolic-longevity context

#### Leo Longevity

- Status: `Done`
- Why it matters:
  - overlaps biohacking, hormones, peptides, and broader health experimentation
- Phase 3 outcome:
  - the original broad public search target returned 0 usable transcripts
  - a direct official `How to Use HCG` target now succeeds and gives the lane its first usable transcript
- Retarget follow-up:
  - a `Leo Longevity peptides` public YouTube search retry still returned 0 usable transcripts
  - the direct official `How to Use HCG` target now works after source-lane alias matching was corrected
  - a second direct official `Bostin Loyd on MK-677, CJC-1295, and the Insulin Debate` target now succeeds
  - additional exact official targets then succeeded for:
    - `Is Growth Hormone Suppressive?`
    - `The Lowdown on MK-677 (and GHRP-6, GHRP-2, and GH Secretagogues)`
    - `Bostin Loyd’s New Growth Hormone Experiment`
  - lane now has 5 usable transcripts total and clears the depth threshold

#### Paul Saladino

- Status: `Done`
- Why it matters:
  - useful for diet/carnivore crossover topics
- Phase 3 outcome:
  - transcript bundle generated with 7 usable diet-focused videos
  - lane is now materially useful for diet/nutrition crossover context

#### Santa Cruz Paleo

- Status: `Done`
- Why it matters:
  - niche longevity / nutrition crossover
- Phase 3 outcome:
  - the original broad public health search target returned 0 usable transcripts
  - a direct official `Should you use PEPTIDES? Nobody talks about this` target now succeeds and gives the lane its first usable transcript
- Retarget follow-up:
  - a `Santa Cruz Paleo longevity` public YouTube search retry still returned 0 usable transcripts
  - the direct official `Should you use PEPTIDES? Nobody talks about this` target now works after source-lane alias matching was corrected
  - a second direct official `Are PEPTIDES and TEST worth it for young people?` target now succeeds
  - additional exact official targets then succeeded for:
    - `How to actually fix your health (acne, gut health, hormones, crohn's, depression, anxiety)`
    - `how to get shredded... the Santa Cruz Medicinals diet`
  - lane now has 4 usable transcripts total and clears the depth threshold

#### Squat University

- Status: `Done`
- Why it matters:
  - recovery, rehab, tendon, and movement context for compounds like BPC-157 / TB-500
- Phase 2 outcome:
  - 5 usable Squat University recovery/tendon transcripts are now imported
  - lane now has enough rehab/tendon depth to materially support recovery-focused category and assistant use cases
- Retarget follow-up:
  - a `Squat University tendon` public YouTube search retry was executed first and returned 0 usable transcripts
  - stronger direct official follow-up targets then succeeded for:
    - `How to Fix Knee Pain [Is It Patellar Tendonitis?]`
    - `Stop Knee Pain: Quad & Patellar Tendonitis Fix`
    - `How to Fix Achilles Tendonitis`
    - `How to Diagnose Tendonitis vs Patellofemoral`
  - the reusable depth sweep now relies on those direct recovery/tendon targets rather than generic search retries

## Recommended Execution Sequence

### Phase 1

- More Plates More Dates
- Tanner / Tattered ecosystem
- Vigorous Steve
- Tclinic USA / The Man Lab
- Chase Irons
- Peptide Buddy

Goal:
- materially improve bodybuilding, PED, peptide, hormone, and practical-use coverage

Phase 1 status:
- `Done` at the execution level
- generated transcript bundles now exist for all six priority lanes plus the supporting MPMD/Vigorous Steve archive pairings
- lane quality split:
  - `Done`: More Plates More Dates, Tanner / Tattered, Vigorous Steve, Tclinic USA / The Man Lab, Chase Irons, Peptide Buddy
- current blockers/limits:
  - the remaining work is freshness maintenance rather than lane rescue

### Phase 2

- Huberman
- Bryan Johnson
- Peter Attia
- Gary Brecka / Ultimate Human
- Greg Doucette
- Squat University

Goal:
- broaden longevity / biomarker / health-optimization context for research and assistant answers

Phase 2 status:
- `Done` at the execution level
- generated transcript bundles now exist for:
  - Andrew Huberman
  - Bryan Johnson
  - Peter Attia
  - Gary Brecka
  - Ultimate Human
  - Greg Doucette
  - Squat University
- lane quality split:
  - `Done`: Andrew Huberman, Bryan Johnson, Peter Attia, Gary Brecka / Ultimate Human, Greg Doucette, Squat University
- current blockers/limits:
  - the broad-search path is now exhausted and the lane is considered closed through direct official targets
  - future follow-up, if needed, is freshness maintenance rather than depth rescue

### Phase 3

- Nyle Nayga
- Jacob Nach
- 1st Detachment
- Leo Longevity
- David Sinclair
- Valter Longo
- Paul Saladino
- Santa Cruz Paleo

Goal:
- deepen niche coverage and fill topic/category gaps

Phase 3 status:
- `Done` at the execution level
- generated transcript bundles now exist for:
  - Nyle Nayga
  - Jacob Nach
  - 1st Detachment
  - Leo Longevity
  - David Sinclair
  - Valter Longo
  - Paul Saladino
  - Santa Cruz Paleo
- lane quality split:
  - `Done`: Nyle Nayga, Jacob Nach, 1st Detachment, Leo Longevity, David Sinclair, Valter Longo, Paul Saladino, Santa Cruz Paleo
- current blockers/limits:
  - the broad-search path is now exhausted and the lane is considered closed through direct official targets
  - future follow-up, if needed, is freshness maintenance rather than depth rescue

## Acceptance Criteria

This planning phase is complete when:

- the repo has a concrete prioritized creator/content roadmap
- the creator list from the original review is captured
- each lane has a practical status
- the next execution order is explicit
- the roadmap can be referenced while expanding `Research`, `Categories`, and `Assistant`
