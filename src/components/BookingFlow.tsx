"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { BARBEIROS, SERVICOS, brl } from "@/data/vn";
import { type Agendamento, SEM, horarios, ics, linkWhats, mensagemAgendar, nomeBarbeiro, perfil, proximosDias, quandoTexto, salvar, salvarPerfil } from "@/lib/agenda";
import { API_LIGADA, PIX_LIGADO, apiAgendar, apiHorarios, diaIso } from "@/lib/api";
import { InstallButton } from "./Install";

const PASSOS = ["Serviço", "Barbeiro", "Dia e hora", "Confirmar"];

export function baixarIcs(a: Agendamento) {
  const url = URL.createObjectURL(new Blob([ics(a)], { type: "text/calendar" }));
  const el = document.createElement("a");
  el.href = url;
  el.download = "vn-barber.ics";
  el.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

type Props = {
  servico?: string;
  servicos?: string[];
  barbeiro?: string;
  origem: "site" | "app";
  onClose?: () => void;
  fecharRef?: React.Ref<HTMLButtonElement>;
};

export default function BookingFlow({ servico, servicos, barbeiro: b0, origem, onClose, fecharRef }: Props) {
  const ini = servicos?.length ? servicos : servico ? [servico] : [];
  const [passo, setPasso] = useState(ini.length ? (b0 ? 2 : 1) : b0 ? 0 : 0);
  const [sel, setSel] = useState<string[]>(ini);
  const [barbeiro, setBarbeiro] = useState<string | null>(b0 ?? null);
  const [dia, setDia] = useState(0);
  const [hora, setHora] = useState<string | null>(null);
  const [nome, setNome] = useState("");
  const [pag, setPag] = useState<"local" | "pix">("local");
  const [dias, setDias] = useState<Date[]>([]);
  const [feito, setFeito] = useState<(Agendamento & { pixLink?: string }) | null>(null);
  const [tel, setTel] = useState("");
  const [cpf, setCpf] = useState("");
  const [horasApi, setHorasApi] = useState<string[] | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const corpo = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setDias(proximosDias(7));
    setNome(perfil().nome);
    setTel(perfil().telefone);
  }, []);
  useEffect(() => { corpo.current?.scrollTo({ top: 0 }); }, [passo]);

  const escolhidos = SERVICOS.filter((s) => sel.includes(s.id));
  const total = escolhidos.reduce((a, s) => a + s.preco, 0);
  const minutos = escolhidos.reduce((a, s) => a + s.min, 0);
  const d = dias[dia];
  const inicio = useMemo(() => {
    if (!d || !hora) return null;
    const [h, m] = hora.split(":").map(Number);
    const t = new Date(d);
    t.setHours(h, m, 0, 0);
    return t;
  }, [d, hora]);
  const telOk = tel.replace(/\D/g, "").length >= 10;
  const pode = [escolhidos.length > 0, !!barbeiro, !!hora, nome.trim().length > 1 && (!API_LIGADA || telOk) && (pag !== "pix" || cpf.replace(/\D/g, "").length === 11) && !enviando][passo];
  const chaveHoras = API_LIGADA && d && barbeiro ? `${diaIso(d)}|${sel.join(",")}|${barbeiro}` : "";
  useEffect(() => {
    if (!chaveHoras) return;
    const [di, sv, b] = chaveHoras.split("|");
    let vivo = true;
    setHorasApi(null);
    apiHorarios(di, sv.split(","), b).then((h) => vivo && setHorasApi(h)).catch(() => vivo && setHorasApi([]));
    return () => { vivo = false; };
  }, [chaveHoras]);
  const horas = API_LIGADA ? horasApi ?? [] : d ? horarios(d) : [];

  async function confirmar() {
    if (!inicio || !barbeiro || !d || !hora) return;
    if (!API_LIGADA) {
      const a = salvar({ servicos: sel, barbeiro, inicio: inicio.toISOString(), minutos, total, nome: nome.trim(), pagamento: pag, origem });
      salvarPerfil({ nome: nome.trim(), telefone: tel });
      window.open(linkWhats(mensagemAgendar(a)), "_blank", "noopener,noreferrer");
      setFeito(a);
      return;
    }
    setEnviando(true);
    setErro("");
    try {
      const r = await apiAgendar({ servicos: sel, barbeiro, dia: diaIso(d), hora, nome: nome.trim(), telefone: tel, origem, pagamento: pag, cpf: pag === "pix" ? cpf.replace(/\D/g, "") : undefined });
      salvarPerfil({ nome: nome.trim(), telefone: tel });
      const a = salvar({ servicos: sel, barbeiro, inicio: r.inicio, minutos, total, nome: nome.trim(), pagamento: pag, origem });
      setFeito({ ...a, pixLink: r.pix?.link });
    } catch (e) {
      const x = e as Error & { motivo?: string };
      setErro(x.message);
      if (x.motivo === "ocupado" || x.motivo === "passado") { setHora(null); setPasso(2); setHorasApi(null); apiHorarios(diaIso(d), sel, barbeiro).then(setHorasApi); }
    } finally {
      setEnviando(false);
    }
  }

  if (feito) {
    return (
      <div style={{ display: "flex", flexDirection: "column", minHeight: 0, flex: 1 }}>
        <Topo titulo="Quase lá" sub="Último passo" onClose={onClose} fecharRef={fecharRef} progresso={4} />
        <div style={{ overflowY: "auto", padding: 20, display: "grid", gap: 16, animation: "stepIn .35s cubic-bezier(.16,1,.3,1)" }}>
          <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
            <span aria-hidden style={{ flex: "none", width: 56, height: 56, borderRadius: 99, background: "var(--ok)", display: "grid", placeItems: "center", color: "#fff", fontSize: 28, fontWeight: 800, animation: "pop .5s cubic-bezier(.34,1.56,.64,1)" }}><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 12.5l4.5 4.5L19 7.5" /></svg></span>
            <p style={{ margin: 0 }}>{API_LIGADA ? "Horário confirmado! A confirmação chega no seu WhatsApp." : "Abrimos o WhatsApp da VN com a mensagem pronta: serviço, barbeiro, dia e horário. É só enviar para a barbearia confirmar."}</p>
          </div>
          <div style={{ background: "var(--bg2)", border: "1px solid var(--line)", borderRadius: 18, padding: 18 }}>
            <p style={{ margin: 0, fontWeight: 700 }}>{escolhidos.map((s) => s.nome).join(" + ")}</p>
            <p style={{ margin: "4px 0 0", color: "var(--mute)" }}>Com {nomeBarbeiro(feito.barbeiro)} · {quandoTexto(new Date(feito.inicio))}</p>
          </div>
          {feito.pixLink && <a href={feito.pixLink} target="_blank" rel="noopener noreferrer" className="btn btn-y" style={{ width: "100%" }}>Pagar o sinal no Pix</a>}
          {!API_LIGADA && <a href={linkWhats(mensagemAgendar(feito))} target="_blank" rel="noopener noreferrer" className="btn btn-wa" style={{ width: "100%" }}>Abrir o WhatsApp de novo</a>}
          <button type="button" className="btn btn-o" style={{ width: "100%" }} onClick={() => baixarIcs(feito)}>Salvar na agenda do celular</button>
          {origem === "site" ? (
            <div style={{ borderTop: "1px solid var(--line)", paddingTop: 16, display: "grid", gap: 10 }}>
              <p style={{ margin: 0, fontWeight: 700 }}>Tenha a VN no celular</p>
              <p style={{ margin: 0, color: "var(--mute)", fontSize: 15 }}>Veja e remarque seus horários com um toque, sem baixar nada da loja.</p>
              <InstallButton className="btn btn-y" style={{ width: "100%" }} label="Instalar o app da VN" />
            </div>
          ) : (
            <a href="/app/horarios" className="btn btn-y" style={{ width: "100%" }}>Ver meus horários</a>
          )}
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", minHeight: 0, flex: 1 }}>
      <Topo titulo={PASSOS[passo]} sub={`Passo ${passo + 1} de 4`} onClose={onClose} fecharRef={fecharRef} progresso={passo} />

      <div ref={corpo} key={passo} style={{ overflowY: "auto", padding: 20, flex: 1, animation: "stepIn .35s cubic-bezier(.16,1,.3,1)" }}>
        {passo === 0 && (
          <div style={{ display: "grid", gap: 10 }}>
            {SERVICOS.map((s) => {
              const on = sel.includes(s.id);
              return (
                <button key={s.id} type="button" aria-pressed={on} onClick={() => setSel(on ? sel.filter((x) => x !== s.id) : [...sel, s.id])}
                  style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, textAlign: "left", minHeight: 62, padding: "12px 16px", borderRadius: 16, border: on ? "2px solid var(--tinta)" : "1px solid var(--linha-forte)", background: "var(--papel)", color: "var(--ink)", transition: "all .2s" }}>
                  <span><strong style={{ display: "block" }}>{s.nome}</strong><span style={{ fontSize: 15, color: "var(--mute)" }}>{s.min} min</span></span>
                  <span style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    <span style={{ fontWeight: 750, whiteSpace: "nowrap" }}>{s.aPartir ? "a partir de " : ""}{brl(s.preco)}</span>
                    <span aria-hidden style={{ width: 24, height: 24, borderRadius: 99, border: "1.5px solid var(--linha-forte)", background: on ? "var(--tinta)" : "transparent", display: "grid", placeItems: "center", color: "var(--acao-texto)", fontSize: 14, fontWeight: 800 }}>{on && <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>}</span>
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {passo === 1 && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0,1fr))", gap: 12 }}>
            {[{ id: "qualquer", nome: "Sem preferência" }, ...BARBEIROS].map((x) => {
              const on = barbeiro === x.id;
              return (
                <button key={x.id} type="button" onClick={() => setBarbeiro(x.id)}
                  style={{ minHeight: 130, borderRadius: 18, border: on ? "2px solid var(--tinta)" : "1px solid var(--linha-forte)", background: "var(--papel)", color: "var(--ink)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 10, transition: "all .2s" }}>
                  {"foto" in x ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={x.foto} alt="" width={64} height={64} style={{ width: 64, height: 64, borderRadius: 99, objectFit: "cover", objectPosition: "50% 20%", outline: on ? "3px solid var(--tinta)" : "none", outlineOffset: 2 }} />
                  ) : (
                    <span className="display" style={{ width: 64, height: 64, borderRadius: 99, display: "grid", placeItems: "center", fontSize: 28, background: on ? "var(--marca)" : "var(--rebaixo)", color: "var(--tinta)" }}>?</span>
                  )}
                  <strong>{x.nome}</strong>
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
                  <button key={x.toDateString()} type="button" onClick={() => { setDia(i); setHora(null); }}
                    style={{ minHeight: 68, borderRadius: 14, border: on ? 0 : "1px solid var(--linha)", background: on ? "var(--tinta)" : "var(--papel)", color: on ? "var(--acao-texto)" : "var(--ink)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", transition: "all .2s" }}>
                    <span style={{ fontSize: 14 }}>{SEM[x.getDay()]}</span>
                    <strong style={{ fontSize: 19 }}>{x.getDate()}</strong>
                  </button>
                );
              })}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0,1fr))", gap: 8 }}>
              {horas.map((h) => {
                const on = hora === h;
                return (
                  <button key={h} type="button" onClick={() => setHora(h)}
                    style={{ borderRadius: 12, fontWeight: 650, border: on ? "0" : "1px solid var(--linha-forte)", background: on ? "var(--tinta)" : "var(--papel)", color: on ? "var(--acao-texto)" : "var(--ink)", minHeight: 48, transition: "all .2s" }}>{h}</button>
                );
              })}
            </div>
            {erro && passo === 2 && <p role="alert" style={{ color: "var(--erro)", fontWeight: 600 }}>{erro}</p>}
            {API_LIGADA && horasApi === null && <p style={{ color: "var(--mute)" }}>Buscando horários livres...</p>}
            {d && horas.length === 0 && (!API_LIGADA || horasApi !== null) && <p style={{ color: "var(--mute)" }}>Não há horários livres nesse dia. Escolha outro.</p>}
          </div>
        )}

        {passo === 3 && (
          <div style={{ display: "grid", gap: 14 }}>
            <div style={{ background: "var(--bg2)", border: "1px solid var(--line)", borderRadius: 18, padding: 18 }}>
              <p style={{ margin: 0, fontWeight: 700 }}>{escolhidos.map((s) => s.nome).join(" + ")}</p>
              <p style={{ margin: "4px 0 0", color: "var(--mute)" }}>Com {barbeiro && nomeBarbeiro(barbeiro)} · {inicio && quandoTexto(inicio)}</p>
              <p className="display" style={{ margin: "10px 0 0", fontSize: 27 }}>{brl(total)}</p>
            </div>
            <label htmlFor="bk-nome" style={{ fontWeight: 600 }}>Seu nome</label>
            <input id="bk-nome" autoComplete="given-name" value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Como podemos te chamar?"
              style={{ minHeight: 54, borderRadius: 14, border: "1.5px solid var(--linha-forte)", background: "var(--papel)", color: "var(--ink)", padding: "0 16px", fontSize: 16 }} />
            {!API_LIGADA && inicio && barbeiro && (
              <div className="wa-previa">
                <p className="wa-previa__rot">A mensagem que vai para o WhatsApp da VN</p>
                <p className="wa-previa__balao">{mensagemAgendar({ servicos: sel, barbeiro, inicio: inicio.toISOString(), nome: nome.trim() || "seu nome", minutos, total })}</p>
              </div>
            )}
            {API_LIGADA && (
              <>
                <label htmlFor="bk-tel" style={{ fontWeight: 600 }}>WhatsApp</label>
                <input id="bk-tel" type="tel" inputMode="tel" autoComplete="tel-national" value={tel} onChange={(e) => setTel(e.target.value)} placeholder="(31) 99999-9999"
                  style={{ minHeight: 54, borderRadius: 14, border: "1.5px solid var(--linha-forte)", background: "var(--papel)", color: "var(--ink)", padding: "0 16px", fontSize: 16 }} />
              </>
            )}
            <fieldset style={{ border: 0, padding: 0, margin: 0, display: "grid", gap: 8 }}>
              <legend style={{ fontWeight: 600, marginBottom: 8 }}>Pagamento</legend>
              <Opcao on={pag === "local"} onClick={() => setPag("local")} titulo="Pagar na barbearia" sub="Dinheiro, cartão de crédito ou débito" />
              {PIX_LIGADO
                ? <Opcao on={pag === "pix"} onClick={() => setPag("pix")} titulo="Sinal no Pix" sub="Pague um sinal agora e garanta o horário" />
                : <Opcao on={false} disabled titulo="Pix antecipado" sub="Em breve: pague antes e garanta o horário" tag="Em breve" />}
            </fieldset>
            {pag === "pix" && (
              <>
                <label htmlFor="bk-cpf" style={{ fontWeight: 600 }}>CPF (o Asaas pede para gerar o Pix)</label>
                <input id="bk-cpf" inputMode="numeric" value={cpf} onChange={(e) => setCpf(e.target.value)} placeholder="000.000.000-00"
                  style={{ minHeight: 54, borderRadius: 14, border: "1.5px solid var(--linha-forte)", background: "var(--papel)", color: "var(--ink)", padding: "0 16px", fontSize: 16 }} />
              </>
            )}
            {erro && <p role="alert" style={{ color: "var(--erro)", margin: 0, fontWeight: 600 }}>{erro}</p>}
          </div>
        )}
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 20px calc(16px + env(safe-area-inset-bottom))", borderTop: "1px solid var(--line)", background: "var(--papel)", borderRadius: "0 0 28px 28px" }}>
        {passo > 0 ? (
          <button type="button" onClick={() => setPasso(passo - 1)} style={{ minHeight: 52, padding: "0 18px", borderRadius: 14, border: "1px solid var(--line)", background: "transparent", color: "var(--ink)", fontWeight: 600 }}>Voltar</button>
        ) : (
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 14, color: "var(--mute)" }}>{escolhidos.length} serviço{escolhidos.length === 1 ? "" : "s"} · {minutos} min</div>
            <div className="display" style={{ fontSize: 22 }}>{brl(total)}</div>
          </div>
        )}
        {passo < 3 ? (
          <button type="button" disabled={!pode} onClick={() => setPasso(passo + 1)} className="btn btn-acao" style={{ marginLeft: "auto", opacity: pode ? 1 : 0.35 }}>Continuar</button>
        ) : (
          <button type="button" disabled={!pode} onClick={confirmar} className="btn btn-acao" style={{ marginLeft: "auto", opacity: pode ? 1 : 0.35 }}>{enviando ? "Confirmando..." : API_LIGADA ? "Confirmar horário" : "Confirmar no WhatsApp"}</button>
        )}
      </div>
    </div>
  );
}

