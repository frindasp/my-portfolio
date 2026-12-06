"use client";

import * as React from "react";
import { ThemeProvider as NextThemesProvider, useTheme } from "next-themes";

type StylePreset = "default" | "liquid-glass" | "neo-brutalism";

function getStylePreset(theme?: string): StylePreset {
  if (theme?.startsWith("liquid-glass")) return "liquid-glass";
  if (theme?.startsWith("neo-brutalism")) return "neo-brutalism";
  return "default";
}

function resolveIsDark(theme: string | undefined, systemDark: boolean): boolean {
  if (theme === "dark" || Boolean(theme?.endsWith("-dark"))) return true;
  if (theme === "light" || Boolean(theme?.endsWith("-light"))) return false;
  return systemDark;
}

function ThemeModeSync() {
  const { theme, setTheme } = useTheme();

  React.useEffect(() => {
    if (theme === "liquid-glass") {
      setTheme("liquid-glass-dark");
      return;
    }

    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");

    const applyThemeMeta = () => {
      const root = document.documentElement;
      const isDark = resolveIsDark(theme, mediaQuery.matches);
      const preset = getStylePreset(theme);

      root.classList.toggle("is-dark", isDark);
      root.dataset.stylePreset = preset;
      root.dataset.colorMode = isDark ? "dark" : "light";
      root.style.colorScheme = isDark ? "dark" : "light";
    };

    applyThemeMeta();
    mediaQuery.addEventListener("change", applyThemeMeta);
    return () => mediaQuery.removeEventListener("change", applyThemeMeta);
  }, [theme, setTheme]);

  return null;
}

export function ThemeProvider({
  children,
  ...props
}: React.ComponentProps<typeof NextThemesProvider>) {
  return (
    <NextThemesProvider {...props}>
      <ThemeModeSync />
      {children}
    </NextThemesProvider>
  );
}
