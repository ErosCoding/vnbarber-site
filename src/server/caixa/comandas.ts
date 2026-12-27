// Comanda: o agendamento vira comanda, recebe serviços e produtos, e fecha com uma ou mais formas de pagamento.
import { and, asc, eq, gte, lt, sum } from "drizzle-orm";
import * as s from "../db/schema";
import type { Db } from "../db/tipos";
import { coberturaPlano } from "../planos/assinaturas";
import { localParaUtc, mesDe, somarDias, utcParaLocal } from "../agenda/tempo";

export class ErroCaixa extends Error {}

async function recalcular(db: Db, comandaId: string) {
  const [{ t }] = await db.select({ t: sum(s.itensComanda.totalCentavos) }).from(s.itensComanda).where(eq(s.itensComanda.comandaId, comandaId));
  await db.update(s.comandas).set({ totalCentavos: Number(t ?? 0) }).where(eq(s.comandas.id, comandaId));
}

async function comandaAberta(db: Db, comandaId: string) {
  const c = await db.query.comandas.findFirst({ where: eq(s.comandas.id, comandaId) });
  if (!c) throw new ErroCaixa("Comanda não encontrada.");
  if (c.status !== "aberta") throw new ErroCaixa("Essa comanda já foi fechada.");
  return c;
}

async function itemServico(db: Db, c: { id: string; barbeariaId: string; clienteId: string | null; profissionalId: string | null }, servicoId: string, preco: number, nome: string, dia: string) {
  const cob = c.clienteId ? await coberturaPlano(db, c.clienteId, servicoId, mesDe(dia)) : { cobertura: "sem_plano" as const };
  const coberto = cob.cobertura === "coberto";
  const [it] = await db.insert(s.itensComanda).values({
    barbeariaId: c.barbeariaId, comandaId: c.id, tipo: "servico", servicoId, profissionalId: c.profissionalId,
    descricao: coberto ? `${nome} (Plano Gold)` : nome, qtd: 1, precoUnitCentavos: preco, totalCentavos: coberto ? 0 : preco, cobertoPlano: coberto,
  }).returning();
  return it;
}

export async function abrirComanda(db: Db, p: { barbeariaId: string; agendamentoId?: string | null; clienteId?: string | null; profissionalId?: string | null }) {
  if (p.agendamentoId) {
    const ja = await db.query.comandas.findFirst({ where: eq(s.comandas.agendamentoId, p.agendamentoId) });
    if (ja) return ja;
    const a = await db.query.agendamentos.findFirst({ where: eq(s.agendamentos.id, p.agendamentoId) });
    if (!a) throw new ErroCaixa("Agendamento não encontrado.");
    const [c] = await db.insert(s.comandas).values({ barbeariaId: a.barbeariaId, agendamentoId: a.id, clienteId: a.clienteId, profissionalId: a.profissionalId }).onConflictDoNothing().returning();
    if (!c) return (await db.query.comandas.findFirst({ where: eq(s.comandas.agendamentoId, p.agendamentoId) }))!;
    const sv = await db.select({ x: s.agendamentoServicos, nome: s.servicos.nome }).from(s.agendamentoServicos).innerJoin(s.servicos, eq(s.servicos.id, s.agendamentoServicos.servicoId)).where(eq(s.agendamentoServicos.agendamentoId, a.id));
    const dia = utcParaLocal(a.inicio).dia;
    for (const x of sv) await itemServico(db, c, x.x.servicoId, x.x.precoCentavos, x.nome, dia);
    await recalcular(db, c.id);
    return (await db.query.comandas.findFirst({ where: eq(s.comandas.id, c.id) }))!;
  }
  const [c] = await db.insert(s.comandas).values({ barbeariaId: p.barbeariaId, clienteId: p.clienteId ?? null, profissionalId: p.profissionalId ?? null }).returning();
  return c;
}

