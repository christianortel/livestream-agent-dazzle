import fs from "node:fs/promises";
import path from "node:path";
import mammoth from "mammoth";
import * as pdfjs from "pdfjs-dist/legacy/build/pdf.mjs";

const OUTPUT_PATH = path.resolve(
  "public",
  "import-presets",
  "provided-corpus.json",
);
const MAX_PDF_PAGES = Number(process.env.MAX_PDF_PAGES ?? "160");
const FILE_ROOTS = [
  path.resolve("data_source_files"),
  path.resolve("data-source-files"),
  "C:/Users/chris/Downloads",
];
const FAQ_FILE_CANDIDATES = ["tattered FAQ.docx"];
const ANABOLICS_FILE_CANDIDATES = [
  "william-llewellyn-anabolics.pdf",
  "dokumen.pub_william-llewellyns-anabolics-11nbsped-0999062115-9780999062111.pdf",
];

function slugify(value) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function truncate(value, length = 1200) {
  if (value.length <= length) return value;
  return `${value.slice(0, length).trim()}...`;
}

function excerpt(value, length = 260) {
  return truncate(normalizeText(value), length);
}

function normalizeText(value) {
  return value.replace(/\s+/g, " ").trim();
}

function normalizeParagraphText(value) {
  return value
    .replace(/\r/g, "")
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean)
    .join("\n\n");
}

function splitParagraphs(value) {
  return value
    .replace(/\r/g, "")
    .split(/\n{2,}/)
    .map((part) => part.trim())
    .filter(Boolean);
}

function chunkParagraphs(paragraphs, maxLength = 1600) {
  const chunks = [];
  let buffer = [];
  let length = 0;

  for (const paragraph of paragraphs) {
    const nextLength = length + paragraph.length + (buffer.length ? 2 : 0);
    if (buffer.length && nextLength > maxLength) {
      chunks.push(buffer.join("\n\n"));
      buffer = [paragraph];
      length = paragraph.length;
      continue;
    }

    buffer.push(paragraph);
    length = nextLength;
  }

  if (buffer.length) {
    chunks.push(buffer.join("\n\n"));
  }

  return chunks;
}

function pageRangeLabel(startPage, endPage) {
  return startPage === endPage ? `Page ${startPage}` : `Pages ${startPage}-${endPage}`;
}

async function resolveExistingFile(fileCandidates) {
  for (const root of FILE_ROOTS) {
    for (const name of fileCandidates) {
      const candidate = path.resolve(root, name);
      try {
        await fs.access(candidate);
        return candidate;
      } catch {
        continue;
      }
    }
  }

  throw new Error(`Unable to find required file. Tried: ${fileCandidates.join(", ")}`);
}

async function extractDocx(filePath) {
  const arrayBuffer = await fs.readFile(filePath);
  const result = await mammoth.extractRawText({
    buffer: arrayBuffer,
  });
  return normalizeParagraphText(result.value);
}

async function extractPdf(filePath, maxPages) {
  const data = new Uint8Array(await fs.readFile(filePath));
  const pdf = await pdfjs.getDocument({
    data,
    useWorkerFetch: false,
    isEvalSupported: false,
    verbosity: pdfjs.VerbosityLevel.ERRORS,
  }).promise;
  const pages = [];
  const limit = Math.min(pdf.numPages, maxPages);

  for (let index = 1; index <= limit; index += 1) {
    const page = await pdf.getPage(index);
    const textContent = await page.getTextContent();
    const text = textContent.items
      .map((item) => ("str" in item ? item.str : ""))
      .join(" ");
    pages.push(normalizeText(text));
  }

  return {
    pageCount: pdf.numPages,
    extractedPageCount: limit,
    pages,
    text: pages.join("\n\n"),
  };
}

