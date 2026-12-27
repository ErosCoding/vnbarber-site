"use server";

import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import Anthropic from "@anthropic-ai/sdk";
import * as s from "@/server/db/schema";
import { exigirEquipe } from "@/server/painel/sessao";
import { entradaEstoque } from "@/server/gestao/estoque";
import { chamarDeVolta } from "@/server/crescimento/recompra";
import { provedorWhatsApp } from "@/server/whatsapp/provedor";
import { chamarClaude, responderMensagem } from "@/server/ia/assistente";
import { emitirNfse } from "@/server/asaas/nfse";
import { ErroAsaas } from "@/server/asaas/api";
import { hojeLocal } from "@/server/agenda/tempo";
import { SITE } from "@/lib/site";

const txt = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const centavos = (v: string) => Math.round(Number(v.replace(/\./g, "").replace(",", ".") || 0) * 100);
const ir = (url: string, chave: "erro" | "ok", msg: string) => redirect(`${url}${url.includes("?") ? "&" : "?"}${chave}=${encodeURIComponent(msg)}`);

export async function novoLancamento(f: FormData) {
  const { db, sessao } = await exigirEquipe({ gestao: true, escrita: true });
  const valor = centavos(txt(f, "valor"));
  if (valor <= 0 || !txt(f, "descricao")) ir("/painel/financeiro", "erro", "Preencha descrição e valor.");
  const comp = txt(f, "competencia") || hojeLocal();
  await db.insert(s.lancamentos).values({ barbeariaId: sessao.barbeariaId, tipo: txt(f, "tipo") === "receita" ? "receita" : "despesa", categoria: txt(f, "categoria") || "Outros", descricao: txt(f, "descricao"), valorCentavos: valor, competencia: comp, vencimento: txt(f, "vencimento") || comp, pagoEm: f.get("pago") ? hojeLocal() : null });
  ir("/painel/financeiro", "ok", "Lançado.");
}

export async function pagarLancamento(f: FormData) {
  const { db, sessao } = await exigirEquipe({ gestao: true, escrita: true });
  await db.update(s.lancamentos).set({ pagoEm: hojeLocal() }).where(and(eq(s.lancamentos.id, txt(f, "id")), eq(s.lancamentos.barbeariaId, sessao.barbeariaId)));
  redirect("/painel/financeiro");
}

export async function novoProduto(f: FormData) {
  const { db, sessao } = await exigirEquipe({ gestao: true, escrita: true });
  if (!txt(f, "nome")) ir("/painel/estoque", "erro", "Dê um nome ao produto.");
  await db.insert(s.produtos).values({ barbeariaId: sessao.barbeariaId, nome: txt(f, "nome"), precoCentavos: centavos(txt(f, "preco")), custoCentavos: centavos(txt(f, "custo")), estoque: Number(txt(f, "estoque") || 0), estoqueMinimo: Number(txt(f, "minimo") || 0) });
  ir("/painel/estoque", "ok", "Produto cadastrado.");
}

export async function entrada(f: FormData) {
  const { db, sessao } = await exigirEquipe({ gestao: true, escrita: true });
  const n = await entradaEstoque(db, { barbeariaId: sessao.barbeariaId, produtoId: txt(f, "produto"), qtd: Number(txt(f, "qtd") || 0), custoUnitCentavos: centavos(txt(f, "custo")), dia: hojeLocal() });
  if (n == null) ir("/painel/estoque", "erro", "Escolha o produto e a quantidade.");
  ir("/painel/estoque", "ok", `Estoque atualizado: ${n} unidades.`);
}

