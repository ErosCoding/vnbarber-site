import { beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import * as s from "../db/schema";
import type { Db } from "../db/tipos";
import { criarDbTeste } from "../test/db";
import { normalizarTelefone, fichaCliente } from "../clientes/clientes";
import { cancelarAgendamento, criarAgendamento, disponibilidade, mudarStatus, remarcarAgendamento } from "./agendamentos";

const agora = new Date("2027-01-03T12:00:00Z");
let db: Db, barbeariaId: string, corte: string, barba: string, ale: string;

beforeEach(async () => {
  ({ db, barbeariaId } = await criarDbTeste());
  const sv = await db.select().from(s.servicos);
  corte = sv.find((x) => x.slug === "corte")!.id;
  barba = sv.find((x) => x.slug === "barba")!.id;
  ale = (await db.select().from(s.profissionais).where(eq(s.profissionais.slug, "ale")))[0].id;
});

const pedido = (o: Partial<Parameters<typeof criarAgendamento>[1]> = {}) => ({
  barbeariaId, servicoIds: [corte], profissionalId: ale, dia: "2027-01-04", hora: "10:00",
  cliente: { nome: "Lucas", telefone: "(31) 99999-0000" }, origem: "site", agora, ...o,
});

describe("telefone", () => {
  it("máscara, +55 e sem o 9 viram o mesmo número", () => {
    expect(normalizarTelefone("(31) 99174-7547")).toBe("5531991747547");
    expect(normalizarTelefone("+55 31 991747547")).toBe("5531991747547");
    expect(normalizarTelefone("31 9174-7547")).toBe("5531991747547");
    expect(normalizarTelefone("553191747547")).toBe("5531991747547");
  });
});

describe("agendamentos", () => {
  it("dois pedidos ao mesmo tempo no mesmo horário: um grava, o outro recebe ocupado", async () => {
    const r = await Promise.allSettled([criarAgendamento(db, pedido()), criarAgendamento(db, pedido({ cliente: { nome: "Pedro", telefone: "31988887777" } }))]);
    expect(r.filter((x) => x.status === "fulfilled")).toHaveLength(1);
    const falha = r.find((x) => x.status === "rejected") as PromiseRejectedResult;
    expect(falha.reason.motivo).toBe("ocupado");
  });

  it("sem barbeiro escolhido, pega outro livre quando o primeiro está ocupado", async () => {
    await criarAgendamento(db, pedido());
    const b = await criarAgendamento(db, pedido({ profissionalId: null, cliente: { nome: "Pedro", telefone: "31988887777" } }));
    expect(b.profissionalId).not.toBe(ale);
  });

  it("recusa passado, domingo e serviço que passa do fechamento", async () => {
    await expect(criarAgendamento(db, pedido({ dia: "2027-01-02", hora: "10:00" }))).rejects.toMatchObject({ motivo: "passado" });
    await expect(criarAgendamento(db, pedido({ dia: "2027-01-10" }))).rejects.toMatchObject({ motivo: "fora_do_horario" });
    await expect(criarAgendamento(db, pedido({ dia: "2027-01-09", hora: "17:30", servicoIds: [corte, barba] }))).rejects.toMatchObject({ motivo: "fora_do_horario" });
  });

  it("mesmo telefone com máscara diferente vira o mesmo cliente", async () => {
    const a = await criarAgendamento(db, pedido());
    const b = await criarAgendamento(db, pedido({ hora: "15:00", cliente: { nome: "Lucas", telefone: "+55 31 999990000" } }));
    expect(a.clienteId).toBe(b.clienteId);
  });

  it("cancelar libera o horário e remarcar muda o horário", async () => {
    const a = await criarAgendamento(db, pedido());
    const antes = (await disponibilidade(db, { barbeariaId, dia: "2027-01-04", servicoIds: [corte], profissionalId: ale, agora }))[0].horarios;
    expect(antes).not.toContain("10:00");
    const r = await remarcarAgendamento(db, { id: a.id, dia: "2027-01-05", hora: "11:00", agora });
    expect(r.inicio.toISOString()).toBe("2027-01-05T14:00:00.000Z");
    await cancelarAgendamento(db, a.id);
    const depois = (await disponibilidade(db, { barbeariaId, dia: "2027-01-05", servicoIds: [corte], profissionalId: ale, agora }))[0].horarios;
    expect(depois).toContain("11:00");
  });

  it("ficha soma só atendimentos concluídos e acha o barbeiro preferido", async () => {
    const a = await criarAgendamento(db, pedido());
    const b = await criarAgendamento(db, pedido({ dia: "2027-01-25", servicoIds: [corte, barba] }));
    await criarAgendamento(db, pedido({ dia: "2027-02-01" }));
    await mudarStatus(db, barbeariaId, a.id, "concluido");
    await mudarStatus(db, barbeariaId, b.id, "concluido");
    const f = await fichaCliente(db, a.clienteId);
    expect(f).toMatchObject({ visitas: 2, gastoCentavos: 5000 + 9000, intervaloMedioDias: 21, profissionalPreferido: ale });
  });
});
