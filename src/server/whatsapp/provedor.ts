// Envio de WhatsApp. Com WHATSAPP_TOKEN e WHATSAPP_PHONE_ID usa a API oficial da Meta (Cloud API).
// Sem eles, a mensagem fica gravada em `mensagens` com status "simulado" (modo demo e testes).
import * as s from "../db/schema";
import type { Db } from "../db/tipos";

export type Envio = { barbeariaId: string; telefone: string; texto: string; tipo: string; refId?: string | null };
export interface ProvedorWhatsApp {
  enviar(db: Db, m: Envio): Promise<{ status: "enviado" | "simulado" | "erro" }>;
}

export const provedorSimulado: ProvedorWhatsApp = {
  async enviar(db, m) {
    await db.insert(s.mensagens).values({ ...m, refId: m.refId ?? null, direcao: "saida", status: "simulado" });
    return { status: "simulado" };
  },
};

export function provedorMeta(token: string, phoneId: string, f: typeof fetch = fetch): ProvedorWhatsApp {
  return {
    async enviar(db, m) {
      let status: "enviado" | "erro" = "enviado";
      let dados: unknown = null;
      try {
        const r = await f(`https://graph.facebook.com/v21.0/${phoneId}/messages`, {
          method: "POST",
          headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
          body: JSON.stringify({ messaging_product: "whatsapp", to: m.telefone, type: "text", text: { body: m.texto } }),
        });
        dados = await r.json().catch(() => null);
        if (!r.ok) status = "erro";
      } catch (e) {
        status = "erro";
        dados = { erro: String(e) };
      }
      await db.insert(s.mensagens).values({ ...m, refId: m.refId ?? null, direcao: "saida", status, dados });
      return { status };
    },
  };
}

export function provedorWhatsApp(): ProvedorWhatsApp {
  const { WHATSAPP_TOKEN: t, WHATSAPP_PHONE_ID: p } = process.env;
  return t && p ? provedorMeta(t, p) : provedorSimulado;
}
