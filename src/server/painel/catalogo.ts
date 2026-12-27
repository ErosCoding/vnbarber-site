import { and, asc, eq } from "drizzle-orm";
import * as s from "../db/schema";
import type { Db } from "../db/tipos";

export async function catalogo(db: Db, barbeariaId: string) {
  const [servicos, profissionais, produtos] = await Promise.all([
    db.select().from(s.servicos).where(and(eq(s.servicos.barbeariaId, barbeariaId), eq(s.servicos.ativo, true))).orderBy(asc(s.servicos.ordem)),
    db.select().from(s.profissionais).where(and(eq(s.profissionais.barbeariaId, barbeariaId), eq(s.profissionais.ativo, true))).orderBy(asc(s.profissionais.ordem)),
    db.select().from(s.produtos).where(and(eq(s.produtos.barbeariaId, barbeariaId), eq(s.produtos.ativo, true))).orderBy(asc(s.produtos.nome)),
  ]);
  return { servicos, profissionais, produtos };
}

export const reais = (c: number) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export const reais0 = (c: number) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
const SEM = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
const MES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
export function diaExtenso(dia: string, curto = false) {
  const d = new Date(`${dia}T12:00:00Z`);
  return curto ? `${SEM[d.getUTCDay()].slice(0, 3)}, ${d.getUTCDate()}/${d.getUTCMonth() + 1}` : `${SEM[d.getUTCDay()]}, ${d.getUTCDate()} de ${MES[d.getUTCMonth()]}`;
}
export const mesExtenso = (mes: string) => `${MES[Number(mes.slice(5, 7)) - 1]} de ${mes.slice(0, 4)}`;
