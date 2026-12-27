import { describe, expect, it } from "vitest";
import { criarDbTeste } from "../test/db";
import { provedorSimulado } from "../whatsapp/provedor";
import { entrarComCodigo, lerTokenCliente, pedirCodigo, tokenCliente } from "./cliente";

describe("login do cliente por código", () => {
  it("código certo entra; errado 3 vezes bloqueia", async () => {
    const { db, barbeariaId } = await criarDbTeste();
    const { codigo } = await pedirCodigo(db, barbeariaId, "(31) 99999-0000", provedorSimulado);
    const errado = codigo === "000000" ? "111111" : "000000";
    await expect(entrarComCodigo(db, barbeariaId, "31999990000", errado)).rejects.toThrow("Código errado.");
    const c = await entrarComCodigo(db, barbeariaId, "+55 31 99999-0000", codigo);
    expect(c.telefone).toBe("5531999990000");
    const t = await lerTokenCliente(await tokenCliente(c.id, barbeariaId));
    expect(t?.clienteId).toBe(c.id);

    const n = await pedirCodigo(db, barbeariaId, "31999990000", provedorSimulado);
    for (let i = 0; i < 3; i++) await entrarComCodigo(db, barbeariaId, "31999990000", "999999").catch(() => {});
    await expect(entrarComCodigo(db, barbeariaId, "31999990000", n.codigo)).rejects.toThrow("bloqueado");
  });

  it("limita 3 códigos a cada 10 minutos", async () => {
    const { db, barbeariaId } = await criarDbTeste();
    for (let i = 0; i < 3; i++) await pedirCodigo(db, barbeariaId, "31999990000", provedorSimulado);
    await expect(pedirCodigo(db, barbeariaId, "31999990000", provedorSimulado)).rejects.toThrow("Muitos pedidos");
  });
});
