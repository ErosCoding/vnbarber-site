import { describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import * as s from "../db/schema";
import { criarDbTeste } from "../test/db";
import { agendaDoDia, criarAgendamento } from "../agenda/agendamentos";
import { criarUsuario, entrarEquipe, filtroProfissional, lerTokenEquipe, tokenEquipe } from "./equipe";

describe("login da equipe", () => {
  it("senha errada não entra; certa entra e o token volta igual", async () => {
    const { db } = await criarDbTeste();
    expect(await entrarEquipe(db, "dono@vnbarber.demo", "errada")).toBeNull();
    const x = await entrarEquipe(db, " DONO@vnbarber.demo ", "vn-demo");
    expect(x?.papel).toBe("dono");
    expect(await lerTokenEquipe(await tokenEquipe(x!))).toEqual(x);
  });

  it("barbeiro só vê a própria coluna", async () => {
    const { db, barbeariaId } = await criarDbTeste();
    const [ale] = await db.select().from(s.profissionais).where(eq(s.profissionais.slug, "ale"));
    const corte = (await db.select().from(s.servicos).where(eq(s.servicos.slug, "corte")))[0].id;
    await criarUsuario(db, { barbeariaId, email: "ale@vn.demo", nome: "Ale", senha: "123456", papel: "barbeiro", profissionalId: ale.id });
    await criarAgendamento(db, { barbeariaId, servicoIds: [corte], profissionalId: null, dia: "2027-01-04", hora: "10:00", cliente: { nome: "A", telefone: "31999990001" }, origem: "painel", agora: new Date("2027-01-01") });
    const x = (await entrarEquipe(db, "ale@vn.demo", "123456"))!;
    const ag = await agendaDoDia(db, barbeariaId, "2027-01-04", filtroProfissional(x));
    expect(ag).toHaveLength(1);
    expect(ag[0].profissional.id).toBe(ale.id);
  });
});

describe("primeiro acesso do dono", () => {
  it("cria o dono só com e-mail e senha iguais aos do ambiente, e uma vez só", async () => {
    const { db } = await criarDbTeste();
    const { primeiroAcesso } = await import("./equipe");
    const env = { DONO_EMAIL: "Eros@Exemplo.com", DONO_SENHA: "senha-forte-1" };
    expect(await primeiroAcesso(db, "eros@exemplo.com", "errada-errada", env)).toBeNull();
    expect((await primeiroAcesso(db, " eros@exemplo.com ", "senha-forte-1", env))?.papel).toBe("dono");
    expect(await primeiroAcesso(db, "eros@exemplo.com", "senha-forte-1", env)).toBeNull();
    expect((await entrarEquipe(db, "eros@exemplo.com", "senha-forte-1"))?.papel).toBe("dono");
  });
});
