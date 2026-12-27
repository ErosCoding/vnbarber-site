"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { BookButton } from "./Booking";
import { VN } from "@/data/vn";

const TITULO = ["A", "barbearia", "com", "o", "seu", "estilo."];

export default function Hero() {
  const bg = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const on = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const y = Math.min(window.scrollY, 900);
        if (bg.current) bg.current.style.transform = `translate3d(0, ${y * 0.35}px, 0) scale(${1.08 + y / 6000})`;
      });
    };
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  return (
    <section id="topo" style={{ position: "relative", minHeight: "100svh", display: "flex", alignItems: "flex-end", overflow: "hidden", isolation: "isolate" }}>
      <div ref={bg} style={{ position: "absolute", inset: "-6% 0 0 0", zIndex: -2, transform: "scale(1.08)", willChange: "transform" }}>
        <Image src="/images/interior-1.webp" alt="Salão da VN Barber com cadeiras pretas e parede amarela" fill priority sizes="100vw" style={{ objectFit: "cover" }} />
      </div>
      <div aria-hidden style={{ position: "absolute", inset: 0, zIndex: -1, background: "linear-gradient(180deg, rgba(11,11,11,.55) 0%, rgba(11,11,11,.35) 35%, rgba(11,11,11,.92) 78%, #0b0b0b 100%)" }} />

      <div aria-hidden className="pole hero-pole" style={{ position: "absolute", right: "max(16px, 4vw)", top: "22%", width: 22, height: 190, borderRadius: 12, boxShadow: "inset -6px 0 0 rgba(0,0,0,.2), inset 5px 0 0 rgba(255,255,255,.35), 0 0 60px rgba(255,200,0,.35)" }} />

      <div className="wrap" style={{ paddingTop: 120, paddingBottom: "clamp(40px, 7vw, 88px)" }}>
        <p style={{ display: "inline-flex", alignItems: "center", gap: 10, margin: "0 0 18px", padding: "8px 14px", borderRadius: 999, background: "rgba(11,11,11,.6)", border: "1px solid rgba(255,255,255,.14)", backdropFilter: "blur(8px)", fontSize: 14, animation: "fadeIn 1s ease both" }}>
          <span aria-hidden style={{ color: "var(--y)", letterSpacing: 2 }}>★★★★★</span>
          {VN.google.nota.toFixed(1).replace(".", ",")} no Google · {VN.google.avaliacoes} avaliações
        </p>
        <h1 className="display" style={{ margin: 0, fontSize: "clamp(56px, 11.5vw, 168px)", maxWidth: "11ch" }}>
          {TITULO.map((w, i) => (
            <span key={i} className="word" style={{ marginRight: ".22em" }}>
              <span style={{ ["--d" as string]: `${120 + i * 90}ms`, color: i >= 4 ? "var(--y)" : undefined }}>{w}</span>
            </span>
          ))}
        </h1>
        <p className="lead" style={{ margin: "22px 0 30px", color: "#ddd7cb", animation: "fadeIn 1.2s .6s ease both" }}>
          Corte, barba e o Plano Gold com corte e barba à vontade. No {VN.endereco.bairro}, BH, de segunda a sábado.
        </p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12, animation: "fadeIn 1.2s .8s ease both" }}>
          <BookButton className="btn btn-y pulse" style={{ minHeight: 60, padding: "0 32px", fontSize: 17 }}>Agendar em 1 minuto</BookButton>
          <a href="#gold" className="btn btn-o" style={{ minHeight: 60 }}>Conhecer o Plano Gold</a>
        </div>
      </div>
      <style>{`@media(max-width:700px){.hero-pole{display:none}}`}</style>
    </section>
  );
}
