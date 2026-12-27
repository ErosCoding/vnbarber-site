import { getDb } from "@/server/db";
import { enviarLembretes } from "@/server/whatsapp/lembretes";
import { provedorWhatsApp } from "@/server/whatsapp/provedor";

// Chamado pelo cron da Vercel (vercel.json). A Vercel manda Authorization: Bearer CRON_SECRET.
export async function GET(req: Request) {
  if (process.env.CRON_SECRET && req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) return new Response("não autorizado", { status: 401 });
  // ?janela=780 manda de uma vez os lembretes do dia (para planos com cron só uma vez ao dia).
  const janela = Number(new URL(req.url).searchParams.get("janela") ?? 120);
  const n = await enviarLembretes(await getDb(), new Date(), provedorWhatsApp(), Math.min(1440, Math.max(30, janela || 120)));
  return Response.json({ enviados: n });
}
