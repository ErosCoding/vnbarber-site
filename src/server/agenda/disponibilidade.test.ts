import { describe, expect, it } from "vitest";
import { horariosLivres } from "./disponibilidade";
import { ehFeriado, localParaUtc } from "./tempo";

const semana = [{ abre: "09:00", fecha: "20:00" }];
const sabado = [{ abre: "09:00", fecha: "18:00" }];
const antes = new Date("2027-01-01T00:00:00Z");

describe("horariosLivres", () => {
  it("sábado fecha 18:00: serviço de 60 min não oferece 17:30, mas oferece 17:00", () => {
    const h = horariosLivres({ dia: "2027-01-09", duracaoMin: 60, janelas: sabado, ocupados: [], agora: antes });
    expect(h.at(-1)).toBe("17:00");
    expect(h[0]).toBe("09:00");
  });

  it("ocupado 10:00 a 11:00 tira 09:30, 10:00 e 10:30 para serviço de 40 min", () => {
    const ocupados = [{ inicio: localParaUtc("2027-01-04", "10:00"), fim: localParaUtc("2027-01-04", "11:00") }];
    const h = horariosLivres({ dia: "2027-01-04", duracaoMin: 40, janelas: semana, ocupados, agora: antes });
    expect(h).toContain("09:00");
    expect(h).not.toContain("09:30");
    expect(h).not.toContain("10:00");
    expect(h).not.toContain("10:30");
    expect(h).toContain("11:00");
  });

  it("hoje esconde o que começa antes de agora + 30 min", () => {
    const agora = localParaUtc("2027-01-04", "14:10");
    const h = horariosLivres({ dia: "2027-01-04", duracaoMin: 40, janelas: semana, ocupados: [], agora });
    expect(h[0]).toBe("15:00");
  });

  it("domingo e feriado não têm horário", () => {
    expect(horariosLivres({ dia: "2027-01-03", duracaoMin: 40, janelas: semana, ocupados: [], agora: antes })).toEqual([]);
    expect(horariosLivres({ dia: "2026-12-25", duracaoMin: 40, janelas: semana, ocupados: [], agora: new Date("2026-12-01T00:00:00Z") })).toEqual([]);
    expect(ehFeriado("2027-02-08")).toBe(true); // segunda de carnaval 2027
  });

  it("intervalo de almoço vira duas janelas", () => {
    const h = horariosLivres({ dia: "2027-01-04", duracaoMin: 60, janelas: [{ abre: "09:00", fecha: "12:00" }, { abre: "13:00", fecha: "20:00" }], ocupados: [], agora: antes });
    expect(h).toContain("11:00");
    expect(h).not.toContain("11:30");
    expect(h).not.toContain("12:00");
    expect(h).toContain("13:00");
  });
});
