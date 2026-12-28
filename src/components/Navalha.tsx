"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";

// A navalha do topo: ao rolar, ela desce pela foto e deixa a imagem nítida e colorida por onde passa.
// No computador o topo fica preso enquanto a navalha passa; no celular ela passa quando a foto cruza a tela.
// Só transform e opacity animam. Com movimento reduzido, a foto já aparece pronta e a navalha não aparece.

const FIOS = Array.from({ length: 14 }, (_, i) => {
  const s = Math.sin(i * 12.9898) * 43758.5453;
  const r = s - Math.floor(s);
  return { x: 8 + ((i * 37) % 84), t: 0.06 + (0.86 * i) / 14, giro: -40 + r * 80, queda: 90 + r * 90, comp: 9 + Math.round(r * 8) };
});

const lim = (v: number) => Math.min(1, Math.max(0, v));

function Lamina() {
  return (
    <svg viewBox="0 0 360 80" className="navalha__svg" aria-hidden focusable="false">
      <defs>
        <linearGradient id="nv-aco" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8d8c87" />
          <stop offset=".22" stopColor="#d9d8d3" />
          <stop offset=".55" stopColor="#f6f5f1" />
          <stop offset=".8" stopColor="#bdbcb7" />
          <stop offset="1" stopColor="#ffffff" />
        </linearGradient>
        <linearGradient id="nv-cabo" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3a352d" />
          <stop offset=".45" stopColor="#1d1a15" />
          <stop offset="1" stopColor="#0d0b08" />
        </linearGradient>
        <linearGradient id="nv-brilho" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset=".5" stopColor="#fff" stopOpacity=".95" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <clipPath id="nv-corte">
          <path d="M196 26 Q260 20 336 18 Q354 18 354 36 Q354 58 330 62 L200 64 Q194 64 194 56 Z" />
        </clipPath>
      </defs>
      {/* cabo */}
      <path d="M6 34 Q6 26 16 26 L166 30 Q176 31 176 38 Q176 45 166 46 L16 50 Q6 50 6 42 Z" fill="url(#nv-cabo)" />
      <path d="M18 31 L160 33.5" stroke="#fff" strokeOpacity=".16" strokeWidth="2" strokeLinecap="round" />
      <circle cx="22" cy="38" r="3.2" fill="#c99a00" />
      {/* espiga */}
      <path d="M170 31 L200 28 L200 50 L170 46 Z" fill="#c9c8c3" />
      {/* lâmina */}
      <path d="M196 26 Q260 20 336 18 Q354 18 354 36 Q354 58 330 62 L200 64 Q194 64 194 56 Z" fill="url(#nv-aco)" />
      <path d="M198 27 Q262 21 336 19" stroke="#17150f" strokeOpacity=".28" strokeWidth="1.2" fill="none" />
      <path d="M202 62.4 L330 60.6" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
      <text x="226" y="46" fontSize="11" fontWeight="800" letterSpacing="2" fill="#17150f" fillOpacity=".32" fontFamily="var(--font-titulo), sans-serif">VN BARBER</text>
      <g clipPath="url(#nv-corte)">
        <rect className="navalha__reflexo" x="150" y="10" width="46" height="70" fill="url(#nv-brilho)" transform="skewX(-18)" />
      </g>
      {/* pino */}
      <circle cx="170" cy="38" r="6.5" fill="#c99a00" />
      <circle cx="170" cy="38" r="2.6" fill="#f5c518" />
    </svg>
  );
}

