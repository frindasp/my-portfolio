import type { AboutData } from "@/lib/types";

/** What a language lacks comes from the other one. */
export function pickLanguage(about: NonNullable<AboutData["about"]>, lang: "en" | "id") {
  const { content, contentIndonesian, cvEnglish, cvIndonesian } = about;
  return lang === "en"
    ? { html: content, cv: cvEnglish ?? cvIndonesian }
    : { html: contentIndonesian ?? content, cv: cvIndonesian ?? cvEnglish };
}
