/** The CMS stores both languages, each with its CV, in one field; see cms/apps/web/lib/bilingual.ts for the writer. */
const PAIR =
  /^<div lang="en"(?: data-cv="(https:[^"]*)")?>([\s\S]*)<\/div><div lang="id"(?: data-cv="(https:[^"]*)")?>([\s\S]*)<\/div>$/;

/** What a language lacks comes from the other one. */
export function pickLanguage(content: string, lang: "en" | "id"): { html: string; cv?: string } {
  const pair = PAIR.exec(content.trim());
  if (!pair) return { html: content };
  const [, enCv, en, idCv, id] = pair;
  return lang === "en" ? { html: en, cv: enCv || idCv } : { html: id || en, cv: idCv || enCv };
}
