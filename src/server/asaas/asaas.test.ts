import { beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import * as s from "../db/schema";
import type { Db } from "../db/tipos";
import { criarDbTeste } from "../test/db";
import { criarAgendamento } from "../agenda/agendamentos";
import { coberturaPlano } from "../planos/assinaturas";
import { criarAsaas } from "./api";
import { assinarPlano, cobrarSinal } from "./cobrancas";
import { processarWebhook, tokenValido } from "./webhook";

let db: Db, barbeariaId: string, corte: string;
const chamadas: { url: string; corpo: unknown }[] = [];
const fetchFalso = (async (url: string, init?: RequestInit) => {
  const corpo = init?.body ? JSON.parse(String(init.body)) : null;
  chamadas.push({ url, corpo });
  const resp = url.endsWith("/customers") ? { id: "cus_1" } : url.endsWith("/payments") && init?.method === "POST" ? { id: "pay_1", invoiceUrl: "https://sandbox.asaas.com/i/pay_1" }
    : url.endsWith("/subscriptions") ? { id: "sub_1" } : { data: [{ invoiceUrl: "https://sandbox.asaas.com/i/sub_pay_1" }] };
  return new Response(JSON.stringify(resp), { status: 200 });
}) as typeof fetch;
const asaas = criarAsaas("chave", false, fetchFalso);

beforeEach(async () => {
  chamadas.length = 0;
  ({ db, barbeariaId } = await criarDbTeste());
  corte = (await db.select().from(s.servicos).where(eq(s.servicos.slug, "corte")))[0].id;
});

const marcar = () => criarAgendamento(db, { barbeariaId, servicoIds: [corte], profissionalId: null, dia: "2027-01-04", hora: "10:00", cliente: { nome: "Lucas", telefone: "31999990000" }, origem: "site", agora: new Date("2027-01-01") });

describe("Asaas", () => {
  it("Pix antecipado: exige CPF, cria cliente e cobrança; webhook confirma o horário uma vez só", async () => {
    const a = await marcar();
    await expect(cobrarSinal(db, a.id, asaas)).rejects.toThrow("CPF");
    await db.update(s.clientes).set({ cpf: "12345678909" }).where(eq(s.clientes.id, a.clienteId));
    const r = await cobrarSinal(db, a.id, asaas);
    expect(r).toEqual({ link: "https://sandbox.asaas.com/i/pay_1", valorCentavos: 5000 });
    expect(chamadas.find((c) => c.url.endsWith("/payments"))?.corpo).toMatchObject({ billingType: "PIX", value: 50, externalReference: `ag:${a.id}` });
    const ev = { event: "PAYMENT_RECEIVED", payment: { id: "pay_1", value: 50 } };
    expect(await processarWebhook(db, ev)).toBe("confirmado");
    expect(await processarWebhook(db, ev)).toBe("repetido");
    expect((await db.select().from(s.pagamentos)).length).toBe(1);
    expect((await db.select().from(s.agendamentos))[0].status).toBe("confirmado");
  });

  it("Plano Gold: pago ativa, vencido suspende e o corte volta a ser cobrado", async () => {
    const a = await marcar();
    await db.update(s.clientes).set({ cpf: "12345678909" }).where(eq(s.clientes.id, a.clienteId));
    const [plano] = await db.select().from(s.planos);
    const { link } = await assinarPlano(db, { barbeariaId, clienteId: a.clienteId, planoId: plano.id }, asaas);
    expect(link).toBe("https://sandbox.asaas.com/i/sub_pay_1");
    expect((await coberturaPlano(db, a.clienteId, corte, "2027-01")).cobertura).toBe("sem_plano");
    await processarWebhook(db, { event: "PAYMENT_CONFIRMED", payment: { id: "pay_s1", value: 149.9, subscription: "sub_1" } });
    await processarWebhook(db, { event: "PAYMENT_CONFIRMED", payment: { id: "pay_s1", value: 149.9, subscription: "sub_1" } });
    expect((await db.select().from(s.pagamentos)).length).toBe(1);
    expect((await coberturaPlano(db, a.clienteId, corte, "2027-01")).cobertura).toBe("coberto");
    await processarWebhook(db, { event: "PAYMENT_OVERDUE", payment: { id: "pay_s2", value: 149.9, subscription: "sub_1" } });
    expect((await coberturaPlano(db, a.clienteId, corte, "2027-02")).cobertura).toBe("inadimplente");
  });

  it("token do webhook errado ou ausente é recusado", () => {
    expect(tokenValido("abc", "abc")).toBe(true);
    expect(tokenValido("abd", "abc")).toBe(false);
    expect(tokenValido(null, "abc")).toBe(false);
    expect(tokenValido("abc", undefined)).toBe(false);
  });
});
