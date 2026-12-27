// Webhook do Asaas: confirma horário pago, ativa ou suspende o Plano Gold. Repetir o mesmo evento não duplica nada.
import { timingSafeEqual } from "node:crypto";
import { eq } from "drizzle-orm";
import * as s from "../db/schema";
import type { Db } from "../db/tipos";

type Evento = { id?: string; event: string; payment?: { id: string; value: number; subscription?: string | null; externalReference?: string | null; customer?: string }; subscription?: { id: string } };

export function tokenValido(recebido: string | null, esperado = process.env.ASAAS_WEBHOOK_TOKEN) {
  if (!esperado || !recebido) return false;
  const a = Buffer.from(recebido), b = Buffer.from(esperado);
  return a.length === b.length && timingSafeEqual(a, b);
}

const PAGO = ["PAYMENT_RECEIVED", "PAYMENT_CONFIRMED"];

export async function processarWebhook(db: Db, ev: Evento, agora = new Date()): Promise<string> {
  const pg = ev.payment;
  if (pg && PAGO.includes(ev.event)) {
    const ja = await db.query.pagamentos.findFirst({ where: eq(s.pagamentos.asaasId, pg.id) });
    if (ja?.status === "confirmado") return "repetido";
    if (ja) {
      await db.update(s.pagamentos).set({ status: "confirmado", confirmadoEm: agora }).where(eq(s.pagamentos.id, ja.id));
      if (ja.agendamentoId) await db.update(s.agendamentos).set({ status: "confirmado" }).where(eq(s.agendamentos.id, ja.agendamentoId));
      if (ja.assinaturaId) await db.update(s.assinaturas).set({ status: "ativa" }).where(eq(s.assinaturas.id, ja.assinaturaId));
      return "confirmado";
    }
    if (pg.subscription) {
      const as = await db.query.assinaturas.findFirst({ where: eq(s.assinaturas.asaasId, pg.subscription) });
      if (!as) return "ignorado";
      await db.insert(s.pagamentos).values({ barbeariaId: as.barbeariaId, assinaturaId: as.id, clienteId: as.clienteId, forma: "asaas", valorCentavos: Math.round(pg.value * 100), status: "confirmado", asaasId: pg.id, confirmadoEm: agora }).onConflictDoNothing();
      await db.update(s.assinaturas).set({ status: "ativa" }).where(eq(s.assinaturas.id, as.id));
      return "assinatura_paga";
    }
    return "ignorado";
  }
  if (pg && ev.event === "PAYMENT_OVERDUE") {
    await db.update(s.pagamentos).set({ status: "vencido" }).where(eq(s.pagamentos.asaasId, pg.id));
    if (pg.subscription) await db.update(s.assinaturas).set({ status: "inadimplente" }).where(eq(s.assinaturas.asaasId, pg.subscription));
    return "vencido";
  }
  if (pg && (ev.event === "PAYMENT_REFUNDED" || ev.event === "PAYMENT_DELETED")) {
    await db.update(s.pagamentos).set({ status: "estornado" }).where(eq(s.pagamentos.asaasId, pg.id));
    return "estornado";
  }
  const sub = ev.subscription?.id;
  if (sub && (ev.event === "SUBSCRIPTION_DELETED" || ev.event === "SUBSCRIPTION_INACTIVATED")) {
    await db.update(s.assinaturas).set({ status: "cancelada" }).where(eq(s.assinaturas.asaasId, sub));
    return "cancelada";
  }
  return "ignorado";
}
