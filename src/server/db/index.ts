// Conexão com o banco. Com DATABASE_URL usa o Postgres de verdade (Supabase, Neon...).
// Sem ele, sobe um Postgres em memória (PGlite) com os dados de demonstração da VN.
import "server-only";
import type { Db } from "./tipos";
import * as schema from "./schema";
import { migrar } from "./migrar";

export type { Db };
export { schema };

const g = globalThis as unknown as { __vnDb?: Promise<Db> };

export const modoDemo = () => !process.env.DATABASE_URL;

export function getDb(): Promise<Db> {
  if (!g.__vnDb) g.__vnDb = abrir();
  return g.__vnDb;
}

async function abrir(): Promise<Db> {
  if (process.env.DATABASE_URL) {
    const { default: postgres } = await import("postgres");
    const { drizzle } = await import("drizzle-orm/postgres-js");
    const cliente = postgres(process.env.DATABASE_URL, { prepare: false, max: 5 });
    const db = drizzle(cliente, { schema }) as unknown as Db;
    if (process.env.MIGRAR_AO_INICIAR === "1") await migrar(db);
    return db;
  }
  const { abrirPglite } = await import("./pglite");
  const db = await abrirPglite();
  const { seedVN, seedDemo } = await import("./seed");
  const vn = await seedVN(db);
  await seedDemo(db, vn, new Date());
  return db;
}
