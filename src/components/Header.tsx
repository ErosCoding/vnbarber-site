"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { BookButton } from "./Booking";

const LINKS = [
  ["#servicos", "Serviços"],
  ["#barbeiros", "Barbeiros"],
  ["#gold", "Plano Gold"],
  ["#resultados", "Resultados"],
  ["#onde", "Onde fica"],
  ["#app", "App"],
];

export default function Header() {
  const [solid, setSolid] = useState(false);
  const [menu, setMenu] = useState(false);
  useEffect(() => {
    const on = () => setSolid(window.scrollY > 40);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  return (
    <header style={{ position: "fixed", inset: "0 0 auto 0", zIndex: 50, transition: "background .35s, border-color .35s, backdrop-filter .35s", background: solid || menu ? "rgba(11,11,11,.86)" : "transparent", backdropFilter: solid ? "blur(14px)" : "none", borderBottom: `1px solid ${solid ? "var(--line)" : "transparent"}` }}>
      <div className="wrap" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", height: 72, gap: 16 }}>
        <a href="#topo" style={{ display: "flex", alignItems: "center", gap: 12, textDecoration: "none" }} aria-label="VN Barber, voltar ao topo">
          <Image src="/images/logo-simbolo.webp" alt="" width={44} height={44} style={{ borderRadius: 99 }} priority />
          <span className="display" style={{ fontSize: 24 }}>VN <span style={{ color: "var(--y)" }}>Barber</span></span>
        </a>
        <nav aria-label="Seções" className="nav-desk" style={{ display: "flex", gap: 28 }}>
          {LINKS.map(([h, t]) => (
            <a key={h} href={h} className="navlink" style={{ textDecoration: "none", fontWeight: 500, color: "var(--mute)" }}>{t}</a>
          ))}
        </nav>
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <BookButton className="btn btn-y" style={{ minHeight: 46, padding: "0 20px", fontSize: 15 }}>Agendar</BookButton>
          <button className="nav-mob" aria-expanded={menu} aria-label="Abrir menu" onClick={() => setMenu(!menu)} style={{ width: 46, height: 46, borderRadius: 14, border: "1px solid var(--line)", background: "var(--bg2)", color: "var(--ink)", display: "grid", placeItems: "center" }}>
            <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden><path d={menu ? "M5 5l12 12M17 5L5 17" : "M3 6h16M3 11h16M3 16h16"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
          </button>
        </div>
      </div>
      {menu && (
        <nav aria-label="Menu" className="nav-mob" style={{ display: "flex", flexDirection: "column", padding: "8px max(16px,4vw) 24px", animation: "fadeIn .25s ease" }}>
          {LINKS.map(([h, t]) => (
            <a key={h} href={h} onClick={() => setMenu(false)} className="display" style={{ fontSize: 34, textDecoration: "none", padding: "8px 0", borderBottom: "1px solid var(--line)" }}>{t}</a>
          ))}
        </nav>
      )}
      <style>{`.navlink:hover{color:var(--ink)!important}@media(max-width:899px){.nav-desk{display:none!important}}@media(min-width:900px){.nav-mob{display:none!important}}`}</style>
    </header>
  );
}
