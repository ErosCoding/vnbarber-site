import { and, asc, eq, gte, inArray, isNull, lt, ne, or } from "drizzle-orm";
import * as s from "../db/schema";
import type { Db } from "../db/tipos";
import { obterOuCriarCliente } from "../clientes/clientes";
import { horariosLivres, type Intervalo, type Janela } from "./disponibilidade";
import { diaSemana, localParaUtc, somarDias, utcParaLocal } from "./tempo";

export type MotivoErro = "ocupado" | "fora_do_horario" | "passado" | "servico_invalido" | "nao_encontrado";
export class ErroAgenda extends Error {
  constructor(public motivo: MotivoErro) {
    super(MENSAGENS[motivo]);
  }
}
export const MENSAGENS: Record<MotivoErro, string> = {
  ocupado: "Esse horário acabou de ser ocupado. Escolha outro.",
  fora_do_horario: "Esse horário não está disponível.",
  passado: "Esse horário já passou.",
  servico_invalido: "Escolha pelo menos um serviço.",
  nao_encontrado: "Agendamento não encontrado.",
};

export const codigoPg = (e: unknown): string | undefined => {
  const x = e as { code?: string; cause?: { code?: string } };
  return x?.code ?? x?.cause?.code;
};

async function servicosDe(db: Db, barbeariaId: string, ids: string[]) {
  if (!ids.length) throw new ErroAgenda("servico_invalido");
  const lista = await db.select().from(s.servicos).where(and(eq(s.servicos.barbeariaId, barbeariaId), inArray(s.servicos.id, ids), eq(s.servicos.ativo, true)));
  if (lista.length !== new Set(ids).size) throw new ErroAgenda("servico_invalido");
  return lista;
}

async function profissionaisAtivos(db: Db, barbeariaId: string) {
  return db.select().from(s.profissionais).where(and(eq(s.profissionais.barbeariaId, barbeariaId), eq(s.profissionais.ativo, true))).orderBy(asc(s.profissionais.ordem));
}

async function janelasDoDia(db: Db, barbeariaId: string, dia: string) {
  const ds = diaSemana(dia);
  const exp = await db.select().from(s.expedientes).where(and(eq(s.expedientes.barbeariaId, barbeariaId), eq(s.expedientes.diaSemana, ds)));
  return (profissionalId: string): Janela[] => {
    const proprio = exp.filter((e) => e.profissionalId === profissionalId);
    const usar = proprio.length ? proprio : exp.filter((e) => !e.profissionalId);
    return usar.map((e) => ({ abre: e.abre, fecha: e.fecha })).sort((a, b) => a.abre.localeCompare(b.abre));
  };
}

async function ocupadosDoDia(db: Db, barbeariaId: string, dia: string, ignorar?: string) {
  const ini = localParaUtc(dia, "00:00"), fim = localParaUtc(somarDias(dia, 1), "00:00");
  const ags = await db.select({ id: s.agendamentos.id, p: s.agendamentos.profissionalId, inicio: s.agendamentos.inicio, fim: s.agendamentos.fim })
    .from(s.agendamentos)
    .where(and(eq(s.agendamentos.barbeariaId, barbeariaId), ne(s.agendamentos.status, "cancelado"), lt(s.agendamentos.inicio, fim), gte(s.agendamentos.fim, ini)));
  const blq = await db.select().from(s.bloqueios).where(and(eq(s.bloqueios.barbeariaId, barbeariaId), lt(s.bloqueios.inicio, fim), gte(s.bloqueios.fim, ini)));
  return (profissionalId: string): Intervalo[] => [
    ...ags.filter((a) => a.p === profissionalId && a.id !== ignorar),
    ...blq.filter((b) => !b.profissionalId || b.profissionalId === profissionalId),
  ];
}