function buildFaqArtifacts(text, now) {
  const anchors = [
    {
      id: "faq-peptide-basics",
      title: "Tattered FAQ - Peptide Basics",
      heading: "Peptide Basics",
      tags: ["faq", "basics", "peptides"],
      relatedPeptideIds: ["pep-bpc157", "pep-tb500", "pep-ghkcu"],
    },
    {
      id: "faq-ready-for-gear",
      title: "Tattered FAQ - Are You Ready for Gear?",
      heading: "Are you ready for gear/steroids/anabolics/PEDs?",
      tags: ["faq", "readiness", "ped-education"],
      relatedPeptideIds: ["pep-hcg", "pep-enclomiphene"],
    },
    {
      id: "faq-bloodwork",
      title: "Tattered FAQ - Blood Work",
      heading: "BLOOD WORK - What blood work / blood markers should I get?",
      tags: ["faq", "bloodwork", "labs"],
      relatedPeptideIds: ["pep-hcg", "pep-enclomiphene"],
    },
    {
      id: "faq-bpc157",
      title: "Tattered FAQ - BPC-157",
      heading: "BPC-157 (Body Protective Compound 157) - How do you use BPC-157 for injuries?",
      tags: ["faq", "bpc-157", "recovery"],
      relatedPeptideIds: ["pep-bpc157"],
    },
    {
      id: "faq-enclomiphene",
      title: "Tattered FAQ - Enclomiphene",
      heading:
        "Enclomiphene (Enclomiphene Citrate) - How do you use Enclo to boost natural testosterone and maintain testicular size or fertility on/off cycle?",
      tags: ["faq", "enclomiphene", "fertility"],
      relatedPeptideIds: ["pep-enclomiphene"],
    },
    {
      id: "faq-hcg",
      title: "Tattered FAQ - HCG",
      heading:
        "HCG (Human Chorionic Gonadotropin) - How do you use HCG to boost natural testosterone, maintain testicular size or fertility while on cycle, or lose fat?",
      tags: ["faq", "hcg", "fertility"],
      relatedPeptideIds: ["pep-hcg"],
    },
    {
      id: "faq-testosterone",
      title: "Tattered FAQ - Testosterone",
      heading: "Testosterone - How do you use Testosterone to gain muscle?",
      tags: ["faq", "testosterone", "ped-education"],
      relatedPeptideIds: [],
    },
    {
      id: "faq-tirzepatide",
      title: "Tattered FAQ - Tirzepatide",
      heading: "Tirzepatide - How do you use Tirzepatide to lose weight?",
      tags: ["faq", "tirzepatide", "fat-loss"],
      relatedPeptideIds: ["pep-tirzepatide"],
    },
  ];

  const found = anchors
    .map((anchor) => ({
      ...anchor,
      start: text.indexOf(anchor.heading),
    }))
    .filter((anchor) => anchor.start >= 0)
    .sort((left, right) => left.start - right.start);

  const articles = found.map((anchor, index) => {
    const end = found[index + 1]?.start ?? Math.min(text.length, anchor.start + 12000);
    const bodyText = text.slice(anchor.start, end).trim();
    const topicIds =
      anchor.id === "faq-bloodwork"
        ? ["topic-bloodwork", "topic-pharmacology"]
        : anchor.id === "faq-ready-for-gear" || anchor.id === "faq-testosterone"
          ? ["topic-pharmacology", "topic-training"]
          : anchor.id === "faq-tirzepatide"
            ? ["topic-pharmacology", "topic-recovery"]
            : ["topic-bloodwork", "topic-pharmacology"];

    return {
      id: `art-${anchor.id}`,
      slug: slugify(anchor.title),
      title: anchor.title,
      sourceId: "src-tanner-faq",
      sourceSite: "Tattered FAQ",
      author: "Tattered / Tanner",
      url: `local://tattered-faq#${slugify(anchor.heading)}`,
      publishedAt: now,
      tags: anchor.tags,
      categoryIds: ["cat-ped"],
      topicIds,
      summary: excerpt(bodyText, 260),
      excerpt: excerpt(bodyText, 220),
      bodyText,
      relatedPeptideIds: anchor.relatedPeptideIds,
      relatedTopicIds: topicIds,
      createdAt: now,
      updatedAt: now,
    };
  });

  const sourceCitations = found.flatMap((anchor, index) => {
    const end = found[index + 1]?.start ?? Math.min(text.length, anchor.start + 12000);
    const bodyText = text.slice(anchor.start, end).trim();
    const chunks = chunkParagraphs(splitParagraphs(bodyText), 1500);

    return chunks.flatMap((chunkText, chunkIndex) => {
      const chunkLabel =
        chunks.length > 1
          ? `${anchor.title} - Segment ${chunkIndex + 1}`
          : anchor.title;
      const sectionLabel =
        chunks.length > 1
          ? `${anchor.heading} / Segment ${chunkIndex + 1}`
          : anchor.heading;

      return [
        {
          id: `cite-doc-tattered-faq-${anchor.id}-${chunkIndex + 1}`,
          sourceId: "src-tanner-faq",
          entityType: "document",
          entityId: "doc-tattered-faq-local",
          label: chunkLabel,
          url: `local://tattered-faq#${slugify(anchor.heading)}`,
          section: sectionLabel,
          excerpt: excerpt(chunkText, 320),
          createdAt: now,
        },
        {
          id: `cite-art-${anchor.id}-${chunkIndex + 1}`,
          sourceId: "src-tanner-faq",
          entityType: "article",
          entityId: `art-${anchor.id}`,
          label: chunkLabel,
          url: `local://tattered-faq#${slugify(anchor.heading)}`,
          section: sectionLabel,
          excerpt: excerpt(chunkText, 280),
          createdAt: now,
        },
      ];
    });
  });

  return { articles, sourceCitations };
}

