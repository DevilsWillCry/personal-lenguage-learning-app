import type { DictionaryEntry } from "@lla/shared";

const UPSTREAM = "https://api.dictionaryapi.dev/api/v2/entries/en/";
const CACHE_TTL_S = 7 * 24 * 3600;
const MAX_SENSES = 8;
const MAX_RELATED = 10;

type RawEntry = {
  phonetics?: { text?: string; audio?: string }[];
  phonetic?: string;
  meanings?: {
    partOfSpeech?: string;
    definitions?: { definition?: string; synonyms?: string[]; antonyms?: string[] }[];
    synonyms?: string[];
    antonyms?: string[];
  }[];
};

export class DictionaryUpstreamError extends Error {}

function uniq(xs: string[]): string[] {
  return [...new Set(xs.map((x) => x.trim()).filter(Boolean))].slice(0, MAX_RELATED);
}

export function mapDictionary(raw: unknown): DictionaryEntry | null {
  if (!Array.isArray(raw) || raw.length === 0) return null;
  const entries = raw as RawEntry[];
  const phonetics = entries.flatMap((e) => e.phonetics ?? []);
  const ipa = phonetics.find((p) => p.text)?.text ?? entries.find((e) => e.phonetic)?.phonetic;
  let audio = phonetics.find((p) => p.audio)?.audio;
  if (audio?.startsWith("//")) audio = `https:${audio}`;
  const senses: DictionaryEntry["senses"] = [];
  const synonyms: string[] = [];
  const antonyms: string[] = [];
  for (const m of entries.flatMap((e) => e.meanings ?? [])) {
    synonyms.push(...(m.synonyms ?? []));
    antonyms.push(...(m.antonyms ?? []));
    for (const d of m.definitions ?? []) {
      if (d.definition && senses.length < MAX_SENSES) {
        senses.push({ pos: m.partOfSpeech ?? "", definitionEn: d.definition });
      }
      synonyms.push(...(d.synonyms ?? []));
      antonyms.push(...(d.antonyms ?? []));
    }
  }
  if (senses.length === 0 && !ipa) return null;
  const out: DictionaryEntry = { senses, synonyms: uniq(synonyms), antonyms: uniq(antonyms) };
  if (ipa) out.ipa = ipa;
  if (audio) out.audioUrl = audio;
  return out;
}

function cacheStore(): Cache | null {
  try {
    return typeof caches !== "undefined" && "default" in caches ? (caches as unknown as { default: Cache }).default : null;
  } catch {
    return null;
  }
}

/**
 * Looks a term up in dictionaryapi.dev. Returns null when the word is unknown.
 * Hits are cached for 7 days in the Workers edge cache. Other upstream failures throw.
 */
export async function lookupDictionary(term: string): Promise<DictionaryEntry | null> {
  const key = term.trim().toLowerCase();
  if (!key) return null;
  const cacheKey = new Request(`https://dictionary-cache.invalid/${encodeURIComponent(key)}`);
  const cache = cacheStore();

  try {
    const hit = await cache?.match(cacheKey);
    if (hit) return (await hit.json()) as DictionaryEntry;
  } catch {
    /* cache is best effort */
  }

  let res: Response;
  try {
    res = await fetch(UPSTREAM + encodeURIComponent(key));
  } catch {
    throw new DictionaryUpstreamError("Dictionary unreachable");
  }
  if (res.status === 404) return null;
  if (!res.ok) throw new DictionaryUpstreamError(`Dictionary error ${res.status}`);
  const entry = mapDictionary(await res.json().catch(() => null));
  if (!entry) return null;

  try {
    await cache?.put(
      cacheKey,
      new Response(JSON.stringify(entry), {
        headers: { "Content-Type": "application/json", "Cache-Control": `public, max-age=${CACHE_TTL_S}` },
      }),
    );
  } catch {
    /* cache is best effort */
  }
  return entry;
}
