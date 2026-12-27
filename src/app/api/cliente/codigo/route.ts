import { contexto, json } from "@/server/publico";
import { ErroCodigo, pedirCodigo } from "@/server/auth/cliente";
import { provedorWhatsApp } from "@/server/whatsapp/provedor";
import { modoDemo } from "@/server/db";

export async function POST(req: Request) {
  const { telefone } = (await req.json().catch(() => ({}))) as { telefone?: string };
  const { db, barbeariaId } = await contexto();
  try {
    const r = await pedirCodigo(db, barbeariaId, telefone ?? "", provedorWhatsApp());
    // Só no modo demonstração (sem banco nem WhatsApp de verdade) o código volta na resposta.
    return json({ ok: true, ...(modoDemo() && r.simulado ? { demo: r.codigo } : {}) });
  } catch (e) {
    if (e instanceof ErroCodigo) return json({ erro: e.message }, 429);
    throw e;
  }
}
