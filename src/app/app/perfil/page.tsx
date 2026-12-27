"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { InstallButton } from "@/components/Install";
import { useAgenda } from "@/components/useAgenda";
import { VN, brl, waLink } from "@/data/vn";
import { resumo, salvarPerfil } from "@/lib/agenda";

export default function Perfil() {
  const { lista, perfil } = useAgenda();
  const [nome, setNome] = useState("");
  const [tel, setTel] = useState("");
  const [ok, setOk] = useState(false);
  useEffect(() => { setNome(perfil.nome); setTel(perfil.telefone); }, [perfil.nome, perfil.telefone]);
  const r = lista ? resumo(lista) : null;

  const campo: React.CSSProperties = { minHeight: 52, borderRadius: 14, border: "1px solid #3a3a3a", background: "#0e0e0e", color: "var(--ink)", padding: "0 16px", fontSize: 16, width: "100%" };

  return (
    <div className="app-pad app-stagger" style={{ display: "grid", gap: 16, alignContent: "start" }}>
      <h1 className="display app-h1" style={{ paddingTop: "env(safe-area-inset-top)" }}>Perfil</h1>

      <div className="app-card" style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8, textAlign: "center" }}>
        <div><p className="display" style={{ fontSize: 30, margin: 0 }}>{r?.passados.length ?? 0}</p><p style={{ margin: 0, fontSize: 12, color: "var(--mute)" }}>visitas</p></div>
        <div><p className="display" style={{ fontSize: 30, margin: 0 }}>{r?.intervalo ?? "—"}</p><p style={{ margin: 0, fontSize: 12, color: "var(--mute)" }}>dias entre cortes</p></div>
        <div><p className="display" style={{ fontSize: 30, margin: 0, color: "var(--y)" }}>{brl(r?.gasto ?? 0)}</p><p style={{ margin: 0, fontSize: 12, color: "var(--mute)" }}>investido no visual</p></div>
      </div>

      <form className="app-card" style={{ display: "grid", gap: 10 }} onSubmit={(e) => { e.preventDefault(); salvarPerfil({ nome: nome.trim(), telefone: tel.trim() }); setOk(true); setTimeout(() => setOk(false), 1800); }}>
        <label htmlFor="pf-nome" style={{ fontWeight: 600 }}>Nome</label>
        <input id="pf-nome" autoComplete="name" value={nome} onChange={(e) => setNome(e.target.value)} style={campo} />
        <label htmlFor="pf-tel" style={{ fontWeight: 600 }}>WhatsApp</label>
        <input id="pf-tel" type="tel" inputMode="tel" autoComplete="tel" placeholder="(31) 9 0000-0000" value={tel} onChange={(e) => setTel(e.target.value)} style={campo} />
        <button className="btn btn-y" style={{ marginTop: 6 }}>{ok ? "Salvo ✓" : "Salvar"}</button>
        <p style={{ margin: 0, fontSize: 13, color: "var(--mute)" }}>Fica salvo só neste aparelho.</p>
      </form>

      <div className="app-card" style={{ display: "grid", gap: 10 }}>
        <InstallButton className="btn btn-y" label="Fixar o app na tela inicial" />
        <a className="btn btn-wa" href={waLink("Olá, VN Barber!")} target="_blank" rel="noopener noreferrer">Falar no WhatsApp</a>
        <a className="btn btn-o" href={`https://www.instagram.com/${VN.instagram}`} target="_blank" rel="noopener noreferrer">Instagram @{VN.instagram}</a>
        <Link className="btn btn-o" href="/">Ver o site</Link>
      </div>
    </div>
  );
}
