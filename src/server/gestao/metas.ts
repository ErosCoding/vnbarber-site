import { and, eq, inArray } from "drizzle-orm";
import * as s from "../db/schema";
import type { Db } from "../db/tipos";
import { limitesMes } from "./dashboard";
import { gte, lt } from "drizzle-orm";

// Progresso de cada meta do mês, com ranking dos barbeiros pelo percentual atingido.
export async function progressoMetas(db: Db, barbeariaId: string, mes: string) {
  const { de, ate } = limitesMes(mes);
  const ms = await db.select().from(s.metas).where(and(eq(s.metas.barbeariaId, barbeariaId), eq(s.metas.mes, mes)));
  const pros = await db.select().from(s.profissionais).where(eq(s.profissionais.barbeariaId, barbeariaId));
  const cmds = await db.select().from(s.comandas).where(and(eq(s.comandas.barbeariaId, barbeariaId), eq(s.comandas.status, "fechada"), gte(s.comandas.fechadaEm, de), lt(s.comandas.fechadaEm, ate)));
  const itens = cmds.length ? await db.select().from(s.itensComanda).where(inArray(s.itensComanda.comandaId, cmds.map((c) => c.id))) : [];
  const feito = (m: typeof ms[number]) => {
    const it = itens.filter((i) => !m.profissionalId || i.profissionalId === m.profissionalId);
    if (m.tipo === "faturamento") return it.reduce((t, i) => t + i.totalCentavos, 0);
    if (m.tipo === "produtos") return it.filter((i) => i.tipo === "produto").reduce((t, i) => t + i.qtd, 0);
    return new Set(it.filter((i) => i.tipo === "servico").map((i) => i.comandaId)).size;
  };
  return ms.map((m) => {
    const f = feito(m);
    return { ...m, nome: pros.find((p) => p.id === m.profissionalId)?.nome ?? "Barbearia", feito: f, pct: m.alvo ? Math.round((f / m.alvo) * 100) : 0 };
  }).sort((a, b) => b.pct - a.pct);
}
