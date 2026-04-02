# Research Vault

Research Vault is a local-first, offline-capable research workstation for compounds, peptides, PED/pharmacology education, bloodwork notes, source registries, private documents, transcripts, and grounded AI-assisted search.

It is inspired by the public structural ideas behind `Pepti.wiki`, but rebuilt from scratch as a broader private knowledge OS with better modularity, local persistence, import workflows, and a source-aware assistant layer.

## Highlights

- Offline-first browsing for seeded data, saved notes, favorites, recent activity, chat history, and imported records
- Premium dark UI with dashboard-style home, sticky filters, detail layouts, command palette, and cross-linked entity pages
- 20+ seeded compounds plus categories, topics, sources, articles, documents, transcripts, and citations
- seeded literature/community sources for PubMed and Reddit context layers
- Unified search across compounds, categories, topics, sources, articles, documents, transcripts, and notes
- Source-aware assistant UI with scope controls, answer styles, chat history, and retrieval-backed citations
- Dexie + IndexedDB persistence for notes, favorites, recent views, calculator history, chat metadata, imported content, and settings
- Import workflows for local files, PDFs, DOCX, manual fallbacks, bulk JSON payloads, a bundled preset corpus, and remote ingestion pipelines
- PWA support with service worker caching and installable local app behavior

## Tech Stack

- React
- Vite
- TypeScript
- Tailwind CSS
- shadcn-style component layer
- React Router
- Zustand
- Dexie + IndexedDB
- Fuse.js
- Framer Motion
- Lucide React
- `vite-plugin-pwa`
- `pdfjs-dist`

## Core Sections

- Home
- Peptides / Compounds
- Categories
- Topics
- Sources
- Articles
- Documents
- Transcripts
- Calculator
- Assistant
- Favorites
- Notes
- Compare

## Local Run

```bash
npm install
npm run server
npm run dev
```

Run `npm run server` in one terminal for the local companion, then `npm run dev` in another for the Vite app.

Open the local Vite URL shown in the terminal.

## Production Build

```bash
npm run build
```

The production bundle is written to `dist/`.

## Automated Creator Refresh Scheduling

Creator refresh scheduling now has a production cron path instead of relying only on manual internal review.

- Vercel cron hits `/api/cron/creator-refresh` once per day
- The cron route requires `CRON_SECRET`
- Scheduled creator-refresh batches are stored in Vercel Blob
- The latest batch is readable at `/api/creator-refresh-plan`
- `/internal/freshness` now surfaces the latest automated refresh batch alongside the live cadence queue

Required production env:

- `BLOB_READ_WRITE_TOKEN`
- `CRON_SECRET`

## Offline / PWA Behavior

- App shell and static assets are cached through `vite-plugin-pwa`
- The app is installable as a local PWA
- IndexedDB stores user-generated metadata and imported records
- Seeded content remains available offline after the app is loaded
- Imported documents, transcripts, notes, favorites, calculator history, and chat sessions remain available offline

Note:
- PDF parsing is loaded on demand to keep the base app lighter
- There is still a chunk-size warning during build because the app includes a substantial UI/data footprint plus PDF tooling

## Folder Structure

```text
src/
  app/
  components/
    ui/
  data/
  features/
    assistant/
    articles/
    calculator/
    categories/
    compare/
    documents/
    favorites/
    home/
    notes/
    peptides/
    sources/
    topics/
    transcripts/
  hooks/
  lib/
  store/
  styles/
  types/
public/
```

## Data Model Overview

The app includes typed models for:

- `PeptideCompound`
- `Category`
- `Topic`
- `Source`
- `Article`
- `Document`
- `Transcript`
- `SourceCitation`
- `Reference`
- `UserNote`
- `Favorite`
- `ChatSession`
- `ChatMessage`

Core interfaces live in [src/types/models.ts](C:\Users\chris\Peptide-Wiki\src\types\models.ts).

## Seed Data

The seeded knowledge base lives in [src/data/seed.ts](C:\Users\chris\Peptide-Wiki\src\data\seed.ts) and includes:

- 20+ compounds / peptides
- Multiple categories and topics
- Source registry entries for:
  - Tattered FAQ
  - Vigorous Steve
  - More Plates More Dates
  - PubMed
  - Reddit / r/Steroids
  - Reddit / r/moreplatesmoredates
  - RUO.bio
  - Strate Labs
  - AlgoRX
  - OmegAmino
  - Kits4Less
  - William Llewellyn's Anabolics
