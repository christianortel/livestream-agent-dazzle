import { downloadJson, slugify, uid } from "@/lib/utils";
import type { GeneratedImportBundle, IngestionAdapter, IngestionJob } from "@/types/models";

export interface PipelineTemplate {
  id: string;
  label: string;
  adapter: IngestionAdapter;
  sourceId?: string;
  description: string;
  helperText: string;
  inputLabel: string;
  inputPlaceholder: string;
  targetLabel: string;
  targetPlaceholder: string;
  defaultTarget: string;
  defaultLimit: number;
  notes?: string;
  presets?: Array<{
    label: string;
    query: string;
    target?: string;
    limit?: number;
    sourceId?: string;
  }>;
}

export interface PipelineSweepPreset {
  id: string;
  label: string;
  description: string;
  items: Array<{
    templateId: string;
    query: string;
    target?: string;
    limit?: number;
    sourceId?: string;
  }>;
}

export const pipelineTemplates: PipelineTemplate[] = [
  {
    id: "pubmed-peptide",
    label: "PubMed literature search",
    adapter: "pubmed",
    sourceId: "src-pubmed",
    description:
      "Search PubMed by peptide or mechanism, pull title and abstract data, and normalize the results into vault articles.",
    helperText:
      "Uses NCBI E-utilities. Best for literature sweeps like BPC-157, tirzepatide, GH secretagogues, fertility, or bloodwork markers.",
    inputLabel: "Search query",
    inputPlaceholder: "bpc-157 OR body protective compound 157",
    targetLabel: "Corpus target",
    targetPlaceholder: "articles",
    defaultTarget: "articles",
    defaultLimit: 25,
    presets: [
      { label: "BPC-157", query: "bpc-157", limit: 20 },
      { label: "BPC-157 wound healing", query: "bpc-157 wound healing", limit: 20 },
      { label: "Tirzepatide fertility", query: "tirzepatide fertility", limit: 20 },
      { label: "Semaglutide obesity", query: "semaglutide obesity", limit: 20 },
      { label: "Retatrutide weight loss", query: "retatrutide weight loss", limit: 20 },
      { label: "Enclomiphene fertility", query: "enclomiphene fertility", limit: 20 },
      { label: "MK-677 growth hormone", query: "mk-677 growth hormone", limit: 20 },
      { label: "CJC-1295 growth hormone", query: "cjc-1295 growth hormone", limit: 20 },
      { label: "Ipamorelin growth hormone", query: "ipamorelin growth hormone", limit: 20 },
      { label: "Selank anxiety", query: "selank anxiety", limit: 20 },
      { label: "Semax neuroprotection", query: "semax neuroprotection", limit: 20 },
      { label: "Tesamorelin lipodystrophy", query: "tesamorelin hiv lipodystrophy", limit: 20 },
      { label: "Tesamorelin visceral adipose", query: "tesamorelin visceral adipose", limit: 20 },
      { label: "GHK-Cu wound healing", query: "ghk-cu wound healing", limit: 20 },
      { label: "GHK-Cu hair growth", query: "ghk-cu hair growth", limit: 20 },
      { label: "PT-141 hypoactive sexual desire", query: "pt-141 hypoactive sexual desire", limit: 20 },
      { label: "PT-141 desire", query: "pt-141 hypoactive sexual desire", limit: 20 },
      { label: "Cagrilintide obesity", query: "cagrilintide obesity", limit: 20 },
      { label: "Thymosin Alpha-1 immune", query: "thymosin alpha 1 immune", limit: 20 },
      { label: "Thymalin immune", query: "thymalin immune", limit: 20 },
      { label: "Epitalon aging", query: "epitalon aging", limit: 20 },
      { label: "Melanotan II tanning", query: "melanotan ii tanning", limit: 20 },
      { label: "Thymosin beta 4 wound healing", query: "thymosin beta 4 wound healing", limit: 20 },
    ],
  },
  {
    id: "reddit-steroids",
    label: "Reddit community context",
    adapter: "reddit",
    sourceId: "src-reddit-steroids",
    description:
      "Search a subreddit for anecdotal threads and normalize post bodies into searchable article-style records.",
    helperText:
      "Useful for context and pattern spotting, not truth. Good for r/Steroids or r/moreplatesmoredates searches around compounds and side effects.",
    inputLabel: "Search query",
    inputPlaceholder: "tirzepatide nausea, enclomiphene fertility, primo hair loss",
    targetLabel: "Subreddit",
    targetPlaceholder: "Steroids",
    defaultTarget: "Steroids",
    defaultLimit: 20,
    presets: [
      { label: "Steroids / tirzepatide", query: "tirzepatide", target: "Steroids", limit: 20 },
      { label: "MPMD subreddit / enclomiphene", query: "enclomiphene fertility", target: "moreplatesmoredates", limit: 20 },
      { label: "Steroids / hair loss", query: "primo hair loss", target: "Steroids", limit: 20 },
    ],
  },
  {
    id: "mpmd-archive",
    label: "More Plates More Dates archive import",
    adapter: "wordpress",
    sourceId: "src-mpmd",
    description:
      "Query the More Plates More Dates WordPress API and convert matching article records into your local article library.",
    helperText:
      "Best for broad imports such as semaglutide, peptides, hair loss, HCG, bloodwork, or TRT topics.",
    inputLabel: "Search query",
    inputPlaceholder: "semaglutide, hcg, enclomiphene, ghk-cu",
    targetLabel: "Site base URL",
    targetPlaceholder: "https://moreplatesmoredates.com",
    defaultTarget: "https://moreplatesmoredates.com",
    defaultLimit: 20,
    presets: [
      { label: "Semaglutide", query: "semaglutide", limit: 20 },
      { label: "BPC-157", query: "bpc-157", limit: 20 },
      { label: "HCG", query: "hcg", limit: 20 },
      { label: "Enclomiphene", query: "enclomiphene", limit: 20 },
      { label: "Hair loss", query: "hair loss", limit: 20 },
      { label: "MK-677", query: "mk-677", limit: 20 },
      { label: "CJC-1295", query: "cjc-1295", limit: 20 },
      { label: "Metformin", query: "metformin", limit: 20 },
      { label: "Cialis", query: "cialis", limit: 20 },
      { label: "HCG", query: "hcg", limit: 20 },
      { label: "Cognitive", query: "cognitive", limit: 20 },
      { label: "Blood pressure", query: "blood pressure", limit: 20 },
      { label: "Estrogen", query: "estrogen", limit: 20 },
      { label: "Sleep", query: "sleep", limit: 20 },
      { label: "Libido", query: "libido", limit: 20 },
      { label: "Testosterone", query: "testosterone", limit: 20 },
    ],
  },
  {
    id: "vigorous-steve-archive",
    label: "Vigorous Steve archive import",
    adapter: "wordpress",
    sourceId: "src-vigorous-steve",
    description:
      "Query Vigorous Steve's article library through the WordPress API and normalize matching posts into your vault.",
    helperText:
      "Useful for estrogen management, TRT, fertility, insulin sensitivity, or cycle-support archives.",
    inputLabel: "Search query",
    inputPlaceholder: "estrogen, insulin sensitivity, bloodwork, fertility",
    targetLabel: "Site base URL",
    targetPlaceholder: "https://vigoroussteve.com",
    defaultTarget: "https://vigoroussteve.com",
    defaultLimit: 20,
    presets: [
      { label: "Fertility", query: "fertility", limit: 20 },
      { label: "Bloodwork", query: "bloodwork", limit: 20 },
      { label: "Estrogen", query: "estrogen", limit: 20 },
      { label: "Insulin sensitivity", query: "insulin sensitivity", limit: 20 },
      { label: "Growth hormone", query: "growth hormone", limit: 20 },
      { label: "Prolactin", query: "prolactin", limit: 20 },
      { label: "Metformin", query: "metformin", limit: 20 },
      { label: "Cabergoline", query: "cabergoline", limit: 20 },
      { label: "Estrogen", query: "estrogen", limit: 20 },
      { label: "Fertility", query: "fertility", limit: 20 },
      { label: "Blood pressure", query: "blood pressure", limit: 20 },
      { label: "Testosterone", query: "testosterone", limit: 20 },
      { label: "Sleep", query: "sleep", limit: 20 },
      { label: "Hair loss", query: "hair loss", limit: 20 },
      { label: "Hematocrit", query: "hematocrit", limit: 20 },
      { label: "Cholesterol", query: "cholesterol", limit: 20 },
      { label: "Thyroid", query: "thyroid", limit: 20 },
    ],
  },
  {
    id: "youtube-transcripts",
    label: "YouTube transcript sweep",
    adapter: "youtube-transcripts",
    description:
      "Create a transcript pipeline job for a channel or video URL. Transcript extraction is delegated to local tooling such as yt-dlp.",
    helperText:
      "Use this for public creator ecosystems, podcast transcripts, and channel sweeps. The actual caption fetch runs in the Node pipeline, not the browser app.",
    inputLabel: "Search query",
    inputPlaceholder: "bpc-157, hcg, insulin sensitivity",
    targetLabel: "Channel or video URL",
    targetPlaceholder: "https://www.youtube.com/@VigorousSteve",
    defaultTarget: "https://www.youtube.com/@VigorousSteve",
    defaultLimit: 8,
    notes: "Requires local yt-dlp with transcript or auto-caption support.",
    presets: [
      {
        label: "Vigorous Steve / fertility",
        query: "fertility",
        target: "https://www.youtube.com/@VigorousSteve",
        limit: 8,
        sourceId: "src-vigorous-steve",
      },
      {
        label: "MPMD / HCG",
        query: "hcg",
        target: "https://www.youtube.com/@MorePlatesMoreDates",
        limit: 8,
        sourceId: "src-mpmd",
      },
      { label: "BPC-157 video", query: "bpc-157", target: "https://www.youtube.com/results?search_query=bpc-157", limit: 8 },
      {
        label: "Peptide Buddy / BPC-157",
        query: "bpc-157",
        target: "https://www.youtube.com/results?search_query=Peptide+Buddy+BPC-157",
        limit: 8,
        sourceId: "src-peptide-buddy",
      },
      {
        label: "Tanner Tattered / peptides",
        query: "peptides",
        target: "https://www.youtube.com/results?search_query=Tanner+Tattered+peptides",
        limit: 8,
        sourceId: "src-tanner-tattered",
      },
      {
        label: "Jacob Nachinson / peptides",
        query: "peptides",
        target: "https://www.youtube.com/@jacobnach",
        limit: 8,
        sourceId: "src-jacob-nach",
      },
      {
        label: "Tclinic USA / TRT",
        query: "trt",
        target: "https://www.youtube.com/results?search_query=Tclinic+USA+TRT",
        limit: 8,
        sourceId: "src-tclinic-usa",
      },
      {
        label: "The Man Lab / fertility",
        query: "fertility",
        target: "https://www.youtube.com/@the_manlab",
        limit: 8,
        sourceId: "src-the-man-lab",
      },
      {
        label: "Chase Irons / bloodwork",
        query: "bloodwork",
        target: "https://www.youtube.com/results?search_query=Chase+Irons+bloodwork",
        limit: 8,
        sourceId: "src-chase-irons",
      },
      {
        label: "Andrew Huberman / peptides",
        query: "peptides",
        target: "https://www.youtube.com/results?search_query=Andrew+Huberman+peptides",
        limit: 8,
        sourceId: "src-huberman",
      },
      {
        label: "Peter Attia / bloodwork",
        query: "bloodwork",
        target: "https://www.youtube.com/results?search_query=Peter+Attia+bloodwork",
        limit: 8,
        sourceId: "src-peter-attia",
      },
      {
        label: "Bryan Johnson / longevity",
        query: "longevity",
        target: "https://www.youtube.com/results?search_query=Bryan+Johnson+longevity",
        limit: 8,
        sourceId: "src-bryan-johnson",
      },
      {
        label: "Gary Brecka / Ultimate Human",
        query: "bloodwork",
        target: "https://www.youtube.com/results?search_query=Ultimate+Human+Gary+Brecka+bloodwork",
        limit: 8,
        sourceId: "src-ultimate-human",
      },
      {
        label: "Greg Doucette / bodybuilding",
        query: "bodybuilding",
        target: "https://www.youtube.com/results?search_query=Greg+Doucette+bodybuilding",
        limit: 8,
        sourceId: "src-greg-doucette",
      },
      {
        label: "Squat University / rehab",
        query: "rehab",
        target: "https://www.youtube.com/results?search_query=Squat+University+rehab",
        limit: 8,
        sourceId: "src-squat-university",
      },
    ],
  },
];

