import "server-only";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIE_EQUIPE, lerTokenEquipe, podeGestao } from "../auth/equipe";
import { eq } from "drizzle-orm";
import { getDb, modoDemo } from "../db";
import { usuarios } from "../db/schema";

export const AVISO_DEMO = "Na demonstração o painel só mostra: cada tela roda separada na Vercel e não guarda mudanças. Com o banco ligado, isto funciona de verdade.";

export async function exigirEquipe(opcoes?: { gestao?: boolean; escrita?: boolean }) {
  const s = await lerTokenEquipe((await cookies()).get(COOKIE_EQUIPE)?.value);
  if (!s) redirect("/painel/entrar");
  if (opcoes?.gestao && !podeGestao(s)) redirect("/painel");
  if (opcoes?.escrita && modoDemo()) {
    const ref = (await headers()).get("referer");
    const caminho = ref ? new URL(ref).pathname : "/painel";
    redirect(`${caminho.startsWith("/painel") ? caminho : "/painel"}?erro=${encodeURIComponent(AVISO_DEMO)}`);
  }
  const db = await getDb();
  // Usuário apagado (ou banco de demonstração que reiniciou): volta para o login.
  const u = /^[0-9a-f-]{36}$/.test(s.usuarioId) ? await db.query.usuarios.findFirst({ where: eq(usuarios.id, s.usuarioId) }) : null;
  if (!u || u.barbeariaId !== s.barbeariaId) redirect("/painel/entrar");
  return { sessao: { ...s, papel: u.papel, profissionalId: u.profissionalId }, db };
}
