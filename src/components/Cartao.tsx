"use client";

import { useEffect, useState } from "react";
import { useBooking } from "./Booking";
import { BARBEIROS, SERVICOS, brl } from "@/data/vn";

function resumo(servicos: string[]) {
  const itens = SERVICOS.filter((s) => servicos.includes(s.id));
  const total = itens.reduce((a, s) => a + s.preco, 0);
  const min = itens.reduce((a, s) => a + s.min, 0);
  const aPartir = itens.some((s) => s.aPartir);
  return { itens, total, min, aPartir, nomes: itens.map((s) => s.nome).join(" + ") };
}

const duracao = (m: number) => (m >= 60 ? `${Math.floor(m / 60)}h${m % 60 ? ` ${m % 60} min` : ""}` : `${m} min`);
const nomeDe = (id: string | null) => (id ? BARBEIROS.find((b) => b.id === id)?.nome ?? null : null);

// O cartão de horário grande, no topo. Cada linha abre o agendamento já no passo certo.
export function CartaoHorario() {
  const { rascunho, abrirCartao } = useBooking();
  const r = resumo(rascunho.servicos);
  const barbeiro = nomeDe(rascunho.barbeiro);
  const pronto = r.itens.length > 0;

  return (
    <div className="cartao" aria-label="Seu cartão de horário">
      <div className="cartao__topo">
        <p className="cartao__titulo">Cartão de horário</p>
        <span className="cartao__furo" aria-hidden />
      </div>
      <button type="button" className="cartao__linha" onClick={abrirCartao}>
        <span className="cartao__rot">Serviço</span>
        <span key={r.nomes} className={`cartao__valor ${pronto ? "cartao__escrito" : "cartao__valor--vazio"}`}>{pronto ? r.nomes : "Corte, barba..."}</span>
        <span className="cartao__edita">{pronto ? "Trocar" : "Escolher"}</span>
      </button>
      <button type="button" className="cartao__linha" onClick={abrirCartao}>
        <span className="cartao__rot">Barbeiro</span>
        <span key={barbeiro ?? "-"} className={`cartao__valor ${barbeiro ? "cartao__escrito" : "cartao__valor--vazio"}`}>{barbeiro ?? "Quem estiver livre"}</span>
        <span className="cartao__edita">{barbeiro ? "Trocar" : "Escolher"}</span>
      </button>
      <button type="button" className="cartao__linha" onClick={abrirCartao}>
        <span className="cartao__rot">Dia e hora</span>
        <span className="cartao__valor cartao__valor--vazio">Você escolhe na hora</span>
        <span className="cartao__edita">Ver</span>
      </button>
      <div className="cartao__total" aria-live="polite">
        <span>{pronto ? `${duracao(r.min)} na cadeira` : "Toque num serviço da tabela"}</span>
        <strong>{pronto ? `${r.aPartir ? "a partir de " : ""}${brl(r.total)}` : "R$ 0"}</strong>
      </div>
      <button type="button" className="btn btn-acao" data-cta="principal" onClick={abrirCartao}>
        {pronto ? "Escolher dia e hora" : "Marcar meu horário"} <span className="seta" aria-hidden>›</span>
      </button>
    </div>
  );
}

// O mesmo cartão, dobrado numa barra embaixo da tela. Aparece quando o cartão grande sai de vista.
export function BarraCartao() {
  const { rascunho, abrirCartao } = useBooking();
  const [mostra, setMostra] = useState(false);
  useEffect(() => {
    const alvo = document.getElementById("cartao-topo");
    const fim = document.getElementById("placa");
    if (!alvo || !("IntersectionObserver" in window)) return;
    let foraTopo = false, naPlaca = false;
    const atualiza = () => setMostra(foraTopo && !naPlaca);
    const io = new IntersectionObserver((es) => {
      for (const e of es) {
        if (e.target === alvo) foraTopo = !e.isIntersecting && e.boundingClientRect.top < 0;
        if (e.target === fim) naPlaca = e.isIntersecting;
      }
      atualiza();
    });
    io.observe(alvo);
    if (fim) io.observe(fim);
    return () => io.disconnect();
  }, []);

  const r = resumo(rascunho.servicos);
  const barbeiro = nomeDe(rascunho.barbeiro);
  const pronto = r.itens.length > 0;

  return (
    <div className="barra-cartao" data-mostra={mostra ? "1" : "0"} aria-hidden={!mostra}>
      <div className="barra-cartao__corpo">
        <div className="barra-cartao__txt" aria-live="polite">
          <strong>{pronto ? r.nomes : "Seu cartão de horário"}</strong>
          <span>{pronto ? `${barbeiro ? `Com ${barbeiro}` : "Com quem estiver livre"} · ${r.aPartir ? "a partir de " : ""}${brl(r.total)}` : barbeiro ? `Com ${barbeiro} · escolha o serviço` : "Escolha serviço, barbeiro e horário"}</span>
        </div>
        <button type="button" className="btn btn-acao" tabIndex={mostra ? 0 : -1} onClick={abrirCartao}>
          {pronto ? "Escolher horário" : "Agendar"}
        </button>
      </div>
    </div>
  );
}
