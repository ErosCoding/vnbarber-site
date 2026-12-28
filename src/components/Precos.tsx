"use client";

import { useBooking } from "./Booking";
import { SERVICOS, brl, type Servico } from "@/data/vn";

const GRUPOS: { titulo: string; ids: string[]; combo?: boolean }[] = [
  { titulo: "Os combos", ids: ["corte-barba", "corte", "completo"], combo: true },
  { titulo: "Barba e acabamento", ids: ["barba", "barboterapia", "acabamento", "cavanhaque", "sobrancelha"] },
  { titulo: "Cuidados", ids: ["limpeza", "nariz", "camuflagem", "tintura"] },
  { titulo: "Química e prótese", ids: ["selagem", "redutor", "luzes", "protese-manut", "protese"] },
];
const dur = (m: number) => (m >= 60 ? `${m / 60}h` : `${m} min`);

function Linha({ s, combo, on, alternar }: { s: Servico; combo?: boolean; on: boolean; alternar: () => void }) {
  return (
    <li>
      <button type="button" className={`item ${combo ? "item--combo" : ""}`} aria-pressed={on} onClick={alternar}>
        <span className="item__nome">
          <strong>{s.nome}</strong>
          {s.id === "corte-barba" && <span className="item__selo">O mais pedido</span>}
          <em>{dur(s.min)}</em>
        </span>
        <span className="item__preco">{s.aPartir && <small>a partir de</small>}{brl(s.preco)}</span>
        <span className="item__marca" aria-hidden>
          {on ? (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
          ) : (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
          )}
        </span>
        <span className="so-leitor">{on ? "no seu cartão, toque para tirar" : "toque para pôr no seu cartão"}</span>
      </button>
    </li>
  );
}

// A tabela de preços da parede. Tocar num serviço escreve no cartão de horário.
export default function Precos() {
  const { rascunho, alternarServico } = useBooking();
  return (
    <div>
      {GRUPOS.map((g) => (
        <div key={g.titulo} className="grupo">
          <h3>{g.titulo}</h3>
          <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
            {g.ids.map((id) => {
              const s = SERVICOS.find((x) => x.id === id)!;
              return <Linha key={id} s={s} combo={g.combo} on={rascunho.servicos.includes(id)} alternar={() => alternarServico(id)} />;
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}
