import { describe, expect, it } from "vitest";
import { criarDbTeste } from "../test/db";
import { seedDemo } from "./demo";
import { indicadores } from "../gestao/dashboard";
import { clientesSumindo } from "../crescimento/recompra";
import { dre } from "../gestao/financeiro";

describe("dados de demonstração", () => {
  it("sobem sem choque de horário e dão números de barbearia de verdade", async () => {
    const { db, barbeariaId, unidadeId } = await criarDbTeste();
    const agora = new Date("2026-12-27T18:00:00Z");
    const t = Date.now();
    await seedDemo(db, { barbeariaId, unidadeId }, agora);
    const ms = Date.now() - t;
    const ind = await indicadores(db, barbeariaId, "2026-11", "2026-12-27");
    const d = await dre(db, barbeariaId, "2026-11", "2026-12-27");
    const sum = await clientesSumindo(db, barbeariaId, agora);
    console.log({ ms, fat: ind.faturamentoCentavos / 100, atend: ind.atendimentos, ocup: ind.ocupacaoPct, ticket: ind.ticketMedioCentavos / 100, resultado: d.resultado / 100, sumindo: sum.length });
    expect(ind.atendimentos).toBeGreaterThan(100);
    expect(sum.length).toBeGreaterThan(3);
  });
});
