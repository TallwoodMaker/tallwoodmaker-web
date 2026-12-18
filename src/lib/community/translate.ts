import "server-only";
import { languageName } from "./countries";
import { createHash } from "node:crypto";
import Anthropic from "@anthropic-ai/sdk";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Shown } from "./types";

/**
 * Automatic translation of members' texts (zadanie-5, part 9).
 *
 * Every text is stored as written, with the language it was written in.
 * A member reads it in the language of the site they use; the translation
 * is made the first time someone opens the text in that language and kept
 * in community_translations, so each text is translated into a language
 * once. If anything fails, the original is shown.
 */

/** The small, cheap model: translation is a simple, high-volume job. */
const MODEL = "claude-haiku-5-5";

const LANGUAGE_NAMES: Record<string, string> = {
  en: "English",
  de: "German",
  es: "Spanish",
  pt: "Portuguese",
  fr: "French",
  pl: "Polish",
  cs: "Czech",
  sk: "Slovak",
};

const SYSTEM = `You translate short texts written by woodworkers and furniture makers in an online members' community. The texts are posts, comments, build notes and video subtitles about building furniture: kitchens, wardrobes, cabinets, workshops, pricing jobs for clients.

Translate naturally, the way a tradesperson in the target country would say it. Keep the tone of the original: informal stays informal. Do not add, explain, shorten or censor anything.

Trade vocabulary. Use the term a cabinet maker in the target language actually uses for:
- edge banding (the strip glued on the edge of a board; also "ABS edge")
- confirmat (the one-piece furniture screw; keep the word "confirmat" or its local spelling)
- cam lock / cam and dowel (the eccentric knock-down fitting)
- MFC / melamine faced chipboard / laminated chipboard (the board itself; not "MDF", not "plywood")
- plinth / kickboard / toe kick (the strip under base cabinets)
- carcass / carcase (the box of a cabinet without doors and fronts)

Never translate or change:
- dimensions, measurements, quantities and units (600 x 720 mm, 18 mm, 2.4 m, 3 pcs)
- prices and currencies
- brand names, product names and model numbers (Blum, Hettich, Festool, Egger, Makita, MebCut, TallWoodMaker)
- names of people, @handles, links and e-mail addresses
- line breaks: keep the same paragraphs as the original

For every item, first decide which language it is written in and report it as a lowercase ISO 639-1 code in "source_lang". If an item is already written in the target language, return it unchanged.`;

const RESPONSE_SCHEMA = {
  type: "object",
  properties: {
    items: {
      type: "array",
      items: {
        type: "object",
        properties: {
          id: { type: "integer" },
          source_lang: { type: "string" },
          text: { type: "string" },
        },
        required: ["id", "source_lang", "text"],
        additionalProperties: false,
      },
    },
  },
  required: ["items"],
  additionalProperties: false,
} as const;

export function translationConfigured(): boolean {
  return !!process.env.ANTHROPIC_API_KEY;
}

let client: Anthropic | null = null;
function anthropic(): Anthropic {
  client ??= new Anthropic();
  return client;
}

export function hashText(text: string): string {
  return createHash("sha256").update(text).digest("hex").slice(0, 24);
}

type Translated = { source: string; text: string };

/** Texts per request and characters per request (keeps answers short). */
const MAX_ITEMS = 40;
const MAX_CHARS = 12_000;

async function translateChunk(
  texts: string[],
  target: string,
  note?: string
): Promise<(Translated | null)[]> {
  const targetName = LANGUAGE_NAMES[target] ?? target;
  const response = await anthropic().messages.create({
    model: MODEL,
    max_tokens: 16000,
    system: SYSTEM,
    output_config: {
      effort: "low",
      format: { type: "json_schema", schema: RESPONSE_SCHEMA },
    },
    messages: [
      {
        role: "user",
        content: `Target language: ${targetName} (${target}).${note ? `\n${note}` : ""}\n\nTranslate the "text" of every item and answer with one result per item, with the same "id".\n\n${JSON.stringify(
          texts.map((text, id) => ({ id, text }))
        )}`,
      },
    ],
  });

  // A refusal or a cut-off answer has no usable JSON: show the originals.
  if (response.stop_reason !== "end_turn") {
    console.error(`Translation stopped early: ${response.stop_reason}`);
    return texts.map(() => null);
  }
  const block = response.content.find((b) => b.type === "text");
  if (!block || block.type !== "text") return texts.map(() => null);

  const parsed = JSON.parse(block.text) as {
    items: { id: number; source_lang: string; text: string }[];
  };
  const out: (Translated | null)[] = texts.map(() => null);
  for (const item of parsed.items) {
    if (!Number.isInteger(item.id) || item.id < 0 || item.id >= texts.length) {
      continue;
    }
    const source = /^[a-z]{2}$/.test(item.source_lang) ? item.source_lang : "";
    if (!source || !item.text.trim()) continue;
    out[item.id] = { source, text: item.text };
  }
  return out;
}

/**
 * Translates texts into `target`, in order. An entry is null where no
 * translation could be made (the caller shows the original). Never throws.
 */
