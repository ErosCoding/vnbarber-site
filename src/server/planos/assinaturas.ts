import { and, count, eq, inArray } from "drizzle-orm";
import * as s from "../db/schema";
import type { Db } from "../db/tipos";

export type Cobertura = "coberto" | "sem_cota" | "inadimplente" | "sem_plano";

// O serviço entra no Plano Gold do cliente neste mês?
export async function coberturaPlano(db: Db, clienteId: string, servicoId: string, mes: string): Promise<{ cobertura: Cobertura; assinaturaId?: string }> {
  const lista = await db.select({ a: s.assinaturas, p: s.planos }).from(s.assinaturas).innerJoin(s.planos, eq(s.planos.id, s.assinaturas.planoId))
    .where(and(eq(s.assinaturas.clienteId, clienteId), inArray(s.assinaturas.status, ["ativa", "inadimplente"])));
  const comServico = lista.filter((x) => x.p.servicoIds.includes(servicoId));
  if (!comServico.length) return { cobertura: "sem_plano" };
  const ativa = comServico.find((x) => x.a.status === "ativa");
  if (!ativa) return { cobertura: "inadimplente", assinaturaId: comServico[0].a.id };
  if (ativa.p.cotaMensal != null) {
    const [{ n }] = await db.select({ n: count() }).from(s.usoAssinatura).where(and(eq(s.usoAssinatura.assinaturaId, ativa.a.id), eq(s.usoAssinatura.mes, mes)));
    if (n >= ativa.p.cotaMensal) return { cobertura: "sem_cota", assinaturaId: ativa.a.id };
  }
  return { cobertura: "coberto", assinaturaId: ativa.a.id };
}

export async function criarAssinaturaLocal(db: Db, p: { barbeariaId: string; planoId: string; clienteId: string; status?: "pendente" | "ativa"; asaasId?: string | null }) {
  const [a] = await db.insert(s.assinaturas).values({ ...p, status: p.status ?? "pendente", asaasId: p.asaasId ?? null }).returning();
  return a;
}
