// Junta as migrações SQL de drizzle/ num módulo TS, para rodarem também na Vercel (sem ler arquivos).
import { readFileSync, writeFileSync } from "node:fs";
const j = JSON.parse(readFileSync("drizzle/meta/_journal.json", "utf8"));
// Sem "public." fixo: as tabelas vão para o schema do search_path (ex.: vnbarber dentro de outro projeto).
const lista = j.entries.map((e) => ({ tag: e.tag, sql: readFileSync(`drizzle/${e.tag}.sql`, "utf8").replaceAll('"public".', "") }));
writeFileSync("src/server/db/migracoes.gen.ts", `// Gerado por scripts/migracoes.mjs. Não editar.\nexport const MIGRACOES: { tag: string; sql: string }[] = ${JSON.stringify(lista, null, 1)};\n`);
console.log(`migracoes: ${lista.length}`);
