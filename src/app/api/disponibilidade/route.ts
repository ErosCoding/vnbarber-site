import { contexto, idsPorSlug, json } from "@/server/publico";
import { disponibilidade, unirHorarios } from "@/server/agenda/agendamentos";

export async function GET(req: Request) {
  const u = new URL(req.url);
  const dia = u.searchParams.get("dia") ?? "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dia)) return json({ erro: "Dia inválido." }, 400);
  const { db, barbeariaId } = await contexto();
  const { servicoIds, profissionalId } = await idsPorSlug(db, barbeariaId, (u.searchParams.get("servicos") ?? "").split(",").filter(Boolean), u.searchParams.get("barbeiro"));
  if (!servicoIds.length) return json({ erro: "Escolha um serviço." }, 400);
  const d = await disponibilidade(db, { barbeariaId, dia, servicoIds, profissionalId });
  return json({ dia, horarios: unirHorarios(d) });
}
