import { abrirPglite } from "../db/pglite";
import { seedVN } from "../db/seed";
export async function criarDbTeste() {
  const db = await abrirPglite();
  const vn = await seedVN(db);
  return { db, ...vn };
}
