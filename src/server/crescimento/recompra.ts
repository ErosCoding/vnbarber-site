// Gestão de recompra: quem passou do ritmo de costume e ainda não marcou de novo.
import { and, eq, gte, inArray } from "drizzle-orm";
import * as s from "../db/schema";
import type { Db } from "../db/tipos";
import type { ProvedorWhatsApp } from "../whatsapp/provedor";
import { textoRecompra } from "../whatsapp/mensagens";

export type Sumindo = { clienteId: string; nome: string; telefone: string; visitas: number; intervaloMedioDias: number; diasSemVir: number; gastoCentavos: number; ultimaMensagemDias: number | null };

const DIA = 86400000;

export async function clientesSumindo(db: Db, barbeariaId: string, agora = new Date()): Promise<Sumindo[]> {
  const ags = await db.select({ c: s.agendamentos.clienteId, inicio: s.agendamentos.inicio, status: s.agendamentos.status, valor: s.agendamentos.valorCentavos }).from(s.agendamentos)
    .where(and(eq(s.agendamentos.barbeariaId, barbeariaId), inArray(s.agendamentos.status, ["agendado", "confirmado", "concluido"])));
  const por = new Map<string, { feitos: number[]; futuro: boolean; gasto: number }>();
  for (const a of ags) {
    const x = por.get(a.c) ?? { feitos: [], futuro: false, gasto: 0 };
    if (a.status === "concluido") { x.feitos.push(a.inicio.getTime()); x.gasto += a.valor; }
    else if (a.inicio.getTime() > agora.getTime()) x.futuro = true;
    por.set(a.c, x);
  }
  const candidatos: (Omit<Sumindo, "nome" | "telefone" | "ultimaMensagemDias">)[] = [];
  for (const [clienteId, x] of por) {
    if (x.futuro || !x.feitos.length) continue;
    x.feitos.sort((a, b) => a - b);
    const ultima = x.feitos.at(-1)!;
    const intervalo = x.feitos.length > 1 ? (ultima - x.feitos[0]) / (x.feitos.length - 1) / DIA : 30;
    const dias = Math.floor((agora.getTime() - ultima) / DIA);
    if (dias >= Math.max(14, Math.round(intervalo * 1.5)) && dias <= 365) candidatos.push({ clienteId, visitas: x.feitos.length, intervaloMedioDias: Math.round(intervalo), diasSemVir: dias, gastoCentavos: x.gasto });
  }
  if (!candidatos.length) return [];
  const cls = await db.select().from(s.clientes).where(inArray(s.clientes.id, candidatos.map((c) => c.clienteId)));
  const msgs = await db.select({ t: s.mensagens.telefone, em: s.mensagens.criadoEm }).from(s.mensagens).where(and(eq(s.mensagens.barbeariaId, barbeariaId), eq(s.mensagens.tipo, "recompra"), gte(s.mensagens.criadoEm, new Date(agora.getTime() - 90 * DIA))));
  return candidatos.map((c) => {
    const cl = cls.find((x) => x.id === c.clienteId)!;
    const ult = msgs.filter((m) => m.t === cl.telefone).map((m) => m.em.getTime()).sort().at(-1);
    return { ...c, nome: cl.nome, telefone: cl.telefone, ultimaMensagemDias: ult ? Math.floor((agora.getTime() - ult) / DIA) : null };
  }).sort((a, b) => b.gastoCentavos - a.gastoCentavos);
}

// Manda o convite para voltar. Quem recebeu nos últimos 30 dias fica de fora.
export async function chamarDeVolta(db: Db, barbeariaId: string, clienteIds: string[], w: ProvedorWhatsApp, link: string, agora = new Date()) {
  const lista = (await clientesSumindo(db, barbeariaId, agora)).filter((c) => clienteIds.includes(c.clienteId) && (c.ultimaMensagemDias == null || c.ultimaMensagemDias >= 30));
  for (const c of lista) await w.enviar(db, { barbeariaId, telefone: c.telefone, tipo: "recompra", refId: c.clienteId, texto: textoRecompra({ nome: c.nome, dias: c.diasSemVir, link }) });
  return lista.length;
}
