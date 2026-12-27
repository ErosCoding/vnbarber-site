// Números do mês para o dono: faturamento, ticket, ocupação, projeção e por barbeiro.
import { and, eq, gte, inArray, isNotNull, lt } from "drizzle-orm";
import * as s from "../db/schema";
import type { Db } from "../db/tipos";
import { diaSemana, diaUtil, diasDoMes, localParaUtc, minutos, somarDias, utcParaLocal } from "../agenda/tempo";

export const limitesMes = (mes: string) => {
  const dias = diasDoMes(mes);
  return { de: localParaUtc(dias[0], "00:00"), ate: localParaUtc(somarDias(dias.at(-1)!, 1), "00:00"), dias };
};

export function projecao(realizadoCentavos: number, mes: string, hoje: string) {
  const uteis = diasDoMes(mes).filter(diaUtil);
  const passados = uteis.filter((d) => d <= hoje).length;
  if (hoje > diasDoMes(mes).at(-1)!) return realizadoCentavos;
  return passados ? Math.round((realizadoCentavos / passados) * uteis.length) : 0;
}

export async function indicadores(db: Db, barbeariaId: string, mes: string, hoje: string) {
  const { de, ate, dias } = limitesMes(mes);
  const cmds = await db.select().from(s.comandas).where(and(eq(s.comandas.barbeariaId, barbeariaId), eq(s.comandas.status, "fechada"), gte(s.comandas.fechadaEm, de), lt(s.comandas.fechadaEm, ate)));
  const itens = cmds.length ? await db.select().from(s.itensComanda).where(inArray(s.itensComanda.comandaId, cmds.map((c) => c.id))) : [];
  const assin = await db.select().from(s.pagamentos).where(and(eq(s.pagamentos.barbeariaId, barbeariaId), isNotNull(s.pagamentos.assinaturaId), eq(s.pagamentos.status, "confirmado"), gte(s.pagamentos.confirmadoEm, de), lt(s.pagamentos.confirmadoEm, ate)));
  const vendas = cmds.reduce((t, c) => t + c.totalCentavos - c.descontoCentavos, 0);
  const planos = assin.reduce((t, p) => t + p.valorCentavos, 0);
  const faturamento = vendas + planos;

  const ags = await db.select().from(s.agendamentos).where(and(eq(s.agendamentos.barbeariaId, barbeariaId), gte(s.agendamentos.inicio, de), lt(s.agendamentos.inicio, ate)));
  const ateHoje = ags.filter((a) => utcParaLocal(a.inicio).dia <= hoje && a.status !== "cancelado");
  const ocupadoMin = ateHoje.reduce((t, a) => t + (a.fim.getTime() - a.inicio.getTime()) / 60000, 0);
  const pros = await db.select().from(s.profissionais).where(and(eq(s.profissionais.barbeariaId, barbeariaId), eq(s.profissionais.ativo, true)));
  const exp = await db.select().from(s.expedientes).where(and(eq(s.expedientes.barbeariaId, barbeariaId)));
  let dispMin = 0;
  for (const d of dias.filter((x) => x <= hoje && diaUtil(x))) {
    for (const p of pros) {
      const proprio = exp.filter((e) => e.profissionalId === p.id && e.diaSemana === diaSemana(d));
      const usar = proprio.length ? proprio : exp.filter((e) => !e.profissionalId && e.diaSemana === diaSemana(d));
      dispMin += usar.reduce((t, e) => t + minutos(e.fecha) - minutos(e.abre), 0);
    }
  }
  const faltas = ateHoje.filter((a) => a.status === "faltou").length;
  const clientesNovos = await db.select({ id: s.clientes.id }).from(s.clientes).where(and(eq(s.clientes.barbeariaId, barbeariaId), gte(s.clientes.criadoEm, de), lt(s.clientes.criadoEm, ate)));

  const porDia = new Map<string, number>(dias.map((d) => [d, 0]));
  for (const c of cmds) { const d = utcParaLocal(c.fechadaEm!).dia; porDia.set(d, (porDia.get(d) ?? 0) + c.totalCentavos - c.descontoCentavos); }
  const porPro = new Map<string, number>();
  for (const i of itens) if (i.profissionalId) porPro.set(i.profissionalId, (porPro.get(i.profissionalId) ?? 0) + i.totalCentavos);
  const marcadosFuturos = ags.filter((a) => a.status !== "cancelado" && utcParaLocal(a.inicio).dia > hoje).length;

  return {
    faturamentoCentavos: faturamento, vendasCentavos: vendas, planosCentavos: planos,
    servicosCentavos: itens.filter((i) => i.tipo === "servico").reduce((t, i) => t + i.totalCentavos, 0),
    produtosCentavos: itens.filter((i) => i.tipo === "produto").reduce((t, i) => t + i.totalCentavos, 0),
    atendimentos: cmds.length, ticketMedioCentavos: cmds.length ? Math.round(vendas / cmds.length) : 0,
    ocupacaoPct: dispMin ? Math.round((ocupadoMin / dispMin) * 100) : 0,
    faltasPct: ateHoje.length ? Math.round((faltas / ateHoje.length) * 100) : 0,
    projecaoCentavos: projecao(faturamento, mes, hoje), clientesNovos: clientesNovos.length, marcadosFuturos,
    porDia: [...porDia.entries()].map(([dia, v]) => ({ dia, v })),
    porProfissional: pros.map((p) => ({ id: p.id, nome: p.nome, v: porPro.get(p.id) ?? 0 })).sort((a, b) => b.v - a.v),
    origem: Object.entries(ags.filter((a) => a.status !== "cancelado").reduce<Record<string, number>>((o, a) => ({ ...o, [a.origem]: (o[a.origem] ?? 0) + 1 }), {})),
    ateHojeAgendados: ateHoje.length,
  };
}
