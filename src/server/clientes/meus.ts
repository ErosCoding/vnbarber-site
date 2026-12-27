import { and, desc, eq, inArray } from "drizzle-orm";
import * as s from "../db/schema";
import type { Db } from "../db/tipos";
import { fichaCliente } from "./clientes";

// O que o cliente vê no app: horários (próximos e anteriores) e o resumo dele.
export async function meusHorarios(db: Db, clienteId: string) {
  const c = await db.query.clientes.findFirst({ where: eq(s.clientes.id, clienteId) });
  if (!c) return null;
  const ags = await db.select({ a: s.agendamentos, p: s.profissionais.nome, slug: s.profissionais.slug }).from(s.agendamentos)
    .innerJoin(s.profissionais, eq(s.profissionais.id, s.agendamentos.profissionalId))
    .where(eq(s.agendamentos.clienteId, clienteId)).orderBy(desc(s.agendamentos.inicio)).limit(60);
  const ids = ags.map((x) => x.a.id);
  const its = ids.length ? await db.select({ ag: s.agendamentoServicos.agendamentoId, slug: s.servicos.slug, nome: s.servicos.nome }).from(s.agendamentoServicos).innerJoin(s.servicos, eq(s.servicos.id, s.agendamentoServicos.servicoId)).where(inArray(s.agendamentoServicos.agendamentoId, ids)) : [];
  const assinatura = await db.query.assinaturas.findFirst({ where: and(eq(s.assinaturas.clienteId, clienteId), inArray(s.assinaturas.status, ["ativa", "inadimplente"])) });
  return {
    cliente: { nome: c.nome, telefone: c.telefone },
    ficha: await fichaCliente(db, clienteId),
    assinatura: assinatura ? { status: assinatura.status } : null,
    horarios: ags.map((x) => ({
      id: x.a.id, inicio: x.a.inicio.toISOString(), fim: x.a.fim.toISOString(), status: x.a.status, total: x.a.valorCentavos,
      barbeiro: x.p, barbeiroSlug: x.slug, servicos: its.filter((i) => i.ag === x.a.id).map((i) => ({ slug: i.slug, nome: i.nome })),
    })),
  };
}
