"use client";

import { useThemeSwitch } from "@/hooks/use-theme-switch";
import { useState, useEffect } from "react";
import { Sun, Moon, Monitor, Palette, Sparkles, Blocks } from "lucide-react";
import { Combobox } from "@/components/ui/combobox";
import { Button } from "@/components/ui/button";
import { GlassActionButton } from "@/components/liquid-glass/glass-action-button";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/hooks/use-translation";

export default function ThemeSettingsPage() {
  const { theme, switchTheme } = useThemeSwitch();
  const { t } = useTranslation();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  const themeOptions = [
    { value: "light", label: t.settings.theme.lightLabel },
    { value: "dark", label: t.settings.theme.darkLabel },
    { value: "system", label: t.settings.theme.systemLabel },
    { value: "liquid-glass-light", label: "Liquid Glass Light" },
    { value: "liquid-glass-dark", label: "Liquid Glass Dark" },
    { value: "liquid-glass-system", label: "Liquid Glass System" },
    { value: "neo-brutalism-light", label: "Neo-Brutalism Light" },
    { value: "neo-brutalism-dark", label: "Neo-Brutalism Dark" },
    { value: "neo-brutalism-system", label: "Neo-Brutalism System" },
  ];

  return (
    <div className="space-y-8 max-w-2xl animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-black italic uppercase tracking-tight flex items-center gap-3">
          <Palette className="h-8 w-8 text-primary" />
          {t.settings.theme.title}
        </h1>
        <p className="text-muted-foreground text-xs font-bold uppercase tracking-widest mt-1">
          {t.settings.theme.subtitle}
        </p>
      </div>

      <div className="space-y-6">
        <div className="space-y-3">
          <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            {t.settings.theme.label}
          </label>
          <Combobox
            options={themeOptions}
            value={theme}
            onChange={(val) => switchTheme(val)}
            placeholder={t.settings.theme.placeholder}
            searchPlaceholder={t.settings.theme.searchPlaceholder}
            className="w-full h-11"
          />
        </div>

        {/* Default Theme Section */}
        <div className="space-y-3 pt-4 border-t">
          <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Default
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => switchTheme("light")}
              className={cn(
                "h-auto flex flex-col items-center justify-center p-4 rounded-2xl border-2 transition-all gap-2 text-center",
                theme === "light" ? "border-primary bg-primary/10 text-primary" : "border-border hover:bg-muted"
              )}
            >
              <Sun className="h-6 w-6 text-amber-500" />
              <span className="text-xs font-bold">{t.settings.theme.light}</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={() => switchTheme("dark")}
              className={cn(
                "h-auto flex flex-col items-center justify-center p-4 rounded-2xl border-2 transition-all gap-2 text-center",
                theme === "dark" ? "border-primary bg-primary/10 text-primary" : "border-border hover:bg-muted"
              )}
            >
              <Moon className="h-6 w-6 text-indigo-400" />
              <span className="text-xs font-bold">{t.settings.theme.dark}</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={() => switchTheme("system")}
              className={cn(
                "h-auto flex flex-col items-center justify-center p-4 rounded-2xl border-2 transition-all gap-2 text-center",
                theme === "system" ? "border-primary bg-primary/10 text-primary" : "border-border hover:bg-muted"
              )}
            >
              <Monitor className="h-6 w-6 text-emerald-400" />
              <span className="text-xs font-bold">{t.settings.theme.system}</span>
            </Button>
          </div>
        </div>

        {/* Liquid Glass Theme Section */}
        <div className="space-y-3 pt-4 border-t">
          <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-sky-400" />
            Liquid Glass
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
            <div
              className={cn(
                "flex flex-col items-center justify-center p-3 rounded-2xl border-2 transition-all gap-2 text-center",
                theme === "liquid-glass-light" ? "border-primary bg-primary/10" : "border-border"
              )}
            >
              <Sun className="h-5 w-5 text-amber-500" />
              <GlassActionButton
                onAction={() => switchTheme("liquid-glass-light")}
                className="w-full text-xs font-bold"
              >
                Glass Light
              </GlassActionButton>
            </div>

            <div
              className={cn(
                "flex flex-col items-center justify-center p-3 rounded-2xl border-2 transition-all gap-2 text-center",
                theme === "liquid-glass-dark" ? "border-primary bg-primary/10" : "border-border"
              )}
            >
              <Moon className="h-5 w-5 text-indigo-400" />
              <GlassActionButton
                onAction={() => switchTheme("liquid-glass-dark")}
                className="w-full text-xs font-bold"
              >
                Glass Dark
              </GlassActionButton>
            </div>

            <div
              className={cn(
                "flex flex-col items-center justify-center p-3 rounded-2xl border-2 transition-all gap-2 text-center",
                theme === "liquid-glass-system" ? "border-primary bg-primary/10" : "border-border"
              )}
            >
              <Monitor className="h-5 w-5 text-emerald-400" />
              <GlassActionButton
                onAction={() => switchTheme("liquid-glass-system")}
                className="w-full text-xs font-bold"
              >
                Glass System
              </GlassActionButton>
            </div>
          </div>
        </div>

        {/* Neo-Brutalism Theme Section */}
        <div className="space-y-3 pt-4 border-t">
          <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <Blocks className="h-3.5 w-3.5 text-amber-500" />
            Neo-Brutalism
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => switchTheme("neo-brutalism-light")}
              className={cn(
                "h-auto flex flex-col items-center justify-center p-4 rounded-lg border-2 shadow-[3px_3px_0px_0px_currentColor] transition-all gap-2 text-center",
                theme === "neo-brutalism-light"
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border hover:bg-muted"
              )}
            >
              <Sun className="h-6 w-6 text-amber-500" />
              <span className="text-xs font-bold">Brutalism Light</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={() => switchTheme("neo-brutalism-dark")}
              className={cn(
                "h-auto flex flex-col items-center justify-center p-4 rounded-lg border-2 shadow-[3px_3px_0px_0px_currentColor] transition-all gap-2 text-center",
                theme === "neo-brutalism-dark"
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border hover:bg-muted"
              )}
            >
              <Moon className="h-6 w-6 text-indigo-400" />
              <span className="text-xs font-bold">Brutalism Dark</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={() => switchTheme("neo-brutalism-system")}
              className={cn(
                "h-auto flex flex-col items-center justify-center p-4 rounded-lg border-2 shadow-[3px_3px_0px_0px_currentColor] transition-all gap-2 text-center",
                theme === "neo-brutalism-system"
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border hover:bg-muted"
              )}
            >
              <Monitor className="h-6 w-6 text-emerald-400" />
              <span className="text-xs font-bold">Brutalism System</span>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
