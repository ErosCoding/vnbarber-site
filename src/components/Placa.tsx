"use client";

import { useEffect, useState } from "react";
import { VN } from "@/data/vn";

// "Aberto agora" calculado no horário de Brasília, como a placa da porta.
function estadoAgora(): { aberto: boolean; texto: string } {
  const agora = new Date(new Date().toLocaleString("en-US", { timeZone: "America/Sao_Paulo" }));
  const dia = agora.getDay();
  const min = agora.getHours() * 60 + agora.getMinutes();
  const h = dia === 0 ? null : dia === 6 ? VN.horarios[1] : VN.horarios[0];
  const m = (s: string) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3, 5));
  if (h && min >= m(h.abre) && min < m(h.fecha)) return { aberto: true, texto: `Aberto agora · fecha às ${Number(h.fecha.slice(0, 2))}h` };
  if (h && min < m(h.abre)) return { aberto: false, texto: `Fechado agora · abre hoje às ${Number(h.abre.slice(0, 2))}h` };
  const amanha = (dia + 1) % 7;
  if (amanha === 0) return { aberto: false, texto: "Fechado agora · abre segunda às 9h" };
  return { aberto: false, texto: "Fechado agora · abre amanhã às 9h" };
}

export default function EstadoPlaca() {
  const [e, setE] = useState<{ aberto: boolean; texto: string } | null>(null);
  useEffect(() => {
    setE(estadoAgora());
    const t = setInterval(() => setE(estadoAgora()), 60_000);
    return () => clearInterval(t);
  }, []);
  return (
    <p className="placa__estado" aria-live="polite" style={{ margin: 0 }}>
      <span className="placa__luz" data-aberto={e ? (e.aberto ? "1" : "0") : "1"} aria-hidden />
      {e ? e.texto : "Segunda a sábado, a partir das 9h"}
    </p>
  );
}
