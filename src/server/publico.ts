// Ponte entre as rotas públicas e os serviços: barbearia atual e conversão de slugs em ids.
import "server-only";
import { and, eq, inArray } from "drizzle-orm";
import { getDb } from "./db";
import * as s from "./db/schema";
import type { Db } from "./db/tipos";

export async function contexto() {
  const db = await getDb();
  const slug = process.env.BARBEARIA_SLUG || "vn-barber";
  const b = await db.query.barbearias.findFirst({ where: eq(s.barbearias.slug, slug) });
  if (!b) throw new Error(`Barbearia ${slug} não encontrada no banco.`);
  return { db, barbearia: b, barbeariaId: b.id };
}

export async function idsPorSlug(db: Db, barbeariaId: string, servicos: string[], barbeiro?: string | null) {
  const sv = servicos.length ? await db.select({ id: s.servicos.id }).from(s.servicos).where(and(eq(s.servicos.barbeariaId, barbeariaId), inArray(s.servicos.slug, servicos))) : [];
  let profissionalId: string | null = null;
  if (barbeiro && barbeiro !== "qualquer") {
    const p = await db.query.profissionais.findFirst({ where: and(eq(s.profissionais.barbeariaId, barbeariaId), eq(s.profissionais.slug, barbeiro)) });
    profissionalId = p?.id ?? "00000000-0000-0000-0000-000000000000";
  }
  return { servicoIds: sv.length === servicos.length ? sv.map((x) => x.id) : [], profissionalId };
}

export const json = (dados: unknown, status = 200) => Response.json(dados, { status, headers: { "Cache-Control": "no-store" } });
