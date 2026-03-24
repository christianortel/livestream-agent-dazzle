import { useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { ArticleCard, CategoryCard, DocumentCard, PeptideCard, TopicCard } from "@/components/cards";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { EmptyState } from "@/components/empty-state";
import { useVaultData } from "@/hooks/use-vault-data";
import { recordRecentView } from "@/lib/actions";
import { getPackCoverageForRecords } from "@/lib/catalog";

export function CategoriesPage() {
  const data = useVaultData();
  return (
    <div className="space-y-6">
      <div>
        <div className="eyebrow">Atlas structure</div>
        <h1 className="text-4xl font-semibold text-white">Categories</h1>
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {data.categories.map((category) => (
          <CategoryCard
            category={category}
            count={
              data.peptides.filter((item) => item.categoryIds.includes(category.id)).length +
              data.articles.filter((item) => item.categoryIds.includes(category.id)).length +
              data.documents.filter((item) => item.categoryIds.includes(category.id)).length
            }
            key={category.id}
          />
        ))}
      </div>
    </div>
  );
}

export function CategoryDetailPage() {
  const { slug = "" } = useParams();
  const data = useVaultData();
  const category = data.categories.find((item) => item.slug === slug);

  useEffect(() => {
    if (category) void recordRecentView("category", category.id, category.name, category.slug);
  }, [category]);

  if (!category) {
    return (
      <EmptyState
        description="This category is missing from the current vault."
        title="Category not found"
      />
    );
  }

  const peptides = data.peptides.filter((item) => item.categoryIds.includes(category.id));
  const articles = data.articles.filter((item) => item.categoryIds.includes(category.id));
  const documents = data.documents.filter((item) => item.categoryIds.includes(category.id));
  const topics = data.topics.filter((topic) =>
    peptides.some((item) => item.topicIds.includes(topic.id)),
  );
  const relatedCategories = data.categories.filter((item) => item.id !== category.id).slice(0, 4);
  const importedRecords = [...articles, ...documents].filter((item) => item.importMeta);
  const packCoverage = getPackCoverageForRecords(data, importedRecords);
  const primaryPack = packCoverage[0];

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: "Categories", href: "/categories" }, { label: category.name }]} />
      <section className={`panel bg-gradient-to-br ${category.color} p-6`}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="eyebrow">Category</div>
            <h1 className="mt-3 text-4xl font-semibold text-white">{category.name}</h1>
            <p className="mt-4 max-w-3xl text-sm leading-7 text-slate-200">{category.description}</p>
          </div>
          {primaryPack ? (
            <div className="flex flex-wrap gap-3">
              <Link className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white" to={`/assistant?pack=${primaryPack.id}`}>
                Ask assistant in best pack
              </Link>
              <Link className="rounded-2xl border border-cyan-400/20 bg-cyan-400/10 px-4 py-3 text-sm text-cyan-100" to={`/packs/${primaryPack.id}`}>
                Open {primaryPack.label}
              </Link>
            </div>
          ) : null}
        </div>
      </section>
      {packCoverage.length ? (
        <section className="panel space-y-4 p-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="eyebrow">Imported corpus</div>
              <h2 className="text-lg font-semibold text-white">Relevant curated packs</h2>
            </div>
            <Link className="text-sm text-cyan-300" to="/packs">
              Open pack explorer
            </Link>
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {packCoverage.slice(0, 6).map((pack) => (
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4" key={pack.id}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold text-white">{pack.label}</div>
                    <div className="mt-1 text-xs uppercase tracking-[0.18em] text-slate-500">
                      {pack.recordCount} records / {pack.citationCount} citations
                    </div>
                  </div>
                  <Link className="text-sm text-cyan-300" to={`/packs/${pack.id}`}>
                    Open
                  </Link>
                </div>
                {pack.tags.length ? (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {pack.tags.slice(0, 3).map((tag) => (
                      <div className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[10px] uppercase tracking-[0.18em] text-slate-300" key={tag}>
                        {tag}
                      </div>
                    ))}
                  </div>
                ) : null}
                <div className="mt-3 flex flex-wrap gap-3">
                  <Link className="text-sm text-cyan-300" to={`/assistant?pack=${pack.id}`}>
                    Ask assistant
                  </Link>
                  <Link className="text-sm text-cyan-300" to={`/articles?pack=${pack.id}&packTag=${encodeURIComponent((pack.tags ?? [])[0] ?? "")}`}>
                    Pack articles
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}
      <div className="grid gap-8 xl:grid-cols-2">
        <div className="space-y-4">
          <h2 className="section-title">Compounds</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {peptides.map((item) => (
              <PeptideCard key={item.id} peptide={item} />
            ))}
          </div>
        </div>
        <div className="space-y-4">
          <h2 className="section-title">Topics</h2>
          <div className="grid gap-4">
            {topics.map((item) => (
              <TopicCard key={item.id} topic={item} />
            ))}
          </div>
        </div>
      </div>
      <div className="grid gap-8 xl:grid-cols-2">
        <div className="space-y-4">
          <h2 className="section-title">Articles</h2>
          <div className="grid gap-4">
            {articles.map((item) => (
              <ArticleCard article={item} key={item.id} />
            ))}
          </div>
        </div>
        <div className="space-y-4">
          <h2 className="section-title">Documents</h2>
          <div className="grid gap-4">
            {documents.map((item) => (
              <DocumentCard document={item} key={item.id} />
            ))}
          </div>
        </div>
      </div>
      <div className="space-y-4">
        <h2 className="section-title">Related categories</h2>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {relatedCategories.map((item) => (
            <CategoryCard category={item} count={0} key={item.id} />
          ))}
        </div>
      </div>
    </div>
  );
}
