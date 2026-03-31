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
        target: "https://www.youtube.com/watch?v=KXOx2jQdk4A",
        limit: 8,
        sourceId: "src-tclinic-usa",
      },
      {
        label: "The Man Lab / testosterone",
        query: "testosterone",
        target: "https://www.youtube.com/@the_manlab/videos",
        limit: 8,
        sourceId: "src-the-man-lab",
      },
      {
        label: "Chase Irons / bloodwork",
        query: "bloodwork",
        target: "https://www.youtube.com/watch?v=rYhIoZYgAPw",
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
        query: "lab tests",
        target: "https://www.youtube.com/watch?v=lY4L-hLxRlk",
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
        query: "peptides",
        target: "https://www.youtube.com/watch?v=Kfz_9xDyjL4",
        limit: 8,
        sourceId: "src-ultimate-human",
      },
      {
        label: "Greg Doucette / bodybuilding",
        query: "build muscle",
        target: "https://www.youtube.com/watch?v=OrUGo-uxG3o",
        limit: 8,
        sourceId: "src-greg-doucette",
      },
      {
        label: "Squat University / rehab",
        query: "tendon",
        target: "https://www.youtube.com/watch?v=0M0zzzhI82c",
        limit: 8,
        sourceId: "src-squat-university",
      },
    ],
  },
];

