// Só no modo demonstração: entra como dono com um toque, para mostrar o painel sem digitar senha.
import { cookies } from "next/headers";
import { getDb, modoDemo } from "@/server/db";
import { COOKIE_EQUIPE, entrarEquipe, tokenEquipe } from "@/server/auth/equipe";

export async function POST(req: Request) {
  if (!modoDemo()) return new Response("indisponível", { status: 404 });
  const s = await entrarEquipe(await getDb(), "dono@vnbarber.demo", "vn-demo");
  if (!s) return new Response("indisponível", { status: 404 });
  (await cookies()).set(COOKIE_EQUIPE, await tokenEquipe(s), { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/painel", maxAge: 86400 });
  return Response.redirect(new URL("/painel", req.url), 303);
}
