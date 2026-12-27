// DRE simples do mês e contas a pagar/receber.
import { and, asc, eq, gte, inArray, isNull, lt, lte } from "drizzle-orm";
import * as s from "../db/schema";
import type { Db } from "../db/tipos";
import { extratoComissoes } from "../caixa/comissoes";
import { diasDoMes } from "../agenda/tempo";
import { indicadores, limitesMes } from "./dashboard";

export async function dre(db: Db, barbeariaId: string, mes: string, hoje: string) {
  const { de, ate } = limitesMes(mes);
  const ind = await indicadores(db, barbeariaId, mes, hoje);
  const cmds = await db.select({ id: s.comandas.id, desc: s.comandas.descontoCentavos }).from(s.comandas).where(and(eq(s.comandas.barbeariaId, barbeariaId), eq(s.comandas.status, "fechada"), gte(s.comandas.fechadaEm, de), lt(s.comandas.fechadaEm, ate)));
  const itens = cmds.length ? await db.select({ i: s.itensComanda, custo: s.produtos.custoCentavos }).from(s.itensComanda).leftJoin(s.produtos, eq(s.produtos.id, s.itensComanda.produtoId)).where(inArray(s.itensComanda.comandaId, cmds.map((c) => c.id))) : [];
  const cmv = itens.filter((x) => x.i.tipo === "produto").reduce((t, x) => t + (x.custo ?? 0) * x.i.qtd, 0);
  const descontos = cmds.reduce((t, c) => t + c.desc, 0);
  const comissoes = (await extratoComissoes(db, barbeariaId, de, ate)).reduce((t, l) => t + l.comissaoCentavos, 0);
  const dias = diasDoMes(mes);
  const lanc = await db.select().from(s.lancamentos).where(and(eq(s.lancamentos.barbeariaId, barbeariaId), gte(s.lancamentos.competencia, dias[0]), lte(s.lancamentos.competencia, dias.at(-1)!)));
  const despesas = new Map<string, number>();
  for (const l of lanc.filter((x) => x.tipo === "despesa")) despesas.set(l.categoria, (despesas.get(l.categoria) ?? 0) + l.valorCentavos);
  const outrasReceitas = lanc.filter((x) => x.tipo === "receita").reduce((t, l) => t + l.valorCentavos, 0);
  const receitaBruta = ind.servicosCentavos + ind.produtosCentavos + ind.planosCentavos + outrasReceitas;
  const receitaLiquida = receitaBruta - descontos;
  const margem = receitaLiquida - cmv - comissoes;
  const totalDespesas = [...despesas.values()].reduce((a, b) => a + b, 0);
  return {
    linhas: [
      { nome: "Serviços", v: ind.servicosCentavos }, { nome: "Produtos", v: ind.produtosCentavos }, { nome: "Plano Gold", v: ind.planosCentavos },
      ...(outrasReceitas ? [{ nome: "Outras receitas", v: outrasReceitas }] : []),
    ],
    receitaBruta, descontos, receitaLiquida, cmv, comissoes, margem,
    despesas: [...despesas.entries()].map(([nome, v]) => ({ nome, v })).sort((a, b) => b.v - a.v),
    totalDespesas, resultado: margem - totalDespesas,
  };
}

export async function contasAbertas(db: Db, barbeariaId: string) {
  return db.select().from(s.lancamentos).where(and(eq(s.lancamentos.barbeariaId, barbeariaId), isNull(s.lancamentos.pagoEm))).orderBy(asc(s.lancamentos.vencimento)).limit(50);
}
