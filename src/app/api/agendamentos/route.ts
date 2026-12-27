import { z } from "zod";
import { eq } from "drizzle-orm";
import { clientes } from "@/server/db/schema";
import { contexto, idsPorSlug, json } from "@/server/publico";
import { criarAgendamento, ErroAgenda } from "@/server/agenda/agendamentos";
import { telefoneValido } from "@/server/clientes/clientes";
import { provedorWhatsApp } from "@/server/whatsapp/provedor";
import { textoConfirmacao } from "@/server/whatsapp/mensagens";
import { cobrarSinal } from "@/server/asaas/cobrancas";

const Pedido = z.object({
  servicos: z.array(z.string()).min(1).max(6),
  barbeiro: z.string().max(40),
  dia: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  hora: z.string().regex(/^\d{2}:\d{2}$/),
  nome: z.string().trim().min(2).max(80),
  telefone: z.string().refine(telefoneValido, "Telefone inválido."),
  origem: z.enum(["site", "app"]).default("site"),
  pagamento: z.enum(["local", "pix"]).default("local"),
  cpf: z.string().regex(/^\d{11}$/).optional(),
});

export async function POST(req: Request) {
  const p = Pedido.safeParse(await req.json().catch(() => null));
  if (!p.success) return json({ erro: p.error.issues[0]?.message === "Telefone inválido." ? "Confira o telefone com DDD." : "Confira os dados do agendamento." }, 400);
  const { db, barbeariaId } = await contexto();
  const { servicoIds, profissionalId } = await idsPorSlug(db, barbeariaId, p.data.servicos, p.data.barbeiro);
  try {
    const a = await criarAgendamento(db, { barbeariaId, servicoIds, profissionalId, dia: p.data.dia, hora: p.data.hora, cliente: { nome: p.data.nome, telefone: p.data.telefone }, origem: p.data.origem });
    await provedorWhatsApp().enviar(db, { barbeariaId, telefone: a.cliente.telefone, tipo: "confirmacao", refId: a.id, texto: textoConfirmacao({ nome: p.data.nome, servicos: a.servicos.map((x) => x.nome).join(" + "), barbeiro: a.profissionalNome, inicio: a.inicio }) });
    if (p.data.cpf) await db.update(clientes).set({ cpf: p.data.cpf }).where(eq(clientes.id, a.clienteId));
    const pix = p.data.pagamento === "pix" ? await cobrarSinal(db, a.id).catch(() => null) : null;
    return json({ id: a.id, inicio: a.inicio.toISOString(), fim: a.fim.toISOString(), barbeiro: a.profissionalNome, total: a.valorCentavos, pix }, 201);
  } catch (e) {
    if (e instanceof ErroAgenda) return json({ erro: e.message, motivo: e.motivo }, e.motivo === "ocupado" ? 409 : 422);
    throw e;
  }
}
