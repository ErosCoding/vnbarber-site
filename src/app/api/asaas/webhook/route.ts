import { getDb } from "@/server/db";
import { processarWebhook, tokenValido } from "@/server/asaas/webhook";

// Cadastre esta URL no Asaas (Integrações > Webhooks) com o mesmo token de ASAAS_WEBHOOK_TOKEN.
export async function POST(req: Request) {
  if (!tokenValido(req.headers.get("asaas-access-token"))) return Response.json({ erro: "token" }, { status: 401 });
  const ev = await req.json().catch(() => null);
  if (!ev?.event) return Response.json({ erro: "corpo" }, { status: 400 });
  const r = await processarWebhook(await getDb(), ev);
  return Response.json({ ok: true, r });
}
