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

// Primeiro acesso do dono num banco novo: DONO_EMAIL e DONO_SENHA no ambiente criam a conta no primeiro login.
// Depois disso a senha fica no banco e as variáveis podem sair.
export async function primeiroAcesso(db: Db, email: string, senha: string, env: Record<string, string | undefined> = process.env) {
  const e = email.trim().toLowerCase();
  const alvo = env.DONO_EMAIL?.trim().toLowerCase();
  if (!alvo || !env.DONO_SENHA || env.DONO_SENHA.length < 8 || e !== alvo) return null;
  const a = Buffer.from(senha), b = Buffer.from(env.DONO_SENHA);
  if (a.length !== b.length || !(await import("node:crypto")).timingSafeEqual(a, b)) return null;
  if (await db.query.usuarios.findFirst({ where: eq(s.usuarios.email, e) })) return null;
  const barb = await db.query.barbearias.findFirst({ where: eq(s.barbearias.slug, env.BARBEARIA_SLUG || "vn-barber") });
  if (!barb) return null;
  await criarUsuario(db, { barbeariaId: barb.id, email: e, nome: "Dono", senha, papel: "dono" });
  return entrarEquipe(db, e, senha);
}
