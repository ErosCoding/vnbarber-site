import { Fragment } from "react";
import Image from "next/image";
import Header from "@/components/Header";
import Carousel from "@/components/Carousel";
import Precos from "@/components/Precos";
import Time from "@/components/Time";
import EstadoPlaca from "@/components/Placa";
import { InstallButton } from "@/components/Install";
import { CartaoHorario, BarraCartao } from "@/components/Cartao";
import { BookingProvider, BookButton } from "@/components/Booking";
import { FAQ, VN, waLink } from "@/data/vn";

const mapa = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`VN Barber ${VN.endereco.rua} ${VN.endereco.cidade}`)}`;
const nota = VN.google.nota.toFixed(1).replace(".", ",");

function Visto() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

export default function Home() {
  return (
    <BookingProvider>
      <Header />
      <main className="moldura">
        {/* 1. Topo: a frase, o botão e o cartão de horário saindo da foto */}
        <section id="topo" className="painel painel--aberto">
          <div className="wrap">
            <div className="topo">
              <div>
                <p className="topo__pilula">
                  <span className="estrelas" aria-hidden>★★★★★</span>
                  <span><b>{nota} no Google</b> · {VN.google.avaliacoes} avaliações</span>
                </p>
                <h1 className="titulo">
                  Marque seu corte em 1 minuto. <span className="apagado">Sem ligar e sem esperar na porta.</span>
                </h1>
                <p className="apoio">Escolha o serviço, o barbeiro e o horário. A VN Barber fica na {VN.endereco.rua}, no {VN.endereco.bairro}.</p>
                <div className="topo__acoes">
                  <BookButton cartao className="btn btn-acao" data-cta="principal">
                    Marcar meu horário <span className="seta" aria-hidden>›</span>
                  </BookButton>
                  <a href="#servicos" className="btn btn-o" data-cta="">Ver os preços</a>
                </div>
              </div>
              <div className="topo__cena">
                <figure className="topo__foto foto" style={{ margin: 0 }}>
                  <Image src="/images/atendimento-1.webp" alt="Barbeiro da VN cortando o cabelo de um cliente" fill priority fetchPriority="high" sizes="(max-width: 900px) 82vw, 440px" style={{ objectFit: "cover" }} />
                </figure>
                <div id="cartao-topo" className="topo__cartao">
                  <CartaoHorario />
                </div>
              </div>
            </div>
            <div className="fatos">
              <div><strong>{nota} no Google</strong><span>{VN.google.avaliacoes} avaliações de clientes</span></div>
              <div><strong>Seg a sáb, desde as 9h</strong><span>Até 20h na semana e 18h no sábado</span></div>
              <div><strong>{VN.endereco.bairro}, BH</strong><span>{VN.endereco.rua}</span></div>
            </div>
          </div>
        </section>

        {/* 2. Tabela de preços: tocar num serviço escreve no cartão */}
        <section id="servicos" className="painel capitulo">
          <div className="wrap">
            <div className="precos__cab">
              <div>
                <p className="sobre">Tabela de preços</p>
                <h2 className="titulo h2">O preço está na tabela. Sem surpresa no caixa.</h2>
              </div>
              <p className="apoio">Toque no que você quer fazer. O serviço vai para o seu cartão de horário com o total e o tempo na cadeira.</p>
            </div>
            <div className="precos__corpo">
              <figure className="precos__foto foto" style={{ margin: 0 }}>
                <Image src="/images/cliente-2.webp" alt="Cliente de perfil com degradê baixo e barba desenhada" fill sizes="(max-width: 900px) 0px, 33vw" style={{ objectFit: "cover" }} />
                <figcaption>Pagamento na barbearia: {VN.pagamento.join(", ").toLowerCase()}.</figcaption>
              </figure>
              <Precos />
            </div>
            <p className="ponte">E quem vai cortar?<span aria-hidden /></p>
          </div>
        </section>

        {/* 3. Parede amarela com o time */}
        <section id="barbeiros" className="painel parede capitulo" style={{ textAlign: "center" }}>
          <div className="wrap">
            <p className="sobre">O time da VN</p>
            <h2 className="titulo h2">Quatro barbeiros. Você escolhe o seu.</h2>
            <p className="apoio" style={{ marginTop: 16 }}>Ou deixe com quem estiver livre no horário que você quer.</p>
            <Time />
          </div>
        </section>

        {/* 4. Plano Gold: o cartão de membro */}
        <section id="gold" className="painel gold capitulo">
          <div className="wrap gold__grade">
            <div>
              <p className="sobre">Plano de assinatura</p>
              <h2 className="titulo h2">Corte e barba quantas vezes quiser.</h2>
              <p className="apoio" style={{ marginTop: 16 }}>Um valor por mês, sem fidelidade. Para quem gosta de estar sempre alinhado.</p>
              <ul className="gold__lista">
                {["Cortes à vontade de segunda a sábado", "Barba inclusa", "10% de desconto em produtos", "15% de desconto em serviços extras", "Horário garantido no agendamento online"].map((t) => (
                  <li key={t}><Visto />{t}</li>
                ))}
              </ul>
              <a className="btn btn-marca" href={waLink("Olá! Quero saber o valor do Plano Gold da VN Barber.")} target="_blank" rel="noopener noreferrer" data-cta="">
                Saber o valor no WhatsApp <span className="seta" aria-hidden>›</span>
              </a>
            </div>
            <div className="membro" aria-hidden>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <Image src="/images/logo-simbolo.webp" alt="" width={56} height={56} style={{ borderRadius: 99, boxShadow: "0 2px 6px rgb(0 0 0 / .25)" }} />
                <span style={{ fontWeight: 700 }}>Cartão de membro</span>
              </div>
              <p className="membro__nome">Gold</p>
              <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 600, fontSize: 15 }}>
                <span>Corte e barba sem limite</span><span>Seg a sáb</span>
              </div>
            </div>
          </div>
        </section>

        {/* 5. Feito aqui: fotos reais, passando sozinhas */}
        <section id="resultados" className="painel capitulo" style={{ paddingInline: 0 }}>
          <div className="wrap" style={{ marginBottom: 24 }}>
            <div className="precos__cab" style={{ marginBottom: 0 }}>
              <div>
                <p className="sobre">Feito aqui</p>
                <h2 className="titulo h2">Cortes de verdade, de clientes da casa.</h2>
              </div>
              <p className="apoio">Arraste para o lado para ver mais. As fotos são do salão da VN, no {VN.endereco.bairro}.</p>
            </div>
          </div>
          <Carousel />
        </section>

        {/* 6. Dúvidas e app */}
        <section id="duvidas" className="painel capitulo">
          <div className="wrap duvidas">
            <div>
              <p className="sobre">Antes de marcar</p>
              <h2 className="titulo h2">Ficou alguma dúvida?</h2>
              <div className="app-nota">
                <strong style={{ fontSize: 19 }}>Seu cartão de horário no celular</strong>
                <p style={{ margin: 0, color: "var(--tinta-2)" }}>Fixe a VN na tela inicial para ver, salvar na agenda ou remarcar seus horários com um toque. Sem baixar nada da loja.</p>
                <InstallButton className="btn btn-o" label="Pôr a VN na tela inicial" />
              </div>
            </div>
            <div>
              {FAQ.map((f, i) => (
                <details key={f.q} open={i === 0}>
                  <summary>{f.q}</summary>
                  <p>{f.a}</p>
                </details>
              ))}
              <details>
                <summary>Está aberto agora?</summary>
                <p>Veja na placa logo abaixo. Ela mostra se a VN está aberta neste momento.</p>
              </details>
            </div>
          </div>
        </section>

        {/* 7. Placa da porta: última chamada, o prático e o legal */}
        <footer id="placa" className="painel placa capitulo">
          <div className="wrap">
            <EstadoPlaca />
            <h2 className="titulo">Bora ficar alinhado? A cadeira está esperando.</h2>
            <BookButton cartao className="btn btn-marca" style={{ minHeight: 56, padding: "0 32px", fontSize: 18 }}>
              Marcar meu horário <span className="seta" aria-hidden>›</span>
            </BookButton>
            <div className="placa__grade">
              <div>
                <h3>Endereço</h3>
                <p style={{ fontWeight: 700 }}>{VN.endereco.rua}</p>
                <p>{VN.endereco.bairro} · {VN.endereco.cidade}, {VN.endereco.uf}</p>
                <p style={{ marginTop: 12 }}><a href={mapa} target="_blank" rel="noopener noreferrer">Como chegar no mapa</a></p>
              </div>
              <div>
                <h3>Horário</h3>
                <dl>
                  {VN.horarios.map((h) => (<Fragment key={h.dias}><dt>{h.dias}</dt><dd>{h.hora}</dd></Fragment>))}
                  <dt>Domingo</dt><dd>Fechado</dd>
                </dl>
              </div>
              <div>
                <h3>Fale com a VN</h3>
                <p><a href={waLink("Olá, VN Barber!")} target="_blank" rel="noopener noreferrer">WhatsApp {VN.telefone}</a></p>
                <p style={{ marginTop: 6 }}><a href={`https://www.instagram.com/${VN.instagram}`} target="_blank" rel="noopener noreferrer">Instagram @{VN.instagram}</a></p>
                <p style={{ marginTop: 6 }}>Wi-fi, estacionamento e acessibilidade. Atendemos crianças.</p>
              </div>
            </div>
            <p className="placa__legal">VN Barber · {VN.endereco.cidade}/{VN.endereco.uf} · {VN.pagamento.join(", ")}</p>
          </div>
        </footer>
      </main>
      <BarraCartao />
    </BookingProvider>
  );
}
