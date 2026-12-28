import { Fragment } from "react";
import Image from "next/image";
import Header from "@/components/Header";
import Hero from "@/components/Hero";
import Carousel from "@/components/Carousel";
import StickyCta from "@/components/StickyCta";
import Counter from "@/components/Counter";
import AppPromo from "@/components/AppPromo";
import { BookingProvider, BookButton } from "@/components/Booking";
import { BARBEIROS, FAQ, SERVICOS, VN, brl, waLink } from "@/data/vn";

const MARQUEE = ["Corte", "Barba", "Barboterapia", "Degradê", "Selagem", "Luzes", "Sobrancelha", "Prótese capilar"];
const mapa = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`VN Barber ${VN.endereco.rua} ${VN.endereco.cidade}`)}`;

function Check() {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden style={{ flex: "none" }}>
      <circle cx="11" cy="11" r="11" fill="var(--y)" />
      <path d="M6.5 11.5l3 3 6-7" fill="none" stroke="#0b0b0b" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function Home() {
  const combos = SERVICOS.filter((s) => s.destaque);
  return (
    <BookingProvider>
      <Header />
      <main>
        <Hero />

        <div className="marquee" aria-hidden>
          <div className="marquee__track">
            {[0, 1].map((k) => (
              <span key={k}>
                {MARQUEE.map((m) => (
                  <span key={m + k}>{m}<span style={{ color: "#0b0b0b", opacity: 0.5 }}>✦</span></span>
                ))}
              </span>
            ))}
          </div>
        </div>

        {/* Mais pedidos */}
        <section className="band" id="servicos">
          <div className="wrap">
            <div className="rv" style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-end", gap: 20, marginBottom: 36 }}>
              <div>
                <p className="kicker">Os mais pedidos</p>
                <h2 className="display h2" style={{ margin: 0 }}>Escolha e agende<br />em 1 minuto</h2>
              </div>
              <p className="lead" style={{ maxWidth: 380 }}>Sem cadastro e sem senha. Você escolhe o barbeiro e o horário e confirma pelo WhatsApp.</p>
            </div>
            <div className="combos">
              {combos.map((s, i) => (
                <article key={s.id} className={`rv combo ${i === 1 ? "combo--y" : ""}`} style={{ ["--d" as string]: `${i * 110}ms` }}>
                  {i === 1 && <span className="tag">O preferido</span>}
                  <h3 className="display" style={{ fontSize: "clamp(32px, 3.4vw, 44px)", margin: "0 0 8px" }}>{s.nome}</h3>
                  <p style={{ margin: 0, opacity: 0.78 }}>{s.desc} {s.min} min.</p>
                  <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 12, marginTop: "auto", paddingTop: 34 }}>
                    <span className="display" style={{ fontSize: "clamp(44px, 5vw, 64px)" }}>{brl(s.preco)}</span>
                    <BookButton servico={s.id} className={`btn ${i === 1 ? "btn-dark" : "btn-y"}`}>Agendar</BookButton>
                  </div>
                </article>
              ))}
            </div>

            <div className="rv stats" style={{ marginTop: 28 }}>
              <div><strong className="display"><Counter to={VN.google.nota} decimals={1} /></strong><span>nota no Google</span></div>
              <div><strong className="display"><Counter to={VN.google.avaliacoes} /></strong><span>avaliações</span></div>
              <div><strong className="display"><Counter to={BARBEIROS.length} /></strong><span>barbeiros</span></div>
              <div><strong className="display"><Counter to={6} /></strong><span>dias por semana</span></div>
            </div>
          </div>
        </section>

        {/* Barbeiros */}
        <section className="band" id="barbeiros" style={{ background: "#0f0f0f", borderBlock: "1px solid var(--line)" }}>
          <div className="wrap">
            <div className="rv" style={{ marginBottom: 36 }}>
              <p className="kicker">O time</p>
              <h2 className="display h2" style={{ margin: 0 }}>Escolha seu barbeiro</h2>
            </div>
            <div className="barbers">
              {BARBEIROS.map((b, i) => (
                <article key={b.id} className="rv barber" style={{ ["--d" as string]: `${i * 90}ms` }}>
                  <div className="barber__pic">
                    <Image src={b.foto} alt={`${b.nome}, barbeiro da VN Barber`} fill sizes="(max-width: 700px) 50vw, 25vw" style={{ objectFit: "cover", objectPosition: "50% 20%" }} />
                    <span className="pole barber__pole" aria-hidden />
                  </div>
                  <div style={{ padding: "16px 18px 18px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
                    <h3 className="display" style={{ margin: 0, fontSize: 30 }}>{b.nome}</h3>
                    <BookButton barbeiro={b.id} className="btn btn-o" style={{ minHeight: 44, padding: "0 16px", fontSize: 14 }}>Agendar</BookButton>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Plano Gold */}
        <section className="band" id="gold">
          <div className="wrap gold">
            <div className="rv">
              <p className="kicker">Plano de assinatura</p>
              <h2 className="display h2">Corte e barba<br />quantas vezes quiser</h2>
              <p className="lead">Um valor por mês, cobrado no cartão, sem fidelidade. Para quem gosta de estar sempre alinhado.</p>
              <ul style={{ listStyle: "none", padding: 0, margin: "28px 0 32px", display: "grid", gap: 14, fontSize: 17 }}>
                {["Cortes ilimitados de segunda a sábado", "Barba inclusa", "10% de desconto em produtos", "15% de desconto em serviços extras", "Horário garantido no agendamento online"].map((t) => (
                  <li key={t} style={{ display: "flex", gap: 12, alignItems: "center" }}><Check />{t}</li>
                ))}
              </ul>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
                <a className="btn btn-y" href={waLink("Olá! Quero saber o valor do Plano Gold da VN Barber.")} target="_blank" rel="noopener noreferrer">Quero o Plano Gold</a>
                <BookButton className="btn btn-o">Agendar avulso</BookButton>
              </div>
            </div>
            <div className="rv gold__card" style={{ ["--d" as string]: "150ms" }}>
              <div className="shine" />
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <Image src="/images/logo-simbolo.webp" alt="" width={72} height={72} style={{ borderRadius: 99 }} />
                <span style={{ fontWeight: 700, color: "var(--y)" }}>Membro</span>
              </div>
              <div>
                <p className="display" style={{ fontSize: "clamp(56px, 7vw, 92px)", margin: 0, color: "var(--y)" }}>Gold</p>
                <p style={{ margin: 0, color: "#d9d3c5" }}>Corte + barba sem limite</p>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 14, color: "var(--mute)" }}>
                <span>VN Barber</span><span>Seg a sáb</span>
              </div>
            </div>
          </div>
        </section>

        {/* Todos os serviços */}
        <section className="band" style={{ background: "#0f0f0f", borderBlock: "1px solid var(--line)" }}>
          <div className="wrap">
            <div className="rv" style={{ marginBottom: 30 }}>
              <p className="kicker">Tabela completa</p>
              <h2 className="display h2" style={{ margin: 0 }}>Todos os serviços</h2>
            </div>
            <ul className="svc">
              {SERVICOS.map((s) => (
                <li key={s.id} className="rv">
                  <BookButton servico={s.id} className="svc__row">
                    <span><strong>{s.nome}</strong><small>{s.min >= 60 ? `${s.min / 60}h` : `${s.min} min`}</small></span>
                    <span className="svc__price">{s.aPartir ? <small>a partir de</small> : null}{brl(s.preco)}</span>
                  </BookButton>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Resultados */}
        <section className="band" id="resultados" style={{ paddingInline: 0 }}>
          <div className="wrap rv" style={{ marginBottom: 32 }}>
            <p className="kicker">Resultados</p>
            <h2 className="display h2" style={{ margin: 0 }}>Feito aqui</h2>
          </div>
          <Carousel />
        </section>

        {/* Experiência */}
        <section className="band" style={{ paddingTop: 0 }}>
          <div className="wrap bento">
            <figure className="rv bento__a"><Image src="/images/interior-3.webp" alt="Área de espera da VN Barber com sofá de couro" fill sizes="(max-width: 900px) 100vw, 50vw" style={{ objectFit: "cover" }} /></figure>
            <div className="rv bento__b">
              <h2 className="display" style={{ fontSize: "clamp(34px, 4vw, 52px)", margin: "0 0 14px" }}>Pode chegar e relaxar</h2>
              <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 12 }}>
                {["Ambiente climatizado", "Wi-fi liberado", "Atendemos crianças", "Produtos para levar pra casa"].map((t) => (
                  <li key={t} style={{ display: "flex", gap: 12, alignItems: "center" }}><Check />{t}</li>
                ))}
              </ul>
            </div>
            <figure className="rv bento__c"><Image src="/images/interior-2.webp" alt="Balcão de produtos na entrada da barbearia" fill sizes="(max-width: 900px) 100vw, 33vw" style={{ objectFit: "cover" }} /></figure>
          </div>
        </section>

        <AppPromo />

        {/* FAQ */}
        <section className="band" style={{ background: "#0f0f0f", borderBlock: "1px solid var(--line)" }}>
          <div className="wrap faq">
            <div className="rv">
              <p className="kicker">Dúvidas</p>
              <h2 className="display h2">Perguntas frequentes</h2>
            </div>
            <div>
              {FAQ.map((f) => (
                <details key={f.q} className="rv">
                  <summary>{f.q}</summary>
                  <p>{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Onde fica */}
        <section className="band" id="onde">
          <div className="wrap where">
            <figure className="rv where__pic"><Image src="/images/fachada-1.webp" alt="Fachada amarela da VN Barber na Av. Abílio Machado" fill sizes="(max-width: 900px) 100vw, 55vw" style={{ objectFit: "cover" }} /></figure>
            <div className="rv" style={{ ["--d" as string]: "120ms" }}>
              <p className="kicker">Onde fica</p>
              <h2 className="display h2">{VN.endereco.bairro}, BH</h2>
              <p style={{ fontSize: 20, fontWeight: 700, margin: "0 0 4px" }}>{VN.endereco.rua}</p>
              <p style={{ margin: "0 0 26px", color: "var(--mute)" }}>{VN.endereco.bairro} · {VN.endereco.cidade}, {VN.endereco.uf} · {VN.endereco.cep}</p>
              <dl style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: "10px 24px", margin: "0 0 30px", fontSize: 17 }}>
                {VN.horarios.map((h) => (<Fragment key={h.dias}><dt>{h.dias}</dt><dd style={{ margin: 0, fontWeight: 700 }}>{h.hora}</dd></Fragment>))}
                <dt>Domingo</dt><dd style={{ margin: 0, color: "var(--mute)" }}>Fechado</dd>
              </dl>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
                <a className="btn btn-o" href={mapa} target="_blank" rel="noopener noreferrer">Como chegar</a>
                <a className="btn btn-wa" href={waLink("Olá, VN Barber!")} target="_blank" rel="noopener noreferrer">WhatsApp {VN.telefone}</a>
              </div>
            </div>
          </div>
        </section>

        {/* Chamada final */}
        <section style={{ background: "var(--y)", color: "#0b0b0b", overflow: "hidden", position: "relative" }}>
          <div className="wrap rv" style={{ paddingBlock: "clamp(64px, 8vw, 112px)", display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 28 }}>
            <h2 className="display" style={{ fontSize: "clamp(48px, 8vw, 112px)", margin: 0, maxWidth: "10ch" }}>Bora ficar alinhado?</h2>
            <BookButton className="btn btn-dark" style={{ minHeight: 64, padding: "0 36px", fontSize: 18 }}>Agendar agora</BookButton>
          </div>
        </section>
      </main>

      <footer style={{ padding: "40px 0 120px", borderTop: "1px solid var(--line)" }}>
        <div className="wrap" style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 24, color: "var(--mute)", fontSize: 15 }}>
          <div>
            <p className="display" style={{ fontSize: 28, margin: "0 0 6px", color: "var(--ink)" }}>VN <span style={{ color: "var(--y)" }}>Barber</span></p>
            <p style={{ margin: 0 }}>{VN.slogan}</p>
          </div>
          <div>
            <p style={{ margin: "0 0 4px" }}>{VN.endereco.rua} · {VN.endereco.bairro} · {VN.endereco.cidade}/{VN.endereco.uf}</p>
            <p style={{ margin: 0 }}>
              <a href={`https://www.instagram.com/${VN.instagram}`} target="_blank" rel="noopener noreferrer">@{VN.instagram}</a> · {VN.telefone} · {VN.pagamento.join(", ")}
            </p>
          </div>
        </div>
      </footer>
      <StickyCta />
    </BookingProvider>
  );
}
