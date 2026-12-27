import { sql } from "drizzle-orm";
import { MIGRACOES } from "./migracoes.gen";
import type { Db } from "./tipos";

// Migrador simples: roda cada arquivo uma vez, em ordem, dentro de uma transação.
export async function migrar(db: Db) {
  await db.execute(sql`create table if not exists _migracoes (tag text primary key, em timestamptz not null default now())`);
  const tags = new Set(linhas<{ tag: string }>(await db.execute(sql`select tag from _migracoes`)).map((r) => r.tag));
  for (const m of MIGRACOES) {
    if (tags.has(m.tag)) continue;
    await db.transaction(async (tx) => {
      for (const parte of m.sql.split("--> statement-breakpoint")) {
        const s = parte.trim();
        if (s) await tx.execute(sql.raw(s));
      }
      await tx.execute(sql`insert into _migracoes (tag) values (${m.tag})`);
    });
  }
}

// postgres-js devolve um array; PGlite devolve { rows }.
export function linhas<T = Record<string, unknown>>(r: unknown): T[] {
  if (Array.isArray(r)) return r as T[];
  return ((r as { rows?: T[] }).rows ?? []) as T[];
}
