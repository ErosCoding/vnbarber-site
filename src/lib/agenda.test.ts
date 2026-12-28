import { describe, expect, it } from "vitest";
import { mensagemAgendar } from "./agenda";

describe("mensagemAgendar", () => {
  it("leva serviço, valor, barbeiro, dia, horário e nome", () => {
    const inicio = new Date(2027, 0, 9, 10, 30).toISOString(); // sábado, 9 de janeiro de 2027
    const m = mensagemAgendar({ servicos: ["corte-barba"], barbeiro: "mikael", inicio, nome: " Eros ", minutos: 60, total: 90 });
    expect(m).toContain("Serviço: Corte e barba");
    expect(m).toMatch(/Valor: R\$\s90 \(1h\)/);
    expect(m).toContain("Barbeiro: Mikael");
    expect(m).toContain("Dia: sábado, 9 de janeiro");
    expect(m).toContain("Horário: 10:30");
    expect(m).toContain("Nome: Eros");
  });
  it("diz quem estiver livre quando não há preferência", () => {
    const m = mensagemAgendar({ servicos: ["corte"], barbeiro: "qualquer", inicio: new Date(2027, 0, 8, 9, 0).toISOString(), nome: "Ana", minutos: 40, total: 50 });
    expect(m).toContain("Barbeiro: quem estiver livre");
    expect(m).toContain("Horário: 9:00");
  });
});
