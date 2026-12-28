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
          <p className="display app-h1">VN Barber</p>
        </div>
        <Image src="/images/logo-simbolo.webp" alt="" width={52} height={52} style={{ borderRadius: 99 }} priority />
      </header>

      {prox ? (
        <Link href="/app/horarios" className="cartao" style={{ textDecoration: "none", display: "block" }}>
          <p style={{ margin: 0, fontWeight: 700, fontSize: 14, color: "var(--tinta-3)" }}>Seu cartão de horário</p>
          <p className="display" style={{ fontSize: 30, margin: "6px 0 4px" }}>{quandoTexto(new Date(prox.inicio))}</p>
          <p style={{ margin: 0, fontWeight: 600 }}>{nomeServicos(prox.servicos)} · com {nomeBarbeiro(prox.barbeiro)}</p>
        </Link>
      ) : (
        <div className="app-card" style={{ padding: 0, overflow: "hidden" }}>
          <div className="foto" style={{ position: "relative", aspectRatio: "16 / 9" }}>
            <Image src="/images/interior-1.webp" alt="Salão da VN Barber" fill sizes="480px" style={{ objectFit: "cover" }} />
          </div>
          <div style={{ padding: 18 }}>
            <p className="display" style={{ fontSize: 27, margin: "0 0 4px" }}>Bora ficar alinhado?</p>
            <p style={{ margin: "0 0 14px", color: "var(--tinta-2)" }}>Escolha o serviço, o barbeiro e o horário.</p>
            <Link href="/app/agendar" className="btn btn-acao" style={{ width: "100%" }}>Marcar meu horário</Link>
          </div>
        </div>
      )}

      {pronto && !instalado && (
        <div className="app-card" style={{ display: "flex", gap: 14, alignItems: "center" }}>
          <span aria-hidden style={{ flex: "none", width: 44, height: 44, borderRadius: 14, background: "var(--marca-suave)", display: "grid", placeItems: "center", color: "var(--tinta)" }}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 4v11M7 10.5l5 5 5-5M5 20h14" /></svg></span>
          <div style={{ flex: 1 }}>
            <p style={{ margin: 0, fontWeight: 700 }}>Fixe na tela inicial</p>
            <p style={{ margin: 0, fontSize: 14, color: "var(--mute)" }}>Abre como app, sem loja.</p>
          </div>
          <InstallButton className="btn btn-o" style={{ minHeight: 48, padding: "0 16px", fontSize: 15 }} label="Instalar" />
        </div>
      )}

      <section>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 10 }}>
          <h2 className="display" style={{ fontSize: 24, margin: 0 }}>Mais pedidos</h2>
          <Link href="/app/agendar" style={{ color: "var(--tinta)", fontWeight: 650, fontSize: 15, textUnderlineOffset: 3 }}>Ver todos</Link>
        </div>
        <div className="app-list">
          {destaques.map((s) => (
            <Link key={s.id} href={`/app/agendar?s=${s.id}`} className="app-card" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", textDecoration: "none", padding: "14px 16px" }}>
              <span><strong style={{ display: "block" }}>{s.nome}</strong><span style={{ fontSize: 15, color: "var(--mute)" }}>{s.min} min</span></span>
              <span style={{ display: "flex", gap: 12, alignItems: "center" }}>
                <strong>{brl(s.preco)}</strong>
                <span aria-hidden style={{ width: 34, height: 34, borderRadius: 99, background: "var(--marca-suave)", color: "var(--tinta)", display: "grid", placeItems: "center" }}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg></span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      <a href={waLink("Olá! Quero saber o valor do Plano Gold da VN Barber.")} target="_blank" rel="noopener noreferrer" className="app-card" style={{ position: "relative", overflow: "hidden", textDecoration: "none", background: "#16130d", color: "#f3efe6" }}>
                <p style={{ margin: 0, color: "#d8d1c1", fontWeight: 700, fontSize: 14 }}>Plano de assinatura</p>
        <p className="display" style={{ fontSize: 42, margin: "4px 0", color: "var(--marca)" }}>Gold</p>
        <p style={{ margin: 0 }}>Corte e barba quantas vezes quiser. Toque para saber o valor.</p>
      </a>

      {r && r.passados.length > 0 && (
        <div className="app-card" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <div><p className="display" style={{ fontSize: 34, margin: 0 }}>{r.passados.length}</p><p style={{ margin: 0, fontSize: 15, color: "var(--mute)" }}>visitas</p></div>
          <div><p className="display" style={{ fontSize: 34, margin: 0 }}>{r.intervalo ? `${r.intervalo} dias` : "—"}</p><p style={{ margin: 0, fontSize: 15, color: "var(--mute)" }}>entre um corte e outro</p></div>
        </div>
      )}

      <div className="app-card" style={{ display: "flex", gap: 14, alignItems: "center" }}>
        <div style={{ flex: 1 }}>
          <p style={{ margin: 0, fontWeight: 700 }}>{VN.endereco.rua}</p>
          <p style={{ margin: 0, fontSize: 15, color: "var(--mute)" }}>{VN.endereco.bairro} · seg a sex 9h às 20h · sáb 9h às 18h</p>
        </div>
        <a className="btn btn-o" style={{ minHeight: 48, padding: "0 16px", fontSize: 15 }} href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`VN Barber ${VN.endereco.rua} Belo Horizonte`)}`} target="_blank" rel="noopener noreferrer">Como chegar</a>
      </div>
    </div>
  );
}
