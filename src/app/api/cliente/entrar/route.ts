import { cookies } from "next/headers";
import { contexto, json } from "@/server/publico";
import { COOKIE_CLIENTE, ErroCodigo, entrarComCodigo, tokenCliente } from "@/server/auth/cliente";

export async function POST(req: Request) {
  const { telefone, codigo } = (await req.json().catch(() => ({}))) as { telefone?: string; codigo?: string };
  const { db, barbeariaId } = await contexto();
  try {
    const c = await entrarComCodigo(db, barbeariaId, telefone ?? "", codigo ?? "");
    (await cookies()).set(COOKIE_CLIENTE, await tokenCliente(c.id, barbeariaId), { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 90 * 86400 });
    return json({ ok: true, nome: c.nome });
  } catch (e) {
    if (e instanceof ErroCodigo) return json({ erro: e.message }, 401);
    throw e;
  }
}