// Ao marcar "concluído" no painel, a comanda abre sozinha.
export async function aoConcluir(db: Db, barbeariaId: string, agendamentoId: string) {
  const c = await abrirComanda(db, { barbeariaId, agendamentoId });
  return c.status === "aberta" ? c.id : null;
}

export async function adicionarItem(db: Db, comandaId: string, p: { tipo: "servico" | "produto"; refId: string; qtd?: number; profissionalId?: string | null }, agora = new Date()) {
  const c = await comandaAberta(db, comandaId);
  const qtd = Math.max(1, Math.floor(p.qtd ?? 1));
  if (p.tipo === "servico") {
    const sv = await db.query.servicos.findFirst({ where: and(eq(s.servicos.id, p.refId), eq(s.servicos.barbeariaId, c.barbeariaId)) });
    if (!sv) throw new ErroCaixa("Serviço não encontrado.");
    await itemServico(db, { ...c, profissionalId: p.profissionalId ?? c.profissionalId }, sv.id, sv.precoCentavos, sv.nome, utcParaLocal(agora).dia);
  } else {
    const pr = await db.query.produtos.findFirst({ where: and(eq(s.produtos.id, p.refId), eq(s.produtos.barbeariaId, c.barbeariaId)) });
    if (!pr) throw new ErroCaixa("Produto não encontrado.");
    await db.insert(s.itensComanda).values({ barbeariaId: c.barbeariaId, comandaId, tipo: "produto", produtoId: pr.id, profissionalId: p.profissionalId ?? c.profissionalId, descricao: pr.nome, qtd, precoUnitCentavos: pr.precoCentavos, totalCentavos: pr.precoCentavos * qtd });
  }
  await recalcular(db, comandaId);
}

export async function removerItem(db: Db, comandaId: string, itemId: string) {
  await comandaAberta(db, comandaId);
  await db.delete(s.itensComanda).where(and(eq(s.itensComanda.id, itemId), eq(s.itensComanda.comandaId, comandaId)));
  await recalcular(db, comandaId);
}

export type PagamentoComanda = { forma: s.Forma; valorCentavos: number };

export async function fecharComanda(db: Db, comandaId: string, pagamentos: PagamentoComanda[], opcoes: { descontoCentavos?: number; agora?: Date } = {}) {
  const agora = opcoes.agora ?? new Date();
  const c = await comandaAberta(db, comandaId);
  const desconto = Math.max(0, Math.min(opcoes.descontoCentavos ?? 0, c.totalCentavos));
  const devido = c.totalCentavos - desconto;
  const pg = pagamentos.filter((x) => x.valorCentavos > 0);
  const pago = pg.reduce((t, x) => t + x.valorCentavos, 0);
  if (pago !== devido) throw new ErroCaixa(`Os pagamentos somam ${(pago / 100).toFixed(2)} e a comanda é ${(devido / 100).toFixed(2)}.`);
  if (pg.some((x) => x.forma === "fiado") && !c.clienteId) throw new ErroCaixa("Para lançar na conta, a comanda precisa ter cliente.");
  const itens = await db.select().from(s.itensComanda).where(eq(s.itensComanda.comandaId, comandaId));
  await db.transaction(async (tx) => {
    for (const x of pg) {
      await tx.insert(s.pagamentos).values({ barbeariaId: c.barbeariaId, comandaId, clienteId: c.clienteId, forma: x.forma, valorCentavos: x.valorCentavos, status: x.forma === "fiado" ? "pendente" : "confirmado", confirmadoEm: x.forma === "fiado" ? null : agora });
    }
    for (const it of itens.filter((i) => i.tipo === "produto" && i.produtoId)) {
      const pr = (await tx.select().from(s.produtos).where(eq(s.produtos.id, it.produtoId!)))[0];
      await tx.update(s.produtos).set({ estoque: pr.estoque - it.qtd }).where(eq(s.produtos.id, pr.id));
      await tx.insert(s.movimentosEstoque).values({ barbeariaId: c.barbeariaId, produtoId: pr.id, qtd: -it.qtd, motivo: "venda", refId: comandaId });
    }
    for (const it of itens.filter((i) => i.cobertoPlano && i.servicoId && c.clienteId)) {
      const cob = await coberturaPlano(tx as unknown as Db, c.clienteId!, it.servicoId!, mesDe(utcParaLocal(agora).dia));
      if (cob.assinaturaId) await tx.insert(s.usoAssinatura).values({ assinaturaId: cob.assinaturaId, itemComandaId: it.id, mes: mesDe(utcParaLocal(agora).dia) }).onConflictDoNothing();
    }
    await tx.update(s.comandas).set({ status: "fechada", fechadaEm: agora, descontoCentavos: desconto }).where(eq(s.comandas.id, comandaId));
    if (c.agendamentoId) await tx.update(s.agendamentos).set({ status: "concluido" }).where(eq(s.agendamentos.id, c.agendamentoId));
  });
  return { totalCentavos: devido };
}

