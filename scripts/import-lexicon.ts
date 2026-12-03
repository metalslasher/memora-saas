// Imports the program lists (data/lexicon) into the shared lexicon. Idempotent:
// upserts lexicon rows (never touches AI content) and syncs lexicon_lists.
// Run: npx tsx --env-file=.env.local scripts/import-lexicon.ts
import fs from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { lemmaKey } from "@/lib/memora/duplicates";
import type { ProgramList } from "@/lib/memora/program";
import type { Database } from "@/lib/supabase/database.types";

const admin = createClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: { persistSession: false },
});

const dir = "data/lexicon";
// Primary list of a lemma (lexicon.source_list): the first list it appears in.
type Source = { list: ProgramList; file: string; rankColumn: number | null; keep?: (columns: string[]) => boolean };
const sources: Source[] = [
  { list: "ngsl", file: "NGSL_12_stats.csv", rankColumn: 1 },
  { list: "ngsl_spoken", file: "NGSL-Spoken_12_stats.csv", rankColumn: 1 },
  { list: "bsl", file: "BSL_120_stats.csv", rankColumn: 1 },
  { list: "theme_work", file: "themes_work.csv", rankColumn: null },
  { list: "theme_travel", file: "themes_travel.csv", rankColumn: null },
  { list: "theme_talk", file: "themes_talk.csv", rankColumn: null },
  // Deep core: general frequency beyond NGSL (NAWL and unlisted words; "Sup" = numbers, names).
  { list: "frequency", file: "frequency_12k.csv", rankColumn: 1, keep: (columns) => columns[2] === "" || columns[2] === "NAWL" },
];

// Not words to learn: prefixes split off by the corpus tokenizer and a transcript artifact.
const skip = new Set(["mister", "non", "anti", "mid", "pre", "multi", "semi", "co"]);

function rows(file: string) {
  return fs.readFileSync(`${dir}/${file}`, "utf8").replace(/^﻿/, "").trim().split(/\r?\n/).slice(1);
}

function chunks<T>(items: T[], size: number) {
  return Array.from({ length: Math.ceil(items.length / size) }, (_, index) => items.slice(index * size, (index + 1) * size));
}

async function main() {
  const frequency = new Map(
    rows("frequency_12k.csv").map((line) => {
      const [lemma, rank] = line.split(",");
      return [lemma, Number(rank)] as const;
    }),
  );

  const lists = new Map<ProgramList, Map<string, number>>();
  const primary = new Map<string, ProgramList>();
  for (const source of sources) {
    const entries = new Map<string, number>();
    rows(source.file).forEach((line, index) => {
      if (source.keep && !source.keep(line.split(","))) return;
      // Themed phrases may contain commas ("check, please"): the whole line is the text.
      const text = source.rankColumn === null ? line : line.split(",")[0];
      const lemma = lemmaKey(text);
      const rank = source.rankColumn === null ? index + 1 : Number(line.split(",")[source.rankColumn]);
      if (!lemma || !(rank > 0) || entries.has(lemma) || skip.has(lemma)) return;
      entries.set(lemma, rank);
      if (!primary.has(lemma)) primary.set(lemma, source.list);
    });
    lists.set(source.list, entries);
    console.log(`${source.list}: ${entries.size}`);
  }

  const lexiconRows = [...primary.entries()].map(([lemma, list]) => ({
    lemma,
    part_of_speech: "",
    frequency_rank: frequency.get(lemma) ?? null,
    source_list: list,
  }));
  const ids = new Map<string, string>();
  for (const chunk of chunks(lexiconRows, 500)) {
    const { data, error } = await admin
      .from("lexicon")
      .upsert(chunk, { onConflict: "lemma,part_of_speech" })
      .select("id,lemma");
    if (error) throw error;
    for (const row of data) ids.set(row.lemma, row.id);
  }
  console.log(`lexicon rows upserted: ${ids.size}`);

  for (const [list, entries] of lists) {
    const wanted = [...entries.entries()].map(([lemma, rank]) => ({ list, lexicon_id: ids.get(lemma)!, rank }));
    for (const chunk of chunks(wanted, 500)) {
      const { error } = await admin.from("lexicon_lists").upsert(chunk, { onConflict: "list,lexicon_id" });
      if (error) throw error;
    }
    // The API returns at most 1,000 rows per request: read the list page by page.
    const existing: Array<{ lexicon_id: string }> = [];
    for (let from = 0; ; from += 1000) {
      const { data, error } = await admin
        .from("lexicon_lists")
        .select("lexicon_id")
        .eq("list", list)
        .order("lexicon_id")
        .range(from, from + 999);
      if (error) throw error;
      existing.push(...data);
      if (data.length < 1000) break;
    }
    const keep = new Set(wanted.map((row) => row.lexicon_id));
    const stale = existing.map((row) => row.lexicon_id).filter((id) => !keep.has(id));
    for (const chunk of chunks(stale, 200)) {
      const { error: deleteError } = await admin.from("lexicon_lists").delete().eq("list", list).in("lexicon_id", chunk);
      if (deleteError) throw deleteError;
    }
    console.log(`${list}: ${wanted.length} linked, ${stale.length} stale removed`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
