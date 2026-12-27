"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { VN } from "@/data/vn";

const TABS = [
  { href: "/app", label: "Início", d: "M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" },
  { href: "/app/agendar", label: "Agendar", d: "M7 3v3M17 3v3M3.5 9h17M5 5h14a1.5 1.5 0 0 1 1.5 1.5V19A1.5 1.5 0 0 1 19 20.5H5A1.5 1.5 0 0 1 3.5 19V6.5A1.5 1.5 0 0 1 5 5zM12 12v5M9.5 14.5h5" },
  { href: "/app/horarios", label: "Horários", d: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2" },
  { href: "/app/perfil", label: "Perfil", d: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0" },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const agendar = path === "/app/agendar";
  return (
    <div className="app-stage">
      <aside className="app-side" aria-hidden>
        <Image src="/images/logo-simbolo.webp" alt="" width={72} height={72} style={{ borderRadius: 99 }} />
        <p className="display" style={{ fontSize: 56, margin: "18px 0 10px" }}>O app da<br /><span style={{ color: "var(--y)" }}>VN Barber</span></p>
        <p style={{ color: "var(--mute)", maxWidth: 34 + "ch", margin: 0 }}>Abra este endereço no celular e fixe na tela inicial. Funciona como app, sem loja e sem ocupar espaço.</p>
        <p style={{ marginTop: 18, fontWeight: 700 }}>{VN.endereco.rua} · {VN.endereco.bairro}</p>
      </aside>
      <div className="app-phone">
        <main className="app-main" style={{ paddingBottom: agendar ? 0 : 96 }}>{children}</main>
        {!agendar && (
          <nav aria-label="App" className="app-tabs">
            {TABS.map((t) => {
              const on = t.href === "/app" ? path === "/app" : path.startsWith(t.href);
              return (
                <Link key={t.href} href={t.href} aria-current={on ? "page" : undefined} className={on ? "on" : ""}>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={t.d} /></svg>
                  <span>{t.label}</span>
                </Link>
              );
            })}
          </nav>
        )}
      </div>
    </div>
  );
}
