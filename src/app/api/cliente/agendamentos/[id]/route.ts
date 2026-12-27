import { contexto, json } from "@/server/publico";
import { clienteLogado } from "@/server/auth/sessao-cliente";
import { cancelarAgendamento, ErroAgenda, remarcarAgendamento } from "@/server/agenda/agendamentos";
import { provedorWhatsApp } from "@/server/whatsapp/provedor";
import { textoCancelado } from "@/server/whatsapp/mensagens";

type Ctx = { params: Promise<{ id: string }> };

export async function DELETE(_: Request, { params }: Ctx) {
  const s = await clienteLogado();
  if (!s) return json({ erro: "Entre com seu telefone." }, 401);
  const { db, barbeariaId } = await contexto();
  try {
    const a = await cancelarAgendamento(db, (await params).id, s.clienteId);
    const c = await db.query.clientes.findFirst({ where: (t, { eq }) => eq(t.id, s.clienteId) });
    if (c) await provedorWhatsApp().enviar(db, { barbeariaId, telefone: c.telefone, tipo: "cancelamento", refId: a.id, texto: textoCancelado({ nome: c.nome, inicio: a.inicio }) });
    return json({ ok: true });
  } catch (e) {
    if (e instanceof ErroAgenda) return json({ erro: e.message }, 404);
    throw e;
  }
}

export async function PATCH(req: Request, { params }: Ctx) {
  const s = await clienteLogado();
  if (!s) return json({ erro: "Entre com seu telefone." }, 401);
  const { dia, hora } = (await req.json().catch(() => ({}))) as { dia?: string; hora?: string };
  if (!dia || !hora) return json({ erro: "Escolha dia e hora." }, 400);
  const { db } = await contexto();
  try {
    const a = await remarcarAgendamento(db, { id: (await params).id, dia, hora, clienteId: s.clienteId });
    return json({ ok: true, inicio: a.inicio.toISOString() });
  } catch (e) {
    if (e instanceof ErroAgenda) return json({ erro: e.message, motivo: e.motivo }, e.motivo === "ocupado" ? 409 : 422);
    throw e;
  }
}