export const pipelineSweepPresets: PipelineSweepPreset[] = [
  {
    id: "fertility-research-sweep",
    label: "Fertility sweep",
    description:
      "Queue PubMed, Vigorous Steve, MPMD, Reddit, and YouTube jobs around fertility, HCG, and enclomiphene.",
    items: [
      { templateId: "pubmed-peptide", query: "enclomiphene fertility", limit: 20 },
      { templateId: "pubmed-peptide", query: "hcg fertility male", limit: 20 },
      { templateId: "vigorous-steve-archive", query: "fertility", limit: 20 },
      { templateId: "mpmd-archive", query: "hcg", limit: 20 },
      { templateId: "reddit-steroids", query: "enclomiphene fertility", target: "moreplatesmoredates", limit: 20 },
      { templateId: "youtube-transcripts", query: "fertility", target: "https://www.youtube.com/@VigorousSteve", limit: 8 },
    ],
  },
  {
    id: "glp1-research-sweep",
    label: "GLP-1 sweep",
    description:
      "Queue literature, archive, and community jobs for semaglutide, tirzepatide, and retatrutide coverage.",
    items: [
      { templateId: "pubmed-peptide", query: "semaglutide obesity", limit: 20 },
      { templateId: "pubmed-peptide", query: "tirzepatide obesity", limit: 20 },
      { templateId: "pubmed-peptide", query: "retatrutide weight loss", limit: 20 },
      { templateId: "mpmd-archive", query: "semaglutide", limit: 20 },
      { templateId: "vigorous-steve-archive", query: "insulin sensitivity", limit: 20 },
      { templateId: "reddit-steroids", query: "tirzepatide", target: "Steroids", limit: 20 },
    ],
  },
  {
    id: "peptide-recovery-sweep",
    label: "Recovery sweep",
    description:
      "Queue BPC-157, TB-500, GHK-Cu, and recovery-focused archive/literature jobs.",
    items: [
      { templateId: "pubmed-peptide", query: "bpc-157", limit: 20 },
      { templateId: "pubmed-peptide", query: "tb-500", limit: 20 },
      { templateId: "mpmd-archive", query: "ghk-cu", limit: 20 },
      { templateId: "mpmd-archive", query: "bpc-157", limit: 20 },
      { templateId: "youtube-transcripts", query: "bpc-157", target: "https://www.youtube.com/@MorePlatesMoreDates", limit: 8 },
    ],
  },
  {
    id: "growth-cognition-sweep",
    label: "Growth and cognition sweep",
    description:
      "Queue literature and archive jobs around growth hormone secretagogues, nootropics, and cognition-related peptides.",
    items: [
      { templateId: "pubmed-peptide", query: "mk-677 growth hormone", limit: 20 },
      { templateId: "pubmed-peptide", query: "cjc-1295 growth hormone", limit: 20 },
      { templateId: "pubmed-peptide", query: "ipamorelin growth hormone", limit: 20 },
      { templateId: "pubmed-peptide", query: "selank anxiety", limit: 20 },
      { templateId: "mpmd-archive", query: "mk-677", limit: 20 },
      { templateId: "vigorous-steve-archive", query: "growth hormone", limit: 20 },
      { templateId: "vigorous-steve-archive", query: "prolactin", limit: 20 },
    ],
  },
  {
    id: "metabolic-support-sweep",
    label: "Metabolic support sweep",
    description:
      "Queue literature and archive jobs around metformin, GLP-1s, insulin sensitivity, and metabolic support topics.",
    items: [
      { templateId: "pubmed-peptide", query: "semaglutide obesity", limit: 20 },
      { templateId: "pubmed-peptide", query: "tirzepatide obesity", limit: 20 },
      { templateId: "pubmed-peptide", query: "tesamorelin hiv lipodystrophy", limit: 20 },
      { templateId: "mpmd-archive", query: "metformin", limit: 20 },
      { templateId: "mpmd-archive", query: "semaglutide", limit: 20 },
      { templateId: "vigorous-steve-archive", query: "insulin sensitivity", limit: 20 },
      { templateId: "vigorous-steve-archive", query: "metformin", limit: 20 },
    ],
  },
  {
    id: "sexual-health-prolactin-sweep",
    label: "Sexual health and prolactin sweep",
    description:
      "Queue literature and archive jobs around PT-141, Cialis, cabergoline, prolactin, and sexual-function support topics.",
    items: [
      { templateId: "pubmed-peptide", query: "pt-141 sexual function", limit: 20 },
      { templateId: "pubmed-peptide", query: "enclomiphene fertility", limit: 20 },
      { templateId: "mpmd-archive", query: "cialis", limit: 20 },
      { templateId: "mpmd-archive", query: "hcg", limit: 20 },
      { templateId: "vigorous-steve-archive", query: "cabergoline", limit: 20 },
      { templateId: "vigorous-steve-archive", query: "prolactin", limit: 20 },
      { templateId: "youtube-transcripts", query: "cabergoline prolactin", target: "https://www.youtube.com/@VigorousSteve", limit: 8 },
    ],
  },
  {
    id: "recovery-regeneration-sweep",
    label: "Recovery and regeneration sweep",
    description:
      "Queue literature and archive jobs around BPC-157, TB-500, GHK-Cu, and tissue-repair related topics.",
    items: [
      { templateId: "pubmed-peptide", query: "bpc-157 wound healing", limit: 20 },
      { templateId: "pubmed-peptide", query: "tb-500 wound healing", limit: 20 },
      { templateId: "pubmed-peptide", query: "ghk-cu wound healing", limit: 20 },
      { templateId: "mpmd-archive", query: "bpc-157", limit: 20 },
      { templateId: "mpmd-archive", query: "ghk-cu", limit: 20 },
      { templateId: "youtube-transcripts", query: "bpc-157", target: "https://www.youtube.com/@MorePlatesMoreDates", limit: 8 },
    ],
  },
  {
    id: "bloodwork-cardiovascular-sweep",
    label: "Bloodwork and cardiovascular sweep",
    description:
      "Queue archive and literature jobs around blood pressure, bloodwork markers, TRT support, and cardiometabolic management.",
    items: [
      { templateId: "pubmed-peptide", query: "semaglutide obesity", limit: 20 },
      { templateId: "pubmed-peptide", query: "tesamorelin visceral adipose", limit: 20 },
      { templateId: "mpmd-archive", query: "trt", limit: 20 },
      { templateId: "mpmd-archive", query: "cialis", limit: 20 },
      { templateId: "vigorous-steve-archive", query: "bloodwork", limit: 20 },
      { templateId: "vigorous-steve-archive", query: "blood pressure", limit: 20 },
      { templateId: "vigorous-steve-archive", query: "insulin sensitivity", limit: 20 },
    ],
  },
  {
    id: "hair-appearance-sweep",
    label: "Hair and appearance sweep",
    description:
      "Queue literature and archive jobs around hair growth, hair loss, GHK-Cu, and cosmetic-support topics.",
    items: [
      { templateId: "pubmed-peptide", query: "ghk-cu hair growth", limit: 20 },
      { templateId: "pubmed-peptide", query: "cagrilintide obesity", limit: 20 },
      { templateId: "mpmd-archive", query: "hair loss", limit: 20 },
      { templateId: "mpmd-archive", query: "blood pressure", limit: 20 },
      { templateId: "vigorous-steve-archive", query: "hair loss", limit: 20 },
      { templateId: "youtube-transcripts", query: "hair loss", target: "https://www.youtube.com/@MorePlatesMoreDates", limit: 8 },
    ],
  },
  {
    id: "immune-longevity-sweep",
    label: "Immune and longevity sweep",
    description:
      "Queue literature and archive jobs around thymic peptides, immune support, aging, sleep, and hematology support topics.",
    items: [
      { templateId: "pubmed-peptide", query: "thymosin alpha 1 immune", limit: 20 },
      { templateId: "pubmed-peptide", query: "thymalin immune", limit: 20 },
      { templateId: "pubmed-peptide", query: "epitalon aging", limit: 20 },
      { templateId: "mpmd-archive", query: "sleep", limit: 20 },
      { templateId: "vigorous-steve-archive", query: "hematocrit", limit: 20 },
      { templateId: "vigorous-steve-archive", query: "bloodwork", limit: 20 },
    ],
  },
  {
    id: "lipids-libido-sweep",
    label: "Lipids and libido sweep",
    description:
      "Queue literature and archive jobs around libido, sexual-support, cholesterol, and lipid-marker management topics.",
    items: [
      { templateId: "pubmed-peptide", query: "pt-141 hypoactive sexual desire", limit: 20 },
      { templateId: "pubmed-peptide", query: "melanotan ii tanning", limit: 20 },
      { templateId: "mpmd-archive", query: "libido", limit: 20 },
      { templateId: "mpmd-archive", query: "cialis", limit: 20 },
      { templateId: "vigorous-steve-archive", query: "cholesterol", limit: 20 },
      { templateId: "vigorous-steve-archive", query: "blood pressure", limit: 20 },
    ],
  },
  {
    id: "thyroid-androgen-sweep",
    label: "Thyroid and androgen sweep",
    description:
      "Queue literature and archive jobs around thyroid function, testosterone, androgen support, and related endocrine optimization topics.",
    items: [
      { templateId: "mpmd-archive", query: "testosterone", limit: 20 },
      { templateId: "vigorous-steve-archive", query: "thyroid", limit: 20 },
      { templateId: "vigorous-steve-archive", query: "hematocrit", limit: 20 },
      { templateId: "vigorous-steve-archive", query: "cholesterol", limit: 20 },
      { templateId: "pubmed-peptide", query: "tesamorelin visceral adipose", limit: 20 },
      { templateId: "pubmed-peptide", query: "mk-677 growth hormone", limit: 20 },
    ],
  },
  {
    id: "ped-bodybuilding-creator-sweep",
    label: "PED and bodybuilding creator sweep",
    description:
      "Queue creator, archive, and community jobs around bodybuilding, PED use, bloodwork, cycle support, and practical performance education.",
    items: [
      { templateId: "vigorous-steve-archive", query: "bloodwork", limit: 20 },
      { templateId: "vigorous-steve-archive", query: "cholesterol", limit: 20 },
      { templateId: "mpmd-archive", query: "testosterone", limit: 20 },
      { templateId: "mpmd-archive", query: "hair loss", limit: 20 },
      {
        templateId: "youtube-transcripts",
        query: "bloodwork",
        target: "https://www.youtube.com/results?search_query=Chase+Irons+bloodwork",
        limit: 8,
        sourceId: "src-chase-irons",
      },
      {
        templateId: "youtube-transcripts",
        query: "bodybuilding",
        target: "https://www.youtube.com/results?search_query=Greg+Doucette+bodybuilding",
        limit: 8,
        sourceId: "src-greg-doucette",
      },
      {
        templateId: "youtube-transcripts",
        query: "trt",
        target: "https://www.youtube.com/results?search_query=Tclinic+USA+TRT",
        limit: 8,
        sourceId: "src-tclinic-usa",
      },
    ],
  },
  {
    id: "peptide-creator-sweep",
    label: "Peptide creator sweep",
    description:
      "Queue peptide-first creator channels and related transcript jobs so the public research layer grows around recognizable peptide educators.",
    items: [
      {
        templateId: "youtube-transcripts",
        query: "bpc-157",
        target: "https://www.youtube.com/results?search_query=Peptide+Buddy+BPC-157",
        limit: 8,
        sourceId: "src-peptide-buddy",
      },
      {
        templateId: "youtube-transcripts",
        query: "peptides",
        target: "https://www.youtube.com/@jacobnach",
        limit: 8,
        sourceId: "src-jacob-nach",
      },
      {
        templateId: "youtube-transcripts",
        query: "fertility",
        target: "https://www.youtube.com/@the_manlab",
        limit: 8,
        sourceId: "src-the-man-lab",
      },
      { templateId: "pubmed-peptide", query: "bpc-157 wound healing", limit: 20 },
      { templateId: "pubmed-peptide", query: "pt-141 hypoactive sexual desire", limit: 20 },
      { templateId: "mpmd-archive", query: "bpc-157", limit: 20 },
    ],
  },
  {
    id: "longevity-health-creator-sweep",
    label: "Longevity and health creator sweep",
    description:
      "Queue creator transcript jobs around longevity, biomarkers, sleep, training, and public health optimization content.",
    items: [
      {
        templateId: "youtube-transcripts",
        query: "peptides",
        target: "https://www.youtube.com/results?search_query=Andrew+Huberman+peptides",
        limit: 8,
        sourceId: "src-huberman",
      },
      {
        templateId: "youtube-transcripts",
        query: "bloodwork",
        target: "https://www.youtube.com/results?search_query=Peter+Attia+bloodwork",
        limit: 8,
        sourceId: "src-peter-attia",
      },
      {
        templateId: "youtube-transcripts",
        query: "longevity",
        target: "https://www.youtube.com/results?search_query=Bryan+Johnson+longevity",
        limit: 8,
        sourceId: "src-bryan-johnson",
      },
      {
        templateId: "youtube-transcripts",
        query: "longevity",
        target: "https://www.youtube.com/results?search_query=David+Sinclair+longevity",
        limit: 8,
        sourceId: "src-david-sinclair",
      },
      {
        templateId: "youtube-transcripts",
        query: "fasting longevity",
        target: "https://www.youtube.com/results?search_query=Valter+Longo+fasting+longevity",
        limit: 8,
        sourceId: "src-valter-longo",
      },
      {
        templateId: "youtube-transcripts",
        query: "bloodwork",
        target: "https://www.youtube.com/results?search_query=Ultimate+Human+Gary+Brecka+bloodwork",
        limit: 8,
        sourceId: "src-ultimate-human",
      },
    ],
  },
];