export const pipelineSweepPresets: PipelineSweepPreset[] = [
  {
    id: "creator-phase-1-sweep",
    label: "Creator Phase 1 sweep",
    description:
      "Run the first creator-backed expansion pass across MPMD, Vigorous Steve, Tanner/Tattered, Tclinic USA, The Man Lab, Chase Irons, and Peptide Buddy using the currently verified working targets.",
    items: [
      { templateId: "mpmd-archive", query: "testosterone", limit: 20, sourceId: "src-mpmd" },
      {
        templateId: "youtube-transcripts",
        query: "testosterone",
        target: "https://www.youtube.com/results?search_query=More+Plates+More+Dates+testosterone",
        limit: 8,
        sourceId: "src-mpmd",
      },
      { templateId: "vigorous-steve-archive", query: "fertility", limit: 20, sourceId: "src-vigorous-steve" },
      {
        templateId: "youtube-transcripts",
        query: "prolactin",
        target: "https://www.youtube.com/results?search_query=Vigorous+Steve+prolactin",
        limit: 8,
        sourceId: "src-vigorous-steve",
      },
      {
        templateId: "youtube-transcripts",
        query: "peptides",
        target: "https://www.youtube.com/results?search_query=Tanner+Tattered+peptides",
        limit: 8,
        sourceId: "src-tanner-tattered",
      },
      {
        templateId: "youtube-transcripts",
        query: "testosterone",
        target: "https://www.youtube.com/watch?v=KXOx2jQdk4A",
        limit: 8,
        sourceId: "src-tclinic-usa",
      },
      {
        templateId: "youtube-transcripts",
        query: "testosterone",
        target: "https://www.youtube.com/@the_manlab/videos",
        limit: 8,
        sourceId: "src-the-man-lab",
      },
      {
        templateId: "youtube-transcripts",
        query: "bloodwork",
        target: "https://www.youtube.com/watch?v=rYhIoZYgAPw",
        limit: 8,
        sourceId: "src-chase-irons",
      },
      {
        templateId: "youtube-transcripts",
        query: "bpc-157",
        target: "https://www.youtube.com/results?search_query=Peptide+Buddy+BPC-157",
        limit: 8,
        sourceId: "src-peptide-buddy",
      },
    ],
  },
  {
    id: "creator-phase-1-mpmd",
    label: "Creator Phase 1 - More Plates More Dates",
    description: "Run the Phase 1 archive and transcript pass for More Plates More Dates.",
    items: [
      { templateId: "mpmd-archive", query: "testosterone", limit: 20, sourceId: "src-mpmd" },
      {
        templateId: "youtube-transcripts",
        query: "testosterone",
        target: "https://www.youtube.com/results?search_query=More+Plates+More+Dates+testosterone",
        limit: 8,
        sourceId: "src-mpmd",
      },
    ],
  },
  {
    id: "creator-phase-1-tanner-tattered",
    label: "Creator Phase 1 - Tanner/Tattered",
    description: "Run the Phase 1 public interview and transcript pass for Tanner/Tattered coverage.",
    items: [
      {
        templateId: "youtube-transcripts",
        query: "peptides",
        target: "https://www.youtube.com/results?search_query=Tanner+Tattered+peptides",
        limit: 8,
        sourceId: "src-tanner-tattered",
      },
    ],
  },
  {
    id: "creator-phase-1-vigorous-steve",
    label: "Creator Phase 1 - Vigorous Steve",
    description: "Run the Phase 1 archive and transcript pass for Vigorous Steve.",
    items: [
      { templateId: "vigorous-steve-archive", query: "fertility", limit: 20, sourceId: "src-vigorous-steve" },
      {
        templateId: "youtube-transcripts",
        query: "prolactin",
        target: "https://www.youtube.com/results?search_query=Vigorous+Steve+prolactin",
        limit: 8,
        sourceId: "src-vigorous-steve",
      },
    ],
  },
  {
    id: "creator-phase-1-tclinic-manlab",
    label: "Creator Phase 1 - Tclinic USA and The Man Lab",
    description: "Run the Phase 1 clinic-adjacent hormone and peptide transcript pass for Tclinic USA and The Man Lab.",
    items: [
      {
        templateId: "youtube-transcripts",
        query: "testosterone",
        target: "https://www.youtube.com/watch?v=KXOx2jQdk4A",
        limit: 8,
        sourceId: "src-tclinic-usa",
      },
      {
        templateId: "youtube-transcripts",
        query: "testosterone",
        target: "https://www.youtube.com/@the_manlab/videos",
        limit: 8,
        sourceId: "src-the-man-lab",
      },
    ],
  },
  {
    id: "creator-phase-1-chase-irons",
    label: "Creator Phase 1 - Chase Irons",
    description: "Run the Phase 1 interview-based transcript pass for Chase Irons bloodwork coverage.",
    items: [
      {
        templateId: "youtube-transcripts",
        query: "bloodwork",
        target: "https://www.youtube.com/watch?v=rYhIoZYgAPw",
        limit: 8,
        sourceId: "src-chase-irons",
      },
    ],
  },
  {
    id: "creator-phase-1-peptide-buddy",
    label: "Creator Phase 1 - Peptide Buddy",
    description: "Run the Phase 1 peptide explainer transcript pass for Peptide Buddy.",
    items: [
      {
        templateId: "youtube-transcripts",
        query: "bpc-157",
        target: "https://www.youtube.com/results?search_query=Peptide+Buddy+BPC-157",
        limit: 8,
        sourceId: "src-peptide-buddy",
      },
    ],
  },
  {
    id: "creator-phase-1-depth-sweep",
    label: "Creator Phase 1 depth sweep",
    description:
      "Run the verified direct-target follow-up pass for the thinner Phase 1 lanes so Tanner/Tattered, Tclinic USA, The Man Lab, and Chase Irons gain materially broader transcript depth.",
    items: [
      {
        templateId: "youtube-transcripts",
        query: "peptides",
        target: "https://www.youtube.com/watch?v=Z9DUyCbzNmc",
        limit: 8,
        sourceId: "src-tanner-tattered",
      },
      {
        templateId: "youtube-transcripts",
        query: "Tanner Tattered",
        target: "https://www.youtube.com/watch?v=GVTHxxIHWd0",
        limit: 8,
        sourceId: "src-tanner-tattered",
      },
      {
        templateId: "youtube-transcripts",
        query: "Tanner Tattered",
        target: "https://www.youtube.com/watch?v=rzxHl5o3tEc",
        limit: 8,
        sourceId: "src-tanner-tattered",
      },
      {
        templateId: "youtube-transcripts",
        query: "testosterone therapy",
        target: "https://www.youtube.com/watch?v=J619AWGR4f4",
        limit: 8,
        sourceId: "src-tclinic-usa",
      },
      {
        templateId: "youtube-transcripts",
        query: "testosterone",
        target: "https://www.youtube.com/watch?v=yQrF2Zq3DK0",
        limit: 8,
        sourceId: "src-tclinic-usa",
      },
      {
        templateId: "youtube-transcripts",
        query: "hormone replacement",
        target: "https://www.youtube.com/watch?v=CKtdcurOaUQ",
        limit: 8,
        sourceId: "src-tclinic-usa",
      },
      {
        templateId: "youtube-transcripts",
        query: "peptides",
        target: "https://www.youtube.com/watch?v=wWtcVMjG2b8",
        limit: 8,
        sourceId: "src-the-man-lab",
      },
      {
        templateId: "youtube-transcripts",
        query: "testosterone",
        target: "https://www.youtube.com/watch?v=0cvmMutYFc4",
        limit: 8,
        sourceId: "src-the-man-lab",
      },
      {
        templateId: "youtube-transcripts",
        query: "peptides",
        target: "https://www.youtube.com/watch?v=-N7NbiT7TQI",
        limit: 8,
        sourceId: "src-the-man-lab",
      },
      {
        templateId: "youtube-transcripts",
        query: "Chase Irons",
        target: "https://www.youtube.com/watch?v=c4o_V3ZxT1w",
        limit: 8,
        sourceId: "src-chase-irons",
      },
      {
        templateId: "youtube-transcripts",
        query: "Chase Irons",
        target: "https://www.youtube.com/watch?v=Bkm150WlaJg",
        limit: 8,
        sourceId: "src-chase-irons",
      },
      {
        templateId: "youtube-transcripts",
        query: "Chase Irons",
        target: "https://www.youtube.com/watch?v=Y_z3MyHzCQA",
        limit: 8,
        sourceId: "src-chase-irons",
      },
    ],
  },
  {
    id: "creator-phase-2-sweep",
    label: "Creator Phase 2 sweep",
    description:
      "Run the next public-education expansion pass across Huberman, Bryan Johnson, Peter Attia, Gary Brecka, Ultimate Human, Greg Doucette, and Squat University using the currently verified working targets.",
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
        query: "longevity",
        target: "https://www.youtube.com/results?search_query=Bryan+Johnson+longevity",
        limit: 8,
        sourceId: "src-bryan-johnson",
      },
      {
        templateId: "youtube-transcripts",
        query: "lab tests",
        target: "https://www.youtube.com/watch?v=lY4L-hLxRlk",
        limit: 8,
        sourceId: "src-peter-attia",
      },
      {
        templateId: "youtube-transcripts",
        query: "bloodwork",
        target: "https://www.youtube.com/results?search_query=Gary+Brecka+bloodwork",
        limit: 8,
        sourceId: "src-gary-brecka",
      },
      {
        templateId: "youtube-transcripts",
        query: "peptides",
        target: "https://www.youtube.com/watch?v=Kfz_9xDyjL4",
        limit: 8,
        sourceId: "src-ultimate-human",
      },
      {
        templateId: "youtube-transcripts",
        query: "build muscle",
        target: "https://www.youtube.com/watch?v=OrUGo-uxG3o",
        limit: 8,
        sourceId: "src-greg-doucette",
      },
      {
        templateId: "youtube-transcripts",
        query: "tendon",
        target: "https://www.youtube.com/watch?v=0M0zzzhI82c",
        limit: 8,
        sourceId: "src-squat-university",
      },
    ],
  },
  {
    id: "creator-phase-3-sweep",
    label: "Creator Phase 3 sweep",
    description:
      "Run the next niche-coverage expansion pass across Nyle Nayga, Jacob Nach, 1st Detachment, Leo Longevity, David Sinclair, Valter Longo, Paul Saladino, and Santa Cruz Paleo using the currently verified working targets.",
    items: [
      {
        templateId: "youtube-transcripts",
        query: "peptides",
        target: "https://www.youtube.com/results?search_query=Nyle+Nayga+peptides",
        limit: 8,
        sourceId: "src-nyle-nayga",
      },
      {
        templateId: "youtube-transcripts",
        query: "peptides",
        target: "https://www.youtube.com/watch?v=0FjEVJutz4c",
        limit: 8,
        sourceId: "src-jacob-nach",
      },
      {
        templateId: "youtube-transcripts",
        query: "peptides",
        target: "https://www.youtube.com/watch?v=ZMGFhaqI3-c",
        limit: 8,
        sourceId: "src-first-detachment",
      },
      {
        templateId: "youtube-transcripts",
        query: "hcg",
        target: "https://www.youtube.com/watch?v=b65ntfGurn8",
        limit: 8,
        sourceId: "src-leo-longevity",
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
        query: "fasting",
        target: "https://www.youtube.com/results?search_query=Valter+Longo+fasting",
        limit: 8,
        sourceId: "src-valter-longo",
      },
      {
        templateId: "youtube-transcripts",
        query: "diet",
        target: "https://www.youtube.com/results?search_query=Paul+Saladino+diet",
        limit: 8,
        sourceId: "src-paul-saladino",
      },
      {
        templateId: "youtube-transcripts",
        query: "peptides",
        target: "https://www.youtube.com/watch?v=kq4IwfLGjI4",
        limit: 8,
        sourceId: "src-santa-cruz-paleo",
      },
    ],
  },
  {
    id: "creator-phase-2-depth-sweep",
    label: "Creator Phase 2 depth sweep",
    description:
      "Run the verified direct-target follow-up pass for the thinner Phase 2 lanes so Ultimate Human, Greg Doucette, Squat University, and Peter Attia gain materially broader transcript depth.",
    items: [
      {
        templateId: "youtube-transcripts",
        query: "peptides",
        target: "https://www.youtube.com/watch?v=ly_FvMdApvM",
        limit: 8,
        sourceId: "src-ultimate-human",
      },
      {
        templateId: "youtube-transcripts",
        query: "peptides",
        target: "https://www.youtube.com/watch?v=PfU449WFIOk",
        limit: 8,
        sourceId: "src-ultimate-human",
      },
      {
        templateId: "youtube-transcripts",
        query: "peptide",
        target: "https://www.youtube.com/watch?v=1Ec3MJpbXW8",
        limit: 8,
        sourceId: "src-ultimate-human",
      },
      {
        templateId: "youtube-transcripts",
        query: "bloodwork",
        target: "https://www.youtube.com/watch?v=15RwTfGFVzU",
        limit: 8,
        sourceId: "src-greg-doucette",
      },
      {
        templateId: "youtube-transcripts",
        query: "trt",
        target: "https://www.youtube.com/watch?v=8XVyQ6r5iHQ",
        limit: 8,
        sourceId: "src-greg-doucette",
      },
      {
        templateId: "youtube-transcripts",
        query: "cycle",
        target: "https://www.youtube.com/watch?v=mgKbaZV0eJ0",
        limit: 8,
        sourceId: "src-greg-doucette",
      },
      {
        templateId: "youtube-transcripts",
        query: "knee",
        target: "https://www.youtube.com/watch?v=w5fXd5FCS_0",
        limit: 8,
        sourceId: "src-squat-university",
      },
      {
        templateId: "youtube-transcripts",
        query: "tendonitis",
        target: "https://www.youtube.com/watch?v=mAzpO_KogGA",
        limit: 8,
        sourceId: "src-squat-university",
      },
      {
        templateId: "youtube-transcripts",
        query: "achilles",
        target: "https://www.youtube.com/watch?v=zw43enZOyc8",
        limit: 8,
        sourceId: "src-squat-university",
      },
      {
        templateId: "youtube-transcripts",
        query: "tendonitis",
        target: "https://www.youtube.com/watch?v=WMOcMZQB-yc",
        limit: 8,
        sourceId: "src-squat-university",
      },
      {
        templateId: "youtube-transcripts",
        query: "lab tests",
        target: "https://www.youtube.com/watch?v=yt5SK_M3pb0",
        limit: 8,
        sourceId: "src-peter-attia",
      },
      {
        templateId: "youtube-transcripts",
        query: "apoB",
        target: "https://www.youtube.com/watch?v=wVg9rc69UMs",
        limit: 8,
        sourceId: "src-peter-attia",
      },
      {
        templateId: "youtube-transcripts",
        query: "labs",
        target: "https://www.youtube.com/watch?v=im80KL3GiT4",
        limit: 8,
        sourceId: "src-peter-attia",
      },
      {
        templateId: "youtube-transcripts",
        query: "blood pressure",
        target: "https://www.youtube.com/watch?v=RjGNOVWKSgE",
        limit: 8,
        sourceId: "src-peter-attia",
      },
    ],
  },
  {
    id: "creator-phase-3-depth-sweep",
    label: "Creator Phase 3 depth sweep",
    description:
      "Run the verified depth-follow-up targets for the thinner Phase 3 lanes so Jacob Nach, 1st Detachment, Leo Longevity, and Santa Cruz Paleo gain additional exact transcript coverage.",
    items: [
      {
        templateId: "youtube-transcripts",
        query: "fat loss",
        target: "https://www.youtube.com/watch?v=d_Wmi9YbJ6w",
        limit: 8,
        sourceId: "src-jacob-nach",
      },
      {
        templateId: "youtube-transcripts",
        query: "tanner",
        target: "https://www.youtube.com/watch?v=iLtSvTYRK3w",
        limit: 8,
        sourceId: "src-first-detachment",
      },
      {
        templateId: "youtube-transcripts",
        query: "trt",
        target: "https://www.youtube.com/watch?v=dbtjONkejlU",
        limit: 8,
        sourceId: "src-first-detachment",
      },
      {
        templateId: "youtube-transcripts",
        query: "mk-677",
        target: "https://www.youtube.com/watch?v=Rfr0_B6mkWE",
        limit: 8,
        sourceId: "src-leo-longevity",
      },
      {
        templateId: "youtube-transcripts",
        query: "peptides",
        target: "https://www.youtube.com/watch?v=oVt1LiLoa3A",
        limit: 8,
        sourceId: "src-jacob-nach",
      },
      {
        templateId: "youtube-transcripts",
        query: "muscle-building peptides",
        target: "https://www.youtube.com/watch?v=PrVsLDGkBZw",
        limit: 8,
        sourceId: "src-jacob-nach",
      },
      {
        templateId: "youtube-transcripts",
        query: "peptides",
        target: "https://www.youtube.com/watch?v=W5e4iWu5FXI",
        limit: 8,
        sourceId: "src-santa-cruz-paleo",
      },
      {
        templateId: "youtube-transcripts",
        query: "growth hormone",
        target: "https://www.youtube.com/watch?v=bNTlx0-s-LQ",
        limit: 8,
        sourceId: "src-leo-longevity",
      },
      {
        templateId: "youtube-transcripts",
        query: "mk-677",
        target: "https://www.youtube.com/watch?v=1dYsTInhQTs",
        limit: 8,
        sourceId: "src-leo-longevity",
      },
      {
        templateId: "youtube-transcripts",
        query: "growth hormone",
        target: "https://www.youtube.com/watch?v=hEJABOl4eK0",
        limit: 8,
        sourceId: "src-leo-longevity",
      },
      {
        templateId: "youtube-transcripts",
        query: "hormones",
        target: "https://www.youtube.com/watch?v=3p5kPb3VZVY",
        limit: 8,
        sourceId: "src-santa-cruz-paleo",
      },
      {
        templateId: "youtube-transcripts",
        query: "diet",
        target: "https://www.youtube.com/watch?v=Fg11CaTc7zk",
        limit: 8,
        sourceId: "src-santa-cruz-paleo",
      },
      {
        templateId: "youtube-transcripts",
        query: "blood tests",
        target: "https://www.youtube.com/watch?v=-PG1KvlWDO4",
        limit: 8,
        sourceId: "src-first-detachment",
      },
      {
        templateId: "youtube-transcripts",
        query: "anabolic steroids",
        target: "https://www.youtube.com/watch?v=FZRp1RmWaAo",
        limit: 8,
        sourceId: "src-first-detachment",
      },
    ],
  },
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
        query: "build muscle",
        target: "https://www.youtube.com/watch?v=OrUGo-uxG3o",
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
        query: "lab tests",
        target: "https://www.youtube.com/watch?v=lY4L-hLxRlk",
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
        query: "peptides",
        target: "https://www.youtube.com/watch?v=Kfz_9xDyjL4",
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

  const bundles = (await response.json()) as GeneratedImportBundle[];
  return bundles.filter((bundle) => {
    const counts = bundle.recordCounts ?? {
      articles: 0,
      documents: 0,
      transcripts: 0,
      sourceCitations: 0,
    };
    return (
      counts.articles +
      counts.documents +
      counts.transcripts +
      (counts.sourceCitations ?? 0) >
      0
    );
  });
}
