import { describe, expect, it } from "vitest";
import * as s from "../db/schema";
import { criarDbTeste } from "../test/db";
import { criarAgendamento } from "../agenda/agendamentos";
import { type ChamarModelo, responderMensagem } from "./assistente";

type Passo = { tool?: { name: string; input: Record<string, unknown> }; texto?: string; parada?: string };
function roteiro(passos: Passo[], vistos: unknown[][] = []): ChamarModelo {
  let i = 0;
  return async ({ messages }) => {
    vistos.push(messages.slice());
    const p = passos[i++];
    if (p.parada) return { stop_reason: p.parada as "refusal", content: [] };
    if (p.tool) return { stop_reason: "tool_use", content: [{ type: "tool_use", id: `t${i}`, name: p.tool.name, input: p.tool.input, caller: undefined } as never] };
    return { stop_reason: "end_turn", content: [{ type: "text", text: p.texto!, citations: null } as never] };
  };
}

describe("assistente no WhatsApp", () => {
  it("vê horários e marca de verdade na agenda", async () => {
    const { db, barbeariaId } = await criarDbTeste();
    const vistos: unknown[][] = [];
    const r = await responderMensagem(db, {
      barbeariaId, telefone: "+55 31 99999-0000", texto: "quero cortar segunda 10h com o Ale", agora: new Date("2027-01-01T12:00:00Z"),
      modelo: roteiro([
        { tool: { name: "ver_horarios", input: { dia: "2027-01-04", servicos: ["corte"], barbeiro: "ale" } } },
        { tool: { name: "marcar", input: { dia: "2027-01-04", hora: "10:00", servicos: ["corte"], barbeiro: "ale", nome: "Lucas" } } },
        { texto: "Fechado, Lucas! Segunda às 10h com o Ale." },
      ], vistos),
    });
    expect(r).toEqual({ resposta: "Fechado, Lucas! Segunda às 10h com o Ale.", acoes: ["marcou"] });
    const [a] = await db.select().from(s.agendamentos);
    expect(a).toMatchObject({ origem: "ia", inicio: new Date("2027-01-04T13:00:00Z") });
    expect(JSON.stringify(vistos[1])).toContain('horarios');
    expect(JSON.stringify(vistos[1])).toContain('10:00');
  });

  it("não mexe em horário de outro telefone", async () => {
    const { db, barbeariaId } = await criarDbTeste();
    const [corte] = await db.select().from(s.servicos);
    const outro = await criarAgendamento(db, { barbeariaId, servicoIds: [corte.id], profissionalId: null, dia: "2027-01-04", hora: "10:00", cliente: { nome: "Outro", telefone: "31988887777" }, origem: "site", agora: new Date("2027-01-01") });
    await responderMensagem(db, {
      barbeariaId, telefone: "31999990000", texto: "cancela", agora: new Date("2027-01-01T12:00:00Z"),
      modelo: roteiro([{ tool: { name: "cancelar", input: { id: outro.id } } }, { texto: "Não achei horário seu." }]),
    });
    expect((await db.select().from(s.agendamentos))[0].status).toBe("agendado");
  });

  it("se o modelo recusar, avisa que a equipe responde", async () => {
    const { db, barbeariaId } = await criarDbTeste();
    const r = await responderMensagem(db, { barbeariaId, telefone: "31999990000", texto: "oi", modelo: roteiro([{ parada: "refusal" }]) });
    expect(r.resposta).toContain("equipe");
  });
});
