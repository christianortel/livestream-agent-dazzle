import { Heart } from "lucide-react";
import { db } from "@/lib/db";
import { cn, uid } from "@/lib/utils";
import type { Favorite, VaultEntityType } from "@/types/models";

export function FavoritesToggle({
  entityType,
  entityId,
  favorites,
  className,
}: {
  entityType: VaultEntityType;
  entityId: string;
  favorites: Favorite[];
  className?: string;
}) {
  const isActive = favorites.some(
    (favorite) => favorite.entityType === entityType && favorite.entityId === entityId,
  );

  async function onToggle() {
    const existing = favorites.find(
      (favorite) => favorite.entityType === entityType && favorite.entityId === entityId,
    );
    if (existing) {
      await db.favorites.delete(existing.id);
      return;
    }

    await db.favorites.add({
      id: uid("fav"),
      entityType,
      entityId,
      createdAt: new Date().toISOString(),
    });
  }

  return (
    <button
      aria-label={isActive ? "Remove favorite" : "Add favorite"}
      className={cn(
        "inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-slate-300 transition hover:bg-white/10 hover:text-white",
        className,
      )}
      onClick={onToggle}
      type="button"
    >
      <Heart className={cn("h-4 w-4", isActive && "fill-cyan-300 text-cyan-300")} />
    </button>
  );
}
