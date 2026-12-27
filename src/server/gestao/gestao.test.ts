import { describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import * as s from "../db/schema";
import { criarDbTeste } from "../test/db";
import { criarAgendamento } from "../agenda/agendamentos";
import { abrirComanda, adicionarItem, fecharComanda } from "../caixa/comandas";
import { indicadores, projecao } from "./dashboard";
import { dre } from "./financeiro";
import { alertasEstoque, entradaEstoque } from "./estoque";
import { progressoMetas } from "./metas";

describe("gestão", () => {
  it("projeção = faturado / dias úteis passados x dias úteis do mês", () => {
    // jan/2027: 1º é feriado; dias úteis (seg a sáb) = 25. Até dia 9 passaram 7 (2,4,5,6,7,8,9).
    expect(projecao(70000, "2027-01", "2027-01-09")).toBe(250000);
    expect(projecao(70000, "2027-01", "2027-02-10")).toBe(70000);
  });

  it("DRE fecha receita menos CMV, comissões e despesas; estoque alerta e metas medem", async () => {
    const { db, barbeariaId } = await criarDbTeste();
    const corte = (await db.select().from(s.servicos).where(eq(s.servicos.slug, "corte")))[0].id;
    const [ale] = await db.select().from(s.profissionais).where(eq(s.profissionais.slug, "ale"));
    const [pomada] = await db.insert(s.produtos).values({ barbeariaId, nome: "Pomada", precoCentavos: 4000, custoCentavos: 1500, estoque: 4, estoqueMinimo: 3 }).returning();
    const a = await criarAgendamento(db, { barbeariaId, servicoIds: [corte], profissionalId: ale.id, dia: "2027-01-04", hora: "10:00", cliente: { nome: "L", telefone: "31999990000" }, origem: "site", agora: new Date("2027-01-01") });
    const c = await abrirComanda(db, { barbeariaId, agendamentoId: a.id });
    const agora = new Date("2027-01-04T15:00:00Z");
    await adicionarItem(db, c.id, { tipo: "produto", refId: pomada.id }, agora);
    await fecharComanda(db, c.id, [{ forma: "pix", valorCentavos: 9000 }], { agora });
    await db.insert(s.lancamentos).values({ barbeariaId, tipo: "despesa", categoria: "Aluguel", descricao: "Aluguel", valorCentavos: 3000, competencia: "2027-01-05" });
    await db.insert(s.metas).values({ barbeariaId, profissionalId: ale.id, mes: "2027-01", tipo: "atendimentos", alvo: 4 });

    const ind = await indicadores(db, barbeariaId, "2027-01", "2027-01-04");
    expect(ind).toMatchObject({ faturamentoCentavos: 9000, atendimentos: 1, ticketMedioCentavos: 9000 });
    expect(ind.ocupacaoPct).toBeGreaterThan(0);
    const d = await dre(db, barbeariaId, "2027-01", "2027-01-31");
    // 9000 - CMV 1500 - comissão (50% de 5000 + 10% de 4000 = 2900) - aluguel 3000 = 1600
    expect(d).toMatchObject({ receitaBruta: 9000, cmv: 1500, comissoes: 2900, totalDespesas: 3000, resultado: 1600 });
    expect((await alertasEstoque(db, barbeariaId)).map((p) => p.nome)).toEqual(["Pomada"]);
    await entradaEstoque(db, { barbeariaId, produtoId: pomada.id, qtd: 10, custoUnitCentavos: 1500, dia: "2027-01-05" });
    expect(await alertasEstoque(db, barbeariaId)).toHaveLength(0);
    expect((await progressoMetas(db, barbeariaId, "2027-01"))[0]).toMatchObject({ feito: 1, pct: 25 });
  });
});
