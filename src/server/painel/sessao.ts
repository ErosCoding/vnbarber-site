import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIE_EQUIPE, lerTokenEquipe, podeGestao } from "../auth/equipe";
import { getDb } from "../db";

export async function exigirEquipe(opcoes?: { gestao?: boolean }) {
  const s = await lerTokenEquipe((await cookies()).get(COOKIE_EQUIPE)?.value);
  if (!s) redirect("/painel/entrar");
  if (opcoes?.gestao && !podeGestao(s)) redirect("/painel");
  return { sessao: s, db: await getDb() };
}
