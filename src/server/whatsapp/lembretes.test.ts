import { describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import * as s from "../db/schema";
import { criarDbTeste } from "../test/db";
import { cancelarAgendamento, criarAgendamento } from "../agenda/agendamentos";
import { provedorSimulado } from "./provedor";
import { enviarLembretes } from "./lembretes";

describe("lembretes", () => {
  it("rodar duas vezes manda um lembrete só; cancelado não recebe", async () => {
    const { db, barbeariaId } = await criarDbTeste();
    const corte = (await db.select().from(s.servicos).where(eq(s.servicos.slug, "corte")))[0].id;
    const base = { barbeariaId, servicoIds: [corte], profissionalId: null, dia: "2027-01-04", origem: "site", agora: new Date("2027-01-01") };
    await criarAgendamento(db, { ...base, hora: "10:00", cliente: { nome: "Lucas Silva", telefone: "31999990000" } });
    const b = await criarAgendamento(db, { ...base, hora: "10:30", cliente: { nome: "Pedro", telefone: "31988880000" } });
    await criarAgendamento(db, { ...base, hora: "15:00", cliente: { nome: "Ana", telefone: "31977770000" } });
    await cancelarAgendamento(db, b.id);
    const agora = new Date("2027-01-04T11:30:00Z"); // 08:30 em BH
    expect(await enviarLembretes(db, agora, provedorSimulado)).toBe(1);
    expect(await enviarLembretes(db, agora, provedorSimulado)).toBe(0);
    const [m] = await db.select().from(s.mensagens);
    expect(m.texto).toContain("Lucas, passando para lembrar: hoje às 10:00");
  });
});