- Multiple article records
- Multiple document placeholders
- Multiple transcript placeholders
- Source citations

To add or edit seed data:

1. Update the exported arrays in [src/data/seed.ts](C:\Users\chris\Peptide-Wiki\src\data\seed.ts).
2. Re-run `npm run dev` or `npm run build`.
3. Keep IDs and slugs stable so cross-links continue to work.

## Branding

Branding is centralized in [src/data/branding.ts](C:\Users\chris\Peptide-Wiki\src\data\branding.ts).

You can rename the product by changing:

- `name`
- `shortName`
- `tagline`
- `heroTitle`
- `heroDescription`
- `accentSource`
- `disclaimer`

## Local Persistence

Dexie schema lives in [src/lib/db.ts](C:\Users\chris\Peptide-Wiki\src\lib\db.ts).

IndexedDB tables store:

- `settings`
- `favorites`
- `notes`
- `recentViews`
- `calculatorHistory`
- `chatSessions`
- `chatMessages`
- `importedArticles`
- `importedDocuments`
- `importedTranscripts`
- `customSources`
- `ingestionJobs`

The app combines static seed data with imported local records through [src/hooks/use-vault-data.ts](C:\Users\chris\Peptide-Wiki\src\hooks\use-vault-data.ts).

## Search

Unified search uses:

- catalog normalization in [src/lib/catalog.ts](C:\Users\chris\Peptide-Wiki\src\lib\catalog.ts)
- fuzzy search in [src/lib/search.ts](C:\Users\chris\Peptide-Wiki\src\lib\search.ts)
- global search UI in [src/components/global-search.tsx](C:\Users\chris\Peptide-Wiki\src\components\global-search.tsx)
- command palette UI in [src/components/command-palette.tsx](C:\Users\chris\Peptide-Wiki\src\components\command-palette.tsx)

## AI / Provider Architecture

The assistant is intentionally split into:

- retrieval/chunk building
- scope filtering
- citation formatting
- chat history persistence
- UI state

Current v1 behavior:

- Uses local retrieval over compounds, articles, documents, transcripts, and notes
- Retrieves locally in-browser, then routes answer generation through `/api/assistant/respond` when a synthesis provider is configured
- Supports both local dev and deployed Vercel API routes:
  - local dev proxies `/api/*` to the companion at `127.0.0.1:8787`
  - production serves `/api/health` and `/api/assistant/respond` through Vercel Functions
- The current live public deployment is intentionally retrieval-first unless a working hosted provider is attached
- Stores sessions and messages locally
- Supports answer styles:
  - strict source mode
  - synthesized summary
  - my notes only
- Supports scopes:
  - all knowledge
  - peptides only
  - articles only
  - documents only
  - transcripts only
  - notes only
  - selected sources only

Relevant files:

- [src/lib/retrieval.ts](C:\Users\chris\Peptide-Wiki\src\lib\retrieval.ts)
- [src/lib/companion.ts](C:\Users\chris\Peptide-Wiki\src\lib\companion.ts)
- [src/components/assistant-chat-panel.tsx](C:\Users\chris\Peptide-Wiki\src\components\assistant-chat-panel.tsx)
- [src/features/assistant/assistant-page.tsx](C:\Users\chris\Peptide-Wiki\src\features\assistant\assistant-page.tsx)
- [server/local-companion.mjs](C:\Users\chris\Peptide-Wiki\server\local-companion.mjs)
- [server/assistant-provider.mjs](C:\Users\chris\Peptide-Wiki\server\assistant-provider.mjs)

### Local AI Mode

The current structure now supports:

- `ollama` generation as the preferred local open-source path
- `openai-compatible` generation as an optional secondary provider path
- `mock` fallback only when no real provider is configured

Use the preferred local open-source path with:

```bash
$env:RV_ASSISTANT_PROVIDER="ollama"
$env:OLLAMA_MODEL="qwen3:8b"
```

or:

```bash
$env:RV_ASSISTANT_PROVIDER="openai-compatible"
```

Then start:

```bash
npm run server
```

Important:

- Do not embed a live OpenAI API key directly in the browser client for this project
- Remote API keys belong in the local companion environment, not in frontend code
- Ollama is the intended default for zero per-chat API cost
- In local-model mode, the assistant now uses site retrieval first and can fall back to broader model knowledge when no matching site evidence exists

## Import Workflows

Import UI lives in [src/components/upload-import-panel.tsx](C:\Users\chris\Peptide-Wiki\src\components\upload-import-panel.tsx).

