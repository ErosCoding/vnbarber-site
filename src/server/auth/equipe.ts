// Login da equipe (dono, gerente, barbeiro) por e-mail e senha.
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { SignJWT, jwtVerify } from "jose";
import * as s from "../db/schema";
import type { Db } from "../db/tipos";
import { segredo } from "./segredo";

export type SessaoEquipe = { usuarioId: string; barbeariaId: string; papel: "dono" | "gerente" | "barbeiro"; profissionalId: string | null; nome: string };
export const COOKIE_EQUIPE = "vn_equipe";

export async function entrarEquipe(db: Db, email: string, senha: string): Promise<SessaoEquipe | null> {
  const u = await db.query.usuarios.findFirst({ where: eq(s.usuarios.email, email.trim().toLowerCase()) });
  if (!u || !(await bcrypt.compare(senha, u.senhaHash))) return null;
  return { usuarioId: u.id, barbeariaId: u.barbeariaId, papel: u.papel, profissionalId: u.profissionalId, nome: u.nome };
}

export const tokenEquipe = (x: SessaoEquipe) =>
  new SignJWT({ ...x, t: "e" }).setProtectedHeader({ alg: "HS256" }).setSubject(x.usuarioId).setExpirationTime("30d").sign(segredo());

export async function lerTokenEquipe(token?: string): Promise<SessaoEquipe | null> {
  if (!token) return null;
  try {
    const { payload: p } = await jwtVerify(token, segredo());
    if (p.t !== "e") return null;
    return { usuarioId: String(p.usuarioId), barbeariaId: String(p.barbeariaId), papel: p.papel as SessaoEquipe["papel"], profissionalId: (p.profissionalId as string) ?? null, nome: String(p.nome) };
  } catch {
    return null;
  }
}

// Barbeiro só vê a própria agenda; dono e gerente veem todos.
export const filtroProfissional = (x: SessaoEquipe) => (x.papel === "barbeiro" ? x.profissionalId ?? "nenhum" : undefined);
export const podeGestao = (x: SessaoEquipe) => x.papel !== "barbeiro";

export async function criarUsuario(db: Db, p: { barbeariaId: string; email: string; nome: string; senha: string; papel: SessaoEquipe["papel"]; profissionalId?: string | null }) {
  const [u] = await db.insert(s.usuarios).values({ ...p, email: p.email.trim().toLowerCase(), senhaHash: await bcrypt.hash(p.senha, 10), profissionalId: p.profissionalId ?? null }).returning();
  return u;
}
