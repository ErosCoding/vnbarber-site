"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import BookingFlow from "./BookingFlow";
import { AGENDA_URL } from "@/data/vn";

type Ctx = { open: (servico?: string, barbeiro?: string) => void };
const BookingCtx = createContext<Ctx>({ open: () => {} });
export const useBooking = () => useContext(BookingCtx);

export function BookingProvider({ children }: { children: React.ReactNode }) {
  const [estado, setEstado] = useState<{ servico?: string; barbeiro?: string; n: number } | null>(null);
  const fecharRef = useRef<HTMLButtonElement>(null);
  const open = useCallback((servico?: string, barbeiro?: string) => {
    if (AGENDA_URL) {
      window.open(AGENDA_URL, "_blank", "noopener");
      return;
    }
    setEstado({ servico, barbeiro, n: Date.now() });
  }, []);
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

  return (
    <BookingCtx.Provider value={{ open }}>
      {children}
      {estado && (
        <div role="dialog" aria-modal="true" aria-label="Agendar horário" style={{ position: "fixed", inset: 0, zIndex: 100, display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
          <div onClick={fechar} style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,.72)", backdropFilter: "blur(6px)", animation: "fadeIn .3s ease" }} />
          <div className="sheet" style={{ position: "relative", width: "100%", maxWidth: 560, maxHeight: "92dvh", display: "flex", flexDirection: "column", background: "#111", border: "1px solid var(--line)", borderRadius: "28px 28px 0 0", animation: "sheetIn .45s cubic-bezier(.16,1,.3,1)" }}>
            <BookingFlow key={estado.n} servico={estado.servico} barbeiro={estado.barbeiro} origem="site" onClose={fechar} fecharRef={fecharRef} />
          </div>
        </div>
      )}
    </BookingCtx.Provider>
  );
}

export function BookButton({ children, className = "btn btn-y", servico, barbeiro, style }: { children: React.ReactNode; className?: string; servico?: string; barbeiro?: string; style?: React.CSSProperties }) {
  const { open } = useBooking();
  return (
    <button type="button" className={className} style={style} onClick={() => open(servico, barbeiro)}>
      {children}
    </button>
  );
}
