import { it } from "vitest";
import { writeFileSync } from "node:fs";
import { sql } from "drizzle-orm";
import { abrirPglite } from "./pglite";
import { seedVN } from "./seed";
import { linhas } from "./migrar";

it.skipIf(!process.env.GERAR_SEED)("gera SQL dos dados da VN", async () => {
  const db = await abrirPglite();
  await seedVN(db, { donoDemo: false });
  const out: string[] = [];
  for (const t of ["barbearias", "unidades", "profissionais", "servicos", "expedientes", "planos"]) {
    const rows = linhas<Record<string, unknown>>(await db.execute(sql.raw(`select * from ${t}`)));
    for (const r of rows) {
      const cols = Object.keys(r).map((c) => `"${c}"`).join(", ");
      const vals = Object.values(r).map((v) => v === null ? "null" : Array.isArray(v) ? `ARRAY[${v.map((x) => `'${x}'`).join(",")}]::uuid[]` : v instanceof Date ? `'${v.toISOString()}'` : typeof v === "string" ? `'${v.replace(/'/g, "''")}'` : String(v)).join(", ");
      out.push(`insert into ${t} (${cols}) values (${vals}) on conflict do nothing;`);
    }
  }
  writeFileSync("/tmp/gen/seed.sql", out.join("\n"));
});
