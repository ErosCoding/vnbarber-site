import { describe, expect, it } from "vitest";
import * as s from "../db/schema";
import { criarDbTeste } from "../test/db";
import { provedorSimulado } from "../whatsapp/provedor";
import { chamarDeVolta, clientesSumindo } from "./recompra";

describe("recompra", () => {
  it("cliente de 20 em 20 dias que está há 31 sem vir entra; quem já marcou não; convite não repete em 30 dias", async () => {
    const { db, barbeariaId } = await criarDbTeste();
    const [p] = await db.select().from(s.profissionais);
    const [a, b] = await db.insert(s.clientes).values([{ barbeariaId, nome: "Lucas", telefone: "5531999990000" }, { barbeariaId, nome: "Pedro", telefone: "5531988880000" }]).returning();
    const hoje = new Date();
    const d = (dias: number) => new Date(hoje.getTime() - dias * 86400000);
    const ag = (c: string, ini: Date, status: s.StatusAgendamento) => ({ barbeariaId, profissionalId: p.id, clienteId: c, inicio: ini, fim: new Date(ini.getTime() + 2400000), status, valorCentavos: 5000 });
    await db.insert(s.agendamentos).values([ag(a.id, d(71), "concluido"), ag(a.id, d(51), "concluido"), ag(a.id, d(31), "concluido"), ag(b.id, d(60), "concluido"), ag(b.id, d(40), "concluido")]);
    await db.insert(s.agendamentos).values(ag(b.id, new Date(hoje.getTime() + 86400000), "agendado"));
    const l = await clientesSumindo(db, barbeariaId, hoje);
    expect(l.map((x) => x.nome)).toEqual(["Lucas"]);
    expect(l[0]).toMatchObject({ intervaloMedioDias: 20, diasSemVir: 31 });
    expect(await chamarDeVolta(db, barbeariaId, [a.id], provedorSimulado, "https://vn.exemplo/app", hoje)).toBe(1);
    expect(await chamarDeVolta(db, barbeariaId, [a.id], provedorSimulado, "https://vn.exemplo/app", hoje)).toBe(0);
  });
});