export function createIngestionJob(
  template: PipelineTemplate,
  input: { query: string; target?: string; limit?: number; sourceId?: string },
): IngestionJob {
  const now = new Date().toISOString();
  return {
    id: uid("job"),
    name: `${template.label} - ${input.query || template.defaultTarget}`,
    adapter: template.adapter,
    sourceId: input.sourceId ?? template.sourceId,
    query: input.query.trim(),
    target: (input.target || template.defaultTarget).trim(),
    status: "ready",
    notes: template.notes,
    config: {
      limit: input.limit ?? template.defaultLimit,
      templateId: template.id,
    },
    createdAt: now,
    updatedAt: now,
  };
}

export function createIngestionJobsFromSweep(preset: PipelineSweepPreset) {
  return preset.items.flatMap((item) => {
    const template = pipelineTemplates.find((entry) => entry.id === item.templateId);
    if (!template) return [];
    return [
      createIngestionJob(template, {
        query: item.query,
        target: item.target ?? template.defaultTarget,
        limit: item.limit ?? template.defaultLimit,
        sourceId: item.sourceId ?? template.sourceId,
      }),
    ];
  });
}

export function buildPipelineCommand(job: IngestionJob) {
  const parts = [
    "npm run import:pipeline --",
    `--adapter ${job.adapter}`,
    job.query ? `--query "${job.query.replace(/"/g, '\\"')}"` : "",
    job.target ? `--target "${job.target.replace(/"/g, '\\"')}"` : "",
    job.sourceId ? `--source ${job.sourceId}` : "",
    job.config.limit ? `--limit ${job.config.limit}` : "",
    `--label "${job.name.replace(/"/g, '\\"')}"`,
  ].filter(Boolean);

  return parts.join(" ");
}

export function exportIngestionJob(job: IngestionJob) {
  downloadJson(`${slugify(job.name)}.job.json`, job);
}

export async function loadGeneratedBundles() {
  const response = await fetch("/import-presets/generated/manifest.json", {
    cache: "no-store",
  });

  if (!response.ok) {
    return [] as GeneratedImportBundle[];
  }

  return (await response.json()) as GeneratedImportBundle[];
}
