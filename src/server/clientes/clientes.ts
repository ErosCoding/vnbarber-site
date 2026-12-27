import { and, eq } from "drizzle-orm";
import * as s from "../db/schema";
import type { Db } from "../db/tipos";

// "(31) 99174-7547", "+55 31 991747547" e "31 9174-7547" viram "5531991747547".
export function normalizarTelefone(t: string): string {
  let d = t.replace(/\D/g, "").replace(/^0+/, "");
  if (d.length === 12 && d.startsWith("55") && /[6-9]/.test(d[4])) d = d.slice(0, 4) + "9" + d.slice(4);
  if (d.length === 10 && /[6-9]/.test(d[2])) d = d.slice(0, 2) + "9" + d.slice(2);
  if (d.length === 10 || d.length === 11) d = "55" + d;
  return d;
}

export const telefoneValido = (t: string) => /^55\d{10,11}$/.test(normalizarTelefone(t));

export async function obterOuCriarCliente(db: Db, barbeariaId: string, dados: { nome: string; telefone: string }) {
  const telefone = normalizarTelefone(dados.telefone);
  const nome = dados.nome.trim().slice(0, 80);
  const ja = await db.query.clientes.findFirst({ where: and(eq(s.clientes.barbeariaId, barbeariaId), eq(s.clientes.telefone, telefone)) });
  if (ja) {
    // Quem entrou só com o código fica como "Cliente" até dizer o nome num agendamento.
    if (ja.nome === "Cliente" && nome.length > 1 && nome !== "Cliente") {
      const [n] = await db.update(s.clientes).set({ nome }).where(eq(s.clientes.id, ja.id)).returning();
      return n;
    }
    return ja;
  }
  const [c] = await db.insert(s.clientes).values({ barbeariaId, nome, telefone }).onConflictDoNothing().returning();
  return c ?? (await db.query.clientes.findFirst({ where: and(eq(s.clientes.barbeariaId, barbeariaId), eq(s.clientes.telefone, telefone)) }))!;
}

export type Ficha = {
  visitas: number;
  ultimaVisita: Date | null;
  intervaloMedioDias: number | null;
  gastoCentavos: number;
  profissionalPreferido: string | null;
  faltas: number;
};

export async function fichaCliente(db: Db, clienteId: string): Promise<Ficha> {
  const ags = await db.select().from(s.agendamentos).where(eq(s.agendamentos.clienteId, clienteId)).orderBy(s.agendamentos.inicio);
  const feitos = ags.filter((a) => a.status === "concluido");
  const cmds = await db.select().from(s.comandas).where(and(eq(s.comandas.clienteId, clienteId), eq(s.comandas.status, "fechada")));
  const comComanda = new Set(cmds.map((c) => c.agendamentoId).filter(Boolean));
  const gasto = cmds.reduce((t, c) => t + c.totalCentavos, 0) + feitos.filter((a) => !comComanda.has(a.id)).reduce((t, a) => t + a.valorCentavos, 0);
  const datas = feitos.map((a) => a.inicio.getTime());
  const difs = datas.slice(1).map((d, i) => (d - datas[i]) / 86400000);
  const conta = new Map<string, number>();
  for (const a of feitos) conta.set(a.profissionalId, (conta.get(a.profissionalId) ?? 0) + 1);
  const pref = [...conta.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  return {
    visitas: feitos.length,
    ultimaVisita: feitos.at(-1)?.inicio ?? null,
    intervaloMedioDias: difs.length ? Math.round(difs.reduce((a, b) => a + b, 0) / difs.length) : null,
    gastoCentavos: gasto,
    profissionalPreferido: pref,
    faltas: ags.filter((a) => a.status === "faltou").length,
  };
}