export async function translateTexts(
  texts: string[],
  target: string,
  note?: string
): Promise<(Translated | null)[]> {
  if (!translationConfigured() || !texts.length) return texts.map(() => null);

  const chunks: number[][] = [];
  let current: number[] = [];
  let chars = 0;
  texts.forEach((text, index) => {
    if (
      current.length &&
      (current.length >= MAX_ITEMS || chars + text.length > MAX_CHARS)
    ) {
      chunks.push(current);
      current = [];
      chars = 0;
    }
    current.push(index);
    chars += text.length;
  });
  if (current.length) chunks.push(current);

  const out: (Translated | null)[] = texts.map(() => null);
  await Promise.all(
    chunks.map(async (indexes) => {
      try {
        const results = await translateChunk(
          indexes.map((i) => texts[i]),
          target,
          note
        );
        results.forEach((result, position) => {
          out[indexes[position]] = result;
        });
      } catch (error) {
        if (error instanceof Anthropic.RateLimitError) {
          console.error("Translation rate limited; showing originals");
        } else if (error instanceof Anthropic.APIError) {
          console.error(`Translation API error ${error.status}: ${error.message}`);
        } else {
          console.error("Translation failed:", error);
        }
      }
    })
  );
  return out;
}

export type Translatable = {
  entity: "post" | "comment" | "build" | "video";
  id: string;
  field: string;
  text: string | null | undefined;
  /** Language stored with the text. */
  lang: string | null | undefined;
};

export const shownKey = (entity: string, id: string, field: string) =>
  `${entity}:${id}:${field}`;

const TABLES = {
  post: "community_posts",
  comment: "community_comments",
  build: "community_builds",
} as const;

/**
 * Returns every text the way a reader in `locale` should see it: the
 * stored translation if there is one, a fresh one (stored for next time)
 * if not, and the original where no translation is needed or possible.
 */
export async function localize(
  items: Translatable[],
  locale: string
): Promise<Map<string, Shown>> {
  const shown = new Map<string, Shown>();
  const wanted: (Translatable & { text: string; hash: string })[] = [];

  for (const item of items) {
    const text = item.text ?? "";
    const key = shownKey(item.entity, item.id, item.field);
    shown.set(key, { text });
    if (!text.trim() || item.lang === locale) continue;
    wanted.push({ ...item, text, hash: hashText(text) });
  }
  if (!wanted.length) return shown;

  const admin = createAdminClient();
  const apply = (item: (typeof wanted)[number], translated: string) => {
    // Unchanged text means it was already in the reader's language.
    if (translated.trim() === item.text.trim()) return;
    shown.set(shownKey(item.entity, item.id, item.field), {
      text: translated,
      original: item.text,
      from: item.lang ?? undefined,
      fromName: item.lang ? languageName(item.lang, locale) : undefined,
    });
  };

  try {
    const { data: cached, error } = await admin
      .from("community_translations")
      .select("entity, entity_id, field, source_hash, text")
      .eq("lang", locale)
      .in("entity_id", [...new Set(wanted.map((item) => item.id))]);
    if (error) throw error;
    const byKey = new Map(
      (cached ?? []).map((row) => [
        shownKey(row.entity, row.entity_id, row.field),
        row,
      ])
    );

    const missing: typeof wanted = [];
    for (const item of wanted) {
      const row = byKey.get(shownKey(item.entity, item.id, item.field));
      if (row && row.source_hash === item.hash) apply(item, row.text);
      else missing.push(item);
    }
    if (!missing.length || !translationConfigured()) return shown;

    const results = await translateTexts(
      missing.map((item) => item.text),
      locale
    );
    const rows: Record<string, string>[] = [];
    const langFixes: { item: (typeof wanted)[number]; source: string }[] = [];
    results.forEach((result, index) => {
      if (!result) return;
      const item = missing[index];
      const same = result.source === locale;
      // The stored language was a guess (the writer's site language): keep
      // what the model found, so "Translated from …" names the right one.
      if (result.source !== item.lang) {
        langFixes.push({ item, source: result.source });
        item.lang = result.source;
      }
      const text = same ? item.text : result.text;
      apply(item, text);
      rows.push({
        entity: item.entity,
        entity_id: item.id,
        field: item.field,
        lang: locale,
        source_hash: item.hash,
        text,
      });
    });

    if (rows.length) {
      const { error: saveError } = await admin
        .from("community_translations")
        .upsert(rows, { onConflict: "entity,entity_id,field,lang" });
      if (saveError) console.error("Saving translations failed:", saveError);
    }
    // Only the main text decides the language of a row.
    await Promise.all(
      langFixes
        .filter(
          ({ item }) =>
            item.entity !== "video" &&
            (item.field === "body" || item.field === "title")
        )
        .map(({ item, source }) =>
          admin
            .from(TABLES[item.entity as keyof typeof TABLES])
            .update({ lang: source, lang_detected: true })
            .eq("id", item.id)
            .eq("lang_detected", false)
        )
    );
  } catch (error) {
    console.error("Localizing community texts failed:", error);
  }
  return shown;
}

/**
 * Finds the language a new text is written in and stores it with the row.
 * Runs after the response (next/server `after`), so writing stays fast.
 * Until it has run, the row carries the writer's site language.
 */
export async function detectAndStoreLanguage(
  entity: keyof typeof TABLES,
  id: string,
  text: string
): Promise<void> {
  if (!translationConfigured() || text.trim().length < 12) return;
  try {
    // Asking for English is the cheapest way to get the source language.
    const [result] = await translateTexts([text.slice(0, 600)], "en");
    if (!result) return;
    await createAdminClient()
      .from(TABLES[entity])
      .update({ lang: result.source, lang_detected: true })
      .eq("id", id);
  } catch (error) {
    console.error("Language detection failed:", error);
  }
}
