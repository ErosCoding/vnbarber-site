"use client";

import Image from "next/image";
import Link from "next/link";
import { useInstall, InstallButton } from "@/components/Install";
import { useAgenda } from "@/components/useAgenda";
import { SERVICOS, VN, brl, waLink } from "@/data/vn";
import { nomeBarbeiro, nomeServicos, quandoTexto, resumo } from "@/lib/agenda";

export default function Inicio() {
  const { lista, perfil } = useAgenda();
  const { pronto, instalado } = useInstall();
  const r = lista ? resumo(lista) : null;
  const prox = r?.proximos[0];
  const destaques = SERVICOS.filter((s) => s.destaque);
  const primeiro = perfil.nome.split(" ")[0];

  return (
    <div className="app-pad app-stagger" style={{ display: "grid", gap: 18 }}>
      <header style={{ display: "flex", alignItems: "center", justifyContent: "space-between", paddingTop: "env(safe-area-inset-top)" }}>
        <div>
          <p style={{ margin: 0, color: "var(--mute)" }}>{primeiro ? `Fala, ${primeiro}` : "Bem-vindo à"}</p>
          <p className="display app-h1">VN <span style={{ color: "var(--y)" }}>Barber</span></p>
        </div>
        <Image src="/images/logo-simbolo.webp" alt="" width={52} height={52} style={{ borderRadius: 99 }} priority />
      </header>

      {prox ? (
        <Link href="/app/horarios" className="app-card" style={{ textDecoration: "none", background: "var(--y)", color: "#0b0b0b", border: 0 }}>
          <p style={{ margin: 0, fontWeight: 700, fontSize: 13, opacity: 0.7 }}>Seu próximo horário</p>
          <p className="display" style={{ fontSize: 30, margin: "6px 0 4px" }}>{quandoTexto(new Date(prox.inicio))}</p>
          <p style={{ margin: 0, fontWeight: 600 }}>{nomeServicos(prox.servicos)} · com {nomeBarbeiro(prox.barbeiro)}</p>
        </Link>
      ) : (
        <div className="app-card" style={{ position: "relative", overflow: "hidden", minHeight: 190, display: "flex", flexDirection: "column", justifyContent: "flex-end", padding: 20 }}>
          <Image src="/images/interior-1.webp" alt="" fill sizes="480px" style={{ objectFit: "cover", opacity: 0.45 }} />
          <div style={{ position: "relative" }}>
            <p className="display" style={{ fontSize: 32, margin: "0 0 12px" }}>Bora ficar<br />alinhado?</p>
            <Link href="/app/agendar" className="btn btn-y" style={{ minHeight: 50 }}>Agendar horário</Link>
          </div>
        </div>
      )}

      {pronto && !instalado && (
        <div className="app-card" style={{ display: "flex", gap: 14, alignItems: "center" }}>
          <span aria-hidden style={{ flex: "none", width: 44, height: 44, borderRadius: 14, background: "#1e1804", display: "grid", placeItems: "center", color: "var(--y)", fontSize: 22 }}>↓</span>
          <div style={{ flex: 1 }}>
            <p style={{ margin: 0, fontWeight: 700 }}>Fixe na tela inicial</p>
            <p style={{ margin: 0, fontSize: 14, color: "var(--mute)" }}>Abre como app, sem loja.</p>
          </div>
          <InstallButton className="btn btn-y" style={{ minHeight: 42, padding: "0 16px", fontSize: 14 }} label="Instalar" />
        </div>
      )}

      <section>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 10 }}>
          <h2 className="display" style={{ fontSize: 24, margin: 0 }}>Mais pedidos</h2>
          <Link href="/app/agendar" style={{ color: "var(--y)", fontWeight: 600, textDecoration: "none", fontSize: 14 }}>Ver todos</Link>
        </div>
        <div className="app-list">
          {destaques.map((s) => (
            <Link key={s.id} href={`/app/agendar?s=${s.id}`} className="app-card" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", textDecoration: "none", padding: "14px 16px" }}>
              <span><strong style={{ display: "block" }}>{s.nome}</strong><span style={{ fontSize: 13, color: "var(--mute)" }}>{s.min} min</span></span>
              <span style={{ display: "flex", gap: 12, alignItems: "center" }}>
                <strong style={{ color: "var(--y)" }}>{brl(s.preco)}</strong>
                <span aria-hidden style={{ width: 34, height: 34, borderRadius: 99, background: "#1e1804", color: "var(--y)", display: "grid", placeItems: "center" }}>+</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      <a href={waLink("Olá! Quero saber o valor do Plano Gold da VN Barber.")} target="_blank" rel="noopener noreferrer" className="app-card" style={{ position: "relative", overflow: "hidden", textDecoration: "none", border: "1px solid rgba(255,200,0,.45)", background: "linear-gradient(135deg,#1a1505,#0e0e0e)" }}>
        <span className="shine" aria-hidden />
        <p style={{ margin: 0, color: "var(--y)", fontWeight: 700, fontSize: 13 }}>Plano de assinatura</p>
        <p className="display" style={{ fontSize: 40, margin: "4px 0", color: "var(--y)" }}>Gold</p>
        <p style={{ margin: 0 }}>Corte e barba quantas vezes quiser. Toque para saber o valor.</p>
      </a>

      {r && r.passados.length > 0 && (
        <div className="app-card" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <div><p className="display" style={{ fontSize: 34, margin: 0 }}>{r.passados.length}</p><p style={{ margin: 0, fontSize: 13, color: "var(--mute)" }}>visitas</p></div>
          <div><p className="display" style={{ fontSize: 34, margin: 0 }}>{r.intervalo ? `${r.intervalo} dias` : "—"}</p><p style={{ margin: 0, fontSize: 13, color: "var(--mute)" }}>entre um corte e outro</p></div>
        </div>
      )}

      <div className="app-card" style={{ display: "flex", gap: 14, alignItems: "center" }}>
        <div style={{ flex: 1 }}>
          <p style={{ margin: 0, fontWeight: 700 }}>{VN.endereco.rua}</p>
          <p style={{ margin: 0, fontSize: 14, color: "var(--mute)" }}>{VN.endereco.bairro} · seg a sex 9h–20h · sáb 9h–18h</p>
        </div>
        <a className="btn btn-o" style={{ minHeight: 42, padding: "0 14px", fontSize: 14 }} href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`VN Barber ${VN.endereco.rua} Belo Horizonte`)}`} target="_blank" rel="noopener noreferrer">Ir</a>
      </div>
    </div>
  );
}
