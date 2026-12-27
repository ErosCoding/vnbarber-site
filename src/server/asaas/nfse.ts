// NFS-e pela API de notas fiscais do Asaas (POST /v3/invoices). Os dados fiscais (código do serviço no município
// e impostos) vêm do ambiente, porque dependem do CNPJ e do regime da VN: ASAAS_NFSE_SERVICO_CODIGO,
// ASAAS_NFSE_SERVICO_NOME e ASAAS_NFSE_ISS (alíquota, ex.: 2).
import { eq } from "drizzle-orm";
import * as s from "../db/schema";
import type { Db } from "../db/tipos";
import { hojeLocal } from "../agenda/tempo";
import { type Asaas, ErroAsaas, asaasDoAmbiente } from "./api";
import { garantirClienteAsaas } from "./cobrancas";

export const nfseConfigurada = () => !!(process.env.ASAAS_API_KEY && process.env.ASAAS_NFSE_SERVICO_CODIGO);

export async function emitirNfse(db: Db, comandaId: string, asaas: Asaas | null = asaasDoAmbiente(), env = process.env) {
  if (!asaas || !env.ASAAS_NFSE_SERVICO_CODIGO) throw new ErroAsaas("Ligue o Asaas e informe o código do serviço da NFS-e para emitir notas.");
  const c = await db.query.comandas.findFirst({ where: eq(s.comandas.id, comandaId) });
  if (!c || c.status !== "fechada" || !c.clienteId) throw new ErroAsaas("A nota sai de uma comanda fechada com cliente.");
  const ja = await db.query.notas.findFirst({ where: eq(s.notas.comandaId, comandaId) });
  if (ja) return ja;
  const valor = c.totalCentavos - c.descontoCentavos;
  if (valor <= 0) throw new ErroAsaas("Comanda sem valor a faturar.");
  const itens = await db.select().from(s.itensComanda).where(eq(s.itensComanda.comandaId, comandaId));
  const customer = await garantirClienteAsaas(db, asaas, c.clienteId);
  const r = await asaas<{ id: string; status: string }>("POST", "/invoices", {
    customer, value: valor / 100, deductions: 0, effectiveDate: hojeLocal(),
    serviceDescription: itens.filter((i) => i.tipo === "servico").map((i) => i.descricao).join(", ") || "Serviços de barbearia",
    observations: "VN Barber", municipalServiceCode: env.ASAAS_NFSE_SERVICO_CODIGO, municipalServiceName: env.ASAAS_NFSE_SERVICO_NOME || "Barbearia",
    externalReference: `cmd:${comandaId}`,
    taxes: { retainIss: false, iss: Number(env.ASAAS_NFSE_ISS ?? 0), pis: 0, cofins: 0, csll: 0, inss: 0, ir: 0 },
  });
  const [n] = await db.insert(s.notas).values({ barbeariaId: c.barbeariaId, comandaId, asaasId: r.id, status: r.status ?? "SCHEDULED", valorCentavos: valor }).returning();
  return n;
}
