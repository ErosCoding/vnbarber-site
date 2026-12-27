import { diaUtil, hhmm, localParaUtc, minutos } from "./tempo";

export type Janela = { abre: string; fecha: string };
export type Intervalo = { inicio: Date; fim: Date };

// Horários em que dá para começar um atendimento de `duracaoMin` sem bater em nada ocupado.
export function horariosLivres(p: {
  dia: string;
  duracaoMin: number;
  janelas: Janela[];
  ocupados: Intervalo[];
  agora: Date;
  passoMin?: number;
  antecedenciaMin?: number;
}): string[] {
  const passo = p.passoMin ?? 30;
  if (!diaUtil(p.dia) || p.duracaoMin <= 0) return [];
  const limite = p.agora.getTime() + (p.antecedenciaMin ?? 30) * 60_000;
  const out: string[] = [];
  for (const j of p.janelas) {
    for (let m = minutos(j.abre); m + p.duracaoMin <= minutos(j.fecha); m += passo) {
      const inicio = localParaUtc(p.dia, hhmm(m)).getTime();
      const fim = inicio + p.duracaoMin * 60_000;
      if (inicio < limite) continue;
      if (p.ocupados.some((o) => inicio < o.fim.getTime() && fim > o.inicio.getTime())) continue;
      out.push(hhmm(m));
    }
  }
  return out;
}