function buildAnabolicsArtifacts(anabolics, now) {
  const articlePageWindow = 8;
  const citationPageWindow = 2;
  const articles = [];
  const sourceCitations = [];

  anabolics.pages.forEach((pageText, index) => {
    const pageNumber = index + 1;
    sourceCitations.push({
      id: `cite-doc-llewellyn-page-${pageNumber}`,
      sourceId: "src-llewellyn-anabolics",
      entityType: "document",
      entityId: "doc-llewellyn-anabolics-local",
      label: `William Llewellyn's Anabolics - Page ${pageNumber}`,
      url: `local://william-llewellyn-anabolics#page-${pageNumber}`,
      section: pageRangeLabel(pageNumber, pageNumber),
      page: pageNumber,
      excerpt: excerpt(pageText, 260),
      createdAt: now,
    });
  });

  for (let start = 0; start < anabolics.pages.length; start += articlePageWindow) {
    const end = Math.min(start + articlePageWindow, anabolics.pages.length);
    const bodyText = anabolics.pages.slice(start, end).join("\n\n");
    const entityId = `art-llewellyn-${start + 1}-${end}`;
    const title = `William Llewellyn's Anabolics - Pages ${start + 1}-${end}`;
    articles.push({
      id: entityId,
      slug: slugify(`William Llewellyn Anabolics pages ${start + 1} ${end}`),
      title,
      sourceId: "src-llewellyn-anabolics",
      sourceSite: "William Llewellyn's Anabolics",
      author: "William Llewellyn",
      url: `local://william-llewellyn-anabolics#pages-${start + 1}-${end}`,
      publishedAt: now,
      tags: ["book", "reference", "anabolics", "historical"],
      categoryIds: ["cat-ped"],
      topicIds: ["topic-pharmacology", "topic-bloodwork"],
      summary: excerpt(bodyText, 260),
      excerpt: excerpt(bodyText, 220),
      bodyText,
      relatedPeptideIds: ["pep-hcg", "pep-enclomiphene"],
      relatedTopicIds: ["topic-pharmacology", "topic-bloodwork"],
      createdAt: now,
      updatedAt: now,
    });

    for (let pageStart = start; pageStart < end; pageStart += citationPageWindow) {
      const pageEnd = Math.min(pageStart + citationPageWindow, end);
      const chunkText = anabolics.pages.slice(pageStart, pageEnd).join("\n\n");
      sourceCitations.push({
        id: `cite-${entityId}-${pageStart + 1}-${pageEnd}`,
        sourceId: "src-llewellyn-anabolics",
        entityType: "article",
        entityId,
        label: `${title} - ${pageRangeLabel(pageStart + 1, pageEnd)}`,
        url: `local://william-llewellyn-anabolics#pages-${pageStart + 1}-${pageEnd}`,
        section: pageRangeLabel(pageStart + 1, pageEnd),
        page: pageStart + 1,
        pageEnd,
        excerpt: excerpt(chunkText, 260),
        createdAt: now,
      });
    }
  }

  return { articles, sourceCitations };
}

