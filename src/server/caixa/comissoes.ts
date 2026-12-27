// Comissões: a regra mais específica vence (barbeiro + serviço > barbeiro > serviço > padrão da barbearia).
// Serviço coberto pelo Plano Gold entra com metade do preço de tabela como base (ajustável depois com o dono).
import { and, eq, gte, inArray, lt } from "drizzle-orm";
import * as s from "../db/schema";
import type { Db } from "../db/tipos";

export const BASE_PLANO_PCT = 50;

type Regra = typeof s.regrasComissao.$inferSelect;
export function pctPara(regras: Regra[], padrao: { servico: number; produto: number }, profissionalId: string, tipo: "servico" | "produto", servicoId: string | null) {
  const de = regras.filter((r) => r.tipo === tipo);
  return (
    de.find((r) => r.profissionalId === profissionalId && servicoId && r.servicoId === servicoId)?.pct ??
    de.find((r) => r.profissionalId === profissionalId && !r.servicoId)?.pct ??
    de.find((r) => !r.profissionalId && servicoId && r.servicoId === servicoId)?.pct ??
    (tipo === "servico" ? padrao.servico : padrao.produto)
  );
}

export type LinhaComissao = { profissionalId: string; nome: string; atendimentos: number; servicosCentavos: number; produtosCentavos: number; comissaoCentavos: number };

export async function extratoComissoes(db: Db, barbeariaId: string, de: Date, ate: Date): Promise<LinhaComissao[]> {
  const b = (await db.select().from(s.barbearias).where(eq(s.barbearias.id, barbeariaId)))[0];
  const pros = await db.select().from(s.profissionais).where(eq(s.profissionais.barbeariaId, barbeariaId));
  const regras = await db.select().from(s.regrasComissao).where(eq(s.regrasComissao.barbeariaId, barbeariaId));
  const cmds = await db.select().from(s.comandas).where(and(eq(s.comandas.barbeariaId, barbeariaId), eq(s.comandas.status, "fechada"), gte(s.comandas.fechadaEm, de), lt(s.comandas.fechadaEm, ate)));
  const itens = cmds.length ? await db.select().from(s.itensComanda).where(inArray(s.itensComanda.comandaId, cmds.map((c) => c.id))) : [];
  const padrao = { servico: b.comissaoServicoPct, produto: b.comissaoProdutoPct };
  const out = new Map<string, LinhaComissao>(pros.map((p) => [p.id, { profissionalId: p.id, nome: p.nome, atendimentos: 0, servicosCentavos: 0, produtosCentavos: 0, comissaoCentavos: 0 }]));
  const atendeu = new Map<string, Set<string>>();
  for (const i of itens) {
    if (!i.profissionalId || !out.has(i.profissionalId)) continue;
    const l = out.get(i.profissionalId)!;
    const base = i.cobertoPlano ? Math.round((i.precoUnitCentavos * BASE_PLANO_PCT) / 100) : i.totalCentavos;
    const pct = pctPara(regras, padrao, i.profissionalId, i.tipo, i.servicoId);
    if (i.tipo === "servico") {
      l.servicosCentavos += base;
      if (!atendeu.has(i.profissionalId)) atendeu.set(i.profissionalId, new Set());
      atendeu.get(i.profissionalId)!.add(i.comandaId);
    } else l.produtosCentavos += base;
    l.comissaoCentavos += Math.round((base * pct) / 100);
  }
  for (const [p, set] of atendeu) out.get(p)!.atendimentos = set.size;
  return [...out.values()].sort((a, b) => b.comissaoCentavos - a.comissaoCentavos);
}

export async function holerite(db: Db, barbeariaId: string, profissionalId: string, de: Date, ate: Date) {
  const p = (await db.select().from(s.profissionais).where(eq(s.profissionais.id, profissionalId)))[0];
  const l = (await extratoComissoes(db, barbeariaId, de, ate)).find((x) => x.profissionalId === profissionalId)!;
  return { ...l, nome: p.nome, fixoCentavos: p.salarioFixoCentavos, totalCentavos: p.salarioFixoCentavos + l.comissaoCentavos };
}
