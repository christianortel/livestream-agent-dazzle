import { useEffect, useState } from "react";
import { getCompanionHealth } from "@/lib/companion";
import type { CompanionHealth } from "@/types/models";

export function useCompanionHealth() {
  const [health, setHealth] = useState<CompanionHealth | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setIsLoading(true);
      try {
        const next = await getCompanionHealth();
        if (!cancelled) {
          setHealth(next);
        }
      } catch {
        if (!cancelled) {
          setHealth(null);
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void load();
    const interval = window.setInterval(() => void load(), 15000);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, []);

  return {
    health,
    isLoading,
    isAvailable: Boolean(health?.ok),
  };
}