The higher-level ingestion panel lives in [src/components/ingestion-pipeline-panel.tsx](C:\Users\chris\Peptide-Wiki\src\components\ingestion-pipeline-panel.tsx).

The intended model is:

- Browser app for local viewing, search, notes, citations, and loading generated bundles
- Node pipeline runner for remote collection from PubMed, Reddit, article libraries, and YouTube captions
- Manual paste/upload only as a fallback for edge cases or privately owned files

### Remote ingestion pipelines

Run the pipeline CLI with:

```bash
npm run import:pipeline -- --adapter pubmed --query "bpc-157"
```

Supported adapters in v1:

- `pubmed`
- `reddit`
- `wordpress`
- `youtube-transcripts`

Examples:

```bash
npm run import:pipeline -- --adapter pubmed --query "tirzepatide obesity" --source src-pubmed --limit 25
npm run import:pipeline -- --adapter reddit --query "enclomiphene fertility" --target Steroids --source src-reddit-steroids --limit 20
npm run import:pipeline -- --adapter wordpress --query "insulin sensitivity" --target "https://vigoroussteve.com" --source src-vigorous-steve --limit 20
npm run import:pipeline -- --adapter wordpress --query "semaglutide" --target "https://moreplatesmoredates.com" --source src-mpmd --limit 20
```

What the runner does:

- fetches remote records locally on your machine
- normalizes them into vault `Article` or `Transcript` payloads
- writes them to `public/import-presets/generated/*.json`
- updates [public/import-presets/generated/manifest.json](C:\Users\chris\Peptide-Wiki\public\import-presets\generated\manifest.json)

Then open the app, go to `Documents`, and load the generated bundle from the `Generated bundles` panel.

Notes:

- `wordpress` is the current archive adapter for More Plates More Dates and Vigorous Steve
- `youtube-transcripts` expects local `yt-dlp` to be installed
- PubMed imports are abstract/title level unless you provide your own full PDFs separately
- Reddit imports are context-only and should be treated as anecdotal, not authoritative

### In-app pipeline runs

If `npm run server` is running, the Documents page can launch saved jobs directly from the UI.

This covers:

- PubMed searches
- Reddit subreddit searches
- More Plates More Dates archive pulls
- Vigorous Steve archive pulls
- YouTube transcript sweeps when `yt-dlp` is installed

The companion writes generated bundles to:

- [public/import-presets/generated](C:\Users\chris\Peptide-Wiki\public\import-presets\generated)

### Starter corpus bootstrap

To populate the vault aggressively with a broader starter batch from PubMed, More Plates More Dates, Vigorous Steve, and Reddit:

```bash
npm run bootstrap:corpus
```

This writes a combined external bundle such as:

- [2026-03-22-starter-external-corpus.json](C:\Users\chris\Peptide-Wiki\public\import-presets\generated\2026-03-22-starter-external-corpus.json)

### Local PDFs / files

Supported:

- PDF
- DOCX
- TXT
- MD
- JSON

Behavior:

- PDFs are parsed locally with `pdfjs-dist`
- DOCX files are parsed locally with `mammoth`
- text-based files are stored directly as extracted text
- imported documents are written to IndexedDB
- a bundled preset can import your provided Tattered FAQ and local Anabolics PDF staging data with one click

### Manual article import

This is now a fallback path, not the intended primary ingestion workflow.

1. Open the Documents page.
2. Use the manual article normalization card.
3. Paste URL, title, summary, and cleaned article text.
4. Save the normalized article to IndexedDB.

### Website import adapters

Adapter structure lives in [src/lib/importers.ts](C:\Users\chris\Peptide-Wiki\src\lib\importers.ts).

Included adapters:

- generic article
- More Plates More Dates style
- Vigorous Steve style

Current limitation:

- the browser app still does not scrape remote sources directly
- remote collection runs through the Node pipeline instead of client-side fetches
- richer site-specific extraction and citation chunking can be added later without changing the vault data model

### Transcript import

Manual transcript paste remains available for edge cases. The intended scalable path is the pipeline runner plus `youtube-transcripts` jobs.

1. Open the Documents page.
2. Use the manual transcript fallback panel.
3. Paste transcript text manually.
4. Save it as a searchable transcript record.

### Tattered FAQ import

The app seeds Tattered FAQ as a first-class private source record and the bundled preset importer now stages your local `tattered FAQ.docx` as:

