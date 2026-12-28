"use client";

// "Meus horários" com a agenda no servidor: entra com o telefone e um código no WhatsApp.
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { brl } from "@/data/vn";
import { perfil, quandoTexto } from "@/lib/agenda";
import { type Meus, apiCancelar, apiEntrar, apiMeus, apiPedirCodigo, apiSair } from "@/lib/api";

const campo = { minHeight: 54, borderRadius: 14, border: "1.5px solid var(--linha-forte)", background: "var(--papel)", color: "var(--ink)", padding: "0 16px", fontSize: 16 } as const;
const STATUS: Record<string, string> = { agendado: "Marcado", confirmado: "Confirmado", chegou: "Na barbearia", concluido: "Feito", faltou: "Faltou", cancelado: "Cancelado" };

export default function HorariosConta() {
  const [dados, setDados] = useState<Meus | null | "fora">(null);
  const [aba, setAba] = useState<"proximos" | "anteriores">("proximos");
  const [cancelando, setCancelando] = useState<Meus["horarios"][number] | null>(null);
  const carregar = useCallback(() => apiMeus().then(setDados).catch(() => setDados("fora")), []);
  useEffect(() => { carregar(); }, [carregar]);

  if (dados === null) return <p className="app-pad" style={{ color: "var(--mute)" }}>Carregando...</p>;
  if (dados === "fora") return <Entrar onEntrou={carregar} />;

  const agora = Date.now();
  const proximos = dados.horarios.filter((h) => h.status !== "cancelado" && new Date(h.inicio).getTime() >= agora).reverse();
  const anteriores = dados.horarios.filter((h) => new Date(h.inicio).getTime() < agora);
  const itens = aba === "proximos" ? proximos : anteriores;

  return (
    <div className="app-pad" style={{ display: "grid", gap: 16, alignContent: "start" }}>
      <h1 className="display app-h1" style={{ paddingTop: "env(safe-area-inset-top)" }}>Meus horários</h1>
      <div className="app-card" style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 8, textAlign: "center" }}>
        <div><strong className="display" style={{ fontSize: 26, display: "block" }}>{dados.ficha.visitas}</strong><span style={{ fontSize: 14, color: "var(--mute)" }}>visitas</span></div>
        <div><strong className="display" style={{ fontSize: 26, display: "block" }}>{dados.ficha.intervaloMedioDias ? `${dados.ficha.intervaloMedioDias}d` : "-"}</strong><span style={{ fontSize: 14, color: "var(--mute)" }}>entre cortes</span></div>
        <div><strong className="display" style={{ fontSize: 26, display: "block" }}>{brl(dados.ficha.gastoCentavos / 100)}</strong><span style={{ fontSize: 14, color: "var(--mute)" }}>na VN</span></div>
      </div>
      <div role="tablist" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", background: "var(--bg2)", border: "1px solid var(--line)", borderRadius: 16, padding: 4 }}>
        {(["proximos", "anteriores"] as const).map((k) => (
          <button key={k} role="tab" aria-selected={aba === k} onClick={() => setAba(k)} style={{ minHeight: 44, borderRadius: 12, border: 0, fontWeight: 700, background: aba === k ? "var(--tinta)" : "transparent", color: aba === k ? "var(--acao-texto)" : "var(--tinta-2)", transition: "all .25s" }}>
            {k === "proximos" ? "Próximos" : "Anteriores"}
          </button>
        ))}
      </div>
      {itens.length === 0 && (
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
                <p style={{ margin: "4px 0 0" }}>{a.servicos.map((s) => s.nome).join(" + ")}</p>
                <p style={{ margin: 0, fontSize: 14, color: "var(--mute)" }}>Com {a.barbeiro} · {brl(a.total / 100)}</p>
              </div>
              <span style={{ alignSelf: "flex-start", fontSize: 14, fontWeight: 700, padding: "4px 10px", borderRadius: 99, background: "var(--marca-suave)", color: "var(--tinta)", whiteSpace: "nowrap" }}>{STATUS[a.status] ?? a.status}</span>
            </div>
            <div style={{ display: "flex", gap: 8, marginTop: 14, flexWrap: "wrap" }}>
              {aba === "proximos"
                ? <button className="btn btn-o" style={{ minHeight: 40, padding: "0 14px", fontSize: 14 }} onClick={() => setCancelando(a)}>Cancelar</button>
                : <Link className="btn btn-y" style={{ minHeight: 40, padding: "0 14px", fontSize: 14 }} href={`/app/agendar?s=${a.servicos[0]?.slug ?? "corte"}&b=${a.barbeiroSlug}`}>Repetir</Link>}
            </div>
          </article>
        ))}
      </div>
      <button className="btn btn-o" onClick={() => apiSair().then(() => setDados("fora"))}>Sair desta conta</button>

      {cancelando && (
        <div role="dialog" aria-modal="true" aria-label="Cancelar horário" style={{ position: "fixed", inset: 0, zIndex: 60, display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
          <div onClick={() => setCancelando(null)} style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,.7)" }} />
          <div style={{ position: "relative", width: "100%", maxWidth: 480, background: "var(--superficie)", border: "1px solid var(--line)", borderRadius: "28px 28px 0 0", padding: "24px 20px calc(24px + env(safe-area-inset-bottom))", animation: "sheetIn .4s cubic-bezier(.16,1,.3,1)", display: "grid", gap: 12 }}>
            <p className="display" style={{ fontSize: 28, margin: 0 }}>Cancelar este horário?</p>
            <p style={{ margin: 0, color: "var(--mute)" }}>{cancelando.servicos.map((s) => s.nome).join(" + ")}, {quandoTexto(new Date(cancelando.inicio))}. A vaga fica livre para outra pessoa.</p>
            <button className="btn btn-y" onClick={() => apiCancelar(cancelando.id).then(() => { setCancelando(null); carregar(); })}>Cancelar horário</button>
            <button className="btn btn-o" onClick={() => setCancelando(null)}>Manter horário</button>
          </div>
        </div>
      )}
    </div>
  );
}

