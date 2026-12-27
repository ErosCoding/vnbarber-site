// Cobranças da VN no Asaas: Pix antecipado do agendamento e assinatura do Plano Gold.
import { and, eq } from "drizzle-orm";
import * as s from "../db/schema";
import type { Db } from "../db/tipos";
import { hojeLocal, somarDias } from "../agenda/tempo";
import { type Asaas, ErroAsaas, asaasDoAmbiente } from "./api";
import { criarAssinaturaLocal } from "../planos/assinaturas";

const reais = (c: number) => Math.round(c) / 100;

export async function garantirClienteAsaas(db: Db, asaas: Asaas, clienteId: string) {
  const c = await db.query.clientes.findFirst({ where: eq(s.clientes.id, clienteId) });
  if (!c) throw new ErroAsaas("Cliente não encontrado.");
  if (c.asaasId) return c.asaasId;
  if (!c.cpf) throw new ErroAsaas("Para cobrar pelo Asaas, informe o CPF do cliente.");
  const r = await asaas<{ id: string }>("POST", "/customers", { name: c.nome, cpfCnpj: c.cpf, mobilePhone: c.telefone.replace(/^55/, ""), externalReference: c.id, notificationDisabled: true });
  await db.update(s.clientes).set({ asaasId: r.id }).where(eq(s.clientes.id, c.id));
  return r.id;
}

// Pix antecipado do agendamento. ASAAS_SINAL_PCT define o quanto cobrar (padrão 100% = paga tudo antes).
export async function cobrarSinal(db: Db, agendamentoId: string, asaas: Asaas | null = asaasDoAmbiente()): Promise<{ link: string; valorCentavos: number } | null> {
  if (!asaas) return null;
  const a = await db.query.agendamentos.findFirst({ where: eq(s.agendamentos.id, agendamentoId) });
  if (!a) return null;
  const pct = Math.min(100, Math.max(1, Number(process.env.ASAAS_SINAL_PCT ?? 100)));
  const valor = Math.round((a.valorCentavos * pct) / 100);
  const customer = await garantirClienteAsaas(db, asaas, a.clienteId);
  const r = await asaas<{ id: string; invoiceUrl: string }>("POST", "/payments", {
    customer, billingType: "PIX", value: reais(valor), dueDate: somarDias(hojeLocal(), 1),
    description: pct === 100 ? "Horário na VN Barber" : "Sinal do horário na VN Barber", externalReference: `ag:${a.id}`,
  });
  await db.insert(s.pagamentos).values({ barbeariaId: a.barbeariaId, agendamentoId: a.id, clienteId: a.clienteId, forma: "asaas", valorCentavos: valor, status: "pendente", asaasId: r.id, link: r.invoiceUrl });
  await db.update(s.agendamentos).set({ sinalCentavos: valor }).where(eq(s.agendamentos.id, a.id));
  return { link: r.invoiceUrl, valorCentavos: valor };
}

// Assina o Plano Gold: cria a assinatura no Asaas (o cliente escolhe Pix, boleto ou cartão na fatura).
export async function assinarPlano(db: Db, p: { barbeariaId: string; clienteId: string; planoId: string }, asaas: Asaas | null = asaasDoAmbiente()) {
  const plano = await db.query.planos.findFirst({ where: and(eq(s.planos.id, p.planoId), eq(s.planos.barbeariaId, p.barbeariaId)) });
  if (!plano) throw new ErroAsaas("Plano não encontrado.");
  const local = await criarAssinaturaLocal(db, { ...p, status: "pendente" });
  if (!asaas) return { assinatura: local, link: null as string | null };
  const customer = await garantirClienteAsaas(db, asaas, p.clienteId);
  const r = await asaas<{ id: string }>("POST", "/subscriptions", {
    customer, billingType: "UNDEFINED", value: reais(plano.precoCentavos), nextDueDate: hojeLocal(), cycle: "MONTHLY",
    description: `${plano.nome} VN Barber`, externalReference: `ass:${local.id}`,
  });
  await db.update(s.assinaturas).set({ asaasId: r.id }).where(eq(s.assinaturas.id, local.id));
  const pg = await asaas<{ data: { invoiceUrl: string }[] }>("GET", `/subscriptions/${r.id}/payments`);
  return { assinatura: { ...local, asaasId: r.id }, link: pg.data?.[0]?.invoiceUrl ?? null };
}
