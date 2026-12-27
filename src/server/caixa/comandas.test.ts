import { beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import * as s from "../db/schema";
import type { Db } from "../db/tipos";
import { criarDbTeste } from "../test/db";
import { criarAgendamento } from "../agenda/agendamentos";
import { criarAssinaturaLocal } from "../planos/assinaturas";
import { abrirComanda, adicionarItem, fecharComanda, quitarConta, resumoCaixa, saldoCliente } from "./comandas";

const agora = new Date("2027-01-04T20:00:00Z");
let db: Db, barbeariaId: string, corte: string, barba: string, pomada: string;

beforeEach(async () => {
  ({ db, barbeariaId } = await criarDbTeste());
  const sv = await db.select().from(s.servicos);
  corte = sv.find((x) => x.slug === "corte")!.id;
  barba = sv.find((x) => x.slug === "barba")!.id;
  pomada = (await db.insert(s.produtos).values({ barbeariaId, nome: "Pomada", precoCentavos: 4500, custoCentavos: 2000, estoque: 10, estoqueMinimo: 3 }).returning())[0].id;
});

const marcar = (servicoIds = [corte], hora = "10:00") =>
  criarAgendamento(db, { barbeariaId, servicoIds, profissionalId: null, dia: "2027-01-04", hora, cliente: { nome: "Lucas", telefone: "31999990000" }, origem: "painel", agora: new Date("2027-01-01") });

describe("comanda e caixa", () => {
  it("agendamento vira comanda com os serviços; produto entra e baixa o estoque ao fechar", async () => {
    const a = await marcar([corte, barba]);
    const c = await abrirComanda(db, { barbeariaId, agendamentoId: a.id });
    expect(c.totalCentavos).toBe(9000);
    expect((await abrirComanda(db, { barbeariaId, agendamentoId: a.id })).id).toBe(c.id);
    await adicionarItem(db, c.id, { tipo: "produto", refId: pomada, qtd: 2 }, agora);
    await fecharComanda(db, c.id, [{ forma: "pix", valorCentavos: 10000 }, { forma: "dinheiro", valorCentavos: 8000 }], { agora });
    expect((await db.select().from(s.produtos).where(eq(s.produtos.id, pomada)))[0].estoque).toBe(8);
    expect((await db.select().from(s.agendamentos).where(eq(s.agendamentos.id, a.id)))[0].status).toBe("concluido");
    const r = await resumoCaixa(db, barbeariaId, "2027-01-04");
    expect(r).toMatchObject({ recebidoCentavos: 18000, comandas: 1, porForma: { pix: 10000, dinheiro: 8000 } });
  });

  it("pagamento que não fecha o total é recusado", async () => {
    const c = await abrirComanda(db, { barbeariaId, agendamentoId: (await marcar()).id });
    await expect(fecharComanda(db, c.id, [{ forma: "pix", valorCentavos: 4000 }], { agora })).rejects.toThrow("somam 40.00");
    await fecharComanda(db, c.id, [{ forma: "pix", valorCentavos: 4000 }], { agora, descontoCentavos: 1000 });
  });

  it("fiado vira saldo do cliente e some quando ele acerta", async () => {
    const a = await marcar();
    const c = await abrirComanda(db, { barbeariaId, agendamentoId: a.id });
    await fecharComanda(db, c.id, [{ forma: "fiado", valorCentavos: 5000 }], { agora });
    expect(await saldoCliente(db, a.clienteId)).toBe(5000);
    expect((await resumoCaixa(db, barbeariaId, "2027-01-04")).recebidoCentavos).toBe(0);
    await quitarConta(db, a.clienteId, "pix", new Date("2027-01-05T15:00:00Z"));
    expect(await saldoCliente(db, a.clienteId)).toBe(0);
    expect((await resumoCaixa(db, barbeariaId, "2027-01-05")).porForma.pix).toBe(5000);
  });

  it("assinante Gold em dia não paga o corte; inadimplente paga", async () => {
    const a = await marcar();
    const [plano] = await db.select().from(s.planos);
    const as = await criarAssinaturaLocal(db, { barbeariaId, planoId: plano.id, clienteId: a.clienteId, status: "ativa" });
    const c = await abrirComanda(db, { barbeariaId, agendamentoId: a.id });
    expect(c.totalCentavos).toBe(0);
    await fecharComanda(db, c.id, [], { agora });
    expect((await db.select().from(s.usoAssinatura)).length).toBe(1);
    await db.update(s.assinaturas).set({ status: "inadimplente" }).where(eq(s.assinaturas.id, as.id));
    const b = await marcar([corte], "15:00");
    expect((await abrirComanda(db, { barbeariaId, agendamentoId: b.id })).totalCentavos).toBe(5000);
  });
});
