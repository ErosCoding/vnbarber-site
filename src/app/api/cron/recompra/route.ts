import { getDb } from "@/server/db";
import * as s from "@/server/db/schema";
import { chamarDeVolta, clientesSumindo } from "@/server/crescimento/recompra";
import { provedorWhatsApp } from "@/server/whatsapp/provedor";
import { SITE } from "@/lib/site";

// Uma vez por dia. Só manda sozinho com RECOMPRA_AUTOMATICA=1; senão a lista fica no painel para a equipe decidir.
export async function GET(req: Request) {
  if (process.env.CRON_SECRET && req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) return new Response("não autorizado", { status: 401 });
  if (process.env.RECOMPRA_AUTOMATICA !== "1") return Response.json({ enviados: 0, motivo: "automático desligado" });
  const db = await getDb();
  let total = 0;
  for (const b of await db.select().from(s.barbearias)) {
    const l = (await clientesSumindo(db, b.id)).slice(0, 20);
    total += await chamarDeVolta(db, b.id, l.map((x) => x.clienteId), provedorWhatsApp(), `${SITE}/app/agendar`);
  }
  return Response.json({ enviados: total });
}
