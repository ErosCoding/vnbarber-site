"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getDb } from "@/server/db";
import { COOKIE_EQUIPE, entrarEquipe, filtroProfissional, primeiroAcesso, tokenEquipe } from "@/server/auth/equipe";
import { exigirEquipe } from "@/server/painel/sessao";
import { cancelarAgendamento, criarAgendamento, criarBloqueio, ErroAgenda, mudarStatus, remarcarAgendamento } from "@/server/agenda/agendamentos";
import { STATUS_AGENDAMENTO, type StatusAgendamento } from "@/server/db/schema";
import { provedorWhatsApp } from "@/server/whatsapp/provedor";
import { textoConfirmacao } from "@/server/whatsapp/mensagens";

const txt = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const volta = (url: string, erro?: string) => redirect(erro ? `${url}${url.includes("?") ? "&" : "?"}erro=${encodeURIComponent(erro)}` : url);

export async function entrar(_: unknown, f: FormData) {
  const db = await getDb();
  const s = (await entrarEquipe(db, txt(f, "email"), txt(f, "senha"))) ?? (await primeiroAcesso(db, txt(f, "email"), String(f.get("senha") ?? "")));
  if (!s) return { erro: "E-mail ou senha errados." };
  (await cookies()).set(COOKIE_EQUIPE, await tokenEquipe(s), { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/painel", maxAge: 30 * 86400 });
  redirect("/painel");
}

export async function sair() {
  (await cookies()).delete({ name: COOKIE_EQUIPE, path: "/painel" });
  redirect("/painel/entrar");
}

export async function novoAgendamento(f: FormData) {
  const { db, sessao } = await exigirEquipe({ escrita: true });
  const dia = txt(f, "dia");
  const pro = filtroProfissional(sessao) ?? (txt(f, "profissional") || null);
  try {
    const a = await criarAgendamento(db, {
      barbeariaId: sessao.barbeariaId, servicoIds: f.getAll("servicos").map(String), profissionalId: pro, dia, hora: txt(f, "hora"),
      cliente: { nome: txt(f, "nome"), telefone: txt(f, "telefone") }, origem: "painel", observacao: txt(f, "obs") || undefined,
    });
    if (f.get("avisar")) await provedorWhatsApp().enviar(db, { barbeariaId: sessao.barbeariaId, telefone: a.cliente.telefone, tipo: "confirmacao", refId: a.id, texto: textoConfirmacao({ nome: a.cliente.nome, servicos: a.servicos.map((x) => x.nome).join(" + "), barbeiro: a.profissionalNome, inicio: a.inicio }) });
  } catch (e) {
    if (e instanceof ErroAgenda) volta(`/painel?dia=${dia}`, e.message);
    throw e;
  }
  revalidatePath("/painel");
  redirect(`/painel?dia=${dia}`);
}

export async function bloquear(f: FormData) {
  const { db, sessao } = await exigirEquipe({ escrita: true });
  const dia = txt(f, "dia");
  const pro = filtroProfissional(sessao) ?? (txt(f, "profissional") || null);
  if (txt(f, "ate") <= txt(f, "de")) volta(`/painel?dia=${dia}`, "O fim do bloqueio tem de ser depois do começo.");
  await criarBloqueio(db, { barbeariaId: sessao.barbeariaId, profissionalId: pro, dia, de: txt(f, "de"), ate: txt(f, "ate"), motivo: txt(f, "motivo") || undefined });
  redirect(`/painel?dia=${dia}`);
}

export async function status(f: FormData) {
  const { db, sessao } = await exigirEquipe({ escrita: true });
  const id = txt(f, "id");
  const st = txt(f, "status") as StatusAgendamento;
  if (!STATUS_AGENDAMENTO.includes(st)) return;
  if (st === "cancelado") await cancelarAgendamento(db, id);
  else await mudarStatus(db, sessao.barbeariaId, id, st);
  if (st === "concluido") {
    const { aoConcluir } = await import("@/server/caixa/comandas");
    const c = await aoConcluir(db, sessao.barbeariaId, id);
    if (c) redirect(`/painel/caixa/${c}`);
  }
  redirect(`/painel/agendamento/${id}`);
}

export async function remarcar(f: FormData) {
  const { db } = await exigirEquipe({ escrita: true });
  const id = txt(f, "id");
  try {
    await remarcarAgendamento(db, { id, dia: txt(f, "dia"), hora: txt(f, "hora"), profissionalId: txt(f, "profissional") || null });
  } catch (e) {
    if (e instanceof ErroAgenda) volta(`/painel/agendamento/${id}`, e.message);
    throw e;
  }
  redirect(`/painel/agendamento/${id}?ok=Remarcado`);
}
