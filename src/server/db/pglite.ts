import { PGlite } from "@electric-sql/pglite";
import { btree_gist } from "@electric-sql/pglite/contrib/btree_gist";
import { drizzle } from "drizzle-orm/pglite";
import * as schema from "./schema";
import { migrar } from "./migrar";
import type { Db } from "./tipos";

export async function abrirPglite(): Promise<Db> {
  const pg = new PGlite({ extensions: { btree_gist } });
  const db = drizzle(pg, { schema }) as unknown as Db;
  await migrar(db);
  return db;
}