export async function disponibilidade(db: Db, p: { barbeariaId: string; dia: string; servicoIds: string[]; profissionalId?: string | null; agora?: Date; ignorar?: string; semOcupados?: boolean }) {
  const sv = await servicosDe(db, p.barbeariaId, p.servicoIds);
  const duracaoMin = sv.reduce((t, x) => t + x.duracaoMin, 0);
  const pros = (await profissionaisAtivos(db, p.barbeariaId)).filter((x) => !p.profissionalId || x.id === p.profissionalId);
  const janelas = await janelasDoDia(db, p.barbeariaId, p.dia);
  const ocupados = await ocupadosDoDia(db, p.barbeariaId, p.dia, p.ignorar);
  return pros.map((x) => ({
    profissionalId: x.id,
    nome: x.nome,
    horarios: horariosLivres({ dia: p.dia, duracaoMin, janelas: janelas(x.id), ocupados: p.semOcupados ? [] : ocupados(x.id), agora: p.agora ?? new Date() }),
  }));
}

// Junta os horários de todos os barbeiros (para "qualquer um").
export const unirHorarios = (l: { horarios: string[] }[]) => [...new Set(l.flatMap((x) => x.horarios))].sort();

export async function criarAgendamento(db: Db, p: {
  barbeariaId: string; servicoIds: string[]; profissionalId?: string | null; dia: string; hora: string;
  cliente: { nome: string; telefone: string }; origem: string; observacao?: string; agora?: Date;
}) {
  const agora = p.agora ?? new Date();
  const inicio = localParaUtc(p.dia, p.hora);
  if (inicio.getTime() <= agora.getTime()) throw new ErroAgenda("passado");
  const sv = await servicosDe(db, p.barbeariaId, p.servicoIds);
  const duracao = sv.reduce((t, x) => t + x.duracaoMin, 0);
  const valor = sv.reduce((t, x) => t + x.precoCentavos, 0);
  const disp = await disponibilidade(db, { ...p, agora });
  const candidatos = disp.filter((d) => d.horarios.includes(p.hora));
  if (!candidatos.length) {
    const livre = await disponibilidade(db, { ...p, agora, semOcupados: true });
    if (livre.some((d) => d.horarios.includes(p.hora))) throw new ErroAgenda("ocupado");
    throw new ErroAgenda("fora_do_horario");
  }
  const cliente = await obterOuCriarCliente(db, p.barbeariaId, p.cliente);
  for (const c of candidatos) {
    try {
      return await db.transaction(async (tx) => {
        const [a] = await tx.insert(s.agendamentos).values({
          barbeariaId: p.barbeariaId, profissionalId: c.profissionalId, clienteId: cliente.id, inicio,
          fim: new Date(inicio.getTime() + duracao * 60_000), origem: p.origem, valorCentavos: valor, observacao: p.observacao?.slice(0, 300),
        }).returning();
        await tx.insert(s.agendamentoServicos).values(sv.map((x) => ({ agendamentoId: a.id, servicoId: x.id, precoCentavos: x.precoCentavos, duracaoMin: x.duracaoMin })));
        return { ...a, cliente, profissionalNome: c.nome, servicos: sv };
      });
    } catch (e) {
      if (codigoPg(e) !== "23P01") throw e;
    }
  }
  throw new ErroAgenda("ocupado");
}

export async function cancelarAgendamento(db: Db, id: string, clienteId?: string) {
  const [a] = await db.update(s.agendamentos).set({ status: "cancelado", canceladoEm: new Date() })
    .where(and(eq(s.agendamentos.id, id), clienteId ? eq(s.agendamentos.clienteId, clienteId) : undefined, ne(s.agendamentos.status, "concluido"))).returning();
  if (!a) throw new ErroAgenda("nao_encontrado");
  return a;
}