export async function saldoCliente(db: Db, clienteId: string) {
  const [{ t }] = await db.select({ t: sum(s.pagamentos.valorCentavos) }).from(s.pagamentos).where(and(eq(s.pagamentos.clienteId, clienteId), eq(s.pagamentos.forma, "fiado"), eq(s.pagamentos.status, "pendente")));
  return Number(t ?? 0);
}

// Cliente acerta a conta: os lançamentos em aberto viram pagos na forma escolhida, com a data de hoje.
export async function quitarConta(db: Db, clienteId: string, forma: Exclude<s.Forma, "fiado" | "plano">, agora = new Date()) {
  const abertos = await db.select().from(s.pagamentos).where(and(eq(s.pagamentos.clienteId, clienteId), eq(s.pagamentos.forma, "fiado"), eq(s.pagamentos.status, "pendente"))).orderBy(asc(s.pagamentos.criadoEm));
  for (const p of abertos) await db.update(s.pagamentos).set({ status: "confirmado", forma, confirmadoEm: agora }).where(eq(s.pagamentos.id, p.id));
  return abertos.reduce((t, p) => t + p.valorCentavos, 0);
}

export async function resumoCaixa(db: Db, barbeariaId: string, dia: string) {
  const ini = localParaUtc(dia, "00:00"), fim = localParaUtc(somarDias(dia, 1), "00:00");
  const recebidos = await db.select().from(s.pagamentos).where(and(eq(s.pagamentos.barbeariaId, barbeariaId), eq(s.pagamentos.status, "confirmado"), gte(s.pagamentos.confirmadoEm, ini), lt(s.pagamentos.confirmadoEm, fim)));
  const cmds = await db.select().from(s.comandas).where(and(eq(s.comandas.barbeariaId, barbeariaId), eq(s.comandas.status, "fechada"), gte(s.comandas.fechadaEm, ini), lt(s.comandas.fechadaEm, fim)));
  const fiado = await db.select().from(s.pagamentos).where(and(eq(s.pagamentos.barbeariaId, barbeariaId), eq(s.pagamentos.forma, "fiado"), gte(s.pagamentos.criadoEm, ini), lt(s.pagamentos.criadoEm, fim)));
  const porForma: Record<string, number> = {};
  for (const p of recebidos) porForma[p.forma] = (porForma[p.forma] ?? 0) + p.valorCentavos;
  const vendido = cmds.reduce((t, c) => t + c.totalCentavos - c.descontoCentavos, 0);
  return {
    porForma, recebidoCentavos: recebidos.reduce((t, p) => t + p.valorCentavos, 0), vendidoCentavos: vendido,
    comandas: cmds.length, ticketMedioCentavos: cmds.length ? Math.round(vendido / cmds.length) : 0,
    fiadoCentavos: fiado.reduce((t, p) => t + p.valorCentavos, 0),
  };
}
