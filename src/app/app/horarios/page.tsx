"use client";

import Link from "next/link";
import { useState } from "react";
import { baixarIcs } from "@/components/BookingFlow";
import { useAgenda } from "@/components/useAgenda";
import { AGENDA_NOME, AGENDA_URL, brl } from "@/data/vn";
import HorariosConta from "@/components/HorariosConta";
import { API_LIGADA } from "@/lib/api";
import { type Agendamento, cancelar, linkWhats, mensagemCancelar, nomeBarbeiro, nomeServicos, quandoTexto, resumo } from "@/lib/agenda";

export default function Horarios() {
  if (API_LIGADA && !AGENDA_URL) return <HorariosConta />;
  return <HorariosLocal />;
}

function HorariosLocal() {
  const { lista } = useAgenda();
  const [aba, setAba] = useState<"proximos" | "anteriores">("proximos");
  const [cancelando, setCancelando] = useState<Agendamento | null>(null);
  const r = lista ? resumo(lista) : null;
  const itens = r ? (aba === "proximos" ? r.proximos : [...r.passados].reverse()) : [];

  return (
    <div className="app-pad" style={{ display: "grid", gap: 16, alignContent: "start" }}>
      <h1 className="display app-h1" style={{ paddingTop: "env(safe-area-inset-top)" }}>Meus horários</h1>
      <div role="tablist" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", background: "var(--bg2)", border: "1px solid var(--line)", borderRadius: 16, padding: 4 }}>
        {(["proximos", "anteriores"] as const).map((k) => (
          <button key={k} role="tab" aria-selected={aba === k} onClick={() => setAba(k)} style={{ minHeight: 44, borderRadius: 12, border: 0, fontWeight: 700, background: aba === k ? "var(--tinta)" : "transparent", color: aba === k ? "var(--acao-texto)" : "var(--tinta-2)", transition: "all .25s" }}>
            {k === "proximos" ? "Próximos" : "Anteriores"}
          </button>
        ))}
      </div>

      {AGENDA_URL && (
        <a className="app-card" href={AGENDA_URL} target="_blank" rel="noopener noreferrer" style={{ textDecoration: "none", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
          <span><strong style={{ display: "block" }}>Seus horários ficam na {AGENDA_NOME}</strong><span style={{ fontSize: 14, color: "var(--mute)" }}>Lá você vê, remarca e cancela.</span></span>
          <span className="btn btn-y" style={{ minHeight: 42, padding: "0 16px", fontSize: 14 }}>Abrir</span>
        </a>
      )}

      {!AGENDA_URL && r && itens.length === 0 && (
        <div className="app-card" style={{ textAlign: "center", padding: 28 }}>
          <p style={{ margin: "0 0 14px", color: "var(--mute)" }}>{aba === "proximos" ? "Nenhum horário marcado." : "Seus cortes aparecem aqui depois da visita."}</p>
          <Link href="/app/agendar" className="btn btn-y">Agendar agora</Link>
        </div>
      )}

      <div className="app-list app-stagger" key={aba}>
        {itens.map((a) => (
          <article key={a.id} className="app-card">
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
              <div>
                <p className="display" style={{ fontSize: 24, margin: 0 }}>{quandoTexto(new Date(a.inicio))}</p>
                <p style={{ margin: "4px 0 0" }}>{nomeServicos(a.servicos)}</p>
                <p style={{ margin: 0, fontSize: 14, color: "var(--mute)" }}>Com {nomeBarbeiro(a.barbeiro)} · {brl(a.total)}</p>
              </div>
              {aba === "proximos" && <span style={{ alignSelf: "flex-start", fontSize: 14, fontWeight: 700, padding: "4px 10px", borderRadius: 99, background: "var(--marca-suave)", color: "var(--tinta)", whiteSpace: "nowrap" }}>A confirmar</span>}
            </div>
            <div style={{ display: "flex", gap: 8, marginTop: 14, flexWrap: "wrap" }}>
              {aba === "proximos" ? (
                <>
                  <button className="btn btn-o" style={{ minHeight: 40, padding: "0 14px", fontSize: 14 }} onClick={() => baixarIcs(a)}>Salvar na agenda</button>
                  <button className="btn btn-o" style={{ minHeight: 40, padding: "0 14px", fontSize: 14 }} onClick={() => setCancelando(a)}>Cancelar</button>
                </>
              ) : (
                <Link className="btn btn-y" style={{ minHeight: 40, padding: "0 14px", fontSize: 14 }} href={`/app/agendar?s=${a.servicos[0]}${a.barbeiro !== "qualquer" ? `&b=${a.barbeiro}` : ""}`}>Repetir</Link>
              )}
            </div>
          </article>
        ))}
      </div>

      {cancelando && (
        <div role="dialog" aria-modal="true" aria-label="Cancelar horário" style={{ position: "fixed", inset: 0, zIndex: 60, display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
          <div onClick={() => setCancelando(null)} style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,.7)", animation: "fadeIn .25s" }} />
          <div style={{ position: "relative", width: "100%", maxWidth: 480, background: "var(--superficie)", border: "1px solid var(--line)", borderRadius: "28px 28px 0 0", padding: "24px 20px calc(24px + env(safe-area-inset-bottom))", animation: "sheetIn .4s cubic-bezier(.16,1,.3,1)", display: "grid", gap: 12 }}>
            <p className="display" style={{ fontSize: 28, margin: 0 }}>Cancelar este horário?</p>
            <p style={{ margin: 0, color: "var(--mute)" }}>{nomeServicos(cancelando.servicos)}, {quandoTexto(new Date(cancelando.inicio))}. Avise a barbearia pelo WhatsApp para liberar a vaga.</p>
            <a className="btn btn-wa" href={linkWhats(mensagemCancelar(cancelando))} target="_blank" rel="noopener noreferrer" onClick={() => { cancelar(cancelando.id); setCancelando(null); }}>Cancelar e avisar no WhatsApp</a>
            <button className="btn btn-o" onClick={() => setCancelando(null)}>Manter horário</button>
          </div>
        </div>
      )}
    </div>
  );
}
