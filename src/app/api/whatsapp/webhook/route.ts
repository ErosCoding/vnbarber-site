// Webhook do WhatsApp (API oficial da Meta). Cadastre esta URL no app da Meta com WHATSAPP_VERIFY_TOKEN.
// Cada mensagem de texto vai para o assistente (com ANTHROPIC_API_KEY); sem a chave, fica registrada para a equipe.
import { createHmac, timingSafeEqual } from "node:crypto";
import { after } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { contexto } from "@/server/publico";
import * as s from "@/server/db/schema";
import { chamarClaude, responderMensagem } from "@/server/ia/assistente";
import { provedorWhatsApp } from "@/server/whatsapp/provedor";
import { normalizarTelefone } from "@/server/clientes/clientes";

export async function GET(req: Request) {
  const u = new URL(req.url).searchParams;
  const ok = u.get("hub.mode") === "subscribe" && !!process.env.WHATSAPP_VERIFY_TOKEN && u.get("hub.verify_token") === process.env.WHATSAPP_VERIFY_TOKEN;
  return ok ? new Response(u.get("hub.challenge") ?? "") : new Response("não autorizado", { status: 403 });
}

function assinaturaValida(corpo: string, cab: string | null) {
  const seg = process.env.WHATSAPP_APP_SECRET;
  if (!seg || !cab?.startsWith("sha256=")) return false;
  const esperado = Buffer.from(createHmac("sha256", seg).update(corpo).digest("hex"));
  const recebido = Buffer.from(cab.slice(7));
  return esperado.length === recebido.length && timingSafeEqual(esperado, recebido);
}

type Entrada = { entry?: { changes?: { value?: { messages?: { from: string; type: string; text?: { body: string } }[] } }[] }[] };

export async function POST(req: Request) {
  const corpo = await req.text();
  if (!assinaturaValida(corpo, req.headers.get("x-hub-signature-256"))) return new Response("assinatura", { status: 401 });
  const dados = JSON.parse(corpo) as Entrada;
  const msgs = (dados.entry ?? []).flatMap((e) => e.changes ?? []).flatMap((c) => c.value?.messages ?? []).filter((m) => m.type === "text" && m.text?.body);
  after(async () => {
    const { db, barbeariaId } = await contexto();
    const w = provedorWhatsApp();
    for (const m of msgs) {
      if (!process.env.ANTHROPIC_API_KEY) {
        await db.insert(s.mensagens).values({ barbeariaId, telefone: normalizarTelefone(m.from), direcao: "entrada", tipo: "cliente", texto: m.text!.body.slice(0, 2000), status: "recebido" });
        continue;
      }
      const r = await responderMensagem(db, { barbeariaId, telefone: m.from, texto: m.text!.body, modelo: chamarClaude(new Anthropic()) });
      await w.enviar(db, { barbeariaId, telefone: normalizarTelefone(m.from), tipo: "ia", texto: r.resposta });
    }
  });
  return new Response("ok");
}
