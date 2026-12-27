import { contexto, json } from "@/server/publico";
import { clienteLogado } from "@/server/auth/sessao-cliente";
import { meusHorarios } from "@/server/clientes/meus";

export async function GET() {
  const s = await clienteLogado();
  if (!s) return json({ erro: "Entre com seu telefone." }, 401);
  const { db } = await contexto();
  const r = await meusHorarios(db, s.clienteId);
  return r ? json(r) : json({ erro: "Entre com seu telefone." }, 401);
}
