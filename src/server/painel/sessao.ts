import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIE_EQUIPE, lerTokenEquipe, podeGestao } from "../auth/equipe";
import { eq } from "drizzle-orm";
import { getDb } from "../db";
import { usuarios } from "../db/schema";

export async function exigirEquipe(opcoes?: { gestao?: boolean }) {
  const s = await lerTokenEquipe((await cookies()).get(COOKIE_EQUIPE)?.value);
  if (!s) redirect("/painel/entrar");
  if (opcoes?.gestao && !podeGestao(s)) redirect("/painel");
  const db = await getDb();
  // Usuário apagado (ou banco de demonstração que reiniciou): volta para o login.
  const u = /^[0-9a-f-]{36}$/.test(s.usuarioId) ? await db.query.usuarios.findFirst({ where: eq(usuarios.id, s.usuarioId) }) : null;
  if (!u || u.barbeariaId !== s.barbeariaId) redirect("/painel/entrar");
  return { sessao: { ...s, papel: u.papel, profissionalId: u.profissionalId }, db };
}