function Entrar({ onEntrou }: { onEntrou: () => void }) {
  const [tel, setTel] = useState("");
  const [codigo, setCodigo] = useState("");
  const [etapa, setEtapa] = useState<"tel" | "codigo">("tel");
  const [aviso, setAviso] = useState("");
  const [ocupado, setOcupado] = useState(false);
  useEffect(() => { setTel(perfil().telefone); }, []);

  async function enviar() {
    setOcupado(true);
    setAviso("");
    try {
      if (etapa === "tel") {
        const r = await apiPedirCodigo(tel);
        setEtapa("codigo");
        setAviso(r.demo ? `Demonstração: o código é ${r.demo}.` : "Mandamos um código no seu WhatsApp.");
      } else {
        await apiEntrar(tel, codigo);
        onEntrou();
      }
    } catch (e) {
      setAviso((e as Error).message);
    } finally {
      setOcupado(false);
    }
  }

  return (
    <div className="app-pad" style={{ display: "grid", gap: 14, alignContent: "start" }}>
      <h1 className="display app-h1" style={{ paddingTop: "env(safe-area-inset-top)" }}>Meus horários</h1>
      <div className="app-card" style={{ display: "grid", gap: 12 }}>
        <p style={{ margin: 0 }}>{etapa === "tel" ? "Entre com o seu WhatsApp para ver, remarcar e cancelar seus horários." : "Digite o código de 6 números."}</p>
        {etapa === "tel"
          ? <input aria-label="WhatsApp" type="tel" inputMode="tel" autoComplete="tel-national" value={tel} onChange={(e) => setTel(e.target.value)} placeholder="(31) 99999-9999" style={campo} />
          : <input aria-label="Código" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={codigo} onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ""))} placeholder="000000" style={{ ...campo, letterSpacing: 8, fontSize: 22, textAlign: "center" }} />}
        {aviso && <p role="status" style={{ margin: 0, color: "var(--mute)" }}>{aviso}</p>}
        <button className="btn btn-y" disabled={ocupado || (etapa === "tel" ? tel.replace(/\D/g, "").length < 10 : codigo.length !== 6)} onClick={enviar}>
          {ocupado ? "Aguarde..." : etapa === "tel" ? "Receber código" : "Entrar"}
        </button>
        {etapa === "codigo" && <button className="btn btn-o" onClick={() => { setEtapa("tel"); setCodigo(""); setAviso(""); }}>Trocar número</button>}
      </div>
    </div>
  );
}
