import { describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import * as s from "../db/schema";
import { criarDbTeste } from "../test/db";
import { criarAgendamento } from "../agenda/agendamentos";
import { abrirComanda, adicionarItem, fecharComanda } from "./comandas";
import { extratoComissoes, holerite } from "./comissoes";

describe("comissões", () => {
  it("regra específica de 60% no serviço vence a padrão de 50%; produto paga 10%", async () => {
    const { db, barbeariaId } = await criarDbTeste();
    const sv = await db.select().from(s.servicos);
    const corte = sv.find((x) => x.slug === "corte")!.id, barba = sv.find((x) => x.slug === "barba")!.id;
    const [ale] = await db.select().from(s.profissionais).where(eq(s.profissionais.slug, "ale"));
    const [pomada] = await db.insert(s.produtos).values({ barbeariaId, nome: "Pomada", precoCentavos: 4000, estoque: 5 }).returning();
    await db.insert(s.regrasComissao).values({ barbeariaId, profissionalId: ale.id, servicoId: corte, tipo: "servico", pct: 60 });
    await db.update(s.profissionais).set({ salarioFixoCentavos: 100000 }).where(eq(s.profissionais.id, ale.id));
    const a = await criarAgendamento(db, { barbeariaId, servicoIds: [corte, barba], profissionalId: ale.id, dia: "2027-01-04", hora: "10:00", cliente: { nome: "L", telefone: "31999990000" }, origem: "site", agora: new Date("2027-01-01") });
    const c = await abrirComanda(db, { barbeariaId, agendamentoId: a.id });
    const agora = new Date("2027-01-04T15:00:00Z");
    await adicionarItem(db, c.id, { tipo: "produto", refId: pomada.id }, agora);
    await fecharComanda(db, c.id, [{ forma: "pix", valorCentavos: 13000 }], { agora });
    const de = new Date("2027-01-01T03:00:00Z"), ate = new Date("2027-02-01T03:00:00Z");
    const l = (await extratoComissoes(db, barbeariaId, de, ate)).find((x) => x.profissionalId === ale.id)!;
    // corte 50,00 x 60% = 30,00; barba 40,00 x 50% = 20,00; pomada 40,00 x 10% = 4,00
    expect(l).toMatchObject({ atendimentos: 1, servicosCentavos: 9000, produtosCentavos: 4000, comissaoCentavos: 5400 });
    expect((await holerite(db, barbeariaId, ale.id, de, ate)).totalCentavos).toBe(105400);
  });
});
