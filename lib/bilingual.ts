/** The CMS stores both languages in one field; see cms/apps/web/lib/bilingual.ts for the writer. */
const PAIR = /^<div lang="en">([\s\S]*)<\/div><div lang="id">([\s\S]*)<\/div>$/;

/** Falls back to the whole content while it has no second language. */
export function pickLanguage(content: string, lang: "en" | "id"): string {
  const pair = PAIR.exec(content.trim());
  return pair ? pair[lang === "en" ? 1 : 2] : content;
}
