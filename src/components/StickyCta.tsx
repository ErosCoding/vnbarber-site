"use client";

import { useEffect, useState } from "react";
import { BookButton } from "./Booking";

// Barra de agendar fixa no celular, aparece depois do topo.
export default function StickyCta() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const on = () => setShow(window.scrollY > window.innerHeight * 0.8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <div className="sticky-cta" style={{ position: "fixed", left: 0, right: 0, bottom: 0, zIndex: 40, padding: "12px 16px calc(14px + env(safe-area-inset-bottom))", background: "linear-gradient(180deg, rgba(11,11,11,0), rgba(11,11,11,.95) 45%)", transform: show ? "none" : "translateY(120%)", transition: "transform .45s cubic-bezier(.16,1,.3,1)" }}>
      <BookButton className="btn btn-y" style={{ width: "100%", minHeight: 56, borderRadius: 16 }}>Agendar horário</BookButton>
      <style>{`@media(min-width:900px){.sticky-cta{display:none}}`}</style>
    </div>
  );
}
