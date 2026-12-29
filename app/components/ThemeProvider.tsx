"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";

type ThemePreference = "light" | "dark" | "system";
const STORAGE_KEY = "doradca-sklepu-theme";
const LEGACY_STORAGE_KEY = "studio-nova-theme";
const ThemeContext = createContext<{ toggleTheme: () => void } | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<ThemePreference>("system");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY) ?? window.localStorage.getItem(LEGACY_STORAGE_KEY);
      if (stored === "light" || stored === "dark") setTheme(stored);
    } catch { /* Przy zablokowanej pamięci używamy motywu systemowego. */ }
    finally { setReady(true); }
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (theme === "system") document.documentElement.removeAttribute("data-theme");
    else document.documentElement.dataset.theme = theme;
    try {
      if (theme === "system") window.localStorage.removeItem(STORAGE_KEY);
      else window.localStorage.setItem(STORAGE_KEY, theme);
      window.localStorage.removeItem(LEGACY_STORAGE_KEY);
    } catch { /* Motyw strony działa również bez dostępu do pamięci przeglądarki. */ }
  }, [ready, theme]);

  function toggleTheme() {
    const activeTheme = theme === "system"
      ? window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"
      : theme;
    setTheme(activeTheme === "dark" ? "light" : "dark");
  }

  return <ThemeContext.Provider value={{ toggleTheme }}>
    <header className="site-toolbar">
      <Link href="/" className="site-toolbar-brand" aria-label="Doradca sklepu z grami — strona główna">
        <span className="site-toolbar-mark" aria-hidden="true"><i /><i /><i /></span>
        <span>Doradca sklepu z grami</span>
      </Link>
      <ThemeToggle />
    </header>
    {children}
  </ThemeContext.Provider>;
}

export function ThemeToggle() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("ThemeToggle wymaga ThemeProvider.");
  return <button type="button" className="ghost theme-toggle" onClick={context.toggleTheme} aria-label="Przełącz jasny lub ciemny motyw" title="Przełącz jasny lub ciemny motyw">
    <span aria-hidden="true">◐</span><span>Motyw</span>
  </button>;
}
