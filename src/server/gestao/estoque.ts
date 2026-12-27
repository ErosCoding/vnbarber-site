import { and, asc, eq, lte } from "drizzle-orm";
import * as s from "../db/schema";
import type { Db } from "../db/tipos";

export async function alertasEstoque(db: Db, barbeariaId: string) {
  return db.select().from(s.produtos).where(and(eq(s.produtos.barbeariaId, barbeariaId), eq(s.produtos.ativo, true), lte(s.produtos.estoque, s.produtos.estoqueMinimo))).orderBy(asc(s.produtos.estoque));
}

// Entrada de mercadoria: soma no estoque e lança a despesa da compra no financeiro.
export async function entradaEstoque(db: Db, p: { barbeariaId: string; produtoId: string; qtd: number; custoUnitCentavos: number; dia: string }) {
  const pr = await db.query.produtos.findFirst({ where: and(eq(s.produtos.id, p.produtoId), eq(s.produtos.barbeariaId, p.barbeariaId)) });
  if (!pr || p.qtd <= 0) return null;
  await db.update(s.produtos).set({ estoque: pr.estoque + p.qtd, custoCentavos: p.custoUnitCentavos || pr.custoCentavos }).where(eq(s.produtos.id, pr.id));
  await db.insert(s.movimentosEstoque).values({ barbeariaId: p.barbeariaId, produtoId: pr.id, qtd: p.qtd, motivo: "compra" });
  if (p.custoUnitCentavos) await db.insert(s.lancamentos).values({ barbeariaId: p.barbeariaId, tipo: "despesa", categoria: "Compra de produtos", descricao: `${p.qtd}x ${pr.nome}`, valorCentavos: p.qtd * p.custoUnitCentavos, competencia: p.dia, vencimento: p.dia, pagoEm: p.dia, refTipo: "estoque", refId: pr.id });
  return pr.estoque + p.qtd;
}
