// Login do cliente por código de 6 dígitos no WhatsApp (sem senha).
import { createHash, randomInt } from "node:crypto";
import { and, desc, eq, gte, isNull } from "drizzle-orm";
import { SignJWT, jwtVerify } from "jose";
import * as s from "../db/schema";
import type { Db } from "../db/tipos";
import { normalizarTelefone, obterOuCriarCliente } from "../clientes/clientes";
import type { ProvedorWhatsApp } from "../whatsapp/provedor";
import { segredo } from "./segredo";

const VALIDADE_MIN = 10, MAX_TENTATIVAS = 3, MAX_CODIGOS = 3;
const hash = (tel: string, codigo: string) => createHash("sha256").update(`${tel}:${codigo}:${new TextDecoder().decode(segredo())}`).digest("hex");

export class ErroCodigo extends Error {}

export async function pedirCodigo(db: Db, barbeariaId: string, telefone: string, w: ProvedorWhatsApp, agora = new Date()) {
  const tel = normalizarTelefone(telefone);
  if (!/^55\d{10,11}$/.test(tel)) throw new ErroCodigo("Telefone inválido.");
  const recentes = await db.select().from(s.codigosAcesso).where(and(eq(s.codigosAcesso.barbeariaId, barbeariaId), eq(s.codigosAcesso.telefone, tel), gte(s.codigosAcesso.criadoEm, new Date(agora.getTime() - VALIDADE_MIN * 60_000))));
  if (recentes.length >= MAX_CODIGOS) throw new ErroCodigo("Muitos pedidos. Espere alguns minutos e tente de novo.");
  const codigo = String(randomInt(0, 1_000_000)).padStart(6, "0");
  await db.insert(s.codigosAcesso).values({ barbeariaId, telefone: tel, codigoHash: hash(tel, codigo), expiraEm: new Date(agora.getTime() + VALIDADE_MIN * 60_000) });
  const r = await w.enviar(db, { barbeariaId, telefone: tel, tipo: "codigo", texto: `Seu código da VN Barber é ${codigo}. Ele vale por 10 minutos. Não passe para ninguém.` });
  return { codigo, simulado: r.status === "simulado" };
}

export async function entrarComCodigo(db: Db, barbeariaId: string, telefone: string, codigo: string, agora = new Date()) {
  const tel = normalizarTelefone(telefone);
  const [c] = await db.select().from(s.codigosAcesso)
    .where(and(eq(s.codigosAcesso.barbeariaId, barbeariaId), eq(s.codigosAcesso.telefone, tel), isNull(s.codigosAcesso.usadoEm), gte(s.codigosAcesso.expiraEm, agora)))
    .orderBy(desc(s.codigosAcesso.criadoEm)).limit(1);
  if (!c) throw new ErroCodigo("Código vencido. Peça um novo.");
  if (c.tentativas >= MAX_TENTATIVAS) throw new ErroCodigo("Código bloqueado. Peça um novo.");
  if (c.codigoHash !== hash(tel, codigo.replace(/\D/g, ""))) {
    await db.update(s.codigosAcesso).set({ tentativas: c.tentativas + 1 }).where(eq(s.codigosAcesso.id, c.id));
    throw new ErroCodigo(c.tentativas + 1 >= MAX_TENTATIVAS ? "Código bloqueado. Peça um novo." : "Código errado.");
  }
  await db.update(s.codigosAcesso).set({ usadoEm: agora }).where(eq(s.codigosAcesso.id, c.id));
  const cliente = await obterOuCriarCliente(db, barbeariaId, { nome: "Cliente", telefone: tel });
  return cliente;
}

export const COOKIE_CLIENTE = "vn_cliente";

export async function tokenCliente(clienteId: string, barbeariaId: string) {
  return new SignJWT({ b: barbeariaId, t: "c" }).setProtectedHeader({ alg: "HS256" }).setSubject(clienteId).setExpirationTime("90d").sign(segredo());
}

export async function lerTokenCliente(token?: string) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, segredo());
    return payload.t === "c" && payload.sub ? { clienteId: payload.sub, barbeariaId: String(payload.b) } : null;
  } catch {
    return null;
  }
}