export async function novaRegra(f: FormData) {
  const { db, sessao } = await exigirEquipe({ gestao: true, escrita: true });
  const pct = Number(txt(f, "pct"));
  if (!(pct >= 0 && pct <= 100)) ir("/painel/comissoes", "erro", "Percentual entre 0 e 100.");
  await db.insert(s.regrasComissao).values({ barbeariaId: sessao.barbeariaId, profissionalId: txt(f, "profissional") || null, servicoId: txt(f, "servico") || null, tipo: txt(f, "tipo") === "produto" ? "produto" : "servico", pct });
  ir("/painel/comissoes", "ok", "Regra salva.");
}

export async function apagarRegra(f: FormData) {
  const { db, sessao } = await exigirEquipe({ gestao: true, escrita: true });
  await db.delete(s.regrasComissao).where(and(eq(s.regrasComissao.id, txt(f, "id")), eq(s.regrasComissao.barbeariaId, sessao.barbeariaId)));
  redirect("/painel/comissoes");
}

export async function salvarPlano(f: FormData) {
  const { db, sessao } = await exigirEquipe({ gestao: true, escrita: true });
  const preco = centavos(txt(f, "preco"));
  const cota = txt(f, "cota");
  await db.update(s.planos).set({ precoCentavos: preco, cotaMensal: cota ? Number(cota) : null, servicoIds: f.getAll("servicos").map(String) }).where(and(eq(s.planos.id, txt(f, "id")), eq(s.planos.barbeariaId, sessao.barbeariaId)));
  ir("/painel/planos", "ok", "Plano salvo. Assinaturas já criadas no Asaas mantêm o valor antigo até você mudar lá.");
}

export async function novaMeta(f: FormData) {
  const { db, sessao } = await exigirEquipe({ gestao: true, escrita: true });
  const tipo = txt(f, "tipo") as "faturamento" | "atendimentos" | "produtos";
  const alvo = tipo === "faturamento" ? centavos(txt(f, "alvo")) : Number(txt(f, "alvo"));
  if (!(alvo > 0)) ir("/painel/metas", "erro", "Informe o alvo da meta.");
  await db.insert(s.metas).values({ barbeariaId: sessao.barbeariaId, profissionalId: txt(f, "profissional") || null, mes: txt(f, "mes"), tipo, alvo });
  ir(`/painel/metas?mes=${txt(f, "mes")}`, "ok", "Meta criada.");
}

export async function chamarSumidos(f: FormData) {
  const { db, sessao } = await exigirEquipe({ gestao: true, escrita: true });
  const ids = f.getAll("cliente").map(String);
  if (!ids.length) ir("/painel/recompra", "erro", "Marque quem você quer chamar.");
  const n = await chamarDeVolta(db, sessao.barbeariaId, ids, provedorWhatsApp(), `${SITE}/app/agendar`);
  ir("/painel/recompra", "ok", `${n} ${n === 1 ? "convite enviado" : "convites enviados"} no WhatsApp.`);
}

export async function testarAssistente(f: FormData) {
  const { db, sessao } = await exigirEquipe({ gestao: true, escrita: true });
  if (!process.env.ANTHROPIC_API_KEY) ir("/painel/mensagens", "erro", "O assistente liga quando a chave da Anthropic estiver configurada.");
  const tel = "5531900000000";
  const r = await responderMensagem(db, { barbeariaId: sessao.barbeariaId, telefone: tel, texto: txt(f, "texto"), modelo: chamarClaude(new Anthropic()) });
  await db.insert(s.mensagens).values({ barbeariaId: sessao.barbeariaId, telefone: tel, direcao: "saida", tipo: "ia", texto: r.resposta, status: "simulado" });
  redirect("/painel/mensagens?teste=1");
}

export async function nota(f: FormData) {
  const { db } = await exigirEquipe({ gestao: true, escrita: true });
  const id = txt(f, "comanda");
  try {
    await emitirNfse(db, id);
  } catch (e) {
    if (e instanceof ErroAsaas) ir(`/painel/caixa/${id}`, "erro", e.message);
    throw e;
  }
  ir(`/painel/caixa/${id}`, "ok", "Nota fiscal enviada ao Asaas.");
}
