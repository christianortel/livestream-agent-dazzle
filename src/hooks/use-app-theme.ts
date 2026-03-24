import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db";

export function useAppTheme() {
  const themeSetting = useLiveQuery(() => db.settings.get("theme"), []);
  return themeSetting?.value === "light" ? "light" : "dark";
}
