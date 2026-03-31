import { ArrowRight, Bot, Calculator, Search, Sparkles } from "lucide-react";
import { motion } from "framer-motion";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { BrandLockup } from "@/components/brand-lockup";
import GlassSurface from "@/components/effects/glass-surface";
import Lightning from "@/components/effects/lightning";
import { TextType } from "@/components/effects/text-type";
import { useVaultData } from "@/hooks/use-vault-data";
import {
  getCreatorRefreshCadenceRollup,
  getCreatorRefreshPriorityPreview,
  getTrendingPeptides,
} from "@/lib/catalog";

const typedSuggestions = [
  "Search peptides, categories, vendors, and research...",
  "BPC-157, TB-500, Tesamorelin, Ipamorelin...",
  "Growth hormone support, recovery, GLP-1, longevity...",
  "Vendors, COAs, bloodwork topics, creator insights...",
];

const landingGlassProps = {
  backgroundOpacity: 0.1,
  saturation: 1,
  borderWidth: 0.07,
  brightness: 50,
  opacity: 0.93,
  blur: 11,
  displace: 0.5,
  distortionScale: -180,
  redOffset: 0,
  greenOffset: 10,
  blueOffset: 20,
  mixBlendMode: "screen" as const,
};

function useTypedText(values: string[]) {
  const [valueIndex, setValueIndex] = useState(0);
  const [typedText, setTypedText] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const current = values[valueIndex] ?? "";
    const typingComplete = typedText === current;
    const deletingComplete = typedText.length === 0;

    let timeout = 70;
    if (!isDeleting && typingComplete) timeout = 1400;
    if (isDeleting) timeout = 28;

    const timer = window.setTimeout(() => {
      if (!isDeleting && !typingComplete) {
        setTypedText(current.slice(0, typedText.length + 1));
        return;
      }

      if (!isDeleting && typingComplete) {
        setIsDeleting(true);
        return;
      }

      if (isDeleting && !deletingComplete) {
        setTypedText(current.slice(0, typedText.length - 1));
        return;
      }

      setIsDeleting(false);
      setValueIndex((index) => (index + 1) % values.length);
    }, timeout);

    return () => window.clearTimeout(timer);
  }, [isDeleting, typedText, valueIndex, values]);

  return typedText;
}

