// Lembrete no WhatsApp 2 horas antes. Roda pelo cron; cada horário recebe um lembrete só.
import { and, eq, gt, inArray, isNull, lte } from "drizzle-orm";
import * as s from "../db/schema";
import type { Db } from "../db/tipos";
import type { ProvedorWhatsApp } from "./provedor";
import { textoLembrete } from "./mensagens";

export async function enviarLembretes(db: Db, agora: Date, w: ProvedorWhatsApp, antecedenciaMin = 120) {
  const ate = new Date(agora.getTime() + antecedenciaMin * 60_000);
  const lista = await db.select({ a: s.agendamentos, c: s.clientes, p: s.profissionais.nome }).from(s.agendamentos)
    .innerJoin(s.clientes, eq(s.clientes.id, s.agendamentos.clienteId)).innerJoin(s.profissionais, eq(s.profissionais.id, s.agendamentos.profissionalId))
    .where(and(inArray(s.agendamentos.status, ["agendado", "confirmado"]), isNull(s.agendamentos.lembreteEm), gt(s.agendamentos.inicio, agora), lte(s.agendamentos.inicio, ate)));
  let n = 0;
  for (const x of lista) {
    // Marca antes de enviar: se o cron rodar duas vezes ao mesmo tempo, só um envia.
    const [marcado] = await db.update(s.agendamentos).set({ lembreteEm: agora }).where(and(eq(s.agendamentos.id, x.a.id), isNull(s.agendamentos.lembreteEm))).returning({ id: s.agendamentos.id });
    if (!marcado) continue;
    await w.enviar(db, { barbeariaId: x.a.barbeariaId, telefone: x.c.telefone, tipo: "lembrete", refId: x.a.id, texto: textoLembrete({ nome: x.c.nome, barbeiro: x.p, inicio: x.a.inicio }) });
    n++;
  }
  return n;
}
