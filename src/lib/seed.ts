import { db } from "@/lib/db";

const THEME_KEY = "theme";

export async function bootstrapLocalVault() {
  const theme = localStorage.getItem(THEME_KEY) ?? "dark";
  document.documentElement.classList.toggle("dark", theme === "dark");

  const existingTheme = await db.settings.get(THEME_KEY);
  if (!existingTheme) {
    await db.settings.put({
      key: THEME_KEY,
      value: theme,
      updatedAt: new Date().toISOString(),
    });
  }
}

export async function setTheme(theme: "dark" | "light") {
  localStorage.setItem(THEME_KEY, theme);
  document.documentElement.classList.toggle("dark", theme === "dark");
  await db.settings.put({
    key: THEME_KEY,
    value: theme,
    updatedAt: new Date().toISOString(),
  });
}
