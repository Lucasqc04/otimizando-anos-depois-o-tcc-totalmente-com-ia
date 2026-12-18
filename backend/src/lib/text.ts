/** Filtro simples de termos ofensivos (pt-BR e en). Mascarar é mais amigável do que bloquear. */
const BLOCKLIST = [
  "porra", "caralho", "merda", "puta", "puto", "viado", "arrombado", "buceta", "cacete", "fdp",
  "otario", "otário", "babaca", "idiota", "imbecil", "fuck", "shit", "bitch", "asshole",
];

const pattern = new RegExp(`(^|[^\\p{L}])(${BLOCKLIST.join("|")})(?=$|[^\\p{L}])`, "giu");

export function cleanText(input: string): string {
  return input.replace(pattern, (_match, before: string, word: string) => before + "*".repeat(word.length)).trim();
}

export function normalizeTags(values: string[] | undefined, max = 8): string[] {
  const seen = new Map<string, string>();
  for (const raw of values ?? []) {
    const tag = raw.trim().replace(/\s+/g, " ").slice(0, 30);
    if (tag && !seen.has(tag.toLowerCase())) seen.set(tag.toLowerCase(), tag);
  }
  return [...seen.values()].slice(0, max);
}

export function emptyToNull(value: string | null | undefined) {
  if (value === undefined) return undefined;
  const trimmed = (value ?? "").trim();
  return trimmed === "" ? null : trimmed;
}