export function LandingPage() {
  const data = useVaultData();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const typedText = useTypedText(typedSuggestions);

  const trendingPeptideFeed = useMemo(() => getTrendingPeptides(data, 5), [data]);
  const creatorFreshnessRollup = useMemo(
    () => getCreatorRefreshCadenceRollup(data),
    [data.sources, data.articles, data.documents, data.transcripts],
  );
  const creatorRefreshPriorityPreview = useMemo(
    () => getCreatorRefreshPriorityPreview(data, 3),
    [data.sources, data.articles, data.documents, data.transcripts],
  );

  const featuredCategories = data.categories.filter((item) => item.featured).slice(0, 4);

  function openQuery(path: string) {
    const nextQuery = query.trim();
    navigate(nextQuery ? `${path}?q=${encodeURIComponent(nextQuery)}` : path);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    openQuery("/peptides");
  }

  return (
    <div className="relative min-h-screen overflow-hidden">
      <div className="absolute inset-0 bg-[linear-gradient(180deg,#07111d_0%,#08131f_40%,#050b14_100%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_14%_16%,rgba(123,228,255,0.13),transparent_22%),radial-gradient(circle_at_82%_18%,rgba(96,168,255,0.08),transparent_20%),radial-gradient(circle_at_50%_76%,rgba(36,112,196,0.09),transparent_28%),radial-gradient(circle_at_48%_34%,rgba(255,255,255,0.04),transparent_18%)]" />
      <div className="absolute inset-0 overflow-hidden opacity-100">
        <Lightning hue={210} intensity={0.3} size={2} speed={0.5} xOffset={0} />
      </div>
      <div className="absolute left-[-10%] top-[8%] h-[32rem] w-[32rem] rounded-full bg-cyan-300/8 blur-[140px]" />
      <div className="absolute right-[-8%] top-[10%] h-[26rem] w-[26rem] rounded-full bg-sky-400/6 blur-[130px]" />
      <div className="absolute bottom-[-10%] left-[22%] h-[24rem] w-[36rem] rounded-full bg-blue-500/8 blur-[160px]" />
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(3,7,14,0.03),rgba(4,8,16,0.14)_44%,rgba(2,5,10,0.42))]" />

      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-7xl flex-col px-5 pb-10 pt-7 sm:px-8 lg:px-10">
        <header className="flex flex-col items-stretch gap-4 sm:flex-row sm:items-center sm:justify-between">
          <Link className="inline-flex items-center text-white" to="/home">
            <BrandLockup />
          </Link>

          <div className="grid w-full max-w-[18rem] grid-cols-3 justify-items-center gap-2 self-center sm:flex sm:w-auto sm:max-w-none sm:flex-wrap sm:items-center sm:justify-end sm:justify-items-stretch sm:flex-nowrap">
            <GlassSurface
              {...landingGlassProps}
              borderRadius={50}
              className="landing-glass-inline"
              height="auto"
              style={{ width: "fit-content" }}
              width="fit-content"
            >
              <Link
                aria-label="Calculator"
                className="landing-header-glass-link inline-flex items-center justify-center px-3 py-2.5 text-white transition hover:text-cyan-100 sm:px-4 sm:py-3"
                to="/calculator"
              >
                <Calculator className="h-5 w-5" />
              </Link>
            </GlassSurface>

            <GlassSurface
              {...landingGlassProps}
              borderRadius={50}
              className="landing-glass-inline landing-glass-nav"
              height="auto"
              style={{ width: "fit-content" }}
              width="fit-content"
            >
              <Link
                aria-label="Assistant"
                className="landing-header-glass-link inline-flex items-center justify-center px-3 py-2.5 text-white transition hover:text-cyan-100 sm:px-4 sm:py-3"
                to="/assistant"
              >
                <Bot className="h-5 w-5" />
              </Link>
            </GlassSurface>

            <GlassSurface
              {...landingGlassProps}
              borderRadius={50}
              className="landing-glass-inline landing-glass-nav"
              height="auto"
              style={{ width: "fit-content" }}
              width="fit-content"
            >
              <Link
                className="landing-header-glass-link inline-flex items-center justify-center whitespace-nowrap px-3 py-2.5 text-xs font-semibold uppercase tracking-[0.08em] text-white transition hover:text-cyan-100 sm:px-5 sm:py-3 sm:text-sm"
                to="/home"
              >
                Enter Site
              </Link>
            </GlassSurface>
          </div>
        </header>

        <div className="flex flex-1 items-center justify-center py-14">
          <div className="w-full max-w-[18.5rem] text-center sm:max-w-4xl">
            <motion.div
              animate={{ opacity: 1, y: 0 }}
              className="flex justify-center"
              initial={{ opacity: 0, y: 12 }}
              transition={{ duration: 0.45 }}
            >
              <GlassSurface
                {...landingGlassProps}
                borderRadius={50}
                className="landing-glass-inline landing-glass-badge"
                height="auto"
                style={{ width: "min(100%, 42rem)" }}
                width="min(100%, 42rem)"
              >
                <div className="inline-flex w-full items-center justify-center gap-2 px-3 py-2 text-center text-[9px] uppercase leading-5 tracking-[0.13em] text-cyan-100/70 sm:px-4 sm:text-[11px] sm:tracking-[0.28em]">
                  <Sparkles className="h-3.5 w-3.5" />
                  AI-powered peptide, PED, and performance answers
                </div>
              </GlassSurface>
            </motion.div>

            <motion.h1
              animate={{ opacity: 1, y: 0 }}
              className="mt-8 text-[clamp(1.82rem,7.3vw,4.8rem)] font-semibold tracking-[-0.06em] text-white sm:text-6xl lg:text-7xl"
              initial={{ opacity: 0, y: 18 }}
              transition={{ duration: 0.55, delay: 0.06 }}
            >
              <span className="block">Search the peptide</span>
              <span className="block">and performance</span>
              <TextType
                as="span"
                className="mt-1 inline-block landing-hero-type"
                cursorBlinkDuration={0.7}
                cursorCharacter="_"
                deletingSpeed={38}
                pauseDuration={1700}
                showCursor
                text={["world in one place.", "research in one place.", "answers in one place."]}
                typingSpeed={68}
                variableSpeed={{ min: 54, max: 88 }}
              />
            </motion.h1>

            <motion.p
              animate={{ opacity: 1, y: 0 }}
              className="mx-auto mt-5 max-w-[18rem] text-sm leading-8 text-slate-300 sm:max-w-2xl sm:text-lg"
              initial={{ opacity: 0, y: 18 }}
              transition={{ duration: 0.55, delay: 0.12 }}
            >
              Explore compounds, studies, vendors, categories, bloodwork topics, and creator-backed answers built for lifters, coaches, and performance-focused researchers.
            </motion.p>

            <motion.form
              animate={{ opacity: 1, y: 0 }}
              className="mx-auto mt-10 max-w-3xl"
              initial={{ opacity: 0, y: 20 }}
              onSubmit={handleSubmit}
              transition={{ duration: 0.55, delay: 0.18 }}
            >
              <GlassSurface
                {...landingGlassProps}
                borderRadius={50}
                className="landing-search-glass"
                height="auto"
                style={{ width: "100%" }}
                width="100%"
              >
                <div className="landing-search-shell flex w-full items-center gap-3 rounded-[1.8rem] px-4 py-3 sm:px-5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-cyan-300/12 bg-cyan-400/10 text-cyan-200 sm:h-11 sm:w-11">
                    <Search className="h-5 w-5" />
                  </div>
                  <div className="relative min-w-0 flex-1">
                    <input
                      className="h-10 w-full bg-transparent text-sm text-white outline-none placeholder:text-transparent sm:h-12 sm:text-lg"
                      onChange={(event) => setQuery(event.target.value)}
                      placeholder={typedSuggestions[0]}
                      value={query}
                    />
                    {!query ? (
                      <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center text-left text-xs text-slate-400 sm:text-base">
                        <span>{typedText}</span>
                        <span className="landing-type-caret ml-1 h-5 w-px bg-cyan-200/70" />
                      </div>
                    ) : null}
                  </div>
                  <button
                    className="hidden h-11 items-center rounded-2xl bg-cyan-300 px-6 text-sm font-semibold text-slate-950 transition hover:bg-cyan-200 sm:inline-flex"
                    type="submit"
                  >
                    Search
                  </button>
                </div>
              </GlassSurface>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
                {[
                  { label: "Search compounds", path: "/peptides" },
                  { label: "Search vendors", path: "/vendors" },
                  { label: "Search research", path: "/research" },
                ].map((action) => (
                  <GlassSurface
                    {...landingGlassProps}
                    borderRadius={50}
                    className="landing-glass-inline landing-glass-chip"
                    height="auto"
                    key={action.path}
                    style={{ width: "fit-content" }}
                    width="fit-content"
                  >
                    <button
                      className="inline-flex items-center rounded-full px-3.5 py-2 text-sm font-medium text-white transition hover:text-cyan-100"
                      onClick={() => openQuery(action.path)}
                      type="button"
                    >
                      {action.label}
                    </button>
                  </GlassSurface>
                ))}
              </div>
            </motion.form>

            <motion.div
              animate={{ opacity: 1, y: 0 }}
              className="mt-10 space-y-4"
              initial={{ opacity: 0, y: 20 }}
              transition={{ duration: 0.55, delay: 0.24 }}
            >
              <div className="flex flex-wrap items-center justify-center gap-2 text-sm text-slate-300">
                <span className="font-medium text-cyan-100">
                  {trendingPeptideFeed.mode === "activity" ? "Trending now:" : "Popular now:"}
                </span>
                {trendingPeptideFeed.items.map((item) => (
                  <GlassSurface
                    {...landingGlassProps}
                    borderRadius={50}
                    className="landing-glass-inline landing-glass-chip"
                    height="auto"
                    key={item.id}
                    style={{ width: "fit-content" }}
                    width="fit-content"
                  >
                    <Link
                      className="rounded-full px-3 py-1 text-cyan-100 transition hover:text-cyan-50"
                      to={`/peptides/${item.slug}`}
                    >
                      {item.name}
                    </Link>
                  </GlassSurface>
                ))}
                <Link className="inline-flex items-center text-cyan-300" to="/peptides">
                  View all
                  <ArrowRight className="ml-1 h-3.5 w-3.5" />
                </Link>
              </div>
              <div className="text-center text-xs text-slate-400">
                {trendingPeptideFeed.mode === "activity"
                  ? `Based on recent local browsing activity across ${trendingPeptideFeed.activePeptideCount} compounds and related pages.`
                  : "Until traffic builds up, this list falls back to the strongest-covered starter compounds."}
              </div>

              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <GlassSurface
                  {...landingGlassProps}
                  borderRadius={28}
                  className="landing-glass-inline"
                  height="auto"
                  style={{ width: "100%" }}
                  width="100%"
                >
                  <div className="px-4 py-4 text-left">
                    <div className="text-[10px] uppercase tracking-[0.22em] text-rose-100/80">Overdue now</div>
                    <div className="mt-2 text-2xl font-semibold text-white">{creatorFreshnessRollup.overdue}</div>
                    <div className="mt-2 text-xs leading-6 text-slate-300">Creator lanes that need another pass first.</div>
                  </div>
                </GlassSurface>
                <GlassSurface
                  {...landingGlassProps}
                  borderRadius={28}
                  className="landing-glass-inline"
                  height="auto"
                  style={{ width: "100%" }}
                  width="100%"
                >
                  <div className="px-4 py-4 text-left">
                    <div className="text-[10px] uppercase tracking-[0.22em] text-amber-100/80">Due soon</div>
                    <div className="mt-2 text-2xl font-semibold text-white">{creatorFreshnessRollup.dueSoon}</div>
                    <div className="mt-2 text-xs leading-6 text-slate-300">Lanes nearing the end of their current review window.</div>
                  </div>
                </GlassSurface>
                <GlassSurface
                  {...landingGlassProps}
                  borderRadius={28}
                  className="landing-glass-inline"
                  height="auto"
                  style={{ width: "100%" }}
                  width="100%"
                >
                  <div className="px-4 py-4 text-left">
                    <div className="text-[10px] uppercase tracking-[0.22em] text-emerald-100/80">Healthy now</div>
                    <div className="mt-2 text-2xl font-semibold text-white">{creatorFreshnessRollup.healthy}</div>
                    <div className="mt-2 text-xs leading-6 text-slate-300">
                      Lanes still inside cadence across {creatorFreshnessRollup.tracked} tracked sources.
                    </div>
                  </div>
                </GlassSurface>
                <GlassSurface
                  {...landingGlassProps}
                  borderRadius={28}
                  className="landing-glass-inline"
                  height="auto"
                  style={{ width: "100%" }}
                  width="100%"
                >
                  <div className="px-4 py-4 text-left">
                    <div className="text-[10px] uppercase tracking-[0.22em] text-cyan-100/80">Thin import depth</div>
                    <div className="mt-2 text-2xl font-semibold text-white">{creatorFreshnessRollup.thinImportDepth}</div>
                    <div className="mt-2 text-xs leading-6 text-slate-300">
                      Lanes where linked reading is already strong but imported depth still needs another pass.
                    </div>
                  </div>
                </GlassSurface>
              </div>

              {creatorRefreshPriorityPreview.length ? (
                <div className="grid gap-3 pt-4 md:grid-cols-3">
                  {creatorRefreshPriorityPreview.map((item) => (
                    <GlassSurface
                      {...landingGlassProps}
                      borderRadius={24}
                      className="landing-glass-inline"
                      height="auto"
                      key={item.sourceId}
                      style={{ width: "100%" }}
                      width="100%"
                    >
                      <div className="px-4 py-4 text-left">
                        <div className="text-sm font-semibold text-white">{item.sourceName}</div>
                        <div className="mt-2 text-[10px] uppercase tracking-[0.22em] text-cyan-100/80">{item.reason}</div>
                        <div className="mt-2 text-xs leading-6 text-slate-300">
                          {item.importedRecords} imported • {item.linkedRecords} linked
                        </div>
                      </div>
                    </GlassSurface>
                  ))}
                </div>
              ) : null}

              <div className="flex flex-wrap items-center justify-center gap-2 text-sm text-slate-300">
                <span className="font-medium text-cyan-100">Categories:</span>
                {featuredCategories.map((item) => (
                  <GlassSurface
                    {...landingGlassProps}
                    borderRadius={50}
                    className="landing-glass-inline landing-glass-chip"
                    height="auto"
                    key={item.id}
                    style={{ width: "fit-content" }}
                    width="fit-content"
                  >
                    <Link className="rounded-full px-3 py-1 text-slate-200 transition hover:text-white" to={`/categories/${item.slug}`}>
                      {item.name}
                    </Link>
                  </GlassSurface>
                ))}
                <Link className="inline-flex items-center text-cyan-300" to="/categories">
                  View all
                  <ArrowRight className="ml-1 h-3.5 w-3.5" />
                </Link>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
}
