"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { BARBEIROS, SERVICOS, brl, waLink } from "@/data/vn";

type Ctx = { open: (servico?: string, barbeiro?: string) => void };
const BookingCtx = createContext<Ctx>({ open: () => {} });
export const useBooking = () => useContext(BookingCtx);

const SEM = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const MES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

function proximosDias(n: number) {
  const out: Date[] = [];
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  while (out.length < n) {
    if (d.getDay() !== 0) out.push(new Date(d));
    d.setDate(d.getDate() + 1);
  }
  return out;
}

function horarios(dia: Date) {
  const agora = new Date();
  const fim = dia.getDay() === 6 ? 17.5 : 19.5;
  const out: string[] = [];
  for (let h = 9; h <= fim; h += 0.5) {
    const hh = Math.floor(h);
    const mm = h % 1 ? 30 : 0;
    const t = new Date(dia);
    t.setHours(hh, mm, 0, 0);
    if (t.getTime() > agora.getTime() + 30 * 60 * 1000) out.push(`${hh}:${mm ? "30" : "00"}`);
  }
  return out;
}

const PASSOS = ["Serviço", "Barbeiro", "Dia e hora", "Confirmar"];

export function BookingProvider({ children }: { children: React.ReactNode }) {
  const [aberto, setAberto] = useState(false);
  const [passo, setPasso] = useState(0);
  const [sel, setSel] = useState<string[]>([]);
  const [barbeiro, setBarbeiro] = useState<string | null>(null);
  const [dia, setDia] = useState(0);
  const [hora, setHora] = useState<string | null>(null);
  const [nome, setNome] = useState("");
  const [dias, setDias] = useState<Date[]>([]);
  const fecharRef = useRef<HTMLButtonElement>(null);

  const open = useCallback((servico?: string, b?: string) => {
    setSel(servico ? [servico] : []);
    setBarbeiro(b ?? null);
    setHora(null);
    setDia(0);
    setDias(proximosDias(7));
    setPasso(servico ? (b ? 2 : 1) : 0);
    setAberto(true);
  }, []);

  useEffect(() => {
    if (!aberto) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    fecharRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setAberto(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [aberto]);

  const escolhidos = SERVICOS.filter((s) => sel.includes(s.id));
  const total = escolhidos.reduce((a, s) => a + s.preco, 0);
  const minutos = escolhidos.reduce((a, s) => a + s.min, 0);
  const nomeBarbeiro = barbeiro === "qualquer" ? "quem estiver livre" : BARBEIROS.find((b) => b.id === barbeiro)?.nome;
  const d = dias[dia];
  const quando = d && hora ? `${SEM[d.getDay()]}, ${d.getDate()} de ${MES[d.getMonth()]} às ${hora}` : "";
  const pode = [escolhidos.length > 0, !!barbeiro, !!hora, nome.trim().length > 1][passo];

  const mensagem =
    `Olá! Quero agendar na VN Barber:\n` +
    `• ${escolhidos.map((s) => s.nome).join(" + ")}\n` +
    `• Barbeiro: ${nomeBarbeiro}\n` +
    `• ${quando}\n` +
    `Meu nome é ${nome.trim()}. Pode confirmar?`;

  return (
    <BookingCtx.Provider value={{ open }}>
      {children}
      {aberto && (
        <div role="dialog" aria-modal="true" aria-label="Agendar horário" style={{ position: "fixed", inset: 0, zIndex: 100, display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
          <div onClick={() => setAberto(false)} style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,.72)", backdropFilter: "blur(6px)", animation: "fadeIn .3s ease" }} />
          <div style={{ position: "relative", width: "100%", maxWidth: 560, maxHeight: "92dvh", display: "flex", flexDirection: "column", background: "#111", border: "1px solid var(--line)", borderRadius: "28px 28px 0 0", animation: "sheetIn .45s cubic-bezier(.16,1,.3,1)", marginBottom: 0 }} className="sheet">
            <div style={{ padding: "18px 20px 12px", borderBottom: "1px solid var(--line)" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
                <div>
                  <p style={{ margin: 0, fontSize: 13, color: "var(--mute)" }}>Passo {passo + 1} de 4</p>
                  <p className="display" style={{ margin: 0, fontSize: 28 }}>{PASSOS[passo]}</p>
                </div>
                <button ref={fecharRef} aria-label="Fechar" onClick={() => setAberto(false)} style={{ width: 44, height: 44, borderRadius: 14, border: "1px solid var(--line)", background: "var(--bg2)", color: "var(--ink)", fontSize: 22 }}>×</button>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0,1fr))", gap: 6, marginTop: 12 }}>
                {PASSOS.map((p, i) => (
                  <span key={p} style={{ height: 4, borderRadius: 4, background: i <= passo ? "var(--y)" : "#2a2a2a", transition: "background .4s" }} />
                ))}
              </div>
            </div>

            <div key={passo} style={{ overflowY: "auto", padding: 20, animation: "stepIn .35s cubic-bezier(.16,1,.3,1)" }}>
              {passo === 0 && (
                <div style={{ display: "grid", gap: 10 }}>
                  {SERVICOS.map((s) => {
                    const on = sel.includes(s.id);
                    return (
                      <button key={s.id} aria-pressed={on} onClick={() => setSel(on ? sel.filter((x) => x !== s.id) : [...sel, s.id])}
                        style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, textAlign: "left", minHeight: 62, padding: "12px 16px", borderRadius: 16, border: on ? "1.5px solid var(--y)" : "1px solid var(--line)", background: on ? "#1e1804" : "var(--bg2)", color: "var(--ink)", transition: "all .2s" }}>
                        <span><strong style={{ display: "block" }}>{s.nome}</strong><span style={{ fontSize: 13, color: "var(--mute)" }}>{s.min} min</span></span>
                        <span style={{ display: "flex", alignItems: "center", gap: 12 }}>
                          <span style={{ fontWeight: 700, color: "var(--y)", whiteSpace: "nowrap" }}>{s.aPartir ? "a partir de " : ""}{brl(s.preco)}</span>
                          <span aria-hidden style={{ width: 24, height: 24, borderRadius: 99, border: "2px solid var(--y)", background: on ? "var(--y)" : "transparent", display: "grid", placeItems: "center", color: "#0b0b0b", fontSize: 14, fontWeight: 800 }}>{on ? "✓" : ""}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {passo === 1 && (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0,1fr))", gap: 12 }}>
                  {[{ id: "qualquer", nome: "Sem preferência" }, ...BARBEIROS].map((b) => {
                    const on = barbeiro === b.id;
                    return (
                      <button key={b.id} onClick={() => setBarbeiro(b.id)}
                        style={{ minHeight: 130, borderRadius: 18, border: on ? "2px solid var(--y)" : "1px solid var(--line)", background: on ? "#1e1804" : "var(--bg2)", color: "var(--ink)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 10, transition: "all .2s" }}>
                        <span className="display" style={{ width: 64, height: 64, borderRadius: 99, display: "grid", placeItems: "center", fontSize: 28, background: on ? "var(--y)" : "#e9e4d8", color: "#0b0b0b" }}>{b.id === "qualquer" ? "?" : b.nome[0]}</span>
                        <strong>{b.nome}</strong>
                      </button>
                    );
                  })}
                </div>
              )}

              {passo === 2 && (
                <div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0,1fr))", gap: 6, marginBottom: 18 }}>
                    {dias.map((x, i) => {
                      const on = i === dia;
                      return (
                        <button key={x.toDateString()} onClick={() => { setDia(i); setHora(null); }}
                          style={{ minHeight: 68, borderRadius: 14, border: 0, background: on ? "var(--y)" : "var(--bg2)", color: on ? "#0b0b0b" : "var(--ink)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", transition: "all .2s" }}>
                          <span style={{ fontSize: 12 }}>{SEM[x.getDay()]}</span>
                          <strong style={{ fontSize: 19 }}>{x.getDate()}</strong>
                        </button>
                      );
                    })}
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0,1fr))", gap: 8 }}>
                    {dias[dia] && horarios(dias[dia]).map((h) => {
                      const on = hora === h;
                      return (
                        <button key={h} onClick={() => setHora(h)}
                          style={{ minHeight: 46, borderRadius: 12, fontWeight: 600, border: on ? "0" : "1px solid var(--line)", background: on ? "var(--y)" : "var(--bg2)", color: on ? "#0b0b0b" : "var(--ink)", transition: "all .2s" }}>{h}</button>
                      );
                    })}
                  </div>
                  {dias[dia] && horarios(dias[dia]).length === 0 && <p style={{ color: "var(--mute)" }}>Hoje não há mais horários. Escolha outro dia.</p>}
                </div>
              )}

              {passo === 3 && (
                <div style={{ display: "grid", gap: 14 }}>
                  <div style={{ background: "var(--bg2)", border: "1px solid var(--line)", borderRadius: 18, padding: 18 }}>
                    <p style={{ margin: 0, fontWeight: 700 }}>{escolhidos.map((s) => s.nome).join(" + ")}</p>
                    <p style={{ margin: "4px 0 0", color: "var(--mute)" }}>Com {nomeBarbeiro} · {quando}</p>
                    <p className="display" style={{ margin: "10px 0 0", fontSize: 30, color: "var(--y)" }}>{brl(total)}</p>
                  </div>
                  <label htmlFor="bk-nome" style={{ fontWeight: 600 }}>Seu nome</label>
                  <input id="bk-nome" autoComplete="given-name" value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Como podemos te chamar?"
                    style={{ minHeight: 54, borderRadius: 14, border: "1px solid #3a3a3a", background: "var(--bg2)", color: "var(--ink)", padding: "0 16px", fontSize: 16 }} />
                  <p style={{ margin: 0, fontSize: 14, color: "var(--mute)" }}>A barbearia confirma o horário pelo WhatsApp.</p>
                </div>
              )}
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 20px calc(16px + env(safe-area-inset-bottom))", borderTop: "1px solid var(--line)", background: "#111" }}>
              {passo > 0 ? (
                <button onClick={() => setPasso(passo - 1)} style={{ minHeight: 52, padding: "0 18px", borderRadius: 14, border: "1px solid var(--line)", background: "transparent", color: "var(--ink)", fontWeight: 600 }}>Voltar</button>
              ) : (
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13, color: "var(--mute)" }}>{escolhidos.length} serviço{escolhidos.length === 1 ? "" : "s"} · {minutos} min</div>
                  <div className="display" style={{ fontSize: 22 }}>{brl(total)}</div>
                </div>
              )}
              {passo < 3 ? (
                <button disabled={!pode} onClick={() => setPasso(passo + 1)} className="btn btn-y" style={{ marginLeft: "auto", opacity: pode ? 1 : 0.35, borderRadius: 14 }}>Continuar</button>
              ) : (
                <a aria-disabled={!pode} href={pode ? waLink(mensagem) : undefined} target="_blank" rel="noopener noreferrer" className="btn btn-wa" style={{ marginLeft: "auto", opacity: pode ? 1 : 0.35, borderRadius: 14, pointerEvents: pode ? "auto" : "none" }}>Confirmar no WhatsApp</a>
              )}
            </div>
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
