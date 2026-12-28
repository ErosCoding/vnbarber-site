"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import BookingFlow from "./BookingFlow";
import { AGENDA_URL } from "@/data/vn";

// O cartão de horário: o que a pessoa já escolheu na página (serviços e barbeiro).
// A tabela de preços e a parede do time escrevem nele; o topo e a barra de baixo mostram;
// o agendamento abre já com ele preenchido.
export type Rascunho = { servicos: string[]; barbeiro: string | null };

type Ctx = {
  open: (servico?: string, barbeiro?: string) => void;
  abrirCartao: () => void;
  rascunho: Rascunho;
  alternarServico: (id: string) => void;
  escolherBarbeiro: (id: string | null) => void;
};
const BookingCtx = createContext<Ctx>({ open: () => {}, abrirCartao: () => {}, rascunho: { servicos: [], barbeiro: null }, alternarServico: () => {}, escolherBarbeiro: () => {} });
export const useBooking = () => useContext(BookingCtx);

export function BookingProvider({ children }: { children: React.ReactNode }) {
  const [estado, setEstado] = useState<{ servicos: string[]; barbeiro?: string; n: number } | null>(null);
  const [rascunho, setRascunho] = useState<Rascunho>({ servicos: [], barbeiro: null });
  const fecharRef = useRef<HTMLButtonElement>(null);

  const abrir = useCallback((servicos: string[], barbeiro?: string) => {
    if (AGENDA_URL) {
      window.open(AGENDA_URL, "_blank", "noopener");
      return;
    }
    setEstado({ servicos, barbeiro, n: Date.now() });
  }, []);
  const open = useCallback((servico?: string, barbeiro?: string) => abrir(servico ? [servico] : [], barbeiro), [abrir]);
  const abrirCartao = useCallback(() => abrir(rascunho.servicos, rascunho.barbeiro ?? undefined), [abrir, rascunho]);
  const alternarServico = useCallback((id: string) => setRascunho((r) => ({ ...r, servicos: r.servicos.includes(id) ? r.servicos.filter((s) => s !== id) : [...r.servicos, id] })), []);
  const escolherBarbeiro = useCallback((id: string | null) => setRascunho((r) => ({ ...r, barbeiro: r.barbeiro === id ? null : id })), []);
  const fechar = useCallback(() => setEstado(null), []);

  useEffect(() => {
    if (!estado) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    fecharRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && fechar();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [estado, fechar]);

  const valor = useMemo(() => ({ open, abrirCartao, rascunho, alternarServico, escolherBarbeiro }), [open, abrirCartao, rascunho, alternarServico, escolherBarbeiro]);

  return (
    <BookingCtx.Provider value={valor}>
      {children}
      {estado && (
        <div role="dialog" aria-modal="true" aria-label="Agendar horário" style={{ position: "fixed", inset: 0, zIndex: 100, display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
          <div onClick={fechar} style={{ position: "absolute", inset: 0, background: "rgb(23 21 15 / .55)", animation: "fadeIn .3s ease" }} />
          <div className="gaveta">
            <BookingFlow key={estado.n} servicos={estado.servicos} barbeiro={estado.barbeiro} origem="site" onClose={fechar} fecharRef={fecharRef} />
          </div>
        </div>
      )}
    </BookingCtx.Provider>
  );
}

type BotaoProps = { children: React.ReactNode; className?: string; servico?: string; barbeiro?: string; style?: React.CSSProperties; cartao?: boolean } & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "onClick" | "children" | "className" | "style">;

export function BookButton({ children, className = "btn btn-acao", servico, barbeiro, style, cartao, ...rest }: BotaoProps) {
  const { open, abrirCartao } = useBooking();
  return (
    <button type="button" className={className} style={style} onClick={() => (cartao ? abrirCartao() : open(servico, barbeiro))} {...rest}>
      {children}
    </button>
  );
}
