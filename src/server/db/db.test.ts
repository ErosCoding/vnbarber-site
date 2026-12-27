import { describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import * as s from "./schema";
import { criarDbTeste } from "../test/db";
import { migrar } from "./migrar";

describe("banco", () => {
  it("seedVN cria os serviços e barbeiros da VN, e repetir não duplica", async () => {
    const { db, barbeariaId } = await criarDbTeste();
    expect((await db.select().from(s.servicos).where(eq(s.servicos.barbeariaId, barbeariaId))).length).toBe(17);
    expect((await db.select().from(s.profissionais)).length).toBe(4);
    await migrar(db);
    const { seedVN } = await import("./seed");
    expect((await seedVN(db)).barbeariaId).toBe(barbeariaId);
    expect((await db.select().from(s.barbearias)).length).toBe(1);
  });

  it("o banco barra dois horários sobrepostos do mesmo barbeiro, mas aceita se um foi cancelado", async () => {
    const { db, barbeariaId } = await criarDbTeste();
    const [p] = await db.select().from(s.profissionais).limit(1);
    const [c] = await db.insert(s.clientes).values({ barbeariaId, nome: "Lucas", telefone: "5531999990000" }).returning();
    const base = { barbeariaId, profissionalId: p.id, clienteId: c.id };
    await db.insert(s.agendamentos).values({ ...base, inicio: new Date("2027-01-04T13:00:00Z"), fim: new Date("2027-01-04T14:00:00Z") });
    await expect(db.insert(s.agendamentos).values({ ...base, inicio: new Date("2027-01-04T13:30:00Z"), fim: new Date("2027-01-04T14:10:00Z") }))
      .rejects.toMatchObject({ cause: { code: "23P01" } });
    await db.update(s.agendamentos).set({ status: "cancelado" });
    await db.insert(s.agendamentos).values({ ...base, inicio: new Date("2027-01-04T13:30:00Z"), fim: new Date("2027-01-04T14:10:00Z") });
  });
});
