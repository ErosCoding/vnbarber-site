import type { Metadata } from "next";
import "./painel.css";
import Nav, { Sair } from "./Nav";
import { sair } from "./acoes";

export const metadata: Metadata = { title: "Painel · VN Barber", robots: { index: false, follow: false } };

export default function LayoutPainel({ children }: { children: React.ReactNode }) {
  const demo = !process.env.DATABASE_URL;
  return (
    <div className="p-shell">
      <aside className="p-rail">
        <div className="p-marca"><b>VN</b><span>Painel da barbearia</span></div>
        <Nav />
        <Sair acao={sair} />
      </aside>
      <main className="p-main">
        {demo && <p className="p-demo">Modo demonstração: dados de exemplo, que voltam ao original de tempos em tempos. Nada aqui chega a clientes de verdade.</p>}
        {children}
      </main>
    </div>
  );
}