1. a searchable primary document
2. FAQ-derived article records for major sections
3. contextual notes about evidence framing

All of those records are linked to `src-tanner-faq`.

### Provided local corpus preset

The repo includes a staged preset at:

- [public/import-presets/provided-corpus.json](C:\Users\chris\Peptide-Wiki\public\import-presets\provided-corpus.json)

It currently contains:

- your local `tattered FAQ.docx`
- a staged import of the first 160 pages from your local William Llewellyn Anabolics PDF
- FAQ-derived article records for major Tattered sections
- chunked Anabolics article records built from the staged PDF extraction
- contextual notes about evidence quality and extraction limits

Rebuild the preset from your local files with:

```bash
npm run import:provided-corpus
```

Optional:

- set `MAX_PDF_PAGES` before the command to stage more of the PDF text

### Bulk JSON import

The bulk importer accepts JSON payloads containing:

- `articles`
- `documents`
- `transcripts`
- `sources`
- `notes`
- `favorites`

## Export / Backup

The Notes page supports JSON export/import for local metadata.

Exported data includes:

- notes
- favorites
- settings
- chat sessions
- chat messages
- imported documents
- imported articles
- imported transcripts
- custom sources

Export/import helpers live in [src/lib/actions.ts](C:\Users\chris\Peptide-Wiki\src\lib\actions.ts).

## Sources & Citations

Source citations are typed and seeded in [src/data/seed.ts](C:\Users\chris\Peptide-Wiki\src\data\seed.ts).

Use citations to:

- attribute imported article text
- attribute document sections or pages
- attribute transcript timestamps
- show where source-backed statements come from

## Source-Aware Assistant Filtering

The assistant can be scoped by corpus or by selected sources.

Examples:

- Tattered FAQ only
- Vigorous Steve only
- More Plates More Dates only
- PubMed only
- Reddit / r/Steroids only
- documents only
- transcripts only
- notes only
- selected combinations of source records

This is handled through `scope` plus `selectedSourceIds` in the assistant panel.

## Recently Viewed / Favorites / Notes Workflow

- Detail pages write recent-view records locally
- recent-view tracking can also post into `/api/analytics/recent-views` when Vercel Blob is configured, which lets the public trend model merge shared production activity instead of staying purely device-local
- favorites are toggled per entity
- notes attach to compounds, sources, articles, documents, and transcripts
- all of that metadata is available offline

## Shared Trending Analytics

The repo now includes a production-ready shared recent-view path for traffic-based trending:

- API route: [api/analytics/recent-views.js](C:\Users\chris\Peptide-Wiki\api\analytics\recent-views.js)
- client utilities: [src/lib/shared-analytics.ts](C:\Users\chris\Peptide-Wiki\src\lib\shared-analytics.ts)
- merge hook: [src/hooks/use-shared-recent-views.ts](C:\Users\chris\Peptide-Wiki\src\hooks\use-shared-recent-views.ts)

When `BLOB_READ_WRITE_TOKEN` is available through Vercel Blob, recent public page views are written into a shared snapshot and merged back into the trend model. Without Blob configured, the app falls back cleanly to local-only recent activity.

## Accessibility

The app includes:

- semantic navigation structure
- keyboard shortcut for command palette (`Ctrl/Cmd + K`)
- visible focus handling on key controls
- high-contrast dark theme defaults
- form labels and readable spacing for dense research workflows

## Roadmap

- Add true embedding-backed retrieval and provider abstractions
- Add richer Tattered FAQ chunking and section import tooling
- Add site-specific extraction rules beyond generic WordPress ingestion
- Add PubMed PMID/DOI helpers, author metadata, and deeper literature linking
- Add richer YouTube channel import controls and better transcript metadata
- Add per-page compare presets and saved workspaces
- Add chunk-aware PDF citations beyond full-text preview
- Add route-level code splitting and manual chunk tuning
- Add Electron wrapper for a tighter desktop workflow
- Add richer settings and vault maintenance tools

## Current Limitations

- Assistant quality now depends on the configured local model and prompt quality rather than staying purely mocked
- Shared analytics code is implemented, but production multi-user trend ranking still requires a real Vercel Blob store configured on the project
- Website importers normalize records but do not fetch remote pages directly in browser-only mode
- PDF extraction works locally but page/chunk citations are not fully implemented yet
- Sci-Hub integration is intentionally not included; use PubMed indexing plus your own locally owned papers and PDFs instead
- The build still emits a chunk-size warning because the app has a large client-side footprint
