export type Theme = "light" | "dark";
const KEY = "theme";

export function getStoredTheme(): Theme | null {
  try {
    const v = localStorage.getItem(KEY);
    return v === "light" || v === "dark" ? v : null;
  } catch {
    return null;
  }
}

export function systemTheme(): Theme {
  try {
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  } catch {
    return "light";
  }
}

export function currentTheme(): Theme {
  return getStoredTheme() ?? systemTheme();
}

/** Applies and persists an explicit override. */
export function setTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    /* storage unavailable: override lasts for this session only */
  }
}

/** Applies only an existing override; otherwise CSS follows prefers-color-scheme. */
export function applyStoredTheme(): void {
  const t = getStoredTheme();
  if (t) document.documentElement.dataset.theme = t;
}
