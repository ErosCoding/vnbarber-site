"use server";

import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import * as s from "@/server/db/schema";
import { exigirEquipe } from "@/server/painel/sessao";
import { abrirComanda, adicionarItem, ErroCaixa, fecharComanda, quitarConta, removerItem, type PagamentoComanda } from "@/server/caixa/comandas";
import { assinarPlano } from "@/server/asaas/cobrancas";
import { ErroAsaas } from "@/server/asaas/api";
import { obterOuCriarCliente } from "@/server/clientes/clientes";
import { provedorWhatsApp } from "@/server/whatsapp/provedor";
import { pedirAvaliacao } from "@/server/crescimento/avaliacao";

const txt = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const centavos = (v: string) => Math.round(Number(v.replace(/\./g, "").replace(",", ".") || 0) * 100);
const ir = (url: string, chave: "erro" | "ok", msg: string) => redirect(`${url}?${chave}=${encodeURIComponent(msg)}`);

async function minhaComanda(id: string) {
  const ctx = await exigirEquipe({ escrita: true });
  const c = await ctx.db.query.comandas.findFirst({ where: and(eq(s.comandas.id, id), eq(s.comandas.barbeariaId, ctx.sessao.barbeariaId)) });
  if (!c) redirect("/painel/caixa");
  return { ...ctx, comanda: c };
}

export async function novaVenda(f: FormData) {
  const { db, sessao } = await exigirEquipe({ escrita: true });
  const nome = txt(f, "nome"), tel = txt(f, "telefone");
  const cliente = tel ? await obterOuCriarCliente(db, sessao.barbeariaId, { nome: nome || "Cliente", telefone: tel }) : null;
  const c = await abrirComanda(db, { barbeariaId: sessao.barbeariaId, clienteId: cliente?.id ?? null, profissionalId: sessao.profissionalId ?? (txt(f, "profissional") || null) });
  redirect(`/painel/caixa/${c.id}`);
}

export async function adicionar(f: FormData) {
  const id = txt(f, "comanda");
  const { db } = await minhaComanda(id);
  const [tipo, ref] = txt(f, "item").split(":");
  try {
    await adicionarItem(db, id, { tipo: tipo as "servico" | "produto", refId: ref, qtd: Number(txt(f, "qtd") || 1), profissionalId: txt(f, "profissional") || null });
  } catch (e) {
    if (e instanceof ErroCaixa) ir(`/painel/caixa/${id}`, "erro", e.message);
    throw e;
  }
  redirect(`/painel/caixa/${id}`);
}

export async function remover(f: FormData) {
  const id = txt(f, "comanda");
  const { db } = await minhaComanda(id);
  await removerItem(db, id, txt(f, "item"));
  redirect(`/painel/caixa/${id}`);
}

export async function fechar(f: FormData) {
  const id = txt(f, "comanda");
  const { db, sessao, comanda } = await minhaComanda(id);
  const pg: PagamentoComanda[] = (["dinheiro", "pix", "credito", "debito", "fiado"] as const).map((forma) => ({ forma, valorCentavos: centavos(txt(f, forma)) }));
  try {
    await fecharComanda(db, id, pg, { descontoCentavos: centavos(txt(f, "desconto")) });
  } catch (e) {
    if (e instanceof ErroCaixa) ir(`/painel/caixa/${id}`, "erro", e.message);
    throw e;
  }
  if (comanda.clienteId) await pedirAvaliacao(db, sessao.barbeariaId, comanda.clienteId, provedorWhatsApp()).catch(() => null);
  ir(`/painel/caixa/${id}`, "ok", "Comanda fechada.");
}

export async function quitar(f: FormData) {
  const { db, sessao } = await exigirEquipe({ escrita: true });
  const cliente = txt(f, "cliente");
  const c = await db.query.clientes.findFirst({ where: and(eq(s.clientes.id, cliente), eq(s.clientes.barbeariaId, sessao.barbeariaId)) });
  if (!c) redirect("/painel/clientes");
  const v = await quitarConta(db, cliente, (txt(f, "forma") || "pix") as "pix");
  ir(`/painel/clientes/${cliente}`, "ok", `Recebido ${(v / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}.`);
}

export async function assinarGold(f: FormData) {
  const { db, sessao } = await exigirEquipe({ gestao: true, escrita: true });
  const cliente = txt(f, "cliente");
  try {
    const r = await assinarPlano(db, { barbeariaId: sessao.barbeariaId, clienteId: cliente, planoId: txt(f, "plano") });
    ir(`/painel/clientes/${cliente}`, "ok", r.link ? `Assinatura criada no Asaas. Link da 1ª fatura para mandar ao cliente: ${r.link}` : "Assinatura registrada. Com o Asaas ligado, a cobrança mensal sai sozinha.");
  } catch (e) {
    if (e instanceof ErroAsaas) ir(`/painel/clientes/${cliente}`, "erro", e.message);
    throw e;
  }
}