export async function remarcarAgendamento(db: Db, p: { id: string; dia: string; hora: string; profissionalId?: string | null; agora?: Date; clienteId?: string }) {
  const a = await db.query.agendamentos.findFirst({ where: eq(s.agendamentos.id, p.id) });
  if (!a || a.status === "cancelado" || (p.clienteId && a.clienteId !== p.clienteId)) throw new ErroAgenda("nao_encontrado");
  const inicio = localParaUtc(p.dia, p.hora);
  if (inicio.getTime() <= (p.agora ?? new Date()).getTime()) throw new ErroAgenda("passado");
  const sv = await db.select().from(s.agendamentoServicos).where(eq(s.agendamentoServicos.agendamentoId, a.id));
  const disp = await disponibilidade(db, { barbeariaId: a.barbeariaId, dia: p.dia, servicoIds: sv.map((x) => x.servicoId), profissionalId: p.profissionalId ?? a.profissionalId, agora: p.agora, ignorar: a.id });
  const c = disp.find((d) => d.horarios.includes(p.hora));
  if (!c) throw new ErroAgenda("ocupado");
  const dur = a.fim.getTime() - a.inicio.getTime();
  try {
    const [n] = await db.update(s.agendamentos).set({ inicio, fim: new Date(inicio.getTime() + dur), profissionalId: c.profissionalId, lembreteEm: null }).where(eq(s.agendamentos.id, a.id)).returning();
    return n;
  } catch (e) {
    if (codigoPg(e) === "23P01") throw new ErroAgenda("ocupado");
    throw e;
  }
}

export async function mudarStatus(db: Db, barbeariaId: string, id: string, status: s.StatusAgendamento) {
  const [a] = await db.update(s.agendamentos).set({ status, canceladoEm: status === "cancelado" ? new Date() : null })
    .where(and(eq(s.agendamentos.id, id), eq(s.agendamentos.barbeariaId, barbeariaId))).returning();
  if (!a) throw new ErroAgenda("nao_encontrado");
  return a;
}

export async function criarBloqueio(db: Db, p: { barbeariaId: string; profissionalId: string | null; dia: string; de: string; ate: string; motivo?: string }) {
  const [b] = await db.insert(s.bloqueios).values({ barbeariaId: p.barbeariaId, profissionalId: p.profissionalId, inicio: localParaUtc(p.dia, p.de), fim: localParaUtc(p.dia, p.ate), motivo: p.motivo }).returning();
  return b;
}

// Agenda de um dia para o painel (uma lista por barbeiro).
export async function agendaDoDia(db: Db, barbeariaId: string, dia: string, profissionalId?: string) {
  const ini = localParaUtc(dia, "00:00"), fim = localParaUtc(somarDias(dia, 1), "00:00");
  const pros = (await profissionaisAtivos(db, barbeariaId)).filter((p) => !profissionalId || p.id === profissionalId);
  const ags = await db.select({ a: s.agendamentos, c: s.clientes }).from(s.agendamentos)
    .innerJoin(s.clientes, eq(s.clientes.id, s.agendamentos.clienteId))
    .where(and(eq(s.agendamentos.barbeariaId, barbeariaId), gte(s.agendamentos.inicio, ini), lt(s.agendamentos.inicio, fim), ne(s.agendamentos.status, "cancelado")))
    .orderBy(asc(s.agendamentos.inicio));
  const ids = ags.map((x) => x.a.id);
  const its = ids.length ? await db.select({ ag: s.agendamentoServicos.agendamentoId, nome: s.servicos.nome }).from(s.agendamentoServicos).innerJoin(s.servicos, eq(s.servicos.id, s.agendamentoServicos.servicoId)).where(inArray(s.agendamentoServicos.agendamentoId, ids)) : [];
  const blq = await db.select().from(s.bloqueios).where(and(eq(s.bloqueios.barbeariaId, barbeariaId), lt(s.bloqueios.inicio, fim), gte(s.bloqueios.fim, ini), profissionalId ? or(isNull(s.bloqueios.profissionalId), eq(s.bloqueios.profissionalId, profissionalId)) : undefined));
  return pros.map((p) => ({
    profissional: p,
    itens: ags.filter((x) => x.a.profissionalId === p.id).map((x) => ({
      ...x.a, cliente: x.c, servicos: its.filter((i) => i.ag === x.a.id).map((i) => i.nome),
      hora: utcParaLocal(x.a.inicio).hhmm, ate: utcParaLocal(x.a.fim).hhmm,
    })),
    bloqueios: blq.filter((b) => !b.profissionalId || b.profissionalId === p.id).map((b) => ({ ...b, hora: utcParaLocal(b.inicio).hhmm, ate: utcParaLocal(b.fim).hhmm })),
  }));
}