function Topo({ titulo, sub, onClose, fecharRef, progresso }: { titulo: string; sub: string; onClose?: () => void; fecharRef?: React.Ref<HTMLButtonElement>; progresso: number }) {
  return (
    <div style={{ padding: "18px 20px 12px", borderBottom: "1px solid var(--line)" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
        <div>
          <p style={{ margin: 0, fontSize: 14, color: "var(--mute)" }}>{sub}</p>
          <p className="display" style={{ margin: 0, fontSize: 28 }}>{titulo}</p>
        </div>
        {onClose && <button ref={fecharRef} type="button" aria-label="Fechar" onClick={onClose} style={{ width: 44, height: 44, borderRadius: 14, border: "1px solid var(--line)", background: "var(--papel)", color: "var(--ink)", display: "grid", placeItems: "center" }}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6L6 18" /></svg></button>}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0,1fr))", gap: 6, marginTop: 12 }}>
        {PASSOS.map((p, i) => (
          <span key={p} style={{ height: 4, borderRadius: 4, background: i <= progresso ? "var(--tinta)" : "var(--rebaixo)", transition: "background .4s" }} />
        ))}
      </div>
    </div>
  );
}

function Opcao({ on, onClick, titulo, sub, tag, disabled }: { on: boolean; onClick?: () => void; titulo: string; sub: string; tag?: string; disabled?: boolean }) {
  return (
    <button type="button" role="radio" aria-checked={on} disabled={disabled} onClick={onClick}
      style={{ display: "flex", alignItems: "center", gap: 14, textAlign: "left", padding: "14px 16px", borderRadius: 16, border: on ? "2px solid var(--tinta)" : "1px solid var(--linha-forte)", background: "var(--papel)", color: "var(--ink)", opacity: disabled ? 0.55 : 1, cursor: disabled ? "not-allowed" : "pointer" }}>
      <span aria-hidden style={{ flex: "none", width: 22, height: 22, borderRadius: 99, border: "2px solid var(--tinta)", display: "grid", placeItems: "center" }}>{on && <span style={{ width: 10, height: 10, borderRadius: 99, background: "var(--tinta)" }} />}</span>
      <span style={{ flex: 1 }}><strong style={{ display: "block" }}>{titulo}</strong><span style={{ fontSize: 15, color: "var(--mute)" }}>{sub}</span></span>
      {tag && <span style={{ fontSize: 14, fontWeight: 700, padding: "4px 10px", borderRadius: 99, background: "var(--rebaixo)", color: "var(--tinta-2)" }}>{tag}</span>}
    </button>
  );
}
