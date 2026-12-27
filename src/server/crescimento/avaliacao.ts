// Depois do atendimento, pede avaliação no Google. No máximo uma vez a cada 90 dias por cliente.
import { and, eq, gte } from "drizzle-orm";
import * as s from "../db/schema";
import type { Db } from "../db/tipos";
import type { ProvedorWhatsApp } from "../whatsapp/provedor";
import { textoAvaliacao } from "../whatsapp/mensagens";

export async function pedirAvaliacao(db: Db, barbeariaId: string, clienteId: string, w: ProvedorWhatsApp, agora = new Date()) {
  const b = await db.query.barbearias.findFirst({ where: eq(s.barbearias.id, barbeariaId) });
  const c = await db.query.clientes.findFirst({ where: eq(s.clientes.id, clienteId) });
  if (!b?.avaliacaoUrl || !c) return false;
  const recente = await db.query.mensagens.findFirst({ where: and(eq(s.mensagens.telefone, c.telefone), eq(s.mensagens.tipo, "avaliacao"), gte(s.mensagens.criadoEm, new Date(agora.getTime() - 90 * 86400000))) });
  if (recente) return false;
  await w.enviar(db, { barbeariaId, telefone: c.telefone, tipo: "avaliacao", refId: c.id, texto: textoAvaliacao({ nome: c.nome, link: b.avaliacaoUrl }) });
  return true;
}
