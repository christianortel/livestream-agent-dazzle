import { Clock3, FileText, Star } from "lucide-react";
import { Link } from "react-router-dom";
import { useMemo } from "react";
import { Badge } from "@/components/ui/badge";
import { useVaultData } from "@/hooks/use-vault-data";
import { getEntityPackContext } from "@/lib/catalog";

function entityHref(entityType: string, slug?: string) {
  if (!slug) return "/";
  if (entityType === "peptide") return `/peptides/${slug}`;
  if (entityType === "vendor") return `/vendors/${slug}`;
  if (entityType === "source") return `/sources/${slug}`;
  if (entityType === "article") return `/articles/${slug}`;
  if (entityType === "document") return `/documents/${slug}`;
  if (entityType === "transcript") return `/transcripts/${slug}`;
  if (entityType === "category") return `/categories/${slug}`;
  if (entityType === "topic") return `/topics/${slug}`;
  return "/";
}

export function SavedPage() {
  const data = useVaultData();
  const recentViews = useMemo(
    () =>
      [...data.recentViews].slice(0, 8).map((item) => ({
        ...item,
        packContext: getEntityPackContext(data, item.entityType, item.entityId),
      })),
    [data, data.recentViews],
  );
  const favoritePreview = useMemo(
    () =>
      data.favorites.slice(0, 8).map((favorite) => {
        const peptide = data.peptides.find((item) => item.id === favorite.entityId);
        const vendor = data.vendors.find((item) => item.id === favorite.entityId);
        const source = data.sources.find((item) => item.id === favorite.entityId);
        const article = data.articles.find((item) => item.id === favorite.entityId);
        const document = data.documents.find((item) => item.id === favorite.entityId);
        const transcript = data.transcripts.find((item) => item.id === favorite.entityId);
        const category = data.categories.find((item) => item.id === favorite.entityId);
        const topic = data.topics.find((item) => item.id === favorite.entityId);
        const title =
          peptide?.name ??
          vendor?.name ??
          source?.name ??
          article?.title ??
          document?.title ??
          transcript?.title ??
          category?.name ??
          topic?.name ??
          favorite.entityType;
        const slug =
          peptide?.slug ??
          vendor?.slug ??
          source?.slug ??
          article?.slug ??
          document?.slug ??
          transcript?.slug ??
          category?.slug ??
          topic?.slug;
        return {
          favorite,
          title,
          href: entityHref(favorite.entityType, slug),
          packContext: getEntityPackContext(data, favorite.entityType, favorite.entityId),
        };
      }),
    [
      data,
      data.articles,
      data.categories,
      data.documents,
      data.favorites,
      data.peptides,
      data.sources,
      data.topics,
      data.transcripts,
      data.vendors,
    ],
  );
  const notePreview = useMemo(
    () => [...data.notes].sort((left, right) => right.updatedAt.localeCompare(left.updatedAt)).slice(0, 8),
    [data.notes],
  );

  return (
    <div className="space-y-8">
      <section className="panel space-y-4 p-6">
        <div className="eyebrow">Saved workflow</div>
        <h1 className="text-4xl font-semibold text-white">Saved</h1>
        <p className="max-w-4xl text-sm leading-7 text-slate-300">
          This is the personal side of the vault: favorites, notes, and recent activity. The goal is
          to make saved work feel like one area instead of scattering it across multiple top-level routes.
        </p>
      </section>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <Link className="panel space-y-3 p-5 transition hover:bg-white/[0.05]" to="/favorites">
          <div className="flex items-center justify-between gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-cyan-400/10 text-cyan-200">
              <Star className="h-5 w-5" />
            </div>
            <Badge variant="muted">{data.favorites.length}</Badge>
          </div>
          <div className="text-lg font-semibold text-white">Favorites</div>
          <div className="text-sm leading-7 text-slate-300">Pinned compounds, vendors, sources, and imported research records.</div>
        </Link>
        <Link className="panel space-y-3 p-5 transition hover:bg-white/[0.05]" to="/notes">
          <div className="flex items-center justify-between gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-cyan-400/10 text-cyan-200">
              <FileText className="h-5 w-5" />
            </div>
            <Badge variant="muted">{data.notes.length}</Badge>
          </div>
          <div className="text-lg font-semibold text-white">Notes</div>
          <div className="text-sm leading-7 text-slate-300">Entity-linked notes and local annotations across the vault.</div>
        </Link>
        <div className="panel space-y-3 p-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-cyan-400/10 text-cyan-200">
              <Clock3 className="h-5 w-5" />
            </div>
            <Badge variant="muted">{data.recentViews.length}</Badge>
          </div>
          <div className="text-lg font-semibold text-white">Recent activity</div>
          <div className="text-sm leading-7 text-slate-300">The latest pages you opened locally inside the vault.</div>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <section className="panel space-y-4 p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="eyebrow">Recent</div>
              <h2 className="text-xl font-semibold text-white">Recent activity</h2>
            </div>
            <Link className="text-sm text-cyan-300" to="/">
              Open dashboard
            </Link>
          </div>
          <div className="space-y-3">
            {recentViews.map((item) => {
              return (
                <Link
                  className="block rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 transition hover:bg-white/[0.06]"
                  key={item.id}
                  to={entityHref(item.entityType, item.slug)}
                >
                  <div className="text-sm font-semibold text-white">{item.title}</div>
                  <div className="mt-1 text-[11px] uppercase tracking-[0.18em] text-slate-500">
                    {item.entityType}
                  </div>
                  {item.packContext.packLabel ? (
                    <div className="mt-2 text-[11px] uppercase tracking-[0.18em] text-cyan-300">
                      {item.packContext.packLabel}
                    </div>
                  ) : null}
                </Link>
              );
            })}
          </div>
        </section>

        <section className="panel space-y-4 p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="eyebrow">Favorites</div>
              <h2 className="text-xl font-semibold text-white">Pinned items</h2>
            </div>
            <Link className="text-sm text-cyan-300" to="/favorites">
              Open favorites
            </Link>
          </div>
          <div className="space-y-3">
            {favoritePreview.map(({ favorite, title, href, packContext }) => {
              return (
                <Link
                  className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3"
                  key={favorite.id}
                  to={href}
                >
                  <div className="text-sm font-semibold text-white">{title}</div>
                  <div className="mt-1 text-[11px] uppercase tracking-[0.18em] text-slate-500">
                    {favorite.entityType}
                  </div>
                  {packContext.packLabel ? (
                    <div className="mt-2 text-[11px] uppercase tracking-[0.18em] text-cyan-300">
                      {packContext.packLabel}
                    </div>
                  ) : null}
                </Link>
              );
            })}
          </div>
        </section>

        <section className="panel space-y-4 p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="eyebrow">Notes</div>
              <h2 className="text-xl font-semibold text-white">Latest notes</h2>
            </div>
            <Link className="text-sm text-cyan-300" to="/notes">
              Open notes
            </Link>
          </div>
          <div className="space-y-3">
            {notePreview.map((note) => (
              <div
                className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3"
                key={note.id}
              >
                <div className="text-sm font-semibold text-white">{note.title}</div>
                <div className="mt-2 text-sm text-slate-300">
                  {note.body.slice(0, 140)}
                  {note.body.length > 140 ? "..." : ""}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