export default function CenaNavalha({ children }: { children: React.ReactNode }) {
  const cena = useRef<HTMLDivElement>(null);
  const fios = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => {
    const el = cena.current;
    if (!el) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.dataset.pronta = "1";
      return;
    }
    const palco = el.closest<HTMLElement>(".palco");
    const preso = matchMedia("(min-width: 900px) and (min-height: 780px)");
    let pedido = 0;
    let altura = 0;
    let visivel = true;

    const medir = () => { altura = el.querySelector<HTMLElement>(".navalha__moldura")?.offsetHeight ?? 0; };

    const desenhar = () => {
      pedido = 0;
      const vh = innerHeight;
      let p: number;
      if (preso.matches && palco) {
        const r = palco.getBoundingClientRect();
        p = lim(-r.top / (vh * 0.7));
      } else {
        const r = el.getBoundingClientRect();
        p = lim((vh * 0.74 - r.top) / (vh * 0.56));
      }
      const x = Math.sin(p * Math.PI * 4) * 14;
      const giro = -4 + Math.sin(p * Math.PI * 2) * 5;
      el.style.setProperty("--p", p.toFixed(4));
      if (location.search.includes("depurar")) {
        const f = palco?.querySelector<HTMLElement>(".palco__fixo");
        const c = palco?.querySelector<HTMLElement>(".palco__curso");
        document.title = `p=${p.toFixed(2)} vh=${vh} preso=${preso.matches} pos=${f ? getComputedStyle(f).position : "-"} curso=${c?.offsetHeight} palcoTop=${palco?.getBoundingClientRect().top.toFixed(0)} y=${scrollY} se=${document.scrollingElement?.tagName}`;
      }
      el.style.setProperty("--nx", `${x.toFixed(1)}px`);
      el.style.setProperty("--ng", `${giro.toFixed(2)}deg`);
      el.style.setProperty("--no", String(p >= 0.985 ? 0 : 1));
      FIOS.forEach((f, i) => {
        const s = fios.current[i];
        if (!s) return;
        const q = lim((p - f.t) / 0.16);
        const y = f.t * altura + q * q * f.queda;
        s.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0) rotate(${(f.giro + q * 70).toFixed(1)}deg)`;
        s.style.opacity = q > 0 && q < 1 ? (1 - q).toFixed(2) : "0";
      });
    };
    const pedir = () => { if (visivel && !pedido) pedido = requestAnimationFrame(desenhar); };
    const io = new IntersectionObserver(([e]) => { visivel = e.isIntersecting; if (visivel) pedir(); }, { rootMargin: "200px 0px" });
    io.observe(el);
    const ro = new ResizeObserver(() => { medir(); pedir(); });
    ro.observe(el);
    medir();
    desenhar();
    el.dataset.viva = "1";
    addEventListener("scroll", pedir, { passive: true });
    addEventListener("resize", pedir);
    preso.addEventListener("change", pedir);
    return () => {
      cancelAnimationFrame(pedido);
      io.disconnect();
      ro.disconnect();
      removeEventListener("scroll", pedir);
      removeEventListener("resize", pedir);
      preso.removeEventListener("change", pedir);
    };
  }, []);

  return (
    <div ref={cena} className="topo__cena navalha">
      <div className="navalha__moldura">
        <figure className="topo__foto foto" style={{ margin: 0 }}>
          <Image src="/images/atendimento-1.webp" alt="" aria-hidden fill sizes="(max-width: 900px) 82vw, 440px" className="navalha__antes" style={{ objectFit: "cover" }} />
          <div className="navalha__mascara">
            <div className="navalha__miolo">
              <Image src="/images/atendimento-1.webp" alt="Barbeiro da VN cortando o cabelo de um cliente" fill priority fetchPriority="high" sizes="(max-width: 900px) 82vw, 440px" style={{ objectFit: "cover" }} />
            </div>
          </div>
          <div className="navalha__fios" aria-hidden>
            {FIOS.map((f, i) => (
              <span key={i} ref={(n) => { fios.current[i] = n; }} style={{ left: `${f.x}%`, height: f.comp }} />
            ))}
          </div>
        </figure>
        <div className="navalha__trilho" aria-hidden>
          <span className="navalha__fio" />
          <div className="navalha__lamina"><Lamina /></div>
        </div>
      </div>
      {children}
    </div>
  );
}
