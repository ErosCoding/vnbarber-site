"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { GALERIA } from "@/data/vn";

// Faixa de fotos que anda sozinha para o lado, sem barra de rolagem.
// Para ao passar o mouse e dá para arrastar com o dedo ou o mouse.
export default function Carousel() {
  const track = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let x = 0, last = performance.now(), raf = 0, paused = false, drag = false, startX = 0, startPos = 0;
    const speed = 30; // px por segundo
    const half = () => el.scrollWidth / 2;
    const wrap = () => { const h = half(); if (h > 0) { while (x <= -h) x += h; while (x > 0) x -= h; } };
    const tick = (t: number) => {
      const dt = Math.min(64, t - last); last = t;
      if (!paused && !drag && !reduce.matches) x -= (speed * dt) / 1000;
      wrap();
      el.style.transform = `translate3d(${x}px,0,0)`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const enter = () => (paused = true), leave = () => (paused = false);
    const down = (e: PointerEvent) => { drag = true; startX = e.clientX; startPos = x; el.setPointerCapture(e.pointerId); };
    const move = (e: PointerEvent) => { if (drag) { x = startPos + (e.clientX - startX); } };
    const up = () => { drag = false; };
    el.addEventListener("mouseenter", enter); el.addEventListener("mouseleave", leave);
    el.addEventListener("pointerdown", down); el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
    return () => { cancelAnimationFrame(raf); el.removeEventListener("mouseenter", enter); el.removeEventListener("mouseleave", leave); el.removeEventListener("pointerdown", down); el.removeEventListener("pointermove", move); el.removeEventListener("pointerup", up); el.removeEventListener("pointercancel", up); };
  }, []);

  const fotos = [...GALERIA, ...GALERIA];
  return (
    <div className="carousel" aria-label="Fotos de cortes e da barbearia">
      <div ref={track} className="carousel__track">
        {fotos.map((f, i) => (
          <figure key={i} className="foto" aria-hidden={i >= GALERIA.length} style={{ aspectRatio: `${f.w} / ${f.h}` }}>
            <Image src={f.src} alt={i >= GALERIA.length ? "" : f.alt} width={f.w} height={f.h} sizes="(max-width: 700px) 70vw, 460px" draggable={false} />
          </figure>
        ))}
      </div>
    </div>
  );
}