async function main() {
  const FAQ_PATH = await resolveExistingFile(FAQ_FILE_CANDIDATES);
  const ANABOLICS_PATH = await resolveExistingFile(ANABOLICS_FILE_CANDIDATES);
  const [faqText, anabolics] = await Promise.all([
    extractDocx(FAQ_PATH),
    extractPdf(ANABOLICS_PATH, MAX_PDF_PAGES),
  ]);

  const now = new Date().toISOString();
  const faqArtifacts = buildFaqArtifacts(faqText, now);
  const anabolicsArtifacts = buildAnabolicsArtifacts(anabolics, now);
  const payload = {
    sources: [],
    articles: [
      ...faqArtifacts.articles,
      ...anabolicsArtifacts.articles,
    ],
    sourceCitations: [
      ...faqArtifacts.sourceCitations,
      ...anabolicsArtifacts.sourceCitations,
    ],
    documents: [
      {
        id: "doc-tattered-faq-local",
        slug: slugify("Tattered FAQ Local Import"),
        title: "Tattered FAQ",
        sourceId: "src-tanner-faq",
        sourceType: "faq",
        fileName: path.basename(FAQ_PATH),
        mimeType:
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        localPath: FAQ_PATH,
        extractedText: faqText,
        summary: truncate(
          "Private FAQ import with compound-by-compound entries, source notes, research links, community commentary, and practical Q&A spanning peptides, anabolics, bloodwork, fertility, and related compounds.",
          220,
        ),
        tags: ["private", "faq", "tattered", "compounds"],
        categoryIds: ["cat-ped", "cat-endocrine", "cat-recovery"],
        topicIds: ["topic-bloodwork", "topic-fertility", "topic-pharmacology"],
        relatedEntityIds: ["pep-bpc157", "pep-hcg", "pep-enclomiphene", "pep-tirzepatide"],
        createdAt: now,
        updatedAt: now,
      },
      {
        id: "doc-llewellyn-anabolics-local",
        slug: slugify("William Llewellyn Anabolics Local Import"),
        title: "William Llewellyn's Anabolics",
        sourceId: "src-llewellyn-anabolics",
        sourceType: "pdf",
        fileName: path.basename(ANABOLICS_PATH),
        mimeType: "application/pdf",
        localPath: ANABOLICS_PATH,
        pageCount: anabolics.pageCount,
        extractedText: anabolics.text,
        summary: truncate(
          `Local PDF import from William Llewellyn's Anabolics. This preset includes extracted text from the first ${anabolics.extractedPageCount} pages out of ${anabolics.pageCount} total pages so the vault has a strong historical literature layer without inflating the preset to an impractical size.`,
          220,
        ),
        tags: ["book", "reference", "anabolics", "historical"],
        categoryIds: ["cat-ped", "cat-performance", "cat-endocrine"],
        topicIds: ["topic-pharmacology", "topic-bloodwork", "topic-training"],
        relatedEntityIds: ["pep-hcg", "pep-enclomiphene", "pep-cardarine", "pep-igf1-lr3"],
        createdAt: now,
        updatedAt: now,
      },
    ],
    notes: [
      {
        id: "note-tattered-faq-context",
        entityType: "document",
        entityId: "doc-tattered-faq-local",
        title: "Tattered FAQ evidence context",
        body: "Treat the private FAQ as a high-value practical source with strong real-world context, but do not take any single section as gospel. It should be compared against literature, bloodwork interpretation, and personal notes.",
        tags: ["faq", "context", "evidence"],
        pinned: true,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: "note-anabolics-book-context",
        entityType: "document",
        entityId: "doc-llewellyn-anabolics-local",
        title: "Anabolics reference context",
        body: `This preset stages the first ${anabolics.extractedPageCount} pages and also builds chunked article records from that extraction so search and retrieval do not rely on one giant document blob.`,
        tags: ["book", "reference", "import"],
        pinned: true,
        createdAt: now,
        updatedAt: now,
      },
    ],
  };

  await fs.mkdir(path.dirname(OUTPUT_PATH), { recursive: true });
  await fs.writeFile(OUTPUT_PATH, `${JSON.stringify(payload, null, 2)}\n`, "utf8");
  console.log(`Wrote preset corpus to ${OUTPUT_PATH}`);
}

await main();
