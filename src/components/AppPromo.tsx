import Image from "next/image";
import Link from "next/link";
import { InstallButton } from "./Install";

const ITENS = [
  ["Agende em 1 minuto", "Serviço, barbeiro e horário em quatro toques."],
  ["Seus horários num lugar só", "Veja, salve na agenda do celular ou cancele com um toque."],
  ["Sem loja e sem ocupar espaço", "Fixe na tela inicial direto do navegador."],
];

// Seção do site que oferece o app instalável.
export default function AppPromo() {
  return (
    <section className="band" id="app" style={{ overflow: "hidden" }}>
      <div className="wrap promo">
        <div className="rv">
          <p className="kicker">App da VN</p>
          <h2 className="display h2">A barbearia na<br />sua tela inicial</h2>
          <ul style={{ listStyle: "none", padding: 0, margin: "8px 0 28px", display: "grid", gap: 16 }}>
            {ITENS.map(([t, d], i) => (
              <li key={t} style={{ display: "flex", gap: 14 }}>
                <span className="display" style={{ flex: "none", width: 36, height: 36, borderRadius: 12, background: "#1e1804", color: "var(--y)", display: "grid", placeItems: "center", fontSize: 18 }}>{i + 1}</span>
                <span><strong style={{ display: "block" }}>{t}</strong><span style={{ color: "var(--mute)" }}>{d}</span></span>
              </li>
            ))}
          </ul>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            <InstallButton className="btn btn-y" />
            <Link href="/app" className="btn btn-o">Abrir o app</Link>
          </div>
        </div>

        <div className="rv promo__phone" aria-hidden>
          <div className="promo__glow" />
          <div className="mock">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <p style={{ margin: 0, color: "var(--mute)", fontSize: 12 }}>Fala, Lucas</p>
                <p className="display" style={{ margin: 0, fontSize: 26 }}>VN <span style={{ color: "var(--y)" }}>Barber</span></p>
              </div>
              <Image src="/images/logo-simbolo.webp" alt="" width={38} height={38} style={{ borderRadius: 99 }} />
            </div>
            <div style={{ background: "var(--y)", color: "#0b0b0b", borderRadius: 18, padding: 14 }}>
              <p style={{ margin: 0, fontSize: 11, fontWeight: 700, opacity: 0.7 }}>Seu próximo horário</p>
              <p className="display" style={{ margin: "4px 0", fontSize: 21 }}>sex, 9 de jan às 18:30</p>
              <p style={{ margin: 0, fontSize: 12, fontWeight: 600 }}>Corte e barba · com Mikael</p>
            </div>
            {[["Corte", "R$ 50"], ["Corte e barba", "R$ 90"], ["Barba", "R$ 40"]].map(([n, p]) => (
              <div key={n} style={{ display: "flex", justifyContent: "space-between", background: "var(--bg2)", border: "1px solid var(--line)", borderRadius: 14, padding: "11px 12px", fontSize: 13 }}>
                <strong>{n}</strong><strong style={{ color: "var(--y)" }}>{p}</strong>
              </div>
            ))}
            <div style={{ borderRadius: 16, border: "1px solid rgba(255,200,0,.45)", padding: 12, background: "linear-gradient(135deg,#1a1505,#0e0e0e)" }}>
              <p className="display" style={{ margin: 0, fontSize: 26, color: "var(--y)" }}>Gold</p>
              <p style={{ margin: 0, fontSize: 12 }}>Corte e barba sem limite</p>
            </div>
            <div style={{ marginTop: "auto", display: "grid", gridTemplateColumns: "repeat(4,1fr)", fontSize: 10, textAlign: "center", color: "#8c877d", borderTop: "1px solid var(--line)", paddingTop: 10 }}>
              <span style={{ color: "var(--y)" }}>Início</span><span>Agendar</span><span>Horários</span><span>Perfil</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
